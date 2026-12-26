/*
 * A term sheet does not wait for ever.
 *
 * An investor offered a price for the company they met. Before this, the same offer stood untouched for a year: a company
 * could lose most of its sales and still sign at the old price. Now, once a month, each open offer is read again:
 *   - it runs out after a few months, and says so a month before;
 *   - if sales have fallen well below what the investor saw, the price comes down with them.
 * A price never rises on its own: that is what a counter is for.
 *
 * Pure: no state, no dice. core.ts calls it at each month's close.
 */
export type Sheet = { id: string; pre: number; amt: number; govt?: number; /** the month it came */ mi?: number; /** a year's sales when it was priced */ arr?: number; /** true once the price has been cut */ cut?: number };
export type News = { id: string; k: 'gone' | 'last' | 'cut'; pct?: number };

/** Months an offer stands. A government scheme is slower to change its mind. */
export const STANDS = 3;
export const GOVT_STANDS = 8;
/** Sales have to fall this far before anybody rewrites a price. */
export const FALL = 0.12;

export const lastMonth = (s: Sheet) => (s.mi ?? 0) + (s.govt ? GOVT_STANDS : STANDS);

/** One month's reading of the open offers. Changes the sheets it is given, and returns what the founder should hear. */
export function month(sheets: Sheet[], mi: number, arr: number): { keep: Sheet[]; news: News[] } {
  const news: News[] = [], keep: Sheet[] = [];
  for (const s of sheets) {
    /* an offer from before this rule starts counting today */
    if (s.mi == null) s.mi = mi;
    if (!s.arr) s.arr = arr;
    if (mi >= lastMonth(s)) {
      news.push({ id: s.id, k: 'gone' });
      continue;
    }
    keep.push(s);
    const now = s.arr > 0 ? arr / s.arr : 1;
    if (!s.govt && s.pre > 0 && now < 1 - FALL) {
      s.pre = Math.round(s.pre * now);
      s.amt = Math.round(s.amt * now);
      s.arr = arr;
      s.cut = 1;
      news.push({ id: s.id, k: 'cut', pct: Math.round((1 - now) * 100) });
    } else if (mi === lastMonth(s) - 1) news.push({ id: s.id, k: 'last' });
  }
  return { keep, news };
}
