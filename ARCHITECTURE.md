# How Runway is put together

Read this before changing anything. It takes five minutes and says where each kind of problem lives.
Every file and folder named here is checked by `tests/architecture.test.ts`, so a rename that leaves this
page behind fails the tests.

Two commands go with it:

```
npm run map                  the sections of the two big files, with line numbers and sizes
npm run find -- hireCost     every place a name is used: file, line, section, nearest function, a short excerpt
npm run find -- hireCost --def     only where it is defined
```

Half the game sits in two very large files. The map says where each part of them starts, and the finder
says which section and function every hit is in.

## The one-minute version

- **The browser draws and asks.** `lib/client/game-ui.ts` draws the 3D city and every screen from one
  state object, and sends the player's actions to the server. It never decides an outcome.
- **The server decides.** A route in `app/api` checks who is asking, loads their saved company, hands the
  action to the engine, saves the result and sends it back.
- **The engine is the rules.** `lib/engine/core.ts` and the smaller files beside it turn
  (state, action, time) into (new state, events). It has no network and no database, so the same code runs
  on the server, in the browser (to predict time passing) and in the tests.
- **Supabase keeps everything.** Saved companies, profiles, leagues, seasons, the feed, purchases.
- **The AI writes and judges.** `lib/ai/gm.ts` asks the Anthropic API for some decision cards and judges a
  player's own typed move. The engine clamps whatever comes back.

One tap, end to end:

```
tap on a button with data-act="hire"
  → the handler A.hire in lib/client/game-ui.ts
  → send({type:'hire', ...})
       quick actions (the QOK list) are worked out in the browser first with predictAct, then sent in a batch
  → POST app/api/game/action/route.ts
       requireUser → loadActive (the row in `games`) → act(state, action, now) in the engine
       → resolveAi (only if the engine asked for a written card) → saveGame (refused if another tab saved first)
  ← the new state, minus the dice (publicState)
  → setState → render() redraws the page, sync3D() redraws the city
```

## Where things live

| Folder | What is in it | Start with |
|---|---|---|
| `app/` | Pages and server routes (Next.js) | `app/play/page.tsx` mounts the game |
| `app/api/game/` | The game's own routes: load or start, one action, a typed move, history | `app/api/game/action/route.ts` |
| `app/api/` (the rest) | Leagues, seasons, feed, shop, ads, payments, team companies, cron jobs | one folder per feature |
| `lib/engine/` | The rules. `core.ts` plus about fifty small rule and content files | `npm run map` |
| `lib/engine/systems/` | Parts of the engine that were sections of `core.ts` and now have a file each (rivals, the board and debt, operations, …) | `lib/engine/systems/rivals.ts` |
| `lib/engine/countries/` | What changes by country: money, taxes, filings, sectors | `lib/engine/countries/index.ts` |
| `lib/engine2/` | The rebuild in progress: its own dice, the learning "brain". Only the brain is in use | `docs/engine-v2.md` |
| `lib/client/` | The browser: `game-ui.ts` plus helpers for the 3D city (crowds, traffic, plazas, weather) | `npm run map` |
| `lib/game/` | Server-side features around the engine: saving, leagues, seasons, feed, offers, votes | `lib/game/store.ts` |
| `lib/ai/` | Prompts, the checks on what the AI returns, the daily budget | `lib/ai/gm.ts` |
| `lib/india/`, `app/india/` | A separate, smaller game with its own state and rules. Shares nothing with the engine | `lib/india/state.ts` |
| `lib/supabase/`, `middleware.ts` | Sign-in, the session cookie, blocking writes from other sites | `middleware.ts` |
| `supabase/migrations/` | The database, one numbered file per change. CI applies all of them in order | the newest file |
| `tests/` | One file per behaviour, plus the simulator. Files starting with `_` are one-off probes, not tests | `tests/engine.test.ts` |
| `app/globals.css` | All the game's styling, in one file | search for the class name |

## The engine in five ideas

1. **One state object.** A company is one plain object, saved as JSON. Inside `core.ts` it is the global
   `S`. `S.phase` says where the player is: `intro` (set-up) → `garage` (the early months, one month per
   decision) → `hq` (the campus, in real time) → `over`.
2. **One thing can be waiting.** `M` (saved as `state.pending`) is the pop-up that needs an answer: an
   event, a term sheet, a quiz, an exit offer. `M.k` is its kind. The screen shows a pop-up for whatever
   is there.
3. **Everything the player does is an action.** The `ACTIONS` table in `core.ts` has one entry per action
   type. `act(state, action, now)` runs one. The shape an action may have is checked in
   `lib/game/action-schema.ts`. A new action needs three things: an entry in `ACTIONS`, its fields in that
   schema, and a handler in `A` in `game-ui.ts`.
4. **Time.** In the garage a month passes per decision. On the campus `tick` moves `S.clock` in seconds and
   120 of them make a month. `advance(state, now)` brings a save up to the present. Its `'predict'` mode
   uses no randomness, which is what lets the browser show money ticking between visits to the server.
