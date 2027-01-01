/* An invented rival's own money. SWITCHED OFF: see ON.

   An invented rival has a price, a quality and a strength, and nothing it does costs it anything. It can sell below
   cost for a year and be stronger at the end of it. A founder who holds their price through that is waiting for
   something that never comes.

   With this on, the rival has cash, counted in months of its own costs. Each month it earns by its price and its size
   and spends one month's costs. So a deep discount is a thing it can do for about half a year; a round buys it time
   and a funding winter may refuse it one; short of money it puts its price back and lets people go; out of money it is
   rescued on poor terms, or it shrinks to what it can pay for. Nothing is random here: the same month is the same
   answer, and a rival played by a real company (S.rival.fr) is never touched, since it has real books of its own.

   It changes how strong the rival is over a whole game, and so how hard the game is. That is the owner's decision, so
   it is off for every company. A company with `rivalMoney` set has it on: only the tests and the paired games set it.
   The sizes are first guesses. */
import type { RivalState } from './market.ts';

/** Off until the owner says otherwise. */
export const ON = false;
export const on = (s: any) => ON || !!s?.rivalMoney;

/** Months of costs in the bank when it is first counted, and the most it keeps. */
export const START = 6;
export const MOST = 24;
/** Below this it stops discounting and cuts back. */
export const SHORT = 3;
/** What a round brings: in ordinary times, in a boom, and when it is rescued after running out. */
export const ROUND = { normal: 6, boom: 9, rescue: 6 };
/** How strong a rival must be for anybody to fund it in a winter, and to rescue it. */
export const FUNDABLE = { winter: 0.6, rescue: 0.5 };

export type Books = { cash: number };
export type Climate = 'boom' | 'normal' | 'winter';
type Rival = RivalState & { books?: Books; [k: string]: any };
export type Said = '' | 'held' | 'refused' | 'short' | 'rescued' | 'shrunk';

const r2 = (n: number) => Math.round(n * 100) / 100;
/** What it earns in a month, where 1 is a month's costs. Price counts twice: a third off the price is more than half of
    what is left after making the thing. A bigger rival earns more on the same costs. */
export const earns = (price: number, str: number) => price * price * (0.7 + 0.6 * str);

/**
 * One month. `was` is the rival before its move, `mv` the move it chose (market.ts, rivalMonth). Returns the move it can
 * afford, its books afterwards, and what there is to say about it.
 */
export function month<M extends { rival: any; news: any }>(was: Rival, mv: M, climate: Climate): M & { said: Said } {
  const next: Rival = { ...mv.rival };
  let cash = was.books?.cash ?? START,
    news = mv.news,
    said: Said = '';
  if (news === 'priceCut' && cash < SHORT) {
    next.price = was.price;
    news = '';
    said = 'held';
  }
  if (news === 'raised') {
    if (climate === 'winter' && was.str < FUNDABLE.winter) {
      next.str = was.str;
      next.q = was.q;
      news = '';
      said = 'refused';
    } else cash += climate === 'boom' ? ROUND.boom : ROUND.normal;
  }
  cash += earns(next.price, next.str) - 1;
  if (cash <= 0) {
    if (climate !== 'winter' && next.str >= FUNDABLE.rescue) {
      cash = ROUND.rescue;
      next.str = r2(next.str - 0.05);
      said = 'rescued';
    } else {
      // what is left is a company it can pay for: half the strength, no discount, and a little time
      cash = SHORT;
      next.str = r2(Math.max(0.1, next.str / 2));
      next.q = r2(Math.max(0.7, next.q - 0.05));
      said = 'shrunk';
    }
    next.price = 1;
    news = '';
  } else if (cash < SHORT) {
    next.str = r2(Math.max(0.1, next.str - 0.02));
    if (next.price < 1) {
      next.price = Math.min(1, r2(next.price + 0.1));
      news = 'priceUp';
    }
    said = said || 'short';
  }
  next.books = { cash: r2(Math.min(MOST, cash)) };
  return { ...mv, rival: next, news, said };
}

/** What the founder hears about it, as market news: what happened, never what to do. '' when there is nothing new. */
export function says(said: Said, name: string, before: Books | undefined): string {
  switch (said) {
    case 'refused':
      return `${name} tried to raise a round and could not.`;
    case 'short':
      return (before?.cash ?? START) >= SHORT ? `${name} is short of money and has started letting people go.` : '';
    case 'rescued':
      return `${name} ran out of money. Its investors put in more, on hard terms.`;
    case 'shrunk':
      return `${name} ran out of money and let half its people go. It is still trading.`;
    default:
      return '';
  }
}
