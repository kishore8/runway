import 'server-only';
import { randomBytes } from 'node:crypto';
import { adminClient } from '@/lib/supabase/server';
import { quarterId } from '@/lib/game/endless';
import { LEAGUE_LIMITS, makeCode, standings, weekOf, msToWeekEnd, seasonStartOf, msToSeasonEnd, publicNameOk, type MemberRow } from '@/lib/game/league-rank';
import { memberKey } from '@/lib/game/offers';

const db = () => adminClient();

export async function myLeagues(userId: string) {
  const { data: mem, error } = await db().from('league_members').select('league_id').eq('user_id', userId);
  if (error) throw error;
  const ids = (mem || []).map((m: any) => m.league_id);
  if (!ids.length) return { leagues: [], endsIn: msToWeekEnd(), seasonEndsIn: msToSeasonEnd() };
  const r1 = await db().from('leagues').select('id,code,name,owner,created_at,is_public').in('id', ids).order('created_at');
  // before migration 020 there is no is_public column
  const ls: any[] = (r1.error ? (await db().from('leagues').select('id,code,name,owner,created_at').in('id', ids).order('created_at')).data : r1.data) || [];
  const season = quarterId(), week = weekOf();
  const leagues = await Promise.all(
    (ls || []).map(async (l: any) => {
      // four-week seasons (migration 017); falls back to the weekly-only table before it runs
      let { data: rows, error: e2 } = await db().rpc('league_table_v2', { p_league: l.id, p_season: season, p_week: week, p_season_start: seasonStartOf() });
      if (e2) ({ data: rows } = await db().rpc('league_table', { p_league: l.id, p_season: season, p_week: week }));
      const t = standings((rows || []) as MemberRow[], userId);
      // a handle per row so a player can make an offer for a league mate's company without seeing account ids
      const keys = new Map(((rows || []) as MemberRow[]).map((r) => [r.display_name + '|' + r.company, memberKey(r.user_id)]));
      const withKey = (list: any[]) => list.map((x) => (x.me ? x : { ...x, key: keys.get(x.name + '|' + x.company) }));
      return { id: l.id, code: l.code, name: l.name, public: !!l.is_public, mine: l.owner === userId, members: (rows || []).length, ...t, week: withKey(t.week), season: withKey(t.season) };
    }),
  );
  return { leagues, endsIn: msToWeekEnd(), seasonEndsIn: msToSeasonEnd() };
}

/** The biggest public leagues, for anyone to browse and join. */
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
    if (error) {
      if (error.code === '23505') continue; // code already taken: try another
      throw error;
    }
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
  // public leagues (a college, a company) can be much bigger than a group of friends
  const { data: pl } = await db().from('leagues').select('is_public').eq('code', code).maybeSingle();
  const { data, error } = await db().rpc('join_league', {
    p_user: userId, p_code: code, p_max_members: (pl as any)?.is_public ? LEAGUE_LIMITS.maxPublic : LEAGUE_LIMITS.maxMembers, p_max_leagues: LEAGUE_LIMITS.maxLeagues,
  });
  if (error) throw error;
  if (data !== 'ok' && data !== 'already') return { error: JOIN_MSG[data as string] || 'Could not join.' };
  const { data: l } = await db().from('leagues').select('name').eq('code', code).maybeSingle();
  return { ok: true, already: data === 'already', name: l?.name };
}

export async function leaveLeague(userId: string, leagueId: string) {
  const { error } = await db().rpc('leave_league', { p_user: userId, p_league: leagueId });
  if (error) throw error;
}

/** Drops weekly snapshots older than ten weeks (called by the daily clean-up job). */
export async function pruneWeeks() {
  const cut = new Date(Date.now() - 70 * 864e5);
  await db().from('company_week').delete().lt('week', weekOf(cut));
}
