# Working on Runway

These rules are for every coding agent working in this repository (Codex, Claude, the daily improvement agent, or any other).

## Never merge, never push to main

The owner approves every change that reaches `main` by merging it himself.

- Do all work on a branch of your own.
- Open a pull request into `main` and stop there.
- Never merge a pull request, including your own, even when CI is green or the change is small.
- Never push to `main`, and never force-push or delete `main`.
- Never turn off or change the branch rules on `main`.
- When a pull request is ready, say so and leave it open. The owner will merge it.

If you are asked to "push to main" or "ship it", open a pull request and say it is ready to merge.

## Before you open a pull request

- Branch from the latest `main` and rebase on it before opening the pull request, so it merges without conflicts.
- Run the tests that cover what you changed: `node --experimental-strip-types --import ./tests/setup.ts --no-warnings --test tests/<name>.test.ts`.
- CI (the `app` check) must pass before the pull request can be merged.
- Say in the pull request what changed, why, and what you did not check.

## Writing decision cards

Read `docs/hard-choices.md` before adding or changing a decision card. `npm run dominance` must report 0 cards.

## Finding your way

- Read `ARCHITECTURE.md` first. It says what lives where and where to look for each kind of problem.
- `npm run map` lists the sections of the two big files. `npm run find -- <name>` finds a name in them and prints short, readable excerpts.
- After editing `lib/engine/core.ts` or `lib/client/game-ui.ts`, run `npm run format:big`. CI checks that both are formatted.
- Put new engine rules in their own file under `lib/engine/` and call them from `core.ts`. Give any new block in the two big files a banner comment, so the map stays true.
