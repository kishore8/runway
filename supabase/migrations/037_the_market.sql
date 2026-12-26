-- 037: The Market. One event for everybody, sent from /desk, with a warning before it lands.
--
-- market_events:  what was sent. Taking one back sets cancelled_at; nothing is ever deleted.
-- market_results: how each company met it, written by the server when it lands and when it is over. The table of who came
--                 through is made from this.
-- market_log:     everything done on the desk, by whom. Rows can be added and never changed or removed, by anyone who
--                 uses the API, the service role included.
--
-- All three are for the server only.
create table if not exists public.market_events (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('twist', 'boss')),
  title text not null check (char_length(title) between 4 and 70),
  body text not null check (char_length(body) between 10 and 300),
  up text[] not null check (cardinality(up) >= 1),     -- trades that win
  down text[] not null check (cardinality(down) >= 1), -- trades that lose
  pct int not null check (pct between 3 and 25),
  months int not null check (months between 2 and 5),
  warn int not null check (warn between 1 and 2),
  turf text check (turf in ('attack', 'price', 'service', 'product', 'name')),
  reach jsonb not null default '{}',                   -- what the preview said when it was sent
  starts_at timestamptz not null,
  ends_at timestamptz not null check (ends_at > starts_at),
  cancelled_at timestamptz,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  check (not (up && down))
);
create index if not exists market_events_live on public.market_events (ends_at desc);
alter table public.market_events enable row level security;
revoke all on public.market_events from anon, authenticated;

create table if not exists public.market_results (
  event_id uuid not null references public.market_events (id) on delete cascade,
  game_id uuid not null references public.games (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  company text not null,
  city text not null,
  side text not null check (side in ('up', 'down', 'none')),
  prep text not null default '',
  worth_before bigint not null default 0,
  worth_after bigint,
  pct numeric,
  hit_at timestamptz not null default now(),
  done_at timestamptz,
  primary key (event_id, game_id)
);
create index if not exists market_results_top on public.market_results (event_id, pct desc) where done_at is not null;
create index if not exists market_results_game on public.market_results (game_id);
create index if not exists market_results_user on public.market_results (user_id);
alter table public.market_results enable row level security;
revoke all on public.market_results from anon, authenticated;

create table if not exists public.market_log (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  who text not null,     -- the desk email
  what text not null check (what in ('opened', 'second step set up', 'sent', 'taken back', 'scenario sent', 'scenario stopped')),
  event_id uuid,
  detail jsonb not null default '{}'
);
alter table public.market_log enable row level security;
revoke all on public.market_log from anon, authenticated;
create or replace function public.market_log_is_final() returns trigger language plpgsql set search_path = '' as $$
begin
  raise exception 'the market log cannot be changed';
end $$;
drop trigger if exists market_log_final on public.market_log;
create trigger market_log_final before update or delete on public.market_log for each row execute function public.market_log_is_final();
drop trigger if exists market_log_no_empty on public.market_log;
create trigger market_log_no_empty before truncate on public.market_log for each statement execute function public.market_log_is_final();

-- "Who does this reach?" Companies on the campus past their first year, played in the last 30 days, by trade; and how many
-- of them would run out of money if their running costs rose by p_costs percent for p_months months and they did nothing.
-- Totals only: the desk never sees a company or a name.
create or replace function public.market_reach(p_costs int, p_months int) returns table (sector text, companies bigint, at_risk bigint)
language sql stable security definer set search_path = '' as $$
  select g.sector, count(*),
    count(*) filter (where coalesce((g.state->>'cash')::numeric, 0)
      + greatest(1, least(12, p_months)) * (coalesce((g.state->'fin'->'months'->-1->>'net')::numeric, 0) - coalesce((g.state->'fin'->'months'->-1->>'ops')::numeric, 0) * greatest(0, least(40, p_costs)) / 100.0) < 0)
  from public.games g
  where g.status = 'active' and g.updated_at > now() - interval '30 days' and g.state->>'phase' = 'hq' and coalesce((g.state->>'mi')::int, 0) >= 12
  group by g.sector
$$;
revoke all on function public.market_reach(int, int) from public, anon, authenticated;
grant execute on function public.market_reach(int, int) to service_role;

-- How everybody did in one event: totals, and the ten who grew most. Company names and cities only.
create or replace function public.market_board(p_event uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'met', count(*),
    'through', count(*) filter (where r.done_at is not null),
    'under', count(*) filter (where r.done_at is null and g.status = 'ended' and g.ending in ('broke', 'ousted', 'burnout')),
    'grew', count(*) filter (where r.pct > 0),
    'top', coalesce((select jsonb_agg(t) from (
      select x.company, x.city, x.side, x.pct from public.market_results x where x.event_id = p_event and x.done_at is not null order by x.pct desc, x.done_at limit 10) t), '[]'::jsonb))
  from public.market_results r join public.games g on g.id = r.game_id
  where r.event_id = p_event
$$;
revoke all on function public.market_board(uuid) from public, anon, authenticated;
grant execute on function public.market_board(uuid) to service_role;
