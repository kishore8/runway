-- Pink Slip to IPO: endless play.
-- Serial-founder reputation, weekly city seasons, live events from real news, and raids between players.

-- ---------- serial founder ----------
alter table public.profiles
  add column if not exists rep int not null default 0;

-- ---------- raid matchmaking data, kept on each game row by the server ----------
alter table public.games
  add column if not exists trophies int not null default 0,
  add column if not exists defense int not null default 0,
  add column if not exists listed boolean not null default false;
create index if not exists games_raidable on public.games (trophies) where status = 'active' and defense > 0;

-- ---------- weekly seasons (one board per city, IST weeks like 2026-W48) ----------
create table if not exists public.season_scores (
  season text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  city text not null,
  display_name text not null,
  company text not null,
  points int not null default 0,
  updated_at timestamptz not null default now(),
  primary key (season, user_id)
);
create index if not exists season_board on public.season_scores (season, city, points desc);
alter table public.season_scores enable row level security;
create policy "anyone reads seasons" on public.season_scores for select using (true);

create or replace function public.add_season_points(p_user uuid, p_season text, p_city text, p_name text, p_co text, p_pts int)
returns int language plpgsql security definer set search_path = public as $$
declare v int;
begin
  insert into season_scores (season, user_id, city, display_name, company, points)
  values (p_season, p_user, p_city, left(p_name, 24), left(p_co, 24), greatest(0, least(p_pts, 1000)))
  on conflict (season, user_id) do update
    set points = season_scores.points + greatest(0, least(p_pts, 1000)),
        city = excluded.city, display_name = excluded.display_name, company = excluded.company, updated_at = now()
  returning points into v;
  return v;
end $$;
revoke all on function public.add_season_points(uuid, text, text, text, text, int) from public, anon, authenticated;

-- Rewards for a finished season: one row per player per season, so a reward is paid once.
create table if not exists public.season_rewards (
  season text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  city text not null,
  rank int not null,
  gems int not null,
  created_at timestamptz not null default now(),
  primary key (season, user_id)
);
alter table public.season_rewards enable row level security;
create policy "read own season rewards" on public.season_rewards for select using (auth.uid() = user_id);

-- A player's rank in a season's city board (1 = top), or null.
create or replace function public.season_rank(p_season text, p_user uuid)
returns table (city text, rank int, points int) language sql stable security definer set search_path = public as $$
  select s.city, r.rank::int, s.points from season_scores s
  join lateral (select count(*) + 1 as rank from season_scores o where o.season = s.season and o.city = s.city and o.points > s.points) r on true
  where s.season = p_season and s.user_id = p_user;
$$;
revoke all on function public.season_rank(text, uuid) from public, anon, authenticated;

-- ---------- live events written each week from real news ----------
create table if not exists public.live_events (
  id uuid primary key default gen_random_uuid(),
  week text not null unique,
  headline text not null,
  source_url text,
  card jsonb not null,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
alter table public.live_events enable row level security;
create policy "anyone reads live events" on public.live_events for select using (active);

-- ---------- raids between players ----------
create table if not exists public.raids (
  id uuid primary key default gen_random_uuid(),
  attacker uuid not null references auth.users(id) on delete cascade,
  defender uuid not null references auth.users(id) on delete cascade,
  attacker_name text not null,
  attacker_co text not null,
  defender_co text not null,
  won boolean not null,
  loot bigint not null default 0,
  seen boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists raids_defender on public.raids (defender, seen, created_at desc);
create index if not exists raids_attacker on public.raids (attacker, created_at desc);
alter table public.raids enable row level security;
create policy "read raids you were in" on public.raids for select using (auth.uid() = attacker or auth.uid() = defender);

-- Opponents near a player's trophy count, excluding anyone raided in the last 10 minutes.
create or replace function public.raid_targets(p_user uuid, p_trophies int)
returns table (user_id uuid, display_name text, company text, city text, trophies int, defense int)
language sql stable security definer set search_path = public as $$
  select g.user_id, p.display_name, g.company, g.city, g.trophies, g.defense
  from games g join profiles p on p.id = g.user_id
  where g.status = 'active' and g.defense > 0 and g.user_id <> p_user
    and not exists (select 1 from raids r where r.defender = g.user_id and r.created_at > now() - interval '10 minutes')
  order by abs(g.trophies - p_trophies), g.user_id
  limit 3;
$$;
revoke all on function public.raid_targets(uuid, int) from public, anon, authenticated;

-- Housekeeping (schedule with pg_cron): the action log is the fastest-growing table.
--   select cron.schedule('trim-actions', '30 3 * * *', $$delete from game_actions where created_at < now() - interval '30 days'$$);
--   select cron.schedule('trim-raids', '45 3 * * *', $$delete from raids where created_at < now() - interval '14 days'$$);
