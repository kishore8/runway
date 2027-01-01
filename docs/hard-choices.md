# Hard choices

Every decision card should make the player stop and think. If everyone picks the same option, the card is not a decision.

## Rules for every card

1. **No option is best for everyone.** You must be able to name a player who should pick each option. An option that is at least as good as another on every stat makes the other pointless. `tests/dominance.test.ts` fails the build when that happens; `npm run dominance` lists the cards.
2. **Options are actions, not results.** "Counter for less equity", not "Get 6% for ₹6.5L". If the result is uncertain, use `odds` with `win` and `lose`.
   An option never calls itself the right answer either: not "Comply properly" or "Fix it properly", but "Stop new work for a month and rebuild the process". Name what it takes, and give the other options something real in return (`tests/no-right-answer.test.ts`).
3. **Every option costs something real.** Doing the right thing should cost something now: time, cash, users, morale or hype. The card shows each spend and what it leaves in the bank.
4. **Show the terms, not the stakes.** The card says what an option costs and what it binds the company to: a price, a salary, a repayment, a stake. It never says what the option is good for or hard on, how much, or how likely. The engine still works every effect out as arrows (`preview.ts`), for the result and the tests. Money coming in and equity given up stay exact, because those are the terms of a deal.
5. **Let the game state decide.** Odds and costs should read the company: runway, morale, growth, how much depends on one customer, and the other person's temperament. The same card should have different right answers for different players.
6. **Remember choices out loud.** A delayed consequence names the choice that caused it ("Because you chose…").

## The card never gives the answer away

Reading the card used to be enough: it said how likely, how much, which play was "made for" the rival's move and what matters most this month. Nobody had to read the company. Since 27 December 2026, and without "For" and "Against" since 30 December 2026 (the owner's decisions):

- **Before**: what the option is, what it costs in money and what it binds you to. No "For", no "Against", no chances, no sizes, no "what matters most now", no "fits your plan". What it will do to the team, the customers or an investor is the founder's to work out from the company.
- **After**: how likely it was, how much it moved, why, and what would have worked. The result is where a founder learns.
- **On the campus**: a sign says what is wrong ("Customers are leaving"), never what to build or who to hire. It opens the departments, where the figures are. There is no page of advice and no "Needed now" tag.

The first ten minutes follow the same rule: the first site, the first order, the co-founder and the first contract are drawn by their own panels (`sides` in `game-ui.ts`), and no button is louder than the one beside it. Finances says what the numbers mean, never which lever to pull.

Terms of a deal (money coming in, a stake given up) stay exact, and so do prices: a founder knows those. `tests/stakes.test.ts` fails when a chance or a size reaches a card.

## Cards built while you play

Some decisions are built at runtime: inbox messages (press, people, cities), arc cards (angel, pilot, buyer), founder problems and supply-chain crises. `npm run dominance` can't see all of them. `npm run audit:shown` plays 40 simulated games, collects every decision actually shown, and lists the ones with an option that is at least as good on every stat. Run it before a pull request that adds or changes generated cards. It takes a few minutes.

## No option shows pros and cons

Every decision surface (events, inbox, garage story cards, scenes, the campaign and district screens, the fortnight) shows the same things before a choice, and nothing else:
- what the option is, in the words of the action
- what it spends, and what that leaves in the bank
- what it binds the company to: a salary, a repayment, a stake, a price, a team's time (`lib/client/choice-terms.ts`; for the fortnight, the half-days and people an option takes)

It does not show "For", "Against", "If it works", "If not", "good for", "hard on", or a label on a button that says how the option will go ("hard on your morale"). It does not say whether an option would win or lose the game either: a sale shows its price and what the founder gets, a handover shows the profit record and what the founder's stake is worth, and the founder judges (`tests/no-win-labels.test.ts`; "Winning sale" and "(a win: a company built to last)" were on two cards until 30 December 2026). The owner decided this on 30 December 2026, after the lines had come back on the fortnight page. `tests/no-for-against.test.ts` reads every screen file and fails when one of them returns, and `tests/fortnight-no-hints.test.ts` draws the fortnight page and reads it.

The result is where both sides are told: what moved, by how much, and why.

**The engine still knows both sides.** `lib/engine/preview.ts` and `lib/engine/opportunity.ts` work out what each option is good for and hard on, and `tests/pros-cons.test.ts` still fails when an option has only one side. That is how a card with a free or pointless option is caught. None of it reaches the screen before the choice.

## Free options get a price

An option that helps and costs nothing is not a decision. `lib/engine/tradeoffs.ts` gives every such option a small cost, taken from what the company is weakest at that day: little cash, support behind, a tired team, slow sales or a strong rival. The card shows the cost and the reason, and the same cost is charged when the option is picked. A gamble with nothing at stake costs the team's time when it fails.

