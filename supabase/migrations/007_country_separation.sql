-- Keep each country's players apart: raids only match players in the same country.
-- A country column is derived from the saved game, so nothing else has to change.

alter table public.games
  add column if not exists country text generated always as (coalesce(state->>'country', 'in')) stored;

create index if not exists games_country_trophies on public.games (country, trophies) where status = 'active';

create or replace function public.raid_targets(p_user uuid, p_trophies int)
returns table (user_id uuid, display_name text, company text, city text, trophies int, defense int)
language sql stable security definer set search_path = public as $$
  select g.user_id, p.display_name, g.company, g.city, g.trophies, g.defense
  from games g join profiles p on p.id = g.user_id
  where g.status = 'active' and g.defense > 0 and g.user_id <> p_user
    and g.country = coalesce((select country from games where user_id = p_user and status = 'active' limit 1), 'in')
    and not exists (select 1 from raids r where r.defender = g.user_id and r.created_at > now() - interval '10 minutes')
  order by abs(g.trophies - p_trophies), g.user_id
  limit 3;
$$;
revoke all on function public.raid_targets(uuid, int) from public, anon, authenticated;
