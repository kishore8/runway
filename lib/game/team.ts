import 'server-only';
import { randomBytes } from 'node:crypto';
import { adminClient } from '@/lib/supabase/server';
import { createGame, type GameRow } from '@/lib/game/store';
import { makeCode, cleanCode } from '@/lib/game/league-rank';
import type { GameState } from '@/lib/engine/core';

/*
 * Co-founder mode: two or three friends run one company. The founder who starts it is the CEO;
 * friends join with the company's code as CTO (product and building) or COO (money and operations).
 * Founders split the founders' shares equally; big decisions go to a vote (lib/game/votes.ts).
 */
const db = () => adminClient();
export const ROLES = { ceo: 'CEO', cto: 'CTO', coo: 'COO' } as const;
export type Role = keyof typeof ROLES;
export const ROLE_TEXT: Record<Role, string> = {
  ceo: 'strategy, fundraising and the final say when founders disagree',
  cto: 'product, building and engineers',
  coo: 'money, hiring, prices and operations',
};

export type CrewMember = { n: string; r: Role; share: number; me: boolean };

/** Starts a team company: the creator is the CEO, with a code friends can join with. */
export async function newTeam(userId: string, state: GameState): Promise<GameRow> {
  // one active team company per player, as a member or a founder
  const { data: mine } = await db().from('game_members').select('game_id').eq('user_id', userId);
  if (mine?.length) {
    const { data: act } = await db().from('games').select('id,user_id').in('id', mine.map((m: any) => m.game_id)).eq('status', 'active').eq('slot', 'team');
    for (const g of act || []) {
      if ((g as any).user_id !== userId) throw new Error('You are already a co-founder of another team company. Leave it first.');
    }
  }
  let row: GameRow | null = null;
  for (let i = 0; i < 4 && !row; i++) {
    try {
      row = await createGame(userId, state, 'team', { team_code: makeCode(randomBytes(6)) });
    } catch (e: any) {
      if (!/team_code/.test(String(e?.message || '')) || i === 3) throw e; // retry only a clashing code
    }
  }
  if (!row) throw new Error('Could not start the company');
  const { data: g } = await db().from('games').select('team_code').eq('id', row.id).single();
  row.team_code = (g as any)?.team_code || null;
  await db().from('game_members').insert({ game_id: row.id, user_id: userId, role: 'ceo', name: String(state.name || 'Founder').slice(0, 24), share: 100 });
  row.role = 'ceo';
  return row;
}

/** The founders with their accounts, for votes (server only). */
export async function teamMembers(gameId: string) {
  const { data } = await db().from('game_members').select('user_id,role,name').eq('game_id', gameId).order('joined_at');
  return (data || []) as { user_id: string; role: string; name: string }[];
}

/** The founders of a team company, for the game screen. */
export async function teamCrew(gameId: string, meId: string): Promise<CrewMember[]> {
  const { data } = await db().from('game_members').select('user_id,role,name,share,joined_at').eq('game_id', gameId).order('joined_at');
  return (data || []).map((m: any) => ({ n: m.name, r: m.role, share: Number(m.share) || 0, me: m.user_id === meId }));
}

/** Join a friend's company. Founders' shares are then split equally. */
export async function joinTeam(userId: string, rawCode: string, role: Role, name: string) {
  const code = cleanCode(rawCode);
  if (!code) return { error: 'Company codes are 6 letters and numbers.' };
  const { data, error } = await db().rpc('join_team', { p_user: userId, p_code: code, p_role: role, p_name: name });
  if (error) return { error: 'Team companies are not available yet. Try again later.' };
  const r = String(data);
  const msg: Record<string, string> = {
    no_team: 'No company with that code is running right now.',
    busy: 'You are already a co-founder of another company. Leave it first.',
    full: 'That company already has three founders.',
    taken: `That company already has a ${ROLES[role]}. Pick another role.`,
  };
  if (msg[r]) return { error: msg[r] };
  const { data: g } = await db().from('games').select('id').eq('team_code', code).eq('status', 'active').maybeSingle();
  if (g) await evenShares((g as any).id);
  return { ok: true, already: r === 'already' };
}

async function evenShares(gameId: string) {
  const { data } = await db().from('game_members').select('user_id').eq('game_id', gameId);
  const n = (data || []).length;
  if (!n) return;
  const each = Math.round((100 / n) * 100) / 100;
  await db().from('game_members').update({ share: each }).eq('game_id', gameId);
}

/** Leave a team company. If the CEO leaves, the longest-standing founder takes over; the last one out ends it. */
export async function leaveTeam(userId: string) {
  const { data: ms } = await db().from('game_members').select('game_id,role').eq('user_id', userId);
  for (const m of ms || []) {
    const { data: g } = await db().from('games').select('id,user_id,status,slot').eq('id', (m as any).game_id).maybeSingle();
    if (!g || (g as any).status !== 'active' || (g as any).slot !== 'team') continue;
    await db().from('game_members').delete().eq('game_id', (g as any).id).eq('user_id', userId);
    const { data: rest } = await db().from('game_members').select('user_id,role').eq('game_id', (g as any).id).order('joined_at');
    if (!rest || !rest.length) {
      await db().from('games').update({ status: 'ended', ending: 'abandoned', ended_at: new Date().toISOString() }).eq('id', (g as any).id);
    } else {
      if ((g as any).user_id === userId) {
        const next = rest[0] as any;
        // the company row moves to the next founder, who becomes CEO
        await db().from('games').update({ user_id: next.user_id }).eq('id', (g as any).id);
        if (next.role !== 'ceo') {
          await db().from('game_members').update({ role: 'ceo' }).eq('game_id', (g as any).id).eq('user_id', next.user_id);
        }
      }
      await evenShares((g as any).id);
    }
  }
  return { ok: true };
}
