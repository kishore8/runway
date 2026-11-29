// Gem packs and Razorpay signature checks. No secrets or network here, so it can be tested directly.
import { createHmac, timingSafeEqual } from 'node:crypto';

export interface Pack {
  sku: string;
  gems: number;
  /** Price in paise (₹1 = 100 paise). */
  paise: number;
  label: string;
  /** Shown as a small tag, e.g. "Best value". */
  tag?: string;
}

export const PACKS: readonly Pack[] = [
  { sku: 'gems_80', gems: 80, paise: 4900, label: 'Handful of gems' },
  { sku: 'gems_250', gems: 250, paise: 14900, label: 'Bag of gems', tag: 'Popular' },
  { sku: 'gems_700', gems: 700, paise: 39900, label: 'Chest of gems', tag: 'Best value' },
];

export const packBySku = (sku: string) => PACKS.find((p) => p.sku === sku) || null;

export const rupees = (paise: number) => `₹${(paise / 100).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

function safeEqualHex(a: string, b: string): boolean {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length || !/^[0-9a-f]+$/i.test(a)) return false;
  return timingSafeEqual(Buffer.from(a, 'hex'), Buffer.from(b, 'hex'));
}

/** Checkout success: Razorpay signs "order_id|payment_id" with your key secret. */
export function checkoutSignatureOk(orderId: string, paymentId: string, signature: string, keySecret: string): boolean {
  if (!keySecret || !orderId || !paymentId) return false;
  const want = createHmac('sha256', keySecret).update(`${orderId}|${paymentId}`).digest('hex');
  return safeEqualHex(signature, want);
}

/** Webhooks: Razorpay signs the raw request body with your webhook secret (X-Razorpay-Signature). */
export function webhookSignatureOk(rawBody: string, signature: string, webhookSecret: string): boolean {
  if (!webhookSecret) return false;
  const want = createHmac('sha256', webhookSecret).update(rawBody).digest('hex');
  return safeEqualHex(signature, want);
}
