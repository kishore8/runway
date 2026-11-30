import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { PACKS, packBySku, rupees, checkoutSignatureOk, webhookSignatureOk } from '../lib/payments/packs.ts';

const sign = (s: string, key: string) => createHmac('sha256', key).update(s).digest('hex');

test('packs: prices are whole rupees, more gems cost less per gem', () => {
  for (const p of PACKS) assert.ok(Number.isInteger(p.paise / 100) && p.gems > 0);
  const per = PACKS.map((p) => p.paise / p.gems);
  for (let i = 1; i < per.length; i++) assert.ok(per[i] < per[i - 1], 'bigger packs should be better value');
  assert.equal(packBySku('gems_250')?.gems, 250);
  assert.equal(packBySku('gems_999999'), null);
  assert.equal(rupees(14900), '₹149');
});

test('checkout signature: only Razorpay (with our secret) can produce it', () => {
  const secret = 'test_secret_abc';
  const good = sign('order_1|pay_1', secret);
  assert.equal(checkoutSignatureOk('order_1', 'pay_1', good, secret), true);
  assert.equal(checkoutSignatureOk('order_2', 'pay_1', good, secret), false); // reused on another order
  assert.equal(checkoutSignatureOk('order_1', 'pay_1', sign('order_1|pay_1', 'other'), secret), false);
  assert.equal(checkoutSignatureOk('order_1', 'pay_1', good, ''), false); // no secret configured: never ok
  assert.equal(checkoutSignatureOk('order_1', 'pay_1', 'zz', secret), false);
  assert.equal(checkoutSignatureOk('order_1', 'pay_1', good.toUpperCase().slice(1), secret), false);
});

test('webhook signature covers the exact raw body', () => {
  const secret = 'whsec_123';
  const body = JSON.stringify({ event: 'payment.captured', payload: { payment: { entity: { id: 'pay_1', order_id: 'order_1', amount: 14900 } } } });
  assert.equal(webhookSignatureOk(body, sign(body, secret), secret), true);
  assert.equal(webhookSignatureOk(body.replace('14900', '99'), sign(body, secret), secret), false);
  assert.equal(webhookSignatureOk(body, sign(body, secret), ''), false);
});
