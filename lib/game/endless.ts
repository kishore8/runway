import 'server-only';
import { adminClient } from '@/lib/supabase/server';
import { levelOf, LEVELS, PERKS, repFor, bindView, defense, empireInfo, type GameState, type GameEvent } from '@/lib/engine/core';
import { weekOf } from '@/lib/game/league-rank';

/*
 * Endless play: serial-founder reputation, weekly city seasons, live events and raids between players.
 */
const db = () => adminClient();

/* ---------- seasons: one per IST week, e.g. 2026-W48 ---------- */
export function seasonId(d = new Date()) {
  const ist = new Date(d.getTime() + 5.5 * 3600e3);
  const t = new Date(Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth(), ist.getUTCDate()));
  const day = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - day);
  const y = t.getUTCFullYear();
  const wk = Math.ceil(((t.getTime() - Date.UTC(y, 0, 1)) / 864e5 + 1) / 7);
  return `${y}-W${String(wk).padStart(2, '0')}`;
}
/** Seconds until the season ends (Monday 00:00 IST). */
export function seasonEndsIn(d = new Date()) {
  const ist = new Date(d.getTime() + 5.5 * 3600e3);
  const day = ist.getUTCDay() || 7;
  const next = Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth(), ist.getUTCDate() + (8 - day)) - 5.5 * 3600e3;
  return Math.max(0, Math.round((next - d.getTime()) / 1000));
}
const SEASON_GEMS = (rank: number) => (rank === 1 ? 100 : rank === 2 ? 60 : rank === 3 ? 40 : rank <= 10 ? 15 : 0);

export async function recordPoints(userId: string, state: GameState, events: GameEvent[]) {
  const pts = events.filter((e) => e.t === 'pts').reduce((a, e) => a + (Number(e.n) || 0), 0);
  if (!pts || !state || state.phase === 'intro') return;
  await db().rpc('add_season_points', {
    p_user: userId, p_season: seasonId(), p_city: state.city, p_name: state.name || 'Founder', p_co: state.co || 'Startup', p_pts: Math.round(pts),
  });
}

export async function seasonBoard(city: string, season = seasonId()) {
  const { data } = await db().from('season_scores').select('display_name,company,points').eq('season', season).eq('city', city).order('points', { ascending: false }).limit(20);
  return data || [];
}

/** Pays last week's season reward once, if the player finished in the top 10 of their city. */
export async function claimLastSeason(userId: string) {
  const last = seasonId(new Date(Date.now() - 7 * 864e5));
  const { data: r } = await db().rpc('season_rank', { p_season: last, p_user: userId });
  const row = Array.isArray(r) ? r[0] : r;
  if (!row || !row.rank) return null;
  const gems = SEASON_GEMS(row.rank);
  if (!gems) return null;
  const { error } = await db().from('season_rewards').insert({ season: last, user_id: userId, city: row.city, rank: row.rank, gems });
  if (error) return null; // already paid
  await db().rpc('add_gems', { p_user: userId, p_delta: gems });
  return { season: last, city: row.city, rank: row.rank, gems };
}

export async function myRank(userId: string) {
  const { data } = await db().rpc('season_rank', { p_season: seasonId(), p_user: userId });
  const row = Array.isArray(data) ? data[0] : data;
  return row ? { city: row.city, rank: row.rank, points: row.points } : null;
}

/* ---------- serial founder ---------- */
let statsCache: { at: number; v: { ended: number; listed: number; acquired: number } | null } | null = null;
/** How often the engine wins: companies that ever finished, and how many listed or sold. Cached 10 minutes. */
export async function engineStats() {
  if (statsCache && Date.now() - statsCache.at < 600_000) return statsCache.v;
  const { data, error } = await db().rpc('engine_stats');
  statsCache = { at: Date.now(), v: error ? null : (data as any) };
  return statsCache.v;
}

