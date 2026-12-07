import { NextResponse, after } from 'next/server';
import { z } from 'zod';
import { requireUser } from '@/lib/supabase/server';
import { limited } from '@/lib/http/rate';
import { loadActive, save } from '@/lib/game2/store';
import { slotOf } from '@/lib/game2/slot';
import { members, vote } from '@/lib/game2/team';
import { act, month, view } from '@/lib/engine2/game/api';
import { postNews } from '@/lib/game2/social';

export const dynamic = 'force-dynamic';

const Action = z.object({
  type: z.enum(['month', 'decide', 'seen', 'launch', 'register', 'hire', 'fire', 'price', 'marketing', 'raise', 'accept', 'decline', 'sell', 'refuse', 'list', 'shutdown', 'play.start', 'play.move', 'play.quit']),
  i: z.number().int().min(0).max(9).optional(),
  id: z.number().int().min(0).optional(),
  role: z.string().max(12).optional(),
  x: z.number().min(0.5).max(2).optional(),
  amount: z.number().min(0).max(1e9).optional(),
  k: z.string().max(10).optional(),
  offer: z.number().min(0).max(1e10).optional(),
  pick: z.array(z.number().int().min(0).max(9)).max(10).optional(),
  ans: z.number().int().min(0).max(2).optional(),
});

/** One player action on the active company in a slot. Months are paced by real time. In a team
 *  company anyone can act, story decisions need a majority, and selling or closing is the owner's call. */
export async function POST(req: Request) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: 'sign in first' }, { status: 401 });
  if (await limited('g2act:' + user.id, 120, 60000)) return NextResponse.json({ error: 'slow down' }, { status: 429 });
  const a = Action.safeParse(await req.json().catch(() => null));
  if (!a.success) return NextResponse.json({ error: 'invalid action' }, { status: 400 });
  const slot = slotOf(req), row = await loadActive(user.id, slot);
  if (!row) return NextResponse.json({ error: 'no active company' }, { status: 404 });
  const now = Date.now();
  let state = row.state, action: any = a.data;
  let team: any;
  if (slot === 'team') {
    const crew = await members(row.id);
    team = { code: row.team_code, crew, me: user.id };
    if (['sell', 'shutdown', 'list'].includes(action.type) && row.user_id !== user.id) return NextResponse.json({ error: 'only the team owner can do that', view: view(state, now), team }, { status: 403 });
    if (action.type === 'decide' && crew.length > 1) {
      state = structuredClone(state);
      const pick = vote(state, user.id, action.i ?? 0, crew.length);
      if (pick === null) {
        if (!(await save(row, state))) return NextResponse.json({ error: 'Your company changed in another tab. Reloading.', stale: true }, { status: 409 });
        return NextResponse.json({ view: view(state, now), events: [{ t: 'team.voted' }], team });
      }
      action = { type: 'decide', i: pick };
    }
  }
  const r = action.type === 'month' ? month(state, now, true) : act(state, action, now);
  if (r.error) return NextResponse.json({ error: r.error, view: view(row.state, now), team }, { status: 409 });
  if (!(await save(row, r.state))) return NextResponse.json({ error: 'Your company changed in another tab. Reloading.', stale: true }, { status: 409 });
  const evs = r.events.filter((e: any) => e.t !== 'log'), st = r.state;
  if (slot === 'main') after(() => postNews(user.id, st, evs as any).catch(() => {}));
  return NextResponse.json({ view: view(r.state, now), events: evs, team });
}
