# Canta o Bebe — Diseño

Fecha: 2026-12-11 · Repo: `JPDavidMoran/canta-o-bebe` (público)

La especificación funcional completa está en [`README (1).md`](../../../README%20(1).md). Este documento no la repite: fija **cómo** se construye, qué cambia respecto al README y qué decisiones tomé yo (marcadas como *(decisión propia)*). Todas las decisiones propias se copian también a `NOTAS.md`, como pide el README.

---

## 1. Intención

Un juego para una noche de karaoke con ~16 amigos. Los invitados usan el celular, la tele muestra el espectáculo y el organizador controla el ritmo. **El éxito es que la noche fluya sin que nadie tenga que pelear con la app**: entrar en segundos, ver la ruleta y los votos en vivo, y que nada se trabe a mitad de ronda.

### Objetivos
- Las tres vistas del README (`/`, `/tv`, `/host`) con todos sus flujos.
- Las reglas del juego (README §1) y la lógica de selección (README §4), sin excepciones.
- Tiempo real: lo que pasa en un celular aparece en la tele y en los demás celulares en ~1 s.
- Recuperación: recargar cualquier pantalla devuelve al estado actual sin pedir nada.

### No-objetivos
- Todo lo del README §10 (YouTube, login, multi-sala con alto tráfico).
- Pruebas end-to-end automatizadas: el checklist de README §9 se hace a mano.

### Anti-objetivos (fracaso aunque "funcione")
- La ronda se queda trabada y hay que tocar la base a mano.
- Dos pantallas muestran resultados distintos.
- La tele no se lee desde el sillón.
- La `service_role key`, la contraseña del host o el secreto de sesión llegan al navegador.
- Alguien que no es el host puede controlar el juego.

---

## 2. Restricciones

- **Hosting:** Railway (la app Next.js como servicio Node que no se apaga). Reemplaza a Vercel del README.
- **Base de datos y tiempo real:** Supabase (Postgres + Realtime), proyecto nuevo creado por el usuario en supabase.com.
- **Stack:** Next.js (App Router, versión estable actual) + TypeScript estricto + Tailwind + framer-motion + qrcode.react. Zod para validación, Vitest para tests.
- **Reglas de ingeniería del usuario (CLAUDE.md global):** archivos ≤ 200 líneas (rutas ≤ 50, servicios ≤ 150, core ≤ 150, repositorios ≤ 100), funciones < 20 líneas, core puro, TDD, errores tipados con manejador global, logger estructurado, sin `any`, Conventional Commits, trabajo en ramas.

---

## 3. Enfoques considerados

| Enfoque | Qué implica | Veredicto |
|---|---|---|
| **A. App en Railway + Supabase** | El README tal cual, cambiando solo el hosting. Realtime lo da Supabase. | **Elegido por el usuario.** |
| B. Todo en Railway (app + Postgres de Railway) con SSE | Tiempo real propio con Server-Sent Events; sin RLS, todo por API. | Descartado: el usuario prefirió conservar Supabase. Más código propio de tiempo real. |
| C. Todo en Railway con Socket.IO o polling | Servidor custom alrededor de Next, o retraso visible. | Descartado: más frágil (Socket.IO) o se pierde lo "en vivo" (polling). |

---

## 4. Arquitectura

```
Navegador ──POST──> Route Handlers (Zod) ──> Services ──> Repositories ──> Supabase (service role)
     ▲                                          │
     │                                          ▼
     └── Realtime (anon, solo lectura) <── Postgres   lib/game (core puro)
```

- **Escrituras:** *todas* pasan por Route Handlers en el servidor, que usan la `service_role key`. *(decisión propia — el README permitía insertar directo desde el cliente en `players`, `prompts` y `votes`; lo muevo al servidor porque el sufijo `Juan 2`, el límite de 20 caracteres y "un voto por ronda solo si la ronda está abierta" se validan mejor ahí, y así RLS queda en solo-lectura.)*
- **Lecturas:** el cliente usa la `anon key` para leer y suscribirse a Realtime.
- **Patrón de sincronización del cliente** *(decisión propia)*: ante **cualquier** evento Realtime de la sala, el cliente vuelve a pedir el estado completo de la sala (`loadRoomSnapshot`), con un debounce de ~150 ms. Con 16 jugadores el snapshot es diminuto y elimina toda la lógica de "aplicar parches" en el cliente. Al montar la página también se carga el snapshot, lo que cubre la recarga a mitad de ronda.

### 4.1 Capas y carpetas

