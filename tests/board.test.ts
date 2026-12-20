import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as BD from '../lib/engine/board.ts';

const ok: BD.Quarter = { mi: 40, growth: 0.1, runway: 14, overdue: false, brokePromise: false };

test('a fine quarter never stops the game', () => {
  assert.equal(BD.reason(ok), '');
  assert.equal(BD.convene(ok, null), false);
});

test('the most pressing trouble is the one named', () => {
  assert.equal(BD.reason({ ...ok, growth: 0.01 }), 'stall');
  assert.equal(BD.reason({ ...ok, growth: 0.01, runway: 3 }), 'cash');
  assert.equal(BD.reason({ ...ok, runway: 3, brokePromise: true }), 'promise');
  assert.equal(BD.reason({ ...ok, runway: 3, brokePromise: true, overdue: true }), 'bills');
});

test('new trouble calls the founder in; the same trouble, unchanged, does not until it is fair to ask again', () => {
  const stall = { ...ok, growth: 0.01 };
  assert.equal(BD.convene(stall, null), true);
  const last = { why: 'stall' as const, mi: 40, growth: 0.01, runway: 14 };
  assert.equal(BD.convene({ ...stall, mi: 43 }, last), false);
  assert.equal(BD.convene({ ...stall, mi: 46 }, last), false);
  assert.equal(BD.convene({ ...stall, mi: 49 }, last), true, 'nine months on');
  assert.equal(BD.convene({ ...stall, mi: 43, runway: 3 }, last), true, 'a different trouble');
});

test('the same trouble grown clearly worse is raised at once', () => {
  const last = { why: 'stall' as const, mi: 40, growth: 0.01, runway: 14 };
  assert.equal(BD.convene({ ...ok, mi: 43, growth: -0.03 }, last), false, 'a little worse is not news');
  assert.equal(BD.convene({ ...ok, mi: 43, growth: -0.05 }, last), true);
  const cash = { why: 'cash' as const, mi: 40, growth: 0.1, runway: 3.5 };
  assert.equal(BD.convene({ ...ok, mi: 43, runway: 3 }, cash), false);
  assert.equal(BD.convene({ ...ok, mi: 43, runway: 2.4 }, cash), true);
});

test('a broken promise is always raised', () => {
  const last = { why: 'promise' as const, mi: 40, growth: 0.1, runway: 14 };
  assert.equal(BD.convene({ ...ok, mi: 43, brokePromise: true }, last), true);
});

test('cash that is growing never runs out; too little history says nothing', () => {
  assert.equal(BD.monthsToZero(1e7, [1e5, 1e5, 2e5, 2e5, 3e5, 3e5]), null);
  assert.equal(BD.monthsToZero(1e7, [-1e6, -1e6]), null);
});

test('a steady loss empties the account when the arithmetic says', () => {
  assert.equal(BD.monthsToZero(10e6, [-1e6, -1e6, -1e6, -1e6, -1e6, -1e6]), 10);
  assert.equal(BD.monthsToZero(0, [-1e6, -1e6, -1e6, -1e6]), 0);
});

test('a growing loss brings the date forward, a shrinking one pushes it out', () => {
  const steady = BD.monthsToZero(12e6, [-1e6, -1e6, -1e6, -1e6, -1e6, -1e6])!;
  const growing = BD.monthsToZero(12e6, [-0.7e6, -0.8e6, -0.9e6, -1.0e6, -1.1e6, -1.2e6])!;
  const shrinking = BD.monthsToZero(12e6, [-1.3e6, -1.2e6, -1.1e6, -1.0e6, -0.9e6, -0.8e6]);
  assert.ok(growing < steady, `${growing} < ${steady}`);
  assert.ok(shrinking == null || shrinking > steady);
});

test('the accountant speaks once while there is time, and again only a year later if the date is closer', () => {
  const nets = [-1e6, -1e6, -1e6, -1e6, -1e6, -1e6];
  assert.equal(BD.outlook({ mi: 10, cash: 10e6, nets }), null, 'not in the first two years');
  assert.equal(BD.outlook({ mi: 30, cash: 30e6, nets }), null, 'thirty months of cash is not a warning');
  const o = BD.outlook({ mi: 30, cash: 10e6, nets })!;
  assert.equal(o.months, 10); assert.equal(o.loss, 1e6); assert.equal(o.drift, 0);
  assert.equal(BD.outlook({ mi: 33, cash: 7e6, nets, lastAt: 30, lastMonths: 10 }), null, 'not again within a year');
  assert.equal(BD.outlook({ mi: 43, cash: 12e6, nets, lastAt: 30, lastMonths: 10 }), null, 'nor if the date has moved out');
  assert.equal(BD.outlook({ mi: 43, cash: 6e6, nets, lastAt: 30, lastMonths: 10 })!.months, 6);
});

/* ---- through the engine ---- */
const E: any = await import('../lib/engine/core.ts');
const T0 = 1_800_000_000_000;
function campus(o: any = {}) {
  const s: any = E.newGame({ name: 'A', co: 'K', city: 'Pune', sector: 'saas', year: 2026, seed: 9, now: T0, demo: true } as any).state;
  s.phase = 'hq'; Object.assign(s, o); E.bindView(s); return s;
}

test('in the game, the accountant writes once with the month the cash ends', () => {
  const s = campus({ mi: 30, cash: 10_000_000 });
  s.fin.months = Array.from({ length: 6 }, (_, i) => ({ m: i, rev: 2e6, net: -1e6, ebitda: -1e6, pbt: -1e6, oneoff: 0 }));
  E.bindView(s);
  (E as any).outlookNow();
  const m = (s.inbox || []).find((x: any) => /cash lasts about/.test(x.title));
  assert.ok(m, 'the message arrives'); assert.equal(m.from, s.cast?.lakshmi || 'Your accountant', 'from the finance adviser when there is no co-founder'); assert.match(m.text, /ran the last six months forward\. .*losing about/);
  const n = s.inbox.length; (E as any).outlookNow();
  assert.equal(s.inbox.length, n, 'and is not repeated the next month');
});
