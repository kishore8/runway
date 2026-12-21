# Business types and the money they run on

Every business type has a profile (`lib/engine/sector-profile.ts`). The start screen shows it, and the engine uses the same numbers.

| Field | Meaning | Used by |
|---|---|---|
| `buyers`, `where` | Who pays and where they are | Start screen |
| `usd` | Share of revenue invoiced in dollars | Revenue (`mrrMain`), month report, GST (exports are zero-rated) |
| `usdCost` | Share of running costs paid in dollars (AI and cloud bills, imported parts) | Running costs (`opsG`) |
| `cycle`, `risks` | How long a first sale takes, what usually goes wrong | Start screen |

Market size comes from `MARKET_IN` in `business.ts`, and margin from `ECON` for the business type.

## Two currencies, one set of books

- The books are always in rupees.
- Each month, the dollar share of revenue and costs is converted at that month's rate.
- The rate starts at ₹85 and drifts on a path fixed by the company, so it never uses the game's dice. Events can add a shock, which fades by 15% a month.
- A forward contract (`flags.fxLock`) fixes the rate for twelve months.
- A weaker rupee helps businesses that earn in dollars and hurts businesses that buy in dollars.
- Branches abroad convert their revenue the same way. For now every branch currency moves with the dollar.
- Games that started outside India keep their own currency and skip all of this.

## Where companies start and where they can go

- `INDIA_ONLY_STARTS`: new companies start in India.
- `ABROAD_EXPANSION`: after Series B or a listing, any company can open a branch abroad. Turning it off stops new branches, but open ones keep trading.

## Adding a business type

1. Add a line-up entry in `countries/lineup-in.ts`, with `base` set to the original sector whose mechanics it borrows.
2. Add a `PROFILE` entry, plus `MARKET_IN` and `MARKET_US`, `PRODUCT_BY_SECTOR` and `ARCH_BY_SECTOR` in `business.ts`.
3. Add a kit (`kits.ts`), a supply chain or `ALIAS` (`chain.ts`), an industry config and `KIND` (`industry.ts`), a first request (`core.ts`), a first-mistake card, a campus pitch (`origins.ts`), and an icon (`game-ui.ts`).
4. Add sector cards with `sec: '<id>'` in `events-more.ts`. `npm run dominance` must report 0 cards.
5. The tests that loop over `LINEUP_IN` check the rest.
