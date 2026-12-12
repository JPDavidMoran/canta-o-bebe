-- Canta o Bebe — esquema completo. Pegar entero en Supabase → SQL Editor → Run.
-- Basado en README §5, con los cambios documentados en NOTAS.md.

create table if not exists rooms (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  status text not null default 'lobby' check (status in ('lobby', 'playing', 'finished')),
  roulette_mode text not null default 'sin_repetir' check (roulette_mode in ('sin_repetir', 'con_repetir')),
  cycle int not null default 1,
  vote_seconds int not null default 30 check (vote_seconds between 10 and 180),
  current_round_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists players (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references rooms(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 30),
  active boolean not null default true,
  picked_in_cycle boolean not null default false,
  songs int not null default 0,
  shots int not null default 0,
  challenges_done int not null default 0,
  created_at timestamptz not null default now(),
  unique (room_id, name)
);

create table if not exists prompts (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references rooms(id) on delete cascade,
  type text not null check (type in ('reto', 'pregunta')),
  text text not null check (char_length(text) between 1 and 300),
  author_id uuid references players(id) on delete set null, -- null = precargado
  used boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists rounds (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references rooms(id) on delete cascade,
  type text not null check (type in ('reto', 'pregunta')),
  prompt_id uuid references prompts(id) on delete set null,
  target_player_id uuid references players(id) on delete set null, -- solo en retos
  status text not null default 'spinning' check (status in ('spinning', 'revealed', 'voting', 'result', 'skipped')),
  result jsonb, -- {"outcome":"pass"|"fail"} o {"winners":[uuid,...]}
  reveal_at timestamptz,
  closes_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists votes (
  id uuid primary key default gen_random_uuid(),
  round_id uuid not null references rounds(id) on delete cascade,
  room_id uuid not null references rooms(id) on delete cascade,
  voter_id uuid not null references players(id) on delete cascade,
  voted_player_id uuid references players(id) on delete set null, -- preguntas
  passed boolean, -- retos: true = cumplió
  created_at timestamptz not null default now(),
  unique (round_id, voter_id)
);

create index if not exists players_room_idx on players (room_id);
create index if not exists prompts_room_idx on prompts (room_id, type);
create index if not exists rounds_room_idx on rounds (room_id);
create index if not exists votes_round_idx on votes (round_id);
create index if not exists votes_room_idx on votes (room_id);

-- Suma (o resta, en un override) contadores de forma atómica; nunca baja de 0.
create or replace function apply_player_stats(
  p_player_id uuid, p_songs int, p_shots int, p_challenges_done int
) returns void language sql security definer set search_path = public as $$
  update players set
    songs = greatest(0, songs + p_songs),
    shots = greatest(0, shots + p_shots),
    challenges_done = greatest(0, challenges_done + p_challenges_done)
  where id = p_player_id;
$$;
revoke execute on function apply_player_stats(uuid, int, int, int) from public, anon, authenticated;

-- Permisos explícitos para la Data API, por si el proyecto se creó sin
-- "Grant API access to new tables automatically". RLS sigue limitando a anon a solo leer.
grant usage on schema public to anon, authenticated, service_role;
grant select on rooms, players, prompts, rounds, votes to anon, authenticated;
grant all on rooms, players, prompts, rounds, votes to service_role;
grant execute on function apply_player_stats(uuid, int, int, int) to service_role;

-- Seguridad (nivel fiesta): lectura pública, ninguna escritura desde el cliente.
-- Todas las escrituras pasan por el servidor con la service role key.
alter table rooms enable row level security;
alter table players enable row level security;
alter table prompts enable row level security;
alter table rounds enable row level security;
alter table votes enable row level security;

drop policy if exists "public read" on rooms;
drop policy if exists "public read" on players;
drop policy if exists "public read" on prompts;
drop policy if exists "public read" on rounds;
drop policy if exists "public read" on votes;
create policy "public read" on rooms for select to anon, authenticated using (true);
create policy "public read" on players for select to anon, authenticated using (true);
create policy "public read" on prompts for select to anon, authenticated using (true);
create policy "public read" on rounds for select to anon, authenticated using (true);
create policy "public read" on votes for select to anon, authenticated using (true);

-- Realtime en las 5 tablas (equivale a activarlo en Database → Replication).
do $$
declare t text;
begin
  foreach t in array array['rooms', 'players', 'prompts', 'rounds', 'votes'] loop
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t
    ) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;
