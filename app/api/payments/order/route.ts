import { NextResponse } from 'next/server';
import { requireUser } from '@/lib/supabase/server';
import { CONFIG } from '@/lib/game/liveops';
import { limited, ipOf } from '@/lib/http/rate';

export const dynamic = 'force-dynamic';

/*
 * Gem packs for real money. Off until PAYMENTS_ENABLED=true.
 * To turn on: create a Razorpay order here (server-side, with RAZORPAY_KEY_SECRET), insert a `purchases`
 * row with status 'created', open Razorpay Checkout in the browser, and credit gems ONLY from a
 * verified webhook (payment.captured, signature checked with RAZORPAY_WEBHOOK_SECRET), never from the browser.
 */
const PACKS = [
  { sku: 'gems_80', gems: 80, paise: 4900 },
  { sku: 'gems_250', gems: 250, paise: 14900 },
  { sku: 'gems_700', gems: 700, paise: 39900 },
];

export async function POST() {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: 'sign in first' }, { status: 401 });
  if (await limited('pay:' + user.id, 5, 60000)) return NextResponse.json({ error: 'slow down' }, { status: 429 });
  if (!CONFIG.paymentsEnabled) return NextResponse.json({ error: "gem packs are coming soon", packs: PACKS }, { status: 503 });
  return NextResponse.json({ error: 'payments are not wired up yet' }, { status: 501 });
}
