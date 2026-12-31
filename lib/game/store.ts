import 'server-only';
import { dbInt } from '@/lib/game/db-int';
import { publicRun } from '@/lib/engine2/train/launch';
import { after } from 'next/server';
import { adminClient } from '@/lib/supabase/server';
import '@/lib/engine/content'; // story arcs: server only
import { needsSave } from '@/lib/game/save-policy';
import { trimForClient } from '@/lib/game/history';
import { advance, applyAiCard, grantDaily, publicState, bindView, arr, epilogue, endWin, type GameState, type GameEvent } from '@/lib/engine/core';
import { generateEvent, spendAi } from '@/lib/ai/gm';
import { withContext, publishNews, istDay } from '@/lib/game/liveops';
import { LESSON_FOR, founderDNA } from '@/lib/engine/core';
import { recordPoints, raidColumns, addRep, repGain, currentLiveEvent } from '@/lib/game/endless';
import { injectLive, injectShock, marketNews, meetFoes, openNews } from '@/lib/engine/core';
import { rivalNews } from '@/lib/game/foes';
import { marketMail } from '@/lib/game/open-market';
import { marketFor, recordMarket } from '@/lib/game/the-market';
import { activeShocks } from '@/lib/game/shocks';
import { concerns, reaches } from '@/lib/engine/shock';
import { ADS_ENABLED } from '@/lib/ads-config';

import type { Slot } from '@/lib/game/slot';
import { seasonStartOf } from '@/lib/game/league-rank';
import { crewFrom, mergeCrew } from '@/lib/engine/crew';

export type GameRow = { id: string; user_id: string; state: GameState; version: number; status: string; slot?: Slot; season?: string | null; team_code?: string | null; role?: string };

/* True when the database hasn't got migration 019 yet (no slot column): the code then behaves as before. */
const noSlots = (e: any) => !!e && /slot|season|team_code|game_members/i.test(String(e.message || ''));

/* Team companies come with migration 019 too: without the table there is simply no team company. */
const noTeams = (e: any) => noSlots(e) || /does not exist|schema cache/i.test(String(e?.message || ''));
const loadFailed = (e: any) => new Error('could not load the company: ' + String(e?.message || e).slice(0, 200));

const db = () => adminClient();

/** The player's running company, or null when there is none. A failed read throws: answering "no company" would send the
 *  browser to the new-company screen, and starting one there retires the company that could not be read. */
export async function loadActive(userId: string, slot: Slot = 'main'): Promise<GameRow | null> {
  let row: GameRow | null = null;
  if (slot === 'team') {
    // a team company belongs to whoever started it; the others are members
    const { data: ms, error } = await db().from('game_members').select('game_id,role').eq('user_id', userId);
    if (error) { if (noTeams(error)) return null; throw loadFailed(error); }
    if (!ms?.length) return null;
    const { data, error: e2 } = await db().from('games').select('id,user_id,state,version,status,slot,season,team_code').in('id', ms.map((m: any) => m.game_id)).eq('status', 'active').eq('slot', 'team').limit(1).maybeSingle();
    if (e2) throw loadFailed(e2);
    row = (data as GameRow) || null;
    if (row) row.role = (ms.find((m: any) => m.game_id === row!.id) as any)?.role;
  } else {
    const r = await db().from('games').select('id,user_id,state,version,status,slot,season,team_code').eq('user_id', userId).eq('status', 'active').eq('slot', slot).maybeSingle();
    if (r.error && noSlots(r.error)) {
      if (slot !== 'main') return null;
      const { data, error } = await db().from('games').select('id,user_id,state,version,status').eq('user_id', userId).eq('status', 'active').maybeSingle();
      if (error) throw loadFailed(error);
      row = (data as GameRow) || null;
    } else if (r.error) throw loadFailed(r.error);
    else row = (r.data as GameRow) || null;
    // a season company ends with its season: the table is final, and the next season starts fresh
    if (row && slot === 'season' && row.season && row.season !== seasonStartOf()) {
      await db().from('games').update({ status: 'ended', ending: 'season', ended_at: new Date().toISOString() }).eq('id', row.id);
      return null;
    }
  }
  /* slow pacing only made sense with ads to skip the waits: while ads are off, games already in progress play at normal speed too */
  if (row && row.state && !ADS_ENABLED && !process.env.GAME_PACE && (row.state as any).pace > 1) (row.state as any).pace = 1;
  return row;
}