5. **Dice.** Randomness is seeded and stored in the save, and stripped from what the browser gets. Most
   of the engine shares one stream, so adding a random draw in one place shifts later outcomes everywhere.
   If a seeded test changes after an unrelated edit, this is usually why. Separate streams, one per
   system, are ready in `lib/engine2/kernel/rng.ts`.

One trap: `S`, `M` and a few other values are shared by the whole engine. They live in `lib/engine/state.ts`,
and every exported function sets them from the state it is given before doing anything. Any engine file
reads them by importing them; only their setters (`setS`, `setM`, …) can change them. Inside the engine,
never keep `S` across an `await`, and never call an exported function from the middle of another without
knowing it rebinds them.

## The screen in five ideas

1. **`S` is the last state the server sent**, plus what the browser predicted since. `LM` is a pop-up the
   browser opened on its own; `S.pending` is one the server is waiting on.
2. **Screens are strings.** `render()` builds the page as HTML text for the current phase and `setHTML`
   puts it on the page. `renderModal()` does the same for pop-ups. Nothing is kept in the page itself.
3. **Buttons name their action.** `data-act="hire" data-v="..."` calls `A.hire(v)`. To find what a button
   does: `npm run find -- hire --def`.
4. **`send(action)` talks to the server.** Quick actions are shown at once and sent together; the rest
   wait for the answer.
5. **The city is one object, `W`.** `init3D` builds it, `sync3D` matches it to the state, and the helpers
   in `lib/client/` move people, traffic and weather each frame.

## Where to look, by problem

