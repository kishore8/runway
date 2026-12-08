// Investor questions come from your company: its numbers, its decisions, what the money is for.
import test from 'node:test';
import assert from 'node:assert/strict';
import { pitchQs } from '../lib/engine/pitchq.ts';

const base: any = { money: (n: number) => '₹' + n, U: 'customers', co: 'K', rw: 12, profitable: false, burnMult: 1.2, growth: 0.06, growthPrev: 0.05, seasonLow: false,
  ltvcac: 2, cac: 1000, ltv: 2000, churn: 3, own: 70, raised: 0, growthSinceRound: null, worst: null, fired12: 0, disc: 0, rival: null, need: null, gap: null, topShare: 0.1, topName: 'A', cities: 1, heads: 6 };

test('each question exists only when it is true for the company', () => {
  const ks = (x: any) => pitchQs({ ...base, ...x }).map((q) => q.k);
  assert.ok(ks({ rw: 4 }).includes('late'));
  assert.ok(!ks({ rw: 12 }).includes('late'));
  assert.ok(ks({ growth: 0.01, growthPrev: 0.09 }).includes('slowing'));
  assert.ok(ks({ worst: { when: 'Mar 2028', quote: 'Cut marketing to zero', mark: 'blunder' } }).includes('decision'));
  assert.ok(ks({ gap: { n: 'IMTO Licence', why: 'x' } }).includes('gap'));
  assert.ok(ks({ profitable: true }).includes('profitable'));
});

test('different companies hear different questions', () => {
  const a = pitchQs({ ...base, rw: 3, ltvcac: 0.8 }).slice(0, 3).map((q) => q.k).join();
  const b = pitchQs({ ...base, profitable: true, ltvcac: 4, rival: { n: 'Jaldi', cheaper: true, strong: true, knows: '' } }).slice(0, 3).map((q) => q.k).join();
  assert.notEqual(a, b);
});

test('the question about your decision quotes it, and owning it scores best', () => {
  const q = pitchQs({ ...base, worst: { when: 'Mar 2028', quote: 'Cut marketing to zero', mark: 'mistake' } }).find((x) => x.k === 'decision')!;
  assert.match(q.q, /Mar 2028.*Cut marketing to zero/);
  const best = q.a.slice().sort((a, b) => b[1] - a[1])[0][0];
  assert.match(best, /Own it/);
});

test('"how will you use the money" is right only when it fixes the real problem', () => {
  const q = pitchQs({ ...base, need: { ev: 'outage', why: 'capacity at 95%' } }).find((x) => x.k === 'use')!;
  const best = q.a.slice().sort((a, b) => b[1] - a[1])[0][0];
  assert.match(best, /capacity/i);
});
