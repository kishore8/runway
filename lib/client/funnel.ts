/*
 * First-session funnel: which steps a brand-new player reaches, and after how many minutes of play.
 *
 * Kept in localStorage as one small record per browser. The id is random and only links the steps of
 * this browser's first game to each other, so the health page can show where new players stop
 * (opened the game → named a company → first month → first revenue → first hire → 5 minutes → ...).
 * A browser that first opens the game on an existing company, or a founder who has finished runs
 * before, is not a new player: the record switches itself off and sends nothing.
 *
 * Pure logic, no DOM: game-ui.ts feeds it snapshots and sends what it returns.
 */

/** In the order a new player meets them. The health page lists them in this order. */
export const STEPS = [
  'open', // the game screen loaded
  'intro2', // set-up: moved past the story step
  'intro3', // set-up: picked a business
  'intro4', // set-up: reached naming the company
  'started', // company created
  'move1', // first decision after starting
  'month1', // first game month finished
  'revenue', // first paying customers (revenue above zero)
  'hire', // first teammate
  'min5', // 5 minutes of active play
  'month3',
  'campus', // moved out of the garage into the campus
  'min15', // 15 minutes of active play
  'month12',
  'back', // opened the game again on a later day (India time)
] as const;
export type Step = (typeof STEPS)[number];

export const KEY = 'rw-funnel1';
const DAY = 864e5;
/** Steps other than 'back' count only in the first day after opening; the record retires after a week. */
const FIRST_DAY = DAY;
const RETIRE = 8 * DAY;

export type Rec = { id: string; t0: number; day: string; act: number; done: string[]; on: boolean };
export type Snap = { phase: string; mi: number; mrr: number; team: number };

export const istDay = (ms: number) => new Date(ms + 5.5 * 3600e3).toISOString().slice(0, 10);

export function fresh(now: number, rand: () => number = Math.random): Rec {
  const id = (rand().toString(36).slice(2, 10) + now.toString(36)).replace(/[^a-z0-9]/g, '').slice(0, 20).padEnd(8, '0');
  return { id, t0: now, day: istDay(now), act: 0, done: [], on: true };
}

export function load(raw: string | null): Rec | null {
  if (!raw) return null;
  try {
    const r = JSON.parse(raw);
    if (!r || typeof r.id !== 'string' || !/^[a-z0-9]{8,24}$/.test(r.id) || !Number.isFinite(r.t0)) return null;
    return { id: r.id, t0: r.t0, day: String(r.day || istDay(r.t0)), act: Math.max(0, Number(r.act) || 0), done: Array.isArray(r.done) ? r.done.filter((k: unknown) => typeof k === 'string') : [], on: r.on !== false };
  } catch {
    return null;
  }
}

/** Marks a step once. Returns true when it is new and should be sent. */
export function mark(rec: Rec, k: Step, now: number): boolean {
  if (!rec.on || rec.done.includes(k)) return false;
  if (now - rec.t0 > RETIRE) {
    rec.on = false;
    return false;
  }
  if (k !== 'back' && now - rec.t0 > FIRST_DAY) return false;
  rec.done.push(k);
  return true;
}

/** Called when the game screen opens: 'open' the first time, 'back' on a later day once a company exists. */
export function opened(rec: Rec, now: number): Step[] {
  const out: Step[] = [];
  if (mark(rec, 'open', now)) out.push('open');
  if (istDay(now) !== rec.day && rec.done.includes('started') && mark(rec, 'back', now)) out.push('back');
  return out;
}

/** The first state the server sends. A company already running here that this record never saw start is not a new player. */
export function firstLoad(rec: Rec, phase: string, priorRuns: number): void {
  if (rec.done.includes('started')) return;
  if (phase !== 'intro' || priorRuns > 0) rec.on = false;
}

/** Steps reached in this game state. */
export function observe(rec: Rec, s: Snap, now: number): Step[] {
  if (!rec.on) return [];
  const out: Step[] = [];
  const hit = (k: Step, ok: boolean) => {
    if (ok && mark(rec, k, now)) out.push(k);
  };
  const live = s.phase === 'garage' || s.phase === 'hq';
  hit('started', live);
  if (!rec.done.includes('started')) return out; // nothing below counts for a company this record did not see start
  hit('month1', live && s.mi >= 1);
  hit('revenue', live && s.mrr > 0);
  hit('hire', live && s.team > 0);
  hit('month3', live && s.mi >= 3);
  hit('campus', s.phase === 'hq');
  hit('month12', live && s.mi >= 12);
  return out;
}

/** Adds seconds of visible play (set-up included) and returns the time steps passed. Long gaps (a sleeping laptop) are not play. */
export function tick(rec: Rec, sec: number, now: number): Step[] {
  if (!rec.on || !rec.done.includes('open')) return [];
  rec.act += Math.max(0, Math.min(sec, 5));
  const out: Step[] = [];
  if (rec.act >= 300 && mark(rec, 'min5', now)) out.push('min5');
  if (rec.act >= 900 && mark(rec, 'min15', now)) out.push('min15');
  return out;
}

/** What the browser sends for one step: the record id, the step, and minutes of play so far. */
export const payload = (rec: Rec, k: Step, now: number) => ({ f: rec.id, k, t: Math.round(rec.act), el: Math.round((now - rec.t0) / 1000) });
