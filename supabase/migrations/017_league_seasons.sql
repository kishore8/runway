-- League seasons: every 4 weeks the league season resets and the table ranks how much each
-- company's value grew since the season started (fair for small and late starters).
-- Same as league_table (migration 012) plus the company's first weekly snapshot in this season
-- and in the previous one (for last season's winner).
create or replace function public.league_table_v2(p_league uuid, p_season text, p_week date, p_season_start date)
returns table (user_id uuid, display_name text, company text, country text, city text, sector text,
               value bigint, week_start bigint, prev_start bigint, season_start bigint, prev_season_start bigint, joined_at timestamptz)
language sql stable security definer set search_path = public as $$
  select m.user_id, coalesce(p.display_name, 'Founder'), c.company, c.country, c.city, c.sector,
         c.value, w.start_value, w0.start_value,
         (select s.start_value from company_week s where s.game_id = c.game_id and s.week >= p_season_start order by s.week limit 1),
         (select s.start_value from company_week s where s.game_id = c.game_id and s.week >= p_season_start - 28 and s.week < p_season_start order by s.week limit 1),
         m.joined_at
  from league_members m
  left join profiles p on p.id = m.user_id
  left join lateral (
    select r.* from company_ranks r where r.user_id = m.user_id and r.season = p_season
    order by r.updated_at desc limit 1) c on true
  left join company_week w on w.game_id = c.game_id and w.week = p_week
  left join company_week w0 on w0.game_id = c.game_id and w0.week = p_week - 7
  where m.league_id = p_league
$$;
revoke all on function public.league_table_v2(uuid, text, date, date) from public, anon, authenticated;
