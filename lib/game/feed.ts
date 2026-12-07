import 'server-only';
import { adminClient } from '@/lib/supabase/server';
import type { GameEvent, GameState } from '@/lib/engine/core';
import { feedRows } from '@/lib/game/feed-rows';

const db = () => adminClient();
export const REACTS = ['clap', 'fire', 'oof', 'idea'] as const;
export type React = (typeof REACTS)[number];

/** Saves this turn's feed items. Main companies only; never blocks the game. */
export async function postFeed(userId: string, s: GameState, events: GameEvent[], slot: string) {
  if (slot !== 'main') return;
  if (!events.some((e: any) => e.t === 'news' || e.t === 'feed' || e.t === 'ended')) return;
  try {
    const { data: p } = await db().from('profiles').select('display_name').eq('id', userId).maybeSingle();
    const rows = feedRows(userId, s, events, String((p as any)?.display_name || s.name || 'A founder'));
    if (rows.length) await db().from('friend_feed').insert(rows);
  } catch {
    /* the feed table may not exist yet (migration 021) */
  }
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
