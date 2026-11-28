-- Runway: tighten what the public key can do straight against the database. Safe to run again.
--
-- 1. Leaderboards stay public, but only their display columns. Player account ids and game ids
--    are no longer readable with the public key (they let anyone link one player's rows together).
-- 2. The browser can never insert, update or delete any table directly. All writes already go
--    through the game server (service role); row level security blocked them too, this is a second lock.

-- Public boards: column-level read access only.
revoke select on public.scores from anon, authenticated;
grant select (display_name, company, sector, city, ending, worth, peak_arr, updated_at) on public.scores to anon, authenticated;

revoke select on public.season_scores from anon, authenticated;
grant select (season, city, display_name, company, points, updated_at) on public.season_scores to anon, authenticated;

revoke select on public.company_ranks from anon, authenticated;
grant select (season, display_name, company, country, city, sector, value, listed, generation, updated_at) on public.company_ranks to anon, authenticated;

-- No direct writes from the browser, on any table in public (current and future).
revoke insert, update, delete, truncate on all tables in schema public from anon, authenticated;
alter default privileges in schema public revoke insert, update, delete, truncate on tables from anon, authenticated;

-- Server-only tables: no direct reads at all with the public key.
revoke select on public.rate_hits, public.ops_events, public.ad_tickets, public.games, public.game_actions from anon, authenticated;
