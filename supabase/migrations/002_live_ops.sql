-- Pink Slip to IPO: live operations.
-- Wallet (gems, wildcards), daily missions, rewarded ads, skins, purchases, a live news feed,
-- and city market stats used by the game and the AI game master.
-- As in 001, players can only READ their own rows; every write goes through the game server.

-- ---------- wallet on the profile ----------
alter table public.profiles
  add column if not exists gems int not null default 0 check (gems >= 0),
  add column if not exists skins text[] not null default '{classic}',
  add column if not exists skin text not null default 'classic',
  add column if not exists runs int not null default 0,
  add column if not exists best_ending text;

-- ---------- per-day counters (Indian time): wildcards used, ads watched ----------
create table if not exists public.daily_usage (
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null,
  kind text not null check (kind in ('wildcard','wildcard_bonus','ad_wildcard','ad_boost','ad_gems','ad_interstitial')),
  n int not null default 0,
  primary key (user_id, day, kind)
);
alter table public.daily_usage enable row level security;
create policy "read own usage" on public.daily_usage for select using (auth.uid() = user_id);

-- Atomically add `p_n` to a counter if it stays within `p_cap`. Returns the new value, or -1 if over the cap.
create or replace function public.bump_daily(p_user uuid, p_day date, p_kind text, p_cap int, p_n int default 1)
returns int language plpgsql security definer set search_path = public as $$
declare v int;
begin
  insert into daily_usage (user_id, day, kind, n) values (p_user, p_day, p_kind, 0)
  on conflict (user_id, day, kind) do nothing;
  update daily_usage set n = n + p_n
   where user_id = p_user and day = p_day and kind = p_kind and n + p_n <= p_cap
  returning n into v;
  return coalesce(v, -1);
end $$;
revoke all on function public.bump_daily(uuid, date, text, int, int) from public, anon, authenticated;

-- Atomically change the gem balance. Returns the new balance, or -1 if it would go below zero.
create or replace function public.add_gems(p_user uuid, p_delta int)
returns int language plpgsql security definer set search_path = public as $$
declare v int;
begin
  update profiles set gems = gems + p_delta where id = p_user and gems + p_delta >= 0 returning gems into v;
  return coalesce(v, -1);
end $$;
revoke all on function public.add_gems(uuid, int) from public, anon, authenticated;

-- ---------- rewarded ads ----------
-- The browser asks for a ticket before showing an ad and redeems it afterwards.
-- Web ads can't be verified server-side, so tickets enforce a minimum watch time, single use and daily caps.
create table if not exists public.ad_tickets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('wildcard','boost','gems')),
  created_at timestamptz not null default now(),
  redeemed_at timestamptz
);
create index if not exists ad_tickets_user on public.ad_tickets (user_id, created_at desc);
alter table public.ad_tickets enable row level security;

-- ---------- daily missions ----------
-- One row per player per day. `missions` holds [{id, goal, base, gems, claimed}], where `base` is the
-- stat value at the start of the day, so progress = current stat - base.
create table if not exists public.daily_missions (
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null,
  game_id uuid,
  missions jsonb not null,
  primary key (user_id, day)
);
alter table public.daily_missions enable row level security;
create policy "read own missions" on public.daily_missions for select using (auth.uid() = user_id);

-- Claims one finished mission exactly once and pays its gems. Returns the gem balance, or -1.
create or replace function public.claim_mission(p_user uuid, p_day date, p_id text)
returns int language plpgsql security definer set search_path = public as $$
declare g int; v int;
begin
  update daily_missions d
     set missions = (select jsonb_agg(case when m->>'id' = p_id then m || '{"claimed": true}'::jsonb else m end)
                       from jsonb_array_elements(d.missions) m)
   where d.user_id = p_user and d.day = p_day
     and exists (select 1 from jsonb_array_elements(d.missions) m
                  where m->>'id' = p_id and coalesce((m->>'claimed')::boolean, false) = false)
  returning (select (m->>'gems')::int from jsonb_array_elements(d.missions) m where m->>'id' = p_id) into g;
  if g is null then return -1; end if;
  update profiles set gems = gems + g where id = p_user returning gems into v;
  return coalesce(v, -1);
end $$;
revoke all on function public.claim_mission(uuid, date, text) from public, anon, authenticated;

-- ---------- real-money purchases (off until PAYMENTS_ENABLED=true) ----------
create table if not exists public.purchases (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  provider text not null default 'razorpay',
  provider_order_id text unique,
  provider_payment_id text unique,
  sku text not null,
  amount_paise int not null check (amount_paise > 0),
  gems int not null default 0,
  status text not null default 'created' check (status in ('created','paid','failed','refunded')),
  created_at timestamptz not null default now(),
  paid_at timestamptz
);
alter table public.purchases enable row level security;
create policy "read own purchases" on public.purchases for select using (auth.uid() = user_id);

-- ---------- live news feed (public, pushed to browsers with Supabase Realtime) ----------
create table if not exists public.news (
  id bigserial primary key,
  city text not null,
  sector text not null,
  kind text not null,
  text text not null check (char_length(text) <= 160),
  created_at timestamptz not null default now()
);
create index if not exists news_recent on public.news (created_at desc);
create index if not exists news_city on public.news (city, created_at desc);
alter table public.news enable row level security;
create policy "anyone reads news" on public.news for select using (true);
-- Realtime: broadcast new rows to subscribed browsers
do $$ begin
  alter publication supabase_realtime add table public.news;
exception when others then null; end $$;

-- ---------- city markets and leagues ----------
create index if not exists games_city_sector_active on public.games (city, sector) where status = 'active';

-- How many active companies share the player's city and sector (crowding), and the city's total.
create or replace function public.city_market(p_city text, p_sector text, p_user uuid)
returns table (same int, city_total int) language sql stable security definer set search_path = public as $$
  select
    count(*) filter (where sector = p_sector and user_id <> p_user)::int,
    count(*)::int
  from games where status = 'active' and city = p_city;
$$;
revoke all on function public.city_market(text, text, uuid) from public, anon, authenticated;

-- Live league for a city: the biggest active companies there right now.
create or replace function public.city_league(p_city text, p_limit int default 20)
returns table (display_name text, company text, sector text, peak_arr bigint, cities int)
language sql stable security definer set search_path = public as $$
  select p.display_name, g.company, g.sector, g.peak_arr, coalesce(jsonb_array_length(g.state->'cities'), 1)
  from games g join profiles p on p.id = g.user_id
  where g.status = 'active' and g.city = p_city
  order by g.peak_arr desc
  limit least(p_limit, 50);
$$;
revoke all on function public.city_league(text, int) from public, anon, authenticated;

-- Housekeeping: keep the news feed and ad tickets small. Schedule with pg_cron if available:
--   select cron.schedule('trim-news', '0 * * * *', $$delete from news where created_at < now() - interval '3 days'$$);
--   select cron.schedule('trim-tickets', '15 * * * *', $$delete from ad_tickets where created_at < now() - interval '2 days'$$);
