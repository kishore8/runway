import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireUser } from '@/lib/supabase/server';
import { limited } from '@/lib/http/rate';
import { loadActive } from '@/lib/game2/store';
import { slotOf } from '@/lib/game2/slot';
import { ADVISORS, facts, fallback, type Who } from '@/lib/game2/advisor';
import { spendAsk, refundAsk, asksLeft } from '@/lib/game2/liveops';
import { spendAi } from '@/lib/ai/budget';
import { askAdvisor, advisorReady } from '@/lib/ai/advisor';
import { track } from '@/lib/ops/track';

export const dynamic = 'force-dynamic';
export const maxDuration = 30;
const Body = z.object({ who: z.enum(Object.keys(ADVISORS) as [Who, ...Who[]]), q: z.string().trim().min(3).max(300) });

/** Ask an advisor about your company. Advice only: nothing in the game changes. */
export async function POST(req: Request) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: 'sign in first' }, { status: 401 });
  if (await limited('ask:' + user.id, 6, 60_000)) return NextResponse.json({ error: 'slow down' }, { status: 429 });
  const b = Body.safeParse(await req.json().catch(() => null));
  if (!b.success) return NextResponse.json({ error: 'write 3 to 300 characters' }, { status: 400 });
  const row = await loadActive(user.id, slotOf(req));
  if (!row || row.state.phase === 'over') return NextResponse.json({ error: 'no active company' }, { status: 404 });
  const now = Date.now();
  if (!(await spendAsk(user.id))) return NextResponse.json({ error: 'no questions left today', code: 'no_asks', left: 0 }, { status: 429 });
  const local = async (why: string) => { await refundAsk(user.id); const f = fallback(row.state, b.data.who, now); return NextResponse.json({ ...f, ai: false, why, left: await asksLeft(user.id) }); };
  if (!advisorReady()) return local('off');
  if (!(await spendAi(user.id))) return local('budget');
  const who = ADVISORS[b.data.who];
  try {
    const r = await askAdvisor(who, facts(row.state, now), b.data.q);
    track('ai_call', 'ask', b.data.who, user.id, r.tokens);
    return NextResponse.json({ who, text: r.text, ai: true, left: await asksLeft(user.id) });
  } catch (e: any) {
    track('ai_fail', 'ask', `${e?.status || ''} ${String(e?.message || e)}`.trim(), user.id);
    return local('error');
  }
}

export async function GET() {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: 'sign in first' }, { status: 401 });
  return NextResponse.json({ left: await asksLeft(user.id), ai: advisorReady(), who: ADVISORS });
}