/* The database has no replace_game function yet (migration 040), or the reply is not one: use the older three steps. */
const noReplace = (r: { data: any; error: any }) =>
  r.error ? /PGRST202|could not find the function|schema cache|function .* does not exist/i.test(`${r.error.code || ''} ${r.error.message || ''}`) : !r.data?.id;

export async function createGame(userId: string, state: GameState, slot: Slot = 'main', extra: { season?: string; team_code?: string; expectedCompany?: string | null } = {}) {
  const { expectedCompany, ...metadata } = extra;
  await db().from('profiles').upsert({ id: userId, display_name: String(state.name).slice(0, 24) || 'Founder' }, { onConflict: 'id' });
  /* In one step (migration 040): the old company is retired and the new one created together, or nothing changes.
     Done as separate requests, anything that stopped between them left the player with no company. */
  {
    const started = Date.now();
    const one = await db().rpc('replace_game', {
      p_user: userId, p_slot: slot, p_retire: expectedCompany !== null, p_expected: expectedCompany || null,
      p_state: { ...state, brainStartedAt: started }, p_company: state.co, p_sector: state.sector, p_city: state.city,
      p_season: metadata.season ?? null, p_team_code: metadata.team_code ?? null,
    });
    if (!noReplace(one)) {
      if (one.error) {
        if (/saved company changed/i.test(String(one.error.message || ''))) throw new Error('Your saved company changed. Check it before starting over.');
        throw one.error;
      }
      state.brainStartedAt = started;
      return { id: one.data.id, user_id: userId, state, version: one.data.version, status: 'active', slot } as GameRow;
    }
  }
  // One active company per slot: retire the previous one in this slot first.
  const end = { status: 'ended', ending: 'abandoned', ended_at: new Date().toISOString() };
  // A newer company may have appeared since the profile check. Only retire the confirmed row.
  const retire = (bySlot: boolean) => {
    let query = db().from('games').update(end).eq('user_id', userId).eq('status', 'active');
    if (bySlot) query = query.eq('slot', slot);
    if (expectedCompany) query = query.eq('id', expectedCompany);
    return query.select('id');
  };
  const r0 = expectedCompany === null ? { data: [], error: null } : await retire(true);
  let old = r0.data as { id: string }[] | null;
  if (r0.error && noSlots(r0.error)) {
    if (slot !== 'main') throw new Error('Season and team companies need the latest database update.');
    old = (await retire(false)).data;
  } else if (r0.error) throw r0.error;
  if (expectedCompany && !old?.length) throw new Error('Your saved company changed. Check it before starting over.');
  state.brainStartedAt = Date.now();
  const base = { user_id: userId, state, company: state.co, sector: state.sector, city: state.city };
  const ins = slot === 'main' && !r0.error ? { ...base, slot } : slot === 'main' ? base : { ...base, slot, ...metadata };
  const { data, error } = await db().from('games').insert(ins).select('id,user_id,state,version,status').single();
  if (error) {
    // the new company was not saved: the one it was meant to replace carries on
    if (old?.length) await db().from('games').update({ status: 'active', ending: null, ended_at: null }).in('id', old.map((g) => g.id));
    throw error;
  }
  const row = data as GameRow;
  row.slot = slot;
  return row;
}

/** What a save writes to the game's row, besides its version. */
export function savePatch(state: GameState): Record<string, unknown> {
  const patch: Record<string, unknown> = { state, updated_at: new Date().toISOString() };
  bindView(state);
  patch.peak_arr = dbInt((state.peak || 0) * 12);
  Object.assign(patch, raidColumns(state));
  if (state.phase === 'over') {
    patch.status = 'ended';
    patch.ending = state.end;
    patch.ended_at = new Date().toISOString();
    patch.worth = worthOf(state);
  }
  return patch;
}

/** After a save that ended the company: the hall of fame, badges, lessons and reputation.
 *  With `gameId` the ending was saved as "rewards due" (migration 041) and is paid out once and all together by
 *  `settle`; if that fails it stays due and is paid the next time the player opens the game (`settlePending`).
 *  Without it (a database from before 041) the older separate writes are made, as they always were. */
