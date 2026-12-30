import { NextResponse, after } from 'next/server';
import { z } from 'zod';
import { randomInt } from 'node:crypto';
import { requireUser, adminClient } from '@/lib/supabase/server';
import { loadActive, createGame, refresh, forClient, touchDaily, saveGame, settlePending } from '@/lib/game/store';
import { newGame, grantDaily, SECTORS, CITIES, CUR_Y, setCountry, PACKS } from '@/lib/engine/core';
import { aiEnabled } from '@/lib/ai/gm';
import { founder } from '@/lib/game/endless';
import { limited, ipOf } from '@/lib/http/rate';
import { stopwatch } from '@/lib/http/timing';
import { ADS_ENABLED } from '@/lib/ads-config';
import { slotOf } from '@/lib/game/slot';
import { seasonStartOf } from '@/lib/game/league-rank';
import { newTeam, teamCrew } from '@/lib/game/team';
import { claimDemo } from '@/lib/game/demo-day';
import { postFeed } from '@/lib/game/feed';
import { demoWin } from '@/lib/engine/core';
import { alumniFor } from '@/lib/engine/crew';
import { INDIA_ONLY_STARTS } from '@/lib/engine/countries/meta';
import { track } from '@/lib/ops/track';

/* Real-time pacing for new games. Defaults to slow (4) only when rewarded ads can speed timers up;
   without ads, games stay instant so nobody waits with no way to skip. GAME_PACE overrides. */
// New companies end their campus months by hand (one rhythm with the garage). GAME_HOLD=off puts new companies back on the clock.
const holdMonths = () => process.env.GAME_HOLD !== 'off';
const gamePace = () => Number(process.env.GAME_PACE || (ADS_ENABLED && ['test', 'live', 'demo'].includes(process.env.NEXT_PUBLIC_ADS_MODE || '') ? 4 : 1));

export const dynamic = 'force-dynamic';

/** Load the player's active company, brought up to the present moment. */
export async function GET(req: Request) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: 'sign in first' }, { status: 401 });
  if (await limited('game:' + user.id, 30, 60000)) return NextResponse.json({ error: 'slow down' }, { status: 429 });
  const slot = slotOf(req);
  const sw = stopwatch(req.headers.get('x-runway-auth-ms'));
  // a failed read is not "no company": say so and let the browser try again, instead of offering a new game
  const row = await sw.span('load', loadActive(user.id, slot).catch((e) => { track('server_error', 'game/get', e?.message || String(e), user.id); return undefined; }));
  if (row === undefined) return NextResponse.json({ error: 'Your company could not be loaded. Trying again shortly.' }, { status: 503 });
  if (!row) {
    // no company: the moment after an ending. Pay any ending that was saved but not paid (lib/game/store.ts).
    await settlePending(user.id);
    return NextResponse.json({ state: null, slot, aiAvailable: aiEnabled() });
  }
  if (slot === 'team') (row.state as any).crew = await teamCrew(row.id, user.id);
  const result = await sw.span('refresh', refresh(user.id, row, Date.now()));
  if (!result) return NextResponse.json({ error: 'Could not sync your company. Retrying shortly.' }, { status: 503 });
  let { state, events } = result;
  // last week's demo day: the top three get their boost the next time they open their own company
  if (slot === 'main' && (state.phase === 'hq' || state.phase === 'garage')) {
    const rank = await sw.span('demo', claimDemo(user.id).catch(() => null));
    if (rank) {
      const w = demoWin(state, rank, Date.now());
      if (await saveGame(row, w.state)) {
        state = w.state;
        events = events.concat(w.events);
      }
    }
  }
  { const s0 = state, ev0 = events; after(() => postFeed(user.id, s0, ev0, slot).catch(() => {})); }
  return NextResponse.json({ state: forClient(state), events, slot, team: slot === 'team' ? { code: row.team_code, role: row.role, voted: voted((state as any).vote, user.id) } : undefined, aiAvailable: aiEnabled() }, { headers: { 'server-timing': sw.header() } });
}

const voted = (v: any, uid: string) => !!v && ((v.yes || []).includes(uid) || (v.no || []).includes(uid));

const NewGame = z.object({
  expectedCompany: z.string().min(1).max(80).nullable().optional(), // null for first launch, absent for legacy clients
  name: z.string().trim().min(1).max(20),
  co: z.string().trim().max(24).default(''),
  country: z.string().max(4).default('in'),
  city: z.string().max(40),
  sector: z.string().max(20),
  year: z.number().int().min(2017).max(CUR_Y),
  demo: z.boolean().default(false),
  aiOn: z.boolean().default(true),
  retry: z.boolean().default(false), // same market as the last finished company
  origin: z.enum(['laidoff', 'quit', 'sidehustle', 'student', 'heir', 'returnee', 'serial']).default('laidoff'), // who the founder is (lib/engine/origins.ts)
  cofG: z.enum(['f', 'm', 'n']).default('f'), // the co-founder, if you take one on: a woman, a man, or rather not say (they/them) (lib/engine/cofounder.ts)
});

