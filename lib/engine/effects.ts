/*
 * Every effect a card can state, by name.
 *
 * A card's option says what it does with `fx: { morale: 4, cashPct: -3 }`. The rules that carry each effect out are
 * in `apply()` in core.ts. This file is the list of names those rules know, with what each means, so that:
 *   - a card cannot state an effect no rule carries out. One did: "revenue +9%" (`mrrPct`) had no rule, fell to a
 *     last line that added the number to a field of that name, made a NaN, and left revenue where it was;
 *   - an effect has a type (`Fx`) instead of "any object".
 *
 * `tests/effects.test.ts` reads every card in lib/engine and fails if one states a name that is not here.
 * To add an effect: add its name here, its rule in `apply()`, and a test that it does what its name says.
 */
export const EFFECTS = {
  morale: 'team morale, in points (kept between 0 and 100)',
  hype: 'hype, in points (kept between 0 and 100)',
  users: 'customers, a number of them',
  team: 'people on the founding team, a number of them',
  usersPct: 'customers, as a percentage of how many there are',
  mrrPct: 'revenue from the same customers, as a percentage (what each customer is worth)',
  cash: 'money, an amount',
  cashPct: 'money, as a percentage of what is in the bank',
  fund: 'money put in from outside, counted as raised',
  sale: 'units sold now, at today’s price',
  own: 'the founders’ share, as a percentage of what they hold',
  boardConf: 'the board’s confidence, in points (kept between -30 and 30)',
  pxPct: 'the share price of a listed company, as a percentage',
  layoff: 'people let go, as a percentage of staff (1 means ten)',
  llp: 'the company becomes a limited liability partnership',
  salPct: 'a pay cut for six months, as a percentage',
  budgetPct: 'the marketing budget, as a percentage',
  opsPct: 'how well operations run, as a percentage',
} as const;

export type EffectName = keyof typeof EFFECTS;
/** What a card's option does. */
export type Fx = Partial<Record<EffectName, number>>;

/** Effects that are a plain number on the game and are simply added to it. Every other effect has a rule of its own. */
export const PLAIN: ReadonlySet<string> = new Set<EffectName>(['morale', 'hype', 'users', 'team']);

/** Names a card may state under `fx` that another part of the game takes off the card before the rest are applied. */
export const TAKEN_FIRST: Record<string, string> = { rival: 'lib/engine/systems/rivals.ts' };

export const isEffect = (name: string): name is EffectName => Object.prototype.hasOwnProperty.call(EFFECTS, name);
