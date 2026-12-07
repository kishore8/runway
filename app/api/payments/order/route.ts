import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireUser } from '@/lib/supabase/server';
import { CONFIG } from '@/lib/game/liveops';
import { limited } from '@/lib/http/rate';
import { track } from '@/lib/ops/track';
import { PACKS, packBySku } from '@/lib/payments/packs';
import { createOrder, razorpayReady, rzpKeyId } from '@/lib/payments/razorpay';

export const dynamic = 'force-dynamic';

/*
 * Gem packs for real money (Razorpay). Off until PAYMENTS_ENABLED=true and the Razorpay keys are set.
 * The price comes from PACKS on the server; the browser only says which pack. Gems are credited by
 * /api/payments/verify (signature checked) or the Razorpay webhook, whichever arrives first, exactly once.
 */
const Body = z.object({ sku: z.string().max(20) });

export async function POST(req: Request) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: 'sign in first' }, { status: 401 });
  if ((user as any).is_anonymous) return NextResponse.json({ error: 'Save your company to your Google account before buying gems.' }, { status: 403 });
  if (await limited('pay:' + user.id, 5, 60_000)) return NextResponse.json({ error: 'slow down' }, { status: 429 });
  if (!CONFIG.paymentsEnabled || !razorpayReady()) return NextResponse.json({ error: 'Gem packs are coming soon.', packs: PACKS }, { status: 503 });
  const b = Body.safeParse(await req.json().catch(() => null));
  const pack = b.success ? packBySku(b.data.sku) : null;
  if (!pack) return NextResponse.json({ error: 'No such gem pack.' }, { status: 400 });
  try {
    const o = await createOrder(user.id, pack);
    return NextResponse.json({ ok: true, key: rzpKeyId(), orderId: o.orderId, amount: o.amount, currency: 'INR', gems: pack.gems, label: pack.label, email: user.email || '' });
  } catch (e: any) {
    track('server_error', 'payments/order', e?.message || String(e), user.id);
    return NextResponse.json({ error: 'Could not start the payment. Try again in a minute.' }, { status: 502 });
  }
}
