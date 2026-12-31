-- Smoke test after all migrations: the functions the server calls work, and every counter and
-- ticket kind the code uses is accepted (tests/schema.test.ts checks the list against the code).
insert into auth.users (id, email) values ('00000000-0000-0000-0000-000000000001', 'ci@example.com');
select public.bump_daily('00000000-0000-0000-0000-000000000001', current_date, k, 100) from unnest(array['wildcard','wildcard_bonus','ad_wildcard','ad_boost','ad_gems','ad_skip','ask','ask_bonus','ad_ask']) k;
insert into public.ad_tickets (user_id, kind) select '00000000-0000-0000-0000-000000000001', k from unnest(array['wildcard','boost','gems','skip','ask']) k;
select public.rate_hit('ci', 60, 10);
insert into public.ops_events (kind, route, msg) values ('server_error', 'ci', 'test'), ('ai_call', 'ci', ''), ('client_error', 'ci', 'x');
select public.ops_summary(24);
insert into public.ops_events (kind, route, msg, meta) values ('visit', '/', '', '{"s":"abc12345","dev":"phone","w":400}');
select public.funnel_summary(24);
-- "Reached month 12" reads months finished (mi), which keeps counting on the campus; month stops at the move (035)
do $$
declare u uuid := '00000000-0000-0000-0000-0000000000f1'; g uuid; f jsonb;
begin
  insert into auth.users (id, email) values (u, 'm12@example.com');
  insert into public.profiles (id, display_name) values (u, 'Campus') on conflict (id) do nothing;
  insert into public.games (user_id, state, company, sector, city, ending) values (u, '{"month":9,"mi":30}', 'Campus Co', 'qcom', 'Bengaluru', 'acq') returning id into g;
  f := public.funnel_summary(24);
  if (f->>'month12')::int <> 1 then raise exception 'a company in its third year on the campus was not counted as reaching month 12: %', f; end if;
  if (f->>'early_sales')::int <> 0 then raise exception 'a company sold in its third year was counted as an early sale: %', f; end if;
  update public.games set state = '{"month":9}' where id = g;
  f := public.funnel_summary(24);
  if (f->>'month12')::int <> 0 or (f->>'early_sales')::int <> 1 then raise exception 'a garage company sold in month 9 was read wrongly: %', f; end if;
  delete from public.games where id = g;
  delete from public.profiles where id = u;
  delete from auth.users where id = u;
end $$;
insert into public.ops_events (kind, route, msg, meta) values ('step', 'open', '', '{"f":"abc12345","t":0,"el":0}'), ('step', 'started', '', '{"f":"abc12345","t":95,"el":95}');
select public.first_session_summary(24);
-- a decision in a game marks the player active that day; collecting coins does not
do $$
declare g uuid; n int;
begin
  insert into public.games (user_id, state, company, sector, city) values ('00000000-0000-0000-0000-000000000001', '{}', 'CI Co', 'qcom', 'Bengaluru') returning id into g;
  insert into public.game_actions (game_id, user_id, type, payload) values (g, '00000000-0000-0000-0000-000000000001', 'collectAll', '{}');
  select count(*) into n from public.active_days;
  if n <> 0 then raise exception 'collecting coins counted as an active day'; end if;
  insert into public.game_actions (game_id, user_id, type, payload) values (g, '00000000-0000-0000-0000-000000000001', 'batch', '{"batch":[{"type":"hire","r":"eng"}]}');
  select count(*) into n from public.active_days;
  if n <> 1 then raise exception 'a hire in a batch did not count as an active day'; end if;
  delete from public.games where id = g;
end $$;
select public.retention_summary(60);
select public.engine_stats();
insert into public.dilemma_votes (day, user_id, choice) values (20788, '00000000-0000-0000-0000-000000000001', 1);
select public.dilemma_stats(20788, '00000000-0000-0000-0000-000000000001');
select public.dilemma_stats_v2(20788, '00000000-0000-0000-0000-000000000001', 'first-hire');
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

-- Private leagues (migration 012): limits, ownership hand-over and the league table.
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'a@example.com'),
  ('00000000-0000-0000-0000-00000000000b', 'b@example.com'),
  ('00000000-0000-0000-0000-00000000000c', 'c@example.com');