export async function afterEnd(userId: string, state: GameState, gameId?: string) {
  if (state.phase !== 'over') return;
  if (gameId) {
    let paid: Settled | 'failed';
    try {
      paid = await settle(userId, gameId, state);
    } catch (e: any) {
      paid = 'failed';
      console.error('settle failed, left due', gameId, e?.message || e);
    }
    if (paid !== 'missing') return void (await recordBrainSamples(state));
  }
  await recordEnding(userId, state);
  await addRep(userId, state);
}

/** What an ending pays, worked out from the profile as it stands and the finished company. Reads and writes nothing.
 *  The same sums and merges as `recordEnding` below, in one place, so they can be written in one transaction. */
export function endingRewards(prof: any, s: GameState) {
  const worth = dbInt(worthOf(s)), peak = dbInt((s.peak || 0) * 12);
  const score = { display_name: prof?.display_name || s.name, company: s.co, sector: s.sector, city: s.city, ending: s.end, worth, peak_arr: peak };
  const profile: Record<string, unknown> = {};
  if (prof) {
    const d = founderDNA(s);
    const keptBadge = d.pledge?.kept ? ['pledge-' + d.pledge.k] : [];
    profile.badges = Array.from(new Set([...(prof.badges || []), ...(s.ach || []), ...keptBadge]));
    const rank = (e?: string | null) => ['ipo', 'retire', 'acq'].indexOf(e || '') + 1;
    if (!prof.best_ending || (rank(s.end) && (!rank(prof.best_ending) || rank(s.end) < rank(prof.best_ending)))) profile.best_ending = s.end;
    const lesson = (LESSON_FOR as Record<string, string>)[s.end || ''];
    profile.lessons = Array.from(new Set([...(prof.lessons || []), ...(lesson ? [lesson] : [])]));
    profile.best_goal = (s.goal || 0) + (s.listed ? 1 : 0);
    const old = Array.isArray(prof.album) ? prof.album : [], seen = new Set(old.map((x: any) => x.id));
    const cards = (((s as any).pbook || []) as any[]).filter((x) => x && x.id && !seen.has(x.id)).map((x) => ({ id: x.id, t: String(x.t).slice(0, 300), ti: String(x.ti || '').slice(0, 80), a: x.a }));
    profile.album = [...old, ...cards].slice(-400);
    const crew = crewFrom((s as any).ppl || [], s.co, new Date().toISOString().slice(0, 10), (s as any).country || 'in');
    if (crew.length) profile.crew = mergeCrew(Array.isArray(prof.crew) ? prof.crew : [], crew);
    const row = { co: s.co, end: s.end, at: new Date().toISOString().slice(0, 10), type: d.type.n, axes: Object.fromEntries(d.axes.map((a) => [a.k, a.v])), pledge: d.pledge ? { k: d.pledge.k, kept: !!d.pledge.kept } : null };
    profile.dna = [...(Array.isArray(prof.dna) ? prof.dna : []), row].slice(-12);
    if (s.pledge) profile.pledge = null;
  }
  return { score, profile, rep: repGain(s), earned: Math.max(0, Math.round(Number((s as any).payout || 0))) };
}

type Settled = 'paid' | 'already' | 'missing';
const noFunction = (e: any) => /PGRST202|could not find the function|schema cache|function .* does not exist/i.test(`${e?.code || ''} ${e?.message || ''}`);
/** Pay an ending that is due: every change to the profile and the score in one transaction, and never twice.
 *  'already' = it was paid before (or is not due); 'missing' = this database has no settle_ending yet. Throws when
 *  the profile cannot be read or the payout cannot be written; the ending then stays due. */
export async function settle(userId: string, gameId: string, s: GameState): Promise<Settled> {
  const { data: prof, error } = await db().from('profiles').select('display_name,badges,best_ending,lessons,best_goal,album,crew,dna,pledge').eq('id', userId).maybeSingle();
  if (error) throw new Error('could not read the profile: ' + String(error.message).slice(0, 160));
  const pay = endingRewards(prof, s);
  const r = await db().rpc('settle_ending', { p_game: gameId, p_user: userId, p_score: pay.score, p_profile: pay.profile, p_rep: pay.rep, p_earned: pay.earned });
  if (r.error) {
    if (noFunction(r.error)) return 'missing';
    throw new Error('could not pay the ending: ' + String(r.error.message).slice(0, 160));
  }
  if (r.data === null || r.data === undefined) return 'missing';
  return r.data ? 'paid' : 'already';
}

