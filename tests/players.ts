/*
 * Does reading the company pay? The same companies, run the same way (hiring, building, raising), answered by four people:
 *
 *   reader   works out from the company's own figures what it needs today, and weighs what each card names by that
 *   greedy   taps the option with the most gains on it
 *   random   taps anything
 *
 * A game worth playing puts them in that order. Every player sees only what the card shows since 27 December 2026: which things
 * an option is for and against, its price, and that a gamble is a gamble. No sizes, no chances, no "what matters most now".
 *
 * Run: npm run players [companies] [months]
 */
import '../lib/engine/content.ts';
import * as E0 from '../lib/engine/core.ts';
import { play, type Picker } from './sim.ts';
const E = E0 as any;

/** What a player makes of a gamble when the card gives no chance. */
const EVEN = 0.5;
/* the card names a thing and never says how much of it (lib/client/stakes.ts) */
const size = (t: string) => (/[↑↓]/.test(t) ? 1 : 0);
const shown = (c: any, cs: any[], m?: any) => {
  let p: any = null, side: any = { pro: '', con: '' };
  try { p = E.choicePreview(c, m); side = E.choiceSides(c, cs, m); } catch { /* a card with nothing to show */ }
  return { ups: (p?.ups || []) as string[], downs: (p?.downs || []) as string[], spend: p?.spend || 0, later: !!p?.later, moves: p?.moves || null, side };
};
const count = (l: string[]) => l.reduce((a, t) => a + Math.max(1, size(t)), 0);
const best = (allowed: number[], score: (j: number) => number) => allowed.slice().sort((a, b) => score(b) - score(a) || a - b)[0];

export const greedy: Picker = (cs, allowed, _s, m) => best(allowed, (j) => { const v = shown(cs[j], cs, m); return count(v.ups) + (v.side.pro ? 0.5 : 0) - 0.6 * count(v.downs); });

let R = 1;
const rnd = () => (R = (R * 48271) % 2147483647) / 2147483647;
export const random: Picker = (_c, allowed) => allowed[Math.floor(rnd() * allowed.length)];

/** What one more point of each thing is worth to this company today. */
function needs(s: any) {
  const runway = Math.min(24, E.runwayM()), full = s.phase === 'hq' ? s.users / Math.max(1, E.cap()) : 0, support = s.phase === 'hq' ? E.supCov() : 1;
  /* the card no longer says what matters most: runway, morale, support and room are on the Company page for a reader to read */
  const f = s.phase === 'hq' ? E.focusInfo()?.k : '', up = (k: string) => (f === k ? 3 : 1);
  return {
    runway,
    morale: up('team') * (s.morale < 35 ? 3 : s.morale < 55 ? 1.7 : s.morale < 75 ? 0.8 : 0.3),
    hype: up('name') * (s.hype < 25 ? 1.6 : s.hype < 55 ? 1 : 0.4),
    customers: (f === 'growth' ? 2 : f === 'service' || f === 'room' ? -0.6 : 1) * (full > 0.95 || support < 0.6 ? 0.3 : runway < 6 ? 2 : 1.4),
    cash: (f === 'cash' ? 2 : f === 'growth' ? 0.5 : 1) * (runway < 4 ? 3 : runway < 9 ? 1.5 : 0.7),
  };
}
export type Taste = { customers: number; mood: number; cash: number };
export const readerOf = (k: Taste): Picker => (cs, allowed, s, m) => {
  const w = needs(s), cash = Math.max(1, s.cash);
  const side = (lines: string[], sign: number) => lines.reduce((a, t) => {
    const n = Math.max(1, size(t));
    const v = /^morale/.test(t) ? k.mood * w.morale * n : /^hype/.test(t) ? k.mood * w.hype * n : /stake/.test(t) ? 1.5 * n : /comes in/.test(t) ? w.cash * 1.5 : /running costs|salar/.test(t) ? 1.2 : /lose their jobs/.test(t) ? 2 * w.morale : size(t) ? k.customers * w.customers * n : 0.9;
    return a + sign * v;
  }, 0);
  return best(allowed, (j) => {
    const c = cs[j], v = shown(c, cs, m), spend = (v.spend / cash) * k.cash * w.cash;
    let odds = 1; if (c.odds) { try { odds = EVEN; } catch { odds = c.odds; } }
    return c.odds ? odds * side(v.ups, 1) + (1 - odds) * side(v.downs, -1) - spend * 0.8 : side(v.ups, 1) + side(v.downs, -1) - spend - (v.later ? 0.8 : 0);
  });
};
/* A careful player sees the same gains as the greedy one, and reads two things more: what the card says matters most right now, and
   whether the bill hurts. Weights: how much each of those counts against one arrow. */