insert into public.profiles (id, display_name) values ('00000000-0000-0000-0000-00000000000a', 'Asha'), ('00000000-0000-0000-0000-00000000000b', 'Ben');
insert into public.leagues (id, code, name, owner) values ('11111111-1111-1111-1111-111111111111', 'K7M2QX', 'Office founders', '00000000-0000-0000-0000-00000000000a');
insert into public.league_members (league_id, user_id) values ('11111111-1111-1111-1111-111111111111', '00000000-0000-0000-0000-00000000000a');
do $$
declare r text; n int; o uuid;
begin
  r := public.join_league('00000000-0000-0000-0000-00000000000b', 'k7m2qx', 2, 10); if r <> 'ok' then raise exception 'join: %', r; end if;
  r := public.join_league('00000000-0000-0000-0000-00000000000b', 'K7M2QX', 2, 10); if r <> 'already' then raise exception 'rejoin: %', r; end if;
  r := public.join_league('00000000-0000-0000-0000-00000000000c', 'K7M2QX', 2, 10); if r <> 'full' then raise exception 'full: %', r; end if;
  r := public.join_league('00000000-0000-0000-0000-00000000000c', 'K7M2QX', 50, 0); if r <> 'too_many' then raise exception 'too_many: %', r; end if;
  r := public.join_league('00000000-0000-0000-0000-00000000000c', 'ZZZZZZ', 50, 10); if r <> 'no_league' then raise exception 'no_league: %', r; end if;
  select count(*) into n from public.league_table('11111111-1111-1111-1111-111111111111', '2026-Q4', '2026-11-30');
  if n <> 2 then raise exception 'league_table rows: %', n; end if;
  select count(*) into n from public.league_table_v2('11111111-1111-1111-1111-111111111111', '2026-Q4', '2026-11-30', '2026-11-23');
  if n <> 2 then raise exception 'league_table_v2 rows: %', n; end if;
  -- Asha's company: value 1,500 now, 1,000 at the start of this week, 800 at the start of last week.
  insert into public.games (id, user_id, state, company, sector, city) values ('22222222-2222-2222-2222-222222222222', '00000000-0000-0000-0000-00000000000a', '{}', 'Asha Co', 'saas', 'Pune');
  insert into public.company_ranks (game_id, user_id, season, display_name, company, city, sector, value) values ('22222222-2222-2222-2222-222222222222', '00000000-0000-0000-0000-00000000000a', '2026-Q4', 'Asha', 'Asha Co', 'Pune', 'saas', 1500);
  insert into public.company_week (game_id, week, start_value) values ('22222222-2222-2222-2222-222222222222', '2026-11-30', 1000), ('22222222-2222-2222-2222-222222222222', '2026-11-23', 800);
  select count(*) into n from public.league_table('11111111-1111-1111-1111-111111111111', '2026-Q4', '2026-11-30') t
    where t.display_name = 'Asha' and t.value = 1500 and t.week_start = 1000 and t.prev_start = 800 and t.company = 'Asha Co';
  if n <> 1 then raise exception 'league_table values wrong'; end if;
  select count(*) into n from public.league_table('11111111-1111-1111-1111-111111111111', '2026-Q4', '2026-11-30') t where t.display_name = 'Ben' and t.value is null;
  if n <> 1 then raise exception 'member without a company should still be listed'; end if;
  perform public.leave_league('00000000-0000-0000-0000-00000000000a', '11111111-1111-1111-1111-111111111111');
  select owner into o from public.leagues where id = '11111111-1111-1111-1111-111111111111';
  if o <> '00000000-0000-0000-0000-00000000000b' then raise exception 'owner should pass to Ben, got %', o; end if;
  perform public.leave_league('00000000-0000-0000-0000-00000000000b', '11111111-1111-1111-1111-111111111111');
  if exists (select 1 from public.leagues where id = '11111111-1111-1111-1111-111111111111') then raise exception 'empty league should be deleted'; end if;
  if has_table_privilege('anon', 'public.leagues', 'SELECT') or has_table_privilege('authenticated', 'public.league_members', 'SELECT') then raise exception 'leagues readable with the public key'; end if;
end $$;

-- Gem purchases (migration 013): credited exactly once, only for the amount we asked, refunds take gems back.
insert into public.purchases (user_id, provider_order_id, sku, amount_paise, gems) values ('00000000-0000-0000-0000-00000000000c', 'order_ci_1', 'gems_250', 14900, 250);
do $$
declare g int; have int;
begin
  if public.credit_purchase('order_ci_1', 'pay_ci_1', 100) <> -1 then raise exception 'wrong amount must be refused'; end if;
  if public.credit_purchase('order_unknown', 'pay_x', 14900) <> -1 then raise exception 'unknown order must be refused'; end if;
  if public.credit_purchase('order_ci_1', 'pay_ci_1', 14900) <> 250 then raise exception 'first credit should give 250'; end if;
  if public.credit_purchase('order_ci_1', 'pay_ci_1', 14900) <> 0 then raise exception 'second credit (webhook after browser) must give 0'; end if;
  select gems into have from public.profiles where id = '00000000-0000-0000-0000-00000000000c';
  if have <> 250 then raise exception 'balance should be 250, got %', have; end if;
  update public.profiles set gems = 100 where id = '00000000-0000-0000-0000-00000000000c'; -- spent 150 already
  g := public.refund_purchase('pay_ci_1');
  select gems into have from public.profiles where id = '00000000-0000-0000-0000-00000000000c';
  if have <> 0 or g <> 100 then raise exception 'refund should take back what is left (0 left, 100 taken), got % / %', have, g; end if;
  if public.refund_purchase('pay_ci_1') <> 0 then raise exception 'second refund must do nothing'; end if;
  if public.credit_purchase('order_ci_1', 'pay_ci_1', 14900) <> 0 then raise exception 'refunded order must not be credited again'; end if;
