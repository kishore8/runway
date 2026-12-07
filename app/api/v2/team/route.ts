import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireUser } from '@/lib/supabase/server';
import { limited } from '@/lib/http/rate';
import { loadActive } from '@/lib/game2/store';
import { joinTeam, leaveTeam, members } from '@/lib/game2/team';
import { cleanCode } from '@/lib/game2/league-rank';

export const dynamic = 'force-dynamic';
const Body = z.object({ op: z.enum(['join', 'leave']), code: z.string().max(12).optional() });

/** Join a friend's team company with its code, or leave yours. */
export async function POST(req: Request) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: 'sign in first' }, { status: 401 });
  if (await limited('g2team:' + user.id, 20, 60000)) return NextResponse.json({ error: 'slow down' }, { status: 429 });
  const b = Body.safeParse(await req.json().catch(() => null));
  if (!b.success) return NextResponse.json({ error: 'invalid request' }, { status: 400 });
  if (b.data.op === 'join') {
    const code = cleanCode(b.data.code);
    if (!code) return NextResponse.json({ error: 'Team codes are six letters and numbers.' }, { status: 400 });
    const r = await joinTeam(user.id, code);
    return r.error ? NextResponse.json(r, { status: 400 }) : NextResponse.json(r);
  }
  const row = await loadActive(user.id, 'team');
  if (!row) return NextResponse.json({ error: 'You are not in a team company.' }, { status: 404 });
  await leaveTeam(user.id, row);
  return NextResponse.json({ ok: true });
}

export async function GET() {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: 'sign in first' }, { status: 401 });
  const row = await loadActive(user.id, 'team');
  return NextResponse.json(row ? { code: row.team_code, crew: await members(row.id), owner: row.user_id === user.id } : { code: null, crew: [] });
}
