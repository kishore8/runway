import 'server-only';
import { adminClient } from '@/lib/supabase/server';
import type { GameState } from '@/lib/engine2/game/state';

/** Saves for the rebuilt game (migration 023). Optimistic: a save fails if someone else saved first. */
export type Row = { id: string; user_id: string; state: GameState; version: number };
const db = () => adminClient();

export async function loadActive(userId: string): Promise<Row | null> {
  const { data } = await db().from('games_v2').select('id,user_id,state,version').eq('user_id', userId).eq('status', 'active').maybeSingle();
  return (data as Row) || null;
}

export async function create(userId: string, state: GameState): Promise<Row> {
  await db().from('games_v2').update({ status: 'ended', ending: 'abandoned', ended_at: new Date().toISOString() }).eq('user_id', userId).eq('status', 'active');
  const { data, error } = await db().from('games_v2').insert({ user_id: userId, state, company: state.founder.co, sector: state.sector }).select('id,user_id,state,version').single();
  if (error || !data) throw new Error('Could not start the company. Try again.');
  return data as Row;
}

export async function save(row: Row, state: GameState): Promise<boolean> {
  const over = state.phase === 'over';
  const patch: Record<string, unknown> = { state, version: row.version + 1, updated_at: new Date().toISOString(), months: state.mi };
  if (over) Object.assign(patch, { status: 'ended', ending: state.end?.kind, payout: Math.round(state.end?.payout || 0), ended_at: new Date().toISOString() });
  const { data, error } = await db().from('games_v2').update(patch).eq('id', row.id).eq('version', row.version).select('id');
  if (error || !data?.length) return false;
  row.version++; row.state = state;
  if (over) await recordEnding(row.user_id, state).catch(() => {});
  return true;
}

/** At the end: anonymous brain samples for training (migration 022), and the founder's run count. */
async function recordEnding(userId: string, s: GameState) {
  const won = s.end?.kind === 'ipo' || (s.end?.kind === 'acq' && (s.end.payout || 0) > 0);
  const game = crypto.randomUUID();
  const rows = (s.brain.samples || []).map((r) => ({ game, mi: r.mi, v: r.v, kind: r.kind, wv: r.wv, country: 'in', sector: s.sector, ending: s.end?.kind || null, won, left: Math.max(0, s.mi - r.mi) }));
  if (rows.length) await db().from('brain_samples').insert(rows).then(() => {}, () => {});
  const { data: p } = await db().from('profiles').select('runs').eq('id', userId).maybeSingle();
  await db().from('profiles').update({ runs: ((p as any)?.runs || 0) + 1 }).eq('id', userId).then(() => {}, () => {});
}
