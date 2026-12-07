-- 023: saves for the rebuilt game (lib/engine2). One active company per player; ended ones are kept.
-- The server (service role) reads and writes; players never touch this table directly.

create table if not exists public.games_v2 (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  state jsonb not null,
  version int not null default 0,
  status text not null default 'active' check (status in ('active', 'ended')),
  company text,
  sector text,
  ending text,
  payout bigint not null default 0,
  months int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  ended_at timestamptz
);
create unique index if not exists games_v2_one_active on public.games_v2 (user_id) where status = 'active';
create index if not exists games_v2_ended on public.games_v2 (ended_at desc) where status = 'ended';

alter table public.games_v2 enable row level security;
-- no policies: only the server's service role can read or write.

-- check: select to_regclass('public.games_v2') is not null as games_v2_ok;
