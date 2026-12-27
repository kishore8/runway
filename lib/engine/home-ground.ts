/*
 * The first streets.
 *
 * The fight for the city used to begin with the second floor of a headquarters, more than two years in. It begins in the
 * garage now, from the first month, in the district outside the door. While nobody else wants it, customers make it yours a
 * little at a time. When the rival is met it wants the same streets, and how the founder spends each month (race.ts) decides
 * who gets them. Win one and the next opens, up to three. On the day the campus opens they come along (turf.ts).
 *
 * Every district is two shares of 100: yours and theirs. The rest belongs to nobody yet.
 *
 * Pure rules: systems/race.ts reads the company and applies them.
 */
import type { Side } from './turf.ts';
export type Street = { id: string; you: number; them: number; side: Side };
export type Home = { l: Street[]; /** the one being fought over */ at: number; /** what the last month changed, for the page */ last?: { id: string; you: number; to?: Side; opened?: string } };

/** Held from this share, and let go again only below the second. */
export const HOLD = 50, SLIP = 42, MOST = 3;
/** What a held district does to the number of customers each month, in percent. */
export const PAYS = 2.5, TAKES = 1.5;
const cl = (v: number, a = 0, b = 100) => Math.max(a, Math.min(b, Math.round(v * 10) / 10));
const settle = (s: Street) => {
  /* two shares of the same streets: what one gains past the whole, the other loses */
  if (s.you + s.them > 100) s.them = cl(100 - s.you);
  const was = s.side;
  s.side = s.you >= HOLD || (was === 'you' && s.you > SLIP) ? 'you' : s.them >= HOLD || (was === 'rival' && s.them > SLIP) ? 'rival' : 'open';
  return was !== s.side ? s.side : undefined;
};
export const open = (first: string): Home => ({ l: [{ id: first, you: 6, them: 0, side: 'open' }], at: 0 });
export const count = (h: Home | null | undefined, s: Side) => (h?.l || []).filter((x) => x.side === s).length;
/** Customers gained or lost each month because of who holds what, in percent. */
export const pull = (h: Home | null | undefined) => count(h, 'you') * PAYS - count(h, 'rival') * TAKES;

/** A month nobody contested: customers bring their neighbours. `growth` is this month's, as a fraction. */
export function alone(h: Home, growth: number) {
  const s = h.l[h.at];
  s.you = cl(s.you + 5 + Math.max(0, Math.min(9, growth * 30)));
  const to = settle(s);
  h.last = { id: s.id, you: s.you, ...(to ? { to } : {}) };
}
/** The rival arrives: it has been working on the next street along, and now it is on this one. */
export function met(h: Home) {
  const s = h.l[h.at];
  if (!s.them) s.them = cl(Math.max(14, s.you * 0.7), 0, 100 - s.you);
}
/** One contested month. `won` is null for a month given to rest. `next` names the districts of the city in order. */
export function fought(h: Home, won: boolean | null, next: string[]): void {
  const s = h.l[h.at];
  if (won) { s.you = cl(s.you + 13); s.them = cl(s.them - 7); }
  else if (won === false) { s.you = cl(s.you - 5); s.them = cl(s.them + 10); }
  else { s.you = cl(s.you - 1); s.them = cl(s.them + 6); }
  /* they never stop working on the others */
  for (const o of h.l) if (o !== s) { o.them = cl(o.them + 1.5); if (o.you + o.them > 100) o.you = cl(100 - o.them); settle(o); }
  const to = settle(s);
  h.last = { id: s.id, you: s.you, ...(to ? { to } : {}) };
  /* a street won opens the next one along */
  if (to === 'you' && h.l.length < MOST) {
    const id = next.find((x) => !h.l.some((y) => y.id === x));
    if (id) { h.l.push({ id, you: 14, them: 30, side: 'open' }); h.last.opened = id; }
  }
  aim(h);
}
/** They come where nobody has won yet, and otherwise where you are thinnest. */
export function aim(h: Home) {
  const open = h.l.findIndex((x) => x.side === 'open');
  h.at = open >= 0 ? open : h.l.reduce((m, x, i) => (x.you - x.them < h.l[m].you - h.l[m].them ? i : m), 0);
}
/** The same district on the campus, where one number says it all: 0 all theirs, 100 all yours. */
export const carry = (s: Street) => Math.max(20, Math.min(82, Math.round(50 + (s.you - s.them) * 0.45)));
