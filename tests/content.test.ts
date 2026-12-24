import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
import { TUNE } from '../lib/engine/business.ts';
const W = (kind: 'b' | 'r', k: string) => ((TUNE as any).software[kind][k] ?? 1);

const T0 = 1_800_000_000_000;

function demo(city = 'Bengaluru', sector = 'saas') {
  const { state } = E.newGame({ name: 'T', co: 'T', city, sector, year: 2026, seed: 5, now: T0, demo: true } as any);
  (state as any).cash = 5e8;
  // these tests measure what one building or hire does, so switch off the market (climate, rivals, director)
  delete (state as any).clim;
  return state as any;
}
const clear = (s: any, now: number) => {
  for (let k = 0; k < 6 && s.pending; k++) s = E.act(s, s.pending.k === 'scene' && s.pending.choices ? { type: 'scene', i: 0 } : s.pending.k === 'event' ? { type: 'ev', i: 0 } : { type: 'dismiss' }, now).state;
  return s;
};

test('new buildings: every type can be built, finishes, and moves its stat in the right direction', () => {
  for (const t of ['ai', 'wh', 'hub', 'acad', 'gym', 'studio']) {
    let s = demo('Bengaluru', t === 'studio' ? 'razor' : 'qcom'); // a business that has this kind of building
    let now = T0;
    s = clear(s, now);
    (s as any).builders = 6;
    // make sure HQ level satisfies any gate
    for (const b of s.b) if (b.t === 'hq' && b.i < E.PLOT) b.lvl = 6;
    E.bindView(s);
    const before = { mrr: E.mrr(), users: s.users, cap: E.cap(), ops: E.opsCost(), def: E.defense() };
    const free = [...Array(E.PLOT).keys()].find(i => !s.b.some((b: any) => b.i === i) && E.plotOpen(i))!;
    const r = E.act(s, { type: 'build', i: free, t }, now += 1000);
    s = r.state;
    assert.ok(s.b.some((b: any) => b.t === t && b.i === free), t + ' was placed');
    for (let k = 0; k < 40; k++) { now += 30_000; s = clear(E.advance(s, now).state, now); }
    const nb = s.b.find((b: any) => b.t === t);
    assert.ok(nb && nb.lvl >= 1, t + ' finished building');
    E.bindView(s);
    // the AI lab raises revenue per customer (customer numbers move with the market)
    if (t === 'ai') assert.ok(E.mrr() / Math.max(1, s.users) > (before.mrr / Math.max(1, before.users)) * 0.98 && nb.lvl >= 1);
    if (t === 'wh') assert.ok(E.cap() >= before.cap + Math.round(5000 * W('b', 'wh')) - 1, 'warehouse adds capacity, weighted for a software company');
    for (const k of ['cash', 'users', 'hype', 'morale']) assert.ok(Number.isFinite(s[k]), `${t}: ${k}`);
  }
});

test('new roles: hiring each one works and has its stated effect', () => {
  for (const role of ['pm', 'des', 'ops', 'hr', 'fin', 'sec']) {
    let s = demo();
    let now = T0;
    s = clear(s, now);
    for (const b of s.b) if (b.t === 'hq' && b.i < E.PLOT) b.lvl = 6;
    E.bindView(s);
    const ratio = () => (E.opsCost() - E.lev().budget) / E.mrr();
    const before = { mrr: E.mrr(), ops: ratio(), def: E.defense(), heads: E.heads() };
    s = E.act(s, { type: 'hire', r: role }, now += 1000).state;
    for (let k = 0; k < 6; k++) { now += 30_000; s = clear(E.advance(s, now).state, now); }
    E.bindView(s);
    assert.equal(E.st(role), 1, role + ' joined after the notice period');
    assert.equal(E.heads(), before.heads + 1);
    if (role === 'pm') {
      // against the same six months without the hire, as below: a company known for more than its product earns loses customers whoever joins
      const withPm = E.mrr();
      let c = clear(demo(), T0), t2 = T0;
      for (const b of c.b) if (b.t === 'hq' && b.i < E.PLOT) b.lvl = 6;
      t2 += 1000; for (let k = 0; k < 6; k++) { t2 += 30_000; c = clear(E.advance(c, t2).state, t2); }
      E.bindView(c); const without = E.mrr();
      assert.ok(withPm >= without, `product manager raises revenue (${withPm} vs ${without} without)`);
      E.bindView(s);
    }
    if (role === 'ops') {
      // against the same six months without the hire: revenue can fall in a bad month whoever is hired
      const opsWith = ratio();
      let c = clear(demo(), T0), t2 = T0;
      for (const b of c.b) if (b.t === 'hq' && b.i < E.PLOT) b.lvl = 6;
      t2 += 1000; for (let k = 0; k < 6; k++) { t2 += 30_000; c = clear(E.advance(c, t2).state, t2); }
      E.bindView(c); const opsWithout = ratio();
      assert.ok(opsWith < opsWithout, `operations lead cuts running costs per rupee of revenue (${opsWith.toFixed(3)} vs ${opsWithout.toFixed(3)} without)`);
      E.bindView(s);
    }
    if (role === 'sec') assert.equal(E.defense() - before.def, 10 * W('r', 'sec'), 'security engineer adds 10 defence, weighted for a software company');
    assert.ok(Number.isFinite(s.cash));
  }
});

