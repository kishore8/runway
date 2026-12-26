import test from 'node:test';
import assert from 'node:assert/strict';
import { turfTap } from './turf-tap.ts';
import * as E from '../lib/engine/core.ts';

const T0 = 1_800_000_000_000;
function run(country: string | undefined, city: string, pick: number, months: number, seed = 9) {
  let s: any = E.newGame({ name: 'Asha Rao', co: 'PalBhar', city, sector: 'saas', year: 2026, seed, now: T0, demo: true, lvl: 3, country } as any).state;
  let now = T0; s.cash = 5e9; s.goal = 2;
  // a sensibly run company: a product team, support and a marketing budget, so it grows and story arcs unlock
  s.staff = { ...(s.staff || {}), eng: 6, sup: 3, rep: 2, mkt: 2 }; s.lev = { price: 1, disc: 0, budget: 3_000_000, mix: [40, 30, 30] };
  const seen: any[] = [];
  const settle = () => { for (let k = 0; k < 8 && s.pending; k++) { const p = s.pending; if (p.k === 'event' && p.e.arc) seen.push({ id: p.e.title, arc: p.e.arc, lines: p.e.lines, n: p.e.c.length }); s = E.act(s, p.k === 'turf' ? turfTap(s) : p.k === 'scene' && p.choices ? { type: 'scene', i: 0 } : p.k === 'event' ? { type: 'ev', i: ((ok: number[]) => ok[Math.min(pick, ok.length - 1)])(p.e.c.map((c: any, i: number) => (c.sell ? -1 : i)).filter((i: number) => i >= 0)) } : p.k === 'qtr' ? { type: 'guide', i: 1 } : p.k === 'succ' ? { type: 'succeed', k: 1 } : { type: 'dismiss' }, now).state; } };
  for (let t = 0; t < months * 120 && s.phase === 'hq'; t += 5) { now += 5000; settle(); s = E.advance(s, now).state; }
  return { s, seen };
}

test('story arcs appear in the campus, with dialogue, and later parts follow earlier choices', () => {
  // two seeds, so the check does not hang on how many arcs one game happens to draw
  const a = run(undefined, 'Mumbai', 0, 90, 9), b = run(undefined, 'Mumbai', 0, 90, 2), { s } = a, seen = [...a.seen, ...b.seen];
  assert.ok(seen.length >= 4, `saw ${seen.length} arc events`); // about one event every month or two, a third of them story arcs
  assert.ok(seen.every((e) => e.arc.step >= 1 && e.arc.step <= e.arc.of && e.n >= 1));
  assert.ok(seen.some((e) => e.lines && e.lines.length), 'cast lines');
  assert.ok(seen.some((e) => e.arc.step >= 2), 'a follow-up part arrived: ' + seen.map((e) => e.arc.name + e.arc.step).join(','));
  for (const k of Object.keys(s.flags).filter((k) => ['whale', 'leak', 'jerk', 'fake', 'viral', 'home', 'acqui', 'outage'].includes(k))) assert.equal(typeof s.flags[k + 'At'], 'number', 'flag time for ' + k);
  // an arc step never repeats
  const ids = s.arcSeen as string[];
  assert.equal(new Set(ids).size, ids.length);
});

test('story arcs read as local in other countries', () => {
  // a few runs, so the check does not hang on how many arcs one seed happens to draw
  const seen = [1, 2, 3, 9].flatMap((seed) => run('us', 'Austin', 1, 50, seed).seen);
  assert.ok(seen.length >= 4, `saw ${seen.length} arc events`);
  const txt = JSON.stringify(seen);
  assert.doesNotMatch(txt, /₹|lakh|crore|India/);
});