end $$;
-- Deleting an account keeps its purchase records (unlinked).
delete from auth.users where id = '00000000-0000-0000-0000-00000000000c';
do $$ begin
  if not exists (select 1 from public.purchases where provider_order_id = 'order_ci_1' and user_id is null) then raise exception 'purchase record should survive account deletion'; end if;
end $$;

-- Season runs and team companies (migration 019): a player may have one company per slot,
-- a friend joins a team company once, and the season table reads both.
insert into auth.users (id, email) values ('00000000-0000-0000-0000-000000000002', 'ci2@example.com');
insert into public.games (user_id, state, company, sector, city, slot, season) values ('00000000-0000-0000-0000-000000000001', '{}', 'Season Co', 'saas', 'Pune', 'season', '2026-11-30');
insert into public.games (user_id, state, company, sector, city, slot, team_code) values ('00000000-0000-0000-0000-000000000001', '{}', 'Team Co', 'saas', 'Pune', 'team', 'K7M2QX');
insert into public.game_members (game_id, user_id, role, name) select id, user_id, 'ceo', 'Asha' from public.games where team_code = 'K7M2QX';
do $$ begin
  if public.join_team('00000000-0000-0000-0000-000000000002', 'k7m2qx', 'cto', 'Ravi') <> 'ok' then raise exception 'join_team should accept a new co-founder'; end if;
  if public.join_team('00000000-0000-0000-0000-000000000002', 'K7M2QX', 'coo', 'Ravi') <> 'already' then raise exception 'join_team should see an existing member'; end if;
  if public.join_team('00000000-0000-0000-0000-000000000002', 'ZZZZZZ', 'coo', 'Ravi') <> 'no_team' then raise exception 'join_team should reject an unknown code'; end if;
end $$;
select * from public.season_run_table('2026-11-30');

-- Public leagues, demo day and offers (migration 020).
select * from public.public_leagues(5);
insert into public.demo_entries (week, user_id, game_id, display_name, company, city, sector)
  select '2026-11-30', user_id, id, 'Asha', company, city, sector from public.games where slot = 'season' limit 1;
do $$ begin
  if public.demo_back('2026-11-30', '00000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000001', 60) <> 'ok' then raise exception 'demo_back should accept a backing'; end if;
  if public.demo_back('2026-11-30', '00000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000001', 100) <> 'ok' then raise exception 'demo_back should let a founder change their backing'; end if;
  if public.demo_back('2026-11-30', '00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000001', 5) <> 'self' then raise exception 'demo_back should refuse backing yourself'; end if;
end $$;
select * from public.demo_table('2026-11-30');
insert into public.company_offers (from_user, from_game, to_user, to_game, price)
  select '00000000-0000-0000-0000-000000000002', g.id, g.user_id, g.id, 1000 from public.games g where g.slot = 'season' limit 1;

-- The rebuilt game (migrations 022 to 024): saves per slot, team members, value snapshots, brain samples.
do $$
declare n int; g uuid;
begin
  insert into public.games_v2 (user_id, state, slot, company, value, value_start) values ('00000000-0000-0000-0000-00000000000a', '{}', 'main', 'Asha Co', 100, 100) returning id into g;
  begin
    insert into public.games_v2 (user_id, state, slot) values ('00000000-0000-0000-0000-00000000000a', '{}', 'main');
    raise exception 'two active main companies were allowed';
  exception when unique_violation then null; end;
  insert into public.games_v2 (user_id, state, slot, team_code) values ('00000000-0000-0000-0000-00000000000a', '{}', 'team', 'TEAM42') returning id into g;
  insert into public.g2_members (game_id, user_id, role) values (g, '00000000-0000-0000-0000-00000000000a', 'owner'), (g, '00000000-0000-0000-0000-00000000000b', 'member');
  insert into public.g2_snap (user_id, slot, period, value) values ('00000000-0000-0000-0000-00000000000a', 'main', 'w:2026-12-07', 100) on conflict do nothing;
  insert into public.g2_snap (user_id, slot, period, value) values ('00000000-0000-0000-0000-00000000000a', 'main', 'w:2026-12-07', 999) on conflict do nothing;
  select value into n from public.g2_snap where period = 'w:2026-12-07';
  if n <> 100 then raise exception 'the first snapshot of a week must stay'; end if;
  insert into public.brain_samples (game, mi, v, kind) values (gen_random_uuid(), 3, '{1,2}', 'money');
