import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';

const T0 = 1_800_000_000_000;
const CITIES = ['Bengaluru','Mumbai','Delhi NCR','Hyderabad','Pune','Chennai','Kolkata','Ahmedabad','Jaipur','Lucknow','Kochi','Indore','Chandigarh','Coimbatore','Bhubaneswar','Nagpur'];
const mk = (city: string) => (E.newGame({ name: 'A', co: 'B', city, sector: 'saas', year: 2026, seed: 5, now: T0, demo: true, lvl: 3 } as any).state as any);

test('the campus is 14x14 and the starting buildings sit in the middle', () => {
  assert.equal(E.GW, 14);
  const s = mk('Bengaluru');
  const hq = s.b.find((b: any) => b.t === 'hq');
  assert.equal(hq.i, E.HQI);
});

test('old 10x10 saves (gv 2) move to the middle of the 14x14 grid; second city too', () => {
  const s = mk('Bengaluru');
  s.gv = 2;
  s.b = [{ t: 'hq', lvl: 1, i: 44, s: 0, up: 0 }, { t: 'sales', lvl: 1, i: 43, s: 0, up: 0 }, { t: 'hq', lvl: 1, i: 144, s: 0, up: 0 }];
  s.cities = ['Bengaluru', 'Mumbai'];
  const r = E.advance(s, T0 + 1000);
  const ids = r.state.b.map((b: any) => b.i).sort((a: number, b: number) => a - b);
  assert.deepEqual(ids, [E.HQI - 1, E.HQI, E.PLOT + E.HQI]);
  assert.equal(r.state.gv, 3);
});

test('every city: the centre stays buildable, blocked plots cannot be built on, parcels stay buyable', () => {
  for (const c of CITIES) {
    const s = mk(c); E.bindView(s);
    let blocked = 0;
    for (let i = 0; i < E.PLOT; i++) {
      const k = E.blockKind(i);
      if (k) { blocked++; assert.ok(E.ringOf(i) > 3, c + ' blocks only outer plots'); assert.equal(E.plotOpen(i), false); }
    }
    assert.ok(E.plotOpen(E.HQI), c);
    if (c !== 'Indore') assert.ok(blocked >= 6 && blocked < 70, `${c} has ${blocked} blocked plots`);
    for (const p of E.parcels(c)) assert.ok(E.landCost(c, p) > 0);
  }
});

test('building on water is refused', () => {
  const s = mk('Mumbai'); E.bindView(s);
  const i = [...Array(E.PLOT).keys()].find(k => E.blockKind(k))!;
  s.cash = 1e9;
  const r = E.act(s, { type: 'build', t: 'shield', i }, T0 + 1000);
  assert.equal(r.error, 'blocked');
});
