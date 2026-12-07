import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireUser } from '@/lib/supabase/server';
import { limited } from '@/lib/http/rate';
import { readFeed, react, REACTS } from '@/lib/game2/social';

export const dynamic = 'force-dynamic';

/** News from your league friends' companies. */
export async function GET() {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: 'sign in first' }, { status: 401 });
  if (await limited('feed:' + user.id, 30, 60_000)) return NextResponse.json({ error: 'slow down' }, { status: 429 });
  try {
    return NextResponse.json(await readFeed(user.id));
  } catch {
    return NextResponse.json({ friends: 0, items: [], off: true });
  }
}

const Body = z.object({ id: z.number().int().positive(), r: z.enum(REACTS) });

/** React to an item. */
export async function POST(req: Request) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: 'sign in first' }, { status: 401 });
  if (await limited('feedw:' + user.id, 40, 60_000)) return NextResponse.json({ error: 'slow down' }, { status: 429 });
  const b = Body.safeParse(await req.json().catch(() => null));
  if (!b.success) return NextResponse.json({ error: 'invalid reaction' }, { status: 400 });
  try {
    const r = await react(user.id, b.data.id, b.data.r);
    if ((r as any).error) return NextResponse.json(r, { status: 400 });
    return NextResponse.json({ ok: true, ...(await readFeed(user.id)) });
  } catch {
    return NextResponse.json({ error: 'The feed is not available right now.' }, { status: 503 });
  }
}
