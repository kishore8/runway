-- Smoke test after all migrations: the functions the server calls work, and every counter and
-- ticket kind the code uses is accepted (tests/schema.test.ts checks the list against the code).
insert into auth.users (id, email) values ('00000000-0000-0000-0000-000000000001', 'ci@example.com');
select public.bump_daily('00000000-0000-0000-0000-000000000001', current_date, k, 100) from unnest(array['wildcard','wildcard_bonus','ad_wildcard','ad_boost','ad_gems','ad_skip','ask','ask_bonus','ad_ask']) k;
insert into public.ad_tickets (user_id, kind) select '00000000-0000-0000-0000-000000000001', k from unnest(array['wildcard','boost','gems','skip','ask']) k;
select public.rate_hit('ci', 60, 10);
insert into public.ops_events (kind, route, msg) values ('server_error', 'ci', 'test'), ('ai_call', 'ci', ''), ('client_error', 'ci', 'x');
select public.ops_summary(24);
select public.cleanup_old(1000);
