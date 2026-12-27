import { NextResponse } from 'next/server';
import { track } from '@/lib/ops/track';
import { z } from 'zod';
import { requireUser } from '@/lib/supabase/server';
import { loadActive, saveGame, logAction, forClient } from '@/lib/game/store';
import { slotOf } from '@/lib/game/slot';
import { advance, moveTarget, applyAiMove } from '@/lib/engine/core';
import { aiEnabled, judgeMove, spendAi } from '@/lib/ai/gm';
import { spendWildcard, refundWildcard } from '@/lib/game/liveops';
import { limited } from '@/lib/http/rate';

export const dynamic = 'force-dynamic';
export const maxDuration = 30;

// id: an inbox message to answer in the founder's own words (ids are 'm' and a number); without it, the open story card or event
const Body = z.object({ text: z.string().trim().min(3).max(200), id: z.string().regex(/^m\d{1,9}$/).optional() });

/** Wildcard: the AI game master judges a move the player typed in their own words. */
export async function POST(req: Request) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: 'sign in first' }, { status: 401 });
  if (await limited('move:' + user.id, 5, 60_000)) return NextResponse.json({ error: 'slow down' }, { status: 429 });
  const body = Body.safeParse(await req.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: 'write 3 to 200 characters' }, { status: 400 });
  const row = await loadActive(user.id, slotOf(req));
  if (!row) return NextResponse.json({ error: 'no active company' }, { status: 404 });

  const now = Date.now();
  let state = advance(row.state, now).state;
  if (!state.aiOn) return NextResponse.json({ error: 'the AI game master is off' }, { status: 400 });
  const msgId = body.data.id;
  const target = moveTarget(state, msgId);
  if (!target) return NextResponse.json({ error: 'nothing to respond to right now' }, { status: 400 });
  if (!aiEnabled()) return NextResponse.json({ error: 'Your own moves are resting for now. Nothing was used up: pick one of the options.' }, { status: 503 });
  if (!(await spendWildcard(user.id))) return NextResponse.json({ error: 'no wildcards left today', code: 'no_wildcards' }, { status: 429 });
  if (!(await spendAi(user.id))) {
    await refundWildcard(user.id);
    return NextResponse.json({ error: 'the game master is resting, pick an option' }, { status: 429 });
  }

  let result;
  try {
    result = await judgeMove(state, target, body.data.text);
  } catch {
    await refundWildcard(user.id);
    if (!aiEnabled()) return NextResponse.json({ error: 'Your own moves are resting for now. Nothing was used up: pick one of the options.' }, { status: 503 });
    return NextResponse.json({ error: 'That did not go through. Nothing was used up and your words are still there. Try again, or pick an option.' }, { status: 502 });
  }
  let saveRow = row;
  let r = applyAiMove(state, body.data.text, result, now, msgId);
  let ok = await saveGame(saveRow, r.state);
  if (!ok) {
    // the judge takes seconds, and the page refreshes itself meanwhile: if the same story is still open on the
    // fresh company, apply the verdict already paid for there instead of losing the move
    const fresh = await loadActive(user.id, slotOf(req)).catch(() => null);
    const again = fresh && advance(fresh.state, now).state, open = again && moveTarget(again, msgId);
    if (fresh && again && open && open.title === target.title && open.text === target.text) {
      saveRow = fresh;
      r = applyAiMove(again, body.data.text, result, now, msgId);
      ok = await saveGame(saveRow, r.state);
    }
  }
  if (!ok) {
    await refundWildcard(user.id);
    return (track('save_conflict', 'game/move', '', user.id), NextResponse.json({ error: 'conflict, reload' }, { status: 409 }));
  }
  await logAction(saveRow, 'move', { text: body.data.text, verdict: result.verdict, ...(msgId ? { id: msgId } : {}) });
  return NextResponse.json({ state: forClient(r.state), events: r.events });
}
