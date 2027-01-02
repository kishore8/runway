// Each city has its own people and each person one city (lib/engine/who-where.ts). The owner, 2 January 2027: the same people were
// on the street of every city.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as E from '../lib/engine/core.ts';
import '../lib/engine/content.ts';
import { peopleIn, staffIn, whoWhere, type Company } from '../lib/engine/who-where.ts';
import { play } from './sim.ts';
const X = E as any, T0 = 1_800_000_000_000;
const co = (): Company => ({
  city: 'Pune', cities: ['Pune', 'Mumbai', 'Delhi NCR'], staff: { eng: 3, rep: 3, sup: 2, ops: 1 }, place: { Mumbai: { rep: 1, sup: 1 }, 'Delhi NCR': { rep: 1 } }, leads: {},
  ppl: [{ id: 'a', role: 'eng' }, { id: 'b', role: 'rep' }, { id: 'c', role: 'rep' }, { id: 'd', role: 'rep' }, { id: 'e', role: 'sup', c: 'Mumbai' }, { id: 'f', role: 'sup' }, { id: 'g', role: 'cofounder' }, { id: 'h', role: 'fin', exec: 'CFO' }, { id: 'i', role: 'rep', gone: 1 }],
});
const total = (s: Company) => s.cities!.reduce((n, c) => n + Object.values(staffIn(s, c)).reduce((a, b) => a + b, 0), 0);

test('nobody is in two cities, and the cities add up to the payroll', () => {
  const s = co(), at = whoWhere(s); assert.deepEqual(at, { a: 'Pune', b: 'Pune', c: 'Mumbai', d: 'Delhi NCR', e: 'Mumbai', f: 'Pune', g: 'Pune', h: 'Pune' });
  const all = s.cities!.flatMap((c) => peopleIn(s, c).map((p) => p.id)); assert.equal(new Set(all).size, all.length); assert.equal(all.length, 8);
  assert.deepEqual(staffIn(s, 'Pune'), { eng: 3, rep: 1, sup: 1, ops: 1 }); assert.deepEqual(staffIn(s, 'Mumbai'), { rep: 1, sup: 1 }); assert.equal(total(s), 9);
});
test('a city lead is in the city they lead, and there is a figure for them', () => {
  const s = co(); s.leads = { 'Delhi NCR': 'a' }; assert.equal(whoWhere(s).a, 'Delhi NCR'); assert.equal(staffIn(s, 'Delhi NCR').eng, 1); assert.equal(staffIn(s, 'Pune').eng, 2); assert.equal(total(s), 9);
});
test('an office with nobody in it is empty, and a company in one city is as it was', () => {
  const s = co(); delete s.place!['Delhi NCR']; assert.deepEqual(staffIn(s, 'Delhi NCR'), {}); assert.deepEqual(peopleIn(s, 'Delhi NCR'), []);
  const one: Company = { ...co(), cities: ['Pune'], place: {} }; assert.deepEqual(staffIn(one, 'Pune'), one.staff); assert.equal(peopleIn(one, 'Pune').length, 8);
});
test('somebody hired into an office is there, through a save and a reload', () => {
  let s: any = E.newGame({ name: 'A', co: 'K', city: 'Pune', sector: 'saas', year: 2026, seed: 21, now: T0, demo: true } as any).state;
  s.cities = ['Pune', 'Mumbai']; s.b.push({ t: 'hq', lvl: 2, i: X.PLOT + X.HQI, s: 0, up: 0 }); s.cash = 5e8; s.ppl = []; s.pend = [];
  const r: any = E.act(s, { type: 'hire', r: 'rep', i: 1 } as any, T0); assert.ok(!r.error, r.error); s = r.state; for (const p of s.pend) p.at = 0;
  s = JSON.parse(JSON.stringify(E.advance(s, T0 + 60_000).state)); const p = s.ppl.find((x: any) => x.role === 'rep'); assert.equal(p.c, 'Mumbai'); assert.equal(whoWhere(s)[p.id], 'Mumbai'); assert.deepEqual(peopleIn(s, 'Pune').filter((x: any) => x.id === p.id), []);
});
test('in whole games every named person is in one city, and no city has more than its staff', () => {
  let n = 0;
  for (const [seed, sec] of [[4242, 'skincare'], [77, 'saas'], [5, 'qcom']] as any) play(seed, 'diligent', sec, 'Bengaluru', 2026, 'in', undefined, { maxMi: 45, onStep: (s: any) => {
    if (s.phase !== 'hq' || (s.cities || []).length < 2) return; n++;
    const at = whoWhere(s), sum = s.cities.reduce((a: number, c: string) => a + Object.values(staffIn(s, c)).reduce((x, y) => x + y, 0), 0), pay = Object.values(s.staff).reduce((x: number, y: any) => x + y, 0);
    assert.equal(Object.keys(at).length, s.ppl.filter((p: any) => !p.gone).length); assert.equal(sum, pay, JSON.stringify([s.staff, s.place, s.leads]));
  } } as any);
  assert.ok(n > 50, String(n));
});
test('the campus draws the city it is showing', () => {
  const ui = readFileSync(new URL('../lib/client/game-ui.ts', import.meta.url), 'utf8');
  assert.match(ui, /staffIn\(S, vcity\(\)\)/); assert.match(ui, /castFigures\(namedIn\(S, vcity\(\)\), ro,/); assert.match(ui, /peopleAt\(namedIn\(S, city\), here,/);
});
