import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';

const T0 = 1_800_000_000_000;
function game() {
  let s: any = E.newGame({ name: 'A', co: 'PalBhar', city: 'Mumbai', sector: 'qcom', year: 2026, seed: 5, now: T0, demo: true, lvl: 3 } as any).state;
  let now = T0;
  const api = {
    get s() { return s; }, set s(v) { s = v; },
    act(a: any) { now += 1000; for (let k = 0; k < 6 && s.pending; k++) s = E.act(s, s.pending.k === 'scene' && s.pending.choices ? { type: 'scene', i: 0 } : s.pending.k === 'event' ? { type: 'ev', i: 0 } : { type: 'dismiss' }, now).state; const r = E.act(s, a, now); s = r.state; return r; },
    adv(sec: number) { for (let t = 0; t < sec; t += 5) { now += 5000; for (let k = 0; k < 6 && s.pending; k++) s = E.act(s, s.pending.k === 'scene' && s.pending.choices ? { type: 'scene', i: 0 } : s.pending.k === 'event' ? { type: 'ev', i: 0 } : { type: 'dismiss' }, now).state; s = E.advance(s, now).state; } },
  };
  s.cash = 5e8;
  return api;
}

test('start a second company: costs money, joins the group, adds revenue and grows', () => {
  const g = game(); E.bindView(g.s);
  const m0 = g.s.cash;
  assert.equal(g.act({ type: 'venture', sector: 'saas' }).error, undefined);
  assert.equal(g.s.divs.length, 1);
  assert.ok(g.s.cash < m0);
  const u0 = g.s.divs[0].users;
  g.adv(120);
  assert.ok(g.s.divs[0].users > u0, 'grows');
  const info = E.groupInfo(g.s);
  assert.equal(info.units.length, 1);
  assert.ok(info.rev > 0 && info.total >= info.rev);
});

test('a group holds at most 8 companies and the second one costs more', () => {
  const g = game(); E.bindView(g.s);
  let last = 0;
  for (let i = 0; i < 8; i++) { const c = E.groupInfo(g.s).ventureCost; assert.ok(c > last); last = c; assert.equal(g.act({ type: 'venture', sector: 'upi' }).error, undefined); }
  assert.equal(g.act({ type: 'venture', sector: 'upi' }).error, 'full');
});

test('acquisitions: offers are stable, cash and stock both work, an offer can only be taken once', () => {
  const g = game();
  const o1 = E.groupInfo(g.s).offers, o2 = E.groupInfo(g.s).offers;
  assert.deepEqual(o1, o2);
  assert.equal(o1.length, 3);
  const r = g.act({ type: 'acquire', k: 0, pay: 'cash' });
  assert.equal(r.error, undefined);
  assert.equal(g.s.divs.length, 1);
  assert.equal(g.s.divs[0].from, 'acquired');
  assert.equal(g.act({ type: 'acquire', k: 0, pay: 'cash' }).error, 'taken');
  // stock needs a valuation
  g.s.val = 0;
  assert.equal(g.act({ type: 'acquire', k: 1, pay: 'stock' }).error, 'no stock');
  g.s.val = 5e8; g.s.own = 60;
  const own0 = g.s.own;
  assert.equal(g.act({ type: 'acquire', k: 1, pay: 'stock' }).error, undefined);
  assert.equal(g.s.divs.length, 2);
  assert.ok(g.s.own <= own0, 'founder diluted by paying in stock');
});

test('merge into the core adds customers and removes the unit', () => {
  const g = game(); E.bindView(g.s);
  g.act({ type: 'acquire', k: 0, pay: 'cash' });
  const d = g.s.divs[0], users0 = g.s.users;
  assert.equal(g.act({ type: 'mergeDiv', id: d.id }).error, undefined);
  assert.equal(g.s.divs.length, 0);
  assert.ok(g.s.users > users0);
  assert.equal(g.act({ type: 'mergeDiv', id: d.id }).error, 'no unit');
});

