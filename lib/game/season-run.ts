import 'server-only';
import { adminClient } from '@/lib/supabase/server';
import { seasonStartOf, msToSeasonEnd } from '@/lib/game/league-rank';
import { rankSeason } from '@/lib/game/season-rank';

/*
 * Season runs: every four weeks a season starts (the same seasons as private leagues). Season companies
 * share one economy, and the table ranks how much each company's value grew since it started.
 */
const SEASON_MS = 28 * 864e5;
export const prevSeason = (s = seasonStartOf()) => new Date(new Date(s + 'T00:00:00Z').getTime() - SEASON_MS).toISOString().slice(0, 10);

export async function seasonRun(userId: string) {
  const season = seasonStartOf();
  const [cur, prev] = await Promise.all([
    adminClient().rpc('season_run_table', { p_season: season }),
    adminClient().rpc('season_run_table', { p_season: prevSeason(season) }),
  ]);
  if (cur.error) return { available: false, season, endsIn: msToSeasonEnd() };
  const table = rankSeason(cur.data || [], userId);
  const last = rankSeason(prev.data || [], userId);
  const meIdx = table.findIndex((r) => r.me);
  const myLast = last.findIndex((r) => r.me);
  return {
    available: true,
    season,
    endsIn: msToSeasonEnd(),
    players: table.length,
    top: table.slice(0, 20),
    me: meIdx >= 0 ? { rank: meIdx + 1, ...table[meIdx] } : null,
    lastChampion: last[0] && (last[0].growth ?? 0) > 0 ? { name: last[0].name, company: last[0].company, growth: last[0].growth } : null,
    myLast: myLast >= 0 ? { rank: myLast + 1, of: last.length, growth: last[myLast].growth } : null,
  };
}
