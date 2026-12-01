-- Failure → restart loop.
-- lessons: what each way of failing taught the founder (carried into later companies).
-- best_goal: the furthest funding stage ever reached (0 = none, 1 = seed ... 5 = listed).
-- engine_stats(): how many companies ever finished, and how many listed or were acquired,
--   for the "beat the engine" line on the end screen. Read by the server only.
alter table public.profiles add column if not exists lessons text[] not null default '{}';
alter table public.profiles add column if not exists best_goal int not null default 0;

create or replace function public.engine_stats()
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'ended', count(*),
    'listed', count(*) filter (where ending = 'ipo' or (ending in ('retire','ousted') and coalesce(state->>'listed', '') in ('1', 'true'))),
    'acquired', count(*) filter (where ending = 'acq')
  ) from games where status = 'ended'
$$;
revoke all on function public.engine_stats() from public, anon, authenticated;
