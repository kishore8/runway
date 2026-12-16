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
import { newGame, play, SECTOR_IDS, ORIGIN_IDS, CITIES, BASES, type GameState } from '@/lib/india/api';
import { parsePlay } from '@/lib/india/action-schema';
import { loadStories } from '@/lib/india/content';
import { track } from '@/lib/ops/track';

export const dynamic = 'force-dynamic';

type Row = { id: string; state: GameState; version: number };

async function active(userId: string): Promise<Row | null> {
  const { data, error } = await adminClient().from('india_games').select('id, state, version').eq('user_id', userId).eq('status', 'active').maybeSingle();
  if (error) throw error;
  return (data as Row | null) ?? null;
}

const notReady = () => NextResponse.json({ error: 'Your company could not be loaded. Try again in a moment.' }, { status: 503 });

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
  const row = await active(user.id).catch((e) => {
    const msg = e?.message || String(e);
    if (!/does not exist|schema cache/i.test(msg)) track('server_error', 'india/get', msg, user.id); // a table not created yet is not news
    return undefined;
  });
  if (row === undefined) return NextResponse.json({ error: 'Online saves are not ready yet.' }, { status: 503 });
  return NextResponse.json({ state: row?.state ?? null, version: row?.version ?? 0 });
}

export async function POST(req: Request) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: 'Sign in to save your company online.' }, { status: 401 });
  if (await limited('india:post:' + user.id, 120, 60000)) return NextResponse.json({ error: 'Too many requests. Wait a moment.' }, { status: 429 });
  const raw = await req.text();
  if (raw.length > 4000) return NextResponse.json({ error: 'Bad request.' }, { status: 413 });
  let body: any;
  try { body = JSON.parse(raw); } catch { return NextResponse.json({ error: 'Bad request.' }, { status: 400 }); }
  const db = adminClient();

  if (body?.abandon) {
    const { error } = await db.from('india_games').delete().eq('user_id', user.id).eq('status', 'active');
    if (error) return NextResponse.json({ error: 'Could not close the company. Try again.' }, { status: 503 });
    return NextResponse.json({ state: null, version: 0 });
  }

  if (body?.start) {
    const st = body.start;
    if (typeof st.name !== 'string' || typeof st.company !== 'string' || !SECTOR_IDS.includes(st.sector) || !ORIGIN_IDS.includes(st.origin) || !(CITIES as readonly string[]).includes(st.city))
      return NextResponse.json({ error: 'Fill in every field.' }, { status: 400 });
    const s = newGame({ name: st.name, company: st.company, sector: st.sector, city: st.city, origin: st.origin, base: (BASES as readonly string[]).includes(st.base) ? st.base : 'home', seed: randomInt(2 ** 31) });
    // one active company at a time: end the old one first, and bring it back if the new one cannot be saved
    const { data: old, error: endErr } = await db.from('india_games').update({ status: 'ended', ended_at: new Date().toISOString(), ending: 'abandoned' }).eq('user_id', user.id).eq('status', 'active').select('id');
    if (endErr) return NextResponse.json({ error: 'Could not save. Try again.' }, { status: 503 });
    const { error } = await db.from('india_games').insert({ user_id: user.id, state: s, version: 1, ...meta(s) });
    if (error && old?.length) await db.from('india_games').update({ status: 'active', ended_at: null, ending: null }).eq('id', old[0].id);
    if (error) return NextResponse.json({ error: 'Could not save. Try again.' }, { status: 500 });
    return NextResponse.json({ state: s, version: 1 });
  }

  const a = parsePlay(body?.action);
  if (!a) return NextResponse.json({ error: 'Bad request.' }, { status: 400 });
  const [row] = await Promise.all([active(user.id).catch(() => undefined), loadStories()]);
  if (row === undefined) return notReady();
  if (!row) return NextResponse.json({ error: 'No company yet.', state: null }, { status: 404 });
  if (typeof body.version === 'number' && body.version !== row.version)
    return NextResponse.json({ error: 'This company changed in another tab. Showing the latest.', state: row.state, version: row.version }, { status: 409 });
  const r = play(row.state, a);
  if (r.error) return NextResponse.json({ error: r.error, state: row.state, version: row.version, events: [] });
  const next = row.version + 1;
  const { data, error } = await db.from('india_games').update({ state: r.state, version: next, ...meta(r.state) }).eq('id', row.id).eq('version', row.version).select('id');
  // a failed write is not a conflict: show what is really saved, so the player can try the move again
  if (error) return (track('server_error', 'india/save', error.message, user.id), NextResponse.json({ error: 'Could not save. Try again.', state: row.state, version: row.version }, { status: 503 }));
  if (!data?.length) {
    const now = await active(user.id).catch(() => undefined);
    if (now === undefined) return notReady();
    return NextResponse.json({ error: 'Someone else saved first. Showing the latest.', state: now?.state ?? null, version: now?.version ?? 0 }, { status: 409 });
  }
  return NextResponse.json({ state: r.state, version: next, events: r.events });
}
