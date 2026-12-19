// Brain weights, version 1. Hand-set to reproduce the original game exactly; later versions are trained.
// Everything the brain believes lives in this one data file, so it can be tuned, versioned and replaced.

export type Test = 'lt' | 'gt' | 'ge';
/** A signal: when feature `f` passes the test against `t`, score = min(1, v*a + b) or min(1, v/d + b),
 *  where v = |f-t| (or f itself when `raw`). Dividing and multiplying are kept apart so scores are exact. */
export type Signal = { id: string; k: string; side: 'press' | 'good'; ev: string; f: string; test: Test; t: number; a: number; b: number; d?: number; raw?: boolean; hq?: boolean; when?: [string, Test, number] };
/** Base weight of an event kind: b0 plus terms (a step when a condition holds, or a linear slope). */
export type Term = { f: string; test?: Test; t?: number; add?: number; slope?: number; div?: number };
export type Habit = [habit: string, side: 'lo' | 'hi', ev: string, x: number];

export const VERSION = 1;

export const SIGNALS: Signal[] = [
  { id: 'cash_low', k: 'cash', side: 'press', ev: 'money', f: 'runway', test: 'lt', t: 12, a: 0, d: 10, b: 0 },
  { id: 'cash_trend', k: 'cash', side: 'press', ev: 'money', f: 'trend', test: 'lt', t: 9, a: 0, d: 12, b: 0.15, when: ['runway', 'ge', 12] },
  { id: 'support', k: 'support', side: 'press', ev: 'support', f: 'supCov', test: 'lt', t: 0.85, a: 2, b: 0, hq: true },
  { id: 'capacity', k: 'capacity', side: 'press', ev: 'outage', f: 'full', test: 'gt', t: 0.8, a: 4, b: 0, hq: true },
  { id: 'security', k: 'security', side: 'press', ev: 'security', f: 'secUsers', test: 'gt', t: 3000, a: 0, d: 60000, raw: true, b: 0.2, hq: true },
  { id: 'rules', k: 'rules', side: 'press', ev: 'reg', f: 'due', test: 'gt', t: 0, a: 0.3, raw: true, b: 0, hq: true },
  { id: 'rival', k: 'rival', side: 'press', ev: 'rival', f: 'rival', test: 'gt', t: 0.4, a: 1.6, b: 0, hq: true },
  { id: 'ops', k: 'ops', side: 'press', ev: 'support', f: 'ops', test: 'lt', t: 60, a: 0, d: 50, b: 0, hq: true },
  { id: 'morale_low', k: 'team', side: 'press', ev: 'people', f: 'morale', test: 'lt', t: 55, a: 0, d: 40, b: 0 },
  { id: 'stalled', k: 'growth', side: 'press', ev: 'rival', f: 'growth', test: 'lt', t: 0.01, a: 12, b: 0.2, when: ['mi', 'gt', 6] },
  { id: 'buzz', k: 'buzz', side: 'good', ev: 'media', f: 'hype', test: 'gt', t: 60, a: 0, d: 40, b: 0 },
  { id: 'growing', k: 'growth', side: 'good', ev: 'money', f: 'growth', test: 'gt', t: 0.05, a: 6, raw: true, b: 0 },
  { id: 'runway_long', k: 'cash', side: 'good', ev: 'money', f: 'runway', test: 'ge', t: 24, a: 0, b: 0.5, when: ['runway', 'lt', 99] },
  { id: 'profitable', k: 'cash', side: 'good', ev: 'money', f: 'runway', test: 'ge', t: 99, a: 0, b: 0.7 },
  { id: 'morale_high', k: 'team', side: 'good', ev: 'people', f: 'morale', test: 'gt', t: 75, a: 0, d: 25, b: 0 },
  // the founder's recent decisions (need at least 6 to judge a pattern)
  { id: 'd_spend', k: 'cash', side: 'press', ev: 'money', f: 'dSpend', test: 'gt', t: 0.65, a: 1.5, b: 0.25, when: ['runway', 'lt', 18] },
  { id: 'd_team', k: 'team', side: 'press', ev: 'people', f: 'dTeam', test: 'lt', t: -8, a: 0, d: 30, b: 0.2 },
  { id: 'd_lose', k: 'customers', side: 'press', ev: 'support', f: 'dLose', test: 'gt', t: 0.35, a: 1.5, b: 0.2 },
  { id: 'd_fire', k: 'team', side: 'press', ev: 'people', f: 'dFire', test: 'ge', t: 2, a: 0.15, raw: true, b: 0 },
  { id: 'd_win', k: 'customers', side: 'good', ev: 'media', f: 'dWin', test: 'gt', t: 0.5, a: 1.2, b: 0.2 },
];

