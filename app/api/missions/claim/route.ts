import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireUser } from '@/lib/supabase/server';
import { loadActive } from '@/lib/game/store';
import { claimMission } from '@/lib/game/liveops';
import { limited } from '@/lib/http/rate';

export const dynamic = 'force-dynamic';
const Body = z.object({ id: z.string().regex(/^[a-z0-9]{2,20}$/) });

export async function POST(req: Request) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: 'sign in first' }, { status: 401 });
  if (await limited('claim:' + user.id, 10, 60_000)) return NextResponse.json({ error: 'slow down' }, { status: 429 });
  const body = Body.safeParse(await req.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: 'bad mission' }, { status: 400 });
  const row = await loadActive(user.id);
  const r = await claimMission(user.id, row?.id || null, row?.state || null, body.data.id);
  return NextResponse.json(r, { status: r.error ? 400 : 200 });
}
