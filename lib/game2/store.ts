import 'server-only';
import { adminClient } from '@/lib/supabase/server';
import type { GameState } from '@/lib/engine2/game/state';
import { worth } from '@/lib/engine2/game/econ';
import type { Slot } from '@/lib/game2/slot';
import { weekOf, seasonStartOf } from '@/lib/game2/league-rank';

/** Saves for the rebuilt game (migrations 023, 024). One active company per player per slot; a team
 *  company belongs to its owner and is shared with its members. Saves are optimistic. */
export type Row = { id: string; user_id: string; state: GameState; version: number; slot: Slot; team_code?: string | null };
const db = () => adminClient();
const COLS = 'id,user_id,state,version,slot,team_code';

export async function loadActive(userId: string, slot: Slot = 'main'): Promise<Row | null> {
  if (slot === 'team') {
    const { data: ms } = await db().from('g2_members').select('game_id').eq('user_id', userId);
    const ids = (ms || []).map((m: any) => m.game_id);
    if (!ids.length) return null;
    const { data } = await db().from('games_v2').select(COLS).in('id', ids).eq('status', 'active').eq('slot', 'team').limit(1).maybeSingle();
    return (data as Row) || null;
  }
  const { data } = await db().from('games_v2').select(COLS).eq('user_id', userId).eq('slot', slot).eq('status', 'active').maybeSingle();
  return (data as Row) || null;
}

export async function create(userId: string, state: GameState, slot: Slot = 'main', extra: { season?: string; team_code?: string } = {}): Promise<Row> {
  await db().from('games_v2').update({ status: 'ended', ending: 'abandoned', ended_at: new Date().toISOString() }).eq('user_id', userId).eq('slot', slot).eq('status', 'active');
  const v = worth(state);
  const { data, error } = await db().from('games_v2').insert({ user_id: userId, state, slot, company: state.founder.co, sector: state.sector, value: v, value_start: v, ...extra }).select(COLS).single();
  if (error || !data) throw new Error(error?.code === '23505' ? 'That code is taken. Try again.' : 'Could not start the company. Try again.');
  if (slot === 'team') await db().from('g2_members').insert({ game_id: (data as Row).id, user_id: userId, role: 'owner' });
  await snapshot(userId, slot, v);
  return data as Row;
}

export async function save(row: Row, state: GameState): Promise<boolean> {
  const over = state.phase === 'over', v = worth(state);
  const patch: Record<string, unknown> = { state, version: row.version + 1, updated_at: new Date().toISOString(), months: state.mi, value: v };
  if (over) Object.assign(patch, { status: 'ended', ending: state.end?.kind, payout: Math.round(state.end?.payout || 0), ended_at: new Date().toISOString() });
  const { data, error } = await db().from('games_v2').update(patch).eq('id', row.id).eq('version', row.version).select('id');
  if (error || !data?.length) return false;
  row.version++; row.state = state;
  await snapshot(row.user_id, row.slot, v).catch(() => {});
  if (over) await recordEnding(row.user_id, state).catch(() => {});
  return true;
}

/** The first value seen in each week and season is that period's starting point for league growth. */
async function snapshot(userId: string, slot: Slot, value: number) {
  const rows = [{ user_id: userId, slot, period: 'w:' + weekOf(), value }, { user_id: userId, slot, period: 's:' + seasonStartOf(), value }];
  await db().from('g2_snap').upsert(rows, { onConflict: 'user_id,slot,period', ignoreDuplicates: true });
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