end $$;

-- Friend sales and rate-limit clean-up (migration 030).
do $$
declare b uuid := '00000000-0000-0000-0000-00000000000d'; s uuid := '00000000-0000-0000-0000-00000000000e'; gb uuid; gs uuid; o uuid; o2 uuid; r text;
begin
  insert into auth.users (id, email) values (b, 'buyer@example.com'), (s, 'seller@example.com');
  insert into public.games (user_id, state, company, sector, city) values (b, '{"cash": 100}', 'Buyer Co', 'saas', 'Pune') returning id into gb;
  insert into public.games (user_id, state, company, sector, city) values (s, '{"cash": 5}', 'Seller Co', 'saas', 'Pune') returning id into gs;
  insert into public.company_offers (from_user, from_game, to_user, to_game, price) values (b, gb, s, gs, 60) returning id into o;
  insert into public.company_offers (from_user, from_game, to_user, to_game, price) values (s, gs, b, gb, 60) returning id into o2;
  -- the buyer's company moved on: nothing at all may be saved
  r := public.settle_offer(o, gb, 99, '{"state": {"cash": 40}}', gs, 1, '{"state": {}, "status": "ended", "ending": "acq", "worth": 60}');
  if r <> 'changed' then raise exception 'a stale buyer should be refused, got %', r; end if;
  if (select status from public.games where id = gs) <> 'active' or (select status from public.company_offers where id = o) <> 'open' then raise exception 'a refused sale changed something'; end if;
  r := public.settle_offer(o, gb, 1, '{"state": {"cash": 40}}', gs, 1, '{"state": {}, "status": "ended", "ending": "acq", "worth": 60, "ended_at": "2026-12-17T00:00:00Z"}');
  if r <> 'ok' then raise exception 'the sale should go through, got %', r; end if;
  if not exists (select 1 from public.games where id = gb and status = 'active' and version = 2 and (state->>'cash')::int = 40) then raise exception 'the buyer did not pay'; end if;
  if not exists (select 1 from public.games where id = gs and status = 'ended' and ending = 'acq' and worth = 60 and ended_at is not null) then raise exception 'the seller was not sold'; end if;
  if (select status from public.company_offers where id = o2) <> 'expired' then raise exception 'other offers from the sold company should expire'; end if;
  if public.settle_offer(o, gb, 2, '{"state": {}}', gs, 2, '{"state": {}}') <> 'closed' then raise exception 'an offer may be accepted once'; end if;
  if has_function_privilege('authenticated', 'public.settle_offer(uuid,uuid,int,jsonb,uuid,int,jsonb)', 'execute') then raise exception 'players can call settle_offer'; end if;

  -- old rows go whatever their window; the running one-day count stays
  perform public.rate_hit('ci-old-10s', 10, 5);
  update public.rate_hits set at = now() - interval '3 days' where key = 'ci-old-10s';
  perform public.rate_hit('ci-day', 86400, 5);
  perform public.cleanup_old(1000);
  if exists (select 1 from public.rate_hits where key = 'ci-old-10s') then raise exception 'old 10-second rate rows are kept'; end if;
  if not exists (select 1 from public.rate_hits where key = 'ci-day') then raise exception 'the running daily count was deleted'; end if;
end $$;

-- Run the same read-only report against synthetic players in the disposable CI database.
begin;
insert into auth.users(id,email) values
 ('11111111-1111-4111-8111-000000000001','cohort1@example.com'),
 ('11111111-1111-4111-8111-000000000002','cohort2@example.com');
insert into public.games(id,user_id,state,company,sector,city,slot)
 select id,id,'{}','Test Co','saas','Pune','main' from auth.users
 where id in ('11111111-1111-4111-8111-000000000001','11111111-1111-4111-8111-000000000002');
insert into public.game_actions(game_id,user_id,created_at,type,payload)
 select uid,uid,ts::timestamptz,kind,body::jsonb from (values
 (1,'2020-01-06 18:29+00','build','{}'),
 (2,'2020-01-06 18:29+00','build','{}'),
 (1,'2020-01-06 18:31+00','founderYear','{}'),
 (1,'2020-01-06 18:32+00','founderYear','{}'),
 (2,'2020-01-07 10:00+00','sync','{}'),
 (1,'2020-01-13 10:00+00','batch','{"batch":[{"type":"operate"}]}'),
 (2,'2020-01-13 10:00+00','hire','{}'),
 (2,'2020-02-06 10:00+00','upgrade','{}')
 ) as events(n,ts,kind,body)
 cross join lateral (select ('11111111-1111-4111-8111-00000000000'||events.n)::uuid as uid) ids;
