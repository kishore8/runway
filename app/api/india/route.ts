/*
 * The India game on the server. The server is the referee: it loads your saved company, applies one action with the
 * same engine the browser uses (with the stories from the database), saves, and returns the new state.
 *   GET   your active company, or null
 *   POST  { start: Setup }            begin a new company (ends any active one)
 *   POST  { action: Play, version }   one action, or { t: 'endWeek' }
 *   POST  { abandon: true }           delete the active company
 */
import { NextResponse } from 'next/server';
import { randomInt } from 'node:crypto';
import { requireUser, adminClient } from '@/lib/supabase/server';
import { limited } from '@/lib/http/rate';
import { newGame, play, SECTOR_IDS, ORIGIN_IDS, CITIES, type GameState, type Play } from '@/lib/india/api';
import { loadStories } from '@/lib/india/content';

export const dynamic = 'force-dynamic';

type Row = { id: string; state: GameState; version: number };

async function active(userId: string): Promise<Row | null> {
  const { data, error } = await adminClient().from('india_games').select('id, state, version').eq('user_id', userId).eq('status', 'active').maybeSingle();
  if (error) throw error;
  return (data as Row | null) ?? null;
}

const meta = (s: GameState) => ({
  company: s.company.name, sector: s.company.sector, week: s.week,
  status: s.ended ? 'ended' : 'active', ending: s.ended?.kind ?? null, payout: Math.round(s.ended?.payout ?? 0),
  ended_at: s.ended ? new Date().toISOString() : null, updated_at: new Date().toISOString(),
});

export async function GET() {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: 'Sign in to save your company online.' }, { status: 401 });
  if (await limited('india:get:' + user.id, 60, 60000)) return NextResponse.json({ error: 'Too many requests. Wait a moment.' }, { status: 429 });
  // before migration 029 has run, the browser keeps playing locally
  const row = await active(user.id).catch(() => undefined);
  if (row === undefined) return NextResponse.json({ error: 'Online saves are not ready yet.' }, { status: 503 });
  return NextResponse.json({ state: row?.state ?? null, version: row?.version ?? 0 });
}

export async function POST(req: Request) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: 'Sign in to save your company online.' }, { status: 401 });
  if (await limited('india:post:' + user.id, 120, 60000)) return NextResponse.json({ error: 'Too many requests. Wait a moment.' }, { status: 429 });
  let body: any;
  try { body = await req.json(); } catch { return NextResponse.json({ error: 'Bad request.' }, { status: 400 }); }
  const db = adminClient();
  await loadStories();

  if (body?.abandon) {
    await db.from('india_games').delete().eq('user_id', user.id).eq('status', 'active');
    return NextResponse.json({ state: null, version: 0 });
  }

  if (body?.start) {
    const st = body.start;
    if (typeof st.name !== 'string' || typeof st.company !== 'string' || !SECTOR_IDS.includes(st.sector) || !ORIGIN_IDS.includes(st.origin) || !(CITIES as readonly string[]).includes(st.city))
      return NextResponse.json({ error: 'Fill in every field.' }, { status: 400 });
    // an imported browser game keeps its progress, but only if it is a real India save
    const imported = body.from && typeof body.from === 'object' && body.from.v && body.from.company?.sector ? (body.from as GameState) : null;
    const s = imported ?? newGame({ name: st.name, company: st.company, sector: st.sector, city: st.city, origin: st.origin, seed: randomInt(2 ** 31) });
    await db.from('india_games').update({ status: 'ended', ended_at: new Date().toISOString(), ending: 'abandoned' }).eq('user_id', user.id).eq('status', 'active');
    const { error } = await db.from('india_games').insert({ user_id: user.id, state: s, version: 1, ...meta(s) });
    if (error) return NextResponse.json({ error: 'Could not save. Try again.' }, { status: 500 });
    return NextResponse.json({ state: s, version: 1 });
  }

  const a = body?.action as Play | undefined;
  if (!a || typeof a !== 'object' || typeof a.t !== 'string') return NextResponse.json({ error: 'Bad request.' }, { status: 400 });
  const row = await active(user.id);
  if (!row) return NextResponse.json({ error: 'No company yet.', state: null }, { status: 404 });
  if (typeof body.version === 'number' && body.version !== row.version)
    return NextResponse.json({ error: 'This company changed in another tab. Showing the latest.', state: row.state, version: row.version }, { status: 409 });
  const r = play(row.state, a);
  if (r.error) return NextResponse.json({ error: r.error, state: row.state, version: row.version, events: [] });
  const next = row.version + 1;
  const { data, error } = await db.from('india_games').update({ state: r.state, version: next, ...meta(r.state) }).eq('id', row.id).eq('version', row.version).select('id');
  if (error || !data?.length) return NextResponse.json({ error: 'Someone else saved first. Showing the latest.', ...(await active(user.id).then((x) => ({ state: x?.state ?? null, version: x?.version ?? 0 }))) }, { status: 409 });
  return NextResponse.json({ state: r.state, version: next, events: r.events });
}
