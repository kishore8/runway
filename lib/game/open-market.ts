import 'server-only';
import { adminClient } from '@/lib/supabase/server';
import { kin } from '@/lib/engine/core';
import { cleanName } from '@/lib/engine/foes';
import { pick, type Listed } from '@/lib/engine/open-market';

/*
 * The open market: the database side. Which company is chosen, and why, is lib/engine/open-market.ts.
 *
 * A founder with no league friend in their market gets another founder's company as their rival: the same city, the
 * same kind of business, about their size, as its founder last left it. Only the company's name, price and size are
 * read; the founder's own name is never sent, and neither is the game's id.
 *
 * Best effort, like the friend lookup beside it: on any failure the answer is null and the invented rival stays.
 */
const db = () => adminClient();
/** A company nobody has opened for this long is not competing with anybody. */
export const FRESH_DAYS = 30;
const cache = new Map<string, { at: number; v: Open | null }>();
export type Open = { n: string; by: ''; price: number; users: number; copy?: any; seen?: string; open: 1 };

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
      };
    }
  } catch {
    v = null; // a column or table missing, or the database slow: the invented rival stays
  }
  cache.set(key, { at: now, v });
  if (cache.size > 5000) cache.clear();
  return v;
}
/** For tests: forget what was looked up. */
export const forget = () => cache.clear();
