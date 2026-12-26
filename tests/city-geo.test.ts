// The map of a real city (lib/client/city-geo.ts): the districts of the fight, in order, round a campus of any size.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as Geo from '../lib/client/city-geo.ts';
import { CITIES } from '../lib/engine/turf-cities.ts';

const all = Object.keys(Geo.PLACES), sizes = [9.35, 19.75, 33.1];
/** the districts as they lie round the campus, clockwise from the east */
const ring = (c: string) => { const L = Geo.layout(c)!, slot = Geo.PLACES[c].slot || [0, 1, 2, 3, 4, 5, 6, 7]; return slot.map((i) => L.sites[i]); };
test('Colaba is the southern tip of Mumbai, below Lower Parel, Dadar and Bandra', () => {
  const at = (n: string) => Geo.layout('Mumbai')!.sites.find((s) => s.n === n)!;
  const down = ['Andheri', 'Bandra', 'Dadar', 'Lower Parel', 'Colaba'].map((n) => at(n).z);
  down.forEach((z, i) => { if (i) assert.ok(z > down[i - 1], 'each one further south than the last'); });
  assert.equal(Math.max(...Geo.layout('Mumbai')!.sites.map((s) => s.z)), at('Colaba').z);
});
test('every city on the map has the same eight districts as the fight, spread round the campus', () => {
  for (const c of all) {
    const L = Geo.layout(c)!; assert.deepEqual(L.sites.map((s) => s.n), CITIES[c].map((d) => d.n), c);
    const R = ring(c); R.forEach((s, i) => { const n = R[(i + 1) % 8], gap = (((n.a - s.a) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI); assert.ok(gap > 0.55 && gap < 2.2, `${c}: ${s.n} to ${n.n} ${gap}`); });
  }
});
test('north is north: every district is roughly where it is in life', () => {
  for (const c of all) for (const s of Geo.layout(c)!.sites) {
    const P = Geo.PLACES[c], k = Math.cos((P.hq[0] * Math.PI) / 180), real = Math.atan2(-(s.at[0] - P.hq[0]), (s.at[1] - P.hq[1]) * k), off = Math.abs(Math.atan2(Math.sin(real - s.a), Math.cos(real - s.a)));
    assert.ok(off < 0.8, `${c}: ${s.n} is ${Math.round((off * 180) / Math.PI)} degrees off`);
  }
});
test('landmarks, lakes and the river stay clear of the largest campus and of each other', () => {
  for (const c of all) {
    const L = Geo.layout(c)!;
    L.sites.forEach((s, i) => { assert.ok(Geo.inside(L.cells[i], s.x, s.z), s.n); assert.equal(Geo.districtAt(L, s.x, s.z), i); assert.ok(Math.max(Math.abs(s.x), Math.abs(s.z)) - 5 > 33.1, s.n); });
    for (const l of L.lakes) { for (const [x, z] of l.p) assert.ok(Math.max(Math.abs(x), Math.abs(z)) > 34.5, `${l.n} floods the campus`); for (const s of L.sites) assert.ok(!Geo.inside(l.p, s.x, s.z) && Geo.nearLine(l.p, s.x, s.z, true) > 4, `${l.n} at ${s.n}`); }
    for (const [x, z] of L.river) assert.ok(Math.max(Math.abs(x), Math.abs(z)) > 34.5, 'the river runs through the campus'); for (const s of L.sites) if (L.river.length) assert.ok(Geo.nearLine(L.river, s.x, s.z) > 5, `the river at ${s.n}`);
  }
});
test('neighbourhoods are named inside the district they belong to, apart from each other', () => {
  for (const c of all) {
    const L = Geo.layout(c)!, want = Geo.PLACES[c].d.flatMap((d) => d.hoods.map((h) => h[0])); assert.deepEqual(L.hoods.map((h) => h.n), want, c);
    for (const h of L.hoods) { assert.ok(Geo.inside(L.cells[h.i], h.x, h.z), h.n); for (const o of L.hoods) if (o !== h) assert.ok(Math.hypot(o.x - h.x, o.z - h.z) > 5, `${h.n} on top of ${o.n}`); }
  }
  assert.equal(Geo.layout('Hyderabad')!.hoods.find((h) => h.n === 'Financial District')!.i, 4);
});
test('a campus that grows takes the houses in its way and moves nothing else', () => {
  for (const c of all) {
    const L = Geo.layout(c)!, by = sizes.map((R) => Geo.houses(L, R).homes), at = (h: Geo.House) => h.x.toFixed(2) + '|' + h.z.toFixed(2);
    for (const [j, R] of sizes.entries()) for (const h of by[j]) assert.ok(Math.max(Math.abs(h.x), Math.abs(h.z)) - h.w / 2 > R + 2, 'on the street');
    const small = new Set(by[0].map(at)); assert.ok(by[2].every((h) => small.has(at(h)))); assert.ok(by[0].length > by[2].length && by[2].length > 250 && by[0].length < 1500, `${c}: ${by.map((b) => b.length)}`);
    for (let i = 0; i < 8; i++) assert.ok(by[2].filter((h) => h.i === i).length > 12, `${c}: ${L.sites[i].n} is empty`);
  }
});
test('the ground is cut round the campus and covers the rest', () => {
  for (const c of all) for (const cell of Geo.layout(c)!.cells) for (const p of Geo.around(cell, 20)) for (const [x, z] of p) assert.ok(Math.max(Math.abs(x), Math.abs(z)) >= 20 - 1e-6);
  assert.equal(Geo.layout('Nowhere'), null); assert.equal(Geo.hasMap('toString'), false);
});
test('every name on the board can be read: none covers another, and none wanders off', () => {
  for (const c of all) for (const [b, h, tail] of [[5.8, 4.1, ''], [5.8, 4.1, ' · HQ 7'], [7.6, 5.4, '']] as [number, number, string][]) {
    const L = Geo.layout(c)!, big = L.sites.map((s) => ({ n: s.n, w: Geo.nameWidth(s.n + tail, b, 4), h: b, x: s.x, y: tail ? 15.5 : 20, z: s.z })),
      small = L.hoods.map((s) => ({ n: s.n, w: Geo.nameWidth(s.n, h, 1), h, x: s.x, y: 4, z: s.z })), out = Geo.settle(small, big);
    out.forEach((a, i) => {
      for (const o of [...big, ...out.slice(0, i)]) { const v = Geo.over(a, o); assert.ok(v.du < 0.3 || v.dv < 0.3, `${c}: ${a.n} on ${o.n}`); }
      assert.ok(Math.hypot(a.x - small[i].x, a.z - small[i].z) < 22, `${c}: ${a.n} moved ${Math.hypot(a.x - small[i].x, a.z - small[i].z).toFixed(1)}`);
    });
  }
});
test('every city on the start screen has its own map, and those by the sea have a coast that leaves their districts dry', () => {
  for (const c of ['Bengaluru', 'Mumbai', 'Delhi NCR', 'Hyderabad', 'Pune', 'Chennai']) assert.ok(Geo.hasMap(c), c);
  for (const c of all) {
    const L = Geo.layout(c)!; assert.equal(L.sea.length > 0, ['Mumbai', 'Chennai'].includes(c), c); if (!L.sea.length) continue;
    for (const s of [...L.sites.map((o) => ({ ...o, need: 7 })), ...L.hoods.map((o) => ({ ...o, need: 1.9 }))]) assert.ok(!Geo.inside(L.sea, s.x, s.z) && Geo.nearLine(L.sea, s.x, s.z, true) > s.need, `${c}: ${s.n} is in the water`);
    for (const h of Geo.houses(L, 9.35).homes) assert.ok(!Geo.inside(L.sea, h.x, h.z), `${c}: a house in the water`);
    for (const [x, z] of L.sea) assert.ok(Math.max(Math.abs(x), Math.abs(z)) > 37, `${c}: the sea is on the campus`);
  }
});
test('the whole city fits on every screen, a tall phone too', () => {
  for (const aspect of [0.46, 0.56, 0.75, 1, 1.6, 2.2]) for (const c of all) {
    const across = Geo.standBack(aspect) * Math.tan((19 * Math.PI) / 180) * aspect, half = Math.max(...Geo.layout(c)!.rim.map(([x, z]) => Math.abs(x * Math.cos(Geo.VIEW.yaw) - z * Math.sin(Geo.VIEW.yaw))));
    assert.ok(across > half - 3, `${c} at ${aspect}: sees ${across.toFixed(0)} of ${half.toFixed(0)}`);
  }
});
