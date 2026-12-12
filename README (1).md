# 🎤🥃 Canta o Bebe

Juego web en tiempo real para un karaoke de ~16 personas. Los invitados entran escaneando un QR, ponen su nombre, suben retos y preguntas, y votan desde el celular. La tele muestra la ruleta, las votaciones en vivo y el ranking.

> **Para la IA que construye este proyecto:** este README es la especificación completa. Respeta las reglas del juego de la sección 3 y el modelo de datos de la sección 5. Si algo no está definido, elige la opción más simple y déjalo anotado en `NOTAS.md`.

---

## 1. Reglas del juego

- **Reto:** la ruleta elige a un jugador y le toca un reto al azar. Si **no lo cumple** → toma un shot 🥃 **y** canta una canción 🎤.
- **Pregunta ("¿Quién es más probable que…?"):** todos votan por un jugador desde su celular. El **más votado canta** una canción. Si hay empate, cantan todos los empatados a dúo/trío.
- Cualquiera puede subir nuevos retos y preguntas en cualquier momento; entran al juego al instante.

---

## 2. Stack

| Pieza | Herramienta |
|---|---|
| Frontend + rutas | **Next.js (App Router) + TypeScript** |
| Estilos | **Tailwind CSS** |
| Base de datos + tiempo real | **Supabase** (Postgres + Realtime) |
| Hosting | **Vercel** (conectado al repo de GitHub) |
| QR | `qrcode.react` |
| Animación de la ruleta | CSS/Framer Motion (`framer-motion`) |

No hay login con cuenta: la identidad del jugador se guarda en `localStorage`.

---

## 3. Pantallas y flujos

Hay **tres vistas**:

| Ruta | Quién la ve | Para qué |
|---|---|---|
| `/` | Celular de cada invitado | Entrar, subir ideas, votar |
| `/tv` | La tele (o laptop proyectando) | QR, ruleta, resultados en vivo, ranking |
| `/host` | Celular del organizador (protegido con PIN) | Controlar el juego |

### 3.1 Celular – Entrada (`/`)

1. El invitado escanea el QR (que apunta a `/?room=CODIGO`).
2. Ve el título del juego y un campo **"¿Cómo te llamas?"** + botón **Entrar**.
3. **Nombre libre**: puede escribir lo que quiera (máx. 20 caracteres). Si el nombre ya existe en la sala, se le agrega un número automáticamente (`Juan`, `Juan 2`).
4. Al entrar se crea el jugador en la base y se guarda `player_id` en `localStorage`.
5. **El nombre solo se pide una vez.** Si recarga la página o vuelve a escanear, entra directo con su jugador guardado. No hay opción de cambiar el nombre.

### 3.2 Celular – Sala / lobby

- Saludo: "Hola, {nombre} 👋".
- Contador de jugadores conectados y lista de nombres.
- Dos botones grandes:
  - **➕ Subir un reto** → textarea + enviar.
  - **➕ Subir una pregunta** → textarea con el prefijo fijo "¿Quién es más probable que…" + enviar.
- Confirmación tipo toast al enviar. Las ideas aparecen en tiempo real en el contador de la tele ("32 retos · 18 preguntas").

### 3.3 Celular – Durante el juego

El celular **reacciona solo** al estado de la ronda actual (suscripción Realtime a `rounds`):

| Estado de la ronda | Qué ve el jugador elegido | Qué ven los demás |
|---|---|---|
| `spinning` | "Girando la ruleta…" | "Girando la ruleta…" |
| Reto `revealed` | "¡Te tocó! 😈" + el reto en grande | El reto + a quién le tocó + votar **✅ Cumplió / ❌ No cumplió** |
| Pregunta `voting` | La pregunta + lista de todos los jugadores para votar | Igual |
| `result` | Resultado: "Cumplió 🎉" o "Shot + canción 🥃🎤" / "{nombre} canta 🎤" | Igual |

- Un jugador solo puede votar **una vez por ronda** (restricción única en la base).
- En las preguntas **se puede votar por uno mismo** (es parte de la gracia).
- Después de votar, el celular muestra los resultados en vivo igual que la tele.

### 3.4 Tele (`/tv`)

- **Lobby:** QR grande, código de sala, lista de jugadores que van entrando (con animación), contador de retos y preguntas.
- **Ruleta:** rueda animada con los nombres de los jugadores elegibles. Gira ~4 s y se detiene en el elegido (el resultado lo decide el servidor/base, la animación solo lo muestra).
- **Reto:** nombre del jugador + texto del reto + barra en vivo de ✅ vs ❌.
- **Pregunta:** texto de la pregunta + **barras horizontales en vivo** con cuántos votos tiene cada jugador, ordenadas de mayor a menor, y "Votaron 12/16".
- **Resultado:** pantalla celebratoria con quién canta / quién toma.
- **Ranking final:** 🎤 quién cantó más, 🥃 quién tomó más, 😇 quién cumplió más retos.
- Tipografía enorme y alto contraste: se ve desde lejos.

