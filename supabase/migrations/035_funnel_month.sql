-- "Reached month 12" on the owner's health page counted too few players.
--
-- funnel_summary (014_funnel.sql) read state->>'month'. That number only counts in the garage: it stops on the day a
-- company moves to the campus. state->>'mi' (months finished) keeps counting on the campus and stays where the company
-- ended. In the garage, month = mi + 1. So a company that moved to the campus in month 9 and was played for years was
-- still read as "month 9" and left out of "Reached month 12", and a company sold in its third year could be counted as
-- an early sale.
--
-- This reads whichever of the two says the company got further. Nothing else in the function changes, and the code that
-- calls it (app/admin/health/page.tsx) is the same before and after this file has run.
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
      (select max(greatest(coalesce((g.state->>'month')::int, 0), coalesce((g.state->>'mi')::int, 0) + 1)) from games g where g.user_id = p.id) best_month,
      (select count(*) from games g where g.user_id = p.id and g.ending = 'acq'
         and greatest(coalesce((g.state->>'month')::int, 0), coalesce((g.state->>'mi')::int, 0) + 1) < 12) early_sales,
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
