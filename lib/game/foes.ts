import 'server-only';
import { adminClient } from '@/lib/supabase/server';
import { kin, rivalCopy, type GameEvent, type GameState } from '@/lib/engine/core';
import { wantsFoes } from '@/lib/engine/systems/turf-war';

/*
 * Rivals who are other players' companies: the database side. What a copy is and what it may do is lib/engine/foes.ts.
 *
 * Everything here is best effort. If the tables are not there yet (migration 036) or the database is slow, the rival is
 * an invented company and play goes on as before.
 */
const db = () => adminClient();
const WAIT = { copy: 10 * 60_000, find: 30 * 60_000, news: 2 * 60_000, look: 10 * 60_000 };
const last = { copy: new Map<string, number>(), find: new Map<string, number>(), news: new Map<string, number>(), look: new Map<string, number>() };
/** At most once per wait for each company on this server. */
function due(k: keyof typeof WAIT, id: string, now: number) {
  const m = last[k];
  if ((m.get(id) || 0) > now - WAIT[k]) return false;
  if (m.size > 5000) m.clear();
  m.set(id, now);
  return true;
}
const copyOf = (gameId: string, state: GameState) => {
  const c = rivalCopy(state);
  return c && c.co.length >= 2 ? { ...c, id: gameId } : null;
};

/** After a move: keep this company's copy fresh, and tell the owners of the copies it met how they did. */
export async function shareRival(userId: string, gameId: string, state: GameState, events: GameEvent[], now = Date.now()) {
  try {
    const met = events.filter((e: any) => e.t === 'foe' && e.to && e.to !== gameId) as any[];
    if (!met.length && !((state as any).turf && due('copy', gameId, now))) return;
    const c = copyOf(gameId, state);
    if (!c) return;
    await db().from('rival_copies').upsert({ game_id: gameId, user_id: userId, company: c.co, sector: c.sector, city: c.city, strength: Math.round(c.str * 100), body: c, updated_at: new Date(now).toISOString() });
    if (met.length)
      await db().from('rival_reports').upsert(
        met.slice(0, 1).map((e) => ({ to_game: e.to, from_game: gameId, city: e.c, district: e.d, won: !!e.won, by: c })),
        { onConflict: 'to_game,from_game,day', ignoreDuplicates: true },
      );
  } catch {
    /* the next move tries again */
  }
}

/** Before a refresh: companies this one could meet, news of its own copy, and how the player who is its rival plays now. Null when there is nothing. */
export async function rivalNews(userId: string, gameId: string, state: GameState, now = Date.now()): Promise<{ found: any[]; reports: any[]; rival?: any } | null> {
  const s = state as any;
  if (s.phase !== 'hq' || !s.turf) return null;
  try {
    const find = wantsFoes(s) && due('find', gameId, now), news = !s.pending && due('news', gameId, now), them = s.rival?.real?.id || '', look = !!them && due('look', gameId, now);
    if (!find && !news && !look) return null;
    const mine = find ? rivalCopy(state) : null, at = Math.round((mine?.str || 0.4) * 100);
    const [a, b, c] = await Promise.all([
      mine
        ? db().from('rival_copies').select('body').in('sector', kin(s.sector)).neq('user_id', userId).gte('strength', at - 20).lte('strength', at + 25)
            .gte('updated_at', new Date(now - 60 * 864e5).toISOString()).order('updated_at', { ascending: false }).limit(20)
        : null,
      /* marked as read in the same step that reads them: if the save after this fails, the news is lost, never told twice */
      news ? db().from('rival_reports').update({ seen: true }).eq('to_game', gameId).eq('seen', false).select('city,district,won,by').limit(20) : null,
      look ? db().from('rival_copies').select('body,updated_at').eq('game_id', them).maybeSingle() : null,
    ]);
    const found = ((a?.data || []) as any[]).map((r) => r.body), reports = ((b?.data || []) as any[]).map((r) => ({ co: r.by?.co, city: r.city, id: r.district, won: r.won, by: r.by }));
    /* only when that founder has played since this company was last saved: the same news is not told twice */
    const row = c?.data as any, rival = row && row.updated_at !== s.rival.real.seen ? { ...row.body, seen: row.updated_at } : undefined;
    return found.length || reports.length || rival ? { found, reports, ...(rival ? { rival } : {}) } : null;
  } catch {
    return null;
  }
}
