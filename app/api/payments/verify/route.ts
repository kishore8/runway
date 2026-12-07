import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireUser } from '@/lib/supabase/server';
import { limited } from '@/lib/http/rate';
import { track } from '@/lib/ops/track';
import { checkoutSignatureOk } from '@/lib/payments/packs';
import { creditOrder, orderAmount, rzpKeySecret } from '@/lib/payments/razorpay';
import { wallet } from '@/lib/game/liveops';

export const dynamic = 'force-dynamic';

const Body = z.object({
  razorpay_order_id: z.string().max(64),
  razorpay_payment_id: z.string().max(64),
  razorpay_signature: z.string().max(128),
});

/** Called by the browser when Razorpay Checkout succeeds. Credits gems once, after checking Razorpay's signature. */
export async function POST(req: Request) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: 'sign in first' }, { status: 401 });
  if (await limited('payv:' + user.id, 10, 60_000)) return NextResponse.json({ error: 'slow down' }, { status: 429 });
  const b = Body.safeParse(await req.json().catch(() => null));
  if (!b.success) return NextResponse.json({ error: 'bad payment details' }, { status: 400 });
  const { razorpay_order_id: o, razorpay_payment_id: p, razorpay_signature: sig } = b.data;
  if (!checkoutSignatureOk(o, p, sig, rzpKeySecret())) {
    track('server_error', 'payments/verify', 'bad signature', user.id, { order: o });
    return NextResponse.json({ error: 'We could not confirm this payment. If you were charged, gems arrive within a few minutes, or write to support.' }, { status: 400 });
  }
  try {
    const amount = await orderAmount(o, user.id); // our own record, never the browser's
    if (amount === null) return NextResponse.json({ error: 'Unknown order.' }, { status: 400 });
    const gems = await creditOrder(o, p, amount);
    if (gems < 0) {
      track('server_error', 'payments/verify', 'credit refused', user.id, { order: o });
      return NextResponse.json({ error: 'We could not match this payment. Write to support and we will sort it out.' }, { status: 400 });
    }
    return NextResponse.json({ ok: true, gems, wallet: await wallet(user.id) });
  } catch (e: any) {
    track('server_error', 'payments/verify', e?.message || String(e), user.id, { order: o });
    return NextResponse.json({ error: 'Payment received. Your gems will arrive within a few minutes.' }, { status: 502 });
  }
}
