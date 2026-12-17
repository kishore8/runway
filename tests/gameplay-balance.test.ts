// Growth slows as a company gets bigger, weekly news stays in its own country, and the co-founder's label fits the founder's story.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
import { ORIGIN_KEYS } from '../lib/engine/origins.ts';
const X = E as any, now = 1_800_000_000_000;
const start = (o: object = {}) => E.newGame({ name: 'Asha', co: 'Kite', city: 'Pune', sector: 'saas', year: 2026, seed: 5, now, country: 'in', ...o } as any).state as any;

test('the bigger the company, the smaller the share a month adds', () => {
  const at = (arr: number) => X._test.scaleDrag(arr);
  assert.equal(at(1e7), 1, 'no brake on a young campus');
  assert.equal(at(2e7), 1);
  const steps = [5e7, 5e8, 5e9, 1e10].map(at);
  steps.reduce((a, b) => (assert.ok(b < a && b > 0.1, `${b} after ${a}`), b), 1);
});

test('weekly news from India reaches companies in India only', () => {
  const card = { title: 'Repo rate cut', text: 'The RBI cut rates.', choices: [{ label: 'Borrow', win: { text: 'Cheap money.', fx: { cash: 500000 } } }, { label: 'Wait', win: { text: 'You wait.', fx: { morale: 2 } } }] };
  const ev = { id: 'w1', headline: 'RBI cuts repo rate', card };
  assert.ok(E.injectLive(start(), ev, now).state.liveCard);
  X.setCountry('us');
  const us = start({ country: 'us', city: X.CITIES[0] });
  const r: any = E.injectLive(us, ev, now).state;
  assert.equal(r.liveCard, undefined); assert.ok(!r.q.includes('live')); assert.deepEqual(r.liveSeen, []);
  assert.ok(E.injectLive(us, { ...ev, country: 'us' }, now).state.liveCard, 'news of its own country would arrive');
  X.setCountry('in');
});

test('the co-founder is introduced the way your story knows them', () => {
  const role = (origin: string, country = 'in') => X.castRole({ origin, country, flags: {} }, 'priya');
  assert.equal(role('laidoff'), 'Your ex tech lead');
  assert.equal(role('student'), 'Your classmate');
  assert.notEqual(role('returnee'), role('returnee', 'us'), 'coming home and moving abroad are different stories');
  for (const k of ORIGIN_KEYS) { assert.ok(role(k), k); if (!['laidoff', 'quit'].includes(k)) assert.ok(!/tech lead/.test(role(k)), k); }
  assert.equal(X.castRole({ origin: 'student', flags: { priya: 'cofounder' } }, 'priya'), 'Your co-founder');
  assert.equal(X.castRole({ origin: 'student', flags: {} }, 'amma'), 'Your mother');
});
