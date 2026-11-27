import { NextResponse, after } from 'next/server';
import { z } from 'zod';
import { requireUser } from '@/lib/supabase/server';
import { loadActive, saveGame, logAction, resolveAi, forClient } from '@/lib/game/store';
import { act } from '@/lib/engine/core';
import { publishNews } from '@/lib/game/liveops';
import { recordPoints, recordCompany } from '@/lib/game/endless';
import { limited } from '@/lib/http/rate';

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
    // CFO levers: price multiplier, launch discount %, monthly marketing budget, channel mix %
    price: z.number().min(0.5).max(2).optional(),
    disc: z.number().int().min(0).max(50).optional(),
    budget: z.number().int().min(0).max(1e9).optional(),
    mix: z.array(z.number().int().min(0).max(100)).length(3).optional(),
  })
  .strict();

export async function POST(req: Request) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: 'sign in first' }, { status: 401 });
  const raw = await req.text();
  if (raw.length > 2000) return NextResponse.json({ error: 'too large' }, { status: 413 });
  let json: unknown;
  try {
    json = JSON.parse(raw || '{}');
  } catch {
    return NextResponse.json({ error: 'invalid JSON' }, { status: 400 });
  }
  const parsed = Action.safeParse(json);
  if (!parsed.success) return NextResponse.json({ error: 'invalid action' }, { status: 400 });
  // the rate-limit check and the load run together instead of one after the other
  const [tooMany, row] = await Promise.all([limited('act:' + user.id, 40, 10_000), loadActive(user.id)]);
  if (tooMany) return NextResponse.json({ error: 'slow down' }, { status: 429 });
  if (!row) return NextResponse.json({ error: 'no active company' }, { status: 404 });

  const now = Date.now();
  const r = act(row.state, parsed.data, now);
  const state = await resolveAi(user.id, r.state, r.events, now);
  const ok = await saveGame(row, state);
  if (!ok) return NextResponse.json({ error: 'conflict, reload' }, { status: 409 });
  // bookkeeping runs after the response is sent, so the player does not wait for it
  after(() => Promise.allSettled([logAction(row, parsed.data.type, parsed.data), publishNews(r.events), recordPoints(user.id, state, r.events), recordCompany(user.id, row.id, state)]));
  return NextResponse.json({ state: forClient(state), events: r.events.filter((e) => e.t !== 'need_ai' && e.t !== 'news' && e.t !== 'pts'), error: r.error });
}
