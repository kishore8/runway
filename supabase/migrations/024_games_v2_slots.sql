-- 024: the rebuilt game gets its extras: season companies, team companies and league tables.
-- Run after 023. Safe to run twice.

alter table public.games_v2 add column if not exists slot text not null default 'main';
alter table public.games_v2 add column if not exists season text;
alter table public.games_v2 add column if not exists team_code text;
alter table public.games_v2 add column if not exists value bigint not null default 0;
alter table public.games_v2 add column if not exists value_start bigint not null default 0;
do $$ begin
  alter table public.games_v2 add constraint games_v2_slot_ok check (slot in ('main', 'season', 'team'));
exception when duplicate_object then null; end $$;

-- one active company per player per slot (was: per player)
drop index if exists public.games_v2_one_active;
create unique index if not exists games_v2_one_active_slot on public.games_v2 (user_id, slot) where status = 'active';
create unique index if not exists games_v2_team_code on public.games_v2 (team_code) where team_code is not null and status = 'active';
create index if not exists games_v2_season on public.games_v2 (season, slot) where season is not null;

-- people who run a team company together (the owner is a member too)
create table if not exists public.g2_members (
  game_id uuid not null references public.games_v2(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'member' check (role in ('owner', 'member')),
  joined_at timestamptz not null default now(),
  primary key (game_id, user_id)
);
create index if not exists g2_members_user on public.g2_members (user_id);

-- company value at the start of each week and season, for league and season tables
create table if not exists public.g2_snap (
  user_id uuid not null references auth.users(id) on delete cascade,
  slot text not null default 'main',
  period text not null,          -- 'w:2026-12-07' (week start) or 's:2026-11-30' (season start)
  value bigint not null,
  created_at timestamptz not null default now(),
  primary key (user_id, slot, period)
);

alter table public.g2_members enable row level security;
alter table public.g2_snap enable row level security;
-- no policies: the server's service role reads and writes these.

-- check: select (select count(*) from information_schema.columns where table_name = 'games_v2' and column_name in ('slot', 'season', 'team_code', 'value', 'value_start')) = 5 as games_v2_slots_ok, to_regclass('public.g2_members') is not null as members_ok, to_regclass('public.g2_snap') is not null as snap_ok;
