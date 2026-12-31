# Archived saves

`saves/` holds saved games written by older versions of the game. Every build must load each one, bring it up to
the current format, play it on, and break none of the always-true rules (`tests/save-format.test.ts`).

**Never edit or regenerate a file here.** An archived save is evidence of what an old version wrote; `saves.manifest.json`
holds each file's fingerprint and the test fails if one changes. Add saves, do not replace them.

## What is here

Named `<commit>-<industry>-month<N>.json`. Each was written by the engine at that commit, playing a plain game from
the demo company (first answer to every card) and saving at two points.

| Commit | Date | |
|---|---|---|
| `c436818` | 1 December 2026 | before the fortnight, the turf map and the campus's works |
| `9c1bc29` | 9 December 2026 | |
| `ffa8e78` | 16 December 2026 | |
| `41c90a1` | 24 December 2026 | before promises that come due, the co-founder bond and save formats |

## Adding one

From a checkout of the version that should write it (a git worktree is easiest):

    node --experimental-strip-types --import ./tests/setup.ts --no-warnings \
      <this repo>/tests/fixtures/make-old-save.ts <that checkout> <this repo>/tests/fixtures/saves <commit>

Then add the new files' fingerprints to `saves.manifest.json` (`sha256sum`). Add one before every change to the format
of a save, written by the version just before it, and whenever a player's save shows a fault no archived save has
(with anything personal removed).

These were made by a script, not by players. A real player's save has things a plain game never reaches: a listed
company, a co-founder who left, a team game. Real saves, with the owner's say, would make this stronger.