```
app/
  page.tsx, tv/page.tsx, host/page.tsx        # vistas (solo composición)
  api/.../route.ts                            # rutas delgadas: parsean, validan, llaman al servicio
components/
  phone/  tv/  host/  shared/                 # UI por vista; Roulette, VoteBars, Leaderboard, etc.
lib/
  game/          # CORE PURO: selección de jugador, de idea, cálculo de resultados, sufijo de nombre
  services/      # orquestación: roomService, playerService, promptService, roundService, hostService
  repositories/  # acceso a Supabase: roomRepo, playerRepo, promptRepo, roundRepo, voteRepo
  schemas/       # Zod: cuerpos de cada endpoint
  http/          # withHandler (log de request + manejador global de errores), errores tipados
  auth/          # login del host: verificación de contraseña, cookie de sesión firmada, límite de intentos
  supabase/      # client.ts (anon, navegador), server.ts (service role, solo servidor)
  config/env.ts  # lectura y validación de variables de entorno (fail fast)
  logger.ts      # logger estructurado (JSON en producción, legible en desarrollo)
  hooks/         # usePlayer (localStorage), useRoomSnapshot (Realtime + refetch)
supabase/
  schema.sql     # tablas + RLS + publicación Realtime
  seed.sql       # función/inserts de ideas precargadas (README §6)
NOTAS.md
```

El README sugería poner toda la lógica en `lib/game.ts` y las vistas en un solo `page.tsx`; lo divido para cumplir los límites de tamaño.

### 4.2 Core puro (`lib/game/`)

Funciones sin I/O, con TDD completo (caso normal, extremos y errores):

- `pickPlayer(players, mode, rng)` → `{ chosen, resetCycle }` (README §4, incluido el reinicio de ciclo).
- `pickPrompt(prompts, type, rng)` → `{ chosen, resetUsed }`, con peso **2** para ideas de invitados y **1** para precargadas *(decisión propia sobre la "prioridad opcional")*.
- `resolveChallenge(votes)` → `pass | fail` (empate = pasa).
- `resolveQuestion(votes)` → `winners[]` (empate = todos; **sin votos = nadie canta**, *decisión propia*).
- `statDeltas(result)` y `revertDeltas(result)` → cambios en `songs`, `shots`, `challenges_done`.
- `uniqueName(desired, existingNames)` → `Juan`, `Juan 2`, `Juan 3`…
- `generateRoomCode(rng)` → 4 letras mayúsculas, sin I/O/O/0 ambiguas.
- `shouldCloseVoting(round, votes, activePlayers, now)`.

El `rng` se inyecta para que los tests sean deterministas.

### 4.3 Errores y observabilidad

- Clases `ValidationError` (400), `UnauthorizedError` (401), `NotFoundError` (404), `ConflictError` (409), y el resto (500, sin stack al cliente).
- `withHandler(fn)` envuelve cada Route Handler: mapea errores a status y loggea método, path, status y duración.
- `env.ts` falla al arrancar si falta una variable requerida.

---

## 5. Cambios al modelo de datos del README (§5)

Todos son *(decisión propia)*, necesarios para que el flujo funcione:

| Cambio | Por qué |
|---|---|
| `rooms.vote_seconds int not null default 30` | El README dice que el cierre a los 30 s es "configurable"; el host lo cambia por sala. |
| `rounds.status` agrega `skipped` | Para "Saltar" sin borrar historial. |
| `rounds.reveal_at timestamptz` | Momento en que termina la animación de la ruleta (creación + 4 s). |
| `rounds.closes_at timestamptz` | Momento del cierre automático de la votación. |
| `rounds.prompt_id` → `on delete set null` | Moderar (borrar ideas) no debe fallar si la idea ya se usó en una ronda. |
| `votes.room_id uuid` | Para filtrar la suscripción Realtime por sala sin re-suscribirse cada ronda. |
| `rounds.target_player_id` y `votes.voted_player_id` → `on delete set null` | Por consistencia si algún día se borra un jugador (hoy expulsar no borra). |

**RLS:** activado en las 5 tablas, con una sola política `select` para `anon` (`using (true)`) en cada una; **ninguna** política de escritura. El código de sala de 4 letras es el "secreto" (nivel fiesta, como dice el README).

**Realtime:** `schema.sql` agrega las 5 tablas a la publicación `supabase_realtime`, así no hace falta activarlo a mano.

**Ideas precargadas:** se insertan desde el servicio al crear la sala (lista en `lib/game/seedPrompts.ts`, que es la fuente de verdad). `supabase/seed.sql` no hace falta y no se crea. *(decisión propia — el README lo sugería como SQL, pero las ideas se insertan por sala, así que vivirían duplicadas.)*

---

## 6. Flujos con detalle

