// The fight for the city begins in the garage, in the first month, and comes along to the campus (home-ground.ts).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as Home from '../lib/engine/home-ground.ts';
import * as Turf from '../lib/engine/turf.ts';
import * as E from '../lib/engine/core.ts';
import { play } from './sim.ts';

const X = E as any, C = 'Hyderabad', ids = Turf.CITIES[C].map((d) => d.id);
const seen: any[] = []; let hq: any = null, last: any = null;
play(8003, 'diligent', 'coffee', C, 2026, 'in', undefined, { maxMi: 40, onStep: (s: any) => { if (s.phase === 'garage' && s.home && !seen.some((x) => x.mi === s.mi)) seen.push(structuredClone(s)); if (s.phase === 'garage' && s.home) last = structuredClone(s.home); if (!hq && s.phase === 'hq' && s.turf) hq = structuredClone(s); } });

test('the first month already has a street to win, and it is on the page', () => {
  assert.ok(seen.length && seen[0].mi <= 1, `first seen in month ${seen[0]?.mi}`);
  X.bindView(seen[0]); const v = X.homeView();
  assert.equal(v.at, Turf.CITIES[C][0].n); assert.equal(v.list.length, 8); assert.equal(v.list.filter((d: any) => d.in).length, 1); assert.equal(v.rival, '');
});
test('alone it grows by itself, faster when the company does', () => {
  const a = Home.open('x'), b = Home.open('x'); Home.alone(a, 0); Home.alone(b, 0.3); assert.ok(b.l[0].you > a.l[0].you && a.l[0].you > 6);
});
test('a street is won by answering well, lost by answering badly, and rest gives ground', () => {
  const at = (won: boolean | null) => { const h = Home.open('a'); h.l[0].you = 40; h.l[0].them = 30; Home.fought(h, won, ['a', 'b']); return h; };
  assert.equal(at(true).l[0].side, 'you'); assert.ok(at(false).l[0].them > 30 && at(false).l[0].you < 40); assert.ok(at(null).l[0].them > 30);
});
test('winning a street opens the next one, up to three, and no two shares pass the whole', () => {
  const h = Home.open(ids[0]); Home.met(h);
  for (let i = 0; i < 60; i++) { Home.fought(h, i % 7 !== 0, ids); for (const s of h.l) assert.ok(s.you + s.them <= 100.01 && s.you >= 0 && s.them >= 0); }
  assert.equal(h.l.length, Home.MOST); assert.deepEqual(h.l.map((s) => s.id), ids.slice(0, 3)); assert.ok(Home.pull(h) > 0);
  for (let i = 0; i < 60; i++) Home.fought(h, false, ids); assert.ok(Home.count(h, 'rival') >= 2 && Home.pull(h) < 0);
});
test('a held street does not flicker on the line', () => {
  const h = Home.open('a'); h.l[0] = { id: 'a', you: 52, them: 30, side: 'you' }; Home.fought(h, false, ['a']); assert.equal(h.l[0].side, 'you');
});
test('the campus opens with the streets of the garage, as they were', () => {
  assert.ok(hq && last); assert.equal(hq.home, undefined); assert.ok(hq.turf.n >= 2 && hq.turf.n >= last.l.length);
  assert.ok(hq.inbox.some((m: any) => /knows where you moved/.test(m.title)));
  const had = Object.fromEntries(last.l.map((s: any) => [s.id, Home.carry(s)])), t = Turf.open(C, { price: 50, service: 50, product: 50, name: 50 }, 0.3, 10, () => 0.5, [], 3, had);
  for (const s of last.l) assert.equal(t.d[s.id], Home.carry(s));
});
test('a garage saved before this gets its street at the next month end, level with the rival', () => {
  const s = structuredClone(seen.find((x) => x.race) || seen[0]); delete s.home; s.hold = 1;
  let r = s; for (let i = 0; i < 6 && !r.home; i++) { r = X.act(r, r.out ? { type: 'next' } : { type: 'choose', i: 0 }, (r.ts || 0) + 60000).state; if (r.pending) r.pending = null; }
  assert.ok(r.home); assert.ok(!r.race || r.home.l[0].them > 0);
});
