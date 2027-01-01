# Decision audit

Written 30 December 2026. The design brief asks for every decision surface to be checked for three things: a choice that **rolls for success**, one that **ignores a prior commitment**, and one that **advertises a preferred answer**. This is the record. `npm run audit:decisions` reprints the machine-made part, and `tests/decision-audit.test.ts` fails when the engine gains a draw of chance or a leaning label that is not written down here.

## How it was done

- **Every player action.** The engine has one table of what a player can do (`ACTIONS` in `lib/engine/core.ts`): 99 actions. The script follows the functions each one calls, up to six calls deep, and reports every place that draws on chance: `rng`, `rnd`, `dice`, `wPick`, `Math.random`, and `hh`/`hash`, the hash of the game's seed that stands in for a die. Functions that only move the clock on or write a message are not followed, because the month would have turned whatever was tapped.
- **Every draw of chance in the engine**, whether or not an action reaches it directly. Each function that draws was read.
- **Every screen file** for labels and buttons that lean (`tests/no-for-against.test.ts`), and **every option label** in the engine's cards for words that say how an option will go.
- Each finding below was read in the code. Where something was not checked, it says so.

## 1. Does a choice roll for success?

### No dice: settled by where the company stands

These were once gambles and are now thresholds on the company's own figures. The same company making the same choice gets the same result.

| Decision | How it is settled | Where |
|---|---|---|
| Any card option marked as a gamble (events, inbox, garage cards, scenes) | `clears(readiness)`: the option's base, moved by the founder's record in that subject, against a fixed bar of 0.5 | `pick0`, `oddsNow` in `core.ts`; `lib/engine/decision.ts` |
| A marketing campaign against a rival | `clears(plan.odds)` | `core.ts` (campaign) |
| An investor's question in a pitch | `clears(o.odds)` from the company's real strength on that topic | `pitchOutlook`, `core.ts` |
| Buying a rival | readiness from the rival's strength, hype, cash and funding stage, against a bar of 50 | `buyRival__`, `core.ts` |
| A product launch | ships as a win when readiness is at least 0.5, quality at least 85% and support cover at least 40% | `launchOdds`, `lib/engine/accounts.ts` |
| The founder's fortnight | no chance anywhere; the order of events inside a half-day is fixed | `lib/engine/fortnight.ts` |

### Still decided by chance

| # | What the player chose | What chance decides | Where | Reading |
|---|---|---|---|---|
| R1 | To list the company (IPO terms, relisting, the SME board) | The listing-day price. For an IPO it follows the orders that were there on the day (`roadshow.ts`, 1 January 2027); the roll is now 8 points either way, where it was 12% under to 68% over whatever the founder had done. Still a full roll: 5% under to 25% over for a relisting, and a hashed draw for the SME board. It sets the market cap on day one. | `takeTerm`, `relist`, `smeList` in `core.ts` | A real roll on the size of a result. Whether the book fills at all is not a roll: it follows the market and the company's losses. |
| R2 | To put money into another startup (venture bets) | Every 8 to 15 months each stake draws from the seed: acquired, listed, a new round, a flat year, or shut down. A better company (its hidden quality) shifts the draw. | `invest`, the portfolio step, `dealFlow` in `core.ts` | A roll, by design: it is a bet. The three stars shown for team, traction and market are the only information. |
| R3 | A card option with a delayed consequence (32 of them, `lib/engine/consequences.ts`) | Whether the consequence ever arrives: between 30% and 90% of the time depending on the card, and for two of them by a rule on the company | `laterAdd__` in `core.ts` | A roll on whether a choice is ever answered. The same shortcut is free for one founder and costly for another, for no reason either can find. |
| R4 | Not to file a registration in the garage | Each month an inspection may or may not fine it | `resolveMonth__` in `core.ts` | A roll on a consequence of something left undone. |
| R5 | A choice that moved customers or the team enough to be remembered | Whether it comes back months later as a "Because you…" decision, weighted by how tense the story is | `cbStep__` in `core.ts` | A roll on whether a memory returns. |
| R6 | Which partner to sign at each stage of the business chain, and whether to put AI agents on support | Each month a signed partner may fail: the chance is 8% times how unreliable it is, drawn from the seed. AI agents in a business they fit poorly give a wrong answer 7% of months. | `chainStep` in `core.ts` | A roll on a consequence, but one the player can shift: a partner's reliability can be asked about before signing, and a backup can be kept. |
| R7 | To prepare for a threat | Whether the preparation works when the threat comes: drawn against the preparation's own chance | `brainBeat` in `core.ts` | A roll for success on something the player paid for. |

### Chance that is the world, not the player's result

