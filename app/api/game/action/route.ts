import { track } from '@/lib/ops/track';
import { NextResponse, after } from 'next/server';
import { Action, Batch } from '@/lib/game/action-schema';
import { requireUser } from '@/lib/supabase/server';
import { loadActive, saveGame, logAction, resolveAi, forClient, type GameRow } from '@/lib/game/store';
import { stopwatch } from '@/lib/http/timing';
import { act, type GameState } from '@/lib/engine/core';
import { publishNews } from '@/lib/game/liveops';
import { postFeed } from '@/lib/game/feed';
import { recordChoices } from '@/lib/game/choices';
import { recordPoints, recordCompany } from '@/lib/game/endless';
import { shareRival } from '@/lib/game/foes';
import { shareMarket } from '@/lib/game/open-market';
import { recordMarket } from '@/lib/game/the-market';
import { limited } from '@/lib/http/rate';
import { moveId, taken, remember } from '@/lib/game/once';
import { slotOf } from '@/lib/game/slot';
import { teamMembers } from '@/lib/game/team';
import { bigDecision, castVote } from '@/lib/game/votes';

export const dynamic = 'force-dynamic';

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
  const sw = stopwatch(req.headers.get('x-runway-auth-ms'));
  let tooMany: boolean, row: GameRow | null;
  try {
    [tooMany, row] = await sw.span('load', Promise.all([limited('act:' + user.id, 40, 10_000), loadActive(user.id, slot)]));
  } catch (e: any) {
    // the save could not be read (the database stalled or failed): nothing was changed, so say so and let the player retry
    track('server_error', 'game/action', e?.message || String(e), user.id);
    return NextResponse.json({ error: 'The game could not reach your save, so that move was not made. Try again in a moment.' }, { status: 503 });
  }
  if (tooMany) return NextResponse.json({ error: 'slow down' }, { status: 429 });
  if (!row) return NextResponse.json({ error: 'no active company' }, { status: 404 });
  // the same request arriving twice is answered with the save as it stands; nothing is applied again (lib/game/once.ts)
  const moveKey = moveId(req);
  const repeat = (st: GameState) => NextResponse.json({ state: forClient(st), events: [], repeat: true });
  if (taken(row.state, moveKey)) return repeat(row.state);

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
  const rulesStart = performance.now();
  let r = applyAll(row.state);
  sw.add('rules', performance.now() - rulesStart);
  let saveRow = row;
  let state = remember(await sw.span('ai', resolveAi(user.id, r.state, r.events, now, cards)), moveKey);
  let ok = await sw.span('save', saveGame(saveRow, state));
  if (!ok) {
    // usually a background refresh saved first (the AI call above can take seconds): apply the same
    // actions once more on the fresh row, reusing the AI cards already paid for, instead of losing the tap
    const fresh = await sw.span('load', loadActive(user.id, slot)).catch(() => null);
    // only on the same company. If the player started a new one in the meantime (another tab, a restart), the active
    // row is now a different company, and these taps were not meant for it: they are dropped, and the page reloads.
    if (fresh && fresh.id === row.id) {
      // the save that beat this one may be this very request, delivered twice: then it is done
      if (taken(fresh.state, moveKey)) return repeat(fresh.state);
      saveRow = fresh;
      r = applyAll(fresh.state);
      state = remember(await sw.span('ai', resolveAi(user.id, r.state, r.events, now, { cards: cards.cards, replay: true })), moveKey);
      ok = await sw.span('save', saveGame(saveRow, state));
    }
  }
  if (!ok) return (track('save_conflict', 'game/action', '', user.id), NextResponse.json({ error: 'conflict, reload' }, { status: 409 }));
  // a move that took seconds is worth knowing about: the line says which part was slow
  if (sw.total() > 4000) track('slow', 'game/action', sw.header(), user.id);
  // bookkeeping runs after the response is sent, so the player does not wait for it
  after(() => Promise.allSettled([logAction(saveRow, actions.map((a) => a.type).join(',').slice(0, 60), isBatch ? { batch: actions } : actions[0]), publishNews(r.events), postFeed(user.id, state, r.events, slot), recordChoices(r.events, slot), recordPoints(user.id, state, r.events), recordCompany(saveRow.user_id, saveRow.id, state, slot), shareRival(saveRow.user_id, saveRow.id, state, r.events), slot === 'main' ? shareMarket(saveRow.id, state) : null, recordMarket(saveRow.user_id, saveRow.id, state, r.events)]));
  return NextResponse.json({ state: forClient(state), events: r.events.filter((e) => e.t !== 'need_ai' && e.t !== 'news' && e.t !== 'pts' && e.t !== 'foe' && e.t !== 'mkt'), error: r.error }, { headers: { 'server-timing': sw.header() } });
}
