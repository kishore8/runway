import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireUser } from '@/lib/supabase/server';
import { track } from '@/lib/ops/track';
import { limited, ipOf } from '@/lib/http/rate';
import { sameOrigin } from '@/lib/http/origin';
import { STEPS } from '@/lib/client/funnel';

export const dynamic = 'force-dynamic';
const Body = z
  .object({
    f: z.string().regex(/^[a-z0-9]{8,24}$/), // random id of this browser's first game (localStorage), not a person
    k: z.enum(STEPS),
    sector: z.string().regex(/^[a-z0-9_-]{1,40}$/i).optional(),
    t: z.number().int().min(0).max(30 * 86400), // seconds of visible play so far
    el: z.number().int().min(0).max(30 * 86400), // seconds since the game first opened in this browser
  })
  .strict();

/** One row per first-session step a new player reaches, for "First session" on /admin/health. */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ ok: false }, { status: 403 });
  if (await limited('step:' + ipOf(req), 40, 600_000)) return NextResponse.json({ ok: false }, { status: 429 });
  const b = Body.safeParse(await req.json().catch(() => null));
  if (!b.success) return NextResponse.json({ ok: false }, { status: 400 });
  const user = await requireUser().catch(() => null);
  track('step', b.data.k, '', user?.id, { f: b.data.f, t: b.data.t, el: b.data.el, sector: b.data.sector, build: process.env.NEXT_PUBLIC_BUILD });
  return NextResponse.json({ ok: true });
}