Read and left alone: which card is drawn and when (`hqEvent__`, `drawCard__`, `scriptedCard`, `aheadMonth`), the rival's month and plans (`rivalStep__`, `rivalBrain__`, `tricks`, `answerBack`), the market's mood and shocks (`marketTick__`, `shockStep__`), an empty desk being raised and when the board next meets (`seatStep__`, `boardStep__`), which of two plans the board offers (`boardChoices`), which operations problem comes up (`opsRaise__`), live events (`alUse__`, `liveAdd__`), which companies are for sale, raising or open to a takeover (`offers`, `dealFlow`, `targets`, `attackMenu0`), which investors are on the shortlist and which buyer comes for the company (`shortlist`, `exitOpen__`), what a large account cares about and asks for (`accountsStep`), the first rival's style (`challenger`), and the rival's aim in a climate (`climH`).

One of these is close to a roll on the player: **a rival's raid** (`raid__`). Its strength is drawn between 0.7 and 1.3 times the rival's power and compared with the defence the player has built, so the same defence holds one month and fails the next.

### Chance that decides nothing

Names, faces and the order of a list: the first buyer's name, a cameo, a successor's name and age, a merged company's name, which questions an investor asks and in what order, how long a reply or a callback takes to arrive (`reach`, `msg`, `cbNote`), an album id.

Who is free for a seat at the leadership table (`seatDraw`, 1 January 2027) is drawn from the company's own name: their name, pay, temper and what they believe. It decides who the founder can choose between, never how a choice turns out, and the same two are free for the whole quarter.

The order the answers are shown in at an investor's question (`mixAnswers`) is drawn from the month, so the same kind of answer is not always first. It changes nothing else.

Which three parts of the city a new company may begin in (`areasNow`) is drawn from the company, before anything is chosen. All three are shown, and no two want the same thing.

Three things the script reports are not chance at all: `ctxFx` uses a local function called `rnd` that rounds, `sector-profile.ts` defines its own `hash`, and `launchOdds` reads a figure named `rnd` that is the company's research strength.

## 2. Does a choice ignore a prior commitment?

The commitments the engine stores, and where each is checked when it falls due:

| Commitment | Stored as | Checked | Where |
|---|---|---|---|
| A promise made to an investor when a round closes | `S.promise`, and `S.promiseQ` for any earlier one still running | At the board's step, on the month it falls due, against the figure it named. Each is judged on its own month: a second round used to replace the first promise, which was then never judged (18 of 81 rounds in sixty simulated games) | `lib/engine/promises.ts`, `lib/engine/systems/investor-memory.ts` |
| A founder's pledge at the start of a game | `S.pledge` | When the thing pledged against happens (for instance a broken promise to a person) | `core.ts` |
| Guidance given to the market as a public company | `S.guide` | At the next quarter's results, against revenue growth | `core.ts` (quarter results) |
| The month's goal | `S.wg` | At the turn of the month | `monthGoal`, `core.ts` |
| What was promised to an investor at a fortnight's review | `S.fn.before.owed`, with the investor's id | At the next review with that investor, by what exists on the Wednesday; settled by larger work; never moved to another investor | `lib/engine/fortnight.ts` (`owing`), `lib/engine/systems/fortnight.ts` |
| A promise to a named employee | the person's own record (`p.mem`, their agreement) | When the founder next does the thing it covered; breaking it lowers their trust and is remembered | `core.ts` (people) |
| A large account's agreement | the account's own record | At renewal | `lib/engine/accounts.ts` |

**What was checked:** that each of these has a check that runs with the clock and not when the player opens a message; and, in the second pass (`tests/commitments-continuity.test.ts`), that none can be replaced or restated wrongly before it is judged. That pass found the investor promise above and the contract price below it; a key customer's renewal, public guidance and the fortnight's promise held. For the fortnight and the churn promise this is tested (`tests/fortnight.test.ts`, "things due on the same day…").

### One commitment the engine did not honour (fixed)

**A large account's fixed price.** An account that signs three years "at today's price" is not asked to renew until the term ends. But its satisfaction went on following the company's list price: raise prices for everyone else and the account that had a signed price grew unhappy as if it were paying more. The price level is now recorded when a term is signed, and the account goes by it until the term ends (`lib/engine/accounts.ts`, `tests/accounts.test.ts`).

### Commitments made in words that the game forgets

`npm run audit:decisions` lists every option whose label signs or promises something lasting: 39 of about 1,900. Each one with nothing the script could see the engine keep was read. Most are kept by a route the script cannot see, or are made and answered inside the same card. Seven were forgotten: the card's own words say something lasts, and nothing ever came back to it. Two came due first (the audit and the first two-year contract, below). Of the other five, three are kept now and two cannot be made because their scenes are switched off; none remains.

