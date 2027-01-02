// Where a company begins (systems/race.ts, lib/engine/turf.ts, lib/client/city-geo.ts): one of three parts of the city, the campus stands
// in it, and the city opens from there.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
import '../lib/engine/content.ts';
import * as Turf from '../lib/engine/turf.ts';
import * as Geo from '../lib/client/city-geo.ts';
import { Action } from '../lib/game/action-schema.ts';
const X = E as any, T0 = 1_800_000_000_000, CITIES = Object.keys(Turf.CITIES);
const born = (seed: number, sector = 'coffee', city = 'Hyderabad'): any => { const s = E.newGame({ name: 'Asha', co: 'Works', city, sector, year: 2026, seed, now: T0, lvl: 3 } as any).state; const r = E.act(s, { type: 'dismiss' } as any, T0); return r.error ? s : r.state; };
const act = (s: any, a: any) => E.act(s, Action.parse(a), T0 + 5);

test('three parts of the city, each wanting something else, and not the same three for everybody', () => {
  const sets = new Set<string>();
  for (let seed = 1; seed < 40; seed++) { const s = born(seed); X.bindView(s); const a = X.workplaceInfo(s).areas; assert.equal(a.length, 3); const f = a.map((x: any) => Turf.districtOf('Hyderabad', x.id)!.f); assert.equal(new Set(f).size, 3); for (const x of a) assert.doesNotMatch(x.line, /recommend|best for|suits|undefined/i); sets.add(a.map((x: any) => x.id).join()); }
  assert.ok(sets.size > 5);
});
test('the one chosen is home: on the sign, on the map, and the first to be won', () => {
  const s = born(7); X.bindView(s); const want = X.workplaceInfo(s).areas[2], t: any = act(s, { type: 'area', i: 2 }).state; assert.equal(t.homeAt, want.id); X.bindView(t); assert.equal(X.campusAt('Hyderabad').id, want.id); assert.equal(X.workplaceInfo(t).areas, null);
  assert.ok(act(t, { type: 'area', i: 0 }).error, 'once'); assert.ok(act(s, { type: 'area', i: 3 }).error); const u: any = act(t, { type: 'workplace', i: 0 }).state; assert.equal(u.workplace.site, 0); assert.ok(JSON.stringify(u.log || u.pages || u).includes(want.at + ', Hyderabad'));
});
test('the page shows the list the server chooses from: what you tap is what you get', () => {
  for (const [city, sector] of [['Bengaluru', 'qcom'], ['Hyderabad', 'coffee'], ['Mumbai', 'saas']]) for (let seed = 1; seed < 60; seed++) {
    const s = born(seed * 7919, sector, city), page = JSON.parse(JSON.stringify(X.publicState(s)));
    assert.equal(page.seed, undefined); X.bindView(page); const shown = X.workplaceInfo(page).areas;
    for (let i = 0; i < 3; i++) assert.equal((act(structuredClone(s), { type: 'area', i }).state as any).homeAt, shown[i].id, `${city} ${seed * 7919} ${i}`);
  }
});
test('the home chosen is still home in the first months, after a save and a reload', () => {
  for (const i of [0, 1, 2]) {
    let s = born(4242, 'qcom', 'Bengaluru'), now = T0 + 10;
    const go = (a: any) => { now += 1500; const r: any = E.act(s, a, now); if (!r.error) s = JSON.parse(JSON.stringify(r.state)); return r; };
    go({ type: 'area', i }); const home = s.homeAt; assert.ok(home); go({ type: 'workplace', i: 0 }); go({ type: 'doors' });
    X.bindView(s); const o = X.firstOrderInfo(); if (o) go({ type: 'firstOrder', i: 0, t: String(o.price) });
    for (let g = 0; g < 30 && !(s.home && s.mi >= 2); g++) { if (s.pending) { go({ type: 'dismiss', t: String(s.pending.k).slice(0, 10) }); if (s.pending) go({ type: 'ev', i: 0 }); } else if (s.out) go({ type: 'next' }); else if (go({ type: 'choose', i: 1 }).error) go({ type: 'choose', i: 0 }); }
    assert.equal(s.homeAt, home); assert.equal(s.home.l[0].id, home); X.bindView(s); assert.equal(X.homeView().at, Turf.districtOf('Bengaluru', home)!.n); assert.equal(X.campusAt('Bengaluru').id, home);
  }
});
test('an online business begins with a group of customers, and still has an address', () => {
  const s = born(7, 'saas'); X.bindView(s); for (const a of X.workplaceInfo(s).areas) { assert.notEqual(a.n, a.at); assert.ok(a.line); }
});
test('a page that never asks, and a company from before, begin in the first district as they did', () => {
  const s = born(9), u: any = act(s, { type: 'workplace', i: 0 }).state; assert.equal(u.workplace.site, 0); X.bindView(u); assert.equal(X.campusIn('Hyderabad'), 0);
  assert.deepEqual(Turf.order('Hyderabad'), Turf.CITIES.Hyderabad); assert.equal(X.campusIn('Nowhere'), -1);
});
test('the city opens clockwise from home, every district once', () => {
  for (const c of CITIES) for (let o = 0; o < 8; o++) { const l = Turf.order(c, o); assert.equal(l[0], Turf.CITIES[c][o]); assert.equal(new Set(l).size, 8); const t = { n: 3, o } as any; assert.deepEqual(Turf.inPlay(t, c), l.slice(0, 3)); }
});
test('the campus stands inside its district: its own streets on every side, built like the rest of it', () => {
  for (const c of Object.keys(Geo.PLACES)) for (const home of [0, 3, 6]) for (const R of [9.35, 22, 33]) {
    const L = Geo.layout(c)!, lot = Geo.lot(R), h = Geo.houses(L, R, [], home).homes, near = h.filter((x) => Geo.inside(lot, x.x, x.z));
    assert.ok(near.every((x) => x.i === home), `${c} ${home} ${R}`); if (R < 20) assert.ok(near.length > 12, `${c} ${home}: ${near.length}`);
  }
});
