import 'server-only';
import { adminClient } from '@/lib/supabase/server';
import type { Pack } from '@/lib/payments/packs';

/*
 * Razorpay, server side. Keys live only in Vercel:
 *   RAZORPAY_KEY_ID          rzp_test_… or rzp_live_… (also sent to the browser to open Checkout; it is not secret)
 *   RAZORPAY_KEY_SECRET      signs Checkout results; never leaves the server
 *   RAZORPAY_WEBHOOK_SECRET  the secret you type when adding the webhook in the Razorpay dashboard
 */
export const rzpKeyId = () => (process.env.RAZORPAY_KEY_ID || '').trim();
export const rzpKeySecret = () => (process.env.RAZORPAY_KEY_SECRET || '').trim();
export const rzpWebhookSecret = () => (process.env.RAZORPAY_WEBHOOK_SECRET || '').trim();
export const razorpayReady = () => !!(rzpKeyId() && rzpKeySecret());

/** Creates a Razorpay order for a pack and records it as a pending purchase. */
export async function createOrder(userId: string, pack: Pack): Promise<{ orderId: string; amount: number }> {
  const db = adminClient();
  const { data: row, error } = await db.from('purchases')
    .insert({ user_id: userId, provider: 'razorpay', sku: pack.sku, amount_paise: pack.paise, gems: pack.gems, status: 'created' })
    .select('id').single();
  if (error) throw error;
  const auth = Buffer.from(`${rzpKeyId()}:${rzpKeySecret()}`).toString('base64');
  const r = await fetch('https://api.razorpay.com/v1/orders', {
    method: 'POST',
    headers: { authorization: `Basic ${auth}`, 'content-type': 'application/json' },
    body: JSON.stringify({ amount: pack.paise, currency: 'INR', receipt: row.id, notes: { sku: pack.sku, purchase: row.id } }),
    signal: AbortSignal.timeout(10_000),
  });
  const j: any = await r.json().catch(() => ({}));
  if (!r.ok || !j.id) {
    await db.from('purchases').update({ status: 'failed' }).eq('id', row.id);
    throw new Error(`razorpay order ${r.status}: ${j?.error?.description || 'no id'}`);
  }
  await db.from('purchases').update({ provider_order_id: j.id }).eq('id', row.id);
  return { orderId: j.id, amount: pack.paise };
}

/** Credits a paid order exactly once. Returns gems credited (0 = already credited, -1 = unknown order or wrong amount). */
export async function creditOrder(orderId: string, paymentId: string, amount: number): Promise<number> {
  const { data, error } = await adminClient().rpc('credit_purchase', { p_order: orderId, p_payment: paymentId, p_amount: amount });
  if (error) throw error;
  return Number(data);
}

/** Looks up the amount of the order we created (the browser's word is never used for money). */
export async function orderAmount(orderId: string, userId: string): Promise<number | null> {
  const { data } = await adminClient().from('purchases').select('amount_paise').eq('provider_order_id', orderId).eq('user_id', userId).maybeSingle();
  return data ? Number(data.amount_paise) : null;
}

export async function refundPayment(paymentId: string): Promise<number> {
  const { data, error } = await adminClient().rpc('refund_purchase', { p_payment: paymentId });
  if (error) throw error;
  return Number(data);
}
