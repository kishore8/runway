# Runway | Development handoff · 20 December 2026

Gameplay baseline [7cf8ed3](https://github.com/kishore8/runway/commit/7cf8ed33548fcf47c49edd4eb7fd435f611650fe) on main. Check newer commits before editing. Claude is handling CI. Keep gameplay work separate.

## Start next session

Play the [opening](https://runwaygame.app/play) on a phone and desktop using a fresh test slot. Preserve existing saves. Reproduce the original case with Meera, student founder, Bengaluru, specialty coffee, Kaapi Kaadu, Market road, personal first order and a co-founder. Repeat solo with the same seed in the local harness.

- [ ] Check both choices are readable and reachable. Verify the displayed payroll change, runway and actual ledger agree.
- [ ] Confirm the first buyer arrives and leaves, the referral returns, filing warnings precede fines and a pending application is protected.
- [ ] Play through the first investment. Record time to first sale, interruptions, idle stretches and places where the next action is unclear. Fix the worst blocker first.

### Opening follow-up · 20 December

- [x] Measured the existing Kaapi Kaadu save without advancing it. Referral buttons began at y=881 on 1280×720 and y=960 on 375×667, inside a scrollable panel. Moved the month-one action under the outcome headline and increased referral touch targets from 42 to 46 CSS pixels.
- [x] Ran Meera with normal starting cash at seeds 13, 19 and 24, both solo and with a co-founder. Followed the referral, borrowed when offered, handled the rival and crisis personally and accepted one investment. Checked loan reload, payments and ledger balance. The loan preview now uses the same market adjustment as the posted instalment. The runway warning no longer advertises an unavailable bridge.
- [ ] Verify the revised layout in a fresh browser slot on both sizes. Confirm interview and filing options remain easy to discover. Time the first sale, count interruptions and try the no-loan route. In a separate 32-seed co-founder simulation, skipping the cash intervention resulted in zero offers on this referral path. Borrowing reached 32. These are scripted choices, not player retention data.

## Implemented on main

- [x] First-month filing grace, payroll previews and first-payment celebration.
- [x] Opening dialogue, contract costs and workplace details for 16 Indian industries.
- [x] Employee departures can cost customers. Hiring or a trusted lead can help recover them. Co-founder agreements get a six-month review.
- [x] Eleven optional founder decisions, a one-year callback and a replay built from saved company memories.
- [x] First-buyer animation, vehicle queues, rain-sensitive bus stops and shared forecast/event weighting.

The latest local run passed 157 targeted tests. Separate checks covered 12 buyer animation paths and model construction for 16 industries. Live visual quality, device performance and retention remain unverified.

## Adaptive decisions · local verification

- [x] Compared identical seed and finances with different customer decisions. Repeated subsidies or solo delivery reduce the smaller angel cheque by 5% of the original amount. Sharing a repeated service workload adds 5%. The investor explains the change. The original cheque, both stakes and the option to decline are unchanged.
- [x] Simulated rivals remember two explicit responses to price cuts across the inbox and event cards. Only different months within 30 months count. An opposite reply breaks the pattern. Existing prompts gain a comparison or customer outreach option. No additional event is scheduled.
- [x] Checked save/reload, duplicate answers, legacy saves without a helper record, and neutral treatment of friends. The rules use local history only.
- [ ] Playtest the explanations and measure how often the tactics appear in ordinary games. Check whether the 5% adjustment and 30-month window feel fair before tuning. Cross-player learning and real-world calibration remain separate work.

## Company replay, commuter and podcast work

- [x] Retain funding, listing and sale figures when they happen, including a zero founder payout. Replay uses saved company and city details, with fallbacks for old saves. The final frame offers a restart.
- [x] Recent podcast bookings affect private initial term sheets for six game months. Meeting the target earns 3%, missing it or dodging the question costs 3%, and a successful retry earns 1%. Government terms stay fixed.
- [x] Platform riders board during a bus stop. Local Three.js checks exercised both platforms at simulated 24, 60 and 120 FPS with and without rain. Lower quality and reduced motion skip these extra walkers.
- [ ] Check replay layout, sound, mute and animation on desktop and small phones. Measure frame times with both shelters on screen. Compare the suggested valuation adjustments in real play.

## Remaining work in priority order

| Priority | Work | Completion check |
| --- | --- | --- |
| P0 | Mobile UX and performance | Test small and large phones, touch, reduced motion and slow devices. Recheck hiring dropdowns, city controls, HQ builds, save/resume and WebGL recovery. Record frame times before and after fixes. |
| P1 | Learning engine v2 | Audit training samples and extend paired tests to later funding rounds, employee promises and critical events. Treat cross-player learning and real startup benchmarks as separate unverified work. |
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
