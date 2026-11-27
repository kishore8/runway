-- Runway: seasonal rankings of the most valuable companies still being played.
-- Run once in the Supabase SQL editor after 001-004. Safe to run again.
-- Until this runs the game works as before; only the "most valuable companies" list stays empty.

create table if not exists public.company_ranks (
  game_id uuid primary key references public.games(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  season text not null,                -- calendar quarter, e.g. 2026-Q4
  display_name text not null,
  company text not null,
  country text not null default 'in',
  city text not null,
  sector text not null,
  value bigint not null default 0,     -- total value in game units (company + foreign companies + group)
  listed boolean not null default false,
  generation int not null default 1,
  updated_at timestamptz not null default now()
);
create index if not exists company_ranks_season_value on public.company_ranks (season, value desc);
alter table public.company_ranks enable row level security;
drop policy if exists "company ranks are public" on public.company_ranks;
create policy "company ranks are public" on public.company_ranks for select using (true);
-- writes come only from the server (service role)
