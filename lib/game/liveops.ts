import 'server-only';
import { createHash } from 'node:crypto';
import { adminClient } from '@/lib/supabase/server';
import { kin, setContext, type GameState, type GameEvent } from '@/lib/engine/core';
import { PACKS, rupees } from '@/lib/payments/packs';
import { razorpayReady } from '@/lib/payments/razorpay';
import { SALES_ON } from '@/lib/site';
import { openRival } from '@/lib/game/open-market';

/*
 * Live operations: the systems that bring players back and pay the bills.
 * Wildcards (typed moves judged by the AI), daily missions, rewarded ads, gems, skins,
 * the public news feed and city market stats. All numbers live here so they are easy to tune.
 */

export const CONFIG = {
  freeWildcards: Number(process.env.FREE_WILDCARDS_PER_DAY || 3),
  maxAdWildcards: 5, // extra wildcards a player can earn from ads per day
  adCaps: { wildcard: 5, boost: 4, gems: 3, skip: 6, ask: 6 } as Record<AdKind, number>,
  freeAsks: Number(process.env.FREE_ASKS_PER_DAY || 3), // free questions to your team each day
  asksPerAd: 5, // questions earned by watching one rewarded ad
  adMinWatchMs: 10_000, // a ticket can't be redeemed sooner than this after it was issued
  adTicketTtlMs: 30 * 60_000,
  boostSeconds: 300, // a rewarded boost runs the campus forward 5 minutes
  skipSeconds: 900, // a rewarded skip moves every waiting timer forward 15 minutes
  adGems: 3,
  wildcardGemPrice: 15,
  paymentsEnabled: process.env.PAYMENTS_ENABLED === 'true' && SALES_ON,
};

export type AdKind = 'wildcard' | 'boost' | 'gems' | 'skip' | 'ask';
const db = () => adminClient();