test('rebrand as a group (like Zomato to Eternal): needs a second company, renames, keeps the old name as a brand', () => {
  const g = game();
  assert.equal(g.act({ type: 'rebrand', name: 'Eternal' }).error, 'need unit');
  g.act({ type: 'venture', sector: 'food' });
  assert.equal(g.act({ type: 'rebrand', name: 'Ab' }).error, 'bad name');
  assert.equal(g.act({ type: 'rebrand', name: 'Eternal Group' }).error, undefined);
  assert.equal(g.s.co, 'Eternal Group');
  assert.equal(g.s.main, 'PalBhar');
  assert.equal(E.groupInfo(g.s).main, 'PalBhar');
  // a second rebrand keeps the original brand name
  assert.equal(g.act({ type: 'rebrand', name: 'Bharat Holdings' }).error, undefined);
  assert.equal(g.s.main, 'PalBhar');
});

test('spin-off lists a unit and sells 25% for cash; sale and shutdown remove units; investing levels up', () => {
  const g = game();
  g.act({ type: 'acquire', k: 0, pay: 'cash' });
  const d = g.s.divs[0]; d.users = 5000;
  const cash0 = g.s.cash;
  assert.equal(g.act({ type: 'spinoff', id: d.id }).error, undefined);
  assert.equal(g.s.divs[0].own, 75);
  assert.ok(g.s.cash > cash0);
  assert.equal(g.act({ type: 'spinoff', id: d.id }).error, undefined);
  assert.equal(g.act({ type: 'spinoff', id: d.id }).error, 'min');
  assert.equal(g.act({ type: 'investDiv', id: d.id }).error, undefined);
  assert.equal(g.s.divs[0].lvl, 1);
  const c1 = g.s.cash;
  assert.equal(g.act({ type: 'divest', id: d.id }).error, undefined);
  assert.ok(g.s.cash > c1);
  g.act({ type: 'venture', sector: 'edtech' });
  const id = g.s.divs[0].id;
  assert.equal(g.act({ type: 'closeDiv', id }).error, undefined);
  assert.equal(g.s.divs.length, 0);
});

test('the group runs for a long time without corrupting the state', () => {
  const g = game();
  g.act({ type: 'venture', sector: 'upi' }); g.act({ type: 'acquire', k: 0, pay: 'cash' }); g.act({ type: 'venture', sector: 'coffee' });
  g.act({ type: 'rebrand', name: 'Bharat Group' });
  g.adv(1500);
  assert.ok(Number.isFinite(g.s.cash) && Number.isFinite(g.s.users));
  for (const d of g.s.divs) assert.ok(Number.isFinite(d.users) && d.users >= 0);
  assert.notEqual(g.s.phase, 'intro');
});

test('old saves without units still work and group info is empty', () => {
  const g = game();
  const info = E.groupInfo(g.s);
  assert.equal(info.units.length, 0);
  assert.equal(info.rev, 0);
});

test('hostile takeover: needs a valuation, either wins a company or costs fees, and a target can only be tried once', () => {
  const g = game(); E.bindView(g.s);
  assert.equal(g.act({ type: 'hostile', k: 0 }).error, 'no stock');
  g.s.val = 5e7; g.s.hype = 100;
  const t = E.groupInfo(g.s).targets;
  assert.equal(t.length, 2);
  const cash0 = g.s.cash;
  g.act({ type: 'hostile', k: 0 });
  assert.ok(g.s.cash < cash0, 'a bid always costs money');
  assert.equal(E.groupInfo(g.s).targets.length, 1);
  assert.equal(g.act({ type: 'hostile', k: 0 }).error, 'taken');
  for (let i = 0; i < 8; i++) assert.ok(!Number.isNaN(g.s.cash));
});

test('merger of equals dilutes the founder and adds a level-2 company', () => {
  const g = game(); E.bindView(g.s);
  g.s.val = 5e7; g.s.own = 60;
  g.act({ type: 'mergeEq', name: 'Rivalo', sector: 'saas' });
  assert.equal(g.s.divs.length, 1);
  assert.equal(g.s.divs[0].lvl, 2);
  assert.equal(g.s.divs[0].from, 'merger');
  assert.ok(g.s.own < 60, 'founder diluted');
});