/** Pay any ending of this player's that was saved but not paid (the request was cut short, or the payout failed).
 *  Called when the player opens the game with no company, and when they start a new one. Never throws. */
export async function settlePending(userId: string): Promise<number> {
  let paid = 0;
  try {
    const { data, error } = await db().from('games').select('id,state').eq('user_id', userId).eq('rewards', 'due').limit(3);
    if (error || !Array.isArray(data)) return 0;
    for (const g of data) {
      if ((g as any).state?.phase !== 'over') continue;
      try {
        if ((await settle(userId, (g as any).id, (g as any).state)) === 'paid') paid++;
      } catch (e: any) {
        console.error('settlePending: still due', (g as any).id, e?.message || e);
      }
    }
  } catch {}
  return paid;
}

/** Saves with an optimistic version check so two tabs can't overwrite each other.
 *
 *  Only a company that is still active is written to. Retiring a company (starting another in its slot, a season
 *  ending, a team dissolving) sets its status and leaves its version alone, so a move that was already under way
 *  would pass the version check and write to a company the player has left: its state changed after the fact and,
 *  if that move ended it, a second ending recorded for it. The status check is what stops that. */
export async function saveGame(row: GameRow, state: GameState): Promise<boolean> {
  /* an ending is saved as "rewards due" in the same write that ends the company (migration 041), so that an ending
     and what it owes cannot come apart; on a database from before 041 the column is not there and it is left out */
  const ending = state.phase === 'over';
  const patch: Record<string, unknown> = { ...savePatch(state), version: row.version + 1, ...(ending ? { rewards: 'due' } : {}) };
  const write = () => db().from('games').update(patch).eq('id', row.id).eq('version', row.version).eq('status', 'active').select('id');
  let { data, error } = await write();
  let due = ending;
  if (error && ending && /rewards/i.test(String(error.message || ''))) {
    delete patch.rewards;
    due = false;
    ({ data, error } = await write());
  }
  if (error) console.error('saveGame failed', row.id, error.message);
  if (error || !data || data.length === 0) return false;
  row.version += 1;
  row.state = state;
  await afterEnd(row.user_id, state, due ? row.id : undefined);
  return true;
}

export async function logAction(row: GameRow, type: string, payload: unknown) {
  await db().from('game_actions').insert({ game_id: row.id, user_id: row.user_id, type, payload });
}

function worthOf(s: GameState) {
  const lg = (s as any).legacy?.worth || 0;
  if (s.end === 'retire') return Math.round(lg);
  if (s.end === 'ipo') return Math.max(lg, Math.round(((s.mcap || 0) * s.own) / 100));
  if (s.end === 'acq') return Math.round(((s.sold || 0) * s.own) / 100);
  return 0;
}

