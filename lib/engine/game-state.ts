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

/** Money borrowed. `debt` is repaid in instalments (`emi`); `rbf` takes a share of revenue and has an instalment of 0. */
export type Loan = { k: string; emi: number; share?: number; left: number };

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
};

/** A saved game. The typed parts are checked; every other field is not, yet. */
export type GameState = Typed & { [field: string]: any };
