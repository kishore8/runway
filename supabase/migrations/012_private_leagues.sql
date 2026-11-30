-- Runway: private leagues. Friends join with a code and compete each week. Safe to run again.
-- Everything here is server-only: row level security on, no policies, no grants to the public roles.

create table if not exists public.leagues (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[A-Z2-9]{6}$'),
  name text not null check (char_length(name) between 3 and 30),
  owner uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.league_members (
  league_id uuid not null references public.leagues(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (league_id, user_id)
);
create index if not exists league_members_user on public.league_members (user_id);

-- Each company's value at the start of each week (Monday, UTC), so leagues can rank weekly growth.
create table if not exists public.company_week (
  game_id uuid not null references public.games(id) on delete cascade,
  week date not null,
  start_value bigint not null,
  primary key (game_id, week)
);

alter table public.leagues enable row level security;
alter table public.league_members enable row level security;
alter table public.company_week enable row level security;
revoke all on public.leagues, public.league_members, public.company_week from anon, authenticated;

-- Join with all the checks in one step, so two quick joins can't go over the limits.
-- Returns: 'ok', 'already', 'no_league', 'full' or 'too_many'.
create or replace function public.join_league(p_user uuid, p_code text, p_max_members int, p_max_leagues int)
returns text language plpgsql security definer set search_path = public as $$
declare l uuid;
begin
  select id into l from leagues where code = upper(p_code) for update;
  if l is null then return 'no_league'; end if;
  if exists (select 1 from league_members where league_id = l and user_id = p_user) then return 'already'; end if;
  if (select count(*) from league_members where league_id = l) >= p_max_members then return 'full'; end if;
  if (select count(*) from league_members where user_id = p_user) >= p_max_leagues then return 'too_many'; end if;
  insert into league_members (league_id, user_id) values (l, p_user);
  return 'ok';
end $$;
revoke all on function public.join_league(uuid, text, int, int) from public, anon, authenticated;

-- Leave a league. The owner's role passes to the longest-standing member; an empty league is deleted.
create or replace function public.leave_league(p_user uuid, p_league uuid)
returns void language plpgsql security definer set search_path = public as $$
declare nxt uuid;
begin
  delete from league_members where league_id = p_league and user_id = p_user;
  if exists (select 1 from leagues where id = p_league and owner = p_user) then
    select user_id into nxt from league_members where league_id = p_league order by joined_at limit 1;
    if nxt is null then delete from leagues where id = p_league;
    else update leagues set owner = nxt where id = p_league; end if;
  end if;
end $$;
revoke all on function public.leave_league(uuid, uuid) from public, anon, authenticated;

-- One row per member: their latest company this season and its value at the start of this week and last week.
create or replace function public.league_table(p_league uuid, p_season text, p_week date)
returns table (user_id uuid, display_name text, company text, country text, city text, sector text,
               value bigint, week_start bigint, prev_start bigint, joined_at timestamptz)
language sql stable security definer set search_path = public as $$
  select m.user_id, coalesce(p.display_name, 'Founder'), c.company, c.country, c.city, c.sector,
         c.value, w.start_value, w0.start_value, m.joined_at
  from league_members m
  left join profiles p on p.id = m.user_id
  left join lateral (
    select r.* from company_ranks r where r.user_id = m.user_id and r.season = p_season
    order by r.updated_at desc limit 1) c on true
  left join company_week w on w.game_id = c.game_id and w.week = p_week
  left join company_week w0 on w0.game_id = c.game_id and w0.week = p_week - 7
  where m.league_id = p_league
$$;
revoke all on function public.league_table(uuid, text, date) from public, anon, authenticated;