This is a safety net. A hand-written cost that fits the story is better, so give each option its own when you write a card. An option that already has any downside is left alone.

Effects outside `fx` (a price change, contract terms, trust, a promise, a hire, a loan, operations) are put into words by `sides()` in the same file. If you add a new kind of effect, add its words there. Use `pro: [...]` and `con: [...]` on an option for a true effect the engine cannot see.

## Ask only what fits the founder's position

A question must follow from something true about the company today. On the campus the topic rules in `core.ts` (`TOPICS`) decide that. In the garage every card has a rule in `lib/engine/garage-fit.ts`: it returns the fact that brings the card up (shown as "Why now"), or null when the card does not fit yet. At least two answers must be affordable. `tests/garage-fit.test.ts` fails when a card has no rule. Never mention a team, an office, investors or a loan the company may not have.

## Investor questions

Every pitch question has the same three kinds of answer (`lib/engine/pitch-stance.ts`): straight (certain, lowers the price a little), a promise (convinces more, the team pays, can come back) and a bold claim (a gamble on how strong the company really is there). Write all three so a sensible founder could pick any of them, and set `s`, the real strength on that topic, from the company's numbers.

## The mind: plan, tension, repeats and the rival

`lib/engine/mind/` holds the pure rules and `lib/engine/systems/mind.ts` connects them. They make decisions add up instead of standing alone.

- **Plan** (`strategy.ts`): the founder declares what the company puts first. `align()` decides from an option's effects whether it fits, so every new card takes part without extra work. The result and the yearly review use the same answer; the card does not mention it.
- **Tension** (`tension.ts`): the two worst live problems become one question. The one left alone is checked three months later. Add a problem by giving it an entry in `FIRES`, a score in `firesNow()`, a fix in `relieve()` and a cost in `toll()`.
- **Repeats** (`habitual.ts`): a message whose title matches a family counts its returns. When it returns it offers a standing rule and a cure. Give a new recurring message a family.
- **A decision that must come back comes back changed.** Prices, people, rival plans and the board always come to the founder, so the team cannot take them over. They still must not be the same card each time: the message remembers the last answer, a term that was agreed really runs, and a later round is a different question under its own name. Contract renewals work this way (`accounts.ts`: `a.last`, `a.until`, and the three-year agreement a happy customer asks for the second time). Never raise a message whose first answer the engine will refuse: "has N empty desks" came back every four months for years because the hire it offered had no desk to go to.
- **Rival** (`plot.ts`): the plan is picked from the company's real weak spots and shown through two true signs and one that means nothing. Every sign must point to one plan only. Never let the plan reach the browser before it happens (`publicState`).

## Lesson cards

Some cards teach (tax, bribes, POSH, filings). Keep the right answer right, but make the wrong one tempting: cheaper or easier now, with the cost arriving later through `later`. Never make the wrong answer obviously bad on the card itself.

## Tools

- **Delayed consequences:** put `later: 'someId'` on a choice and add `someId` to `LATER` in `lib/engine/consequences.ts`. `p` can be a number or a function of the state, such as a tired team breaking more often. Old cards still match by exact label.
- **Gambles:** `odds`, `win`, `lose`. The engine already adjusts odds by the company's track record (`oddsNow`).
- **Follow-ups:** `flag` plus a second card that reads it (see *After the pilot* in `core.ts`).
- **Character temperament:** first angels have a `temper` (`angelTemper` in `partners.ts`) that moves the counteroffer odds and gives the player a hint.

## Checking with real players

The server counts every story choice in `choice_stats`. `npm run obvious` lists cards where one option takes 70% or more of at least 30 picks. Rework those first.

## Checklist before opening a pull request with new cards

- [ ] `npm run dominance` reports 0 cards.
- [ ] Each option is an action, not a promised result.
- [ ] Every option costs something.
- [ ] At least one option uses `odds`, `later` or a `flag`.
- [ ] You can name a player who should pick each option.
- [ ] Lesson cards make the wrong answer tempting now and costly later.

## The first rival (garage)

The first rival's launch card can be read (`lib/engine/mind/first-read.ts`). It shows three things the founder noticed: two
are signs of what the rival is really after (price, customers or product) and one means nothing. The rival founder's quote
fits the plan too. Each of the three answers protects one of them, and a month later the result says what the plan was.
When you add a sign, it must not name the plan, and it must point to one plan only.

## The race to the campus (garage)

When the rival announces a move, compare two plays and a rest. The garage projects customer and district changes using the same rules that settle them. A tie meets the target. A matching local strength adds ten points. Repeating a tactic costs six points per use in the previous four garage plays or five campus plays.

