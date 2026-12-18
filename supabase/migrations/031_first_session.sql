-- Where new players stop in their first session, and how many come back.
-- 1. ops_events accepts 'step': one row per first-session step a new player's browser reaches
--    (lib/client/funnel.ts), with a random per-browser id (meta.f) and seconds of play (meta.t).
-- 2. first_session_summary(hours): for browsers that first opened the game in the period, how many
--    reached each step and the median minutes of play it took.
-- 3. active_days: one row per player per India day with a real decision in it, kept beyond the
--    30 days of game_actions, so day-1, day-7 and day-30 retention stay correct after cleanup.
--    Filled by a trigger on game_actions and backfilled from what is still there.
-- 4. retention_summary(days): day-1, day-7 and day-30 return rates for players who started in the
--    period, counting only players whose return day has already ended.

alter table public.ops_events drop constraint if exists ops_events_kind_check;
alter table public.ops_events add constraint ops_events_kind_check check (kind in ('server_error','client_error','save_conflict','ai_call','ai_fail','slow','visit','step'));

create or replace function public.first_session_summary(p_hours int default 168)
returns jsonb language sql security definer set search_path = public as $$
  with since as (select now() - make_interval(hours => p_hours) t),
  firsts as (
    -- browsers whose first game opened in the period
    select meta->>'f' f from ops_events, since where kind = 'step' and route = 'open' and at > since.t
  ),
  s as (
    select e.route k, e.meta->>'f' f, min((e.meta->>'t')::int) t
    from ops_events e join firsts on firsts.f = e.meta->>'f'
    where e.kind = 'step'
    group by 1, 2
  )
  select jsonb_build_object(
    'opened', (select count(*) from firsts),
    'steps', coalesce((select jsonb_object_agg(k, jsonb_build_object('n', n, 'median_s', med)) from (
      select k, count(*) n, percentile_disc(0.5) within group (order by t) med from s group by k
    ) x), '{}'::jsonb)
  )
$$;
revoke all on function public.first_session_summary(int) from public, anon, authenticated;

create table if not exists public.active_days (
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null,
  primary key (user_id, day)
);
alter table public.active_days enable row level security;
revoke all on public.active_days from anon, authenticated;

-- The same decision kinds as supabase/reports/retention.sql: taps, syncs and collecting coins are not playing.
create or replace function public.is_decision(p_type text, p_payload jsonb)
returns boolean language sql immutable as $$
  select p_type = any(array['scene','choose','ev','msg','hire','file','build','upgrade','term','levers','pilot','launch','expand','fire','negOffer','sprint','founderYear','operate'])
    or (jsonb_typeof(p_payload->'batch') = 'array' and exists (
      select 1 from jsonb_array_elements(p_payload->'batch') i
      where i->>'type' = any(array['scene','choose','ev','msg','hire','file','build','upgrade','term','levers','pilot','launch','expand','fire','negOffer','sprint','founderYear','operate'])))
$$;

create or replace function public.note_active_day()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if public.is_decision(new.type, new.payload) then
    insert into active_days (user_id, day) values (new.user_id, (new.created_at at time zone 'Asia/Kolkata')::date)
    on conflict do nothing;
  end if;
  return new;
end $$;
revoke all on function public.note_active_day() from public, anon, authenticated;

drop trigger if exists game_actions_active_day on public.game_actions;
create trigger game_actions_active_day after insert on public.game_actions
  for each row execute function public.note_active_day();

insert into public.active_days (user_id, day)
  select distinct user_id, (created_at at time zone 'Asia/Kolkata')::date from public.game_actions where public.is_decision(type, payload)
  on conflict do nothing;

create or replace function public.retention_summary(p_days int default 60)
returns jsonb language sql security definer set search_path = public as $$
  with today as (select (now() at time zone 'Asia/Kolkata')::date d),
  cohorts as (
    select user_id, min(day) first_day from active_days group by user_id
  ),
  c as (select * from cohorts, today where first_day > today.d - p_days)
  select jsonb_build_object(
    'new_players', (select count(*) from c),
    'days', (select jsonb_object_agg(h.n, jsonb_build_object(
        'eligible', (select count(*) from c where c.first_day + h.n < c.d),
        'returned', (select count(*) from c join active_days a on a.user_id = c.user_id and a.day = c.first_day + h.n where c.first_day + h.n < c.d)
      )) from (values (1), (7), (30)) h(n))
  )
$$;
revoke all on function public.retention_summary(int) from public, anon, authenticated;
