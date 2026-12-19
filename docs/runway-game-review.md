# Runway | What stands between this game and 9/10

20 December 2026 · Code review and scripted journeys. No browser or player study.

**Verdict: I would not award 9/10 yet.** The strongest feature is the first employee remembering a promise. The weakest is asking the founder to keep acknowledging what just happened. A player should be looking at their company when the first payment lands.

## What we measured

The final diagnostic (tests/opening-pacing.ts, seeds 5100–5115, one run per Indian sector, rotating three bot styles) reached month 21 in 16 runs. All reached the first order, first hire before the rival, investor decision and campus. No action errors were reported. These bots deliberately pursue the opening goals.

Across 525 transitions into a pending state, 218 (42%) were result states. Median per run was 32 transitions and 13 results. Fourteen of 179 event entries reused a title within a run. This counts changes of pending kind or title at simulation steps, not verified visible popups, duplicate stories or minutes of human play. These figures supersede the earlier build's 217 of 523.

## What I would change in order

1. **Cut the acknowledgement tax.** Move ordinary results into a persistent activity feed with a short animation on the affected building, cash balance or employee. Keep interruptions for urgent trade-offs, irreversible commitments and major milestones. First target: halve the median 13 standalone results on the same seeds. Preserve an accessible history and compare missed deadlines.
2. **Make the opening personal before adding another system.** The garage sign creates ownership, but a sign-in handoff can break the moment. Keep the name and company visible through sign-in. When the player delivers order one, show the receipt on the desk. Let that buyer introduce the next prospect. Put the signed promise beside the first hire, with its due month and what keeping it costs. Test whether players remember both names unaided.
3. **Stop making the player reconcile different versions of reality.** Show spend, cash after bills, one likely upside and one preventable downside. At follow-up, link to the original decision and show what changed. Test the same ₹5 lakh campaign across healthy, stretched and recovering firms. The new decision pass connects campaigns, stories, deadlines, investor counters, diligence and board votes. A trusted marketer substitutes for a separate CMO. Fixed contract prices and statutory costs should stay exact.
4. **Give each industry a different first mistake.** A food founder should see spoilage, an EV founder should face warranty costs, and a software founder should see support queues before the first offer. Replace one generic opening event in each. Blind-test whether players can identify the sector from the decision alone. Freeze new industries until this works.
5. **Make the campus explain the numbers.** Show queues when support is stretched and a loading bay going quiet when orders dry up. Clicking either should open the relevant action. Remove decorative alerts that provide no remedy. Keep a low-motion mode and measure frame time on a mid-range phone.
6. **Give returning players one thread to pick up.** Group offline completions into a single report. Lead with the person waiting for a reply, one finished job and the next opportunity. No extra welcome modal, missed-day punishment or false urgency. At failure, show the decision that burned the most cash and let a former teammate offer a different start.
7. **Make late-game delegation earn trust.** Give each executive one visible rule, last action, cost and override. Require a human decision for dilution, selling the company or breaking an employee promise. Measure repetitive taps per simulated month.

## Release checks

- Compare the same seeded journeys after each change. Track pending results, repeat titles, broken saves, impossible choices and cap-table or ledger drift. Do not tune bankruptcy to a 90% quota.
- Verify analytics against saved runs. The existing opening_15 flag measures a timely investor decision following order, rival and crisis. It does not require the first hire or automation. Report those separately and count homepage and sign-in drop-offs before claiming full journey completion.
- Watch 30–50 new players without coaching. Record time to payment, first hire, first consequential choice and first unprompted return. Ask what they regretted, why they think it happened, and what they intend to do next. Treat this as qualitative evidence.
- Evaluate 70% opening completion and 30% / 15% / 7% day-1 / day-7 / day-30 retention as targets only. Show cohort sizes and uncertainty after each cohort has matured. No retention conclusion follows from bot runs.
