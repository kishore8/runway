import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireUser } from '@/lib/supabase/server';
import { track } from '@/lib/ops/track';
import { limited, ipOf } from '@/lib/http/rate';

export const dynamic = 'force-dynamic';
const Body = z.object({ msg: z.string().max(400), where: z.string().max(200).optional(), stack: z.string().max(1200).optional() });

/** Browser errors from the game, reported by window.onerror. Rate limited and trimmed. */
export async function POST(req: Request) {
  if (await limited('cerr:' + ipOf(req), 10, 60_000)) return NextResponse.json({ ok: false }, { status: 429 });
  const b = Body.safeParse(await req.json().catch(() => null));
  if (!b.success) return NextResponse.json({ ok: false }, { status: 400 });
  const user = await requireUser().catch(() => null);
  track('client_error', b.data.where || 'browser', b.data.msg, user?.id, { stack: b.data.stack || '', ua: (req.headers.get('user-agent') || '').slice(0, 160) });
  return NextResponse.json({ ok: true });
}