\set report_sql `sed '/^--/d;s/;$//' supabase/reports/retention.sql`
create temporary table cohort_results as :report_sql;
do $$
begin
 if (select count(*) from cohort_results where week_start='2020-01-06') <> 3
 or exists (
   select * from (values (1,2,1,50.0),(7,2,2,100.0),(30,2,0,0.0)) expected
   except select return_day,eligible_players,returning_players,retention_pct
          from cohort_results where week_start='2020-01-06'
 ) then raise exception 'Wrong exact-day retention or duplicate action count'; end if;
end $$;
rollback;
-- rivals who are other players' companies (036): one piece of news a day from one company, read once, gone with the company, and closed to players
do $$
declare a uuid; b uuid; u uuid := '00000000-0000-0000-0000-000000000001'; n int;
begin
  insert into public.games (user_id, state, company, sector, city, slot, status) values (u, '{}', 'Copy A', 'fintech', 'Bengaluru', 'main', 'ended') returning id into a;
  insert into public.games (user_id, state, company, sector, city, slot, status) values (u, '{}', 'Copy B', 'fintech', 'Bengaluru', 'main', 'ended') returning id into b;
  insert into public.rival_copies (game_id, user_id, company, sector, city, strength, body) values (a, u, 'Copy A', 'fintech', 'Bengaluru', 45, '{}');
  insert into public.rival_reports (to_game, from_game, city, district, won, by) values (a, b, 'Bengaluru', 'hebbal', false, '{}');
  insert into public.rival_reports (to_game, from_game, city, district, won, by) values (a, b, 'Bengaluru', 'jayanagar', false, '{}') on conflict (to_game, from_game, day) do nothing;
  update public.rival_reports set seen = true where to_game = a and not seen;
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'one company brought % pieces of news in a day', n; end if;
  if has_table_privilege('authenticated', 'public.rival_copies', 'select') or has_table_privilege('anon', 'public.rival_reports', 'select') then raise exception 'players can read the rival tables'; end if;
  delete from public.games where id in (a, b);
  select (select count(*) from public.rival_copies) + (select count(*) from public.rival_reports) into n;
  if n <> 0 then raise exception 'copies outlived their company'; end if;
end $$;
-- The Market (037): the preview counts the right companies, the table is right, the log is final, and players can read none of it
do $$
declare u uuid := '00000000-0000-0000-0000-0000000000f7'; e uuid; a uuid; b uuid; n bigint; k bigint; j jsonb; t text;
begin
  insert into auth.users (id, email) values (u, 'market@example.com');
  insert into public.games (user_id, state, company, sector, city, slot, status) values (u, '{"phase":"hq","mi":30,"cash":100,"fin":{"months":[{"net":-10,"ops":200}]}}', 'Thin Co', 'mktest', 'Pune', 'season', 'active') returning id into a;
  select companies, at_risk into n, k from public.market_reach(20, 4) where sector = 'mktest';
  if n <> 1 or k <> 1 then raise exception 'a thin company should be counted once and at risk: % %', n, k; end if;
  select at_risk into k from public.market_reach(0, 1) where sector = 'mktest';
  if k <> 0 then raise exception 'no rise should put nobody at risk'; end if;
  -- far ahead: made money, and has 18 months of costs in the bank (038, the same rule as lib/engine/ahead.ts)
  update public.games set state = '{"phase":"hq","mi":30,"cash":1800,"loans":[{"emi":5}],"fin":{"months":[{"net":10,"rev":110,"ops":50}]}}' where id = a;
  if not exists (select 1 from public.market_reach(20, 4) where sector = 'mktest' and ahead = 1 and owing = 1) then raise exception 'a company far ahead was not counted as one'; end if;
  update public.games set state = jsonb_set(state, '{cash}', '1799') where id = a;
  if exists (select 1 from public.market_reach(20, 4) where sector = 'mktest' and ahead > 0) then raise exception 'one rupee short of ahead was counted as ahead'; end if;
  update public.games set state = jsonb_set(state, '{mi}', '4') where id = a;
  if exists (select 1 from public.market_reach(20, 4) where sector = 'mktest') then raise exception 'a company in its first year was counted'; end if;
  insert into public.games (user_id, state, company, sector, city, slot, status, ending) values (u, '{}', 'Gone Co', 'mktest', 'Pune', 'main', 'ended', 'broke') returning id into b;
  insert into public.market_events (kind, title, body, up, down, pct, months, warn, starts_at, ends_at) values ('boss', 'Test', 'Something is coming.', '{coffee}', '{shoes}', 18, 4, 2, now(), now() + interval '1 day') returning id into e;
  insert into public.market_results (event_id, game_id, user_id, company, city, side, pct, done_at) values (e, a, u, 'Thin Co', 'Pune', 'down', 12.5, now()), (e, b, u, 'Gone Co', 'Pune', 'down', null, null);
  j := public.market_board(e);
  if (j->>'met')::int <> 2 or (j->>'through')::int <> 1 or (j->>'under')::int <> 1 or j->'top'->0->>'company' <> 'Thin Co' then raise exception 'the table is wrong: %', j; end if;
  if j::text like '%' || u::text || '%' then raise exception 'the table gives away a player id'; end if;
  begin
    insert into public.market_events (kind, title, body, up, down, pct, months, warn, starts_at, ends_at) values ('boss', 'Test', 'Something is coming.', '{coffee}', '{coffee}', 18, 4, 2, now(), now() + interval '1 day');
    raise exception 'a trade could win and lose at once' using errcode = 'P0002';
  exception when check_violation then null; end;
  update public.market_events set testers = array[u] where id = e;
  begin
    update public.market_events set testers = '{}' where id = e;
    raise exception 'a test for nobody was accepted';
  exception when check_violation then null; end;
  if has_function_privilege('authenticated', 'public.market_testers(text[])', 'execute') or has_function_privilege('anon', 'public.market_testers(text[])', 'execute') then raise exception 'players can look up accounts by email'; end if;
  insert into public.market_log (who, what) values ('ci@example.com', 'opened');
  foreach t in array array['update public.market_log set who = ''x''', 'delete from public.market_log', 'truncate public.market_log'] loop
    begin
      execute t;
      raise exception 'the log let this through: %', t using errcode = 'P0002';
    exception when raise_exception then null; end;
  end loop;
  foreach t in array array['market_events', 'market_results', 'market_log'] loop
    if has_table_privilege('authenticated', 'public.' || t, 'select') or has_table_privilege('anon', 'public.' || t, 'select') then raise exception 'players can read %', t; end if;
  end loop;
  if has_function_privilege('authenticated', 'public.market_reach(int,int)', 'execute') or has_function_privilege('anon', 'public.market_board(uuid)', 'execute') then raise exception 'players can call the desk functions'; end if;
  delete from public.market_events where id = e;
  delete from public.games where id in (a, b);
  delete from auth.users where id = u;
