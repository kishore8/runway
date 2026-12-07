import 'server-only';
import { randomBytes } from 'node:crypto';
import { adminClient } from '@/lib/supabase/server';
import { makeCode } from '@/lib/game2/league-rank';
import type { Row } from '@/lib/game2/store';

/** Team companies: one company, several founders. Anyone in the team can act; story decisions are voted on. */
const db = () => adminClient();
export const TEAM_MAX = 5;

export const newTeamCode = () => makeCode(randomBytes(6));

export async function members(gameId: string) {
  const { data: ms } = await db().from('g2_members').select('user_id,role,joined_at').eq('game_id', gameId).order('joined_at');
  const ids = ((ms || []) as any[]).map((m) => m.user_id);
  const { data: ps } = ids.length ? await db().from('profiles').select('id,display_name').in('id', ids) : { data: [] as any[] };
  return ((ms || []) as any[]).map((m) => ({ id: m.user_id as string, role: m.role as string, name: String(((ps || []) as any[]).find((p) => p.id === m.user_id)?.display_name || 'A founder') }));
}

export async function joinTeam(userId: string, code: string): Promise<{ ok?: boolean; company?: string; error?: string }> {
  const { data: g } = await db().from('games_v2').select('id,company').eq('team_code', code).eq('status', 'active').maybeSingle();
  if (!g) return { error: 'No team company has that code. Check it and try again.' };
  const { data: mine } = await db().from('g2_members').select('game_id').eq('user_id', userId);
  if ((mine || []).length) {
    const { data: act } = await db().from('games_v2').select('id').in('id', (mine || []).map((m: any) => m.game_id)).eq('status', 'active').eq('slot', 'team');
    if ((act || []).some((a: any) => a.id === (g as any).id)) return { ok: true, company: (g as any).company };
    if ((act || []).length) return { error: 'You are already in a team company. Leave it first.' };
  }
  const { count } = await db().from('g2_members').select('user_id', { count: 'exact', head: true }).eq('game_id', (g as any).id);
  if ((count || 0) >= TEAM_MAX) return { error: `That team is full (${TEAM_MAX} founders).` };
  await db().from('g2_members').insert({ game_id: (g as any).id, user_id: userId, role: 'member' });
  return { ok: true, company: (g as any).company };
}

export async function leaveTeam(userId: string, row: Row) {
  await db().from('g2_members').delete().eq('game_id', row.id).eq('user_id', userId);
  const rest = await members(row.id);
  if (!rest.length) await db().from('games_v2').update({ status: 'ended', ending: 'abandoned', ended_at: new Date().toISOString() }).eq('id', row.id);
  else if (row.user_id === userId) {
    // the longest-serving member takes over
    await db().from('games_v2').update({ user_id: rest[0].id }).eq('id', row.id);
    await db().from('g2_members').update({ role: 'owner' }).eq('game_id', row.id).eq('user_id', rest[0].id);
  }
}

/** A vote on the open story decision. Returns the choice to apply once a majority agrees, or null. */
export function vote(state: any, userId: string, i: number, crew: number): number | null {
  const p = state.pending;
  if (!p) return null;
  p.votes = { ...(p.votes || {}), [userId]: i };
  const tally = Object.values(p.votes as Record<string, number>).filter((x) => x === i).length;
  return tally >= Math.floor(crew / 2) + 1 ? i : null;
}
