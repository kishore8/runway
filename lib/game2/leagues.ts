import 'server-only';
import { randomBytes } from 'node:crypto';
import { adminClient } from '@/lib/supabase/server';
import { LEAGUE_LIMITS, makeCode, standings, weekOf, msToWeekEnd, seasonStartOf, msToSeasonEnd, publicNameOk, type MemberRow } from '@/lib/game2/league-rank';

/** Leagues: groups of friends who race their companies week by week and over four-week seasons.
 *  The leagues and members tables (and the join and leave functions) are shared with the first game;
 *  standings come from the rebuilt game's companies and their value snapshots. */
const db = () => adminClient();
const DAY = 864e5;

async function table(leagueId: string, meId: string) {
  const { data: mem } = await db().from('league_members').select('user_id,joined_at').eq('league_id', leagueId);
  const ms = (mem || []) as { user_id: string; joined_at: string }[];
  const ids = ms.map((m) => m.user_id);
  if (!ids.length) return { rows: [] as MemberRow[] };
  const now = new Date(), wk = weekOf(now), pw = weekOf(new Date(now.getTime() - 7 * DAY)), ss = seasonStartOf(now), ps = seasonStartOf(new Date(new Date(ss + 'T00:00:00Z').getTime() - DAY));
  const [{ data: games }, { data: profs }, { data: snaps }] = await Promise.all([
    db().from('games_v2').select('user_id,company,sector,value,state').in('user_id', ids).eq('slot', 'main').eq('status', 'active'),
    db().from('profiles').select('id,display_name').in('id', ids),
    db().from('g2_snap').select('user_id,period,value').in('user_id', ids).eq('slot', 'main').in('period', ['w:' + wk, 'w:' + pw, 's:' + ss, 's:' + ps]),
  ]);
  const snap = (u: string, p: string) => ((snaps || []) as any[]).find((x) => x.user_id === u && x.period === p)?.value ?? null;
  const rows: MemberRow[] = ms.map((m) => {
    const g = ((games || []) as any[]).find((x) => x.user_id === m.user_id), name = ((profs || []) as any[]).find((p) => p.id === m.user_id)?.display_name || 'A founder';
    return { user_id: m.user_id, display_name: name, company: g?.company ?? null, country: 'in', city: g?.state?.founder?.city ?? null, sector: g?.sector ?? null, value: g ? g.value : null, week_start: snap(m.user_id, 'w:' + wk), prev_start: snap(m.user_id, 'w:' + pw), season_start: snap(m.user_id, 's:' + ss), prev_season_start: snap(m.user_id, 's:' + ps), joined_at: m.joined_at };
  });
  return { rows };
}

export async function myLeagues(userId: string) {
  const { data: mem, error } = await db().from('league_members').select('league_id').eq('user_id', userId);
  if (error) throw error;
  const ids = (mem || []).map((m: any) => m.league_id);
  if (!ids.length) return { leagues: [], endsIn: msToWeekEnd(), seasonEndsIn: msToSeasonEnd() };
  const { data: ls } = await db().from('leagues').select('id,code,name,owner,created_at,is_public').in('id', ids).order('created_at');
  const leagues = await Promise.all(((ls || []) as any[]).map(async (l) => {
    const { rows } = await table(l.id, userId);
    return { id: l.id, code: l.code, name: l.name, public: !!l.is_public, mine: l.owner === userId, members: rows.length, ...standings(rows, userId) };
  }));
  return { leagues, endsIn: msToWeekEnd(), seasonEndsIn: msToSeasonEnd() };
}

export async function publicLeagues() {
  const { data, error } = await db().rpc('public_leagues', { p_limit: 20 });
  if (error) return [];
  return (data || []).map((r: any) => ({ code: r.code, name: r.name, members: Number(r.members) }));
}

