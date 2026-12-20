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
