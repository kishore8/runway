import { track } from '@/lib/ops/track';
import { NextResponse, after } from 'next/server';
import { z } from 'zod';
import { requireUser } from '@/lib/supabase/server';
import { loadActive, saveGame, logAction, resolveAi, forClient } from '@/lib/game/store';
import { act, type GameState } from '@/lib/engine/core';
import { publishNews } from '@/lib/game/liveops';
import { postFeed } from '@/lib/game/feed';
import { recordChoices } from '@/lib/game/choices';
import { recordPoints, recordCompany } from '@/lib/game/endless';
import { limited } from '@/lib/http/rate';
import { slotOf } from '@/lib/game/slot';
import { teamMembers } from '@/lib/game/team';
import { bigDecision, castVote } from '@/lib/game/votes';

export const dynamic = 'force-dynamic';

// Every action is a small, flat object. The engine validates the meaning; this validates the shape.
const Action = z
  .object({
    type: z.string().min(1).max(20).regex(/^[a-zA-Z]+$/),
    i: z.number().int().min(0).max(999).optional(),
    k: z.number().int().min(0).max(9).optional(),
    p: z.number().int().min(0).max(100).optional(),
    v: z.union([z.number().int().min(0).max(5), z.enum(['pvt', 'llp'])]).optional(),
    t: z.string().max(10).optional(),
    r: z.string().max(10).optional(),
    id: z.string().max(10).optional(),
    on: z.boolean().optional(),
    pilot: z.boolean().optional(), // 'next' month: take the paid pilot contract (engine next action)
    // CFO levers: price multiplier, launch discount %, monthly marketing budget, channel mix %
    price: z.number().min(0.5).max(2).optional(),
    disc: z.number().int().min(0).max(50).optional(),
    budget: z.number().int().min(0).max(1e9).optional(),
    mix: z.array(z.number().int().min(0).max(100)).length(3).optional(),
    // the daily founder case: one answer (0-2) per question
    ans: z.array(z.number().int().min(0).max(2)).min(2).max(3).optional(),
    // while you wait: a sprint plan (backlog items) or a project team (two candidates)
    pick: z.array(z.number().int().min(0).max(9)).min(1).max(6).optional(),
    // your brand: colour and mark
    c: z.number().int().min(0).max(7).optional(),
    e: z.number().int().min(0).max(5).optional(),
    // how long a story was read before answering, and how long a skill-game answer took (milliseconds)
    // a quick game's points (the score is sent as p, 0-100)
    pts: z.number().int().min(0).max(5000).optional(),
    rt: z.number().min(0).max(36e5).optional(),
    ms: z.number().min(0).max(36e5).optional(),
    // taps since the last send, by kind (money, inbox, team, building, market, learning, advice, other)
    tc: z.array(z.number().int().min(0).max(999)).length(8).optional(),
    // your group of companies: a new venture's sector, paying for an acquisition in cash or shares, the group's new name
    sector: z.string().max(20).regex(/^[a-z0-9]+$/).optional(),
    pay: z.enum(['cash', 'stock']).optional(),
    name: z.string().max(40).optional(),
  })
  .strict();

// Several quick actions sent together: build, upgrade, collect, hire and so on. Applied in order, saved once.
const Batch = z.object({ batch: z.array(Action).min(1).max(25) }).strict();

export async function POST(req: Request) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: 'sign in first' }, { status: 401 });
  const raw = await req.text();
  if (raw.length > 12000) return NextResponse.json({ error: 'too large' }, { status: 413 });
  let json: unknown;
  try {
    json = JSON.parse(raw || '{}');
  } catch {
    return NextResponse.json({ error: 'invalid JSON' }, { status: 400 });
  }
  const isBatch = !!json && typeof json === 'object' && 'batch' in (json as any);
  const pb = isBatch ? Batch.safeParse(json) : null;
  const parsed = isBatch ? null : Action.safeParse(json);
  if (isBatch ? !pb!.success : !parsed!.success) return NextResponse.json({ error: 'invalid action' }, { status: 400 });
  const actions = isBatch ? pb!.data!.batch : [parsed!.data!];
  // the rate-limit check and the load run together instead of one after the other
  const slot = slotOf(req);
  const [tooMany, row] = await Promise.all([limited('act:' + user.id, 40, 10_000), loadActive(user.id, slot)]);
  if (tooMany) return NextResponse.json({ error: 'slow down' }, { status: 429 });
  if (!row) return NextResponse.json({ error: 'no active company' }, { status: 404 });

  const now = Date.now();
  // team companies: decisions that can't be undone wait until the founders agree (lib/game/votes.ts)
  const members = slot === 'team' ? await teamMembers(row.id) : [];
  // apply every action in order; the last error (if any) is reported, the rest still apply
  const applyAll = (base: GameState) => {
    let cur = base, events: any[] = [], error: string | undefined;
    // the first action deep-clones the stored state; later ones change act()'s own result in place
    let owned = false;
    for (const a of actions) {
      const label = members.length > 1 ? bigDecision(cur, a) : null;
      if (label) {
        const v = castVote((cur as any).vote, members, user.id, a, label, true, now);
        cur = { ...cur, vote: v.vote } as any;
        owned = false; // a shallow copy can share objects with the stored state
        if (v.result !== 'go') {
          events.push({ t: 'vote', label, wait: true });
          error = 'Your co-founders need to agree first. They will see your proposal when they open the company.';
          continue;
        }
      }
      const r1 = act(cur, a, now, owned);
      cur = r1.state;
      owned = true;
      events = events.concat(r1.events);
      if (r1.error) error = r1.error;
    }
    return { state: cur, events, error };
  };
  const cards = { cards: [] as unknown[] };
  let r = applyAll(row.state);
  let saveRow = row;
  let state = await resolveAi(user.id, r.state, r.events, now, cards);
  let ok = await saveGame(saveRow, state);
  if (!ok) {
    // usually a background refresh saved first (the AI call above can take seconds): apply the same
    // actions once more on the fresh row, reusing the AI cards already paid for, instead of losing the tap
    const fresh = await loadActive(user.id, slot);
    if (fresh) {
      saveRow = fresh;
      r = applyAll(fresh.state);
      state = await resolveAi(user.id, r.state, r.events, now, { cards: cards.cards, replay: true });
      ok = await saveGame(saveRow, state);
    }
  }
  if (!ok) return (track('save_conflict', 'game/action', '', user.id), NextResponse.json({ error: 'conflict, reload' }, { status: 409 }));
  // bookkeeping runs after the response is sent, so the player does not wait for it
  after(() => Promise.allSettled([logAction(saveRow, actions.map((a) => a.type).join(',').slice(0, 60), isBatch ? { batch: actions } : actions[0]), publishNews(r.events), postFeed(user.id, state, r.events, slot), recordChoices(r.events, slot), recordPoints(user.id, state, r.events), recordCompany(saveRow.user_id, saveRow.id, state, slot)]));
  return NextResponse.json({ state: forClient(state), events: r.events.filter((e) => e.t !== 'need_ai' && e.t !== 'news' && e.t !== 'pts'), error: r.error });
}