export const carefulOf = (w: { focus: number; bill: number; down: number }): Picker => (cs, allowed, s, m) => {
  const k = s.phase === 'hq' ? E.focusInfo()?.k : null, runway = E.runwayM();
  return best(allowed, (j) => {
    const c = cs[j], v = shown(c, cs, m), p = c.odds ? EVEN : 1, q = c.odds ? 1 - p : 1;
    const pts = (re: RegExp) => p * v.ups.filter((t) => re.test(t)).reduce((a, t) => a + Math.max(1, size(t)), 0) - q * v.downs.filter((t) => re.test(t)).reduce((a, t) => a + Math.max(1, size(t)), 0);
    const who = /^(customers|users|a few|more|many)/, share = v.spend / Math.max(1, s.cash);
    const about = k === 'cash' ? 1.5 * pts(/cash|comes in/) - share * 20 * q - pts(/running costs/) : k === 'team' ? pts(/^morale/) : k === 'service' ? pts(/operations|support/) * 1.5 + pts(/^morale/) * 0.4 - Math.max(0, pts(who)) * 0.7
      : k === 'room' ? -share * 12 - Math.max(0, pts(who)) * 0.5 : k === 'name' ? pts(/^hype/) : k === 'growth' ? pts(who) + pts(/^hype/) * 0.25 + pts(/revenue/) : 0;
    return count(v.ups) * p + (v.side.pro ? 0.5 : 0) - w.down * (count(v.downs) * q + (v.side.con ? 0.4 : 0)) + w.focus * about - w.bill * Math.max(0, share - 0.1) * 10 * (runway < 9 ? 2 : 1) * q;
  });
};
export const reader = carefulOf({ focus: 1.2, bill: 0.6, down: 0.8 });
export const PLAYERS: Record<string, Picker> = { reader, greedy, random };

export type Result = { form?: number; on?: Record<string, number>; who: string; n: number; end: string; grade: string; arr: number; mi: number };
export function run(who: string, n: number, maxMi = 96): Result {
  const secs = E.SECTORS.filter((s: any) => !s.hidden);
  R = 7919 + n;
  let arr = 0, last = -1; const form: number[] = [], on: Record<string, number> = {};
  const r: any = play(52000 + n, 'diligent', secs[n % secs.length].id, E.CITIES[n % 6], 2026, 'in', undefined, { site: n % 3, hire: n % 2, hold: true, maxMi, pick: PLAYERS[who], onStep: (s: any) => { arr = Math.max(arr, E.arr()); if (s.phase === 'hq' && s.mi !== last) { last = s.mi; form.push(s.form?.v || 0); if (s.focus) on[s.focus.k] = (on[s.focus.k] || 0) + 1; } } });
  E.bindView(r.state);
  let g: any = null; try { g = E.endGrade(); } catch { /* still running */ }
  return { form: Math.round((form.reduce((a, b) => a + b, 0) / Math.max(1, form.length)) * 100) / 100, on, who, n, end: r.state.end || r.state.phase, grade: g?.g || '-', arr, mi: r.state.mi };
}
export function table(rows: Result[]): string[] {
  /* the same company answered both ways: medians swing with luck, so this is the line to trust */
  const by = (w: string) => new Map(rows.filter((r) => r.who === w).map((r) => [r.n, r]));
  const duel = (a: string, b: string) => { const A = by(a), B = by(b), k = [...A.keys()].filter((n) => B.has(n)); return `${a} ahead of ${b} in ${k.filter((n) => A.get(n)!.arr > B.get(n)!.arr).length} of ${k.length}`; };
  return [...Object.keys(PLAYERS).filter((w) => rows.some((r) => r.who === w)).map((w) => {
    const l = rows.filter((r) => r.who === w), arr = l.map((r) => r.arr).sort((a, b) => a - b), lost = l.filter((r) => ['broke', 'burnout', 'ousted'].includes(r.end)).length;
    return `${w.padEnd(8)} ${l.length} companies · S or A ${l.filter((r) => 'SA'.includes(r.grade)).length} · lost ${lost} · best yearly revenue, median ₹${(arr[arr.length >> 1] / 1e7).toFixed(0)}Cr`;
  }), duel('reader', 'greedy'), duel('greedy', 'random'), duel('reader', 'random')];
}
if (process.argv[1]?.endsWith('players.ts')) {
  const N = Number(process.argv[2] || 24), M = Number(process.argv[3] || 96), from = Number(process.argv[4] || 0), rows: Result[] = [];
  for (let n = from; n < from + N; n++) for (const w of Object.keys(PLAYERS)) { const r = run(w, n, M); rows.push(r); console.log(JSON.stringify(r)); }
  console.log(table(rows).join('\n'));
}
