import 'server-only';
import { createHash } from 'node:crypto';
import { adminClient } from '@/lib/supabase/server';
import { weekOf, msToWeekEnd } from '@/lib/game/league-rank';
import { arr, mom, bindView, GOALS, type GameState } from '@/lib/engine/core';

/*
 * Demo day, every week. Founders put their company up once a week: the pitch is the company's own
 * numbers (no free text, so nothing needs moderating). Every founder gets 100 pretend points a week
 * to back up to three companies. The three most-backed companies get a boost when the week ends.
 */
const db = () => adminClient();
const key = (week: string, userId: string) => createHash('sha256').update(`runway-demo|${week}|${userId}`).digest('hex').slice(0, 16);
const prevWeek = (w = weekOf()) => new Date(new Date(w + 'T00:00:00Z').getTime() - 7 * 864e5).toISOString().slice(0, 10);

/** The numbers a company pitches with. */
export function pitchOf(state: GameState) {
  bindView(state);
  const s = state as any, g = (GOALS as any[])[s.goal] || null;
  return { arr: Math.round(arr()), growth: Math.round((mom() || 0) * 1000) / 1000, users: Math.round(s.users || 0), stage: s.phase === 'garage' ? 'Garage' : s.listed ? 'Listed' : g ? `Raising ${g.n}` : 'Growing', cities: (s.cities || []).length || 1 };
}

export async function demoInfo(userId: string) {
  const week = weekOf();
  const [{ data: rows, error }, { data: mine }, { data: last }] = await Promise.all([
    db().rpc('demo_table', { p_week: week }),
    db().from('demo_backs').select('target,amount').eq('week', week).eq('voter', userId),
    db().rpc('demo_table', { p_week: prevWeek(week) }),
  ]);
  if (error) return { available: false };
  const backs = new Map((mine || []).map((b: any) => [b.target, b.amount]));
  const used = (mine || []).reduce((a: number, b: any) => a + b.amount, 0);
  const table = (rows || []).map((r: any) => ({
    key: key(week, r.user_id), me: r.user_id === userId, name: r.display_name, company: r.company, country: r.country, city: r.city, sector: r.sector,
    pitch: r.pitch, backing: Number(r.backing), backers: Number(r.backers), mine: backs.get(r.user_id) || 0,
  }));
  return {
    available: true,
    week,
    endsIn: msToWeekEnd(),
    entered: table.some((r: any) => r.me),
    left: 100 - used,
    picks: (mine || []).length,
    table: table.slice(0, 30),
    lastWinners: (last || []).slice(0, 3).filter((r: any) => Number(r.backing) > 0).map((r: any) => ({ name: r.display_name, company: r.company, backing: Number(r.backing) })),
  };
}

export async function enterDemo(userId: string, gameId: string, state: GameState) {
  bindView(state);
  if (state.phase !== 'hq' && !(state.phase === 'garage' && arr() > 0)) return { error: 'Put your company up once it has paying customers.' };
  const { data: prof } = await db().from('profiles').select('display_name').eq('id', userId).maybeSingle();
  const s = state as any;
  const { error } = await db().from('demo_entries').upsert({
    week: weekOf(), user_id: userId, game_id: gameId, display_name: (prof as any)?.display_name || s.name || 'Founder',
    company: s.co, country: s.country || 'in', city: s.city, sector: s.sector, pitch: pitchOf(state),
  }, { onConflict: 'week,user_id' });
  if (error) return { error: 'Demo day is not available right now.' };
  return { ok: true };
}

export async function backDemo(userId: string, k: string, amount: number) {
  const week = weekOf();
  const { data: rows } = await db().from('demo_entries').select('user_id').eq('week', week);
  const target = (rows || []).map((r: any) => r.user_id).find((u: string) => key(week, u) === k);
  if (!target) return { error: 'That company is not in this week\'s demo day.' };
  const { data, error } = await db().rpc('demo_back', { p_week: week, p_voter: userId, p_target: target, p_amount: Math.max(1, Math.min(100, Math.round(amount))) });
  if (error) return { error: 'Demo day is not available right now.' };
  const msg: Record<string, string> = { self: 'You cannot back your own company.', no_entry: 'That company is not in this week\'s demo day.', too_many: 'You can back up to three companies a week.', over: 'You have 100 points a week to spread over your picks.' };
  return msg[String(data)] ? { error: msg[String(data)] } : { ok: true };
}

/** Last week's top three, once each: returns the rank to reward, or null. */
const claimed = new Map<string, string>();
export async function claimDemo(userId: string): Promise<number | null> {
  const w = prevWeek();
  if (claimed.get(userId) === w) return null; // checked already this week on this server
  claimed.set(userId, w);
  if (claimed.size > 20000) claimed.clear();
  const { data, error } = await db().rpc('demo_table', { p_week: w });
  if (error || !data) return null;
  const i = (data as any[]).slice(0, 3).findIndex((r: any) => r.user_id === userId && Number(r.backing) > 0);
  if (i < 0) return null;
  const { error: e2 } = await db().from('demo_rewards').insert({ week: w, user_id: userId, rank: i + 1 });
  return e2 ? null : i + 1; // already rewarded: the insert fails on the primary key
}
