-- 036: rivals who are other players' companies.
--
-- rival_copies: how each company in the fight for a city fights (what it is good at, the plays its founder uses). A copy
-- of it can then turn up as the rival in another player's city. One row per company, replaced as it plays.
-- rival_reports: what happened to that copy, so its owner hears about it the next time they play. Read once.
--
-- Both are written and read only by the server (service role). Players never see these tables: a browser is told the
-- other company's name and nothing that leads to its owner. Rows go when the company or the account does.
create table if not exists public.rival_copies (
  game_id uuid primary key references public.games (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  company text not null check (char_length(company) between 2 and 24),
  sector text not null,
  city text not null,
  strength int not null check (strength between 0 and 100),
  body jsonb not null,
  updated_at timestamptz not null default now()
);
-- "companies of my trade, about as strong as mine, played lately"
create index if not exists rival_copies_match on public.rival_copies (sector, strength, updated_at desc);
create index if not exists rival_copies_user on public.rival_copies (user_id);
alter table public.rival_copies enable row level security;
revoke all on public.rival_copies from anon, authenticated;

create table if not exists public.rival_reports (
  id uuid primary key default gen_random_uuid(),
  to_game uuid not null references public.games (id) on delete cascade,
  from_game uuid not null references public.games (id) on delete cascade,
  city text not null,
  district text not null,
  won boolean not null, -- true: the copy held; false: it was beaten
  by jsonb not null,    -- the company that came, as a copy, so it can be met in return
  seen boolean not null default false,
  day date not null default current_date,
  created_at timestamptz not null default now(),
  -- one company can bring another at most one piece of news a day, whatever it does
  unique (to_game, from_game, day)
);
create index if not exists rival_reports_unseen on public.rival_reports (to_game, created_at) where not seen;
create index if not exists rival_reports_from on public.rival_reports (from_game);
alter table public.rival_reports enable row level security;
revoke all on public.rival_reports from anon, authenticated;