| Card | The option | What its own words say lasts | What the game keeps |
|---|---|---|---|
| A big customer decides today (`live.ts`) | Accept 15% off for two years; or counter at 7% and be accepted | Two years at the price agreed | **Kept now.** It is a contract (`owe`, `term`, the price and that it is a large customer, not the biggest). Two years on it comes up for renewal at 15% or 7% off, and each renewal carries its own price forward. |
| A big customer wants a discount to renew, overnight (`people.ts`) | Give them 15% and a longer contract | "They sign for two years." | **Kept now.** The same contract at 15% off; it comes up for renewal two years on. (This row used to call the card "a person asking for more". It is the largest customer.) |
| Your co-founder wants out (`crises.ts`) | Introduce 4-year vesting retroactively | A cliff and a vest | **Kept now.** The month is recorded (`flags.vestAt`). If she wants out again the card is written from the vest: what has vested (nothing in the first year, then a forty-eighth a month), she leaves with that and the rest stays. It used to come back saying she "has no vesting" and offer the vest again. |
| Parents found out (`scenarios.ts`) | Promise to job hunt if it fails in 12 months | A deadline in twelve months | Cannot be made: the scene is switched off (`when: () => false`, family scenes are off). If it is switched on again, give the option an `owe` for month twelve. |
| The college fees (`twists.ts`) | Pay half, promise the rest | The rest | Cannot be made: the scene is switched off. If it is switched on again, give the option an `owe`. |

**A consequence the story stated and the game did not apply (fixed):** on "Your co-founder wants out", four of the five outcomes say she leaves. None of them made her leave: she stayed on the people page, went on disagreeing with plans, and went on answering customers and building. A co-founder who left by any other route also went on being counted as a founder doing the work. Both are fixed (`cofGoes`, `fndrs`, `tests/cofounder-bond.test.ts`). The vesting row above is still true.

**Two that now come due** (`lib/engine/owed.ts`, `tests/owed.test.ts`). An option, or its outcome, can carry `owe: { months, k }`; that many months later the card `k` is put to the founder, by rule and not by roll.

| The promise | Comes due | What is asked |
|---|---|---|
| Promise the audit next year | 12 months on | Start the audit now, ask for six more months (which, if granted, comes due once more and cannot be asked again), or tell them it is not coming and lose them under the clause |
| A 12% discount for a 2-year contract | 24 months on, and 24 months after every renewal | Two more years at the discount, two more at the full price, or month to month. The save keeps the price agreed at each renewal (`off`, in percent), and the next card starts from it: a contract renewed at the full price comes back as a contract at the full price (two more years at it, 12% off for every team of theirs, or month to month). It used to come back as "signed at 12% off" whatever had been agreed since |

**What I would do with them:** the first is the one that matters. A customer who signed with a clause should come back a year on with the same decision at a higher price. The three "two years" deals should set a term on the account or the person, as the three-year agreement does.

**Still not checked:** a card that contradicts a commitment without using any of these words (a price rise offered to everybody while one account's price is held is the example I found; there may be others that no search will find).

## 3. Does a choice advertise a preferred answer?

| Checked | Result | Kept so by |
|---|---|---|
| For, Against, pros, cons, "If it works", coloured sides, on every screen | None | `tests/no-for-against.test.ts` |
| A button that says how the option will go ("hard on your morale") | Three found and removed on 30 December | the same test |
| One option's button louder than the others on the main decision screens (garage cards, events, inbox, scenes, pitch answers) | All options use the same button | read in `lib/client/game-ui.ts` |
| A chance, a size or a "what matters most" line before a choice | None | `tests/stakes.test.ts` |
| The fortnight page at every stage | Nothing but what an option is and what it takes | `tests/fortnight-no-hints.test.ts` |
| A label that says an option wins or loses the game | **Missed by the first version of this audit, found by Codex's review.** The sale card said "Winning sale" or "Below the win target", the handover said "(a win: a company built to last)" or "(not a win: …)", the years card changed its button to "Step back anyway", and the retirement panel opened with "Retiring now counts as a win". All removed on 30 December; each now gives the record as figures. | `tests/no-win-labels.test.ts` |
| Option labels with a word that leans | 20 labels contain one; 16 are "best" as in "your best people". Four are worth the owner's eye, below. | `tests/decision-audit.test.ts` |

The four labels:

- `people.ts`: "Say something safe"
- `core.ts`: "Put a person back in charge of anything risky"
- `ahead.ts`: "Stop taking new customers until it is safe"
- `mind/strategy.ts`: "People first: the best team wins in the end" (a strategy's own slogan, stated as a claim)

None names the right answer; the first describes its own option as the cautious one.

**What was not checked:** the story text of each card for a sentence that leans. A search cannot judge prose.

## What I would change, in order

1. **R3, delayed consequences.** Make each one arrive by a rule on the company (the lawyer you did not hire, the filing still missing) instead of a draw. It is the largest remaining place where the same choice is answered for one founder and not for another.
2. **R4, inspections.** The same: an unfiled registration is found when something the player can see happens (a customer of a certain size, a round, a neighbour's complaint).
3. **R7, preparing for a threat.** Paid preparation that then fails on a draw is the purest roll for success left. Let it work when it fits the threat that comes.
4. **The rival's raid.** Compare the defence with the rival's actual strength, without the 0.7 to 1.3 draw.
5. **R6** is a risk the player can already learn about and insure against. I would leave it.
6. **R1 and R2** are bets by their nature. I would leave them, and say on the screen that the price on the day is not in the founder's hands.

None of these is changed in the pull request that adds this document. Each changes how the game plays and is the owner's decision.