### 3.5 Host (`/host`)

Protegido con un PIN simple (variable de entorno `HOST_PIN`). Controles:

- **Crear sala** (genera código de 4 letras) y **Abrir lobby**.
- **🎡 Girar ruleta – Reto**
- **❓ Lanzar pregunta**
- **🎲 Aleatorio** (moneda: reto o pregunta)
- **Cerrar votación** (también se cierra sola cuando votan todos o tras 30 s; configurable).
- **Override del resultado del reto** (marcar cumplió / no cumplió manualmente).
- **Saltar** reto/pregunta (si es malo o repetido).
- **Modo de ruleta:**
  - `sin_repetir` *(por defecto)*: cada jugador sale una sola vez; cuando todos ya salieron, el ciclo se reinicia con todos de nuevo.
  - `con_repetir`: cualquier jugador puede salir en cualquier giro, aunque ya haya salido.
- **Moderar ideas:** ver y borrar retos/preguntas subidos.
- **Expulsar jugador** (por si alguien entra dos veces).
- **Reiniciar juego** (borra rondas y contadores, mantiene jugadores e ideas).

---

## 4. Lógica de selección

### Jugador (ruleta)

```
elegibles = jugadores activos de la sala
si modo == 'sin_repetir':
    elegibles = elegibles donde picked_in_cycle == false
    si elegibles está vacío:
        poner picked_in_cycle = false a todos
        cycle += 1
        elegibles = todos los activos
elegido = aleatorio(elegibles)
si modo == 'sin_repetir': marcar elegido.picked_in_cycle = true
```

### Reto / pregunta

- Se elige al azar entre los **no usados** (`used = false`) del tipo correspondiente.
- Al usarse se marca `used = true`.
- Si se acaban, se reinician todos los de ese tipo a `used = false`.
- Prioridad opcional: dar un poco más de probabilidad a las ideas subidas por los invitados que a las precargadas.

### Resultado

- **Reto:** si `no_cumplió > cumplió` → resultado `fail` (shot + canción). Empate = cumplió. El host puede cambiarlo.
- **Pregunta:** el/los jugadores con más votos → `sings`. Empate = todos los empatados cantan.
- Actualizar contadores del jugador: `songs`, `shots`, `challenges_done`.

> La selección y el cálculo de resultados deben hacerse en **una sola función del servidor** (Route Handler de Next.js o función RPC de Supabase) para que dos pantallas no elijan resultados distintos.

---

## 5. Modelo de datos (Supabase)

```sql
create table rooms (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,              -- ej. 'KRAO'
  status text not null default 'lobby',   -- lobby | playing | finished
  roulette_mode text not null default 'sin_repetir', -- sin_repetir | con_repetir
  cycle int not null default 1,
  current_round_id uuid,
  created_at timestamptz default now()
);

create table players (
  id uuid primary key default gen_random_uuid(),
  room_id uuid references rooms(id) on delete cascade,
  name text not null,
  active boolean default true,
  picked_in_cycle boolean default false,
  songs int default 0,
  shots int default 0,
  challenges_done int default 0,
  created_at timestamptz default now(),
  unique (room_id, name)
);

create table prompts (
  id uuid primary key default gen_random_uuid(),
  room_id uuid references rooms(id) on delete cascade,
  type text not null check (type in ('reto','pregunta')),
  text text not null,
  author_id uuid references players(id) on delete set null, -- null = precargado
  used boolean default false,
  created_at timestamptz default now()
);

create table rounds (
  id uuid primary key default gen_random_uuid(),
  room_id uuid references rooms(id) on delete cascade,
  type text not null check (type in ('reto','pregunta')),
  prompt_id uuid references prompts(id),
  target_player_id uuid references players(id), -- solo en retos
  status text not null default 'spinning',  -- spinning | revealed | voting | result
  result jsonb,                             -- ej. {"outcome":"fail"} o {"winners":[uuid,...]}
  created_at timestamptz default now()
);

create table votes (
  id uuid primary key default gen_random_uuid(),
  round_id uuid references rounds(id) on delete cascade,
  voter_id uuid references players(id) on delete cascade,
  voted_player_id uuid references players(id), -- preguntas
  passed boolean,                              -- retos: true = cumplió
  created_at timestamptz default now(),
  unique (round_id, voter_id)
);
```

