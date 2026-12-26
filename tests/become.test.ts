import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as B from '../lib/engine/become.ts';
import * as Turf from '../lib/engine/turf.ts';
import * as E from '../lib/engine/core.ts';
import { play } from './sim.ts';

const C = 'Bengaluru', T = E.SECTORS.map((s: any) => s.id);
test('every trade has three futures of its own, each with a price', () => {
  for (const t of T) { const w = B.PATH_IDS.map((p) => B.wordsFor(t, p)); assert.equal(new Set(w.map((x) => x.n)).size, 3, t); assert.equal(new Set(w.map((x) => x.giant)).size, 3); }
  for (const p of Object.values(B.PATHS)) assert.ok(p.con && (p.run > 0 || p.lose > 1 || p.win < 1));
  for (const m of Object.values(B.MARKS)) assert.ok(m.con.length > 10);
  assert.deepEqual(new Set(Object.values(B.MARKS).map((m) => m.f)).size, 4, 'one landmark for each thing a district can want');
});
test('a landmark helps only while its district is held, and less in other cities', () => {
  const b: B.Become = { p: 'deep', at: 1, d: 'a', lvl: 1, marks: { stadium: { d: 'x', left: 0, paid: 1 }, school: { d: 'y', left: 3, paid: 1 } } };
  const none = B.bonus({ ...b, marks: {} }, {}, true).name;
  assert.equal(B.bonus(b, { x: 'you' }, true).name - none, B.LIFT);
  assert.ok(B.bonus(b, { x: 'you' }, false).name - none < B.LIFT / 2);
  assert.equal(B.bonus(b, { x: 'rival' }, true).name, none); assert.equal(B.bonus(b, { x: 'open' }, true).name, none);
  assert.equal(B.bonus(b, { x: 'you', y: 'you' }, true).product, 0, 'one still being built helps nobody');
});
test('no path pays more than the others whatever happens in the city', () => {
  const net = (p: B.Path, you: number, them: number) => { const m = B.monthly({ p, at: 0, d: '', lvl: 1, marks: {} }, you, them); return m.pay - m.keep; };
  assert.ok(net('deep', 8, 0) > net('rails', 8, 0)); assert.ok(net('rails', 1, 6) > net('deep', 1, 6)); assert.ok(net('wide', 5, 2) < 0);
});

let grown: any = null;
play(9001, 'diligent', 'upi', C, 2026, 'in', undefined, { maxMi: 40, onStep: (s: any) => { if (!grown && s.phase === 'hq' && s.mi >= 32 && !s.pending) grown = structuredClone(s); } });
const go = (s: any, a: any, dt = 500) => (E as any).act(s, a, s.ts + dt);
const quiet = (s: any) => { s = structuredClone(s); s.pending = null; s.pendingEv = null; s.endQ = []; return s; };
/* the fight has begun, two showdowns are won, and every district is held */
function winner() {
  let s = quiet(grown); s.hold = 1; delete s.turf; delete s.fronts; Object.assign(s.b.find((b: any) => b.t === 'hq'), { lvl: 7, up: 0 }); s.cash = 5e9;
  s = quiet(go(s, { type: 'endMonth' }).state); assert.ok(s.turf);
  Object.assign(s.turf, { wins: 2, beat: 2, at: s.mi + 40 }); for (const d of Object.keys(s.turf.d)) { s.turf.d[d] = 90; s.turf.held[d] = 'you'; }
  return s;
}
const month = (s: any) => { s = quiet(s); s.cash = Math.max(s.cash, 5e9); if (s.turf) { s.turf.at = s.mi + 40; delete s.turf.due; } s.rival.str = Math.min(s.rival.str, 0.9); const r = go(s, { type: 'endMonth' }, 1000); assert.ok(!r.error, r.error); return r.state; };

test('it asks once, "not yet" can be taken back, and the choice is for good', () => {
  let s = winner(); s = (E as any).advance(s, s.ts + 2500).state;
  assert.equal(s.pending?.k, 'become');
  const later = go(s, { type: 'become', id: 'later' }).state; assert.ok(!later.be); assert.notEqual((E as any).advance(later, later.ts + 2500).state.pending?.k, 'become');
  const a = go(quiet(later), { type: 'become', id: 'wide' }); assert.ok(!a.error, a.error); assert.equal(a.state.be.p, 'wide');
  const b = go(quiet(a.state), { type: 'become', id: 'deep' }); assert.equal(b.state.be.p, 'wide');
});
test('landmarks: one at a time, only where you hold, and the rival comes for the site', () => {
  let s = go(winner(), { type: 'become', id: 'deep' }).state; s = quiet(s);
  const ids = Turf.CITIES[C].map((d) => d.id); s.turf.held[ids[2]] = 'rival'; s.turf.d[ids[2]] = 10;
  assert.ok(go(s, { type: 'become', id: 'metro', i: 2 }).error);
  assert.ok(go(s, { type: 'become', id: 'metro' }).error); assert.ok(go(s, { type: 'become', id: 'castle', i: 1 }).error);
  const r = go(s, { type: 'become', id: 'metro', i: 1 }); assert.ok(!r.error, r.error);
  assert.ok(r.state.cash < s.cash); assert.equal(r.state.turf.next, ids[1]); assert.equal(r.state.be.marks.metro.left, B.MONTHS);
  assert.ok(go(quiet(r.state), { type: 'become', id: 'school', i: 3 }).error, 'one at a time');
  const lost = quiet(r.state); lost.turf.held[ids[1]] = 'rival'; lost.turf.d[ids[1]] = 5;
  assert.equal(month(lost).be.marks.metro.left, B.MONTHS, 'work stops while the rival holds it');
  assert.equal(month(r.state).be.marks.metro.left, B.MONTHS - 1);
  const poor = quiet(s); poor.cash = 1000; assert.ok(go(poor, { type: 'become', id: 'metro', i: 1 }).error);
});
test('the whole road: four landmarks, the house, the giant, and the ending', () => {
  let s = quiet(go(winner(), { type: 'become', id: 'rails' }).state), guard = 0;
  while (!s.be.done && s.phase === 'hq' && guard++ < 90) {
    for (const d of Object.keys(s.turf.d)) { s.turf.d[d] = 95; s.turf.held[d] = 'you'; }
    if (!s.be.giant) s.turf.beat = 0; else s.turf.beat = 3;
    s = quiet(s); s.cash = 5e10; E.bindView(s); const v = (E as any).becomeView();
    if (v.houseReady) s = go(s, { type: 'become', id: 'house' }).state;
    const m = v.marks.find((x: any) => !x.d && !x.bar); if (m) { s = quiet(s); s = go(s, { type: 'become', id: m.id, i: v.free[0].i }).state; }
    s = month(s);
  }
  assert.ok(s.be.done, `not finished: ${JSON.stringify(s.be)} ${s.phase}`);
  assert.equal(s.be.lvl, 3); assert.equal(s.be.giant, B.wordsFor('upi', 'rails').giant); assert.notEqual(s.rival.n, s.be.giant); assert.ok(!s.rival.giant);
  E.bindView(s); assert.equal((E as any).becomeView().done, true);
  assert.equal(s.phase, 'hq', 'the game goes on');
});