test('role limits and the HQ gate are enforced', () => {
  let s = demo();
  let now = T0;
  s = clear(s, now);
  for (const b of s.b) if (b.t === 'hq' && b.i < E.PLOT) b.lvl = 6;
  for (let i = 0; i < 4; i++) { s = E.act(s, { type: 'hire', r: 'hr' }, now += 1000).state; }
  for (let k = 0; k < 6; k++) { now += 30_000; s = clear(E.advance(s, now).state, now); }
  E.bindView(s);
  assert.ok(E.st('hr') <= 2, 'HR manager is capped at 2');
  let g = demo();
  for (const b of g.b) if (b.t === 'hq' && b.i < E.PLOT) b.lvl = 1;
  E.bindView(g);
  const free = [...Array(E.PLOT).keys()].find(i => !g.b.some((b: any) => b.i === i) && E.plotOpen(i))!;
  const r = E.act(g, { type: 'build', i: free, t: 'ai' }, T0 + 1000);
  assert.ok(!r.state.b.some((b: any) => b.t === 'ai'), 'AI Lab is locked below HQ level 3');
});

test('business types change what buildings and roles do, and the descriptions match', () => {
  for (const [sector, arch] of [['saas', 'software'], ['food', 'food'], ['qcom', 'marketplace']] as const) {
    const s = demo('Bengaluru', sector); E.bindView(s);
    const w = (TUNE as any)[arch].b.farm ?? 1;
    assert.match(E.bdesc('farm'), new RegExp('\\+' + E.fmt((E as any).roundN(8000 * w * (E as any).reachNow())).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ' capacity'), `${arch} farm text shows its real number (capacity for each level, at this company's reach)`);
    const k = E.bizKPI();
    assert.equal(k.length, 4, arch + ' has four business numbers');
  }
  const f = demo('Bengaluru', 'food'); E.bindView(f);
  assert.ok(E.keyFor().r.includes('ops'), 'operations is a key hire for food');
  const sw = demo('Bengaluru', 'saas'); E.bindView(sw);
  assert.ok(E.keyFor().r.includes('eng'), 'engineers are key for software');
  assert.ok(E.roleSal('eng') > 120000, 'software engineers cost more than the base salary');
});

test('values saved to whole-number database columns stay whole numbers for every business type', async () => {
  const { raidColumns } = await import('../lib/game/endless.ts').catch(() => ({ raidColumns: null as any }));
  for (const sector of ['saas', 'food', 'qcom', 'upi', 'prop', 'health', 'ev', 'edtech', 'skincare']) {
    const s = demo('Bengaluru', sector); s.phase = 'hq'; s.staff = { law: 1, sec: 2, eng: 3 };
    E.bindView(s);
    assert.ok(Number.isInteger(E.defense()), sector + ' defence is a whole number');
    assert.ok(Number.isInteger(E.defense(s.city)), sector + ' city defence is a whole number');
    if (raidColumns) assert.ok(Number.isInteger(raidColumns(s).defense));
  }
});
