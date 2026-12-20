import { NextResponse } from 'next/server';
import { z } from 'zod';
import { adminClient, requireUser } from '@/lib/supabase/server';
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
    n: z.number().int().min(0).max(80).optional(), // with 'min10': different kinds of sheet opened in the first ten minutes
  })
  .strict();

/** One row per first-session step a new player reaches, for "First session" on /admin/health. */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ ok: false }, { status: 403 });
  if (await limited('step:' + ipOf(req), 40, 600_000)) return NextResponse.json({ ok: false }, { status: 429 });
  const b = Body.safeParse(await req.json().catch(() => null));
  if (!b.success) return NextResponse.json({ ok: false }, { status: 400 });
  const user = await requireUser().catch(() => null);
  // Only acknowledge a saved step. A rejected write may be retried by the client.
  const {f,k,t,el,sector,n}=b.data;
  try {
    const { error } = await adminClient().from('ops_events').insert({
      kind:'step',route:k,msg:'',user_id:user?.id || null,
      meta:{f,t,el,sector,...(n!=null?{n}:{}),build:process.env.NEXT_PUBLIC_BUILD}
    });
    if (!error) return NextResponse.json({ok:true});
    console.error('Opening step rejected', k, error.code);
    return NextResponse.json({ok:false}, {status:503});
  } catch {
    return NextResponse.json({ok:false}, {status:502});
  }
}