end $$;
-- Starting a company over is one step (040): the old company is retired and the new one created together, or neither.
do $$
declare u uuid := '00000000-0000-0000-0000-0000000000a0'; a uuid; b uuid; r jsonb; n int; v int; failed boolean;
begin
  insert into auth.users (id, email) values (u, 'replace@example.com');
  insert into public.profiles (id, display_name) values (u, 'Replace') on conflict (id) do nothing;
  -- a first launch retires nothing
  r := public.replace_game(u, 'main', false, null, '{"co":"First"}', 'First', 'saas', 'Pune');
  a := (r->>'id')::uuid;
  if r->'retired' <> '[]'::jsonb then raise exception 'a first launch retired something: %', r; end if;
  select version into v from public.games where id = a;
  -- the confirmed company is retired, its version moves on, and the new one is the only active company
  r := public.replace_game(u, 'main', true, a, '{"co":"Second"}', 'Second', 'saas', 'Pune');
  b := (r->>'id')::uuid;
  if (select status from public.games where id = a) <> 'ended' or (select ending from public.games where id = a) <> 'abandoned' then raise exception 'the old company was not retired'; end if;
  if (select version from public.games where id = a) <> v + 1 then raise exception 'retiring did not move the old company''s version on'; end if;
  select count(*) into n from public.games where user_id = u and status = 'active';
  if n <> 1 or (select status from public.games where id = b) <> 'active' then raise exception 'expected one active company, the new one; found %', n; end if;
  -- the company shown at confirmation is no longer the active one: nothing changes
  failed := false;
  begin
    perform public.replace_game(u, 'main', true, a, '{"co":"Stale"}', 'Stale', 'saas', 'Pune');
  exception when others then failed := true;
    if sqlerrm not like '%saved company changed%' then raise exception 'wrong failure: %', sqlerrm; end if;
  end;
  if not failed then raise exception 'replacing a company that is no longer active went through'; end if;
  if (select status from public.games where id = b) <> 'active' or (select count(*) from public.games where user_id = u) <> 2 then raise exception 'a refused replacement changed something'; end if;
  -- the new company cannot be created (no name): the old one is NOT retired
  failed := false;
  begin
    perform public.replace_game(u, 'main', true, b, '{"co":"Broken"}', null, 'saas', 'Pune');
  exception when others then failed := true;
  end;
  if not failed then raise exception 'a company with no name was created'; end if;
  if (select status from public.games where id = b) <> 'active' then raise exception 'the old company was retired although the new one was never created'; end if;
  if (select count(*) from public.games where user_id = u and status = 'active') <> 1 then raise exception 'the player was left without exactly one company'; end if;
  -- a first launch with a company already there: refused by the one-active-company rule, and nothing changes
  failed := false;
  begin
    perform public.replace_game(u, 'main', false, null, '{"co":"Twice"}', 'Twice', 'saas', 'Pune');
  exception when unique_violation then failed := true;
  end;
  if not failed then raise exception 'a second active company was created in the same slot'; end if;
  -- with nothing named, whatever is active in the slot is retired (pages from before the confirmation check)
  r := public.replace_game(u, 'main', true, null, '{"co":"Third"}', 'Third', 'saas', 'Pune');
  if jsonb_array_length(r->'retired') <> 1 or (r->'retired'->>0)::uuid <> b then raise exception 'the active company was not the one retired: %', r; end if;
  -- another slot is left alone
  r := public.replace_game(u, 'season', true, null, '{"co":"Season"}', 'Season', 'saas', 'Pune', '2026-W53');
  if r->'retired' <> '[]'::jsonb or (select count(*) from public.games where user_id = u and status = 'active') <> 2 then raise exception 'a season company disturbed the main one: %', r; end if;
  if (select season from public.games where id = (r->>'id')::uuid) <> '2026-W53' then raise exception 'the season was not kept'; end if;
  delete from public.games where user_id = u;
  delete from public.profiles where id = u;
  delete from auth.users where id = u;
