// The works: every kind of company's operating decision belongs to a building of its own kind, and that building is
// where the decision is made and where trouble shows. (lib/engine/works.ts, worksInfo in systems/operations.ts)
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as E from '../lib/engine/core.ts';
import * as Works from '../lib/engine/works.ts';
import * as Industry from '../lib/engine/industry.ts';

const T0 = 1_800_000_000_000;
const SECTORS = Object.keys(Works.WORKS);
function co(sector: string) {
  const s: any = E.newGame({ name: 'A', co: 'K', city: 'Pune', sector, year: 2026, seed: 4, now: T0, demo: true } as any).state;
  s.wev = Math.floor((Math.floor((T0 + 19800000) / 864e5) + 3) / 7);
  s.pending = null; s.cash = 5e10; s.nextEvent = 1e9;
  return s;
}
const view = (s: any): any => (E.bindView(s), (E as any).worksInfo());
const name = (s: any, t: string): string => (E.bindView(s), (E as any).bname(t));

test('every industry with an operating decision has a works, and no other', () => {
  for (const sector of SECTORS) assert.ok(Industry.config(sector), sector + ' has no operating decision');
  const src = readFileSync(new URL('../lib/engine/industry.ts', import.meta.url), 'utf8');
  const all = [...src.matchAll(/^ ([a-z]+):\{title:'/gm)].map((m) => m[1]);
  assert.deepEqual([...all].sort(), [...SECTORS].sort());
});

test('the works is a building that kind of company can build, and it is not one building for everybody', () => {
  const names = new Set<string>(), kinds = new Set<string>();
  for (const sector of SECTORS) {
    const s = co(sector);
    E.bindView(s);
    assert.ok((E as any).bOK(Works.WORKS[sector]), `${sector} cannot build a ${Works.WORKS[sector]}`);
    names.add(name(s, Works.WORKS[sector])); kinds.add(Works.WORKS[sector]);
  }
  assert.ok(kinds.size >= 5, [...kinds].join());
  assert.ok(names.size >= 16, 'the places are named by the industry: ' + [...names].join(', '));
  assert.equal(name(co('ev'), Works.WORKS.ev), 'Assembly Plant');
  assert.equal(name(co('coffee'), Works.WORKS.coffee), 'Roastery');
  assert.equal(name(co('saas'), Works.WORKS.saas), 'Sales Office');
});

test('the work is done in the best finished building of its kind, and from headquarters until one stands', () => {
  const b = (i: number, t: string, lvl: number, up?: number) => ({ i, t, lvl, ...(up ? { up } : {}) });
  assert.equal(Works.at('ev', []), undefined);
  assert.deepEqual(Works.at('ev', [b(0, 'hq', 2)]), { b: b(0, 'hq', 2), own: false, want: 'farm' });
  assert.equal(Works.at('ev', [b(0, 'hq', 2), b(3, 'farm', 0, 500)])!.own, false, 'one still being built is not yet a place to work');
  assert.equal(Works.at('ev', [b(0, 'hq', 2), b(3, 'farm', 1), b(5, 'farm', 3)])!.b.i, 5);
  assert.equal(Works.at('no such sector', [b(0, 'hq', 1)]), undefined);
});

test('what the building shows: booked, waiting, or in trouble by the engine’s own test of a troubled month', () => {
  assert.equal(Works.sign(undefined, false), 'waiting');
  assert.equal(Works.sign({ debt: 2, users: 10 }, false), 'trouble');
  assert.equal(Works.sign({ debt: -2, users: -5 }, false), 'trouble');
  assert.equal(Works.sign({ debt: -2, users: 40 }, false), 'waiting');
  assert.equal(Works.sign({ debt: 4, users: -5 }, true), 'booked', 'this month is decided: the sign is about what is under way');
});

test('in the game, for every industry: the view names a building on this campus and the industry’s own decision', () => {
  for (const sector of SECTORS) {
    const s = co(sector), w = view(s);
    assert.ok(w, sector);
    const b = s.b.find((x: any) => x.i === w.i);
    assert.ok(b && b.lvl > 0, sector + ': a finished building');
    assert.equal(w.title, Industry.config(sector)!.title);
    assert.equal(w.own, b.t === Works.WORKS[sector]);
    assert.ok(['waiting', 'booked', 'trouble'].includes(w.sign));
  }
});

test('building the works moves the work into it; a bad month shows on it; booking the next month clears the sign', () => {
  const s: any = co('ev');
  s.b = s.b.filter((x: any) => x.t !== 'farm');
  let w = view(s);
  assert.equal(w.own, false);
  assert.equal(s.b.find((x: any) => x.i === w.i).t, 'hq');
  s.b.push({ i: 7, t: 'farm', lvl: 2, s: 0 });
  w = view(s);
  assert.equal(w.own, true); assert.equal(w.i, 7);
  s.industry = { last: { carry: 30, quality: 1, month: s.mi - 1, debt: 3, users: -12, summary: '40 built · 9 warranty claims', lesson: 'Claims are outrunning the service centres.', label: 'Take a fleet order', fee: 1 } };
  w = view(s);
  assert.equal(w.sign, 'trouble');
  assert.deepEqual(w.last, { label: 'Take a fleet order', summary: '40 built · 9 warranty claims', lesson: 'Claims are outrunning the service centres.' });
  assert.equal(w.carry, 30);
  s.industry.order = { label: 'Run a service camp', month: s.mi, id: 'repair', sector: 'ev', fee: 1, volume: 10, value: 1, season: 1 };
  w = view(s);
  assert.equal(w.sign, 'booked'); assert.equal(w.booked, 'Run a service camp');
});

test('nothing about the decision itself changed, and a company outside the campus has no works', () => {
  const s: any = co('ev');
  E.bindView(s);
  const before = JSON.stringify((E as any).industryInfo());
  view(s);
  assert.equal(JSON.stringify((E as any).industryInfo()), before);
  const g: any = E.newGame({ name: 'A', co: 'K', city: 'Pune', sector: 'ev', year: 2026, seed: 4, now: T0 } as any).state;
  assert.equal(view(g), null, 'the garage has no campus');
});

test('on screen: the panel is in the building’s sheet, the sign goes over the building and opens it, and the chip marks trouble', () => {
  const ui = readFileSync(new URL('../lib/client/game-ui.ts', import.meta.url), 'utf8');
  assert.match(ui, /\$\{servicePanel\(b\.i\)\}\$\{worksPanel\(b\)\}/);
  assert.match(ui, /W\.pins\.push\(\{ i: wk\.i, act: 'works'/);
  assert.match(ui, /if \(p\.act === 'works'\) return A\.tile\(p\.i\);/);
  assert.match(ui, /data-act="ops">\$\{w\.booked \? 'See this month’s work' : 'Decide this month’s work'\}/);
  assert.match(ui, /class="now-item" data-act="tile" data-v="\$\{w\.i\}"/, 'and on the main screen, where a phone shows no chips or signs');
  assert.match(ui, /signs over neighbouring buildings must not cover each other/);
  // the panel says what is there and what happened; it does not say which choice to make
  const panel = ui.slice(ui.indexOf('function worksPanel'), ui.indexOf('function servicePanel'));
  assert.doesNotMatch(panel, /\b(best|should|recommended|wise|safest)\b/i);
});
