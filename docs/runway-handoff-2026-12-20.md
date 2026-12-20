# Runway | Development handoff · 20 December 2026

Gameplay baseline [7cf8ed3](https://github.com/kishore8/runway/commit/7cf8ed33548fcf47c49edd4eb7fd435f611650fe) on main. Check newer commits before editing. Claude is handling CI. Keep gameplay work separate.

## Start next session

Play the [opening](https://runwaygame.app/play) on a phone and desktop using a fresh test slot. Preserve existing saves. Reproduce the original case with Meera, student founder, Bengaluru, specialty coffee, Kaapi Kaadu, Market road, personal first order and a co-founder. Repeat solo with the same seed in the local harness.

- [ ] Check both choices are readable and reachable. Verify the displayed payroll change, runway and actual ledger agree.
- [ ] Confirm the first buyer arrives and leaves, the referral returns, filing warnings precede fines and a pending application is protected.
- [ ] Play through the first investment. Record time to first sale, interruptions, idle stretches and places where the next action is unclear. Fix the worst blocker first.

## Implemented on main

- [x] First-month filing grace, payroll previews and first-payment celebration.
- [x] Opening dialogue, contract costs and workplace details for 16 Indian industries.
- [x] Employee departures can cost customers. Hiring or a trusted lead can help recover them. Co-founder agreements get a six-month review.
- [x] Eleven optional founder decisions, a one-year callback and a replay built from saved company memories.
- [x] First-buyer animation, vehicle queues, rain-sensitive bus stops and shared forecast/event weighting.

The latest local run passed 157 targeted tests. Separate checks covered 12 buyer animation paths and model construction for 16 industries. Live visual quality, device performance and retention remain unverified.

## Remaining work in priority order

| Priority | Work | Completion check |
| --- | --- | --- |
| P0 | Mobile UX and performance | Test small and large phones, touch, reduced motion and slow devices. Recheck hiring dropdowns, city controls, HQ builds, save/resume and WebGL recovery. Record frame times before and after fixes. |
| P1 | Learning engine v2 | Audit existing signals and samples. Start with one player habit and compare identical seeded runs. Show why the response changed, preserve critical events and verify save/reload determinism. Treat cross-player learning and real startup benchmarks as separate unverified work. |
| P1 | Continuous play and replayability | Check whether a founder can do useful work while waiting. Make one activity affect a later negotiation. Compare a second company with the first for repeated stories and inconsistent callbacks. |
| P1 | Cinematic outcomes | Play through funding, acquisition, bankruptcy and IPO. Show actual stakes, payout, people and consequences. Verify skip, replay, reduced motion and no duplicate rewards. |
| P2 | Living cities | Compare Bengaluru, Hyderabad and Mumbai at the same campus level. Improve local landmarks, employee routes and visible construction stages within the measured phone performance budget. |
| P2 | UI and sound | Unify action hierarchy, typography and transitions. Add distinct cues for sales, danger and milestones. Respect mute and test the experience without audio. |
| Validation | Real players | Recruit 30–50 opt-in testers once the opening is stable. Track first sale, first hire, investment, ten-minute activity and day 1/7/30 return by eligible cohort. The admin health page previously returned 404 in the review session. Verify access and data before reporting results. |

The desired win rate is roughly 10%. Define which endings count and compare human runs separately from bot simulations before tuning difficulty.

## Where to work

- Engine and forecasts — `lib/engine/core.ts`, `lib/engine2/brain/`, `tests/event-mix.test.ts`
- People and founder choices — `lib/engine/partner-plan.ts`, `customer-loyalty.ts` and `founder-time.ts` in the same directory
- Presentation — `lib/client/game-ui.ts`, `lib/client/street-traffic.ts`, `lib/client/founder-film.ts`, `app/globals.css`
- Validation — `tests/legacy-and-city.test.ts`, `tests/garage-fairness.test.ts`, `tests/opening-full-game.test.ts`, `app/admin/health/page.tsx`

Update this checklist after each verified change. Keep implementation, live playtesting and real-player evidence separate.
