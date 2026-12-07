import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireUser } from '@/lib/supabase/server';
import { limited } from '@/lib/http/rate';
import { adTicket } from '@/lib/game2/liveops';
import { ADS_ENABLED } from '@/lib/ads-config';

export const dynamic = 'force-dynamic';
const Body = z.object({ kind: z.enum(['skip', 'ask']) });

/** Start a rewarded ad: returns a ticket to redeem once the ad has played. */
export async function POST(req: Request) {
  if (!ADS_ENABLED) return NextResponse.json({ error: 'ads are off' }, { status: 404 });
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: 'sign in first' }, { status: 401 });
  if (await limited('adt:' + user.id, 10, 60000)) return NextResponse.json({ error: 'slow down' }, { status: 429 });
  const b = Body.safeParse(await req.json().catch(() => null));
  if (!b.success) return NextResponse.json({ error: 'invalid reward' }, { status: 400 });
  const r = await adTicket(user.id, b.data.kind);
  return r.error ? NextResponse.json(r, { status: 429 }) : NextResponse.json(r);
}
