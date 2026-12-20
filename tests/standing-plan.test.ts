import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';

const X = E as any, T0 = 1_800_000_000_000;
function campus(o: any = {}) {
  const s: any = E.newGame({ name: 'A', co: 'K', city: 'Pune', sector: 'saas', year: 2026, seed: 9, now: T0, demo: true } as any).state;
  s.phase = 'hq'; s.users = 20_000; s.cash = 500_000_000; Object.assign(s, o); E.bindView(s); return s;
}
const set = (s: any, a: any) => { const r = E.act(s, { type: 'levers', ...a } as any, T0 + 1000); assert.equal(r.error, undefined); return r.state as any; };
const tenth = () => Math.round((X.revenueNow() * 0.1) / 1000) * 1000;

test('marketing can be pinned to a share of revenue, and follows it', () => {
  let s = campus();
  s = set(s, { price: 1, disc: 0, budget: 50_000, mix: [40, 30, 30], share: 10 });
  assert.equal(s.lev.share, 10);
  assert.ok(s.lev.budget > 0, 'the budget was set from revenue at once');
  E.bindView(s); X.standingNow(); const b1 = s.lev.budget; assert.equal(b1, tenth(), 'a tenth of this month’s revenue');
  s.users *= 2; E.bindView(s); X.standingNow();
  assert.ok(s.lev.budget > b1, `more customers, a bigger budget (${b1} -> ${s.lev.budget})`); assert.equal(s.lev.budget, tenth(), 'still a tenth of revenue');
  assert.ok((s.log || []).some((l: any) => /Marketing follows revenue/.test(l.m)), 'a big move is in the feed');
});

test('a fixed amount stays fixed', () => {
  let s = campus();
  s = set(s, { price: 1, disc: 0, budget: 50_000, mix: [40, 30, 30], share: 0 });
  assert.equal(s.lev.share, 0); assert.equal(s.lev.budget, 50_000);
  s.users *= 2; E.bindView(s); X.standingNow();
  assert.equal(s.lev.budget, 50_000);
  // an older client that never sends a share changes nothing
  s = set(s, { price: 1, disc: 0, budget: 60_000, mix: [40, 30, 30] });
  assert.equal(s.lev.budget, 60_000); assert.ok(!s.lev.share);
});

test('a season plan the founder set for a few months wins while it runs', () => {
  let s = campus();
  s = set(s, { price: 1, disc: 0, budget: 50_000, mix: [40, 30, 30], share: 10 });
  const b = s.lev.budget; s.budgetPlan = { budget: 999_000, at: (s.mi || 0) + 2 }; s.users *= 2; E.bindView(s); X.standingNow();
  assert.equal(s.lev.budget, b, 'left alone until the season plan ends');
});

test('the share is kept within 0 to 30 percent', () => {
  let s = campus();
  const r = E.act(s, { type: 'levers', price: 1, disc: 0, budget: 0, mix: [40, 30, 30], share: 80 } as any, T0 + 1000);
  s = r.state as any; assert.ok(!s.lev.share, 'an out-of-range share is ignored, not clamped to a number the founder did not pick');
});