end $$;
-- An ending pays out once and all together (041).
do $$
declare u uuid := '00000000-0000-0000-0000-0000000000b0'; g uuid; g2 uuid; ok boolean; p record; failed boolean;
begin
  insert into auth.users (id, email) values (u, 'settle@example.com');
  insert into public.profiles (id, display_name, badges, lessons, runs, rep, earned, best_goal, pledge) values (u, 'Settle', '{old}', '{cash}', 2, 10, 100, 3, 'runway')
    on conflict (id) do update set badges = '{old}', lessons = '{cash}', runs = 2, rep = 10, earned = 100, best_goal = 3, pledge = 'runway';
  insert into public.games (user_id, state, company, sector, city, status, ending, rewards) values (u, '{"phase":"over"}', 'Paid Co', 'saas', 'Pune', 'ended', 'acq', 'due') returning id into g;
  ok := public.settle_ending(g, u,
    '{"display_name":"Settle","company":"Paid Co","sector":"saas","city":"Pune","ending":"acq","worth":500,"peak_arr":40}',
    '{"badges":["old","new"],"lessons":["cash","team"],"best_ending":"acq","best_goal":5,"album":[{"id":"a1"}],"dna":[{"co":"Paid Co"}],"pledge":null}', 7, 250);
  if not ok then raise exception 'an ending that was due was not settled'; end if;
  select * into p from public.profiles where id = u;
  if p.runs <> 3 or p.rep <> 17 or p.earned <> 350 then raise exception 'counts are wrong: runs %, rep %, earned %', p.runs, p.rep, p.earned; end if;
  if p.badges <> '{old,new}' or p.lessons <> '{cash,team}' or p.best_ending <> 'acq' or p.best_goal <> 5 then raise exception 'lists are wrong: % % % %', p.badges, p.lessons, p.best_ending, p.best_goal; end if;
  if p.album <> '[{"id":"a1"}]'::jsonb or p.dna <> '[{"co":"Paid Co"}]'::jsonb or p.pledge is not null then raise exception 'album, dna or pledge is wrong: % % %', p.album, p.dna, p.pledge; end if;
  if (select worth from public.scores where user_id = u) <> 500 then raise exception 'the score was not recorded'; end if;
  if (select rewards from public.games where id = g) <> 'paid' then raise exception 'the ending was not marked paid'; end if;
  -- a second call pays nothing
  ok := public.settle_ending(g, u, '{"display_name":"Settle","company":"Paid Co","sector":"saas","city":"Pune","ending":"acq","worth":900,"peak_arr":40}', '{"badges":["twice"]}', 7, 250);
  select * into p from public.profiles where id = u;
  if ok or p.runs <> 3 or p.rep <> 17 or p.earned <> 350 or p.badges <> '{old,new}' or (select worth from public.scores where user_id = u) <> 500 then raise exception 'an ending was paid twice'; end if;
  -- a worse ending keeps the better score and the better goal, and leaves alone what it does not mention
  insert into public.games (user_id, state, company, sector, city, status, ending, rewards) values (u, '{"phase":"over"}', 'Broke Co', 'saas', 'Pune', 'ended', 'broke', 'due') returning id into g2;
  ok := public.settle_ending(g2, u, '{"display_name":"Settle","company":"Broke Co","sector":"saas","city":"Pune","ending":"broke","worth":0,"peak_arr":10}', '{"best_goal":1}', 0, 0);
  select * into p from public.profiles where id = u;
  if not ok or p.runs <> 4 or p.best_goal <> 5 or p.best_ending <> 'acq' or p.badges <> '{old,new}' or p.album <> '[{"id":"a1"}]'::jsonb then raise exception 'a worse ending overwrote something: %', p; end if;
  if (select company from public.scores where user_id = u) <> 'Paid Co' then raise exception 'a worse ending replaced the best score'; end if;
  -- all or nothing: a payout that cannot be written (a pledge the table refuses) leaves the ending due and the profile untouched
  update public.games set rewards = 'due' where id = g2;
  failed := false;
  begin
    perform public.settle_ending(g2, u, null, '{"badges":["half"],"pledge":"not a pledge"}', 5, 5);
  exception when others then failed := true;
  end;
  select * into p from public.profiles where id = u;
  if not failed then raise exception 'a pledge the table refuses was written'; end if;
  if p.runs <> 4 or p.rep <> 17 or p.badges <> '{old,new}' or (select rewards from public.games where id = g2) <> 'due' then raise exception 'a failed payout left something half done: runs %, rep %, badges %', p.runs, p.rep, p.badges; end if;
  -- only an ending that is due, and only its owner's
  if public.settle_ending(g2, '00000000-0000-0000-0000-000000000001', null, '{}', 1, 1) then raise exception 'somebody else''s ending was settled'; end if;
  update public.games set rewards = null where id = g2;
  if public.settle_ending(g2, u, null, '{}', 1, 1) then raise exception 'an ending that was not due was settled'; end if;
  delete from public.scores where user_id = u;
  delete from public.games where user_id = u;
  delete from public.profiles where id = u;
  delete from auth.users where id = u;
