import 'server-only';
import { adminClient } from '@/lib/supabase/server';
import type { GameState } from '@/lib/engine2/game/state';

const db = () => adminClient();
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
