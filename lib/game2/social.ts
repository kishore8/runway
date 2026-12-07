import 'server-only';
import { adminClient } from '@/lib/supabase/server';
import type { GameState } from '@/lib/engine2/game/state';

const db = () => adminClient();
export const REACTS = ['clap', 'fire', 'oof', 'idea'] as const;
export type React = (typeof REACTS)[number];
const cr = (n: number) => (n >= 1e7 ? `₹${(n / 1e7).toFixed(n >= 1e8 ? 0 : 1)} crore` : `₹${Math.round(n / 1e5)} lakh`);

/** News for friends in your leagues, from this action's events. Never blocks the game. */
export async function postNews(userId: string, s: GameState, events: { t: string; [k: string]: any }[]) {
  const lines: { kind: string; text: string }[] = [];
  for (const e of events) {
    if (e.t === 'product.launched') lines.push({ kind: 'launch', text: `launched ${s.founder.co}` });
    if (e.t === 'funding.closed') lines.push({ kind: 'raise', text: `raised ${cr(e.amount)} for ${s.founder.co}` });
    if (e.t === 'game.over') {
      const k = e.kind;
      lines.push({ kind: 'ending', text: k === 'acq' ? `sold ${s.founder.co}${e.payout ? ` and took home ${cr(e.payout)}` : ''}` : k === 'ipo' ? `took ${s.founder.co} public` : k === 'broke' ? `ran out of cash at ${s.founder.co} after ${s.mi} months` : `closed ${s.founder.co}` });
    }
  }
  if (!lines.length) return;
  try {
    const { data: p } = await db().from('profiles').select('display_name').eq('id', userId).maybeSingle();
    const name = String((p as any)?.display_name || s.founder.name).slice(0, 24);
    await db().from('friend_feed').insert(lines.map((l) => ({ user_id: userId, name, company: s.founder.co.slice(0, 40), kind: l.kind, text: l.text.slice(0, 160) })));
  } catch { /* feed is optional */ }
}

/** The best exits of the last 90 days in the rebuilt game. */
export async function board() {
  const since = new Date(Date.now() - 90 * 864e5).toISOString();
  const { data } = await db().from('games_v2').select('user_id,company,sector,ending,payout,months').eq('status', 'ended').in('ending', ['acq', 'ipo']).gt('payout', 0).gte('ended_at', since).order('payout', { ascending: false }).limit(20);
  const rows = (data || []) as any[];
  const ids = Array.from(new Set(rows.map((r) => r.user_id)));
  const { data: ps } = ids.length ? await db().from('profiles').select('id,display_name').in('id', ids) : { data: [] as any[] };
  const name = (id: string) => String(((ps || []) as any[]).find((p) => p.id === id)?.display_name || 'A founder');
  return rows.map((r) => ({ name: name(r.user_id), company: r.company, sector: r.sector, ending: r.ending, payout: Number(r.payout), months: r.months }));
}

/** The last two weeks of news from everyone in your leagues (and you), with reactions. */
export async function readFeed(userId: string) {
  const { data: mine } = await db().from('league_members').select('league_id').eq('user_id', userId);
  const lids = (mine || []).map((m: any) => m.league_id);
  let ids = [userId];
  if (lids.length) {
    const { data: mem } = await db().from('league_members').select('user_id').in('league_id', lids).limit(500);
    ids = Array.from(new Set([userId, ...(mem || []).map((m: any) => m.user_id)]));
  }
  const since = new Date(Date.now() - 14 * 864e5).toISOString();
  const { data: items, error } = await db().from('friend_feed').select('id,user_id,name,company,kind,text,created_at').in('user_id', ids).gte('created_at', since).order('created_at', { ascending: false }).limit(40);
  if (error) throw error;
  const list = (items || []) as any[];
  const { data: rs } = list.length ? await db().from('feed_reacts').select('item_id,user_id,emoji').in('item_id', list.map((i) => i.id)) : { data: [] as any[] };
  return {
    friends: ids.length - 1,
    items: list.map((i) => {
      const mine = (rs || []).filter((r: any) => r.item_id === i.id);
      const counts = Object.fromEntries(REACTS.map((k) => [k, mine.filter((r: any) => r.emoji === k).length]));
      return { id: i.id, me: i.user_id === userId, name: i.name, company: i.company, kind: i.kind, text: i.text, at: i.created_at, counts, my: (mine.find((r: any) => r.user_id === userId) as any)?.emoji || null };
    }),
  };
}

/** React to a friend's news (tap the same reaction again to take it back). Only items you can see. */
export async function react(userId: string, id: number, emoji: React) {
  const { data: item } = await db().from('friend_feed').select('id,user_id').eq('id', id).maybeSingle();
  if (!item) return { error: 'That news is gone.' };
  if ((item as any).user_id !== userId) {
    const { data: a } = await db().from('league_members').select('league_id').eq('user_id', userId);
    const { data: b } = await db().from('league_members').select('league_id').eq('user_id', (item as any).user_id);
    const shared = (a || []).some((x: any) => (b || []).some((y: any) => y.league_id === x.league_id));
    if (!shared) return { error: 'You can only react to friends in your leagues.' };
  }
  const { data: cur } = await db().from('feed_reacts').select('emoji').eq('item_id', id).eq('user_id', userId).maybeSingle();
  if ((cur as any)?.emoji === emoji) await db().from('feed_reacts').delete().eq('item_id', id).eq('user_id', userId);
  else await db().from('feed_reacts').upsert({ item_id: id, user_id: userId, emoji }, { onConflict: 'item_id,user_id' });
  return { ok: true };
}
