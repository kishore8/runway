-- Runway: public leagues, weekly demo day and offers to buy a friend's company. Safe to run again.
-- Everything here is server-only: row level security on, no policies, no grants to the public roles.

-- Public leagues: anyone can find and join them (a college, a company, a city club).
alter table public.leagues add column if not exists is_public boolean not null default false;
create index if not exists leagues_public on public.leagues (is_public) where is_public;

create or replace function public.public_leagues(p_limit int)
returns table (code text, name text, members bigint)
language sql stable security definer set search_path = public as $$
  select l.code, l.name, (select count(*) from league_members m where m.league_id = l.id) as members
  from leagues l where l.is_public
  order by members desc, l.created_at
  limit greatest(1, least(p_limit, 50))
$$;
revoke all on function public.public_leagues(int) from public, anon, authenticated;

-- Demo day: once a week founders put their company up (the pitch is built from the company's own numbers,
-- no free text), and every founder backs up to three companies with 100 pretend points.
create table if not exists public.demo_entries (
  week date not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  game_id uuid not null references public.games(id) on delete cascade,
  display_name text not null,
  company text not null,
  country text not null default 'in',
  city text not null,
  sector text not null,
  pitch jsonb not null default '{}'::jsonb,   -- arr, growth, customers, stage: numbers only
  created_at timestamptz not null default now(),
  primary key (week, user_id)
);
create table if not exists public.demo_backs (
  week date not null,
  voter uuid not null references auth.users(id) on delete cascade,
  target uuid not null references auth.users(id) on delete cascade,
  amount int not null check (amount between 1 and 100),
  primary key (week, voter, target)
);
create table if not exists public.demo_rewards (
  week date not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  rank int not null,
  created_at timestamptz not null default now(),
  primary key (week, user_id)
);
alter table public.demo_entries enable row level security;
alter table public.demo_backs enable row level security;
alter table public.demo_rewards enable row level security;
revoke all on public.demo_entries, public.demo_backs, public.demo_rewards from anon, authenticated;

-- Back a company. One founder can spread at most 100 points a week over at most 3 companies, not their own.
-- Returns 'ok', 'self', 'no_entry', 'too_many' or 'over'.
create or replace function public.demo_back(p_week date, p_voter uuid, p_target uuid, p_amount int)
returns text language plpgsql security definer set search_path = public as $$
declare used int; n int;
begin
  if p_voter = p_target then return 'self'; end if;
  if not exists (select 1 from demo_entries where week = p_week and user_id = p_target) then return 'no_entry'; end if;
  perform 1 from demo_backs where week = p_week and voter = p_voter for update;
  select coalesce(sum(amount), 0), count(*) into used, n from demo_backs where week = p_week and voter = p_voter and target <> p_target;
  if n >= 3 then return 'too_many'; end if;
  if used + p_amount > 100 then return 'over'; end if;
  insert into demo_backs (week, voter, target, amount) values (p_week, p_voter, p_target, p_amount)
    on conflict (week, voter, target) do update set amount = excluded.amount;
  return 'ok';
end $$;
revoke all on function public.demo_back(date, uuid, uuid, int) from public, anon, authenticated;

create or replace function public.demo_table(p_week date)
returns table (user_id uuid, display_name text, company text, country text, city text, sector text, pitch jsonb, backing bigint, backers bigint)
language sql stable security definer set search_path = public as $$
  select e.user_id, e.display_name, e.company, e.country, e.city, e.sector, e.pitch,
         coalesce(sum(b.amount), 0), count(b.voter)
  from demo_entries e left join demo_backs b on b.week = e.week and b.target = e.user_id
  where e.week = p_week
  group by e.user_id, e.display_name, e.company, e.country, e.city, e.sector, e.pitch, e.created_at
  order by 8 desc, e.created_at
$$;
revoke all on function public.demo_table(date) from public, anon, authenticated;

-- Offers to buy a friend's company (league members, same country, both on their own campus).
create table if not exists public.company_offers (
  id uuid primary key default gen_random_uuid(),
  from_user uuid not null references auth.users(id) on delete cascade,
  from_game uuid not null references public.games(id) on delete cascade,
  to_user uuid not null references auth.users(id) on delete cascade,
  to_game uuid not null references public.games(id) on delete cascade,
  price bigint not null check (price > 0),
  status text not null default 'open' check (status in ('open', 'accepted', 'declined', 'withdrawn', 'expired')),
  created_at timestamptz not null default now(),
  decided_at timestamptz
);
create index if not exists company_offers_to on public.company_offers (to_user) where status = 'open';
create index if not exists company_offers_from on public.company_offers (from_user) where status = 'open';
create unique index if not exists company_offers_one_open on public.company_offers (from_user, to_user) where status = 'open';
alter table public.company_offers enable row level security;
revoke all on public.company_offers from anon, authenticated;
