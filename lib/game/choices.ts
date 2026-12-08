import 'server-only';
import { adminClient } from '@/lib/supabase/server';
import type { GameEvent } from '@/lib/engine/core';

/** Counts this turn's story decisions (anonymous: the story, the option, whether it went well). Never blocks the game. */
export async function recordChoices(events: GameEvent[], slot: string) {
  if (slot !== 'main') return;
  const cs = events.filter((e: any) => e.t === 'choice' && e.ev && e.c).slice(0, 5) as any[];
  for (const e of cs) {
    try { await adminClient().rpc('bump_choice', { p_ev: String(e.ev).slice(0, 120), p_c: String(e.c).slice(0, 120), p_good: e.good ? 1 : 0 }); }
    catch { /* migration 026 may not have run yet */ }
  }
}

/** Everyone's split for one story: each option's share and how often it went well. */
export async function choiceSplit(ev: string) {
  const { data, error } = await adminClient().from('choice_stats').select('c,n,good').eq('ev', ev.slice(0, 120));
  if (error || !data) return null;
  const total = data.reduce((a: number, r: any) => a + (r.n || 0), 0);
  return { total, rows: data.map((r: any) => ({ c: r.c, share: total ? Math.round((r.n / total) * 100) : 0, n: r.n, wentWell: r.n ? Math.round((r.good / r.n) * 100) : 0 })).sort((a: any, b: any) => b.n - a.n) };
}