export const BASE: Record<string, { b0: number; terms: Term[] }> = {
  outage: { b0: 1, terms: [{ f: 'nearCap', test: 'gt', t: 0, add: 2 }, { f: 'engShort', test: 'gt', t: 0, add: 1 }] },
  security: { b0: 1, terms: [{ f: 'noSec', test: 'gt', t: 0, add: 2 }] },
  support: { b0: 1, terms: [{ f: 'supCov', test: 'lt', t: 0.6, add: 2 }, { f: 'weakCity', test: 'gt', t: 0, add: 0.8 }] },
  media: { b0: 0.4, terms: [{ f: 'hype', div: 45 }] },
  rival: { b0: 0.6, terms: [{ f: 'rival', slope: 2.5 }, { f: 'stale', test: 'gt', t: 0, add: 0.6 }] },
  reg: { b0: 1, terms: [{ f: 'regDue', test: 'gt', t: 0, add: 2 }, { f: 'lawGap', test: 'gt', t: 0, add: 1 }] },
  people: { b0: 1, terms: [{ f: 'morale', test: 'lt', t: 50, add: 2 }, { f: 'weakCity', test: 'gt', t: 0, add: 0.5 }] },
  money: { b0: 1, terms: [{ f: 'runway', test: 'lt', t: 6, add: 1.5 }, { f: 'blindMoney', test: 'gt', t: 0, add: 0.5 }] },
};

/** How the story's beat shapes the month: a threat makes its own kind of event far likelier, an opportunity its own. */
export const BEAT = {
  threat: { match: 3.5, damp: ['media'], dampX: 0.5 },
  opportunity: { match: 3, damp: ['security', 'outage', 'reg', 'support'], dampX: 0.4 },
};

/** Habits change what the world sends you: [habit, side, event kind, multiplier]. */
export const HABITS: Habit[] = [
  ['buffer', 'lo', 'money', 1.7], ['market', 'lo', 'rival', 1.8], ['promise', 'lo', 'people', 1.7], ['care', 'lo', 'people', 1.5],
  ['reply', 'lo', 'support', 1.6], ['gamble', 'hi', 'media', 1.4], ['capex', 'hi', 'money', 1.35], ['automate', 'hi', 'people', 1.3],
  ['buffer', 'hi', 'money', 0.75], ['craft', 'lo', 'support', 1.4], ['craft', 'hi', 'media', 1.3], ['curious', 'hi', 'media', 1.2],
  ['curious', 'lo', 'rival', 1.2],
];
export const HABIT_LO = 0.35, HABIT_HI = 0.68;

/** The director: when tension is high, trouble eases off and good news gets likelier; when the story is
 *  too calm, pressures bite harder. The same kind of story twice in a row is damped. */
export const DIRECTOR = { high: 65, low: 20, troubleKinds: ['money', 'outage', 'security', 'rival', 'reg', 'people', 'support'], easeX: 0.55, reliefX: 1.6, biteX: 1.35, repeatX: 0.35 };

/** Learned layer: per event kind, a log-linear tilt over features. Empty in v1 (no effect); training fills it. */
export const LEARNED: Record<string, Record<string, number>> = {};

/** Hiring for empty desks. The brain suggests filling a work building's desks only when the hire still leaves
 *  `after` months of cash, waits when it would not, and stays quiet while the story is tense (above `quiet`).
 *  `again` is how many months it waits before asking about the same building again. */
export const HIRE = { after: 6, comfy: 12, quiet: 70, again: 4 };

/** Missing essentials (a dark store in a city, a licence before taking money): the brain raises one gap at a time,
 *  and the same gap again only after `again` months. While the story is very tense (above `quiet`) it waits. */
export const NEED = { again: 6, quiet: 80 };

/** Practice (the founder skill model): events that train your weakest area come `x` times as often, but only
 *  while the story's tension is under `quiet`, so practice never piles onto a crisis. */
export const PRACTICE = { x: 1.25, quiet: 60 };

/** Stories you care about: kinds of story you read closely come a little more often, kinds you skim a little
 *  less, once each has been seen `min` times. The tilt stays between `lo` and `hi`, so trouble you skim still comes. */
export const STORY = { min: 3, lo: 0.85, hi: 1.2, gain: 0.6 };

