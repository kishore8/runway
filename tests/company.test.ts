// One picture of the company: the brain, the context rules and the board plan read the same facts.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';

const X = E as any, T0 = 1_800_000_000_000;
function campus(o: any = {}) {
  const s: any = E.newGame({ name: 'A', co: 'K', city: 'Pune', sector: 'saas', year: 2026, seed: 9, now: T0, demo: true } as any).state;
  s.phase = 'hq'; s.pending = null; Object.assign(s, o); E.bindView(s); return s;
}
const companies: [string, any][] = [
  ['a new campus', {}],
  ['stretched', { users: 60_000, morale: 38, hype: 80 }],
  ['rich and quiet', { cash: 500_000_000, hype: 12, morale: 90 }],
  ['in debt with bills overdue', { cash: 2_000_000, ap: 900_000, loans: [{ k: 'debt', emi: 150_000, left: 20 }] }],
  ['facing a strong rival', { rival: { n: 'Zipto', str: 0.8, p: 'copycat' } }],
];

test('the brain and the context rules see the same product, capacity, support, rival, morale and hype', () => {
  for (const [name, o] of companies) {
    campus(o);
    const C = X.companyNow(), cx = X.contextNow(), br = X.brainFacts();
    for (const [k, a, b] of [['quality', cx.quality, br.qual], ['full', cx.full, br.full], ['support', cx.support, br.supCov], ['rival', cx.rival, br.rival], ['morale', cx.morale, br.morale], ['hype', cx.hype, br.hype]] as const) {
      assert.equal(a, b, `${name}: ${k}`); assert.equal(a, (C as any)[k], `${name}: ${k} comes from the one picture`);
    }
    assert.equal(cx.heads, C.heads); assert.equal(cx.rivalName, C.rivalName);
  }
});

test('runway is two named numbers: the headline, and what is left after overdue bills and loan repayments', () => {
  campus(companies[3][1]);
  const C = X.companyNow();
  assert.equal(X.brainFacts().runway, C.runway, 'the brain reads the headline');
  assert.equal(X.contextNow().runway, C.runwayAfterDues, 'a new spend is judged after dues');
  assert.equal(X.contextNow().cash, C.cashFree);
  assert.ok(C.cashFree < C.cash, 'overdue bills come out of the cash a decision can use');
  if (C.runway < 99) assert.ok(C.runwayAfterDues <= C.runway, `after dues is never longer (${C.runwayAfterDues} vs ${C.runway})`);
  campus();
  const D = X.companyNow();
  assert.equal(D.cashFree, Math.floor(D.cash), 'with nothing overdue they are the same cash');
});

test('a company with no rival and nobody to serve still reads as numbers, never as blanks', () => {
  campus({ rival: null, users: 0 });
  const C = X.companyNow();
  for (const k of ['runway', 'runwayAfterDues', 'quality', 'full', 'support', 'rival', 'morale', 'hype', 'heads', 'revenue', 'burn', 'cities', 'finance']) assert.ok(Number.isFinite((C as any)[k]), k);
  assert.equal(C.rival, 0); assert.equal(C.rivalName, '');
});

test('looking changes nothing', () => {
  const s = campus(companies[1][1]), before = JSON.stringify(s);
  X.companyNow(); X.contextNow(); X.brainFacts();
  assert.equal(JSON.stringify(s), before);
});
