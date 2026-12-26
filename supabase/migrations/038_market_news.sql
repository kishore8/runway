-- 038: events written from real news, interest rates, and events aimed at companies that are far ahead.
alter table public.market_events add column if not exists aim text not null default 'all' check (aim in ('all', 'top'));
alter table public.market_events add column if not exists loans int not null default 0 check (loans between -3 and 3);
alter table public.market_events add column if not exists source text check (source is null or (source like 'https://%' and char_length(source) <= 420));

-- The preview also counts the companies that are far ahead: they made money last month and have 18 months of costs in the
-- bank. The same rule as levelOf in lib/engine/ahead.ts, so the desk and the game agree on who that is.
drop function if exists public.market_reach(int, int);
create or replace function public.market_reach(p_costs int, p_months int) returns table (sector text, companies bigint, at_risk bigint, ahead bigint, ahead_at_risk bigint, owing bigint)
language sql stable security definer set search_path = '' as $$
  with c as (
    select g.sector, coalesce((g.state->>'cash')::numeric, 0) as cash,
      coalesce((g.state->'fin'->'months'->-1->>'net')::numeric, 0) as net,
      coalesce((g.state->'fin'->'months'->-1->>'rev')::numeric, 0) as rev,
      coalesce((g.state->'fin'->'months'->-1->>'ops')::numeric, 0) as ops,
      case when jsonb_typeof(g.state->'loans') = 'array' then jsonb_array_length(g.state->'loans') else 0 end as loans
    from public.games g
    where g.status = 'active' and g.updated_at > now() - interval '30 days' and g.state->>'phase' = 'hq' and coalesce((g.state->>'mi')::int, 0) >= 12
  ), r as (
    select *, cash + greatest(1, least(12, p_months)) * (net - ops * greatest(0, least(40, p_costs)) / 100.0) < 0 as risk,
      net > 0 and rev - net > 0 and cash >= (rev - net) * 18 as top
    from c
  )
  select sector, count(*), count(*) filter (where risk), count(*) filter (where top), count(*) filter (where top and risk), count(*) filter (where loans > 0) from r group by sector
$$;
revoke all on function public.market_reach(int, int) from public, anon, authenticated;
grant execute on function public.market_reach(int, int) to service_role;
