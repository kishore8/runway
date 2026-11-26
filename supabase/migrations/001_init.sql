-- Pink Slip to IPO: initial schema.
-- The game server writes with the service role key. Players can only READ their own data.
-- Run this in the Supabase SQL editor, or with `supabase db push`.

create extension if not exists pgcrypto;

-- Player profiles (one per auth user)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'Founder' check (char_length(display_name) between 1 and 24),
  badges text[] not null default '{}',
  streak int not null default 0,
  last_play_date date,
  created_at timestamptz not null default now()
);

-- One row per company (a "run"). The full game state lives in `state`.
create table if not exists public.games (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'active' check (status in ('active','ended')),
  state jsonb not null,
  version int not null default 1,
  company text not null,
  sector text not null,
  city text not null,
  ending text,
  worth bigint not null default 0,
  peak_arr bigint not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  ended_at timestamptz
);
create index if not exists games_user_active on public.games (user_id) where status = 'active';
-- At most one active company per player
create unique index if not exists games_one_active on public.games (user_id) where status = 'active';

-- Append-only log of every action: anti-cheat audits, replays and analytics
create table if not exists public.game_actions (
  id bigserial primary key,
  game_id uuid not null references public.games(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  type text not null,
  payload jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index if not exists game_actions_game on public.game_actions (game_id, id);

-- Best result per player, written only by the server
create table if not exists public.scores (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null,
  company text not null,
  sector text not null,
  city text not null,
  ending text not null,
  worth bigint not null default 0,
  peak_arr bigint not null default 0,
  updated_at timestamptz not null default now()
);
create index if not exists scores_rank on public.scores (worth desc, peak_arr desc);

-- AI usage per player per day, for rate limiting and cost control
create table if not exists public.ai_usage (
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null,
  calls int not null default 0,
  primary key (user_id, day)
);

-- Library of approved events (seed content now, AI-generated content later)
create table if not exists public.event_library (
  id uuid primary key default gen_random_uuid(),
  sector text,
  city text,
  stage text not null default 'any',
  data jsonb not null,
  source text not null default 'seed' check (source in ('seed','ai','editor')),
  approved boolean not null default false,
  created_at timestamptz not null default now()
);

-- Row Level Security: on for every table. With no insert/update/delete policies,
-- only the service role (the game server) can write.
alter table public.profiles enable row level security;
alter table public.games enable row level security;
alter table public.game_actions enable row level security;
alter table public.scores enable row level security;
alter table public.ai_usage enable row level security;
alter table public.event_library enable row level security;

create policy "read own profile" on public.profiles for select using (auth.uid() = id);
create policy "read own games" on public.games for select using (auth.uid() = user_id);
create policy "read own actions" on public.game_actions for select using (auth.uid() = user_id);
create policy "anyone reads the leaderboard" on public.scores for select using (true);
create policy "read own ai usage" on public.ai_usage for select using (auth.uid() = user_id);
create policy "read approved events" on public.event_library for select using (approved);

-- Atomic AI usage counter. Returns the new count for today.
create or replace function public.bump_ai_usage(p_user uuid)
returns int language plpgsql security definer set search_path = public as $$
declare n int;
begin
  insert into ai_usage (user_id, day, calls) values (p_user, current_date, 1)
  on conflict (user_id, day) do update set calls = ai_usage.calls + 1
  returning calls into n;
  return n;
end $$;
revoke all on function public.bump_ai_usage(uuid) from public, anon, authenticated;