| The problem | Look here | Tests that cover it |
|---|---|---|
| A number is wrong (cash, revenue, burn, tax) | `core.ts` sections "money ledger" and "why the numbers changed"; `lib/engine/finance.ts`, `lib/engine/accounts.ts` | `tests/books.test.ts`, `tests/finance.test.ts` |
| A decision card's words or effects | `lib/engine/content.ts`, `lib/engine/events.ts`, `lib/engine/stories.ts`, `lib/engine/scenarios.ts`; how a card bends to the company: `lib/engine/context.ts` | `tests/content.test.ts`, `tests/stories.test.ts` |
| A sentence that does not fit the company it is shown to (another business's job name, a city it is not in, "1 months") | `lib/engine/story-words.ts` holds the small rules that make words read the company; the sentence itself is in the content file | `tests/story-wording.test.ts` |
| Stories a grown company is told once: years three on, and four to ten | `lib/engine/scale-stories.ts`, `lib/engine/late-stories.ts` | `tests/scale-stories.test.ts`, `tests/late-stories.test.ts` |
| The early months | `core.ts` section "the early months"; in `game-ui.ts`, the section of the same name | `tests/opening-choices.test.ts` |
| Hiring, desks, people, the inbox | `core.ts` sections "HQ and city teams" and "inbox and people"; `lib/engine/people.ts` | `tests/desks.test.ts`, `tests/cityteams.test.ts`, `tests/crew.test.ts` |
| Buildings, the campus, waiting | `core.ts` section "campus, in real time"; `lib/engine/campus.ts`, `lib/engine/waitwork.ts` | `tests/waitwork.test.ts`, `tests/later.test.ts`, `tests/pace.test.ts` |
| The last way back before burnout or being removed by the board: asked once, and it costs something | `lib/engine/second-chance.ts` (the rules and words), `systems/second-chance.ts` (applies them); when a small-board listing counts as a win: `lib/engine/exit-review.ts` | `tests/second-chance.test.ts`, `tests/listing-nerve.test.ts` |
| Raising money, selling the company | `core.ts` sections "fundraising: a real journey" and "selling the company"; `lib/engine/negotiation.ts`, `lib/engine/stale-offers.ts` (term sheets run out, and fall when sales do), `lib/engine/bailout.ts` (investors rescue a company once per round, at a price) | `tests/exit.test.ts`, `tests/trust-bugs.test.ts` |
| A screen looks wrong | `render` or `renderModal` in `game-ui.ts`, then `app/globals.css` | by eye |
| The 3D city | `game-ui.ts` from the section "3D world" to "trees, lamps, wild land"; `lib/client/` | by eye: `npm run shots` (pictures of the real city, `tests/ui/city-shots.py`), or live in `app/dev/world/page.tsx` |
| "Write your own move", AI cards | `lib/ai/gm.ts`, `lib/ai/move-rules.ts`, `app/api/game/move/route.ts`; how typed text is kept apart from the prompt's own words, and which effects an AI answer may carry: `lib/ai/fence.ts` | `tests/own-move.test.ts`, `tests/own-reply.test.ts`, `tests/ai-fence.test.ts` |
| The AI key is refused: typed moves stop being offered, the health page says so | `lib/ai/key-guard.ts`, `aiEnabled` in `lib/ai/gm.ts` | `tests/key-guard.test.ts` |
| A save was lost or overwritten | `lib/game/store.ts`, `app/api/game/action/route.ts` | `tests/move-conflict.test.ts`, `tests/load-failed.test.ts` |
| A game can be played again from its tape: the same calls in the same order give the same game to the last byte, a save and reload in the middle changes nothing, and the first step where two versions part can be found | `lib/engine/replay.ts` (`replay`, `step`, `firstDifference`; reads only the tape), `tape` in `tests/sim.ts` (records a simulated game) | `tests/replay.test.ts` |
| What is always true of a saved game: every number is a real number, nobody and nothing is on the books twice, the cap table adds up, the calendar never runs back. Add a rule only if it holds for every company in every phase | `lib/engine/invariants.ts` (`broken`, `brokenBetween`, `unreal`; changes nothing) | `tests/replay.test.ts` (after every step of three whole games), `tests/real-numbers.test.ts` |
| The format of a saved game: a save carries the number of the format it was written in (`fmt`), and a change to the shape of a save is a numbered migration that brings older saves up to it. The older unnumbered fixes (`migrate()` in `lib/engine/systems/save-repairs.ts`, moved out of `core.ts`) still run on every load and become numbered migrations one at a time | `lib/engine/save-format.ts` (`FORMAT`, `MIGRATIONS`, `upgrade`), called first in `migrate()`; `tests/save-repairs.test.ts` pins what each old fix does | `tests/save-format.test.ts`, with the archive of saves written by older versions in `tests/fixtures/saves/` (never edited; fingerprints in `tests/fixtures/saves.manifest.json`; how to add one in `tests/fixtures/README.md`) |
| A game plays the same on any day: "the years after today", when the game invents the world's news, start after a fixed year (`WRITTEN_TO`) and not after the real one. Raise it only together with written history for the new year | `lib/engine/written-years.ts` | `tests/real-year.test.ts` plays the same games with the real clock set to 2026, 2027 and 2031 (`tests/fake-clock.ts`, `tests/real-year.play.ts`) |
| Moving code without changing what it does: `npm run parity` prints a fingerprint of where six whole games, every archived save and nine deliberately faulty saves end up. Run it on main, move the code, run it again, compare | `tests/parity.ts` | used first for `lib/engine/systems/save-repairs.ts`: 31 fingerprints identical |
| A move is applied once: the page sends an id with every request that changes the game, the save remembers the last few ids in the same write as the move's result, and the same request delivered twice is answered with the save as it stands | `lib/game/once.ts` (the rule), `app/api/game/action/route.ts` (uses it before applying and again when a save loses a race), `lib/client/move-id.ts` and `api()` in `lib/client/game-ui.ts` (send the id) | `tests/moves-once.test.ts` |
| A reloaded game drifts from one that was never interrupted, or an old save will not load | the state is plain JSON: nothing may be kept outside it | `tests/save-continuity.test.ts` |
| The race to the campus: how a garage month ends, the rival's next move, who arrives first | `lib/engine/race.ts` (the rules and words), `systems/race.ts` (applies them), `lib/client/race-screen.ts` | `tests/race.test.ts` |
| How often each kind of player wins, and whether reading the company beats leaving it alone over three years | `tests/win-rates.ts` (`npm run win-rates`: 1,020 whole games, three kinds of player, every sector), `tests/three-years.ts` (`npm run three-years`: the same companies played three ways) | `tests/win-rates.test.ts` |
| The decision audit: which player actions chance still decides, which commitments are checked, which labels lean | `docs/decision-audit.md` (the record), `tests/decision-audit.ts` (`npm run audit:decisions` reads the engine's source) | `tests/decision-audit.test.ts` |
| Decision stakes, district score previews and round results | `lib/client/choice-terms.ts` (what a card shows before a choice: costs and binding terms, never For or Against), `lib/client/stakes.ts` (the words for both sides, for results and tests), `commitment`, `gist` and `choiceTag` in `game-ui.ts`, `scorePlay` and `receipt` in `lib/engine/turf.ts`, `needs` in `core.ts` (what is wrong, not what to build) | `tests/stakes.test.ts`, `tests/no-for-against.test.ts`, `tests/no-win-labels.test.ts`, `tests/need-spots.test.ts` |
| The first streets: the fight for the city in the garage, from month 1, and how it comes along to the campus | `lib/engine/home-ground.ts` (the rules), `lib/engine/systems/race.ts` (`homeView`), `streetLine` in `lib/client/race-screen.ts`, `realCity`, `watchStreets` and `dockFight` in `game-ui.ts` (the map and the camera) | `tests/first-street.test.ts` |
| The fight for the city, from the first two or three districts when the campus opens to all eight at level 7: districts, showdowns, a rival driven out, months of bad service and the board's vote | `lib/engine/turf.ts` (the rules), `lib/engine/turf-cities.ts` (the districts of every city), `lib/engine/systems/turf-war.ts` (reads the company, applies the result), `lib/client/turf-screens.ts` (the screens), `turfFlags` and `district` in `game-ui.ts` (the city's colours) | `tests/turf.test.ts`, `tests/districts-pay.test.ts` (districts are part of sales: `earn` in `lib/engine/turf.ts`) |
| Rivals who are other players' companies, and the news of what happened to yours while you were away | `lib/engine/foes.ts` (what a copy is and what it may do), `lib/game/foes.ts` (finding, sharing and reporting), `supabase/migrations/036_rival_copies.sql` | `tests/foes.test.ts` |
| The open market: a founder with no league friend in their market gets another founder's company as their rival, at its real price and size, as its founder last left it. Which company (same city, same kind of business, within four times your size, and it stays once chosen), and what it is called (by its own name, never its founder's) | `lib/engine/open-market.ts` (the choice and the wording), `lib/game/open-market.ts` (finding the companies) | `tests/open-market.test.ts` |
| The open market's news: what a founder's company did in other founders' games comes back as letters (it became somebody's rival; how they answered its price cut; their company's story ended). The other game keeps the facts on its rival, the server carries them after a move and reads them on a visit, and letters are all they are: nothing in the company moves | `lib/engine/open-market.ts` (what is kept, and the letters), `lib/engine/systems/open-market.ts` (into the inbox), `lib/game/open-market.ts` (`shareMarket`, `marketMail`), `supabase/migrations/042_market_reports.sql` | `tests/open-market.test.ts`, `scripts/ci/db-check.sql` |
| One brain: how a decision, a rival's move or a market event pushes the districts, and why the card says so | `lib/engine/link.ts` (the rules), `lib/engine/focus.ts` (what matters most, with the next showdown), `feedFight`, `fightSides` and `push` in `systems/turf-war.ts` | `tests/link.test.ts` |
| What the brain remembers, and who answers it: the rival's reply to a founder's decisions, how the months before a market event change how it lands, and how another player's decisions move this city | `lib/engine/answers.ts` (the rules and the words), `note`, `answerBack`, `readEvent`, `takeOver` and `rivalNow` in `systems/turf-war.ts`, `lib/game/foes.ts` (brings the other player's latest copy) | `tests/two-founders.test.ts` |
| Founder moves between showdowns, and the rival's own tricks | `lib/engine/founder-moves.ts` (the rules), `lib/engine/rival-tricks.ts` (five more tricks, and which one comes next), `systems/turf-war.ts` (applies them) | `tests/foes.test.ts` |
| The Market: one event for everybody, warned about first, with a table of who came through | `lib/engine/the-market.ts` (the rules and the caps), `systems/the-market.ts` (inside a company), `lib/client/market-screen.ts` (the strip and the page), `lib/game/the-market.ts` (database), migration 037 | `tests/the-market.test.ts` |
| The desk that sends it, `/desk`: who may open it, the preview, the log | `lib/game/desk-door.ts` (who gets in), `lib/game/desk-auth.ts` (its own sign-in), `lib/game/market-desk.ts`, `app/api/desk`, `app/desk` | `tests/the-market.test.ts` |
| The real map a city stands on (the six on the start screen: Bengaluru, Mumbai, Delhi NCR, Hyderabad, Pune, Chennai): districts, neighbourhoods, lakes, rivers, the coast, and the view from above | `lib/client/city-geo.ts` (where things are, and names that never cover each other), `lib/client/city-map.ts` (draws it), `realCity`, `setWide` and `A.cityView` in `game-ui.ts`. A new city needs one entry in `PLACES`; cities without one keep the drawn neighbourhood | `tests/city-geo.test.ts`, and the `map-` pictures of `npm run shots` |
| What a company becomes after its headquarters: the path, the landmarks, its own house and the giant | `lib/engine/become.ts` (rules and words), `systems/become.ts` (applies them), `lib/client/become-screens.ts` (the pages), `lib/client/landmarks.ts` (the 3D models), `cityLandmarks` and `district` in `game-ui.ts` (where they stand) | `tests/become.test.ts` |
| Events drafted from real news for the desk | `lib/ai/desk-news.ts` (reads the news), `lib/engine/news-ideas.ts` (makes the answer safe to send), migration 038 | `tests/the-market.test.ts` |
| What happens to a company that is too far ahead: who that is, and the hard cards | `lib/engine/ahead.ts`, `aheadMonth` in `systems/the-market.ts` | `tests/the-market.test.ts` |
| The co-founder's share of the work: more than half when they trust you, a co-founder's job and no more when they do not, nothing once they have left; and the card on which they leave makes them leave | `lib/engine/cofounder-bond.ts` (the two lines and the two weights, no dice), `fndrs`, `cofGoes` and `peopleStep` in `lib/engine/core.ts`, the "wants out" card in `lib/engine/crises.ts` (asked only below `WANTS_OUT` trust) | `tests/cofounder-bond.test.ts` |
| A company with a sale offer open is visited by the buyer in the fortnight, in the place of the investor's review; what they find is in the offer afterwards (a cut for each thing found wanting, never a rise, and no second visit) | `buyer`, `buyerSees` and `VISIT` in `lib/engine/systems/fortnight.ts`, the `buyer` flag on the meeting in `lib/engine/fortnight.ts` and its wording in `lib/engine/fortnight-squeeze.ts` | `tests/fortnight-buyer.test.ts` |
| Buying a rival: its customers move over across six months, and the company they arrive at decides how many stay | `lib/engine/merger.ts` (the rules, no dice: customers shared already by kind of business, and each month's stay limited by the weaker of support and service, then by room), `lib/engine/systems/merger.ts` (reads the company each month, moves the customers, tells the founder what held it back), `buyRival__` and `buyRivalInfo` in `lib/engine/core.ts`, `buyRivalHTML` in `lib/client/game-ui.ts` | `tests/merger.test.ts`, `tests/buyrival.test.ts` |
| A breathing space between the cards the game raises: after one is dealt with, nothing new for 45 seconds of play; what comes due waits, nothing is dropped | `lib/engine/breathing.ts` (the rule and which cards count), `tick` in `lib/engine/core.ts` (where the clock opens the board, the cash warning, the quarter, queued cards and the next event) | `tests/breathing.test.ts` |
| A promise made in words on a card comes due: an option or its outcome carries `owe: { months, k }` (and `off`, the price agreed, where there is one), and that many months later the card `k` asks the founder to keep it, by rule and not by roll. The card is chosen by the terms the save holds (`card()`), so a renewal starts from the last price agreed, at whatever discount and with whichever customer (`off`, `who`). A promise made in an inbox message or a live decision is recorded the same way (`msgResolve`). A co-founder's vest keeps its month (`stamp: 'vestAt'`) and "Your co-founder wants out" is written from it (`vested()` in `lib/engine/crises.ts`, `tests/vest-kept.test.ts`) | `lib/engine/owed.ts` (the cards and the rule), `owedMonth` and the `ev` answer in `lib/engine/core.ts`, the two promising options in `lib/engine/events-more.ts` and `lib/engine/crises.ts` | `tests/owed.test.ts`, `tests/decision-audit.test.ts` |
| Every promise made to an investor at a round is judged: a later round keeps the earlier promise waiting (`S.promiseQ`) and the board judges each on its own month | `lib/engine/promises.ts` (keep, and what is due), `boardStep` in `lib/engine/systems/investor-memory.ts` (judges), one line in `closeRound` in `core.ts` | `tests/every-investor-promise.test.ts`, `tests/commitments-continuity.test.ts` |
| The works: each industry's monthly operating decision belongs to a building of its own kind (the Assembly Plant, the Roastery, the Sales Office); the decision is made by going into that building, and a troubled month shows as a sign over it, on its chip and on the main screen | `lib/engine/works.ts` (which building, and what it shows), `worksInfo` in `lib/engine/systems/operations.ts`, `worksPanel`, the works sign beside the other signs, `stepPins` and `nowHTML` in `lib/client/game-ui.ts` | `tests/works.test.ts` |
| The dark store, live: a quick-commerce month played out on the clock (orders arriving, the shelves running down, what is holding the store back), and three moves a founder can make in the middle of it, each with a price. A month nobody touches settles exactly as the monthly rule has it | `lib/engine/live-store.ts` (the rules), `storeInfo` and `storeMove` in `lib/engine/systems/operations.ts` (what the store shows, paying and recording a move), `lib/engine/industry.ts` (settlement), `lib/client/store-screen.ts` (the panel in the works building's sheet). From outside, the building wears a sign when its shelves are empty or within five days of it (`alarm` in `lib/engine/live-store.ts`, `sign: 'short'` from `worksInfo`), shown where a troubled month is shown | `tests/live-store.test.ts`, `tests/store-screen.test.ts` |
| Somebody minding the store: the acting COO of a quick-commerce company, when the founder says they may, looks at the dark store once a month when its sign goes up and buys more stock if they judge it pays (what the baskets sell for and three months of the customers kept, against the price), inside their monthly limit and the cash reserve; what they did or why not is on their seat | `storeMind` and `storeMinder` in `lib/engine/systems/operations.ts` | `tests/store-minder.test.ts` |
| People on the campus go to the building their job is done in: engineers to the lab, sales reps to the sales office, operations to the company's works; they stand there side by side, stroll, and come back. With nowhere of their own built, they work from headquarters | `lib/client/workplace.ts` (which building, which way next, where to stand; draws nothing), `workplace()` and `visitorStep()` in `lib/client/game-ui.ts` (moves the figures) | `tests/workplace.test.ts` |
| A named person in charge of the works: the founder puts one of the named people in charge of the monthly operating decision's building; they stay until told otherwise, and the kind of person they are shows in each month's result as a give and a cost (ambitious: more customers won, a share of the receipts as a bonus; perfectionist: problems cleared, fewer customers won; steady: a losing month loses half as many, a winning month wins a little less; loyal: the team's mood lifts, fewer customers won; restless: more customers won, the team unsettled). What they give follows their trust in the founder (full at 60, half at 40, nothing below) and grows after six months in the job; what they cost does not. The forecast shown and the month settled both pass through it. One person, one job: not an acting executive, not a city lead. `chargeInfo`, `inCharge` | `lib/engine/in-charge.ts` (the rule, which reads nothing), `lib/engine/systems/operations.ts` | `tests/in-charge.test.ts` |
| In charge here: inside the works, who holds the job, what each named person would give and cost there and how much of it they give now, with the buttons that put someone in or take them off. It says what each person changes and never which company they suit. Whoever is in charge is also marked in the list of who works there | `lib/client/in-charge-here.ts` (`.incharge` in `app/monsoon.css`) | `tests/in-charge-here.test.ts` |
| The figures on the campus are the company's people: each named person is one of the figures of their own job, wears a name tag that stays the same size on screen, and always looks the same; someone with standing work (in charge of the works, minding the store, acting as an executive) has an amber tag, is placed first, and walks to the building that work is in. At most 8 tags, 4 on a phone | `lib/client/named-figures.ts` (which figure is who; draws nothing), `nameTag`, `standingNow`, `plotGoal` in `lib/client/game-ui.ts` | `tests/named-figures.test.ts` |
| A named person at the head of the sales office, or of marketing: the same five kinds of person as the works, each giving one thing and costing another, with one side in what the buildings make all month and the other in something counted when the month closes (key customers' satisfaction, hype, the team's mood). They start on the first of a month; taken off mid-month, that month's cost is still felt. Where the sales office is the company's works there is no head: it has its person in charge. One person, one job across all of it (`jobLock`) | `lib/engine/office-heads.ts` (the rule, which reads nothing), `lib/engine/systems/office-heads.ts` (`headMakes` inside `prod`, `headsMonth`, `headInfo`, `officeHead`); the panel is `lib/client/in-charge-here.ts` with `headJob` | `tests/office-heads.test.ts` |
| An invented rival's own money, **switched off** (`ON`): cash in months of its own costs, what a month earns it at its price and size, and what it can no longer afford. A rival played by a real company is never touched. One company can have it on for a test (`rivalMoney` in its state) | `lib/engine/rival-books.ts`, called in `rivalStep__` in `lib/engine/core.ts` | `tests/rival-books.test.ts` |
| What the company is for: one long aim from the third year on, chosen at headquarters and kept month by month against the company's own figures (nobody important unhappy, its own money, people staying, the best product, every city well run). A month that meets it counts, one that does not moves it back; three stages at 6, 15 and 27 good months, each with a decision of its own and a small change for good (`aimWorth` in churn, costs, pay, quality and leads). One at a time; none is the default and changes nothing | `lib/engine/ambition.ts` (the rule and the decisions; reads nothing), `lib/engine/systems/ambition.ts` (`aimMonth`, `aimInfo`, `aimAct`), `lib/client/aim-here.ts` (`.aim`) | `tests/ambition.test.ts` |
| Who runs the company next: a child, the co-founder or chief operating officer, an outsider, or somebody who came up through the company. What each changes follows from what they are given (whether it makes money, whether the co-founder still agrees, who else wanted the job, its aim). The choice states who they are; what changed is told in the log afterwards, and the two years are set side by side twelve months on (`S.succ`) | `lib/engine/succession.ts` (the rule and the words, no game state), `lib/engine/systems/succession.ts` |
| What stands between the founder and their main rival: three agreements the founder can ask for, each for a year, answered from what kind of company the rival is and how the last one was kept. A rival goes quiet before it breaks one, when the founder looks weak. Years kept or broken move the price of buying them. Opt-in: with none asked for, nothing changes (`S.between`) | `lib/engine/rivalry.ts` (the rule and the words, no game state), `lib/engine/systems/rivalry.ts`, `lib/client/between-here.ts` (on the market map and the rival's page) |
| What the founder has found out about the rival: five things, each learnt by something that happened, read monthly from what the game has already decided. Nothing the rival does changes, and what is not known is not sent (`S.found`) | `lib/engine/rival-file.ts` (the rule and the words), `lib/engine/systems/rival-file.ts`, `lib/client/rival-file-here.ts` |
| The open ground of a campus by industry (three yards each, on the nearest plots still open), the desk put outside when somebody left and nobody has come, and how much scaffolding stands round an upgrade | `lib/client/trade-ground.ts` (the shapes and rules, no 3D scene), drawn by `lib/client/plazas.ts` and `syncCommons`, `wrapUp` in `lib/client/game-ui.ts` |
| What a department works for first: the academy, marketing and the finance people, three ways each, kept for half a year. Opt-in: a department nobody told changes nothing (`S.prio`) | `lib/engine/priority.ts` (the ways and the words, no game state), `lib/engine/systems/priority.ts`, `lib/client/priority-here.ts` (inside the academy, marketing and headquarters) |
| What a milestone looks and sounds like: a short tune for each kind, played as its banner appears, and a small scene drawn from the company for the ones that end a long piece of work | `lib/client/milestone-score.ts` (notes, shapes and words), played and shown by `playNotes` and `showMilestone` in `lib/client/game-ui.ts` |
| A campus that gets busier as the company grows; the camera's shot for each milestone; quiet music, off until it is turned on | `lib/client/busy-campus.ts` (drawn by `lib/client/plazas.ts`), `lib/client/milestone-shot.ts`, `lib/client/music.ts`; wired in `lib/client/game-ui.ts` |
| What long games and many players cost: save size, memory and time by year; many players saving at once against a throwaway database | `tests/long-arms.ts` (`npm run long`), `scripts/load/run.sh` and `scripts/load/save.sql` (`npm run load`) |
| A card that has come before: what was said last time is kept with its words (`S.again`), and from the second time the card is about that | `lib/engine/came-back.ts` (the cards, no game state), `lib/engine/systems/came-back.ts`; a co-founder's argument in `differed` in `lib/engine/people.ts`, a plan's second year in `lib/engine/mind/strategy.ts` |
| A letter that has come before, in other words: festivals, a rival's plans, a rival that studied or copied you, and four more. Headings and first lines only; the rules go on reading the letter as it was written (`written`), so no figure moves (`S.letters`) | `lib/engine/letters-again.ts` (the words), `lib/engine/systems/letters-again.ts` |
| Customers you can look at: each key customer opens to what they are worth, how they feel and why, what they care about most, what they asked for and when their contract comes up; and where the calls to customers are made, the customers who have a problem now: how many, what support hears, and what they said once somebody has asked them. Read only; nothing the founder has not found out is in what the screen is given | `lib/client/customers-here.ts` (`.cust`, `.trouble` in `app/monsoon.css`), `accountsView` in `lib/engine/accounts.ts`, `customerTrouble` in `lib/engine/systems/fortnight.ts` | `tests/customers-here.test.ts` |
| Who works here: inside a building, the named people whose job is done there (the same rule the walking figures follow), each with their job, how they are and where they stand with the founder; whoever has standing work there is marked with the last thing they did (the acting COO minding the dark store), and the store's panel names them too | `lib/client/people-here.ts`, `lib/client/store-screen.ts` | `tests/people-here.test.ts` |
| The fortnight's work in the building it is done in: each kind of fortnight work has a home (the fix in the lab, the calls and offers where customers are looked after, the review and the founder's weekend at headquarters, the support team's overtime where customers are looked after), the building's sheet shows what is planned or running there and who has it, and work not yet placed can be started from the building at the first half-day the fortnight's rules allow, by the founder or handed to the lead. The move sent is the calendar page's own; no rule changes. Once something is on the plan, any building with its work offers to begin the fortnight; in the month it ends, each building lists what was done there and who had it, with the receipt's line (`didAt`, `fortnightDone`, from `last.did` in the fortnight's view). From outside, a building with fortnight work still to place wears a sign (`waiting`): a calm-coloured pin over it in the city, a mark on its chip, and a line in the building list that goes into it | `lib/client/fortnight-here.ts` | `tests/fortnight-here.test.ts` |
| Each building holds the work done there: the founder's fortnight at headquarters, the key customers in the sales office, the product roadmap in the lab. The screens are the game's existing ones, reached by going into the building as well as from where they were | `lib/client/rooms.ts` (which building holds what; draws only headquarters' frame), `roomPanel()` in `lib/client/game-ui.ts` | `tests/rooms.test.ts` |
| The founder's fortnight: half-days of the founder's time, teams booked by the day, work that finishes on a day, a queue of customer problems, and the receipt | `lib/engine/fortnight.ts` (the rules, no dice), `lib/engine/fortnight-squeeze.ts` (the first scenario: its actions and sizes), `lib/engine/fortnight-trades.ts` (what each business type calls everything in it: add a sector's words here), `lib/engine/fortnight-kinds.ts` (how the rules differ by kind of business: what a fix reaches, what an unanswered problem costs, what an offer brings), `lib/engine/fortnight-lasting.ts` (what a problem that is left costs every month after: churn, name, the rival), `lib/engine/systems/fortnight.ts` (when it is offered, the clock, what it changes in the company, `SCENARIOS`), `lib/client/fortnight-screen.ts` and `app/fortnight.css` (the strip and the page) | `tests/fortnight.test.ts`, `tests/fortnight-game.test.ts`, `tests/fortnight-trades.test.ts`, `tests/fortnight-hand.test.ts` (handing work to a lead, and what named people remember), `tests/fortnight-kinds.test.ts`, `tests/fortnight-lasting.test.ts`, `tests/fortnight-people.test.ts` (what leads remember changes what they say and do), `tests/fortnight-accounts.test.ts` (when a large account asks for the team), `tests/fortnight-third.test.ts` (the founder's weekend and tiredness, the funding climate), `tests/fortnight-no-hints.test.ts` (the page never says what an option is good or bad for), `tests/fortnight-review.test.ts` (faults a review found, kept as tests), `tests/fortnight-ways.test.ts`; `npm run fortnight:ways` plays the same companies three ways (`tests/fortnight-bots.ts`) and reports what happened |
| Keepsakes: what the company earns to put on its campus (trees, signpost, product cases, the bell) | `lib/engine/keepsakes.ts` (what is earned), `keepMesh` and `syncKeeps` in `game-ui.ts` (how it looks) | `tests/keepsakes.test.ts` |
| The start screen: set-up, signing in, the way back to a company, starting a new one | `app/home-experience.tsx` (the screen), `app/founding-paper.tsx` and `lib/start-paper.ts` (the paper the player fills in), `homeLaunch` and `cover` in `game-ui.ts` (what `/play` does with it) | `tests/start-screen.test.ts` |
| Sign-in, being sent to the wrong page | `middleware.ts`, `lib/supabase/server.ts`, `app/auth/` | `tests/start-screen.test.ts`, `tests/after-login.test.ts` |
| Leagues, seasons, feed, team companies | `lib/game/`, and the matching folder in `app/api/` | `tests/leagues.test.ts`, `tests/team.test.ts` |
| Every effect a card can state, by name and meaning, with a type for it (`Fx`). A card cannot state an effect no rule carries out, and a name with no rule does nothing (it used to be added to a field of that name) | `lib/engine/effects.ts` (the list), `apply()` in `lib/engine/systems/effect-rules.ts` (the rules, moved out of `core.ts`) | `tests/effects.test.ts` (reads every card in `lib/engine/`), `tests/real-numbers.test.ts` |
| Starting a company over is one step: the old company is retired and the new one created in one database transaction, or nothing changes; retiring also moves the old company's version on. A database without the function yet uses the older three requests | `supabase/migrations/040_replace_game.sql` (the function), `createGame` in `lib/game/store.ts` (calls it, falls back) | `tests/replace-in-one.test.ts`, `scripts/ci/db-check.sql` (the function against Postgres, in CI) |
| Something differs by country | `lib/engine/countries/` | |
| The game is too easy or too hard | `SCALE_DRAG` and `SHOCK_P` in `lib/engine/state.ts` (set with `setScaleDrag`, `setShockP`); measure with `npm run sim` | `tests/sim.ts` |
| Gems, ads, payments | `lib/game/liveops.ts`, `lib/client/ads.ts`, `lib/payments/` | `tests/payments.test.ts` |
| The shape of a saved game, one part at a time: the basics (cash, customers, morale, hype, month, phase, industry, city, country, funding stage) the parts that live in their own files (the save's format, promises that come due, investor promises, loans) and the four most used lists (buildings, the cap table, key customers, named people) are typed and checked wherever they are read or written; every other field is untyped until its part is moved | `lib/engine/game-state.ts` (`Typed`, `GameState`), used as the type of `S` in `lib/engine/state.ts` | `tests/game-state.test.ts` (new saves, the archived ones and two whole games hold what the types say, and no element holds a field its type does not know) |
| Drawing the game changes nothing: every engine helper the page calls while it draws leaves the save as it found it (the page changes the game only through `advance`, `bindView` and `predictAct`, and through the server) | the helpers are spread through `lib/engine/`; the list of the page's calls is read from the files in `lib/client/` by the test | `tests/read-only.test.ts` (saved companies in every phase, about 5,000 calls) |
| What an ending pays is settled once and all together: the ending is saved as `rewards = 'due'` in the write that ends the company, one database function turns it to `'paid'` and makes every change to the profile and the score in one transaction, and an ending left due is paid when the player next opens the game. A database without it pays the older way | `supabase/migrations/041_settle_ending.sql` (the function), `saveGame`, `afterEnd`, `endingRewards`, `settle` and `settlePending` in `lib/game/store.ts`, `app/api/game/route.ts` (pays what is due on opening and before a new company) | `tests/rewards-once.test.ts`, `scripts/ci/db-check.sql` (the function against Postgres, in CI) |

## Checking a change

```
node --experimental-strip-types --import ./tests/setup.ts --no-warnings --test tests/pace.test.ts    one file
npm run test:quick     the core set
npm test               everything, as CI runs it
npm run sim            90 whole games played by bots; prints how many succeed and any that got stuck
npx tsc --noEmit       types
```

Three things that have cost time before:

- **Imports need the `.ts` ending in anything the tests load.** Write `'./move-rules.ts'`, not
  `'./move-rules'`. The build accepts both; the test run does not.
- **Add CSS beside the rules it belongs with**, not at the end of `app/globals.css`. Two pull requests that
  both add to the end always conflict.
- **A refactor should not move the simulator.** The same seeds give the same games, so if `npm run sim`
  prints different numbers after a change that was meant to be tidy-only, something changed.

## What is still untidy, and the rule until it is fixed

- `lib/engine/core.ts` and `lib/client/game-ui.ts` hold about half the code between them. The engine's shared
  state is in `lib/engine/state.ts`, so a section of `core.ts` can now be moved into a file of its own: it
  imports what it reads from `state.ts` and what it calls from `core.ts`. `core.ts` may not declare a
  module-level `let` again (`tests/state-module.test.ts`).
- Six sections have moved to `lib/engine/systems/` so far. To move the next one:
  `node scripts/move-section.mjs "<start of its title>" <file-name>`, then `npm run format:big`, then check
  that `npm run sim` prints the same games as before. A section that runs code while the file loads cannot
  move this way; the script's header says what to do.
- The plan to take the engine apart is `docs/engine-v2.md`. Its foundations and the brain exist in
  `lib/engine2/`; the engine's own systems have not moved yet.
- Until they do: **put new rules in their own file under `lib/engine/` and have `core.ts` call them**, the
  way `lib/engine/market.ts` and `lib/engine/context.ts` work. A new file takes plain values and returns
  plain values, so it can be tested alone. Add to `core.ts` only the line that calls it.
- When you add a block to either big file, give it a banner comment in the style already there
  (`/* ---------- what this is ---------- */`). `npm run map` is built from those.
- Both big files are laid out by Prettier (`.prettierrc.json`). After editing either, run `npm run format:big`;
  CI fails if they are not formatted. A branch started before the reformat: run `npm run format:big` on it and
  commit, then merge `main`, and the two will line up.
