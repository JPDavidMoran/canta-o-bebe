# NOTAS — Canta o Bebe

Decisiones tomadas durante la construcción y guía de puesta en marcha con **Railway + Supabase**.
La especificación funcional es [`README (1).md`](./README%20(1).md); el diseño técnico completo está en
[`docs/superpowers/specs/2026-12-11-canta-o-bebe-design.md`](./docs/superpowers/specs/2026-12-11-canta-o-bebe-design.md).

---

## 1. Puesta en marcha

### 1.1 Supabase (base de datos + tiempo real)

1. Crear un proyecto nuevo en [supabase.com](https://supabase.com) (plan gratis).
2. **SQL Editor → New query** → pegar el contenido completo de [`supabase/schema.sql`](./supabase/schema.sql) → **Run**.
   - Crea las 5 tablas, la función de contadores, las políticas RLS y **activa Realtime** en las 5 tablas (no hay que hacerlo a mano).
   - Se puede volver a ejecutar sin romper nada.
3. **Project Settings → API** y copiar:
   - `Project URL` → `NEXT_PUBLIC_SUPABASE_URL`
   - `anon` `public` key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `service_role` key → `SUPABASE_SERVICE_ROLE_KEY` (**secreta**: solo en el servidor)

> No hay `seed.sql`: las ideas precargadas se insertan solas cada vez que el host crea una sala.

### 1.2 Credenciales del host

```bash
npm install
npm run hash-password -- "tu-contraseña"
# → scrypt:9f2c…:a81b…   (ese texto completo va en HOST_PASSWORD_HASH)
```

Para `SESSION_SECRET`, cualquier texto aleatorio de 32+ caracteres:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### 1.3 Local

```bash
cp .env.example .env.local   # completar las 7 variables
npm run dev                  # http://localhost:3000
npm test                     # tests unitarios (sin base de datos)
```

Si falta o está mal alguna variable del servidor, la app **no arranca** y dice cuál falta.

### 1.4 Railway

1. Railway → **New Project → Deploy from GitHub repo** → `JPDavidMoran/canta-o-bebe`.
2. En el servicio → **Variables**, agregar las 7 de `.env.example`.
   - `NEXT_PUBLIC_*` deben estar **antes** del build (Next las incrusta al compilar). Si se cambian, hay que redeployar.
3. **Settings → Networking → Generate Domain**. Poner esa URL en `NEXT_PUBLIC_SITE_URL` (la usa el QR) y redeployar.
4. Railway detecta Next.js solo: `npm run build` y `npm start` (usa la variable `PORT` que pone Railway).
5. Mantener **una sola réplica**: el límite de intentos de login vive en memoria.

### 1.5 Usar en la fiesta

1. Entrar a `/host` con usuario y contraseña → **Crear sala nueva**.
2. Abrir la tele con el enlace **Abrir tele** (`/tv?room=CODIGO`).
3. Los invitados escanean el QR. Girar la ruleta desde el panel del host.

---

## 2. Decisiones propias (lo que el README no definía o se cambió)

### Infraestructura
- **Hosting en Railway** en vez de Vercel (pedido del usuario). Supabase sigue como base y tiempo real.
- **Login de host con usuario y contraseña** en vez de `HOST_PIN` (pedido del usuario). Un único host;
  contraseña guardada como hash **scrypt** (no bcrypt: el formato `scrypt:sal:hash` no tiene `$`, que
  `.env` intentaría expandir). Sesión en cookie `httpOnly` firmada (HMAC-SHA256), 12 h. 5 fallos seguidos
  por IP bloquean el login 1 minuto.
- **Todas las escrituras pasan por la API del servidor** (también entrar, subir ideas y votar). RLS solo
  permite lectura pública; el cliente lee y escucha cambios con la `anon key`.
- **Token de jugador:** los IDs de jugador son públicos, así que al entrar el servidor entrega un token
  (HMAC del ID con `SESSION_SECRET`, sin guardar nada en la base). Votar y subir, editar o borrar ideas
  exigen el header `x-player-token`. El celular lo guarda en `localStorage` (`cob:players:v2`); quien
  tenía una sesión anterior sin token vuelve a ver el formulario para entrar.
- **Avanzar rondas:** el TV y el host avisan al servidor apenas vence un tiempo (fin de la ruleta, fin de
  una pregunta). Los celulares también lo hacen, 3 s después, por si el TV o el host están dormidos; el
  servidor vuelve a comprobar la hora y solo uno gana.
- **Sincronización:** después de cada escritura, el servidor manda un aviso Broadcast `room_changed` al
  canal `room:<id>` y cada pantalla vuelve a leer el estado completo de la sala (es pequeño). Además relee
  cada 10 s y al volver a la pestaña, por si se pierde un aviso.
- **Avisos agrupados (máx. 1 cada 300 ms por sala):** Realtime cobra y limita un mensaje *por pantalla
  conectada*. Con 18 pantallas, escuchar las tablas (`postgres_changes`) pasaba el tope del plan Free
  (100 mensajes/s) con 6 votos en un segundo, y un reinicio de ciclo o de ideas mandaba cientos de golpe.
  Agrupados quedan en ~60 mensajes/s como máximo. El agrupador vive en memoria: pensado para **una sola
  instancia** en Railway.
- El canal es público (cualquiera con la `anon key` podría mandar avisos falsos); lo peor que causa es
  que las pantallas relean de más, así que se acepta para una fiesta.

### Modelo de datos (cambios sobre README §5)
- `rooms.vote_seconds` (30 por defecto, configurable 10–180) y `rooms.updated_at`.
- `rounds.reveal_at`, `rounds.closes_at` y el estado `skipped`.
- `votes.room_id` para filtrar la suscripción Realtime por sala.
- `rounds.prompt_id` y `rounds.target_player_id` con `on delete set null` (borrar ideas no falla).
- Función `apply_player_stats` para sumar contadores de forma atómica (nunca bajan de 0).

### Reglas del juego
- **Las preguntas no tienen ruleta**: pasan directo a votación (no hay jugador que sortear).
- **En un reto vota todo el grupo menos el elegido.**
- **Los retos no tienen límite de tiempo y nunca se cierran solos** (decisión del organizador), ni siquiera
  cuando todos votaron. **Solo el host termina la ronda.** Al terminar gana la mayoría; si hay empate o
  nadie votó, el host elige "Cumplió" o "No cumplió". Si el host elige algo distinto a una mayoría clara,
  gana la mayoría (para corregir después está "Marcar: cumplió / no cumplió").
- **Pregunta sin votos → nadie canta.**
- **Ideas de invitados con el doble de probabilidad** que las precargadas.
- **Ideas por defecto (decisión del organizador):** 10 retos y 8 preguntas. Se quitaron de la lista del
  README los retos "estado de WhatsApp" y "peinado ridículo", y las preguntas "Las Vegas", "dormido en su
  propia fiesta", "GPS" y "olvide el nombre". Solo afecta a salas nuevas.
- **Lista de ideas en el celular** (pedido del usuario): pestañas Retos / Preguntas con todas las ideas de
  la sala, quién la subió y si está disponible o ya salió. **Cada jugador solo puede editar o borrar sus
  propias ideas, y solo mientras no hayan salido** (opción A elegida por el usuario). Las precargadas solo
  las modera el host.
- **🔄 Cambiar idea** (pedido del usuario, solo host): mismo jugador, otra idea al azar; la descartada queda
  usada; se borran los votos y el tiempo de votación empieza de nuevo. Solo con la votación abierta.
- **Saltar**: cancela la ronda; la idea queda usada; en `sin_repetir` el jugador elegido vuelve a estar disponible.
- **Expulsar** marca al jugador como inactivo (no se borra). En su celular ve "Te sacaron de la sala".
- **Reiniciar** también marca todas las ideas como no usadas y vuelve la sala a `lobby`.
- **Terminar juego** (agregado): pasa la sala a `finished` y la tele muestra el ranking final.
- Nombres repetidos se comparan sin importar mayúsculas (`juan` → `juan 2` si existe `Juan`).
- Se puede entrar con el juego empezado; no con el juego terminado.
- Código de sala de 4 letras sin `I` ni `O` (se confunden con 1 y 0 en la tele).

### Tiempos
- La ruleta gira 4 s (`reveal_at`). Los retos no tienen `closes_at`. Las preguntas duran `vote_seconds`.
- Cuando vence un tiempo, **la tele y el panel del host** piden al servidor avanzar la ronda; el servidor
  revisa la hora y lo hace una sola vez (actualización condicional). En las preguntas, el último voto
  también cierra la ronda.

---

## 3. Pendiente / fuera de alcance

- Tests de integración contra una base real (el checklist manual del README §9 cubre esto por ahora).
- Todo lo del README §10.
