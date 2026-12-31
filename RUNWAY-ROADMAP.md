# Runway roadmap

The owner's engineering and gameplay roadmap, from the 31 December 2026 review. One list, worked in order, in small pull
requests. This file is the place to look to see what is done, what is under way and what is waiting, and to pick the
work up in a new session.

**Rules for this file**

- An item is **done** only with evidence beside it: the pull request, and the test or measurement that shows it.
  "Merged" means it is in `main`; an open pull request is **in review**, not done.
- Every reported fault is reproduced before it is fixed. The reproduction goes in the pull request.
- Anything not checked is written down as not checked.
- Update this file in the same pull request that changes an item's state, or in a roadmap-only pull request.

**Standing rules for the work** (the owner's, with `AGENTS.md`)

- Work on a branch and open a pull request into `main`. Never push to `main`. Claude, in a session the owner is
  directing, merges its own pull requests once every check has passed, under the conditions in `AGENTS.md` ("Who
  merges"); anything on the list there is left open for the owner. Other agents never merge.
- No new responsibilities in `lib/engine/core.ts` or `lib/client/game-ui.ts`: new logic goes in its own file, and the
  two big files only call it.
- Existing saves keep working. Behaviour stays the same through refactoring: `npm run sim` prints the same games.
- No answer hints, no artificial difficulty and no added randomness to reach a win-rate target. Never force losses.
- Run the relevant tests and simulations after each meaningful change.

Status words: **done** (merged, with evidence) · **in review** (pull request open) · **in progress** · **pending** ·
**blocked** (says on what).

## Priority 0: correctness

| # | Item | Status | Evidence, or what is left |
|---|---|---|---|
| 0.1 | Investor promise erased when a buyer visits | done | #243, merged. `tests/fortnight-buyer.test.ts`: the promise test fails on the code before it. |
| 0.2 | A retried move lands on a replacement company | done | #242, merged. `tests/retry-same-company.test.ts`. |
| 0.3 | Renewal terms: a full-price renewal came back as "signed at 12% off" (`lib/engine/owed.ts`) | done | #246. Reproduced on main (seed 1). The save keeps the agreed price; `tests/owed.test.ts` runs three renewals with a save and reload between each. `npm run sim`: same 90 games. Merged 31 December. |
| 0.4 | A retired company can receive a stale write (#242 recheck) | done | #247. Verified: replacement leaves `version` unchanged and the save did not check `status`. `tests/save-only-active.test.ts`: 3 of 5 fail without the fix. Not run against a real Postgres. Merged 31 December. |
| 0.5 | Idempotent moves | done | #249. The page sends an id with each request that changes the game; the save remembers the last 16 in the same write as the result; a repeat is answered with the save. `tests/moves-once.test.ts`. Read first: the page never replays a failed batch, so a repeat needs a re-delivery below the page; none was reproduced for real. Not yet covering `/api/game/move`, `/api/team`, `/api/ads/redeem`. Merged 31 December. |
| 0.6 | Atomic company replacement | done | #250, migration 040 (**the owner runs it on the live database**). Reproduced: with the insert and the put-back both failing, the player was left with no company. `replace_game` retires and creates in one transaction and moves the retired company's version on. Run against a real Postgres here and in CI (`scripts/ci/db-check.sql`); `tests/replace-in-one.test.ts`. Not run through Supabase's HTTP layer. Merged 31 December. **Migration 040 has not been run on the live database yet**, so the live game still uses the older three steps (the code falls back). |
| 0.7 | Reliable end-of-game rewards | done | #251, migration 041 (**the owner runs it on the live database**). Reproduced: one failed profile write lost the lesson card, earnings and reputation for good. The ending is saved as due; `settle_ending` pays everything in one transaction, once; anything left due is paid when the player returns. `tests/rewards-once.test.ts` (including old way and new way giving the same profile), `scripts/ci/db-check.sql` against Postgres. Merged 31 December (by Claude, every check passed). **Migration 041 has not been run on the live database yet**, so the live game still pays the older way. |
| 0.8 | Audit every other commitment for the 0.3 fault (a later card restating terms that have since changed) | done | #256 and #257, merged 31 December. **Stored commitments**: one fault found and fixed. A second funding round replaced the first investor's promise, which was then never judged (measured: 18 of 81 rounds in 60 simulated games); each is now judged on its own month. A key customer's renewal, public guidance and the fortnight's promise held; the audit is written as `tests/commitments-continuity.test.ts`. **Promises made in words**: the two two-year discount deals are now contracts that renew at their price, and a co-founder's vest is what "wants out" goes by the second time. The job-hunt promise and the college fees cannot be made (their scenes are switched off). |
| 0.9 | Helpers that only read but change state | done | #258, merged 31 December. **Not reproduced**: 126 engine helpers the page calls, on 42 saved companies in every phase, 58,212 calls, none changed the save. `tests/read-only.test.ts` keeps it so. `bindView` repairs older saves in place, which is a save upgrade (1.4), not a read changing the game. The audit named no helper; if it has one in mind, check that one. |

### Found on the way

| Item | Status | Evidence, or what is left |
|---|---|---|
| A card's stated revenue change did nothing | done | #259, merged 31 December. The effect `mrrPct` had no rule and fell to a catch-all that made a NaN field and left revenue alone. Four late-game options now do what they say. `npm run sim`: 8 wins of 90 before, 6 after; nothing tuned. **For the owner**: the sizes on those four options were written when the effect did nothing. |
| Revenue-based financing stored with an instalment of NaN | done | #259. Stored as 0; saves that already have it are repaired by save migration 1 (#261). |
| The "Next: … Ready" chip in the top bar cannot be tapped | done | #273, merged 31 December. Found in the 3.3 sessions. It told a phone player the round was ready and did nothing; the raise button is under Company. Now, when it says Ready, pressing it starts the raise (or opens the round already under way). Checked on the test page at 390 wide on three saved companies: ready opens the pitch deck, a round under way opens it, a company not yet ready has nothing to press. The chip is not shown at 1280 wide, where the Overview panel has the button. The coffee company's phone game replayed on that branch opened the pitch deck 34 times (0 on main) with 0 problems. It looks the same as before: nothing yet says it can be pressed. |

### Outside the priorities

| Item | Status | Evidence, or what is left |
|---|---|---|
| Migrations reach the live database by themselves | blocked | On the owner. `.github/workflows/migrate.yml` pushes new migrations after CI passes on `main`, but its two secrets (`SUPABASE_ACCESS_TOKEN`, `SUPABASE_DB_PASSWORD`) are not set: its runs skip the push step. Until they are set, or 040, 041 and 042 are run by hand, 0.6 and 0.7 stay on their fallbacks and the open market's news (2.10, slice 2) does not travel. |
| Shorter checks | done | #253 (the owner's to merge: it changes CI). A pull request's checks took 10 to 11 minutes without the city pictures and 23 to 39 with them; server-only files no longer take pictures, and a branch is checked once, through its pull request. Merged 31 December. |
| Who merges | done | #252, merged. Claude merges its own pull requests in a session the owner is directing, under the conditions in `AGENTS.md`. |

## Priority 1: architecture

| # | Item | Status | Evidence, or what is left |
|---|---|---|---|
| 1.1 | Resume the engine v2 migration | pending | `lib/engine2` is 878 lines against about 41,900 in `lib/engine`; its adapter is not wired into the app and its learned weights are empty. First step: a written migration plan with a parity harness (the same seeds through both engines, compared month by month). **Needs the owner's call on scope before large moves.** |
| 1.2 | Typed state slices, one at a time | in progress | #264, merged 31 December: `GameState` is no longer `any`. `lib/engine/game-state.ts` types the basics (cash, customers, morale, hype, month, phase, industry, city, country, funding stage) and four parts with files of their own (`fmt`, `owed`, `promise`/`promiseQ`, `loans`); type check 0 errors, simulator unchanged. #263, merged 31 December: every effect a card can state has a name, a meaning and a type (`lib/engine/effects.ts`), and a name with no rule does nothing. #268, merged 31 December: buildings (`b`), the cap table (`cap`), key customers (`accts`) and named people (`ppl`) are typed, from a survey of 688 saved states; the type check found 21 places in `core.ts` that assumed one was there; `npm run parity` 31 of 31 identical and `npm run sim` unchanged. **Left**: about 390 fields. Type a part when it is moved to its own file. |
| 1.3 | Extract simulation systems; separate drawing from rules | in progress | New work is written outside the two big files (`workplace.ts`, `rooms.ts`, `promises.ts`, `effects.ts`, `save-format.ts`, `replay.ts`, `invariants.ts`, `game-state.ts`). **Moved out of `core.ts` so far**: the repairs to older saves (#267, merged 31 December: `lib/engine/systems/save-repairs.ts`, 98 lines) and the rules for what an effect does (#269, merged 31 December: `lib/engine/systems/effect-rules.ts`, 68 lines). `core.ts` was 22,023 lines and is 21,859. Nothing has been moved out of `game-ui.ts`. **How code is moved**: `npm run parity` (`tests/parity.ts`) prints a fingerprint of where six whole games, the 16 archived saves and nine faulty saves end; run it on main, move the code word for word, run it again and compare, then `npm run sim`. Both moves: 31 of 31 identical, simulator unchanged. **Next**: `ap()` and the trail beside it, then a whole system (the monthly rival step is the one the shared market touches). |
| 1.4 | Versioned save migrations and archived save fixtures | done | #261, merged 31 December. A save carries a format number (`fmt`); `lib/engine/save-format.ts` holds numbered migrations; 16 saves written by the engine of 1, 9, 16 and 24 December are archived with fingerprints, and each loads, upgrades, plays six months and breaks no rule. **Left, as follow-ups**: the unnumbered fixes in `migrate()` (`core.ts`) still run on every load, including the campus grid's own version number (`gv`, 2 to 4); move them into numbered migrations one at a time, each with a save that shows its fault. **Wanted from the owner**: real saves from the live database, with anything personal removed. |
| 1.5 | Deterministic replay and automated invariant tests | done | #260, merged 31 December. `lib/engine/replay.ts` replays a recorded game to the same save byte for byte (five games, up to 4,773 steps), and a save and reload anywhere in the middle changes nothing. `lib/engine/invariants.ts` holds the always-true rules, checked after every step of three whole games. The rules found #259. **Left, as a follow-up**: a real player's game cannot be replayed. The server's log of moves keeps the move and the database's time, not the time the rules were given, the clock ticks between moves, or what an AI-written card contained. |
| 1.6 | Preserve saves and check behaviour parity throughout | standing | `tests/save-continuity.test.ts`; `npm run sim` compared with main on every engine change. |

## Priority 2: gameplay

| # | Item | Status | Evidence, or what is left |
|---|---|---|---|
| 2.1 | The works: each industry's operating decision in its own building | done | #241. Real 3D city checked, software company only. Merged 31 December. |
| 2.2 | People walk to the building their job is done in | done | #244 (on #241). Real 3D city, 100 seconds: time at own building 0–12% before, 36–50% after. Software company, first city only. Merged 31 December. |
| 2.3 | Rooms: the fortnight at headquarters, customers in the sales office, the roadmap in the lab | done | #245 (on #244). Desktop and phone, software company. Merged 31 December. |
| 2.4 | Empty places left by people who have gone; construction that visibly progresses; buildings busier as the company grows | pending | City work: needs the picture check (`npm run shots`, or the real-3D test page). |
| 2.5 | A different campus layout per industry | pending | Names, models and works differ by industry today; the plots are the same. |
| 2.6 | Competing priorities inside each building (academy, marketing, finance) | pending | New rules of play: held until Priority 0 and the first of Priority 1 are done, by the review's own order. |
| 2.7 | Persistent rival relationships, anticipation, discoveries, long-term objectives | pending | |
| 2.8 | Rebalance difficulty with agreed player definitions and paired simulations | blocked | On the owner agreeing what "random", "average" and "skilled" players are. Last measured on main through #240, 1,020 games: random 0.3%, average 27.4%, skilled 53.2%. Targets 3–5%, 10–15%, 25–35%. The roughly ten-point rise since the run before has not been traced to a cause. |
| 2.9 | Cinematic milestones, animation, sound | pending | Done so far: the moment when somebody leaves (#240). |
| 2.10 | **Real players in a shared market, as recorded companies** (the owner's decision, 31 December, after Codex's redesign note: this comes next, ahead of the rest of Priority 2) | in progress | What was already there, for league friends only: a friend with the same kind of company in the same city is your rival at their real price and size, and other players' companies fight for a city as copies (`lib/engine/foes.ts`, migration 036). **Slice 1, #270, merged by the owner 31 December**: a founder with no such friend gets another founder's company, chosen automatically (same city and kind of business, within four times their size, played in the last 30 days; company name only, never the founder's). 13 tests; simulator and parity unchanged (they have no server). Paired games, 24 seeds an arm: invented rival 2 won, 8 broke, mean strength 0.76; a real company the same size 5 won, 6 broke, 0.52; twice the size 1 won, 7 broke, 0.64. Too few games to call a difference; nothing shows it harder. **Not checked**: the live database (how many founders find a match; the query's speed). **Slice 2, #272, merged 31 December**: each founder is told what their company did in other founders' markets while they were away, as letters: it became somebody's rival, how they answered its price cut (lowered theirs, spent on the product, or held), and that their company's story ended. Letters only: nothing in the company moves. Needs migration 042 (`market_reports`); the game runs the same without it and **no news travels until the owner runs it on the live database**. 22 tests in `tests/open-market.test.ts`; the migration and its check pass on a local Postgres from an empty database and on CI's Postgres 16; simulator and parity unchanged. **Not checked**: two real accounts on the live site. **Next slices**: (3) the recorded company carries what it is good at from the start, not only once it fights for a city, and a rival can run out of money because its founder did; (4) one pool of customers per city and business that every company there draws from; (5) the same business in any city when nobody is in yours. Each needs the owner's eye on what other players may see. |
| 2.11 | **The living company** (Codex's redesign note of 31 December; the owner said on 31 December to do all of it). The items below, in this order. Each is small pull requests, and anything that changes how hard the game is stays behind a switch until it has been measured | in progress | Read and checked against the code before planning. True: one fortnight scenario is registered for every business; an invented rival is three numbers (price, strength, quality) with no money or staff. Not checked: its claim about district competition in new companies against old saves. The note says itself that its diagnosis is untested, so 2.11a is built to be played and judged before the rest is spread across every business. |
| 2.11a | A live operation in one business: quick commerce run from its dark store | in progress | **What exists**: one decision a month (buy a small batch, buy in bulk, clear stock), settled at month end from demand, stock and dispatch (`lib/engine/industry.ts`), made inside the works building (#241). **To build**: the same month played out on the clock where the founder can see it (orders arriving, stock running down, what is holding the store back), and moves in the middle of the month (buy more stock at a worse price, pay for extra shifts, serve a smaller area), each with a cost. A month nobody touches settles exactly as today, so `npm run sim` does not move. **Step 1, the rules, in review**: `lib/engine/live-store.ts`, `storeInfo` and `storeMove`; 10 tests, among them 540 settlements equal to the old rule to the rupee and a check that no move is the best one in every store. No screen yet: a founder cannot reach it. **Step 2**: the building's screen and its sign on the campus. **Then** the owner plays it and decides. |
| 2.11b | The fortnight stops being a separate screen | pending | **Checked**: it is already not forced. It is offered on a strip at most once in five months, the company's clock runs on, and one nobody plans runs by itself (`fortnightMonth`). What is left of Codex's item is moving what it does to where the work is: half-days become people assigned in their building, customer problems become customers you can look at, weekends become overtime. Depends on 2.11a and 2.11c. Existing saves keep their fortnight in progress. |
| 2.11c | People you can see and give work to | pending | **What exists**: people walk to the building their job is done in (#244) and have trust, memories and roles. **To build**: assign a named person to a job in a building; they keep doing it until told otherwise; what they are good at shows in the result. |
| 2.11d | Rivals that are whole companies | pending | Real players' companies already are (2.10). **To build** for the invented ones: money of their own, so six months of discounting has a price; they can run out, be bought, or lose people. Needs the paired-games measurement before it is switched on, because it changes how strong the rival is over a game (measured in #270: mean strength 0.76 for an invented rival today). |
| 2.11e | Running the routine by itself, earned as the company grows | pending | **What exists**: `delegate` and mandates in `lib/engine/systems/operations.ts`. **To build**: a manager given standing responsibility for a live operation (2.11a), unlocked by headquarters level and that person's trust. |
| 2.11f | The live operation in every other business | pending | After the owner has played 2.11a. One business at a time, each from its own existing monthly decision (the roast calendar, the assembly line, the clinic calendar and so on). |
| 2.11g | One pool of customers per city and business that every company there draws from (2.10, slice 3) | pending | Needs the owner's eye on what other players may see, and migration 042 run. |

## Priority 3: validation

| # | Item | Status | Evidence, or what is left |
|---|---|---|---|
| 3.1 | Profile phone performance and late-game memory | pending | Nothing measured. The pictures so far come from a software renderer, which says nothing about frame rate. |
| 3.2 | Concurrent sessions, save recovery, backend load | pending | Route tests cover two races (0.2, 0.4) against the stand-in database. Nothing has been run against a real database under load. |
| 3.3 | Whole browser sessions across different businesses | in progress | Eight whole games on the test page from main, 31 December: coffee, EV, edtech and logistics, each at 1280 and 390 wide, a careful automated player, capped at 60 months. 0 problems found by the session's checks (no page or console error, no "undefined" or "NaN" in the text, no sideways scroll, nothing off the screen, no stuck screen). Six went bankrupt between months 27 and 38; two were still running at the cap; none reached a winning ending. Cards the game raised: 0.4 to 1.7 a month. **Found**: the four phone sessions never opened the pitch deck (three of four desktop sessions did). On a phone the raise button is two taps away under Company, checked by hand on a saved company; the "Next: … Ready" chip in the top bar cannot be tapped at any width. **Not checked**: a game played to a winning ending in the browser; fundraising on a phone; these sessions used the stand-in city, not the real 3D one; an automated player is not a person. Earlier: six long games, software companies, 0 problems. |
| 3.4 | Report measured results; name what is unverified | standing | Each pull request has a "Not checked" section. |

## Picking this up in a new session

- Read `AGENTS.md` first. Then this file, top to bottom, and take the first item that is not done or in review.
- Open pull requests to look at before starting: the ones marked **in review** above. If one has been merged, move its
  row to **done** with the merge as evidence.
- Checks: `npm run test:quick` (about a minute), `npm test` (everything, several minutes), `npx tsc --noEmit`,
  `npm run format:check`, `npm run sim` (90 games; compare with main's output line for line), `npm run win-rates`
  (1,020 games, about an hour on two cores), `npm run dominance`, `npm run audit:decisions`.
- The test page: `bash tests/ui/build.sh <dir>` builds the real screens and the real rules with the server faked;
  `REAL3D=1` in front builds it with the real 3D city. Serve the directory and open `index.html?state=<file>.json`;
  saved companies come from `tests/ui/make-e2e-states.ts`. Do not test on the live site: it holds the owner's company.
- A real Postgres for database functions: `npm install embedded-postgres` in a scratch folder gives `initdb`, `pg_ctl` and
  `postgres`; run it as a non-root user, apply `scripts/ci/supabase-stub.sql` and every file in `supabase/migrations/` in
  order, then the relevant block of `scripts/ci/db-check.sql`. CI's `database` check does the same on Postgres 16.
- GitHub from the command line here: `gh api repos/kishore8/runway/...` (the GraphQL commands do not work).
