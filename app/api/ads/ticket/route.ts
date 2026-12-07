import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireUser } from '@/lib/supabase/server';
import { adTicket } from '@/lib/game/liveops';
import { limited } from '@/lib/http/rate';

import { ADS_ENABLED } from '@/lib/ads-config';
export const dynamic = 'force-dynamic';
const Body = z.object({ kind: z.enum(['wildcard', 'boost', 'gems', 'skip', 'ask']) });

/** Called right before a rewarded ad is shown. */
export async function POST(req: Request) {
  if (!ADS_ENABLED) return NextResponse.json({ error: 'ads are off' }, { status: 404 });
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: 'sign in first' }, { status: 401 });
  if (await limited('ad:' + user.id, 8, 60_000)) return NextResponse.json({ error: 'slow down' }, { status: 429 });
  const body = Body.safeParse(await req.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: 'bad reward' }, { status: 400 });
  const r = await adTicket(user.id, body.data.kind);
  return NextResponse.json(r, { status: r.error ? 429 : 200 });
}
