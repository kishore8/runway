import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireUser } from '@/lib/supabase/server';
import { limited } from '@/lib/http/rate';
import { makeOffer, myOffers, decideOffer } from '@/lib/game/offers';
import { forClient } from '@/lib/game/store';

export const dynamic = 'force-dynamic';

const Body = z.discriminatedUnion('op', [
  z.object({ op: z.literal('offer'), key: z.string().regex(/^[0-9a-f]{16}$/), price: z.number().int().min(1).max(1e15) }),
  z.object({ op: z.enum(['accept', 'decline', 'withdraw']), id: z.string().uuid() }),
]);

/** Offers for your company, and the ones you have made. */
export async function GET() {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: 'sign in first' }, { status: 401 });
  if (await limited('off:' + user.id, 30, 60_000)) return NextResponse.json({ error: 'slow down' }, { status: 429 });
  try {
    return NextResponse.json(await myOffers(user.id));
  } catch {
    return NextResponse.json({ incoming: [], outgoing: [] });
  }
}

/** Make an offer for a league mate's company, or accept, decline or withdraw one. */
export async function POST(req: Request) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: 'sign in first' }, { status: 401 });
  if (await limited('offw:' + user.id, 10, 60_000)) return NextResponse.json({ error: 'slow down' }, { status: 429 });
  const b = Body.safeParse(await req.json().catch(() => null));
  if (!b.success) return NextResponse.json({ error: 'invalid offer' }, { status: 400 });
  try {
    const d = b.data;
    const r: any = d.op === 'offer' ? await makeOffer(user.id, d.key, d.price) : await decideOffer(user.id, d.id, d.op);
    if (r.error) return NextResponse.json(r, { status: 400 });
    return NextResponse.json({ ok: true, ...(r.state ? { state: forClient(r.state) } : {}), ...(await myOffers(user.id)) });
  } catch {
    return NextResponse.json({ error: 'Offers are not available right now.' }, { status: 503 });
  }
}
