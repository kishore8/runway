-- 029: saved companies for the India game (/india). One active company per player; ended ones are kept for history.
-- The server (service role) reads and writes; players reach their own rows only through /api/india. Safe to run twice.

create table if not exists public.india_games (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  state jsonb not null,
  version int not null default 0,          -- goes up on every save; a save from an older version is refused
  status text not null default 'active' check (status in ('active', 'ended')),
  company text,
  sector text,
  week int not null default 0,
  ending text,
  payout bigint not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  ended_at timestamptz
);
create unique index if not exists india_games_one_active on public.india_games (user_id) where status = 'active';
create index if not exists india_games_ended on public.india_games (ended_at desc) where status = 'ended';

alter table public.india_games enable row level security;
-- no policies: only the server's service role can read or write.

-- check: select status, count(*) from public.india_games group by 1;
