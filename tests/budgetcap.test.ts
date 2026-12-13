// A big company can keep raising marketing: the old ₹5 crore cap ($4.17M) silently ignored bigger budgets.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
const T0 = 1_800_000_000_000;
test('marketing budgets above ₹5 crore a month are kept, up to ₹100 crore', () => {
  let { state } = E.newGame({ name: 'B', co: 'BigAds', city: 'Pune', sector: 'saas', year: 2026, seed: 3, now: T0, demo: true } as any);
  E.bindView(state);
  let r = E.act(state, { type: 'levers', budget: 65_000_000 } as any, T0 + 1000);
  assert.equal(r.state.lev.budget, 65_000_000);
  r = E.act(r.state, { type: 'levers', budget: 5_000_000_000 } as any, T0 + 2000);
  assert.equal(r.state.lev.budget, 1_000_000_000);
});
