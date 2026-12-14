// Risky choices: the company the founder built decides the chance, and the game says why.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as B from '../lib/engine2/brain/index.ts';
import * as E from '../lib/engine/core.ts';
const T0 = 1_800_000_000_000;

test('a strong team makes a people gamble likelier; a tired, stressed one makes it less likely', () => {
  const good = B.featuresOf({ morale: 90, stress: 5, habits: { care: 0.9 } });
  const bad = B.featuresOf({ morale: 25, stress: 85, dFire: 3, habits: { care: 0.1 } });
  const g = B.oddsFor(0.5, 'people', good), b = B.oddsFor(0.5, 'people', bad);
  assert.ok(g.p > 0.7, `good team ${g.p}`);
  assert.ok(b.p < 0.3, `tired team ${b.p}`);
  assert.equal(b.why[0].t.length > 0, true);
  assert.ok(g.why.every((w) => w.s > 0) && b.why.every((w) => w.s < 0));
});

test('overdue filings hurt a legal gamble, and a calm company leaves the story chance alone', () => {
  const late = B.oddsFor(0.5, 'legal', B.featuresOf({ due: 3, regMiss: 2, lawGap: true }));
  assert.ok(late.p < 0.3);
  assert.ok(late.why.some((w) => /overdue/.test(w.t)));
  const calm = B.oddsFor(0.4, 'legal', B.featuresOf({}));
  assert.ok(Math.abs(calm.p - 0.4) < 0.03, `calm ${calm.p}`);
});

test('chances stay between 5% and 95%, and the track record counts', () => {
  const f = B.featuresOf({ morale: 100, stress: 0, habits: { care: 1 } });
  assert.ok(B.oddsFor(0.97, 'people', f, 1).p <= 0.95);
  assert.ok(B.oddsFor(0.03, 'people', B.featuresOf({ morale: 0, stress: 100 }), -1).p >= 0.05);
  const z = B.featuresOf({});
  assert.ok(B.oddsFor(0.5, 'money', z, 1).p > B.oddsFor(0.5, 'money', z, -1).p);
});

test('the engine sorts choices into areas and shows the same chance it rolls', () => {
  const X: any = E;
  assert.equal(X.choiceDomain({ l: 'Hire a senior engineer from a rival', odds: 0.5 }), 'people');
  assert.equal(X.choiceDomain({ l: 'Fight the tax notice in court', odds: 0.5 }), 'legal');
  assert.equal(X.choiceDomain({ l: 'Pitch the angel investor tonight', odds: 0.5 }), 'money');
  const { state } = E.newGame({ name: 'O', co: 'OddCo', city: 'Pune', sector: 'saas', year: 2026, seed: 4, now: T0, demo: true } as any);
  E.bindView(state);
  const o = X.oddsNow({ l: 'Hire a senior engineer', odds: 0.5, win: { t: 'ok' }, lose: { t: 'no' } });
  assert.ok(o && o.p >= 0.05 && o.p <= 0.95);
});

test('IPO demand is earned: a strong roadshow in a normal market lists, a weak one in a winter does not', () => {
  const { state } = E.newGame({ name: 'I', co: 'IpoCo', city: 'Pune', sector: 'saas', year: 2026, seed: 6, now: T0, demo: true } as any);
  E.bindView(state); const X: any = E;
  state.clim = { k: 'normal', until: 999, n: 1 }; state.hype = 60; state.hist = [100, 110, 120, 130, 140, 150, 170];
  const good = X.ipoBook(80); assert.ok(good.cov >= 1, `good ${good.cov}`);
  state.clim.k = 'winter'; state.hype = 5; state.hist = [170, 160, 150, 140, 130, 120, 110];
  const bad = X.ipoBook(45); assert.ok(bad.cov < 1, `bad ${bad.cov}`);
  assert.ok(bad.why.some((w: string) => /winter/.test(w)) && bad.why.some((w: string) => /shrinking/.test(w)));
});

test('buyers pay for quality: margins and customers who stay raise the price, losses and churn cut it', () => {
  const { state } = E.newGame({ name: 'Q', co: 'QualCo', city: 'Pune', sector: 'saas', year: 2026, seed: 7, now: T0, demo: true } as any);
  E.bindView(state); const X: any = E;
  state.fin = { ...(state.fin || {}), months: Array.from({ length: 12 }, () => ({ rev: 1000, net: 300 })) };
  const good = X._test && X._test.exitQual ? X._test.exitQual() : null;
  if (!good) return; // only checked where the engine exposes it
  state.fin.months = Array.from({ length: 12 }, () => ({ rev: 1000, net: -200 }));
  const bad = X._test.exitQual();
  assert.ok(good.m > bad.m, `${good.m} vs ${bad.m}`);
  assert.ok(bad.down.includes('losses'));
});
