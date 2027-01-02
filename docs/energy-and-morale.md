# Your energy and the team's morale: plan and first measurement

2 January 2027. Status: **a proposal. The switch is off and nothing in the game has changed.** The owner decides after seeing the win rates below.

## The problem

Morale is one number doing two jobs: how worn out the founder is, and how the team feels. A weekend you work alone and a layoff move the same bar, and at the bottom of it the founder burns out even when it was the team that was unhappy.

## The plan

| | Your energy | The team's morale |
|---|---|---|
| From | day one | the first person who joins, co-founder included |
| Falls when | you do it yourself, cash is short, you run several cities | layoffs, pay, overtime, broken promises |
| Comes back with | rest, a co-founder, people in charge | the things that raise morale today |
| When it is low | you work slower (up to an eighth) and the founder has less time | people leave, as today |
| At the bottom | nine months there: burnout, the game ends | people leave; the founder is still standing |

- Alone in the garage there is one number, called "Your energy".
- Saved companies start with both at today's morale. Nobody loses a company to the change.
- No option says which of the two it will move (no pros and cons shown).

## Sorting the options

There are 1,339 morale values in `lib/engine`. For this measurement a rule reads the words of each option (`shareOf` in `lib/engine/energy.ts`). Of 2,588 different options met in 40 simulated games it gave 1,255 to both, 1,215 to the team and 118 to the founder alone. Two or three small word additions were made after that count.

That is too many in "both". Before shipping, the common options need sorting by hand. This is most of the remaining work.

## Win rates

`tests/win-rates.ts`: 6 seeds x 20 sectors x 3 players, 360 games each way, the same seeds. With the switch off the simulator matches `main` exactly.

| Player | Target | Today | Split | Today's 95% range |
|---|---|---|---|---|
| Random | 3-5% | 2 of 120 (1.7%) | 1 of 120 (0.8%) | 0.5-5.9% |
| Average | 10-15% | 33 of 120 (27.5%) | 32 of 120 (26.7%) | 20.3-36.1% |
| Skilled | 25-35% | 64 of 120 (53.3%) | 61 of 120 (50.8%) | 44.4-62.0% |

The differences are well inside chance. Average and skilled players already win about twice as often as the targets; the split neither causes nor fixes that.

What does change is how companies end:

| Player | Burnout, today to split | Out of cash, today to split |
|---|---|---|
| Random | 63 to 21 | 50 to 92 |
| Average | 8 to 0 | 16 to 24 |
| Skilled | 1 to 0 | 2 to 1 |

At the end of a game the two numbers were on average 25 points apart for the random player, 17 for the average and 9 for the skilled.

## What this says

- It is safe for difficulty as far as 360 games can tell.
- Burnout becomes too rare: no average or skilled player burned out. If burnout should stay a real danger, energy has to fall faster or the nine months be shorter. That needs another measurement.

## Not measured

- The simulated players do not look at energy, so they never choose to rest. People will.
- No screen has been built, so nobody has judged whether two bars are clearer than one.
- Whether it is more fun.

## If yes

1. Sort the common options by hand, retune burnout, measure again.
2. The screen: one bar in the garage, two after the first hire, and the morale breakdown split the same way.
3. Save format, with both numbers starting at today's morale.
4. Turn the switch on.
