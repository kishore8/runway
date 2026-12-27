import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireUser } from '@/lib/supabase/server';
import { loadActive } from '@/lib/game/store';
import { slotOf } from '@/lib/game/slot';
import { advance, advisorContext, advisorFallback } from '@/lib/engine/core';
import { spendAi } from '@/lib/ai/gm';
import { askAdvisor, advisorReady } from '@/lib/ai/advisor';
import { noteFailure } from '@/lib/ai/key-guard';
import { spendAsk, refundAsk, asksLeft } from '@/lib/game/liveops';
import { limited } from '@/lib/http/rate';
import { track } from '@/lib/ops/track';

export const dynamic = 'force-dynamic';
export const maxDuration = 30;

const Body = z.object({ who: z.enum(['cofounder', 'investor', 'cfo', 'mentor']), q: z.string().trim().min(3).max(300) });

/**
 * Ask your team a question. Advice only: nothing in the game changes.
 * Uses one of today's questions; when the AI is off, out of budget or fails, the game answers
 * with its own built-in reply and the question is given back.
 */
export async function POST(req: Request) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: 'sign in first' }, { status: 401 });
  if (await limited('ask:' + user.id, 6, 60_000)) return NextResponse.json({ error: 'slow down' }, { status: 429 });
  const body = Body.safeParse(await req.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: 'write 3 to 300 characters' }, { status: 400 });
  const row = await loadActive(user.id, slotOf(req));
  if (!row) return NextResponse.json({ error: 'no active company' }, { status: 404 });
  const now = Date.now();
  const state = advance(row.state, now, 'predict').state;
  if (state.phase !== 'garage' && state.phase !== 'hq') return NextResponse.json({ error: 'nothing to ask about right now' }, { status: 400 });

  if (!(await spendAsk(user.id))) return NextResponse.json({ error: 'no questions left today', code: 'no_asks', left: 0 }, { status: 429 });
  const fallback = async (why: string) => {
    await refundAsk(user.id);
    const f = advisorFallback(state, body.data.who, body.data.q);
    return NextResponse.json({ who: f.who, text: f.text, ai: false, why, left: await asksLeft(user.id) });
  };
  if (!advisorReady()) return fallback('off');
  if (!(await spendAi(user.id))) return fallback('budget');
  const { who, facts } = advisorContext(state, body.data.who);
  try {
    const r = await askAdvisor(who, facts, body.data.q);
    // one line per call, so token use can be added up from the logs
    track('ai_call', 'ask', body.data.who, user.id, r.tokens);
    return NextResponse.json({ who, text: r.text, ai: true, left: await asksLeft(user.id) });
  } catch (e: any) {
    noteFailure(e);
    track('ai_fail', 'ask', `${e?.status || ''} ${String(e?.message || e)}`.trim(), user.id);
    return fallback('error');
  }
}
