/*
 * First-session funnel: which steps a brand-new player reaches, and after how many minutes of play.
 *
 * Kept in localStorage as one small record per browser. The id is random and only links the steps of
 * this browser's first game to each other, so the health page can show where new players stop
 * (opened the game → named a company → first month → first hire → 5 minutes → ...).
 * A browser that first opens the game on an existing company, or a founder who has finished runs
 * before, is not a new player: the record switches itself off and sends nothing.
 *
 * Pure logic, no DOM: game-ui.ts feeds it snapshots and sends what it returns.
 */

/** In the order a new player meets them. The health page lists them in this order. */
export const OPENING = [
  'opening_v2', 'site_prompt', 'site_chosen', 'doors_open', 'order_paid',
  'rival_prompt', 'rival_answer', 'crisis_prompt', 'crisis_answer', 'offer_prompt', 'offer_answer',
] as const;

export const STEPS = [
  ...OPENING,
  'hire_prompt', 'first_employee', 'offer_taken', 'offer_counter', 'offer_pass', 'offer_walked', 'offer_custom', 'opening_15',
  'open', // the game screen loaded
  'intro_idea', // set-up: past name and story, choosing a business
  'intro_name', // set-up: reached naming the company and picking the city
  'started', // company created
  'move1', // first decision after starting
  'month1', // first game month finished
  'hire', // first teammate
  'min5', // 5 minutes of active play
  'month3',
  'campus', // moved out of the garage into the campus
  'min10', // 10 minutes of active play; carries how many different sheets the player had opened by then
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

export type Rec = { id: string; t0: number; day: string; act: number; done: string[]; on: boolean; runKey?: number; sector?: string; /** kinds of sheet opened in the first ten minutes of play */ sheets?: string[] };
export type Snap = { phase: string; mi: number; mrr: number; team: number; runKey?: number; sector?: string; workplace?: { site: number | null; opened: boolean };
  firstOrder?: unknown; firstHireId?: unknown; candidates?: boolean; beat?: string;
  flags?: { rivalMet?: string; crisisMet?: string; angelMet?: string } };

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
    return { id: r.id, t0: r.t0, day: String(r.day || istDay(r.t0)), act: Math.max(0, Number(r.act) || 0), done: Array.isArray(r.done) ? r.done.filter((k: unknown) => typeof k === 'string') : [], on: r.on !== false, ...(Number.isInteger(r.runKey) ? { runKey: r.runKey, sector: r.sector } : {}), ...(Array.isArray(r.sheets) ? { sheets: r.sheets.filter((k: unknown) => typeof k === 'string').slice(0, SHEET_CAP) } : {}) };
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
  if (live && s.runKey != null) {
    if (rec.runKey != null && rec.runKey !== s.runKey) return [];
    rec.runKey = s.runKey;
    rec.sector = s.sector;
  }
  hit('started', live);
  if (!rec.done.includes('started')) return out; // nothing below counts for a company this record did not see start
  if (live && s.workplace && rec.done.includes('opening_v2')) {
    const f = s.flags || {};
    hit('site_prompt', true);
    hit('site_chosen', s.workplace.site != null);
    hit('doors_open', !!s.workplace.opened);
    hit('order_paid', !!s.firstOrder);
    hit('hire_prompt', !!s.candidates);
    hit('first_employee', !!s.firstHireId);
    hit('rival_prompt', s.beat === 'rival');
    hit('rival_answer', !!f.rivalMet);
    hit('crisis_prompt', s.beat === 'crisis');
    hit('crisis_answer', !!f.crisisMet);
    hit('offer_prompt', s.beat === 'angel');
    if (f.angelMet && s.firstOrder && f.rivalMet && f.crisisMet && !rec.done.includes('offer_answer')) {
      hit('offer_answer', true);
      hit('offer_taken', f.angelMet === 'took');
      hit('offer_counter', f.angelMet === 'negotiated');
      hit('offer_pass', f.angelMet === 'declined');
      hit('offer_walked', f.angelMet === 'walked');
      hit('offer_custom', f.angelMet === 'custom');
      hit('opening_15', rec.act <= 900);
    }
  }
  hit('month1', live && s.mi >= 1);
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
  if (rec.act >= SHEET_WINDOW && mark(rec, 'min10', now)) out.push('min10');
  if (rec.act >= 900 && mark(rec, 'min15', now)) out.push('min15');
  return out;
}

/** What the browser sends for one step: the record id, the step, and seconds of play so far. */
export const payload = (rec: Rec, k: Step, now: number) => ({ ...(rec.sector ? { sector: rec.sector } : {}), ...(k === 'min10' ? { n: (rec.sheets || []).length } : {}), f: rec.id, k, t: Math.round(rec.act), el: Math.max(0, Math.round((now - rec.t0) / 1000)) });

/* How much a new player has to learn: each different kind of sheet they open in their first ten minutes of play is
   counted once, and the count travels with the 'min10' step. The target is to halve it. */
export const SHEET_WINDOW = 600, SHEET_CAP = 80;
/** Notes that a kind of sheet was opened. Returns true the first time, within the first ten minutes of play. */
export function sheet(rec: Rec, kind: string): boolean {
  if (!rec.on || !kind || rec.act >= SHEET_WINDOW || !rec.done.includes('started')) return false;
  const s = (rec.sheets = rec.sheets || []);
  if (s.includes(kind) || s.length >= SHEET_CAP) return false;
  s.push(kind);
  return true;
}

// Keep original play time during a short outage. Never resend an ambiguous write.
export async function deliver(step:ReturnType<typeof payload>,
 send:(body:string)=>Promise<{status:number}>,wait:(ms:number)=>Promise<void>){
 const body=JSON.stringify(step)
 for(let i=0;i<3;i++){
  try{
   const result=await send(body)
   if(result.status===200)return true
   if(result.status!==503&&result.status!==429)return false
   if(i<2)await wait(result.status===429?610000:5000*(i+1))
  }catch{return false}
 }
 return false
}

// Later steps with more players than the preceding step can signal missing events.
export function gaps(rows:Record<string,{n:number}>={}){
 return OPENING.slice(1).filter((step,i)=>(rows[step]?.n||0)>(rows[OPENING[i]]?.n||0))
}
