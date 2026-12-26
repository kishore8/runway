import 'server-only';
import { adminClient } from '@/lib/supabase/server';
import { grew, type MarketEvent } from '@/lib/engine/the-market';
import type { GameEvent, GameState } from '@/lib/engine/core';

/*
 * The Market, database side: the event that is running, how each company met it, and the table of who came through.
 * What an event does to a company is lib/engine/the-market.ts. Sending one is lib/game/market-desk.ts.
 * Best effort: without migration 037, or with a slow database, the game plays on and nothing arrives.
 */
const db = () => adminClient();
export type EventRow = MarketEvent & { reach: any; starts_at: string; ends_at: string; cancelled_at: string | null; created_at: string; /** null: everybody. Otherwise the only accounts that ever see it (migration 039) */ testers?: string[] | null };
export const EVENT_FIELDS = 'id,kind,title,body,up,down,pct,months,warn,turf,aim,loans,source,reach,starts_at,ends_at,cancelled_at,created_at';
/** Rows with who they are for. Before migration 039 there is no such column, and every event is for everybody. */
export async function rowsOf(ask: (fields: string) => PromiseLike<{ data: any; error: any }>): Promise<{ data: EventRow[]; error: any }> {
  let r = await ask(EVENT_FIELDS + ',testers');
  /* only when the column is missing: after any other error a test would look like an event for everybody */
  if (r.error && /testers/.test(String(r.error.message || ''))) r = await ask(EVENT_FIELDS);
  return { data: (r.data || []) as EventRow[], error: r.error };
}
/** Is this event for this account? */
export const isFor = (e: Pick<EventRow, 'testers'>, userId: string) => !e.testers || e.testers.includes(userId);
let cache: { at: number; v: EventRow[] } | null = null;
export const forgetMarket = () => { cache = null; };

async function recent(now: number): Promise<EventRow[]> {
  if (!cache || now - cache.at > 30_000) {
    let v: EventRow[] = [];
    try {
      v = (await rowsOf((f) => db().from('market_events').select(f).gte('ends_at', new Date(now - 60 * 864e5).toISOString()).order('starts_at', { ascending: false }).limit(20))).data;
    } catch {}
    cache = { at: now, v };
  }
  return cache.v;
}
export const isLive = (e: Pick<EventRow, 'starts_at' | 'ends_at' | 'cancelled_at'>, now: number) => !e.cancelled_at && Date.parse(e.starts_at) <= now && Date.parse(e.ends_at) > now;
const plain = ({ id, kind, title, body, up, down, pct, months, warn, turf, aim, loans, testers }: EventRow): MarketEvent => ({ id, kind, title, body, up, down, pct, months, warn, turf, aim, loans, ...(testers ? { test: 1 as const } : {}) });

/** What a refresh needs: events to meet, and the one this company was warned about if it was taken back. Null when neither. */
export async function marketFor(userId: string, state: GameState, now = Date.now()): Promise<{ live: MarketEvent[]; gone: string[] } | null> {
  const s = state as any;
  if (s.phase !== 'hq' || !s.clim) return null;
  const all = (await recent(now)).filter((e) => isFor(e, userId)), waiting = s.mktEv && !s.mktEv.on ? s.mktEv.id : '';
  const live = s.mktEv ? [] : all.filter((e) => isLive(e, now) && !(s.mktSeen || []).includes(e.id)).map(plain), gone = all.filter((e) => e.cancelled_at && e.id === waiting).map((e) => e.id);
  return live.length || gone.length ? { live, gone } : null;
}

/** An event landed on this company, or is over for it: one row, for the table. */
export async function recordMarket(userId: string, gameId: string, state: GameState, events: GameEvent[]) {
  const s = state as any;
  for (const e of events.filter((x: any) => x.t === 'mkt') as any[]) {
    try {
      if (e.on === 'hit')
        await db().from('market_results').upsert({ event_id: e.id, game_id: gameId, user_id: userId, company: String(s.co || '').slice(0, 40), city: s.city, side: e.side, prep: e.prep || '', worth_before: Math.round(e.v0 || 0) }, { onConflict: 'event_id,game_id', ignoreDuplicates: true });
      else
        await db().from('market_results').update({ worth_after: Math.round(e.v1 || 0), pct: grew(e.v0, e.v1), done_at: new Date().toISOString() }).eq('event_id', e.id).eq('game_id', gameId);
    } catch {}
  }
}

export type Board = { met: number; through: number; under: number; grew: number; top: { company: string; city: string; side: string; pct: number }[] };
const boards = new Map<string, { at: number; v: Board | null }>();
export async function board(id: string, now = Date.now()): Promise<Board | null> {
  const old = boards.get(id);
  if (old && now - old.at < 60_000) return old.v;
  const { data, error } = await db().rpc('market_board', { p_event: id });
  const v = error || !data ? null : (data as Board);
  if (boards.size > 50) boards.clear();
  boards.set(id, { at: now, v });
  return v;
}
/** For players: the last event that has begun, and how everybody did. */
export async function marketNow(userId: string, now = Date.now()) {
  const e = (await recent(now)).find((x) => !x.cancelled_at && isFor(x, userId) && Date.parse(x.starts_at) <= now);
  return e ? { event: { id: e.id, kind: e.kind, title: e.title, body: e.body, up: e.up, down: e.down }, board: await board(e.id, now) } : null;
}
