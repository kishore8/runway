/*
 * Real time, alongside the weekly calendar (the hybrid loop):
 * - Builders: you and, later, your team. Selling, product sprints, hiring rounds, signing partners, filing yourself,
 *   pitching, grant applications and construction each occupy one builder for some real minutes.
 *   Money is set aside when the task starts; the result lands when the timer ends.
 * - Payments: each week's takings wait in "to collect" until you tap to collect them, up to about three weeks' worth.
 */
import type { GameState, GameEvent } from '../state.ts';
import { note, active } from '../state.ts';
import { act, type Action } from './actions.ts';
import { BUILDINGS } from '../data/buildings.ts';
import { LAND } from '../data/land.ts';

const MIN = 60000;
export type Task = { id: string; kind: string; label: string; start: number; until: number; a: Action; reserve: number };

/** How long each kind of work takes in real time. */
export function duration(s: GameState, a: Action): number {
  switch (a.t) {
    case 'sell': return 5 * MIN;
    case 'build': return 15 * MIN;
    case 'hire': return 20 * MIN;
    case 'sign': case 'negotiate': return 10 * MIN;
    case 'file': return a.via === 'self' ? 10 * MIN : 0; // a CA files at once, for a fee
    case 'pitch': return 20 * MIN;
    case 'grant': return 30 * MIN;
    case 'expand': { const i = LAND.findIndex((l) => l.size === (s.land ?? 8)); return (LAND[i + 1]?.minutes ?? 0) * MIN; }
    case 'construct': {
      const def = BUILDINGS[a.type]; if (!def) return 0;
      const cur = def.many ? undefined : s.campus.find((b) => b.type === a.type);
      const lv = def.levels[Math.min(def.levels.length, cur ? cur.level + 1 : 1) - 1];
      return Math.max(10, lv.weeks * 30) * MIN; // half an hour per week of building work
    }
    default: return 0;
  }
}
const LABEL: Record<string, string> = { sell: 'Selling', build: 'Product sprint', hire: 'Interviewing', sign: 'Signing a partner', negotiate: 'Negotiating', file: 'Filing', pitch: 'Pitching', grant: 'Grant application', construct: 'Building', expand: 'Clearing land' };

/** You and nights-and-weekends to start; one more for every three people who have joined, up to six. */
export function builders(s: GameState) {
  const joined = active(s).length;
  return Math.min(6, 2 + Math.floor(joined / 3));
}
export const busy = (s: GameState) => (s.tasks ?? []).length;

/** Run an action with the weekly hours out of the way (builders limit timed work, not hours). */
function run(s: GameState, a: Action, ev: GameEvent[]) {
  const h = s.hours; s.hours = 1e6;
  const err = act(s, a, ev);
  s.hours = h;
  return err;
}

/** Start timed work: check it would succeed, set the money aside, occupy a builder. */
export function startTask(s: GameState, a: Action, ev: GameEvent[], now: number): string | null {
  const ms = duration(s, a);
  if (!ms) return act(s, a, ev); // instant actions keep their normal hour costs
  s.tasks ??= [];
  if (busy(s) >= builders(s)) return `All ${builders(s)} builders are busy. Wait for one to finish, or hire to get more.`;
  if (a.t === 'construct' && s.tasks.some((t) => t.a.t === 'construct' && (t.a as { type: string }).type === a.type && !BUILDINGS[a.type].many)) return 'That is already being built.';
  if (a.t === 'pitch' && s.tasks.some((t) => t.a.t === 'pitch' && (t.a as { investor: string }).investor === a.investor)) return 'You are already pitching them.';
  const trial: GameState = structuredClone(s);
  const err = run(trial, a, []);
  if (err) return err;
  const reserve = Math.max(0, Math.round(s.cash - trial.cash));
  s.cash -= reserve;
  const label = LABEL[a.t] ?? 'Working';
  s.tasks.push({ id: `t${s.ids++}`, kind: a.t, label, start: now, until: now + ms, a, reserve });
  return null;
}

/** Finish every task whose time is up. */
export function settle(s: GameState, ev: GameEvent[], now: number) {
  if (!s.tasks?.length) return;
  const done = s.tasks.filter((t) => t.until <= now).sort((x, y) => x.until - y.until);
  if (!done.length) return;
  s.tasks = s.tasks.filter((t) => t.until > now);
  for (const t of done) {
    s.cash += t.reserve;
    const err = run(s, t.a, ev);
    if (err) { note(s, ev, 'bad', `${t.label} could not finish: ${err}`); continue; }
    // the wait already happened in real time, so a finished construction is ready now
    if (t.a.t === 'construct') { const type = (t.a as { type: string }).type; for (const b of s.campus) if (b.type === type && b.readyWeek > s.week) b.readyWeek = s.week; }
  }
}

/** Takings wait to be collected, up to about three weeks' worth; beyond that, unchased invoices lapse. */
export function bank(s: GameState, ev: GameEvent[], amount: number) {
  s.vault = (s.vault ?? 0);
  s.vaultWeek = s.vaultWeek == null ? amount : s.vaultWeek * 0.7 + amount * 0.3;
  const cap = vaultCap(s);
  const room = Math.max(0, cap - s.vault);
  if (amount > room) note(s, ev, 'bad', `₹${Math.round(amount - room).toLocaleString('en-IN')} of payments lapsed: nobody chased them. Collect more often.`);
  s.vault += Math.min(amount, room);
}
export const vaultCap = (s: GameState) => Math.max(100000, (s.vaultWeek ?? 0) * 3);

export function collect(s: GameState, ev: GameEvent[]) {
  const v = Math.round(s.vault ?? 0);
  if (v <= 0) return 'Nothing to collect yet.';
  s.cash += v; s.vault = 0;
  note(s, ev, 'good', `Collected ₹${v.toLocaleString('en-IN')}.`);
  return null;
}