export async function founder(userId: string) {
  const { data } = await db().from('profiles').select('rep,runs,best_ending').eq('id', userId).maybeSingle();
  // migration 015 columns, read separately so the game still works before it runs
  const { data: x } = await db().from('profiles').select('lessons,best_goal').eq('id', userId).maybeSingle();
  // migration 021 columns, also read separately
  const { data: y } = await db().from('profiles').select('dna,pledge').eq('id', userId).maybeSingle();
  // migration 025 column, also read separately
  const { data: z } = await db().from('profiles').select('crew').eq('id', userId).maybeSingle();
  // migration 027 columns, and badges for the career map
  const { data: a } = await db().from('profiles').select('album,earned').eq('id', userId).maybeSingle();
  const { data: bd } = await db().from('profiles').select('badges').eq('id', userId).maybeSingle();
  const rep = data?.rep || 0;
  const level = levelOf(rep);
  return {
    crew: (Array.isArray((z as any)?.crew) ? (z as any).crew : []) as any[],
    album: (Array.isArray((a as any)?.album) ? (a as any).album : []) as any[], earned: Number((a as any)?.earned || 0),
    badges: (Array.isArray((bd as any)?.badges) ? (bd as any).badges : []) as string[],
    dna: (Array.isArray((y as any)?.dna) ? (y as any).dna : []) as any[], pledge: ((y as any)?.pledge || null) as string | null,
    lessons: ((x as any)?.lessons || []) as string[], bestGoal: ((x as any)?.best_goal || 0) as number, engine: await engineStats(),
    rep, level, runs: data?.runs || 0, best: data?.best_ending || null,
    next: LEVELS[level] ?? null,
    perks: PERKS.map((p: any) => ({ ...p, on: level >= p.lvl })),
  };
}
export async function addRep(userId: string, s: GameState) {
  const gain = repFor(s.end, Math.round((s.peak || 0) * 12), s.ch || 0, s.qn || 0, (s as any).legacy?.score || 0);
  const { data } = await db().from('profiles').select('rep').eq('id', userId).maybeSingle();
  const rep = (data?.rep || 0) + gain;
  await db().from('profiles').update({ rep }).eq('id', userId);
  return gain;
}

/** Raid matchmaking numbers kept on the game row. */
export function raidColumns(s: GameState) {
  if (s.phase !== 'hq') return { trophies: Math.round(s.trophies || 0), defense: 0, listed: !!s.listed };
  bindView(s);
  return { trophies: Math.round(s.trophies || 0), defense: Math.round(defense(s.city) || 0), listed: !!s.listed };
}

/* ---------- live events ---------- */
let liveCache: { at: number; v: any } | null = null;
export async function currentLiveEvent() {
  if (liveCache && Date.now() - liveCache.at < 300_000) return liveCache.v;
  const { data } = await db().from('live_events').select('id,headline,card,week').eq('week', seasonId()).eq('active', true).maybeSingle();
  liveCache = { at: Date.now(), v: data || null };
  return liveCache.v;
}

/* ---------- raids between players ---------- */
export async function raidTargets(userId: string, trophies: number) {
  const { data } = await db().rpc('raid_targets', { p_user: userId, p_trophies: trophies });
  const out = (data || []) as any[];
  const { data: rev } = await db()
    .from('raids').select('id,attacker,attacker_name,attacker_co,won,created_at')
    .eq('defender', userId).gte('created_at', new Date(Date.now() - 864e5).toISOString()).order('created_at', { ascending: false }).limit(3);
  return { targets: out, revenge: (rev || []).filter((r: any) => r.won) };
}
export async function unseenRaids(userId: string) {
  const { data } = await db().from('raids').select('id,attacker_name,attacker_co,won,loot').eq('defender', userId).eq('seen', false).order('created_at').limit(10);
  return (data || []).map((r: any) => ({ id: r.id, name: r.attacker_name, co: r.attacker_co, won: r.won, loot: Number(r.loot) }));
}
export async function markRaidsSeen(ids: string[]) {
  if (ids.length) await db().from('raids').update({ seen: true }).in('id', ids);
}

/* ---------- seasonal company rankings: one season per calendar quarter ---------- */
export function quarterId(d = new Date()) {
  return `${d.getUTCFullYear()}-Q${Math.floor(d.getUTCMonth() / 3) + 1}`;
}
const lastRank = new Map<string, number>();
/** Records the company's total value at most once a minute per company, from the garage on (so leagues and
 *  season tables show new companies straight away). Fails quietly if migration 005 has not run. */
export async function recordCompany(userId: string, gameId: string, state: GameState, slot: 'main' | 'season' | 'team' = 'main') {
  const s = state as any;
  if (s.phase !== 'hq' && s.phase !== 'garage') return;
  const t = Date.now();
  if ((lastRank.get(gameId) || 0) > t - 60_000) return;
  lastRank.set(gameId, t);
  try {
    const info = empireInfo(state) as any;
    const { data: prof } = await db().from('profiles').select('display_name').eq('id', userId).maybeSingle();
    await db().from('company_ranks').upsert({
      game_id: gameId,
      user_id: userId,
      season: quarterId(),
      display_name: prof?.display_name || s.name,
      company: s.hold || s.co,
      country: s.country || 'in',
      city: s.city,
      sector: s.sector,
      value: Math.round(info.value || 0),
      listed: !!s.listed,
      generation: s.gen || 1,
      updated_at: new Date().toISOString(),
      ...(slot !== 'main' ? { slot } : {}), // the column comes with migration 019; main is its default
    });
    // First value seen this week = the start line for private leagues (migration 012). Ignored if it already exists.
    await db().from('company_week').upsert({ game_id: gameId, week: weekOf(), start_value: Math.round(info.value || 0) }, { onConflict: 'game_id,week', ignoreDuplicates: true });
  } catch {
    /* table missing or a transient error: rankings are best effort */
  }
}