async function recordEnding(userId: string, s: GameState) {
  await recordBrainSamples(s);
  const worth = dbInt(worthOf(s));
  const peak = dbInt((s.peak || 0) * 12);
  const { data: prof } = await db().from('profiles').select('display_name,badges').eq('id', userId).maybeSingle();
  const { data: best } = await db().from('scores').select('worth,peak_arr').eq('user_id', userId).maybeSingle();
  if (!best || worth > best.worth || (worth === best.worth && peak > best.peak_arr)) {
    await db().from('scores').upsert({
      user_id: userId,
      display_name: prof?.display_name || s.name,
      company: s.co,
      sector: s.sector,
      city: s.city,
      ending: s.end,
      worth,
      peak_arr: peak,
      updated_at: new Date().toISOString(),
    });
  }
  const badges = Array.from(new Set([...(prof?.badges || []), ...(s.ach || [])]));
  const rank = (e?: string | null) => ['ipo', 'retire', 'acq'].indexOf(e || '') + 1; // ipo=1, retire=2, acq=3, else 0
  const { data: p2 } = await db().from('profiles').select('runs,best_ending').eq('id', userId).maybeSingle();
  const better = !p2?.best_ending || (rank(s.end) && (!rank(p2.best_ending) || rank(s.end) < rank(p2.best_ending)));
  await db().from('profiles').update({ badges, runs: (p2?.runs || 0) + 1, ...(better ? { best_ending: s.end } : {}) }).eq('id', userId);
  // restart loop (migration 015): the lesson this ending teaches, and the furthest funding stage reached.
  // Separate update so a missing migration never blocks the main one.
  const lesson = (LESSON_FOR as Record<string, string>)[s.end || ''];
  const { data: p3 } = await db().from('profiles').select('lessons,best_goal').eq('id', userId).maybeSingle();
  if (p3) {
    const lessons = Array.from(new Set([...(p3.lessons || []), ...(lesson ? [lesson] : [])]));
    const goal = Math.max(p3.best_goal || 0, (s.goal || 0) + (s.listed ? 1 : 0));
    await db().from('profiles').update({ lessons, best_goal: goal }).eq('id', userId);
  }
  // Founder DNA (migration 021): how this company was played, and whether the pledge held.
  // A kept pledge becomes a badge; the pledge is used up either way.
  // People you collect (migration 025): who trusted you or grew with you joins your founder's crew.
  // The playbook album and life (migration 027): lesson cards carry over; exits add to what you have earned.
  const { data: p6 } = await db().from('profiles').select('album,earned').eq('id', userId).maybeSingle();
  if (p6) {
    const old = Array.isArray((p6 as any).album) ? (p6 as any).album : [], seen = new Set(old.map((x: any) => x.id));
    const add = (((s as any).pbook || []) as any[]).filter((x) => x && x.id && !seen.has(x.id)).map((x) => ({ id: x.id, t: String(x.t).slice(0, 300), ti: String(x.ti || '').slice(0, 80), a: x.a }));
    const earned = Number((p6 as any).earned || 0) + Math.max(0, Math.round(Number((s as any).payout || 0)));
    await db().from('profiles').update({ album: [...old, ...add].slice(-400), earned }).eq('id', userId);
  }
  const { data: p5 } = await db().from('profiles').select('crew').eq('id', userId).maybeSingle();
  if (p5) {
    const add = crewFrom((s as any).ppl || [], s.co, new Date().toISOString().slice(0, 10), (s as any).country || 'in');
    if (add.length) await db().from('profiles').update({ crew: mergeCrew(Array.isArray((p5 as any).crew) ? (p5 as any).crew : [], add) }).eq('id', userId);
  }
  const { data: p4 } = await db().from('profiles').select('dna,pledge,badges').eq('id', userId).maybeSingle();
  if (p4) {
    const d = founderDNA(s);
    const row = { co: s.co, end: s.end, at: new Date().toISOString().slice(0, 10), type: d.type.n, axes: Object.fromEntries(d.axes.map((a) => [a.k, a.v])), pledge: d.pledge ? { k: d.pledge.k, kept: !!d.pledge.kept } : null };
    const dna = [...(Array.isArray((p4 as any).dna) ? (p4 as any).dna : []), row].slice(-12);
    const keptBadge = d.pledge?.kept ? ['pledge-' + d.pledge.k] : [];
    await db().from('profiles').update({ dna, ...(s.pledge ? { pledge: null } : {}), ...(keptBadge.length ? { badges: Array.from(new Set([...((p4 as any).badges || []), ...keptBadge])) } : {}) }).eq('id', userId);
  }
}

/** Resolves any requests the engine made for Claude-written content during this turn. */
/** Turns need_ai events into cards. `cards` collects what was generated; with `replay` the same
 *  cards are reused instead of spending AI again (a save that is retried after a conflict). */
export async function resolveAi(userId: string, state: GameState, events: GameEvent[], now: number, cache?: { cards: unknown[]; replay?: boolean }) {
  let s = state;
  let i = 0;
  for (const e of events.filter((x) => x.t === 'need_ai')) {
    let card: unknown = null;
    if (cache?.replay) card = cache.cards[i] ?? null;
    else if (s.aiOn && (await spendAi(userId))) {
      try {
        card = await generateEvent(s);
      } catch {
        card = null;
      }
    }
    if (cache && !cache.replay) cache.cards.push(card);
    i++;
    s = applyAiCard(s, card, e.kind, now).state;
  }
  return s;
}

/** Days played, tracked on the profile in Indian time. Returns the count if today is a new day.
 *  It grows when the player was also here yesterday. A day off pauses it; it never resets: a missed day is not punished. */
