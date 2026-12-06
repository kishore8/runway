-- Runway: more than one company per player, season runs and co-founded companies. Safe to run again.
--
-- slot   'main'   the player's own company (what every game was before this migration)
--        'season' a season-run company: everyone who joins a four-week season shares one economy
--        'team'   a company started together with friends (co-founder mode); members are in game_members
-- A player has at most one active company per slot. Before this migration the limit was one in total.

alter table public.games add column if not exists slot text not null default 'main';
alter table public.games add column if not exists season text;          -- season runs: the season's first Monday, YYYY-MM-DD
alter table public.games add column if not exists team_code text;       -- team companies: the invite code friends join with
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'games_slot_check') then
    alter table public.games add constraint games_slot_check check (slot in ('main', 'season', 'team'));
  end if;
end $$;
drop index if exists public.games_one_active;
create unique index if not exists games_one_active_slot on public.games (user_id, slot) where status = 'active';
create unique index if not exists games_team_code on public.games (team_code) where team_code is not null;
create index if not exists games_season on public.games (season) where slot = 'season';

-- Which company a ranking row belongs to, so league tables keep using each player's own company.
alter table public.company_ranks add column if not exists slot text not null default 'main';

-- Co-founders of a team company (the founder who started it is a member too).
create table if not exists public.game_members (
  game_id uuid not null references public.games(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('ceo', 'cto', 'coo')),
  name text not null default 'Founder',
  share numeric not null default 0 check (share >= 0 and share <= 100),
  joined_at timestamptz not null default now(),
  primary key (game_id, user_id),
  unique (game_id, role)
);
create index if not exists game_members_user on public.game_members (user_id);
alter table public.game_members enable row level security;
revoke all on public.game_members from anon, authenticated;

-- Join a team company with its code, in one step so two people can't take the same role.
-- Returns 'ok', 'no_team', 'already', 'busy' (already in another active team company), 'taken' or 'full'.
create or replace function public.join_team(p_user uuid, p_code text, p_role text, p_name text)
returns text language plpgsql security definer set search_path = public as $$
declare g uuid;
begin
  select id into g from games where team_code = upper(p_code) and status = 'active' and slot = 'team' for update;
  if g is null then return 'no_team'; end if;
  if exists (select 1 from game_members where game_id = g and user_id = p_user) then return 'already'; end if;
  if exists (select 1 from game_members m join games x on x.id = m.game_id
             where m.user_id = p_user and x.status = 'active' and x.slot = 'team') then return 'busy'; end if;
  if (select count(*) from game_members where game_id = g) >= 3 then return 'full'; end if;
  if exists (select 1 from game_members where game_id = g and role = p_role) then return 'taken'; end if;
  insert into game_members (game_id, user_id, role, name) values (g, p_user, p_role, left(coalesce(p_name, 'Founder'), 24));
  return 'ok';
end $$;
revoke all on function public.join_team(uuid, text, text, text) from public, anon, authenticated;

-- Season-run table: every season company with its value now and where it started this season.
create or replace function public.season_run_table(p_season text)
returns table (game_id uuid, user_id uuid, display_name text, company text, country text, city text, sector text,
               value bigint, start_value bigint, status text, ending text)
language sql stable security definer set search_path = public as $$
  select g.id, g.user_id, coalesce(p.display_name, 'Founder'), coalesce(r.company, g.company), coalesce(r.country, 'in'),
         g.city, g.sector, r.value,
         (select w.start_value from company_week w where w.game_id = g.id order by w.week limit 1),
         g.status, g.ending
  from games g
  left join profiles p on p.id = g.user_id
  left join company_ranks r on r.game_id = g.id
  where g.slot = 'season' and g.season = p_season
$$;
revoke all on function public.season_run_table(text) from public, anon, authenticated;

-- League tables (migration 017) use each player's own company, not their season or team company.
create or replace function public.league_table_v2(p_league uuid, p_season text, p_week date, p_season_start date)
returns table (user_id uuid, display_name text, company text, country text, city text, sector text,
               value bigint, week_start bigint, prev_start bigint, season_start bigint, prev_season_start bigint, joined_at timestamptz)
language sql stable security definer set search_path = public as $$
  select m.user_id, coalesce(p.display_name, 'Founder'), c.company, c.country, c.city, c.sector,
         c.value, w.start_value, w0.start_value,
         (select s.start_value from company_week s where s.game_id = c.game_id and s.week >= p_season_start order by s.week limit 1),
         (select s.start_value from company_week s where s.game_id = c.game_id and s.week >= p_season_start - 28 and s.week < p_season_start order by s.week limit 1),
         m.joined_at
  from league_members m
  left join profiles p on p.id = m.user_id
  left join lateral (
    select r.* from company_ranks r where r.user_id = m.user_id and r.season = p_season and r.slot = 'main'
    order by r.updated_at desc limit 1) c on true
  left join company_week w on w.game_id = c.game_id and w.week = p_week
  left join company_week w0 on w0.game_id = c.game_id and w0.week = p_week - 7
  where m.league_id = p_league
$$;
revoke all on function public.league_table_v2(uuid, text, date, date) from public, anon, authenticated;
