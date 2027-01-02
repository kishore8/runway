/*
 * Why morale moved this month.
 *
 * Every change is written down with what caused it, and the month closes on one page: where it began, each cause, where
 * it ended. The lines always add up to the change shown. What has no line of its own (the slow pull of the workplace, a
 * small rule somewhere) is the last line, so nothing is missing and nothing is hidden.
 *
 * Pure: no state, no dice. core.ts keeps the book in the save as `mb`.
 */
export type Line = [why: string, by: number];
export type Page = { from: number; to: number; l: Line[] };
export type Book = { m0: number; l: Line[]; last?: Page };

/** One change, from `before` to `after`, and what caused it. The same cause twice in a month is one line. */
export function write(b: Book | undefined, before: number, after: number, why: string): Book | undefined {
  const by = after - before;
  if (!by || !why) return b;
  const book = b || { m0: before, l: [] }, at = book.l.find((x) => x[0] === why);
  if (at) at[1] += by;
  else book.l.push([why, by]);
  return book;
}
/** The most causes named on a page; the smallest of the rest go into the last line. */
export const LINES = 6;
/** The month closes: the page is made, and the next month begins where this one ended. `drag` says what holds morale down
    day to day, and is only said of a month in which the last line took something away. */
export function close(b: Book | undefined, now: number, rest: string, drag = ''): Book {
  const from = Math.round(b ? b.m0 : now), to = Math.round(now);
  const l = (b?.l || []).map(([w, v]): Line => [w, Math.round(v)]).filter((x) => x[1]).sort((x, y) => Math.abs(y[1]) - Math.abs(x[1])).slice(0, LINES);
  const left = to - from - l.reduce((n, x) => n + x[1], 0);
  if (left) l.push([left < 0 && drag ? `${rest}: ${drag}` : rest, left]);
  return { m0: now, l: [], last: { from, to, l } };
}
