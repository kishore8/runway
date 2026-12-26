import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireUser } from '@/lib/supabase/server';
import { limited } from '@/lib/http/rate';
import { joinTeam, leaveTeam, teamCrew, teamMembers } from '@/lib/game/team';
import { loadActive, saveGame, forClient, resolveAi } from '@/lib/game/store';
import { bigDecision, castVote } from '@/lib/game/votes';
import { act } from '@/lib/engine/core';

export const dynamic = 'force-dynamic';

const Body = z.discriminatedUnion('op', [
  z.object({ op: z.literal('join'), code: z.string().max(12), role: z.enum(['cto', 'coo']), name: z.string().trim().min(1).max(20) }),
  z.object({ op: z.literal('leave') }),
  z.object({ op: z.literal('vote'), yes: z.boolean() }),
]);

/** Your team company, if you have one: its code and founders. */
export async function GET() {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: 'sign in first' }, { status: 401 });
  if (await limited('team:' + user.id, 30, 60_000)) return NextResponse.json({ error: 'slow down' }, { status: 429 });
  const row = await loadActive(user.id, 'team');
  if (!row) return NextResponse.json({ team: null });
  return NextResponse.json({ team: { code: row.team_code, role: row.role, company: (row.state as any).co, crew: await teamCrew(row.id, user.id) } });
}

/** Join a friend's company with its code, or leave yours. */
export async function POST(req: Request) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: 'sign in first' }, { status: 401 });
  if (await limited('teamw:' + user.id, 10, 60_000)) return NextResponse.json({ error: 'slow down' }, { status: 429 });
  const b = Body.safeParse(await req.json().catch(() => null));
  if (!b.success) return NextResponse.json({ error: 'Enter the company code, a role and your name.' }, { status: 400 });
  if (b.data.op === 'vote') return vote(user.id, b.data.yes);
  const r = b.data.op === 'join' ? await joinTeam(user.id, b.data.code, b.data.role, b.data.name) : await leaveTeam(user.id);
  if ((r as any).error) return NextResponse.json(r, { status: 400 });
  return NextResponse.json(r);
}

/** A founder agrees or disagrees with the open proposal; when the founders have decided, it is applied or dropped. */
async function vote(userId: string, yes: boolean) {
  const row = await loadActive(userId, 'team');
  const open = row && (row.state as any).vote;
  if (!row || !open) return NextResponse.json({ error: 'There is nothing to vote on right now.' }, { status: 400 });
  /* The proposal is a tap on what was on screen when it was made. If the company has moved on since, the same tap would
     answer a different question, so the proposal is dropped instead of carried out. */
  if (bigDecision(row.state, open.action) !== open.label) {
    const state: any = { ...row.state, vote: null };
    if (!(await saveGame(row, state))) return NextResponse.json({ error: 'conflict, reload' }, { status: 409 });
    return NextResponse.json({ state: forClient(state), events: [], error: 'The company has moved on since that was proposed, so the vote was dropped.', crew: await teamCrew(row.id, userId) });
  }
  const members = await teamMembers(row.id);
  const now = Date.now();
  const v = castVote(open, members, userId, open.action, open.label, yes, now);
  let state: any = { ...row.state, vote: v.vote };
  let events: any[] = [{ t: 'vote', label: open.label, result: v.result }];
  let error: string | undefined;
  if (v.result === 'go') {
    const r = act(state, open.action, now);
    if (r.error) error = `The founders agreed, but it can't be done any more: ${r.error}`;
    state = await resolveAi(row.user_id, r.state, r.events, now);
    events = events.concat(r.events);
  }
  if (!(await saveGame(row, state))) return NextResponse.json({ error: 'conflict, reload' }, { status: 409 });
  return NextResponse.json({ state: forClient(state), events: events.filter((e) => e.t !== 'need_ai' && e.t !== 'news' && e.t !== 'pts' && e.t !== 'foe' && e.t !== 'mkt'), error, crew: await teamCrew(row.id, userId) });
}
