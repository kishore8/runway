# Runway balance handoff

## 27 December 2026 · second chances, and a listing that can count

Seeds 23000 to 23059 for each style (180 games), not used for tuning. The careful bot now retires when the Company page says it would count as a win; the "before" row uses the same bot on the old rules.

| Rules | Careful | Risky | Lazy | Overall |
|---|---|---|---|---|
| Before | 11/60 (18%), 22 ousted | not run | not run | |
| After | 17/60 (28%), 14 ousted | 2/60 | 0/60 | 19/180 (10.6%) |

- A small-board listing counts at 1.5 times the listing price (it was 3), after four quarters, with the profit record intact.
- Six months of a worn-out team, and the first weak quarter of a founder the board can remove, each ask once. Every answer costs something.
- With the old careful bot (it held on for twelve quarters whatever the page said) wins on seeds 21000 to 21039 went from 4 to 6 of 120, so most of the gain needs a founder who reads the page.

## 21 December 2026 · partner rotation and exit checks

The goal is 10–15% overall including qualified handovers. Score completed runs with `endWin`. An ouster after listing loses. Results are for scripted players.

| Simulation | Overall | Careful | Passive | Risky |
|---|---|---|---|---|
| Before #76 · 3c941f0 | 25/90 (27.8%) | 15/30 | 0/30 | 10/30 |
| After #76 · 5ec78bb | 26/90 (28.9%) | 14/30 | 1/30 | 11/30 |
| Through #83 · standard | 17/90 (18.9%) | 11/30 | 1/30 | 5/30 |
| Partner pricing and service changes · standard | 19/90 (21.1%) | 14/30 | 1/30 | 4/30 |
| Exit checks and rotation · standard, before team reference scoring | 12/90 (13.3%) | 8/30 | 1/30 | 3/30 |
| Partner pricing and service changes · matched | 19/90 (21.1%) | 14/30 | 0/30 | 5/30 |
| Exit checks and rotation · matched, before team reference scoring | 11/90 (12.2%) | 8/30 | 0/30 | 3/30 |
| With team references · matched | 10/90 (11.1%) | 7/30 | 0/30 | 3/30 |

Standard runs start at seed 1000 and assign a different start to each bot. Matched runs give the same city, sector, year and seed to each style for 30 starts from seed 6000. The earlier partner and pricing results were saved before the architecture port. The new results are full engine replays against the same inputs. No stuck games, timeouts, month caps or action errors occurred in either new set. The final matched run supersedes the preliminary result. Each win moves the total by 1.1 percentage points.

### Reproduce

```sh
SIM_ROWS=1 SIM_SEED=1000 npm run sim
SIM_ROWS=1 SIM_SEED=6000 SIM_MATCHED=1 npm run sim
```

The first command on this branch includes team references. Only the matched set was replayed after wiring the confidence adjustment. The default bots see supplier information a player must discover. They do not exercise all active service interventions. This is a balance check, not a retention estimate.

### How players can influence the result

- A recent team promise or co-founder agreement can affect confidence with team investors for 12 months. Only the latest reference counts. An active backer can return while the other seats rotate.
- Listing is a milestone. To retire with a public win, keep service misses below two and maintain the main-board operating record. That means 9 profitable months in 12, including the latest 3, and a 12% margin. Each close with service at least 60 removes two misses.
- New small-board listings also need four reported quarters and a share price of at least twice the issue price. Previously listed firms keep their original price target. Completed games retain their verdict.
- Private equity sales with at least three service misses and a failed earnings test are rescues. The quoted payout is preserved. A qualified handover still counts as a win.

Next, check whether players can explain the retirement target and find the recovery actions without a hint. Verify that the same founder notices new people on a repeat run.

## Archived measurements and decisions

## What changed

- Hiring fees count people already serving notice in the same role. Hiring previews include their projected payroll. Actual salaries still start when they join. A one-use hiring discount applies only to the next offer in a multi-hire estimate.
- Attacks with zero potential customer gain cannot spend cash or generate trophies. City launches can still open a branch while capacity is full.
- Rivals respond to the two most recent paid attempts in the current and previous two game months. A matching tactic costs 8% of campaign power per attempt, even after a loss. Switching tactics and waiting are both valid responses. Previewing a campaign is free.
- Each branch below 50% staffing health reduces new-city campaign power by 8%, capped at 16%. Existing odds limits still apply. These percentages affect power, not win probability directly.
- Breaking a founder pledge or co-founder agreement reduces new private pre-money offers by 6% for three months, then 3% for three more. The latest breach restarts the clock. Penalties do not stack. Government offers and signed deals are unchanged. The term-sheet comparison shows the reason.
- These are explicit simulation rules. They do not train a model. Optional history fields need no database migration.

## Measured on 21 December 2026

`npm run sim` (90 games: seeds 1000 to 1089, 30 per strategy), one seed set, so treat a difference of five points or less as noise.

| Code | Wins | Careful | Lazy | Reckless | Stuck games |
|---|---|---|---|---|---|
| `main` before #71 | 31 of 90 (34%) | 16 | 1 | 14 | 0 |
| `main` after #71 to #73 | 25 of 90 (28%) | 15 | 0 | 10 | 0 |
| with #74, #75 and #76 merged on top | 21 of 90 (23%) | 12 | 1 | 8 | 0 |

The three changes merge cleanly together and move the result the right way.

### Which endings the 23% is made of

Per game, on the last row's code. "Win" here is the engine's own `endWin`, which gives 20; the simulator's 21 also counts one careful founder who was ousted after a full listing.

| Route | Careful | Lazy | Reckless |
|---|---|---|---|
| Full listing, proven | 9 | 1 | 0 |
| Handed over a company that was built to last (60+ months, profitable) | 2 | 0 | 6 |
| Private-equity sale that paid ₹10 crore or more | 0 | 0 | 2 |
| **Not wins:** small-board listing, not yet proven | 8 | 1 | 0 |
| **Not wins:** ousted (9 of the careful ones after a small-board listing) | 10 | 1 | 3 |
| **Not wins:** broke or burned out | 0 | 26 | 7 |
| **Not wins:** sale that paid under ₹10 crore, or other | 1 | 1 | 12 |

What this says:

- **The "careful bot lists in 21 of 30 games" figure counted the small-board listing.** The engine does not count that as a win until it is proven. Full, proven listings are 9 of 30 for careful play, 1 of 30 for lazy, 0 of 30 for reckless.
- **Counting only a full listing or a sale that pays, the game is at 12 of 90 (13%)**, inside the 10 to 15% goal. Most of the rest, eight games, is the "built to last" handover.
- **Reckless play wins "built to last" three times as often as careful play (6 against 2).** Careful founders mostly go on to list instead, and nine of them are then ousted after a small-board listing. That is worth a look before any tuning: it may be the bot's habit, or the small board may be a worse deal than it reads.

### Tried and dropped

- **A growth test in the listing check** (last twelve months' revenue 25%, then 40%, above the year before). Not one of the 90 games ended differently: a company that reaches the listing is already growing faster than that.
- **`SCALE_DRAG` at 2.6 and 4.0** (on 20 December, before #71): 23% and 30% against 34% at 1.6. Not monotonic, so not a usable dial on one seed set.