At the campus, win two rounds to take a district. The server fixes the score and fee when it deals a round. Available cash and morale still matter at commitment. Overtime can close a gap of up to six points for eight extra morale, once per showdown. Conceding grants six points next round, or two per round next showdown if the loss ends this one. From your fourth consecutive win, the rival adds four points per win to the next target, capped at twelve. Losing resets this bonus. Other story cards keep their uncertainty.

## "Needed now"

What the campus says is wrong must be true. `keepers()` in `core.ts` tries one more of each building and job on the company as
it is, to find out whether fewer customers would leave. The screen says how many leave and how few could, and stops there. The
building it found is for standing orders and the tests; never put it on the screen.

## The biggest gain is not free

When one option clearly out-gains everything beside it, the difference costs something, taken from what the company is weakest at that day: a tired team, thin cash, or being unknown (`lib/engine/standout.ts`). The card shows the cost first and exactly that is charged. Close calls, bets and "least bad" options are left alone, and a gain with no room left (morale already at 100) counts for nothing.

## How effects are shown

In words, on both sides: "For morale, customers", "Against hype". No arrows, no meters and no sizes (`lib/client/stakes.ts`). The labels are coloured ("For" and "If it works" green, "Against" and "If not" red) so the two sides are found at a glance; what follows stays plain, so there is nothing to count. The numbers come with the result.

## Where the options sit

Every option is on screen when a decision opens, and complete where it stands: nothing to scroll to, nothing to open, one tap to choose. Desktop puts the story on the left and the options on the right. A phone shows each option as its name, one line for chance and price, and a line each for what it gives and takes; when the screen is short, the story is cut ("Read it all"), never the options. Rules: `lib/client/decide-fit.ts`, styles: `app/decide.css`.

## Reading the company pays

Playing both answers to one card from the same moment showed that a single answer moved a campus company by almost nothing eight months later, so tapping the most gains was as good as reading. Three rules changed that.

- **One thing matters most** (`lib/engine/focus.ts`): cash, the team, customer support, room to grow, being known, or growth. The card does not name it: the figures at the top and the departments do, and the result says whether the answer worked on it. Each answer is compared with the others on its card by what it does for that one thing, and the last dozen add up to the founder's form. Form multiplies growth and customer loss.
- **Morale and hype settle** (`lib/engine/pulse.ts`). Morale goes to a level the workplace sets; hype above what the product has earned fades fast and loses customers. Both matter along their whole range, not only at the bottom.
  Hype also settles from below (`lib/engine/word-of-mouth.ts`): a name rests ten points under what the product has earned, and when a decision takes it lower it comes back a tenth of the way each month. So a hype cost is paid for most of a year, not for the rest of the game. The last ten points take a studio or the answers on a card.
- **The team learns how you do things** (`lib/engine/mind/usual.ts`). A routine matter you have answered twice is handled your way and reported in the inbox; "Ask me again" takes it back. Gambles, large bills, people, rival plans, the board and prices always come to you.

Measure repeats with `npm run repeats [companies] [from]`, and judgement with `npm run players [companies] [months] [from]`: the reader must beat the player who taps the most gains, who must beat random. On 24 December 2026, 80 fresh companies over five years: reader ₹85 crore of best yearly revenue (geometric mean), most gains ₹61 crore, random ₹19 crore; companies lost 4, 5 and 26.

## Small change

A recruiter's fee or one hire for an empty desk costs the same rupees whatever the size of the company, so a founder turning over
crores a month was still asked about a lakh. The bills are not scaled up: a recruiter does not charge more because you have grown.
Instead (`lib/engine/mind/petty.ts`), on those two matters only, when exactly one answer costs money and it is under a thousandth of
a month's revenue and half a percent of free cash, the team pays it and says so in the inbox. Never when cash is what matters most.

Measure with `npm run cost-scale [companies] [from]`. On 24 December 2026, eight careful companies over ten years: 17 of 116 bills
put to the founder from year six were under a thousandth of a month's revenue before, 8 of 107 after. The eight left are about a
person or a crisis (someone wants to lead, a complaint, a breach), and those stay with the founder whatever they cost.

## Think before you spend

Hiring, building and upgrading say on the button what they leave in the bank ("leaves 7 months of cash"). A spend that would leave under three months of cash, or less than one month of costs, asks for a second tap in place; safe spends stay one tap. A hire still serving notice can be withdrawn for half the fee, work under way stopped for 80% (half once it is past halfway), and an order that has not started cancelled in full. Rules: `lib/engine/spend.ts`.

## A building is called by a place

