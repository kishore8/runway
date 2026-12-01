import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireUser, adminClient } from '@/lib/supabase/server';
import { limited } from '@/lib/http/rate';
import { sameOrigin } from '@/lib/http/origin';
import { track } from '@/lib/ops/track';
import { dilemmaFor, istDay } from '@/lib/game/dilemmas';

export const dynamic = 'force-dynamic';

async function stats(day: number, userId: string) {
  const { data, error } = await adminClient().rpc('dilemma_stats', { p_day: day, p_user: userId });
  if (error) throw error;
  return data as { counts: Record<string, number>; mine: number | null; friends: { name: string; choice: number }[] };
}

/** Today's dilemma. The split and your friends' answers are only shown after you answer. */
export async function GET() {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: 'sign in first' }, { status: 401 });
  if (await limited('dlm:' + user.id, 30, 60_000)) return NextResponse.json({ error: 'slow down' }, { status: 429 });
  const d = dilemmaFor(istDay());
  try {
    const s = await stats(d.day, user.id);
    const answered = s.mine !== null && s.mine !== undefined;
    return NextResponse.json({ dilemma: { day: d.day, title: d.title, text: d.text, c: d.c, note: answered ? d.note : null }, mine: answered ? s.mine : null, counts: answered ? s.counts : null, friends: answered ? s.friends : [] });
  } catch (e: any) {
    track('server_error', 'dilemma/get', e?.message || String(e), user.id);
    return NextResponse.json({ error: 'The daily dilemma is not available right now.' }, { status: 503 });
  }
}

const Body = z.object({ choice: z.number().int().min(0).max(4) }).strict();

/** Answer today's dilemma (once). */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ error: 'bad origin' }, { status: 403 });
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: 'sign in first' }, { status: 401 });
  if (await limited('dlmw:' + user.id, 10, 60_000)) return NextResponse.json({ error: 'slow down' }, { status: 429 });
  const b = Body.safeParse(await req.json().catch(() => null));
  const d = dilemmaFor(istDay());
  if (!b.success || b.data.choice >= d.c.length) return NextResponse.json({ error: 'pick one of the options' }, { status: 400 });
  try {
    const { error } = await adminClient().from('dilemma_votes').insert({ day: d.day, user_id: user.id, choice: b.data.choice });
    if (error && !/duplicate|unique/i.test(error.message)) throw error;
    const s = await stats(d.day, user.id);
    return NextResponse.json({ dilemma: { day: d.day, title: d.title, text: d.text, c: d.c, note: d.note }, mine: s.mine, counts: s.counts, friends: s.friends });
  } catch (e: any) {
    track('server_error', 'dilemma/post', e?.message || String(e), user.id);
    return NextResponse.json({ error: 'Could not save your answer. Try again.' }, { status: 503 });
  }
}