/** Stress-aware pacing: above `high` stress a planned threat becomes a breather (unless critical) and trouble
 *  events weigh `troubleX`; under `low` a calm month may become a challenge. */
export const PACE = { high: 70, low: 10, troubleX: 0.8 };

/* Chances of a risky choice: the story gives a base chance and the company decides the rest.
   Each term adds w * clamp((feature - c) / s, lo, 1) to the log-odds (lo is -1, or 0 for things that can only hurt).
   `up` and `down` say why, in the player's words. `rec` is the founder's track record in that area.
   The total move is capped at `cap` log-odds and the chance stays between `min` and `max`. */
export type OddsTerm = { f: string; c: number; s: number; w: number; lo?: number; hi?: number; up: string; down: string };
export const ODDS: { cap: number; min: number; max: number; rec: number; size: number; noise: number; domains: Record<string, OddsTerm[]> } = {
  cap: 1.4, min: 0.05, max: 0.95, rec: 0.35, size: 0.35, noise: 0.1,
  domains: {
    people: [
      { f: 'morale', c: 60, s: 30, w: 0.6, up: 'your team is in good spirits', down: 'your team is tired' },
      { f: 'dFire', c: 0, s: 2, w: -0.3, lo: 0, up: '', down: 'you let people go recently' },
      { f: 'h_care', c: 0.5, s: 0.3, w: 0.3, up: 'you look after your people', down: 'you rarely look after your people' },
      { f: 'stress', c: 30, s: 40, w: -0.25, up: 'you are calm', down: 'you are stretched thin' },
    ],
    money: [
      { f: 'runwayC', c: 9, s: 9, w: 0.6, up: 'you have plenty of cash', down: 'cash is short' },
      { f: 'growth', c: 0.02, s: 0.06, w: 0.4, up: 'revenue is growing', down: 'revenue is falling' },
      { f: 'h_buffer', c: 0.5, s: 0.3, w: 0.25, up: 'you keep a cash cushion', down: 'you spend down to the wire' },
    ],
    product: [
      { f: 'qual', c: 0.95, s: 0.3, w: 0.35, up: 'your product is good', down: 'your product is weak' },
      { f: 'engShort', c: 0, s: 1, w: -0.5, lo: 0, up: '', down: 'too few engineers for your users' },
      { f: 'noShip', c: 6, s: 12, w: -0.3, up: 'you ship often', down: 'nothing has shipped in a long time' },
      { f: 'ops', c: 70, s: 30, w: 0.3, up: 'operations run smoothly', down: 'operations are struggling' },
      { f: 'h_craft', c: 0.5, s: 0.3, w: 0.25, up: 'you care about quality', down: 'you cut corners on quality' },
    ],
    market: [
      { f: 'hype', c: 40, s: 40, w: 0.4, up: 'people are talking about you', down: 'nobody has heard of you' },
      { f: 'qual', c: 0.95, s: 0.3, w: 0.3, up: 'your product is good', down: 'your product is weak' },
      { f: 'full', c: 0.9, s: 0.1, w: -0.25, lo: 0, up: '', down: 'you are close to full' },
      { f: 'rival', c: 0.3, s: 0.5, w: -0.3, up: 'your rival is weak', down: 'your rival is strong' },
      { f: 'growth', c: 0.02, s: 0.06, w: 0.3, up: 'customers keep coming', down: 'customers are leaving' },
      { f: 'supCov', c: 0.8, s: 0.3, w: 0.25, up: 'customers get help fast', down: 'support is overloaded' },
    ],
    legal: [
      { f: 'due', c: 0, s: 2, w: -0.6, lo: 0, up: '', down: 'filings are overdue' },
      { f: 'regMiss', c: 0, s: 3, w: -0.3, lo: 0, up: '', down: 'registrations are missing' },
      { f: 'lawGap', c: 0, s: 1, w: -0.4, lo: 0, up: '', down: 'you have no lawyer' },
      { f: 'h_promise', c: 0.5, s: 0.3, w: 0.25, up: 'you keep your word', down: 'you break promises' },
    ],
    general: [
      { f: 'morale', c: 60, s: 30, w: 0.3, up: 'your team is in good spirits', down: 'your team is tired' },
      { f: 'runwayC', c: 9, s: 9, w: 0.3, up: 'you have plenty of cash', down: 'cash is short' },
      { f: 'stress', c: 30, s: 40, w: -0.3, up: 'you are calm', down: 'you are stretched thin' },
    ],
  },
};
