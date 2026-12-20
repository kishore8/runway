# Runway engine v2: staged rebuild with a learning brain

Decided 7 Dec 2026: rebuild the engine in stages behind the current game API, so the live game keeps
working, saves carry over, and every step is tested. The brain learns from three sources: this
player, all players' games, and real startup benchmarks.

## Why

- `lib/engine/core.ts` is one 430 KB file (2,920 very long lines) holding economy, people, buildings,
  fundraising, events, the brain, saves and UI helpers. Everything shares two globals (`S`, `M`).
- Systems share one random stream, so a change in one place changes the dice everywhere (we saw this
  with the weekly event and a brain test).
- Content (cards, events, arcs) is mixed with code, so adding a story means editing the engine.
- The brain is hand-written rules and multipliers; it cannot learn from what happens to players.

## Shape of v2

```
lib/engine2/
  kernel/        the only place that owns time and state
    state.ts     typed state, split into slices (company, finance, people, campus, raise, world, player, meta)
    rng.ts       seeded random streams, one per system (changing one system never moves another's dice)
    bus.ts       events between systems (month closed, hire joined, term sheet signed ...)
    registry.ts  systems register their actions, monthly steps and read models
    clock.ts     game time, the months allowance, real-time timers that keep running while months wait
  systems/       one folder per system, each with its own tests
    economy, finance, people, hiring, campus, fundraising, market, events, activities, social
  content/       cards, events, arcs, scenarios as data, validated by a schema at load time
  brain/
    features.ts  a fixed feature vector from company state + player habits (runway, growth, churn, trust ...)
    player.ts    online learning of this player's habits (what we have now, done properly)
    model.ts     small model: features -> probability of each event family and outcome; weights are data
    explain.ts   "Why now" lines from the features that pushed an event up
    train/       offline training from all players' games, and calibration to real benchmarks
  adapter.ts     the current API (newGame, act, advance, predictAct, info functions) routed to v2
                 systems when migrated, to the old engine otherwise
```

Rules for every system: no globals; pure functions of (state slice, action, rng, now); emits bus
events; declares its own actions and read models; ships with tests.

## The brain

1. **This player**: habits learned online (cash cushion, risk, keeping your word, marketing nerve,
   people or machines, replies, team care, buying, getting out, judgement), recent moves weighted more.
2. **All players**: every month we log an anonymised feature vector, what the brain chose, what the
   player did, and how the company ended. A training job fits the model's weights (start with
   logistic regression per event family; small enough to run in the browser) and publishes them as
   a versioned JSON file. No personal data is stored: no names, no free text.
3. **Real benchmarks**: growth rates, burn multiples, survival and time-to-round by stage and country,
   from public reports; the model is checked against them so the game's outcomes stay realistic
   (target: about 10% of games end in an IPO or a sale that pays the founder).
   Two settings in core.ts hold today's engine near that target: `SCALE_DRAG` (growth slows as revenue grows) and
   `SHOCK_P` (chance of an outside shock each month). Check a change with `npm run sim`. The other good endings,
   leading the market and a company built to last, come on top of the 10%.

## Stages

| Stage | What | Done when |
|---|---|---|
| 0 | Foundations: kernel, rng streams, registry, clock, adapter; old engine runs through the adapter | all current tests pass through the adapter |
| 1 | Brain v2: features, player model, model with hand-set weights, explain; telemetry table and logging | event mix matches today's within tolerance; Why-now from features |
| 2 | Economy and finance (revenue, costs, books, tax, cash flow) | books tests and sim stats unchanged |
| 3 | People, hiring, campus (buildings, land, cities) | |
| 4 | Fundraising (deck, outreach, meetings, term sheets, diligence) | |
| 5 | Events and content as data (cards, events, arcs, scenarios, countries) | adding a story = adding a data file |
| 6 | Waiting activities, live decisions, social, leagues | |
| 7 | Trained weights from all players' games; benchmark calibration; remove the old engine | |

Each stage ships on its own; the game never stops working.

## Cross-game learning and growth benchmarks

### Before public launch

Keep LEARNED empty. Internal and incognito runs cannot establish player retention. The server can still collect development samples. Set RUNWAY_PUBLIC_LAUNCH_AT on the server before launch and use the same ISO 8601 timestamp with an explicit timezone for offline training. Do not backdate the release. With the cutoff set, the server skips games created before it and older saves without a start time. Use separate test projects after launch, since incognito testing in production cannot be identified reliably.

### Reviewing a candidate

Export only game, mi, wv, country, kind, won, v and created_at from brain_samples as a JSON array. Keep exports outside the repository. Run `node --experimental-strip-types scripts/brain-train.ts rows.json` in the environment with the launch timestamp. For a diagnostic simulation use `node --experimental-strip-types --import ./tests/setup.ts scripts/brain-train.ts --sim 10`. Simulation output never contains deployable weights.

The trainer uses the earliest available observation per game and event category, from at most the last 60 recorded events per game. It requires the current vector length and weights version. Games are anonymous, so this split separates games and cannot establish distinct players. For Indian HQ games the three comparisons are founder judgement with media, marketing with competitors and replies with support. A held-out game never participates in fitting. Each category needs 160 training games and 40 validation games, at least 10 wins and losses in training and four of each in validation. The model must improve validation Brier score by at least 2% relative to a constant prediction. These cutoffs are provisional.

This estimates associations among completed games. It cannot show whether sending more of an event helps a player. Review the candidate, compare identical seeds with and without it, and check win rate, event balance and pacing before introducing a versioned weights file. The learned multiplier stays between 0.9 and 1.1. Timed decisions, follow-ups, story arcs, board decisions and acquisitions bypass this adjustment.

### First real-world comparison

Private Indian B2B SaaS HQ pitches compare annual revenue growth with [SaaS Capital’s 2026 report, Figure 2](https://www.saas-capital.com/wp-content/uploads/2026/07/RB34WS1-2026-B2B-Benchmarking-Private-SaaS-Company-Growth-Rates.pdf). Annualised monthly revenue sets the size band using the existing in-game USD conversion. The survey is international and may not represent Indian founders. A top-quartile result adds two confidence points and a result below the lower quartile costs two. This is a game balance choice. Other sectors and companies missing a year of comparable history receive no adjustment.
