/*
 * The shape of a saved game, one part at a time.
 *
 * The game's state was typed `any`: every field could be anything, so nothing checked that the rules read a field the
 * way it is written. Typing all of it at once is not possible (about 400 fields, written across 40,000 lines). So
 * the parts that already live in a file of their own, with tests, are declared here, and every other field stays
 * untyped until its part is moved. A part declared here is checked everywhere it is read or written.
 *
 * To add a part: write its type where its rules are, add its fields to `Typed` below, and fix what the type check
 * then finds. Do not declare a field whose shape you have not read in full; a wrong type is worse than none.
 */
import type { Waiting } from './owed.ts';
import type { InvestorPromise } from './promises.ts';
import type { Stance } from './cofounder-bond.ts';

/** Money borrowed. `debt` is repaid in instalments (`emi`); `rbf` takes a share of revenue and has an instalment of 0. */
export type Loan = { k: string; emi: number; share?: number; left: number };

/* The four lists below were typed from what they hold in practice: every key of every element in 688 saved games
   (twelve whole simulated games looked at every forty steps, the archived saves, and the test companies). A key marked
   optional was absent from some elements. */

/** A building on a plot of the campus. */
export type Building = {
  /** what kind it is: 'hq', 'lab', 'sales'… */
  t: string;
  /** its level; 0 while the first level is still being built */
  lvl: number;
  /** its plot */
  i: number;
  s: number;
  up: number;
  paid?: number;
  completedAt?: number;
  /* an upgrade waiting its turn in the build queue, and how long it will take (found by the type check: no saved
     game looked at happened to hold one) */
  queued?: any;
  duration?: number;
};

/** A line of the cap table: who holds how much of the company, in percent. */
export type Holder = {
  n: string;
  p: number;
  /** 'founder', 'common', or an investor's kind */
  kind: string;
  /* the terms of the round, on an investor's line */
  round?: string;
  amt?: number;
  liq?: number;
  part?: boolean | number;
  ratchet?: string;
  board?: boolean | number;
  inst?: string;
  pre?: number;
};

/** A key customer (lib/engine/accounts.ts). */
export type Account = {
  id: string;
  n: string;
  /** its share of revenue, above 0 */
  share: number;
  /** satisfaction, 0 to 100 */
  sat: number;
  since: number;
  asked: number;
  warn: number;
  want: string | null;
  care: string;
  why: string;
  /** renewals so far */
  deals?: number;
  /** how they stayed at the last renewal: 'up', 'flat', 'held' or 'cut' */
  last?: string;
  /** the month a signed term runs to, and the price level it was signed at */
  until?: number;
  px?: number;
  notices?: number;
};

/** A named person on the books. */
export type Person = {
  id: string;
  n: string;
  role: string;
  /** their trait */
  tr: string;
  trust: number;
  /** the month they joined */
  mi: number;
  xp?: number;
  asked?: number;
  askN?: number;
  /** what they remember of the founder's decisions */
  mem?: any[];
  rmb?: number;
  cbm?: any[];
  peer?: any;
  ambitionAt?: number;
  pr?: any;
  pledgeReview?: any;
  career?: any;
  cities?: number;
  /** the co-founder's stance towards the founder (lib/engine/cofounder-bond.ts) */
  bond?: Stance;
  raise?: number;
  plan?: any;
  passed?: number;
  /* found by the type check, not by looking at saved games: where they came from, when their ability was last used,
     that they have left, and the last month of the garage they were there for */
  from?: string;
  used?: number;
  gone?: any;
  lastGarageMonth?: number;
  /** the month they were first made a branch city's lead: the trust that brings is given once */
  led?: number;
  /** brought in from outside for a seat at the leadership table: the seat's title, what they want first, and their pay */
  exec?: string;
  /** the city office they were hired into; none for headquarters (who-where.ts) */
  c?: string;
  want?: string;
  pay?: number;
};

/** Every key each list's elements may hold, for checking saved games against the types above
    (tests/game-state.test.ts). A key not listed here is a field the type does not know. */
export const KEYS = {
  b: ['t', 'lvl', 'i', 's', 'up', 'paid', 'completedAt', 'queued', 'duration'],
  cap: ['n', 'p', 'kind', 'round', 'amt', 'liq', 'part', 'ratchet', 'board', 'inst', 'pre'],
  accts: [
    'id',
    'n',
    'share',
    'sat',
    'since',
    'asked',
    'warn',
    'want',
    'care',
    'why',
    'deals',
    'last',
    'until',
    'px',
    'notices',
  ],
  ppl: [
    'id',
    'n',
    'role',
    'tr',
    'trust',
    'mi',
    'xp',
    'asked',
    'askN',
    'mem',
    'rmb',
    'cbm',
    'peer',
    'ambitionAt',
    'pr',
    'pledgeReview',
    'career',
    'cities',
    'bond',
    'raise',
    'plan',
    'passed',
    'from',
    'used',
    'gone',
    'lastGarageMonth',
    'led',
    'exec',
    'want',
    'pay',
    'c',
  ],
} as const satisfies {
  b: readonly (keyof Building)[];
  cap: readonly (keyof Holder)[];
  accts: readonly (keyof Account)[];
  ppl: readonly (keyof Person)[];
};

/** The parts of the game that are typed so far. */
export type Typed = {
  /* The basics every part of the rules reads: numbers and words in every phase. */
  cash: number;
  users: number;
  morale: number;
  hype: number;
  phase: string;
  sector: string;
  city: string;
  /* The month, the funding stage and the country. A company is created without them and given them before the first
     save (newGame), so every save has them: checked on 59 saves, new ones and ones written by the engine of 1, 9, 16
     and 24 December. Much of the code still reads them defensively (`S.mi || 0`, `country || 'in'`). */
  mi: number;
  goal: number;
  country: string;
  /** the format this save is written in (lib/engine/save-format.ts) */
  fmt?: number;
  /** promises made in words that come due in a known month (lib/engine/owed.ts) */
  owed?: Waiting[];
  /** the promise made to the investor of the latest round, until the board judges it (lib/engine/promises.ts) */
  promise?: InvestorPromise | null;
  /** promises from earlier rounds that are still running */
  promiseQ?: InvestorPromise[];
  /** what the company has borrowed */
  loans?: Loan[];
  /** the campus: one entry per building (always a list; empty before there is a campus) */
  b: Building[];
  /** the cap table, once the company has one */
  cap?: Holder[] | null;
  /** key customers */
  accts?: Account[];
  /** named people */
  ppl?: Person[];
};

/** A saved game. The typed parts are checked; every other field is not, yet. */
export type GameState = Typed & { [field: string]: any };
