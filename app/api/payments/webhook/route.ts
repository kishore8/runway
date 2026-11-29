import { NextResponse } from 'next/server';
import { track } from '@/lib/ops/track';
import { webhookSignatureOk } from '@/lib/payments/packs';
import { creditOrder, refundPayment, rzpWebhookSecret } from '@/lib/payments/razorpay';

export const dynamic = 'force-dynamic';

/*
 * Razorpay webhook (Dashboard → Settings → Webhooks):
 *   URL     https://runwaygame.app/api/payments/webhook
 *   Secret  the same value as RAZORPAY_WEBHOOK_SECRET
 *   Events  payment.captured, order.paid, refund.processed
 * The signature over the raw body is checked before anything is trusted. The middleware lets this
 * one path through without an Origin header, because Razorpay's servers send it, not a browser.
 */
export async function POST(req: Request) {
  const raw = await req.text();
  if (raw.length > 100_000) return NextResponse.json({ error: 'too large' }, { status: 413 });
  if (!webhookSignatureOk(raw, req.headers.get('x-razorpay-signature') || '', rzpWebhookSecret())) {
    track('server_error', 'payments/webhook', 'bad signature');
    return NextResponse.json({ error: 'bad signature' }, { status: 401 });
  }
  let ev: any;
  try {
    ev = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: 'bad json' }, { status: 400 });
  }
  const pay = ev?.payload?.payment?.entity;
  try {
    if ((ev.event === 'payment.captured' || ev.event === 'order.paid') && pay?.order_id && pay?.id) {
      const gems = await creditOrder(String(pay.order_id), String(pay.id), Number(pay.amount));
      if (gems < 0) track('server_error', 'payments/webhook', 'credit refused', null, { order: pay.order_id });
    } else if (ev.event === 'refund.processed') {
      const pid = ev?.payload?.refund?.entity?.payment_id;
      if (pid) await refundPayment(String(pid));
    }
    return NextResponse.json({ ok: true });
  } catch (e: any) {
    track('server_error', 'payments/webhook', e?.message || String(e));
    return NextResponse.json({ error: 'retry' }, { status: 500 }); // Razorpay retries failed deliveries
  }
}
