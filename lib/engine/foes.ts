/*
 * Rivals who are other players' companies.
 *
 * Whoever fights over a city leaves a copy of how they fight on the server: what the company is good at and which plays
 * its founder reaches for. That copy can turn up as the rival in somebody else's city and fight by itself, whether or
 * not its owner is online. The owner hears about it the next time they play, and can take the district back.
 *
 * Bots fill every gap: with no copy of the same trade and about the same strength, the rival is an invented one.
 *
 * What a copy can do to its owner's company is small and fixed here: one district slips, at most once a day, and never
 * straight to the rival. A saved company is never lost to somebody else's game.
 *
 * Pure rules. Finding the copies is lib/game/foes.ts; using them is systems/turf-war.ts.
 */
import type { Focus, Move, Play, Strength } from './turf.ts';
import { cleanLean, type Lean } from './answers.ts';
export type Copy = {
  /** the other company's id: for the server only, never sent to a browser */
  id: string;
  co: string;
  city: string;
  s: Strength;
  str: number;
  /** the plays its founder used lately, most used first */
  plays: Play[];
  /** what it sells, and what its founder has been deciding for half a year (answers.ts) */
  sector?: string;
  lean?: Lean;
  /** it beat you: it comes first, and the game says so */
  revenge?: 1;
};
export type Foe = { n: string; str: number; real?: { id: string; s: Strength; moves: Move[]; lean?: Lean } };

const FOCUS: Focus[] = ['price', 'service', 'product', 'name'];
const PLAYS: Play[] = ['match', 'serve', 'loud', 'build', 'hold'];
const cl = (v: any, a: number, b: number) => Math.max(a, Math.min(b, Number(v) || 0));
/** Seen from the other side, a founder's favourite play is the rival's favourite move. */
export const AS_MOVE: Record<Play, Move> = { match: 'cut', serve: 'poach', loud: 'blitz', build: 'doubt', hold: 'doubt' };

/** A company name written by a stranger: letters, digits and a little punctuation, one line, not too long. */
export const cleanName = (v: any) =>
  String(v ?? '')
    .normalize('NFC')
    .replace(/[^\p{L}\p{M}\p{N} .&'’-]/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 22)
    .trim();
/** What a copy is made of; null when it is not fit to meet anybody. */
export function clean(x: any): Copy | null {
  const co = cleanName(x?.co);
  if (co.length < 2 || typeof x?.id !== 'string' || !x.id) return null;
  const s = Object.fromEntries(FOCUS.map((f) => [f, Math.round(cl(x.s?.[f], 0, 100))])) as Strength;
  return { id: x.id, co, city: String(x.city || ''), s, str: strengthOf(s, 0, x.str), plays: (Array.isArray(x.plays) ? x.plays : []).filter((p: any) => PLAYS.includes(p)).slice(0, 5), ...(typeof x.sector === 'string' ? { sector: x.sector.slice(0, 20) } : {}), ...(x.lean ? { lean: cleanLean(x.lean) } : {}), ...(x.revenge ? { revenge: 1 as const } : {}) };
}
/** One number for how dangerous a company is, never so weak that it is a gift or so strong that it is hopeless. */
export const strengthOf = (s: Strength, crowns = 0, known?: number) =>
  Math.round(cl(known || ((s.price + s.service + s.product + s.name) / 400) * 0.85 + Math.min(4, crowns) * 0.05, 0.3, 0.8) * 100) / 100;
export const favourites = (used: Play[]): Play[] => {
  const n: Partial<Record<Play, number>> = {};
  for (const p of used) n[p] = (n[p] || 0) + 1;
  return (Object.keys(n) as Play[]).sort((a, b) => n[b]! - n[a]!);
};
/** The fairest match: revenge first, then the same trade, then the same city, then the closest strength. */
export function pick(list: Copy[] | null | undefined, city: string, mine: number, taken: string[], sector?: string): Copy | null {
  const free = (list || []).filter((c) => !taken.includes(c.co));
  return free.sort((a, b) => (b.revenge || 0) - (a.revenge || 0) || (sector ? Number(b.sector === sector) - Number(a.sector === sector) : 0) || Number(b.city === city) - Number(a.city === city) || Math.abs(a.str - mine) - Math.abs(b.str - mine))[0] || null;
}
export const asFoe = (c: Copy): Foe => ({ n: c.co, str: c.str, real: { id: c.id, s: c.s, moves: [...new Set(c.plays.map((p) => AS_MOVE[p]))], ...(c.lean ? { lean: c.lean } : {}) } });
/** How hard it is to beat over one thing: half its general strength, half how good it truly is at that. */
export const mightAt = (f: Foe, focus: Focus) => cl(f.real ? f.str * 0.5 + (f.real.s[focus] / 100) * 0.5 : f.str, 0, 1);

/* ---- what the owner of a copy hears ---- */
/** How far a district slips when somebody beats your copy there. It never falls to the rival by itself. */
export const SLIP = 14, FLOOR = 45;
export type Report = { co: string; city: string; id: string; won: boolean };
/** Only a real contest is worth a line in somebody else's inbox: the same district is not reported twice in one batch. */
export const worth = (list: Report[]) => list.filter((r, i) => list.findIndex((x) => x.id === r.id && x.city === r.city && x.won === r.won) === i).slice(0, 5);
