import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireUser } from '@/lib/supabase/server';
import { limited } from '@/lib/http/rate';
import { track } from '@/lib/ops/track';
import { myLeagues, createLeague, joinLeague, leaveLeague, publicLeagues } from '@/lib/game2/leagues';
import { cleanCode, LEAGUE_LIMITS } from '@/lib/game2/league-rank';

export const dynamic = 'force-dynamic';

const Body = z.discriminatedUnion('op', [
  z.object({ op: z.literal('create'), name: z.string().trim().min(LEAGUE_LIMITS.nameMin).max(LEAGUE_LIMITS.nameMax), public: z.boolean().default(false) }),
  z.object({ op: z.literal('join'), code: z.string().max(12) }),
  z.object({ op: z.literal('leave'), id: z.string().uuid() }),
]);

/** Your private leagues with this week's and this season's tables. */
export async function GET() {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: 'sign in first' }, { status: 401 });
  if (await limited('lg:' + user.id, 30, 60_000)) return NextResponse.json({ error: 'slow down' }, { status: 429 });
  try {
    const [mine, pub] = await Promise.all([myLeagues(user.id), publicLeagues().catch(() => [])]);
    return NextResponse.json({ ...mine, publicLeagues: pub });
  } catch (e: any) {
    track('server_error', 'leagues/get', e?.message || String(e), user.id);
    return NextResponse.json({ error: 'Leagues are not available right now.' }, { status: 503 });
  }
}

/** Create, join or leave a league. */
export async function POST(req: Request) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: 'sign in first' }, { status: 401 });
  if (await limited('lgw:' + user.id, 10, 60_000)) return NextResponse.json({ error: 'slow down' }, { status: 429 });
  const b = Body.safeParse(await req.json().catch(() => null));
  if (!b.success) return NextResponse.json({ error: `League names are ${LEAGUE_LIMITS.nameMin} to ${LEAGUE_LIMITS.nameMax} characters.` }, { status: 400 });
  try {
    const d = b.data;
    if (d.op === 'create') {
      const r = await createLeague(user.id, d.name, d.public);
      if (r.error) return NextResponse.json({ error: r.error }, { status: 400 });
      return NextResponse.json({ ok: true, code: r.code, ...(await myLeagues(user.id)) });
    }
    if (d.op === 'join') {
      const code = cleanCode(d.code);
      if (!code) return NextResponse.json({ error: 'League codes are 6 letters and numbers.' }, { status: 400 });
      const r = await joinLeague(user.id, code);
      if (r.error) return NextResponse.json({ error: r.error }, { status: 400 });
      return NextResponse.json({ ok: true, joined: r.name, already: r.already, ...(await myLeagues(user.id)) });
    }
    await leaveLeague(user.id, d.id);
    return NextResponse.json({ ok: true, ...(await myLeagues(user.id)) });
  } catch (e: any) {
    track('server_error', 'leagues/post', e?.message || String(e), user.id);
    return NextResponse.json({ error: 'Leagues are not available right now.' }, { status: 503 });
  }
}
