import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';

const T0 = 1_800_000_000_000;
const CITIES = ['Bengaluru','Mumbai','Delhi NCR','Hyderabad','Pune','Chennai','Kolkata','Ahmedabad','Jaipur','Lucknow','Kochi','Indore','Chandigarh','Coimbatore','Bhubaneswar','Nagpur'];
const mk = (city: string) => (E.newGame({ name: 'A', co: 'B', city, sector: 'saas', year: 2026, seed: 5, now: T0, demo: true, lvl: 3 } as any).state as any);

test('the campus is 24x24 and the starting buildings sit in the middle', () => {
  assert.equal(E.GW, 24);
  const s = mk('Bengaluru');
  const hq = s.b.find((b: any) => b.t === 'hq');
  assert.equal(hq.i, E.HQI);
});

test('old 10x10 saves (gv 2) move to the middle of the campus grid; second city too', () => {
  const s = mk('Bengaluru');
  s.gv = 2;
  s.b = [{ t: 'hq', lvl: 1, i: 44, s: 0, up: 0 }, { t: 'sales', lvl: 1, i: 43, s: 0, up: 0 }, { t: 'hq', lvl: 1, i: 144, s: 0, up: 0 }];
  s.cities = ['Bengaluru', 'Mumbai'];
  const r = E.advance(s, T0 + 1000);
  const ids = r.state.b.map((b: any) => b.i).sort((a: number, b: number) => a - b);
  assert.deepEqual(ids, [E.HQI - 1, E.HQI, E.PLOT + E.HQI]);
  assert.equal(r.state.gv, 4);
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
    if (c !== 'Indore') assert.ok(blocked >= 6 && blocked < 200, `${c} has ${blocked} blocked plots`); // water and hills at the far edges of the 24x24 grid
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

test('14x14 saves (gv 3) move to the middle of the 24x24 grid: buildings and bought land stay where they were', () => {
  const s = mk('Bengaluru');
  s.gv = 3;
  // old 14x14 indices: HQ at (6,6), a building at (6,5), a branch HQ in the second city
  s.b = [{ t: 'hq', lvl: 2, i: 6 * 14 + 6, s: 0, up: 0 }, { t: 'sales', lvl: 1, i: 6 * 14 + 5, s: 0, up: 0 }, { t: 'hq', lvl: 1, i: 196 + 6 * 14 + 6, s: 0, up: 0 }];
  s.cities = ['Bengaluru', 'Mumbai'];
  s.land = { Bengaluru: ['3N'], Mumbai: [] };
  const r = E.advance(s, T0 + 1000);
  const ids = r.state.b.map((b: any) => b.i).sort((a: number, b: number) => a - b);
  assert.deepEqual(ids, [E.HQI - 1, E.HQI, E.PLOT + E.HQI]);
  assert.equal(r.state.gv, 4);
  assert.deepEqual(r.state.land.Bengaluru, ['3N'], 'land keeps its ring name');
  E.bindView(r.state);
  assert.equal(E.landRing('Bengaluru'), 3);
});

test('land can grow ring by ring well past the old 14x14 edge', () => {
  const s = mk('Bengaluru'); E.bindView(s);
  const rings = new Set(E.parcels('Bengaluru').map((p: string) => parseInt(p, 10)));
  assert.ok(Math.max(...rings) >= 10, 'rings up to at least 10');
});