**Realtime:** activar Realtime en `rooms`, `players`, `prompts`, `rounds` y `votes`.

**Seguridad (nivel fiesta):** RLS activado; lectura pública por `room_id`; inserción pública en `players`, `prompts` y `votes`; las acciones del host (`rounds`, cambios en `rooms`, borrar cosas) solo pasan por Route Handlers del servidor que verifican `HOST_PIN` y usan la `SUPABASE_SERVICE_ROLE_KEY`. Nunca exponer la service role key al cliente.

---

## 6. Contenido precargado

Al crear una sala, insertar estos `prompts` (`author_id = null`):

**Retos**
- Llamar a tu pareja y decirle que estás embarazada (chicos: llamar a mamá y decirle que embarazaste a alguien). Tienes 1 minuto para aclarar que es broma.
- Hacer una videollamada y besar el teléfono durante 20 segundos mientras hablas.
- Cantarle una canción romántica a capela a alguien del grupo.
- Mandar una nota de voz cantando a un contacto que elija el grupo.
- Dejar que el grupo publique tu estado de WhatsApp por 1 hora.
- Llamar a alguien y cantarle "Cumpleaños feliz" aunque no sea su cumpleaños.
- Escribirle "te extraño" a la persona número 5 de tus chats.
- Bailar 30 segundos sin música en medio de todos.
- Dejar que alguien te haga un peinado ridículo durante 3 rondas.
- Imitar a alguien del grupo hasta que adivinen quién es.
- Declararte de forma dramática a alguien, estilo telenovela.
- Hablar con acento argentino hasta tu próximo turno.

**Preguntas** (se muestran como "¿Quién es más probable que…")
- termine en prisión?
- avise que ya está llegando cuando ni siquiera ha salido?
- le escriba a su ex esta noche?
- se case en Las Vegas?
- se haga viral por algo vergonzoso?
- llore con una película de Disney?
- se quede dormido en su propia fiesta?
- tenga una cuenta secreta de Instagram?
- se pierda con el GPS encendido?
- gaste el sueldo entero en un solo día?
- se enamore en este evento?
- olvide el nombre de alguien en esta fiesta?

---

## 7. Estructura sugerida

```
app/
  page.tsx                 # entrada + lobby + juego (celular)
  tv/page.tsx              # vista de la tele
  host/page.tsx            # panel del organizador
  api/
    room/route.ts          # crear sala + precargar prompts
    spin/route.ts          # elegir jugador + prompt, crear ronda
    close/route.ts         # cerrar votación y calcular resultado
    host/[action]/route.ts # saltar, override, reiniciar, expulsar, moderar
components/
  Roulette.tsx
  VoteBars.tsx
  JoinForm.tsx
  SubmitPrompt.tsx
  Leaderboard.tsx
lib/
  supabase/client.ts
  supabase/server.ts
  game.ts                  # lógica de selección y resultados (sección 4)
  usePlayer.ts             # player_id en localStorage
  useRoomRealtime.ts       # suscripciones
supabase/
  schema.sql               # sección 5
  seed.sql                 # sección 6
```

---

## 8. Puesta en marcha

### Supabase
1. Crear proyecto en [supabase.com](https://supabase.com).
2. SQL Editor → ejecutar `supabase/schema.sql` y las políticas RLS.
3. Database → Replication → activar Realtime en las 5 tablas.
4. Copiar `Project URL`, `anon key` y `service_role key`.

### Local
```bash
npm install
cp .env.example .env.local   # completar variables
npm run dev
```

`.env.example`
```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
HOST_PIN=1234
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

### Vercel
1. Subir el repo a GitHub.
2. En Vercel → **Add New Project** → importar el repo.
3. Agregar las mismas variables de entorno (con `NEXT_PUBLIC_SITE_URL` = la URL de Vercel; el QR la usa).
4. Deploy.

---

## 9. Checklist antes de la fiesta

- [ ] Probar con 3–4 celulares a la vez (votos en vivo, ruleta, reconexión).
- [ ] Confirmar que la tele abre un navegador; si no, proyectar `/tv` desde laptop o celular.
- [ ] Probar el QR en la tele a distancia real.
- [ ] Recargar el celular a mitad de ronda: debe volver al estado actual sin pedir nombre.
- [ ] Probar el modo `sin_repetir` hasta reiniciar el ciclo.
- [ ] Crear la sala del evento y dejar el lobby abierto antes de que llegue la gente.

---

## 10. Fuera de alcance (por ahora)

- Controlar YouTube desde la app (la canción se elige con el control de la tele).
- Cuentas de usuario o login.
- Múltiples salas simultáneas con alto tráfico.
