// A US company going abroad sees India as India (with India's own filings), not "America".
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
import { loc } from '../lib/engine/countries/base.ts';
import { US } from '../lib/engine/countries/us.ts';
import { INDIA_ONLY_STARTS } from '../lib/engine/countries/meta.ts';
const T0 = 1_800_000_000_000;
test('abroad names survive the home country word list', { skip: INDIA_ONLY_STARTS && 'India only for now: no new countries abroad' }, () => {
  const { state } = E.newGame({ name: 'A', co: 'UsCo', city: 'Seattle', sector: 'saas', year: 2026, seed: 3, now: T0, country: 'us', demo: true } as any);
  E.bindView(state);
  const list = (E as any).empireInfo(state).abroad;
  const ind = list.find((x: any) => x.id === 'in');
  assert.ok(ind, 'India is offered');
  assert.ok(!list.some((x: any) => x.id === 'us'), 'not your own country');
  const shown = loc(US as any, ind.name).replace(/⁠/g, '');
  assert.equal(shown, 'India');
  assert.ok(ind.steps.every((st: any) => !/sales tax/i.test(loc(US as any, st.name).replace(/⁠/g, ''))), 'India keeps its own filing names');
});
