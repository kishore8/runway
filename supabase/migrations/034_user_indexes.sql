-- 034: three indexes for "everything that belongs to one player". Safe to run twice.
--
-- Until now the only index on games by player covered running companies (games_user_active), and game_actions and
-- ops_events had none by player at all. So these read the whole table every time:
--   - a new company looking up the player's last finished one ("same market, try again", second-time founders)
--   - deleting an account, and the daily clean-up of old guest accounts: Postgres checks every table that points
--     at the user, and without an index that check is a full read of games and of game_actions per account
--   - funnel_summary on the owner's health page, which counts each new player's companies, actions and visits
-- Measured on a local copy with 10,000 players (60,000 companies, 500,000 actions, 200,000 ops rows):
--   last finished company 9.1 ms -> 0.05 ms, deleting one account 34 ms -> 7 ms,
--   funnel_summary for a week of 10,000 new players: stopped after 2.5 minutes unfinished -> 1.2 seconds.
-- All three grow with the tables, so the gap widens as the game does.
--
-- These are plain "create index" statements: each locks its table against writes while it builds. On tables of
-- this game's present size that is well under a second.

-- every company of a player, newest finished first
create index if not exists games_user_ended on public.games (user_id, ended_at desc);

-- every action of a player (account deletion, the funnel)
create index if not exists game_actions_user on public.game_actions (user_id);

-- a signed-in player's ops rows (account deletion, guest clean-up, the funnel's device lookup)
create index if not exists ops_events_user on public.ops_events (user_id) where user_id is not null;
