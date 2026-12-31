-- 042: the open market's news.
--
-- A founder with no league friend in their market competes with another founder's company (the open market). What
-- happens to that company in the other founder's game is worth telling its owner: that it is somebody's rival now,
-- how they answered its price cut, that their company's story ended. One row per piece of news, read once.
--
-- `at` is the month of the game the news comes from. With it the same news is one row however often it is offered:
-- (to_game, from_game, kind, at) is unique, so the server can offer it after every move.
--
-- Written and read only by the server (service role), like the rival tables of 036. A browser is told the other
-- company's name and nothing that leads to its owner. Rows go when either company or its account does.
--
-- The game runs without this table: with it missing, no news is written or read and nothing else changes.
create table if not exists public.market_reports (
  id uuid primary key default gen_random_uuid(),
  to_game uuid not null references public.games (id) on delete cascade,
  from_game uuid not null references public.games (id) on delete cascade,
  kind text not null check (kind in ('met', 'answer', 'ended')),
  how text not null default '' check (char_length(how) <= 20), -- answer: price, product or held; ended: the ending
  company text not null check (char_length(company) between 2 and 24), -- the company the news comes from
  city text not null check (char_length(city) <= 40),
  at int not null check (at >= 0),
  seen boolean not null default false,
  created_at timestamptz not null default now(),
  check (to_game <> from_game),
  unique (to_game, from_game, kind, at)
);
create index if not exists market_reports_unseen on public.market_reports (to_game, created_at) where not seen;
create index if not exists market_reports_from on public.market_reports (from_game);
alter table public.market_reports enable row level security;
revoke all on public.market_reports from anon, authenticated;
