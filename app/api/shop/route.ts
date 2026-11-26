import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireUser, adminClient } from '@/lib/supabase/server';
import { SKINS, addGems, buyWildcard } from '@/lib/game/liveops';
import { limited } from '@/lib/http/rate';

export const dynamic = 'force-dynamic';
const Body = z.discriminatedUnion('op', [
  z.object({ op: z.literal('buySkin'), id: z.string().max(20) }),
  z.object({ op: z.literal('equip'), id: z.string().max(20) }),
  z.object({ op: z.literal('wildcard') }),
]);

/** Spend gems: campus skins and extra wildcards. */
export async function POST(req: Request) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: 'sign in first' }, { status: 401 });
  if (limited('shop:' + user.id, 10, 60_000)) return NextResponse.json({ error: 'slow down' }, { status: 429 });
  const body = Body.safeParse(await req.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: 'bad request' }, { status: 400 });
  const db = adminClient();
  const b = body.data;
  if (b.op === 'wildcard') {
    const r = await buyWildcard(user.id);
    return NextResponse.json(r, { status: r.error ? 400 : 200 });
  }
  const skin = SKINS.find((s) => s.id === b.id);
  if (!skin) return NextResponse.json({ error: 'no such skin' }, { status: 400 });
  const { data: p } = await db.from('profiles').select('skins').eq('id', user.id).maybeSingle();
  const owned: string[] = p?.skins || ['classic'];
  if (b.op === 'equip') {
    if (!owned.includes(skin.id)) return NextResponse.json({ error: 'buy it first' }, { status: 400 });
    await db.from('profiles').update({ skin: skin.id }).eq('id', user.id);
    return NextResponse.json({ ok: true });
  }
  if (owned.includes(skin.id)) return NextResponse.json({ error: 'already yours' }, { status: 400 });
  const left = await addGems(user.id, -skin.gems);
  if (left < 0) return NextResponse.json({ error: 'not enough gems' }, { status: 400 });
  const { error } = await db.from('profiles').update({ skins: [...owned, skin.id], skin: skin.id }).eq('id', user.id);
  if (error) {
    await addGems(user.id, skin.gems);
    return NextResponse.json({ error: 'try again' }, { status: 500 });
  }
  return NextResponse.json({ ok: true, gems: left });
}
