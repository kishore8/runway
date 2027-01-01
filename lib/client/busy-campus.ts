/*
 * A campus that gets busier as the company grows. A building with forty people in it looked like one with two. Now what
 * stands at its front follows how many work there: a scooter or two, then a row of them, a bicycle stand, and boxes by
 * the door of the works when it is close to full. More strangers walk through a company more people have heard of.
 *
 * Counts and shapes only. The shapes go into the same batch as the gardens (plazas.ts), so they add no draw calls.
 * tests/busy-campus.test.ts
 */
type Box = (dx: number, y: number, dz: number, w: number, h: number, d: number, c: number) => void;
export type Busy = { i: number; rides: number; boxes: number };
type B = { i: number; t: string; lvl: number };

/** How many work in each building: every role goes where it works (workplace.ts), and the café gets a share of everybody. */
export function peopleIn(
  staff: Record<string, number>,
  here: B[],
  at: (role: string) => B | null,
): Record<number, number> {
  const n: Record<number, number> = {};
  let all = 0;
  for (const r in staff) {
    const k = Math.max(0, Number(staff[r]) || 0),
      b = k ? at(r) : null;
    all += k;
    // two labs share the engineers; `at` only names one of them
    const same = b ? here.filter((x) => x.t === b.t && x.lvl > 0) : [];
    for (const x of same) n[x.i] = (n[x.i] || 0) + k / same.length;
  }
  for (const b of here)
    if (b.lvl > 0 && (b.t === 'cafe' || b.t === 'gym')) n[b.i] = (n[b.i] || 0) + Math.round(all / 6);
  return n;
}
/** What stands outside each. `full`: how much of the company's room for customers is in use, 0 to 1. `works`: the plot of the works. */
export function busy(here: B[], people: Record<number, number>, full: number, works?: number | null): Busy[] {
  return here
    .filter((b) => b.lvl > 0)
    .map((b) => {
      const n = people[b.i] || 0;
      return {
        i: b.i,
        rides: n < 1 ? 0 : n < 3 ? 1 : n < 6 ? 2 : n < 12 ? 3 : n < 25 ? 4 : 5,
        boxes:
          b.i === works || b.t === 'wh' ? (full > 0.95 ? 4 : full > 0.8 ? 3 : full > 0.55 ? 2 : full > 0.3 ? 1 : 0) : 0,
      };
    })
    .filter((x) => x.rides || x.boxes);
}
/** Strangers on the campus: more of them the more customers there are, fewer on a phone. */
export const strangers = (customers: number, low: boolean): number => {
  const k = Math.max(0, Math.min(6, Math.floor(Math.log10(Math.max(1, customers))) - 1));
  return low ? 1 + Math.floor(k / 2) : 3 + k;
};
const PAINT = [0xe0675a, 0x4f9fc4, 0x6fae86, 0xf0c15c, 0xb58ad0];
/** In front of one building, from its middle: its own rides at the left of the door, boxes at the right. */
export function front(b: Box, x: Busy) {
  const ink = 0x30445e;
  for (let k = 0; k < x.rides; k++) {
    const u = -1.02 + k * 0.2,
      c = PAINT[(x.i + k) % 5];
    b(u, 0.34, 1.16, 0.07, 0.13, 0.3, ink);
    b(u, 0.42, 1.12, 0.09, 0.07, 0.17, c);
    b(u, 0.48, 1.28, 0.04, 0.2, 0.04, ink);
    b(u, 0.57, 1.28, 0.15, 0.03, 0.03, 0xb5c5d0);
  }
  for (let k = 0; k < x.boxes; k++)
    b(0.06 + (k % 2) * 0.26, 0.34 + Math.floor(k / 2) * 0.2, 1.15, 0.24, 0.19, 0.24, k % 2 ? 0xe7a96a : 0xd89454);
}
