# Runway balance handoff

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

### Still to decide

Whether "built to last" counts toward the 10 to 15% goal. If it does not, the goal is met on this seed set. If it does, the lever is that ending's bar (60 months, nine profitable months of twelve), not the listing.

## Next session

1. Check which of #74 (service recovery) and #75 (first customer introductions) have landed before comparing results. Keep the same features and seeds on each side of the comparison.
2. Run `npm run sim` at the parent and with this change. Compare IPO, sale, failure and other endings separately by strategy. Record early failure months, hiring counts and expansion attempts. Check that bots actually use the changed paths.
3. The prior reported careful-bot IPO rate was 21/30. The provisional goal of 10–15% overall success is a different metric. Agree which endings count, then run multiple seed sets and compare by industry before tuning. Check that thoughtful play still beats reckless play.
4. When playtesting resumes, check whether players can explain why an offer fell or a campaign weakened and what to do next. Watch five new players first. Exclude internal and incognito runs from retention estimates.
5. Still unverified: real-device layouts, player retention, learned-weight quality, and the combined effect of the balance changes on full runs. No production data or CI changes are needed for the local simulations.
