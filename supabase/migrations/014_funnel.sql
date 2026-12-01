-- Where new players drop off, and what device they use.
-- 1. ops_events accepts 'visit': one row per browser session that opens the site, with the device
--    type (phone/tablet/desktop) and a rounded screen width. No IP, no browser string, and the
--    session id lives in sessionStorage only, so a visitor is never followed across visits.
-- 2. funnel_summary(hours): visits → signed up → started a company → made decisions → came back
--    on a later day → reached month 12, for people who signed up in the period. Admin only.

alter table public.ops_events drop constraint if exists ops_events_kind_check;
alter table public.ops_events add constraint ops_events_kind_check check (kind in ('server_error','client_error','save_conflict','ai_call','ai_fail','slow','visit'));

create or replace function public.funnel_summary(p_hours int default 168)
returns jsonb language sql security definer set search_path = public as $$
  with since as (select now() - make_interval(hours => p_hours) t),
  v as (
    select meta->>'s' sid, max(meta->>'dev') dev, bool_or(user_id is not null) signed
    from ops_events, since where kind = 'visit' and at > since.t group by 1
  ),
  u as (
    select p.id, p.created_at,
      (select count(*) from games g where g.user_id = p.id) games,
      (select count(*) from game_actions a where a.user_id = p.id) actions,
      (select count(distinct (a.created_at at time zone 'Asia/Kolkata')::date) from game_actions a where a.user_id = p.id) days,
      (select max(coalesce((g.state->>'month')::int, 0)) from games g where g.user_id = p.id) best_month,
      (select count(*) from games g where g.user_id = p.id and g.ending = 'acq' and coalesce((g.state->>'month')::int, 0) < 12) early_sales,
      (select (array_agg(dev order by at desc))[1] from (select meta->>'dev' dev, at from ops_events e where e.kind = 'visit' and e.user_id = p.id) d) dev
    from profiles p, since where p.created_at > since.t
  )
  select jsonb_build_object(
    'visits', (select count(*) from v),
    'visit_devices', coalesce((select jsonb_object_agg(coalesce(dev, 'unknown'), n) from (select dev, count(*) n from v group by dev) x), '{}'::jsonb),
    'signed_up', (select count(*) from u),
    'started', (select count(*) from u where games > 0),
    'decided', (select count(*) from u where actions >= 5),
    'came_back', (select count(*) from u where days >= 2),
    'month12', (select count(*) from u where best_month >= 12),
    'early_sales', (select coalesce(sum(early_sales), 0) from u),
    'player_devices', coalesce((select jsonb_object_agg(coalesce(dev, 'unknown'), n) from (select dev, count(*) n from u group by dev) x), '{}'::jsonb)
  )
$$;
revoke all on function public.funnel_summary(int) from public, anon, authenticated;
