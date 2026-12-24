import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
import * as T from '../lib/engine/tower.ts';
import { play } from './sim.ts';

test('floors never run out, cost more each time, and repeat kinds are worth less', () => {
  let t: T.Tower = { f: [], at: 0 }, last = 0;
  for (let n = 0; n < 60; n++) {
    const p = T.plans(t, 1234);
    assert.equal(new Set(p).size, 3);
    assert.ok(!p.includes(t.f[t.f.length - 1]), 'never the kind just built');
    const c = T.floorCost(1.78e8, n);
    assert.ok(c > last); last = c;
    t = { f: [...t.f, p[n % 3]], at: 0 };
  }
  assert.equal(T.lift(t), 12);
  const lab = (n: number) => T.worth({ f: Array(n).fill('lab'), at: 0 }, 'lab');
  assert.ok(lab(2) - lab(1) < lab(1) && lab(3) - lab(2) < lab(2) - lab(1));
  for (const k of T.KINDS) assert.ok(T.FLOORS[k].pro && T.FLOORS[k].con);
  assert.ok(T.keep({ f: Array(30).fill('rent'), at: 0 }) > -0.02, 'a tower of tenants is not a money machine');
});

let saved: any = null;
play(12012, 'diligent', 'coffee', 'Bengaluru', 2026, 'in', undefined, { site: 0, hire: 0, hold: true, maxMi: 40, onStep: (s: any) => { if (s.phase === 'hq' && !s.pending && s.mi >= 30) saved = JSON.parse(JSON.stringify(s)); } });
const flagship = (cash = 5e9) => { const s = JSON.parse(JSON.stringify(saved)); s.b.find((b: any) => b.t === 'hq').lvl = 7; s.goal = Math.max(3, s.goal); s.cash = cash; s.led.bal = cash; s.fin.cur.start = cash; return s; };
const act = (s: any, a: any) => E.act(s, a, s.ts + 1000);

test('the tower opens at level 7 only', () => {
  assert.ok(saved);
  const low = flagship(); low.b.find((b: any) => b.t === 'hq').lvl = 6;
  E.bindView(low); assert.equal(E.towerInfo(), null);
  assert.ok(act(low, { type: 'floor', id: 'lab' }).error);
});

test('a floor is paid for, does its job, and the next one waits for the builders', () => {
  const s = flagship(); E.bindView(s);
  const t = E.towerInfo()!, id = t.plans[0].id, r = act(s, { type: 'floor', id }), n: any = r.state;
  assert.equal(r.error, undefined);
  assert.deepEqual(n.tower.f, [id]);
  assert.ok(s.cash - n.cash >= t.price * 0.99);
  E.bindView(n);
  assert.equal(E.towerInfo()!.wait, T.GAP);
  assert.equal((act(n, { type: 'floor', id: E.towerInfo()!.plans[0].id }).state as any).tower.f.length, 1);
});

test('five floors let every other building at home grow past level 7', () => {
  const s = flagship(); s.tower = { f: ['lab', 'care', 'line', 'deck', 'rent'], at: 0 };
  const b = s.b.find((x: any) => x.t !== 'hq' && x.i < E.PLOT && x.lvl); b.lvl = 7; delete b.up;
  s.b.forEach((x: any) => delete x.up);
  E.bindView(s);
  assert.equal(E.maxL(b.t, s.city), 8);
  const r = act(s, { type: 'upgrade', i: b.i });
  assert.ok((r.state as any).b.find((x: any) => x.i === b.i).up, String(r.error));
  const none = flagship(); E.bindView(none); assert.equal(E.maxL(b.t, none.city), 7);
});

test('a kind that is not on the table, or money that is not there, builds nothing', () => {
  const s = flagship(); E.bindView(s);
  const off = T.KINDS.find((k) => !E.towerInfo()!.plans.some((p) => p.id === k))!;
  assert.equal((act(s, { type: 'floor', id: off }).state as any).tower, undefined);
  const poor = flagship(1e6); E.bindView(poor);
  assert.equal((act(poor, { type: 'floor', id: E.towerInfo()!.plans[0].id }).state as any).tower, undefined);
});