export async function createLeague(userId: string, name: string, isPublic = false): Promise<{ code?: string; error?: string }> {
  if (isPublic && !publicNameOk(name)) return { error: 'Public league names can use letters, numbers and spaces, and must be suitable for everyone.' };
  const { count } = await db().from('leagues').select('id', { count: 'exact', head: true }).eq('owner', userId);
  if ((count || 0) >= LEAGUE_LIMITS.maxOwned) return { error: `You can run up to ${LEAGUE_LIMITS.maxOwned} leagues.` };
  const { count: inN } = await db().from('league_members').select('league_id', { count: 'exact', head: true }).eq('user_id', userId);
  if ((inN || 0) >= LEAGUE_LIMITS.maxLeagues) return { error: `You can be in up to ${LEAGUE_LIMITS.maxLeagues} leagues. Leave one first.` };
  for (let i = 0; i < 5; i++) {
    const code = makeCode(randomBytes(6));
    const { data, error } = await db().from('leagues').insert({ code, name, owner: userId, ...(isPublic ? { is_public: true } : {}) }).select('id').single();
    if (error) { if (error.code === '23505') continue; throw error; }
    await db().from('league_members').insert({ league_id: data.id, user_id: userId });
    return { code };
  }
  return { error: 'Could not create the league. Try again.' };
}

const JOIN_MSG: Record<string, string> = {
  no_league: 'No league has that code. Check it and try again.',
  full: `That league is full (${LEAGUE_LIMITS.maxMembers} founders).`,
  too_many: `You can be in up to ${LEAGUE_LIMITS.maxLeagues} leagues. Leave one first.`,
};
export async function joinLeague(userId: string, code: string): Promise<{ ok?: boolean; already?: boolean; name?: string; error?: string }> {
  const { data: pl } = await db().from('leagues').select('is_public').eq('code', code).maybeSingle();
  const { data, error } = await db().rpc('join_league', { p_user: userId, p_code: code, p_max_members: (pl as any)?.is_public ? LEAGUE_LIMITS.maxPublic : LEAGUE_LIMITS.maxMembers, p_max_leagues: LEAGUE_LIMITS.maxLeagues });
  if (error) throw error;
  if (data !== 'ok' && data !== 'already') return { error: JOIN_MSG[data as string] || 'Could not join.' };
  const { data: l } = await db().from('leagues').select('name').eq('code', code).maybeSingle();
  return { ok: true, already: data === 'already', name: (l as any)?.name };
}
export async function leaveLeague(userId: string, leagueId: string) {
  const { error } = await db().rpc('leave_league', { p_user: userId, p_league: leagueId });
  if (error) throw error;
}

/** Drop value snapshots older than ten weeks (daily clean-up). */
export async function pruneSnaps() {
  const cut = new Date(Date.now() - 70 * DAY).toISOString();
  await db().from('g2_snap').delete().lt('created_at', cut);
}

/** Season companies: everyone starts in the same four-week season with one shared economy. Ranked by growth in value. */
export async function seasonTable(userId: string) {
  const season = seasonStartOf();
  const { data } = await db().from('games_v2').select('user_id,company,value,value_start,status,ending').eq('slot', 'season').eq('season', season).limit(500);
  const rows = ((data || []) as any[]).map((r) => ({ ...r, growth: Number(r.value_start) > 0 ? Number(r.value) / Number(r.value_start) - 1 : 0 }));
  const ids = Array.from(new Set(rows.map((r) => r.user_id)));
  const { data: ps } = ids.length ? await db().from('profiles').select('id,display_name').in('id', ids) : { data: [] as any[] };
  const name = (id: string) => String(((ps || []) as any[]).find((p) => p.id === id)?.display_name || 'A founder');
  const ranked = rows.sort((a, b) => b.growth - a.growth).map((r) => ({ me: r.user_id === userId, name: name(r.user_id), company: r.company, growth: Math.round(r.growth * 1000) / 1000, over: r.status === 'ended' }));
  const meIdx = ranked.findIndex((r) => r.me);
  return { season, endsIn: msToSeasonEnd(), players: ranked.length, top: ranked.slice(0, 20), me: meIdx >= 0 ? { rank: meIdx + 1, ...ranked[meIdx] } : null };
}