Kits name buildings after the work done in them ("RBI Compliance", "Customer Care"). `lib/engine/place-names.ts` adds
the word for the place wherever the name has none: Office (legal, sales, marketing), Centre (support, training), Lab
(product, AI). Names that already hold a place word, and capacity buildings, are left alone. Write kit names as the
work; the place word is added for you.

## A need opens the thing it asks for

It used to. Now a "Right now" card, a sign in the city and the note on the HQ's sheet say what is wrong and open the
departments (Company). From there hiring, buildings and operations are one tap away. `buildSite` (rule in
`lib/engine/need-site.ts`) still picks the first free plot when a building is chosen from the buildings list.

## The buildings screen

One row for each kind of building, never one per building, so the list is as long with sixty buildings as with six.
Order: what needs you, what you have, what is not built yet, what opens later. Copies of a kind are grouped by level
("3 at L4"), never numbered. Each row carries its one next step with the price. A step the game would refuse is shown
switched off with how much is missing, and the bank reserve is explained once at the top.

## Building icons are drawn from the 3D models

`lib/client/building-icon.ts` repeats each 3D model part for part (same sizes, positions, colours, sign words) and
paints it as a small SVG seen from the front right. The sector facility in `facilities.ts` is called as it is, with a
drawing kit in place of the 3D one. When a model changes in `mkBld`, `archBld` or `dispatchHub`, change its copy in
`parts()` in that file, or the icon and the city drift apart.

## The fight for the city

A campus is only builders and hiring until somebody can take something away, so the danger comes from outside (`lib/engine/turf.ts`). It starts with two districts at HQ level 2 and every level brings in more (`OPENS`), until all eight are in play at level 7. Districts each want one thing: price, service, product or a name. How the company is run decides which ones drift away, and every three months the rival comes for one, announced a month ahead.

- **Show the threat before the choice.** The rival's move this round and the next are on screen; the third stays hidden and never reaches the browser.
- **No play is always right.** Each beats some moves, loses to others, leans on what the company is really good at, and is worth less every time it is repeated. Holding back loses a round to win the next.
- **Reading must pay.** Over ten years of showdowns with an average company, playing the best chance wins about 63%, tapping at random about 37%, and always playing the same thing about 40%.
- **Neglect must hurt.** Service under 30 loses customers and share price every month, takes the shine off a good quarter, and after five months the board votes on the founder.
- **It grows with the company.** While part of the city is in play a showdown moves a smaller part of the company, founder moves wait for four districts, and the board's vote, driving a rival out, branch fights and the choice of what to become wait for all eight.
- **Every decision is part of the fight.** What an answer does to price, service, product or the name also moves the districts that want it (`lib/engine/link.ts`), the card names them, and in the month before a showdown that is what matters most (`focus.ts`). Never on a card about somebody hurt, ill or harassed.
- **There is one rival.** The company and the founder in every story are the ones across the street, until they are gone.
- **There is no last level.** Driving a rival out brings a stronger one.

A new city joins by adding its eight districts to `lib/engine/turf-cities.ts`. A branch city gets a fight of its own once its office reaches level 3 and home has seen two showdowns: a local rival, less than half the stakes, half as often, and never two showdowns in one month.

Between showdowns the founder has one move (`lib/engine/founder-moves.ts`), so the real price of each is the five not chosen. The rival makes the same calls: its tricks arrive as a decision about a month before a showdown, and every answer costs money, people, customers or a kind of district.

## What the company becomes

After two showdowns won, the founder picks one of three paths for good (`lib/engine/become.ts`). They are not better or worse but played differently: one is paid for the districts it holds and is hurt more by losing them, one is stronger everywhere and pays for it every month, one is paid by its rivals and earns less from winning. Landmarks can only stand in a district the company holds, bring the rival to that district, and help nobody while the rival has it.

## Too far ahead

A company that made money last month and has 18 months of costs in the bank is ahead (`levelOf` in `lib/engine/ahead.ts`; `market_reach` in migration 038 counts the same thing for the desk, so change both together). After half a year of that it meets a hard card every five to eight months: an inquiry, a walkout, a price cap. Every answer costs something, the most any of them takes is 22% of the bank, and a company that is not ahead never sees one.

## The rival answers (campus)

Every decision about price, service, product or a name is remembered for six months (`S.did`, `lib/engine/answers.ts`). Every
three or four months the rival answers that direction: it meets the founder where they are winning, or goes where they are
not looking. Its first blow lands before the card opens; the card is what the founder does about it. It quotes an answer only
if the founder really gave it (`c: 1`), never a building or a price. The same reply twice running is worth half. When the
rival is another player's company, that player's own strengths and recent decisions choose the answer, and nothing is ever
said in that person's name.
