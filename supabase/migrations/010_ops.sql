-- Operations: error tracking, AI usage, and a daily cleanup so log tables don't grow forever.

-- ---------- what went wrong, and what the AI cost ----------
-- Server errors, browser errors, failed saves and AI calls (with token counts) land here.
-- Read by the admin health page; only the server (service role) can touch it.
create table if not exists public.ops_events (
  id bigserial primary key,
  at timestamptz not null default now(),
  kind text not null check (kind in ('server_error','client_error','save_conflict','ai_call','ai_fail','slow')),
  route text,
  msg text check (char_length(msg) <= 500),
  user_id uuid,
  meta jsonb not null default '{}'
);
create index if not exists ops_events_recent on public.ops_events (at desc);
create index if not exists ops_events_kind on public.ops_events (kind, at desc);
alter table public.ops_events enable row level security;

-- ---------- indexes the cleanup needs ----------
create index if not exists game_actions_created on public.game_actions (created_at);
create index if not exists ad_tickets_created on public.ad_tickets (created_at);
create index if not exists news_created on public.news (created_at);
create index if not exists raids_created on public.raids (created_at);

-- ---------- daily cleanup ----------
-- Keeps 30 days of action logs and ops events, 7 days of ad tickets, 60 days of daily counters,
-- 14 days of news, and an hour of rate-limit windows. Deletes in batches so it never locks a
-- busy table for long. Also removes raids older than 30 days that the defender has seen.
-- Returns how many rows each table lost.
create or replace function public.cleanup_old(p_batch int default 20000)
returns jsonb language plpgsql security definer set search_path = public as $$
declare a int; t int; d int; n int; o int; r int; x int;
begin
  delete from game_actions where id in (select id from game_actions where created_at < now() - interval '30 days' limit p_batch);
  get diagnostics a = row_count;
  delete from ad_tickets where id in (select id from ad_tickets where created_at < now() - interval '7 days' limit p_batch);
  get diagnostics t = row_count;
  delete from daily_usage where day < (now() - interval '60 days')::date;
  get diagnostics d = row_count;
  delete from news where id in (select id from news where created_at < now() - interval '14 days' limit p_batch);
  get diagnostics n = row_count;
  delete from ops_events where id in (select id from ops_events where at < now() - interval '30 days' limit p_batch);
  get diagnostics o = row_count;
  delete from rate_hits where bucket < floor(extract(epoch from now()) / 60) - 120;
  get diagnostics r = row_count;
  delete from raids where id in (select id from raids where seen and created_at < now() - interval '30 days' limit p_batch);
  get diagnostics x = row_count;
  return jsonb_build_object('game_actions', a, 'ad_tickets', t, 'daily_usage', d, 'news', n, 'ops_events', o, 'rate_hits', r, 'raids', x);
end $$;
revoke all on function public.cleanup_old(int) from public, anon, authenticated;

-- ---------- health summary for the admin page ----------
create or replace function public.ops_summary(p_hours int default 24)
returns jsonb language sql security definer set search_path = public as $$
  select jsonb_build_object(
    'since', now() - make_interval(hours => p_hours),
    'counts', coalesce((select jsonb_object_agg(kind, c) from (select kind, count(*) c from ops_events where at > now() - make_interval(hours => p_hours) group by kind) x), '{}'::jsonb),
    'ai_tokens', coalesce((select jsonb_build_object('calls', count(*), 'input', sum((meta->>'input')::bigint), 'output', sum((meta->>'output')::bigint), 'cached', sum((meta->>'cached')::bigint)) from ops_events where kind = 'ai_call' and at > now() - make_interval(hours => p_hours)), '{}'::jsonb),
    'top_errors', coalesce((select jsonb_agg(e) from (select kind, route, left(msg, 160) msg, count(*) n, max(at) last from ops_events where kind in ('server_error','client_error','ai_fail') and at > now() - make_interval(hours => p_hours) group by 1,2,3 order by n desc limit 15) e), '[]'::jsonb),
    'players', (select count(distinct user_id) from game_actions where created_at > now() - make_interval(hours => p_hours)),
    'actions', (select count(*) from game_actions where created_at > now() - make_interval(hours => p_hours))
  )
$$;
revoke all on function public.ops_summary(int) from public, anon, authenticated;
