import { test } from 'node:test';
import assert from 'node:assert/strict';
import { missingSides, type Seen } from '../lib/engine/opportunity.ts';
import { audit } from './pros-cons-audit.ts';

const o = (x: Partial<Seen>): Seen => ({ spend: 0, ups: [], downs: [], bet: false, later: false, ...x });
const money = (n: number) => '₹' + n;

test('an option that only hurts says what it saves, from the other options', () => {
  const s = missingSides(o({ downs: ['hype ↓'] }), [o({ spend: 500, ups: ['morale ↑'] }), o({ ups: ['customers ↑'], downs: ['morale ↓↓', 'hype ↓'] })], money);
  assert.equal(s.pro, 'you keep ₹500 the dearest option costs, you avoid morale ↓↓');
  assert.equal(s.con, ''); // its own card already names the harm
});

test('an option that only helps says what it passes up', () => {
  const s = missingSides(o({ ups: ['morale ↑'] }), [o({ ups: ['customers ↑↑↑', 'morale ↑↑'], downs: ['hype ↓'] })], money);
  assert.equal(s.pro, '');
  assert.equal(s.con, 'you pass up customers ↑↑↑');
});

test('an option that already shows both sides is left alone', () => {
  assert.deepEqual(missingSides(o({ ups: ['morale ↑'], downs: ['hype ↓'] }), [o({ spend: 5 })], money), { pro: '', con: '' });
  assert.deepEqual(missingSides(o({ ups: ['morale ↑'], spend: 9 }), [o({})], money), { pro: '', con: '' });
});

test('every option shown in real play has a pro and a con', () => {
  const r = audit(1, 14);
  assert.ok(r.shown > 300, `only ${r.shown} options seen`);
  assert.deepEqual(r.missing.map((x) => `${x.miss}: ${x.title} → ${x.l}`), []);
});
