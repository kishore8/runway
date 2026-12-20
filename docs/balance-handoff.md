# Runway balance handoff

## What changed

- Hiring fees count people already serving notice in the same role. Hiring previews include their projected payroll. Actual salaries still start when they join. A one-use hiring discount applies only to the next offer in a multi-hire estimate.
- Attacks with zero potential customer gain cannot spend cash or generate trophies. City launches can still open a branch while capacity is full.
- Rivals respond to the two most recent paid attempts in the current and previous two game months. A matching tactic costs 8% of campaign power per attempt, even after a loss. Switching tactics and waiting are both valid responses. Previewing a campaign is free.
- Each branch below 50% staffing health reduces new-city campaign power by 8%, capped at 16%. Existing odds limits still apply. These percentages affect power, not win probability directly.
- Breaking a founder pledge or co-founder agreement reduces new private pre-money offers by 6% for three months, then 3% for three more. The latest breach restarts the clock. Penalties do not stack. Government offers and signed deals are unchanged. The term-sheet comparison shows the reason.
- These are explicit simulation rules. They do not train a model. Optional history fields need no database migration.

## Next session

1. Check which of #74 (service recovery) and #75 (first customer introductions) have landed before comparing results. Keep the same features and seeds on each side of the comparison.
2. Run `npm run sim` at the parent and with this change. Compare IPO, sale, failure and other endings separately by strategy. Record early failure months, hiring counts and expansion attempts. Check that bots actually use the changed paths.
3. The prior reported careful-bot IPO rate was 21/30. The provisional goal of 10–15% overall success is a different metric. Agree which endings count, then run multiple seed sets and compare by industry before tuning. Check that thoughtful play still beats reckless play.
4. When playtesting resumes, check whether players can explain why an offer fell or a campaign weakened and what to do next. Watch five new players first. Exclude internal and incognito runs from retention estimates.
5. Still unverified: real-device layouts, player retention, learned-weight quality, and the combined effect of the balance changes on full runs. No production data or CI changes are needed for the local simulations.