### 6.1 Identidad del jugador
- `localStorage` guarda un mapa `{ [roomCode]: playerId }` *(decisión propia)*, para que un mismo celular pueda estar en una sala nueva otra noche.
- Al abrir `/?room=CODIGO`: si hay `playerId` para ese código y el jugador existe y está activo → entra directo. Si fue **expulsado** → ve "Te sacaron de la sala" y nada más. Si no hay → formulario de nombre.
- Sin `?room=` → pantalla que pide el código de sala.

### 6.2 Ciclo de vida de una ronda

```
Reto:     spinning ──(reveal_at)──> revealed ──(todos votaron | closes_at | host)──> result
Pregunta: voting ──(todos votaron | closes_at | host)──> result
Cualquiera (antes de result): ──(host "Saltar")──> skipped
```

- **Las preguntas no pasan por `spinning`** *(decisión propia)*: no hay jugador que sortear; la tele anima la aparición de la pregunta.
- **Votan en el reto todos menos el elegido** *(decisión propia)*. "Todos votaron" = todos los jugadores activos excepto el elegido.
- **En la pregunta votan todos los activos**, incluido votar por uno mismo (README).
- **Avance de estado:** un único endpoint idempotente `POST /api/rounds/[id]/advance` revisa el tiempo del servidor y hace la transición que corresponda (`spinning→revealed` si pasó `reveal_at`; `→result` si pasó `closes_at` o votaron todos). La tele lo llama cuando su temporizador local vence, y el panel del host también (respaldo si la tele se cuelga). El servidor ignora llamadas prematuras.
- Al registrar un voto, el servicio revisa si ya votaron todos y, si es así, cierra en ese momento.
- **Cerrar votación** (host) cierra sin esperar.

### 6.3 Atomicidad (README: "una sola función del servidor")
Toda selección y cálculo pasa por `roundService` en el servidor. Para evitar carreras sin transacciones multi-tabla:
- **Cerrar una ronda** usa una actualización condicional (`update rounds set status='result' … where id=$1 and status in ('revealed','voting') returning`). Solo quien gana esa actualización aplica los contadores, así un cierre doble (tele + último voto) nunca suma dos veces.
- **Girar** solo procede si la ronda actual está en `result` o `skipped` (o no hay ronda), y fija `rooms.current_round_id` con una actualización condicional sobre el valor anterior. El botón del host se deshabilita mientras hay una ronda abierta.

### 6.4 Acciones del host
- **Acceso (cambio respecto al README, pedido por el usuario):** en lugar del `HOST_PIN`, hay **un único host** que entra con **usuario y contraseña**. No hay registro ni más cuentas; los invitados siguen sin login.
  - Credenciales en variables de entorno: `HOST_USERNAME` y `HOST_PASSWORD_HASH` (hash bcrypt; un script `npm run hash-password` lo genera). *(decisión propia: nunca la contraseña en texto plano.)*
  - `POST /api/host/login` valida usuario y contraseña y emite una cookie de sesión `httpOnly`, `secure`, `sameSite=strict`, firmada con `SESSION_SECRET`, válida 12 h. `POST /api/host/logout` la borra.
  - Todas las rutas del host verifican la cookie en el servidor; sin sesión válida → 401 y `/host` muestra el formulario de login.
  - Límite de intentos de login: 5 fallos seguidos por IP bloquean 1 minuto (en memoria, suficiente con una sola instancia en Railway). Los logs nunca registran la contraseña.
- **Crear sala** devuelve el código; el panel muestra los enlaces `/tv?room=CODE` y `/?room=CODE`. **Abrir lobby** = la sala recién creada ya está en `lobby`; el primer giro la pasa a `playing`. **Terminar juego** *(agregado)* pasa a `finished` y la tele muestra el ranking final.
- **Override del reto:** revierte los contadores del resultado anterior y aplica los del nuevo.
- **🔄 Cambiar idea (pedido por el usuario):** para cuando una idea es demasiado difícil o mala. Solo el host. La ronda sigue con el **mismo jugador**: se elige al instante otra idea al azar del mismo tipo (con la misma lógica de `pickPrompt`); la descartada queda `used = true`; se borran los votos de la ronda y se reinician `reveal_at`/`closes_at` (en el reto la ruleta no vuelve a girar: `reveal_at = ahora`). Solo con la ronda antes de `result`. La tele y los celulares lo ven en vivo.
- **Saltar:** cancela la ronda entera (para seguir, el host vuelve a girar). La ronda pasa a `skipped`; la idea queda `used = true` (era mala o repetida); en `sin_repetir` el jugador elegido vuelve a quedar disponible (`picked_in_cycle = false`) *(decisión propia)*.
- **Expulsar:** `active = false` (no se borra, para no romper votos pasados). Deja de ser elegible y de contar en "Votaron X/Y".
- **Reiniciar:** borra rondas, pone contadores en 0, `picked_in_cycle = false`, `cycle = 1`, todas las ideas `used = false`, sala vuelve a `lobby`. Mantiene jugadores e ideas.
- **Modo de ruleta** y **segundos de votación:** editables desde el panel.

