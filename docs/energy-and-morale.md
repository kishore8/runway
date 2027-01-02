# Your energy and the team's morale: plan and measurement

2 January 2027. Status: **on since 2 January 2027**, on the owner's word after seeing the numbers and the screens. `ENERGY_ON` in `lib/engine/state.ts` turns it off again.

## The problem

Morale is one number doing two jobs: how worn out the founder is, and how the team feels. A weekend you work alone and a layoff move the same bar, and at the bottom of it the founder burns out even when it was the team that was unhappy.

## The plan

| | Your energy | The team's morale |
|---|---|---|
| From | the garage, where it is the only number | the first day on the campus |
| Falls when | you do it yourself, boards and investors press you, cash is short, you run several cities | layoffs, pay, nights, broken promises |
| Comes back with | rest, a co-founder, people in charge | the things that raise morale today |
| When it is low | growth slows, by up to an eighth | people leave, as today |
| At the bottom | a warning after three months, burnout after seven | people go on leaving; the founder is still standing |

- In the garage nothing changes: one room, one mood, one number. A first version split it there too; one number is simpler to read, and there is hardly a team yet to have a mood of its own. Measured on the same seeds, the garage burns out about as often either way.
- On the first day of the campus both start at today's morale. Saved companies do the same, so nobody loses one to the change.
- No option says which of the two it will move (no pros and cons shown).

## Sorting the options

The kinds of choice that moved morale most in 30 whole games were read one by one, about 400 of them, 78% of what choices do to morale. Where the words alone gave the wrong answer they are in a list made by hand (`HAND` in `lib/engine/energy.ts`). The rest follow the words of the option. Of what choices do to morale, 18% now lands on the founder alone, 56% on the team and 26% on both.

## Results

`tests/win-rates.ts 10`: 10 seeds x 20 sectors x 3 players, 600 games each way, the same seeds. The burnout numbers were chosen on three other seeds.

| Player | Target | Wins today | Wins, split | Burnout today | Burnout, split |
|---|---|---|---|---|---|
| Random | 3-5% | 3 of 200 (1.5%) | 1 of 200 (0.5%) | 100 (50%) | 132 (66%) |
| Average | 10-15% | 61 of 200 (30.5%) | 63 of 200 (31.5%) | 14 (7%) | 17 (8.5%) |
| Skilled | 25-35% | 107 of 200 (53.5%) | 105 of 200 (52.5%) | 3 (1.5%) | 4 (2%) |

- Wins: no difference that is not chance. Games that share a seed go alike, so the honest range is wide: average between 7 points fewer and 8 more, skilled between 8 fewer and 6 more.
- Somebody who taps at random now burns out more and goes broke less (91 to 60 games). Most of those companies were failing either way, around their second or third year.
- Average and skilled players win about twice as often as the targets, with or without the split. It is a separate question.
- At the end of a campus game the two numbers are 13 points apart for the average player and 10 for the skilled, 5 for the random one.

## Not measured

- The simulated players do not read energy: they never rest because of it, and never hand work to leaders, which would raise it. A person can do both.
- Nobody has played with the two bars yet, so whether they are clearer than one, or more fun, is open.

## The screens

`lib/client/energy-screen.ts`. To see them: the test page (`tests/ui/build.sh`).

- Main screen: a slim strip, one bar in the garage, two on the campus. At the bottom it turns red and counts the months left. Tapping it goes to the bars on the Company page.
- Company page: each bar with where it is heading, what holds it down, and last month cause by cause.
- Above a decision: both numbers. After it: whose number moved. Before it nothing is said, as with every option.

## When it was switched on

- What the founder does to rest (an evening off, life outside work, the co-founder's extra shift, leading the referrals) was written for the one number. It now runs on the founder's own energy. Time off at the office, going home for dinner and working the weekend move both.
- Measured once more on the version that was switched on, the same 600 games: wins 1, 62 and 109 of 200 (random, average, skilled), burnout 131, 14 and 5.
- The glossary explains "Your energy".
- A saved company starts both numbers at its morale. Nothing else in the save changes, and if the switch is turned off the extra number is dropped.
