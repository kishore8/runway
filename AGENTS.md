# Working on Runway

These rules are for every coding agent working in this repository (Codex, Claude, the daily improvement agent, or any other).

## Merging, and never pushing to main

Every change reaches `main` through a pull request. Nothing is pushed to `main` directly.

- Do all work on a branch of your own.
- Open a pull request into `main`.
- Never push to `main`, and never force-push or delete `main`.
- Never turn off, change or go around the branch rules on `main`, and never merge with an administrator's override.

If you are asked to "push to main" or "ship it", open a pull request.

### Who merges

**Claude, in a session the owner is directing, merges its own pull requests** (the owner's decision, 31 December 2026).
It does so only when all of these hold:

- The pull request is Claude's own, from this session's work, and does one job.
- Every check that ran on its latest commit has passed: `app` always, and `database` and `city` when they run. A check
  still running is not a pass. A check skipped by the workflow's own design is not a failure.
- GitHub reports it mergeable, with no conflicts. A stacked pull request is merged after the ones it is built on.
- Its description has the plan, what changed, what was checked and what was not.
- After merging, say which pull request was merged and what the owner still has to do, if anything.

**Claude does not merge, and leaves the pull request open for the owner, when:**

- The change breaks or weakens something on the keep-working list below, or needs a decision about the product
  (difficulty targets, what the game charges for, what a screen is for).
- It changes these rules, `CLAUDE.md`, the CI workflows or anything about who may do what, unless the owner asked for
  that exact change.
- It touches payments, sign-in or account deletion.
- It needs a database migration that the running game cannot do without. A migration is fine to merge when the code
  works both before and after it is run; the pull request must say so, and say that the owner has to run it.
- A check failed, or the result of a test or a simulation was not what the description says.
- The owner has said to wait.

**Every other agent** (Codex, the daily improvement agent, any agent running without the owner in the conversation)
**never merges**, including its own pull requests, even when CI is green or the change is small. It says the pull
request is ready and leaves it open.

## Plan first, then build

For anything bigger than a one-file fix, write the plan before you edit: which files you will change, what must keep
working, and how you will check it. Put the plan at the top of the pull request description, then build that plan and
only that plan. If the work turns out to need something the plan did not say, add it to the plan first.

One job per pull request. A pull request that fixes a bug, restyles a screen and tidies a file cannot be reviewed.

## What must keep working

Check your change against this list before you open a pull request, and say in the pull request which of these it
touches. If a change has to break one of them, stop and ask the owner first.

- **Every city has its own 3D map.** Cities are managed one at a time, each in its own city. Never replace them with
  one screen that runs all cities.
- **Every decision is a real trade-off.** No option is the obvious pick, and no option says what it is good or bad
  for: it shows what it is, what it costs and what it binds you to, never pros and cons (`docs/hard-choices.md`,
  `tests/no-for-against.test.ts`). `npm run dominance` reports 0 cards.
- **Questions follow the player.** Cards, pop-ups and inbox messages are chosen for where this company is now.
- **Starts are in India; other countries open later as branches** (`INDIA_ONLY_STARTS`, `ABROAD_EXPANSION` in
  `lib/engine/countries/meta.ts`).
- **One logo: the two slanted bars** (`lib/brand-mark.ts`), everywhere in the game and the site.
- **A saved company is never lost or overwritten** (`lib/game/store.ts`, `tests/move-conflict.test.ts`).
- **The server decides, the browser only draws and asks** (`ARCHITECTURE.md`).
- **The city still draws for everyone:** on a phone, in Day, Dusk and Night, with reduced motion turned on, and as the
  illustrated view when 3D cannot start.
- **A tidy-only change does not move the simulator.** `npm run sim` prints the same games as before.

## Changes to the 3D city: look at it

The tests replace three.js with a stand-in, so they pass even when the city is broken or ugly. If your change touches
how the city looks (the 3D sections of `lib/client/game-ui.ts`, `lib/client/postfx.ts`, the 3D helpers in
`lib/client/`), take the city shots and look at them:

```
npm run shots            pictures of the real city in /tmp/city, all of them on one page: /tmp/city/sheet.jpg
```

- Open `sheet.jpg` yourself. Never write "looks good" about pictures you have not opened.
- In the pull request, say what you saw: what changed, and anything that looks wrong (a building floating or sunk,
  things overlapping, a flat or washed-out light, a city that lost its own look).
- If three.js is not installed where you work, push the branch and read the pictures from the `city` check on the pull
  request (its `city-shots` download). Say so in the pull request.
- The check only proves that the city started and drew. Whether it looks right is your job, and then the owner's.

## Before you open a pull request

- Branch from the latest `main` and rebase on it before opening the pull request, so it merges without conflicts.
- Run the tests that cover what you changed: `node --experimental-strip-types --import ./tests/setup.ts --no-warnings --test tests/<name>.test.ts`.
- CI (the `app` check, and `database` and `city` when they run) must pass before the pull request can be merged.
- Say in the pull request what changed, why, and what you did not check.

## Writing decision cards

Read `docs/hard-choices.md` before adding or changing a decision card. `npm run dominance` must report 0 cards.

## Finding your way

- Read `ARCHITECTURE.md` first. It says what lives where and where to look for each kind of problem.
- `npm run map` lists the sections of the two big files. `npm run find -- <name>` finds a name in them and prints short, readable excerpts.
- After editing `lib/engine/core.ts` or `lib/client/game-ui.ts`, run `npm run format:big`. CI checks that both are formatted.
- Put new engine rules in their own file under `lib/engine/` and call them from `core.ts`. Give any new block in the two big files a banner comment, so the map stays true.
