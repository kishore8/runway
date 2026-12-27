# System design: what keeps Runway up, and what gives way first

Written 20 December 2026 from the code on `main` and from measurements taken that day. Where a number is arithmetic
and not a measurement, it says so. No load test has been run against the live site.

## The shape

```
browser ── Vercel ─────────────────────────────── Supabase
           middleware: is this player signed in?   Auth
           route: load save → rules → save         Postgres (one row per company, the state as JSON)
                         └── sometimes ──────────  Anthropic API (a written card, a judged move)
```

No server remembers anything between requests. Everything lives in the database, so any number of server instances
can answer any player, and a crashed instance loses nothing.

## What already protects it

These are deliberate. Keep them when changing the code around them.

| Protection | Where |
|---|---|
| The server decides every outcome; the browser only predicts time passing | `lib/engine/core.ts` (`act`, `predictAct`) |
| A save is refused if another tab saved first; the move is then replayed once on the fresh save, reusing any AI card already paid for | `lib/game/store.ts` (`saveGame`), `app/api/game/action/route.ts` |
| A lost answer never resends the move: the browser reloads the save, because the move may have landed | `flush` in `lib/client/game-ui.ts` |
| A failed read is never reported as "no company", which would offer a new game over the real one | `app/api/game/route.ts`, `tests/load-failed.test.ts` |
| Rate limits per server instance and shared in Postgres; if the shared one fails, players are not locked out | `lib/http/rate.ts` |
| AI calls give up after 12 seconds, retry once, are capped per player per day, and fall back to written cards | `lib/ai/gm.ts` |
| Old action logs, news, counters and tickets are deleted daily | `app/api/cron/cleanup/route.ts` |
| Long histories reach the browser as a recent tail, the rest on request | `lib/game/history.ts` |
| Code runs correctly before a new migration has been applied | `lib/game/store.ts` (`noSlots`, `noTeams`) |
| **Every database call gives up after 10 seconds** (added with this page) | `lib/http/deadline.ts`, `lib/supabase/server.ts` |
| **Every browser request gives up after 45 seconds (sending) or 20 (reading)** (added with this page) | `api` in `lib/client/game-ui.ts` |

Before the last two, nothing on the path had a limit. A stalled database held each request open for as long as the
platform allowed, and a stalled phone connection left the game with every button dead until a reload.

## What one move costs

**Thinking is cheap.** For a company 85 months old (a 180 KB state), reading the save takes 0.6 ms and moving it
forward 1.5 ms on a small machine. The rules are not what limits the game.

**Waiting is the cost.** One move makes three trips in a row: the sign-in check, loading the save (with the rate
limit alongside), and writing it back. On 20 December a move took 0.5 to 0.8 seconds from India.

**The save is rewritten whole every time.** Its size grows with the company:

| Company age | Saved state | Sent to the browser |
|---|---|---|
| month 1 | 4 KB | 4 KB |
| month 8 | 24 KB | 23 KB |
| month 30 | 111 KB | 70 KB (21 KB compressed) |
| month 85 | about 180 KB | about the same as month 30: the histories are cut to a tail |

## Seeing where the time goes

Every answer from `/api/game` and `/api/game/action` now carries a `Server-Timing` header. In any browser: open the
developer tools, Network, click a request to `action`, Timing.

```
auth;dur=41.0, load;dur=38.2, rules;dur=1.6, ai;dur=0.0, save;dur=44.9
```

`auth` is the sign-in check, `load` and `save` are the database, `rules` is the game, `ai` is the Anthropic API.
A move that takes more than four seconds in total is also recorded as a `slow` event with the same line, next to
the errors on the health page (`app/admin/health/page.tsx`).

## What gives way first, in order

1. **The hosting plans, not the code.** The Vercel project is on the Hobby plan, which Vercel limits to personal,
   non-commercial use, includes one million function calls a month and keeps one hour of logs
   (https://vercel.com/docs/plans/hobby). Every move is a function call. `SECURITY.md` already lists Supabase Pro as
   needed before real players: a free project pauses after a week without traffic, holds 500 MB and has no daily
   backups. This page's author could not see which Supabase plan the project is on.
2. **Distance between the server and the database.** Functions run in Tokyo (`vercel.json`), and on
   27 December 2026 the database's address was in Amazon's Tokyo range too, so they are together. If one of them moves, each of the three trips pays for the distance. `load` and `save` in the timing header now show it:
   a few milliseconds each means the same region, 100 or more means it is far.
3. **The sign-in check on every request.** `middleware.ts` asks Supabase Auth over the network each time (`auth`
   in the timing header). Supabase's signing keys allow the check to be done locally (`getClaims`). The cost of
   switching: a session that was signed out or banned keeps working until its token expires, up to an hour.
4. **Rewriting the whole save.** Arithmetic, not a measurement: 100 players each making a move every five seconds
   in late-game companies rewrite about 3.6 MB of rows per second. The fix is to keep the long histories out of
   the row that is rewritten (an append-only table, with the engine holding only the tail it already sends to the
   browser). That is a project of its own and is not needed at today's traffic. The sign that it is: `save` in the
   timing header rising as a company ages.
5. **Finished companies are kept whole, forever.** Each ended or abandoned company leaves a row of up to 180 KB.
   Nothing deletes or slims them. On a 500 MB database that is a few thousand companies before compression.
6. **Live news connections.** The news ticker holds one Supabase Realtime connection per open game, and each
   Supabase plan caps how many can be open at once.

## What is not known

- Which Supabase plan and region the project uses.
- How the system behaves under load. Nothing above has been tested with many players at once.
- Whether the Supabase project uses the newer signing keys that item 3 depends on.

## Decisions that are the owner's

1. Move the Vercel project to Pro before ads or payments are switched on.
2. Confirm the Supabase plan and region; set `regions` in `vercel.json` to match the database.
3. Add an uptime check and an alert on errors. The health page shows problems, but nothing tells anyone.
4. Whether to switch the sign-in check to the local one (item 3 above).
5. How long a finished company's full state is kept (item 5 above).
