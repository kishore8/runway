// Investor questions come from your company: its numbers, its decisions, what the money is for.
import test from 'node:test';
import assert from 'node:assert/strict';
import { pitchQs } from '../lib/engine/pitchq.ts';
import { missChance, outlook } from '../lib/engine/pitch-stance.ts';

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
  const b = pitchQs({ ...base, profitable: true, ltvcac: 4, rival: { n: 'Lapaak', cheaper: true, strong: true, knows: '' } }).slice(0, 3).map((q) => q.k).join();
  assert.notEqual(a, b);
});

test('the question about your decision quotes it, and a blunder is harder to defend than a mistake', () => {
  const q = pitchQs({ ...base, worst: { when: 'Mar 2028', quote: 'Cut marketing to zero', mark: 'mistake' } }).find((x) => x.k === 'decision')!;
  assert.match(q.q, /Mar 2028.*Cut marketing to zero/);
  const worse = pitchQs({ ...base, worst: { when: 'Mar 2028', quote: 'Cut marketing to zero', mark: 'blunder' } }).find((x) => x.k === 'decision')!;
  assert.ok(worse.s < q.s);
});

test('the straight answer about the money names the real problem', () => {
  const q = pitchQs({ ...base, need: { ev: 'outage', why: 'capacity at 95%' } }).find((x) => x.k === 'use')!;
  assert.match(q.a.find((a) => a[2] === 'plan')![0], /capacity/i);
});

test('every question offers a straight answer, a promise and a bold claim, and knows how strong you are', () => {
  const all = [
    ...pitchQs({ ...base, rw: 3, burnMult: 4, ltvcac: 0.8, churn: 9, topShare: 0.5, fired12: 3, disc: 20, raised: 1, growthSinceRound: 0.2, growth: 0.01, growthPrev: 0.09, heads: 2,
      worst: { when: 'x', quote: 'y', mark: 'blunder' }, rival: { n: 'Lapaak', cheaper: true, strong: true, knows: 'You discount' }, need: { ev: 'rival', why: '' }, gap: { n: 'Lab', why: '' },
      chain: { unset: ['Riders', 'Stores'], weak: { t: 'Riders', n: 'Fleet', fails: 2 }, agents: 3, sector: 'x' } }),
    ...pitchQs({ ...base, profitable: true, ltvcac: 4, heads: 9, chain: { unset: ['Riders', 'Stores'], weak: null, agents: 0, sector: 'x' } }), ...pitchQs({ ...base, rw: 24 }),
  ];
  assert.ok(new Set(all.map((q) => q.k)).size >= 20);
  for (const q of all) {
    assert.deepEqual(q.a.map((a) => a[2]).sort(), ['bold', 'plan', 'promise'], q.k);
    assert.ok(q.s >= 0 && q.s <= 1 && new Set(q.a.map((a) => a[0])).size === 3, `${q.k} ${q.s}`);
  }
});

test('no kind of answer is right for every company', () => {
  const w = { s: 0.5, word: 0.5, morale: 65 };
  const mean = (k: any, x: any) => { const o = outlook(k, { ...w, ...x }); return o.odds * o.win + (1 - o.odds) * o.lose; };
  assert.ok(mean('bold', { s: 0.95 }) > mean('plan', { s: 0.95 }) - 2, 'a strong company can afford to be bold');
  assert.ok(mean('bold', { s: 0.1 }) < 0 && mean('plan', { s: 0.1 }) > 0, 'a weak one cannot');
  assert.ok(outlook('plan', w).cut > 0 && outlook('promise', w).cut === 0 && outlook('promise', w).morale < 0, 'the certain answers cost price or morale');
  assert.ok(outlook('promise', { ...w, word: 0.2 }).win < outlook('promise', w).win, 'a founder who breaks promises is believed less');
  assert.ok(missChance({ growth: 0.12, morale: 70 }) < missChance({ growth: 0, morale: 30 }), 'a growing company is likelier to deliver');
});
