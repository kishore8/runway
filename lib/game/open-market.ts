import 'server-only';
import { adminClient } from '@/lib/supabase/server';
import { kin, type GameState } from '@/lib/engine/core';
import { cleanName } from '@/lib/engine/foes';
import { pick, type Listed } from '@/lib/engine/open-market';

/*
 * The open market: the database side. Which company is chosen, and why, is lib/engine/open-market.ts.
 *
 * A founder with no league friend in their market gets another founder's company as their rival: the same city, the
 * same kind of business, about their size, as its founder last left it. Only the company's name, price and size are
 * read; the founder's own name is never sent. The other game's id stays on the server (the engine strips it from what
 * a browser is given), so that news can go back to that company's founder: `shareMarket` after a move, `marketMail`
 * on a visit. News needs migration 042; without the table none is written or read and nothing else changes.
 *
 * Best effort, like the friend lookup beside it: on any failure the answer is null and the invented rival stays.
 */
const db = () => adminClient();
/** A company nobody has opened for this long is not competing with anybody. */
export const FRESH_DAYS = 30;
const cache = new Map<string, { at: number; v: Open | null }>();
export type Open = {
  n: string;
  by: '';
  price: number;
  users: number;
  copy?: any;
  seen?: string;
  open: 1;
  /** for the server only */ gid: string;
};

/** A value the query asked for by name (`state->users` comes back as `users`), or the same thing inside the save. */
const at = (row: any, k: string) => (row?.[k] !== undefined ? row[k] : row?.state?.[k]);

/** Another founder's company in the same city and business, about this size. Cached for two minutes. */
export async function openRival(
  userId: string,
  city: string,
  sector: string,
  users: number,
  rival?: string,
  now = Date.now(),
): Promise<Open | null> {
  const key = `${userId}|${city}|${sector}`;
  const hit = cache.get(key);
  if (hit && now - hit.at < 120_000) return hit.v;
  let v: Open | null = null;
  try {
    const since = new Date(now - FRESH_DAYS * 86_400_000).toISOString();
    const { data: gs } = await db()
      .from('games')
      .select('id,user_id,company,sector,updated_at,state->lev,state->users,state->phase')
      .neq('user_id', userId)
      .eq('status', 'active')
      .eq('slot', 'main')
      .eq('city', city)
      .in('sector', kin(sector))
      .gte('updated_at', since)
      .order('updated_at', { ascending: false })
      .limit(60);
    const list: Listed[] = ((gs || []) as any[])
      .filter((g) => g.user_id !== userId && at(g, 'phase') === 'hq' && String(g.updated_at || since) >= since)
      .map((g) => {
        const lev = at(g, 'lev') || {};
        return {
          id: String(g.id),
          co: String(g.company || ''),
          sector: String(g.sector || ''),
          users: Number(at(g, 'users') || 0),
          price: Number(lev.price || 1) * (1 - Number(lev.disc || 0) / 100),
        };
      });
    const g = pick({ sector, users, rival }, list);
    if (g) {
      /* how they fight, once their own fight for a city has begun; nothing before that, or before migration 036 */
      const { data: c } = await db().from('rival_copies').select('body,updated_at').eq('game_id', g.id).maybeSingle();
      const body = (c as any)?.body;
      v = {
        n: cleanName(g.co),
        by: '',
        price: g.price,
        users: g.users,
        ...(body ? { copy: { ...body, id: g.id }, seen: String((c as any).updated_at || '') } : {}),
        open: 1,
        gid: g.id,
      };
    }
  } catch {
    v = null; // a column or table missing, or the database slow: the invented rival stays
  }
  cache.set(key, { at: now, v });
  if (cache.size > 5000) cache.clear();
  return v;
}

/* ---- news that travels back ---- */
/** What this server has already offered, so the same news is not offered after every move. */
const told = new Map<string, Set<string>>();
const lastMail = new Map<string, number>();
const MAIL_EVERY = 2 * 60_000;

/**
 * After a move: what happened to the other founder's company in this game, for its owner to hear. The facts are on
 * this game's rival (lib/engine/open-market.ts); the table keeps one row for each (migration 042), whatever is offered.
 */
export async function shareMarket(gameId: string, state: GameState): Promise<number> {
  const s = state as any,
    r = s.rival,
    to = s.frRival?.gid;
  if (!r?.open || s.run || typeof to !== 'string' || !to || to === gameId || s.frRival?.n !== r.n) return 0;
  const company = cleanName(s.co),
    city = String(s.city || '').slice(0, 40);
  if (company.length < 2) return 0;
  const news: { kind: string; how: string; at: number }[] = [];
  if (Number.isFinite(r.since)) news.push({ kind: 'met', how: '', at: Math.max(0, Math.floor(r.since)) });
  if (r.said && Number.isFinite(r.said.mi))
    news.push({ kind: 'answer', how: String(r.said.how || '').slice(0, 20), at: Math.max(0, Math.floor(r.said.mi)) });
  if (s.phase === 'over')
    news.push({ kind: 'ended', how: String(s.end || '').slice(0, 20), at: Math.max(0, Math.floor(s.mi || 0)) });
  const seen = told.get(gameId) || new Set<string>(),
    fresh = news.filter((x) => !seen.has(`${to}|${x.kind}|${x.at}`));
  if (!fresh.length) return 0;
  try {
    const { error } = await db()
      .from('market_reports')
      .upsert(
        fresh.map((x) => ({ to_game: to, from_game: gameId, kind: x.kind, how: x.how, company, city, at: x.at, seen: false })),
        { onConflict: 'to_game,from_game,kind,at', ignoreDuplicates: true },
      );
    if (error) return 0; // the table is not there yet, or the database is slow: the next move offers it again
    for (const x of fresh) seen.add(`${to}|${x.kind}|${x.at}`);
    told.set(gameId, seen);
    if (told.size > 5000) told.clear();
    return fresh.length;
  } catch {
    return 0;
  }
}

/** On a visit: the news waiting for this company, marked read in the step that reads it. Null when there is none. */
export async function marketMail(
  gameId: string,
  state: GameState,
  now = Date.now(),
): Promise<{ k: string; how: string; co: string; city: string }[] | null> {
  const s = state as any;
  if (s.phase !== 'hq' || s.run || s.pending) return null;
  if ((lastMail.get(gameId) || 0) > now - MAIL_EVERY) return null;
  lastMail.set(gameId, now);
  if (lastMail.size > 5000) lastMail.clear();
  try {
    /* marked as read in the same step that reads them: if the save after this fails the news is lost, never told twice */
    const { data } = await db()
      .from('market_reports')
      .update({ seen: true })
      .eq('to_game', gameId)
      .eq('seen', false)
      .select('kind,how,company,city')
      .limit(20);
    const list = ((data || []) as any[]).map((x) => ({
      k: String(x.kind),
      how: String(x.how || ''),
      co: String(x.company || ''),
      city: String(x.city || ''),
    }));
    return list.length ? list : null;
  } catch {
    return null;
  }
}
/** For tests: forget what was looked up and what was offered. */
export const forget = () => (cache.clear(), told.clear(), lastMail.clear());
