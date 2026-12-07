import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireUser } from '@/lib/supabase/server';
import { limited } from '@/lib/http/rate';
import { redeemTicket, asksLeft, CONFIG } from '@/lib/game2/liveops';
import { loadActive, save } from '@/lib/game2/store';
import { slotOf } from '@/lib/game2/slot';
import { soonerBy, view } from '@/lib/engine2/game/api';
import { ADS_ENABLED } from '@/lib/ads-config';

export const dynamic = 'force-dynamic';
const Body = z.object({ ticket: z.string().uuid() });

/** Claim the reward for an ad that finished: the next month comes sooner, or more questions today. */
export async function POST(req: Request) {
  if (!ADS_ENABLED) return NextResponse.json({ error: 'ads are off' }, { status: 404 });
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: 'sign in first' }, { status: 401 });
  if (await limited('adr:' + user.id, 10, 60000)) return NextResponse.json({ error: 'slow down' }, { status: 429 });
  const b = Body.safeParse(await req.json().catch(() => null));
  if (!b.success) return NextResponse.json({ error: 'invalid ticket' }, { status: 400 });
  const r = await redeemTicket(user.id, b.data.ticket);
  if (r.error) return NextResponse.json(r, { status: 400 });
  if (r.kind === 'ask') return NextResponse.json({ ok: true, left: await asksLeft(user.id) });
  const row = await loadActive(user.id, slotOf(req));
  if (!row) return NextResponse.json({ error: 'no active company' }, { status: 404 });
  const s = structuredClone(row.state), now = Date.now();
  soonerBy(s, CONFIG.skipMinutes * 60e3, now);
  if (!(await save(row, s))) return NextResponse.json({ error: 'try again' }, { status: 409 });
  return NextResponse.json({ ok: true, view: view(s, now) });
}