export const istDay = (d = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(d);

async function counters(userId: string, day = istDay()) {
  const { data } = await db().from('daily_usage').select('kind,n').eq('user_id', userId).eq('day', day);
  const m: Record<string, number> = {};
  (data || []).forEach((r: any) => (m[r.kind] = r.n));
  return m;
}

async function bump(userId: string, kind: string, cap: number, n = 1, day = istDay()): Promise<number> {
  const { data, error } = await db().rpc('bump_daily', { p_user: userId, p_day: day, p_kind: kind, p_cap: cap, p_n: n });
  if (error) return -1;
  return Number(data);
}

export async function addGems(userId: string, delta: number): Promise<number> {
  const { data, error } = await db().rpc('add_gems', { p_user: userId, p_delta: delta });
  if (error) return -1;
  return Number(data);
}

/* ---------- skins ---------- */
export const SKINS = [
  { id: 'classic', name: 'Classic campus', gems: 0, note: 'Green lawns and glass offices' },
  { id: 'monsoon', name: 'Monsoon', gems: 60, note: 'Rain-dark roofs and wet streets' },
  { id: 'heritage', name: 'Heritage', gems: 120, note: 'Sandstone, terracotta and old-city arches' },
  { id: 'diwali', name: 'Diwali nights', gems: 150, note: 'Night sky and festival lights' },
  { id: 'neon', name: 'Neon tech park', gems: 220, note: 'Dark glass and neon trim' },
] as const;

/* ---------- wallet ---------- */
export async function wallet(userId: string) {
  const [{ data: p }, c] = await Promise.all([
    db().from('profiles').select('gems,skins,skin,streak,runs,best_ending').eq('id', userId).maybeSingle(),
    counters(userId),
  ]);
  const bonus = c.wildcard_bonus || 0;
  return {
    gems: p?.gems || 0,
    skins: p?.skins || ['classic'],
    skin: p?.skin || 'classic',
    streak: p?.streak || 0,
    wildcards: { left: Math.max(0, CONFIG.freeWildcards + bonus - (c.wildcard || 0)), free: CONFIG.freeWildcards, bonus },
    ads: {
      wildcard: CONFIG.adCaps.wildcard - (c.ad_wildcard || 0),
      boost: CONFIG.adCaps.boost - (c.ad_boost || 0),
      gems: CONFIG.adCaps.gems - (c.ad_gems || 0),
      skip: CONFIG.adCaps.skip - (c.ad_skip || 0),
      ask: CONFIG.adCaps.ask - (c.ad_ask || 0),
    },
    asks: { left: Math.max(0, CONFIG.freeAsks + (c.ask_bonus || 0) - (c.ask || 0)), free: CONFIG.freeAsks, perAd: CONFIG.asksPerAd },
    payments: CONFIG.paymentsEnabled && razorpayReady(),
    packs: CONFIG.paymentsEnabled && razorpayReady() ? PACKS.map((p) => ({ sku: p.sku, gems: p.gems, price: rupees(p.paise), label: p.label, tag: p.tag || '' })) : [],
  };
}

/** Uses one of today's questions to your team. Returns false when none are left. */
export async function spendAsk(userId: string): Promise<boolean> {
  const c = await counters(userId);
  return (await bump(userId, 'ask', CONFIG.freeAsks + (c.ask_bonus || 0))) >= 0;
}
export async function refundAsk(userId: string) {
  await bump(userId, 'ask', 1e6, -1);
}
export async function asksLeft(userId: string) {
  const c = await counters(userId);
  return Math.max(0, CONFIG.freeAsks + (c.ask_bonus || 0) - (c.ask || 0));
}

/** Uses one of today's wildcards. Returns false when none are left. */
export async function spendWildcard(userId: string): Promise<boolean> {
  const c = await counters(userId);
  return (await bump(userId, 'wildcard', CONFIG.freeWildcards + (c.wildcard_bonus || 0))) >= 0;
}

/** Gives back a wildcard when the AI call failed after it was spent. */
export async function refundWildcard(userId: string) {
  await bump(userId, 'wildcard', 1e6, -1);
}

export async function buyWildcard(userId: string) {
  if ((await addGems(userId, -CONFIG.wildcardGemPrice)) < 0) return { error: 'not enough gems' };
  if ((await bump(userId, 'wildcard_bonus', 1000)) < 0) {
    await addGems(userId, CONFIG.wildcardGemPrice);
    return { error: 'try again' };
  }
  return { ok: true };
}

/* ---------- rewarded ads ---------- */
export async function adTicket(userId: string, kind: AdKind) {
  const c = await counters(userId);
  if ((c['ad_' + kind] || 0) >= CONFIG.adCaps[kind]) return { error: 'daily limit reached for this reward' };
  // one open ticket at a time keeps scripted farming slow
  const since = new Date(Date.now() - CONFIG.adMinWatchMs).toISOString();
  const { data: open } = await db().from('ad_tickets').select('id').eq('user_id', userId).is('redeemed_at', null).gte('created_at', since).limit(1);
  if (open && open.length) return { error: 'an ad is already playing' };
  const { data, error } = await db().from('ad_tickets').insert({ user_id: userId, kind }).select('id').single();
  if (error) return { error: 'try again' };
  return { ticket: data.id as string };
}

/** Marks a ticket as used. Returns the reward kind if the ticket is valid. */
export async function redeemTicket(userId: string, ticket: string): Promise<{ kind?: AdKind; error?: string }> {
  const { data: t } = await db().from('ad_tickets').select('id,kind,created_at,redeemed_at').eq('id', ticket).eq('user_id', userId).maybeSingle();
  if (!t || t.redeemed_at) return { error: 'invalid ticket' };
  const age = Date.now() - new Date(t.created_at).getTime();
  if (age < CONFIG.adMinWatchMs) return { error: 'ad not finished' };
  if (age > CONFIG.adTicketTtlMs) return { error: 'ticket expired' };
  const { data: upd } = await db().from('ad_tickets').update({ redeemed_at: new Date().toISOString() }).eq('id', ticket).is('redeemed_at', null).select('id');
  if (!upd || !upd.length) return { error: 'invalid ticket' };
  const kind = t.kind as AdKind;
  if ((await bump(userId, 'ad_' + kind, CONFIG.adCaps[kind])) < 0) return { error: 'daily limit reached for this reward' };
  if (kind === 'wildcard' && (await bump(userId, 'wildcard_bonus', CONFIG.maxAdWildcards + 1000)) < 0) return { error: 'try again' };
  if (kind === 'gems') await addGems(userId, CONFIG.adGems);
  if (kind === 'ask' && (await bump(userId, 'ask_bonus', CONFIG.asksPerAd * (CONFIG.adCaps.ask + 1), CONFIG.asksPerAd)) < 0) return { error: 'try again' };
  return { kind };
}

/* ---------- daily missions ---------- */
type MissionDef = { id: string; stat: string; goal: number; gems: number; label: string; hq?: boolean };
export const MISSIONS: MissionDef[] = [
  { id: 'month3', stat: 'month', goal: 3, gems: 5, label: 'Play 3 months in the garage' },
  { id: 'collect10', stat: 'collect', goal: 10, gems: 5, label: 'Collect from your buildings 10 times', hq: true },
  { id: 'build2', stat: 'build', goal: 2, gems: 6, label: 'Construct 2 new buildings', hq: true },
  { id: 'upgrade3', stat: 'upgrade', goal: 3, gems: 6, label: 'Start 3 upgrades', hq: true },
  { id: 'hire2', stat: 'hire', goal: 2, gems: 5, label: 'Hire 2 people', hq: true },
  { id: 'land1', stat: 'land', goal: 1, gems: 8, label: 'Buy a new plot of land', hq: true },
  { id: 'city1', stat: 'city', goal: 1, gems: 12, label: 'Launch in a new city', hq: true },
  { id: 'round1', stat: 'round', goal: 1, gems: 15, label: 'Close a funding round', hq: true },
  { id: 'skill1', stat: 'skill', goal: 1, gems: 6, label: 'Play a skill game while you wait', hq: true },
  { id: 'ability1', stat: 'ability', goal: 1, gems: 5, label: 'Use one of your people\'s abilities', hq: true },
  { id: 'reply3', stat: 'reply', goal: 3, gems: 5, label: 'Answer 3 messages in your inbox', hq: true },
];

/* The founder's weakest area (the skill model) decides one of the day's goals: practice where it helps most. */
const FOR_AREA: Record<string, string> = { hiring: 'hire2', sales: 'skill1', product: 'upgrade3', fundraising: 'skill1', cash: 'reply3', people: 'ability1' };
function weakArea(state: GameState | null): string | null {
  const sk: any = (state as any)?.skl || {};
  const xs = Object.entries(sk).filter(([, v]: any) => v && v.n >= 3).sort((a: any, b: any) => a[1].v - b[1].v);
  return xs.length >= 2 && (xs[0][1] as any).v < 50 ? xs[0][0] : null;
}

const pickMissions = (userId: string, day: string, hq: boolean, state: GameState | null = null) => {
  const pool = MISSIONS.filter((m) => (hq ? m.hq : !m.hq || m.id === 'month3'));
  const seed = createHash('sha256').update(userId + day).digest();
  const ranked = pool.map((m, i) => ({ m, r: seed[i % seed.length] })).sort((a, b) => a.r - b.r).map((x) => x.m);
  if (!hq) return ranked.slice(0, 1);
  // one goal trains your weakest founder skill, one is something to do while you wait, one is the luck of the day
  const w = weakArea(state), first = w ? pool.find((m) => m.id === FOR_AREA[w]) : null;
  const wait = ranked.find((m) => ['skill1', 'ability1', 'reply3'].includes(m.id) && m !== first);
  const out = [first, wait].filter(Boolean) as MissionDef[];
  for (const m of ranked) { if (out.length >= 3) break; if (!out.includes(m)) out.push(m); }
  return out;
};

export async function missions(userId: string, gameId: string | null, state: GameState | null) {
  const day = istDay();
  const stats = (state && state.stats) || {};
  const hq = state?.phase === 'hq';
  const { data: row } = await db().from('daily_missions').select('game_id,missions').eq('user_id', userId).eq('day', day).maybeSingle();
  let list: any[] = row?.missions || [];
  const stale = !row || row.game_id !== gameId || (hq && list.length < 3);
  if (stale) {
    const claimed = new Set(list.filter((m) => m.claimed).map((m) => m.id));
    list = pickMissions(userId, day, hq, state).map((m) => ({ id: m.id, goal: m.goal, gems: m.gems, base: stats[m.stat] || 0, claimed: claimed.has(m.id) }));
    await db().from('daily_missions').upsert({ user_id: userId, day, game_id: gameId, missions: list });
  }
  return list.map((m) => {
    const def = MISSIONS.find((d) => d.id === m.id)!;
    const progress = Math.max(0, Math.min(m.goal, (stats[def.stat] || 0) - m.base));
    const w = weakArea(state), why = w && FOR_AREA[w] === m.id ? `Practice for your weakest skill (${w})` : '';
    return { id: m.id, label: def.label, goal: m.goal, gems: m.gems, progress, done: progress >= m.goal, claimed: !!m.claimed, why };
  });
}

export async function claimMission(userId: string, gameId: string | null, state: GameState | null, id: string) {
  const list = await missions(userId, gameId, state);
  const m = list.find((x) => x.id === id);
  if (!m) return { error: 'no such mission' };
  if (!m.done) return { error: 'not finished yet' };
  if (m.claimed) return { error: 'already claimed' };
  const { data, error } = await db().rpc('claim_mission', { p_user: userId, p_day: istDay(), p_id: id });
  if (error || Number(data) < 0) return { error: 'already claimed' };
  return { ok: true, gems: Number(data) };
}

/* ---------- news feed ---------- */
export async function publishNews(events: GameEvent[]) {
  const rows = events
    .filter((e) => e.t === 'news')
    .map((e) => ({ city: String(e.city).slice(0, 40), sector: String(e.sector).slice(0, 20), kind: String(e.k).slice(0, 20), text: String(e.m).slice(0, 160) }));
  if (rows.length) await db().from('news').insert(rows);
}

/* ---------- city market + player history, cached briefly per instance ---------- */
const cache = new Map<string, { at: number; v: { same: number; city: number } }>();
export async function cityMarket(userId: string, city: string, sector: string) {
  const key = `${city}|${sector}|${userId}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < 120_000) return hit.v;
  const { data } = await db().rpc('city_market', { p_city: city, p_sector: sector, p_user: userId });
  const r = Array.isArray(data) ? data[0] : data;
  const v = { same: Number(r?.same || 0), city: Number(r?.city_total || 0) };
  cache.set(key, { at: Date.now(), v });
  if (cache.size > 5000) cache.clear();
  return v;
}

/** A league friend's company in the same city and business: they become your rival. Cached for two minutes. */
export async function friendRival(userId: string, city: string, sector: string) {
  const key = `fr|${userId}|${city}|${sector}`;
  const hit = cache.get(key) as any;
  if (hit && Date.now() - hit.at < 120_000) return hit.v;
  let v: { n: string; by: string; price: number; users: number; copy?: any; seen?: string } | null = null;
  try {
    const { data: mine } = await db().from('league_members').select('league_id').eq('user_id', userId);
    const lids = (mine || []).map((m: any) => m.league_id);
    if (lids.length) {
      const { data: mem } = await db().from('league_members').select('user_id').in('league_id', lids).neq('user_id', userId).limit(200);
      const ids = Array.from(new Set((mem || []).map((m: any) => m.user_id)));
      if (ids.length) {
        const { data: gs } = await db().from('games').select('id,user_id,company,sector,peak_arr,state->lev,state->users,state->phase')
          .in('user_id', ids).eq('status', 'active').eq('slot', 'main').eq('city', city).in('sector', kin(sector)).order('peak_arr', { ascending: false }).limit(20);
        /* the same trade first, then the same kind of business; the biggest of them */
        const here = ((gs || []) as any[]).filter((x) => x.phase === 'hq'), g = here.find((x) => x.sector === sector) || here[0];
        if (g) {
          const [{ data: p }, { data: c }] = await Promise.all([
            db().from('profiles').select('display_name').eq('id', g.user_id).maybeSingle(),
            /* how they fight; nothing before their own fight has begun, or before migration 036 */
            db().from('rival_copies').select('body,updated_at').eq('game_id', g.id).maybeSingle(),
          ]);
          const lev = g.lev || {};
          v = { n: String(g.company).slice(0, 24), by: String(p?.display_name || 'A friend').slice(0, 20), price: Number(lev.price || 1) * (1 - Number(lev.disc || 0) / 100), users: Number(g.users || 0), ...((c as any)?.body ? { copy: { ...(c as any).body, id: g.id }, seen: String((c as any).updated_at) } : {}) };
        }
      }
    }
  } catch {
    v = null; // leagues or the slot column missing: the made-up rival stays
  }
  cache.set(key, { at: Date.now(), v } as any);
  return v;
}

/** With no friend in the market: another founder's company, about this size (lib/game/open-market.ts). Same places as a friend. */
async function strangerRival(userId: string, state: GameState, now: number) {
  const s = state as any;
  if (state.phase !== 'hq' || s.run) return null;
  return openRival(userId, state.city, state.sector, Number(s.users || 0), s.frRival?.open ? s.frRival.n : undefined, now);
}

/** Adds the city market and the player's history to the state, for gameplay and the AI game master. */
export async function withContext(userId: string, state: GameState, now: number) {
  if (state.phase === 'over' || state.phase === 'intro') return state;
  const [mkt, { data: p }, fr] = await Promise.all([
    cityMarket(userId, state.city, state.sector),
    db().from('profiles').select('runs,best_ending,streak').eq('id', userId).maybeSingle(),
    // friends only meet in their own companies' markets, not in season or team runs
    state.phase === 'hq' && !(state as any).run ? friendRival(userId, state.city, state.sector) : Promise.resolve(null),
  ]);
  return setContext(state, { mkt, pl: { runs: p?.runs || 0, best: p?.best_ending || null, streak: p?.streak || 0 }, fr: fr || (await strangerRival(userId, state, now)) }, now).state;
}

export async function cityLeague(city: string) {
  const { data, error } = await db().rpc('city_league', { p_city: city, p_limit: 20 });
  if (error) return null;
  return (data || []) as { display_name: string; company: string; sector: string; peak_arr: number; cities: number }[];
}
