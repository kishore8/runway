# Runway, rebuilt from scratch

No one is playing yet, so we start fresh: no save compatibility, no wrapping of the old engine.
The old game (`lib/engine`, `lib/client/game-ui.ts`, two layered stylesheets) stays live until the new one
can replace it, then it is deleted.

## What stays, what goes

| Kept | How |
|---|---|
| Next.js + Supabase stack, login, hosting | Unchanged |
| Story and events | Written new, as plain data (no code inside content): a fresh cast with memory, story arcs that branch on what you chose months ago, and every event checked for a real founder lesson. The old text is only a reference. |
| 3D campus | Designed and built new: a living campus that shows the company's real state (team at desks, servers glowing under load, rival towers across the street), smooth on phones, with a 2D fallback. |
| Brain v2 (`lib/engine2/brain`) | Already fresh code; the new engine uses it directly |
| Kernel (`lib/engine2/kernel`) | Seeded streams, registry, bus, clock |

Everything else is new code: typed state, one file per system, no globals, no golfed code.

## Shape

```
lib/engine2/
  kernel/      rng streams, registry, bus, clock (done)
  brain/       features, weights as data, read, explain, training samples (done)
  game/
    state.ts   typed GameState, version, newGame
    data/      sectors, roles, cities, countries, events (pure data)
    systems/   product, market, team, finance, events, funding, exits, activities, social
    api.ts     newGame / act / month / info: the only thing the app calls
app/v2/        new play screen (route), switched to / at the end
components/v2/ new UI, one design system, one stylesheet
```

Rules:
- Systems never call each other. They read state, change their own slice, and emit events.
- Every number the game uses lives in a data file with a one-line source or reason.
- Each system ships with unit tests; the whole game ships with a sim bot and balance targets.

## Balance targets (checked by `tests/v2/sim`)

- About 10% of games end in a real win (IPO, or a sale that pays the founder).
- Careful play clearly beats lazy and reckless play.
- Numbers match Indian startup reality: salaries, CAC, churn, gross margin, round sizes and dilution.

## Stages

| Stage | Delivers |
|---|---|
| F1 | Core loop engine: garage → company, product, users, pricing, marketing, hiring, monthly books, events from the brain, endings. Sim bot. |
| F2 | Fundraising and exits: angels, seed to Series C, term sheets, dilution, acquisition offers, IPO. |
| F3 | New play UI at /v2: one design system, mobile first, inbox, decisions, books, team. |
| F4 | Story content ported as data; people with memory; Why-now reasons; habits. |
| F5 | Months allowance and waiting activities (negotiation, sprint, draft, explore, founder work). |
| F6 | Social: friends feed, share cards, leagues, DNA and pledges; brain samples from all players. |
| F7 | 3D campus view. |
| F8 | Switch runwaygame.app to the new game, delete the old engine, UI and stylesheets. |

## Status (7 Dec 2026)

All stages are built and the site points at the new game (/play). The first version is removed.

- Engine: lib/engine2 (kernel, brain, game systems, written content). 45 tests; bots win about 10.8% (careful 24%, reckless 9%, lazy 0%).
- Brain: features and weights as data, habits, Why-now reasons, a pacing director, trend-aware runway, a 24-future forecast, and an anonymous sample log with a training script (learned layer empty until real games arrive).
- Extras: leagues, season companies, team companies with votes, advisors, rewarded ads (off).
- Migrations to run in Supabase, in order: 022_brain_samples, 023_games_v2, 024_games_v2_slots.

Not yet verified: the three.js campus (no three.js in the build workspace; falls back to a drawing), real fonts and real phones.
