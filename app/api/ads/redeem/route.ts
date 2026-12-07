import { NextResponse } from 'next/server';
import { track } from '@/lib/ops/track';
import { z } from 'zod';
import { requireUser } from '@/lib/supabase/server';
import { loadActive, saveGame, logAction, forClient } from '@/lib/game/store';
import { slotOf } from '@/lib/game/slot';
import { redeemTicket, CONFIG } from '@/lib/game/liveops';
import { grantBoost, grantSkip } from '@/lib/engine/core';
import { limited, ipOf } from '@/lib/http/rate';

import { ADS_ENABLED } from '@/lib/ads-config';
export const dynamic = 'force-dynamic';
const Body = z.object({ ticket: z.string().uuid() });

/** Called when the ad network reports the rewarded ad was watched. */
export async function POST(req: Request) {
  if (!ADS_ENABLED) return NextResponse.json({ error: 'ads are off' }, { status: 404 });
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: 'sign in first' }, { status: 401 });
  if (await limited('adr:' + user.id, 8, 60000)) return NextResponse.json({ error: 'slow down' }, { status: 429 });
  const body = Body.safeParse(await req.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: 'bad ticket' }, { status: 400 });
  const r = await redeemTicket(user.id, body.data.ticket);
  if (r.error || !r.kind) return NextResponse.json({ error: r.error }, { status: 400 });
  if (r.kind !== 'boost' && r.kind !== 'skip') return NextResponse.json({ ok: true, kind: r.kind });

  const row = await loadActive(user.id, slotOf(req));
  if (!row) return NextResponse.json({ error: 'no active company' }, { status: 404 });
  const now = Date.now();
  const b = r.kind === 'skip' ? grantSkip(row.state, CONFIG.skipSeconds, now) : grantBoost(row.state, CONFIG.boostSeconds, now);
  if ('error' in b && b.error) return NextResponse.json({ error: b.error }, { status: 400 });
  if (!(await saveGame(row, b.state))) return (track('save_conflict', 'ads/redeem', '', user.id), NextResponse.json({ error: 'conflict, reload' }, { status: 409 }));
  await logAction(row, r.kind === 'skip' ? 'adSkip' : 'adBoost', { ticket: body.data.ticket });
  return NextResponse.json({ ok: true, kind: r.kind, state: forClient(b.state), events: b.events });
}