end $$;
-- the open market's news (042): the same news is one row however often it is offered, it is read once, it goes with either company, and players cannot read it
do $$
declare a uuid; b uuid; c uuid; u uuid := '00000000-0000-0000-0000-000000000001'; n int; failed boolean;
begin
  insert into public.games (user_id, state, company, sector, city, slot, status) values (u, '{}', 'News To', 'coffee', 'Pune', 'main', 'ended') returning id into a;
  insert into public.games (user_id, state, company, sector, city, slot, status) values (u, '{}', 'News From', 'coffee', 'Pune', 'main', 'ended') returning id into b;
  insert into public.games (user_id, state, company, sector, city, slot, status) values (u, '{}', 'News Other', 'coffee', 'Pune', 'main', 'ended') returning id into c;
  insert into public.market_reports (to_game, from_game, kind, company, city, at) values (a, b, 'met', 'News From', 'Pune', 14);
  insert into public.market_reports (to_game, from_game, kind, company, city, at) values (a, b, 'met', 'News From', 'Pune', 14) on conflict (to_game, from_game, kind, at) do nothing;
  insert into public.market_reports (to_game, from_game, kind, how, company, city, at) values (a, b, 'answer', 'price', 'News From', 'Pune', 16);
  insert into public.market_reports (to_game, from_game, kind, how, company, city, at) values (a, b, 'answer', 'held', 'News From', 'Pune', 16) on conflict (to_game, from_game, kind, at) do nothing;
  insert into public.market_reports (to_game, from_game, kind, how, company, city, at) values (a, b, 'answer', 'held', 'News From', 'Pune', 22);
  insert into public.market_reports (to_game, from_game, kind, how, company, city, at) values (a, c, 'ended', 'broke', 'News Other', 'Pune', 30);
  update public.market_reports set seen = true where to_game = a and not seen;
  get diagnostics n = row_count;
  if n <> 4 then raise exception 'four pieces of news were offered six times and % were kept', n; end if;
  update public.market_reports set seen = true where to_game = a and not seen;
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'news was read twice'; end if;
  failed := false;
  begin insert into public.market_reports (to_game, from_game, kind, company, city, at) values (a, a, 'met', 'News To', 'Pune', 1); exception when others then failed := true; end;
  if not failed then raise exception 'a company brought news to itself'; end if;
  failed := false;
  begin insert into public.market_reports (to_game, from_game, kind, company, city, at) values (a, b, 'gossip', 'News From', 'Pune', 1); exception when others then failed := true; end;
  if not failed then raise exception 'a kind of news the game does not know was written'; end if;
  if has_table_privilege('authenticated', 'public.market_reports', 'select') or has_table_privilege('anon', 'public.market_reports', 'select') then raise exception 'players can read the market news table'; end if;
  delete from public.games where id = b;
  select count(*) into n from public.market_reports;
  if n <> 1 then raise exception 'news outlived the company it came from: % rows', n; end if;
  delete from public.games where id in (a, c);
  select count(*) into n from public.market_reports;
  if n <> 0 then raise exception 'news outlived the company it was for'; end if;
end $$;
