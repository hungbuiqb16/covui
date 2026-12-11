-- Cloud sync for signed-in players: puzzle profile/history and games played against the AI.
-- Every table is private to its owner (Row Level Security on `user_id = auth.uid()`).

-- ---------------------------------------------------------------------------
-- Puzzle profile: one row per player (Glicko-2 rating + solve streak)
-- ---------------------------------------------------------------------------
create table public.puzzle_profiles (
  user_id         uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  rating          double precision not null default 1500,
  rd              double precision not null default 350,
  vol             double precision not null default 0.06,
  streak          integer not null default 0,
  best_streak     integer not null default 0,
  -- Time of the newest attempt the rating includes; decides which side wins when merging devices.
  last_attempt_at timestamptz,
  updated_at      timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Puzzle attempts (one row per solved / failed puzzle)
-- ---------------------------------------------------------------------------
create table public.puzzle_attempts (
  user_id       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  puzzle_id     text not null,
  mode          text not null,
  solved        boolean not null,
  ms            integer not null,
  puzzle_rating integer not null,
  rating_before integer not null,
  rating_after  integer not null,
  tags          text[] not null default '{}',
  played_at     timestamptz not null,
  -- Daily mode: the date of the daily puzzle (YYYY-MM-DD).
  day           text,
  primary key (user_id, played_at, puzzle_id)
);

-- ---------------------------------------------------------------------------
-- Puzzle Rush / Survival runs
-- ---------------------------------------------------------------------------
create table public.puzzle_runs (
  user_id   uuid not null default auth.uid() references auth.users (id) on delete cascade,
  variant   text not null check (variant in ('rush3', 'rush5', 'survival')),
  score     integer not null,
  played_at timestamptz not null,
  primary key (user_id, variant, played_at)
);

-- ---------------------------------------------------------------------------
-- Games against Stockfish
-- ---------------------------------------------------------------------------
create table public.games (
  -- Generated on the client so the same game is never inserted twice.
  id           uuid primary key,
  user_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  player_color text not null check (player_color in ('w', 'b')),
  difficulty   text not null,
  outcome      text not null check (outcome in ('win', 'loss', 'draw')),
  reason       text not null,
  moves        text[] not null,
  pgn          text not null,
  hints_used   integer not null default 0,
  played_at    timestamptz not null,
  created_at   timestamptz not null default now()
);

create index games_user_played_at_idx on public.games (user_id, played_at desc);

-- ---------------------------------------------------------------------------
-- Row Level Security: a player can only see and change their own rows
-- ---------------------------------------------------------------------------
alter table public.puzzle_profiles enable row level security;
alter table public.puzzle_attempts enable row level security;
alter table public.puzzle_runs     enable row level security;
alter table public.games           enable row level security;

create policy "Own puzzle profile" on public.puzzle_profiles
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Own puzzle attempts" on public.puzzle_attempts
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Own puzzle runs" on public.puzzle_runs
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Own games" on public.games
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
