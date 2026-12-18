-- Read-only. Run in the Supabase SQL editor after migration 019.
-- First observed deliberate action in a personal main save, across restarts.
-- A return means another decision on that exact IST date. A logged attempt
-- measures engagement, not success or intent. Deleted history can move cohorts.
-- Weekly rows include only players whose entire return day has elapsed.
WITH decisions AS (
  SELECT ARRAY['scene','choose','ev','msg','hire','file','build','upgrade',
               'term','levers','pilot','launch','expand','fire','negOffer','sprint',
               'founderYear','operate']::text[] AS kinds
), active_days AS (
  SELECT DISTINCT a.user_id, (a.created_at AT TIME ZONE 'Asia/Kolkata')::date AS played
  FROM public.game_actions a
  JOIN public.games g ON g.id = a.game_id AND g.user_id = a.user_id
  CROSS JOIN decisions
  WHERE g.slot = 'main' AND (
    a.type = ANY(kinds) OR EXISTS (
      SELECT 1 FROM jsonb_array_elements(
        CASE WHEN jsonb_typeof(a.payload->'batch') = 'array' THEN a.payload->'batch'
             ELSE '[]'::jsonb END
      ) AS batch(item)
      WHERE item->>'type' = ANY(kinds)
    )
  )
), cohorts AS (
  SELECT user_id, min(played) AS first_day FROM active_days GROUP BY user_id
)
SELECT date_trunc('week', c.first_day::timestamp)::date AS week_start,
       h.n AS return_day, count(*) AS eligible_players,
       count(d.user_id) AS returning_players,
       round(100.0 * count(d.user_id) / count(*), 1) AS retention_pct
FROM cohorts c
CROSS JOIN (VALUES (1), (7), (30)) AS h(n)
LEFT JOIN active_days d ON d.user_id = c.user_id AND d.played = c.first_day + h.n
WHERE c.first_day + h.n < (now() AT TIME ZONE 'Asia/Kolkata')::date
GROUP BY 1, 2 ORDER BY 1 DESC, 2;