/** Start a new company (replaces any active one). */
export async function POST(req: Request) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: 'sign in first' }, { status: 401 });
  if (await limited('newgame:' + user.id, 5, 600000)) return NextResponse.json({ error: 'slow down' }, { status: 429 });
  const body = NewGame.safeParse(await req.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: 'invalid new game' }, { status: 400 });
  const now = Date.now();
  // India only for now (INDIA_ONLY_STARTS): new companies start in India whatever the request says
  const country = !INDIA_ONLY_STARTS && (PACKS as any)[body.data.country] ? body.data.country : 'in';
  setCountry(country);
  if (!SECTORS.some((s: any) => s.id === body.data.sector && !s.hidden)) return NextResponse.json({ error: 'unknown sector' }, { status: 400 });
  if (!CITIES.includes(body.data.city)) return NextResponse.json({ error: 'unknown city' }, { status: 400 });
  // read the city's position before any await: the engine's country tables are shared by every request on this server
  const cityIdx = CITIES.indexOf(body.data.city);
  // an ending saved but not yet paid is paid first: the lessons and pledge read next come from it
  await settlePending(user.id);
  const f = await founder(user.id);
  if (cityIdx >= 6 && f.level < 3) return NextResponse.json({ error: 'reach founder level 3 to start in this city' }, { status: 400 });
  // "same market, try again": reuse the last finished company's market (climate and tailwind)
  let climKey: string | undefined, prevCo: string | undefined, prevWon = false;
  let priorAngel: string | undefined, priorFunds: string[] | undefined;
  let priorChoice: 'counter' | 'bootstrap' | 'service' | undefined;
  if (body.data.retry || body.data.origin === 'serial') {
    const { data: last } = await adminClient().from('games').select('state').eq('user_id', user.id).eq('status', 'ended').order('ended_at', { ascending: false }).limit(1).maybeSingle();
    const ls = (last as any)?.state;
    // Rotate familiar faces for returning solo founders. No money, confidence or promises carry over.
    if (ls && !ls.run && slotOf(req) === 'main' && !body.data.demo && country === 'in') {
      priorAngel = ls.firstAngelId;
      priorFunds = ls.firstShortlist || ls.lastShortlist;
    }
    if (ls && body.data.retry) climKey = String(ls.climKey || `${ls.seed}|${ls.co}`).slice(0, 60);
    if (ls?.flags && !body.data.retry && body.data.origin === 'serial') {
      priorChoice = ls.flags.angelMet === 'negotiated' ? 'counter' :
        ls.flags.angelMet === 'declined' ? 'bootstrap' :
        ls.flags.rivalMet === 'service' ? 'service' : undefined;
    }
    if (ls?.co) prevCo = String(ls.co).slice(0, 24); // a second-time founder's story names their first company
    if (ls) prevWon = ['ipo', 'acq', 'leader', 'retire'].includes(ls.end) && !ls.lastBacklog; // and knows whether it ended well
  }
  const slot = slotOf(req);
  // Recheck the exact save shown at confirmation, including a first launch after OAuth.
  const expected = body.data.expectedCompany;
  if (expected !== undefined) {
    if (slot !== 'main') return NextResponse.json({ error: 'Return to your own company first.' }, { status: 412 });
    const current = await loadActive(user.id, slot).catch(() => undefined);
    if (current === undefined) return NextResponse.json({ error: 'Could not check your saved company. Try again.' }, { status: 503 });
    if ((current?.id ?? null) !== expected) {
      return NextResponse.json({ error: 'Your saved company changed. Check it before starting over.' }, { status: 412 });
    }
  }
  // a season company shares the season's economy (booms and funding winters arrive at the same time for everyone)
  const season = slot === 'season' ? seasonStartOf() : undefined;
  if (season) climKey = 'season:' + season;
  let { state, events } = newGame({ ...body.data, team: slot === 'team', demo: slot === 'main' && body.data.demo, country, lessons: f.lessons, pledge: slot === 'main' && f.pledge ? f.pledge : undefined, alumni: slot === 'main' ? alumniFor((f as any).crew || [], country) : [], climKey, prevCo, prevWon, priorAngel, priorFunds, priorChoice: slot === 'main' && !body.data.demo ? priorChoice : undefined, seed: randomInt(1, 2 ** 31 - 1), now, lvl: f.level, runs: f.runs, best: (f as any).bestGoal || 0, pace: gamePace(), daily: process.env.GAME_DAILY !== 'off' && !body.data.demo, hold: holdMonths() && !body.data.demo });
  if (slot !== 'main') Object.assign(state as any, { run: slot, seasonId: season });
  let row;
  try {
    row = slot === 'team' ? await newTeam(user.id, state) : await createGame(user.id, state, slot, season ? { season } : { expectedCompany: expected });
  } catch (e: any) {
    return NextResponse.json({ error: String(e?.message || 'Could not start the company').slice(0, 120) }, { status: 503 });
  }
  if (slot === 'team') (state as any).crew = await teamCrew(row.id, user.id);
  const streak = await touchDaily(user.id);
  if (streak) {
    state = grantDaily(state, streak, now).state;
    await saveGame(row, state);
  }
  return NextResponse.json({ state: forClient(state), events, slot, team: slot === 'team' ? { code: row.team_code, role: 'ceo' } : undefined, aiAvailable: aiEnabled() });
}
