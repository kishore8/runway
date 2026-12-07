import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireUser, adminClient } from '@/lib/supabase/server';
import { limited } from '@/lib/http/rate';
import { sameOrigin } from '@/lib/http/origin';
import { track } from '@/lib/ops/track';
import { DILEMMAS, STAGES, dilemmaFor, istDay, type Stage } from '@/lib/game/dilemmas';

export const dynamic = 'force-dynamic';
type Stats = { counts: Record<string, number>; mine: number | null; mineId?: string | null; friends: { name: string; choice: number }[] };

async function stats(day: number, userId: string, id: string): Promise<Stats> {
  const v2 = await adminClient().rpc('dilemma_stats_v2', { p_day: day, p_user: userId, p_dilemma: id });
  if (!v2.error) return v2.data as Stats;
  // before migration 018: one dilemma per day for everyone
  const v1 = await adminClient().rpc('dilemma_stats', { p_day: day, p_user: userId });
  if (v1.error) throw v1.error;
  return v1.data as Stats;
}

const stageOf = (v: string | null): Stage => (STAGES.includes(v as Stage) ? (v as Stage) : 'grow');
const view = (d: ReturnType<typeof dilemmaFor>, s: Stats, answered: boolean) => ({
  dilemma: { day: d.day, id: d.id, stage: d.stage, title: d.title, text: d.text, c: d.c, note: answered ? d.note : null },
  mine: answered ? s.mine : null,
  counts: answered ? s.counts : null,
  friends: answered ? s.friends : [],
});

/** Today's dilemma for your stage. The split and your friends' answers show only after you answer. */
export async function GET(req: Request) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: 'sign in first' }, { status: 401 });
  if (await limited('dlm:' + user.id, 30, 60_000)) return NextResponse.json({ error: 'slow down' }, { status: 429 });
  const day = istDay();
  let d = dilemmaFor(day, stageOf(new URL(req.url).searchParams.get('stage')));
  try {
    let s = await stats(day, user.id, d.id);
    // already answered today: keep showing the one they answered, even if their stage changed since
    if (s.mine != null && s.mineId && s.mineId !== d.id) {
      const was = DILEMMAS.find((x) => x.id === s.mineId);
      if (was) { d = { day, stage: was.st[0], ...was }; s = await stats(day, user.id, d.id); }
    }
    return NextResponse.json(view(d, s, s.mine != null));
  } catch (e: any) {
    track('server_error', 'dilemma/get', e?.message || String(e), user.id);
    return NextResponse.json({ error: 'The daily dilemma is not available right now.' }, { status: 503 });
  }
}

const Body = z.object({ choice: z.number().int().min(0).max(4), stage: z.enum(['start', 'grow', 'scale', 'public']).default('grow') }).strict();

/** Answer today's dilemma (once a day). */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ error: 'bad origin' }, { status: 403 });
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: 'sign in first' }, { status: 401 });
  if (await limited('dlmw:' + user.id, 10, 60_000)) return NextResponse.json({ error: 'slow down' }, { status: 429 });
  const b = Body.safeParse(await req.json().catch(() => null));
  if (!b.success) return NextResponse.json({ error: 'pick one of the options' }, { status: 400 });
  const d = dilemmaFor(istDay(), b.data.stage);
  if (b.data.choice >= d.c.length) return NextResponse.json({ error: 'pick one of the options' }, { status: 400 });
  try {
    let ins = await adminClient().from('dilemma_votes').insert({ day: d.day, user_id: user.id, choice: b.data.choice, dilemma: d.id });
    if (ins.error && /column .*dilemma/i.test(ins.error.message)) ins = await adminClient().from('dilemma_votes').insert({ day: d.day, user_id: user.id, choice: b.data.choice });
    if (ins.error && !/duplicate|unique/i.test(ins.error.message)) throw ins.error;
    const s = await stats(d.day, user.id, d.id);
    return NextResponse.json(view(d, s, true));
  } catch (e: any) {
    track('server_error', 'dilemma/post', e?.message || String(e), user.id);
    return NextResponse.json({ error: 'Could not save your answer. Try again.' }, { status: 503 });
  }
}
