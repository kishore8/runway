import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireUser } from '@/lib/supabase/server';
import { limited } from '@/lib/http/rate';
import { demoInfo, enterDemo, backDemo } from '@/lib/game/demo-day';
import { loadActive } from '@/lib/game/store';

export const dynamic = 'force-dynamic';

const Body = z.discriminatedUnion('op', [
  z.object({ op: z.literal('enter') }),
  z.object({ op: z.literal('back'), key: z.string().regex(/^[0-9a-f]{16}$/), amount: z.number().int().min(1).max(100) }),
]);

/** This week's demo day: the companies, their backing, and your points left. */
export async function GET() {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: 'sign in first' }, { status: 401 });
  if (await limited('demo:' + user.id, 30, 60_000)) return NextResponse.json({ error: 'slow down' }, { status: 429 });
  try {
    return NextResponse.json(await demoInfo(user.id));
  } catch {
    return NextResponse.json({ available: false });
  }
}

/** Put your own company up, or back someone else's. */
export async function POST(req: Request) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: 'sign in first' }, { status: 401 });
  if (await limited('demow:' + user.id, 20, 60_000)) return NextResponse.json({ error: 'slow down' }, { status: 429 });
  const b = Body.safeParse(await req.json().catch(() => null));
  if (!b.success) return NextResponse.json({ error: 'invalid request' }, { status: 400 });
  try {
    let r: any;
    if (b.data.op === 'enter') {
      const row = await loadActive(user.id, 'main');
      if (!row) return NextResponse.json({ error: 'Start a company first.' }, { status: 400 });
      r = await enterDemo(user.id, row.id, row.state);
    } else r = await backDemo(user.id, b.data.key, b.data.amount);
    if (r.error) return NextResponse.json(r, { status: 400 });
    return NextResponse.json({ ok: true, ...(await demoInfo(user.id)) });
  } catch {
    return NextResponse.json({ error: 'Demo day is not available right now.' }, { status: 503 });
  }
}
