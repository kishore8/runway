import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireUser } from '@/lib/supabase/server';
import { track } from '@/lib/ops/track';
import { limited, ipOf } from '@/lib/http/rate';
import { sameOrigin } from '@/lib/http/origin';

export const dynamic = 'force-dynamic';
const Body = z
  .object({
    s: z.string().regex(/^[a-z0-9]{8,24}$/), // random per browser session (sessionStorage), not a person
    dev: z.enum(['phone', 'tablet', 'desktop']),
    w: z.number().int().min(0).max(10000),
    path: z.string().max(60),
  })
  .strict();

/** One row per browser session that opens the site: device type and rounded screen width, for the funnel on /admin/health. */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ ok: false }, { status: 403 });
  if (await limited('visit:' + ipOf(req), 20, 600_000)) return NextResponse.json({ ok: false }, { status: 429 });
  const b = Body.safeParse(await req.json().catch(() => null));
  if (!b.success) return NextResponse.json({ ok: false }, { status: 400 });
  const user = await requireUser().catch(() => null);
  const path = b.data.path.split('?')[0].replace(/\/join\/.*/, '/join').slice(0, 40);
  track('visit', path, '', user?.id, { s: b.data.s, dev: b.data.dev, w: Math.round(b.data.w / 100) * 100 });
  return NextResponse.json({ ok: true });
}