export async function touchDaily(userId: string): Promise<number | null> {
  const today = istDay();
  const yesterday = istDay(new Date(Date.now() - 864e5));
  const { data: p } = await db().from('profiles').select('streak,last_play_date').eq('id', userId).maybeSingle();
  if (!p) {
    await db().from('profiles').insert({ id: userId, streak: 1, last_play_date: today });
    return 1;
  }
  if (p.last_play_date === today) return null;
  const n = p.last_play_date === yesterday ? (p.streak || 0) + 1 : Math.max(1, p.streak || 0);
  await db().from('profiles').update({ streak: n, last_play_date: today }).eq('id', userId);
  return n;
}

/** Brings a stored game up to the present (campus time, AI requests, daily bonus); saves it when something changed. */
export async function refresh(userId: string, row: GameRow, now: number) {
  // independent lookups run together: one wait instead of three (raids between players were
  // removed, so their table is no longer read on every refresh)
  const [ctx, live, streak, shocks, foes, market, mail] = await Promise.all([
    withContext(userId, row.state, now),
    currentLiveEvent(),
    touchDaily(userId),
    activeShocks(),
    rivalNews(userId, row.id, row.state, now),
    marketFor(userId, row.state, now),
    marketMail(row.id, row.state, now),
  ]);
  const adv = advance(ctx, now);
  const events = adv.events;
  let state = await resolveAi(userId, adv.state, events, now);
  if (live) state = injectLive(state, { id: live.id, headline: live.headline, card: live.card }, now).state;
  // market news from the admin page: one at a time, and only when nothing else is open
  const next = shocks.find((x) => !((state as any).tradeSeen || []).includes(x.key || x.id) && concerns(x, String((state as any).sector)) && reaches(x, state.phase));
  if (next) state = injectShock(state, next, now).state;
  // The Market: the event everybody is in, warned about before it lands
  if (market) state = marketNews(state, market, now).state;
  // other players' companies: ones to meet, and how this company's own copy did in their cities
  if (foes) state = meetFoes(state, foes, now).state;
  // the open market: what this company did in other founders' markets while its founder was away
  if (mail) state = openNews(state, mail, now).state;
  if (streak) state = grantDaily(state, streak, now).state;
  // A refresh only writes when something happened, or once a minute so time keeps moving on the
  // server. Most refreshes are just a player watching the city: those are now read-only.
  if (!needsSave(row.state, state, events, !!streak || !!foes || !!market || !!mail, now)) return { state, events, saved: false };
  // A failed compare-and-swap must never announce or return the speculative month.
  if (!(await saveGame(row, state))) {
    const current = await loadActive(userId, row.slot || 'main').catch(() => null);
    if (!current || current.id !== row.id || current.version <= row.version) return null;
    Object.assign(row, current);
    return { state: current.state, events: [], saved: false };
  }
  after(() => Promise.allSettled([publishNews(events), recordPoints(userId, state, events), recordMarket(userId, row.id, state, events)]));
  return { state, events };
}

export function forClient(state: GameState) {
  const pub = publicState(state);
  if (state.phase === 'over') {
    bindView(state);
    (pub as any).epilogue = epilogue();
    (pub as any).finalArr = arr();
  }
  // long histories travel as a recent tail; the screens that show them load the rest (lib/game/history.ts)
  return trimForClient(pub);
}

/** Brain training data (migration 022): what the brain saw each month and how the game ended.
 *  Anonymous: no user id, only a random game id. Never blocks the ending if the table is missing. */
async function recordBrainSamples(s: GameState) {
  try {
    // Once launched, never mix a prelaunch save finishing late into the public export.
    const launch = process.env.RUNWAY_PUBLIC_LAUNCH_AT;
    if (launch && !publicRun(s.brainStartedAt, launch)) return;
    const rows = (s.bsm || []) as { mi: number; v: number[]; kind: string; wv: number }[];
    if (!rows.length) return;
    const game = crypto.randomUUID();
    const won = endWin(s);
    const last = s.mi || 0;
    await db().from('brain_samples').insert(rows.map((r) => ({
      game, mi: r.mi, v: r.v, kind: r.kind, wv: r.wv,
      country: s.country || 'in', sector: s.sector, ending: s.end || null, won, left: Math.max(0, last - r.mi),
    })));
  } catch { /* table not there yet, or a network blip: training data is optional */ }
}
