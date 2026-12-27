// Holding the city is worth money, and existing investors rescue a company once per round (turf.ts earn, bailout.ts).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as Turf from '../lib/engine/turf.ts';
import * as Bail from '../lib/engine/bailout.ts';
import * as E from '../lib/engine/core.ts';
import * as ST from '../lib/engine/state.ts';
import { cashCrunch } from '../lib/engine/systems/board-and-debt.ts';
import { play } from './sim.ts';
import { turfMap, turfStrip } from '../lib/client/turf-screens.ts';

const X = E as any, C = 'Hyderabad';
const held = (you: number, them: number): any => ({ d: {}, held: Object.fromEntries(Turf.CITIES[C].map((d, i) => [d.id, i < you ? 'you' : i < you + them ? 'rival' : 'open'])) });
const grown = (() => { let o: any = null; for (const seed of [31, 23, 24, 25]) { play(seed, 'diligent', 'upi', C, 2026, 'in', undefined, { maxMi: 60, onStep: (s: any) => { if (!o && s.turf && s.goal >= 1 && !s.pending && !s.turf.b && !s.turf.due) o = structuredClone(s); } }); if (o) break; } assert.ok(o); return o; })();
const kit = { esc: (s: any) => String(s).replace(/</g, '&lt;'), money: (n: number) => '₹' + n, face: () => '' };

test('each district adds to sales, each one of theirs takes away, and nobody holds nothing', () => {
  assert.equal(Turf.earn(held(0, 0)), 1);
  assert.ok(Math.abs(Turf.earn(held(3, 1)) - 1.13) < 1e-9); assert.ok(Math.abs(Turf.earn(held(0, 8)) - 0.84) < 1e-9);
  assert.equal(Turf.earn(null), 1);
  assert.ok(Math.abs(Turf.earn(held(2, 0), [held(8, 0), held(0, 0)]) - (1 + 0.1 + 0.1)) < 1e-9, 'all the branches count for half a home');
});
test('taking a district raises this month’s sales by what the screen says', () => {
  const s = structuredClone(grown), id = Object.keys(s.turf.held).find((k) => s.turf.held[k] !== 'you')!;
  s.turf.held[id] = 'open'; X.bindView(s); const before = X.mrr(), pays = X.districtPays();
  s.turf.held[id] = 'you'; X.bindView(s); assert.ok(Math.abs(X.mrr() - before - pays) <= 2, `${X.mrr() - before} against ${pays}`);
  const v = X.turfView(); assert.equal(v.pays, X.districtPays());
  assert.match(turfMap(v, kit), new RegExp(`brings in <b>₹${v.pays} a month`)); assert.match(turfStrip({ ...v, you: 3, them: 1 }, kit), new RegExp(`\\+₹${3 * v.pays - v.takes} a month`));
});
test('the card of a bridge says its real price, and it is what is taken', () => {
  assert.equal(Bail.share(1e6, 1e8), 4); assert.equal(Bail.share(6e6, 4.5e6), 14); assert.equal(Bail.share(1e9, 1e6), 25);
  const s = structuredClone(grown), was = s.own; delete s.bailAt;
  s.pending = { k: 'event', e: { title: 'Payroll is due', text: '', c: [{ l: 'Bridge', bridge: 5e6, bridgeP: 14, t: 'x' }, { l: 'No', fx: { morale: -1 }, t: 'y' }] } };
  X.bindView(s); assert.ok(X.choicePreview(s.pending.e.c[0], s.pending).downs.some((d: string) => /14% of the company/.test(d)));
  const r = X.act(s, { type: 'ev', i: 0 }, (s.ts || 0) + 1000).state;
  assert.ok(Math.abs(r.own - was * 0.86) < 0.2, `${was} to ${r.own}`); assert.equal(r.bailAt, r.goal);
});
test('investors rescue a company once, and a new round opens the door again', () => {
  assert.equal(Bail.open({ goal: 0 }), false); assert.equal(Bail.open({ goal: 1 }), true);
  assert.equal(Bail.open({ goal: 1, bailAt: 1 }), false); assert.equal(Bail.open({ goal: 2, bailAt: 1 }), true);
  const broke = (bailAt?: number) => { const s = structuredClone(grown); Object.assign(s, { cash: 1000, ap: 0, hold: 1, crunchAt: -1e9, boardAt: 1e12, endQ: [], inbox: [], pending: null, users: 5, turf: { ...s.turf, due: undefined }, bailAt }); s.staff = { ...s.staff, eng: 6 }; X.bindView(s); cashCrunch(); return (ST.M as any).e; };
  const a = broke(), b = broke(grown.goal);
  assert.ok(a.c.some((c: any) => c.bridge && c.bridgeP >= 4)); assert.ok(!b.c.some((c: any) => c.bridge)); assert.match(b.text, /already rescued you once/); assert.ok(b.c.length >= 2, 'and there is still a choice');
});