### 6.5 Tele (`/tv?room=CODE`)
Vistas según `rooms.status` y la ronda actual: lobby (QR a `NEXT_PUBLIC_SITE_URL/?room=CODE`), ruleta (framer-motion, ~4 s, aterriza en el `target_player_id` que ya decidió el servidor), reto, pregunta con barras ordenadas y "Votaron X/Y", resultado, ranking final. Tipografía enorme, alto contraste, tema oscuro.

---

## 7. Endpoints

| Método y ruta | Quién | Hace |
|---|---|---|
| `POST /api/rooms` | host | Crea sala + ideas precargadas |
| `POST /api/rooms/[code]/players` | invitado | Entra con nombre (sufijo automático) |
| `POST /api/rooms/[code]/prompts` | invitado | Sube reto o pregunta |
| `POST /api/rooms/[code]/spin` | host | `{ type: 'reto' \| 'pregunta' \| 'aleatorio' }` → nueva ronda |
| `POST /api/rounds/[id]/votes` | invitado | Vota (`passed` o `voted_player_id`) |
| `POST /api/rounds/[id]/advance` | tele/host | Transición por tiempo (idempotente) |
| `POST /api/host/login` · `POST /api/host/logout` | host | Abre / cierra la sesión del host |
| `POST /api/host/[action]` | host (sesión) | `close`, `override`, `change-prompt`, `skip`, `reset`, `kick`, `delete-prompt`, `settings`, `finish` |

Cada cuerpo se valida con Zod. Las lecturas no tienen endpoint: se hacen con Supabase `anon` desde el cliente.

---

## 8. Variables de entorno

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
HOST_USERNAME=
HOST_PASSWORD_HASH=          # generar con: npm run hash-password
SESSION_SECRET=              # 32+ caracteres aleatorios
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

`HOST_PIN` del README desaparece. `env.ts` falla al arrancar si falta cualquiera de estas.

En Railway las `NEXT_PUBLIC_*` deben estar definidas **antes del build**, porque Next las incrusta al compilar.

---

## 9. Pruebas

- **TDD con Vitest** en `lib/game/` (todo) y `lib/services/` (con repositorios mockeados).
- Tests de `lib/auth/`: contraseña correcta/incorrecta, cookie válida/expirada/manipulada, bloqueo tras 5 fallos.
- Tests de los esquemas Zod (inputs inválidos, límites: nombre vacío, 21 caracteres, texto vacío).
- Sin tests contra la base real en esta etapa *(decisión propia)*: el checklist manual de README §9 cubre la integración.
- Los tests pasan antes de cada commit.

---

## 10. Puesta en marcha

1. El usuario crea el proyecto en supabase.com y pega `supabase/schema.sql` en el SQL Editor.
2. Copia URL, `anon key` y `service_role key` a `.env.local` (ignorado por git) y a las variables del servicio en Railway.
3. Repo público `canta-o-bebe` en GitHub (JPDavidMoran); Railway → New Project → Deploy from GitHub repo.
4. `NEXT_PUBLIC_SITE_URL` = dominio público de Railway (lo usa el QR).

El `README (1).md` se queda con su nombre y contenido; la guía de puesta en marcha adaptada a Railway va en `NOTAS.md`.

---

## 11. Detalles resueltos en la revisión *(decisiones propias)*

- **Tiempos de la ronda:** `reveal_at = created_at + 4 s`. En el reto, `closes_at = reveal_at + vote_seconds`; en la pregunta, `closes_at = created_at + vote_seconds`.
- **Host tras recargar:** el código de la sala activa se guarda en `localStorage` del host; el panel permite escribir otro código para cambiar de sala.
- **Entrar tarde:** se puede entrar con la sala en `lobby` o `playing`; el jugador nuevo es elegible desde el siguiente giro. Con la sala en `finished` no se puede entrar.
- **Ideas durante el juego:** se pueden subir en cualquier estado salvo `finished`; texto de 1 a 200 caracteres.
- **Código de sala:** si choca con uno existente, se genera otro (hasta 5 intentos y luego error).
- **Ranking:** la tele lo muestra al terminar el juego; el celular muestra un mini-ranking en el lobby.

---

## 12. Lo que queda a criterio del constructor

- Estilo visual exacto (colores, fuentes) dentro de "alto contraste y legible de lejos".
- Forma de la animación de la ruleta y de las transiciones.
- Implementación del logger (sin dependencias o con una librería pequeña).
- Orden de las tareas en el plan.
