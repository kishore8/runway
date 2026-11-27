-- Runway: players can no longer read their raw game rows straight from the database.
-- Run once in the Supabase SQL editor after 001-005. Safe to run again.
--
-- Why: the saved game includes the random seed. A player who reads their own row with the public
-- key could predict how risky choices will turn out. The game never reads these tables from the
-- browser (the server loads them with the service role and strips the seed), so nothing breaks.
drop policy if exists "read own games" on public.games;
drop policy if exists "read own actions" on public.game_actions;
-- With row level security on and no select policy, the public and signed-in roles see no rows.
