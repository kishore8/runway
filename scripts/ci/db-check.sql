-- Smoke test after all migrations: the functions the server calls work, and every counter and
-- ticket kind the code uses is accepted (tests/schema.test.ts checks the list against the code).
insert into auth.users (id, email) values ('00000000-0000-0000-0000-000000000001', 'ci@example.com');
select public.bump_daily('00000000-0000-0000-0000-000000000001', current_date, k, 100) from unnest(array['wildcard','wildcard_bonus','ad_wildcard','ad_boost','ad_gems','ad_skip','ask','ask_bonus','ad_ask']) k;
insert into public.ad_tickets (user_id, kind) select '00000000-0000-0000-0000-000000000001', k from unnest(array['wildcard','boost','gems','skip','ask']) k;
select public.rate_hit('ci', 60, 10);
insert into public.ops_events (kind, route, msg) values ('server_error', 'ci', 'test'), ('ai_call', 'ci', ''), ('client_error', 'ci', 'x');
select public.ops_summary(24);
select public.cleanup_old(1000);

-- The public key may read leaderboard display columns but never player ids, and may not write anything.
do $$
declare ok boolean;
begin
  if not has_column_privilege('anon', 'public.scores', 'display_name', 'select') then raise exception 'scores display_name should be public'; end if;
  if has_column_privilege('anon', 'public.scores', 'user_id', 'select') then raise exception 'scores.user_id is readable by anon'; end if;
  if has_column_privilege('anon', 'public.company_ranks', 'game_id', 'select') then raise exception 'company_ranks.game_id is readable by anon'; end if;
  if has_column_privilege('authenticated', 'public.season_scores', 'user_id', 'select') then raise exception 'season_scores.user_id is readable'; end if;
  select bool_or(has_table_privilege(r, 'public.' || t.tablename, p)) into ok
    from pg_tables t, unnest(array['anon','authenticated']) r, unnest(array['INSERT','UPDATE','DELETE']) p where t.schemaname = 'public';
  if ok then raise exception 'a public table is writable by anon or authenticated'; end if;
  select bool_or(not t.rowsecurity) into ok from pg_tables t where t.schemaname = 'public';
  if ok then raise exception 'a public table has row level security off'; end if;
end $$;
