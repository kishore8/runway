// The only surface the app uses: start a game, act, close a month, read views.
import { Registry } from '../kernel/registry.ts';
import { runAction, runMonth, readInfo } from '../kernel/kernel.ts';
import { newState, type GameState, type NewGame } from './state.ts';
import { product } from './systems/product.ts';
import { market } from './systems/market.ts';
import { team } from './systems/team.ts';
import { finance } from './systems/finance.ts';
import { events } from './systems/events.ts';
import { endings } from './systems/endings.ts';
import { funding } from './systems/funding.ts';
import { pace, monthsInfo, useMonth, paceOf } from './systems/pace.ts';

/** Month order matters: build, sell, people, books, then what happens and whether it is over. */
export const GAME = new Registry().add(product).add(market).add(team).add(finance).add(funding).add(events).add(endings).add(pace);

export function newGame(o: NewGame): GameState { return newState(o); }

export function act(s: GameState, a: { type: string; [k: string]: unknown }, now = 0) {
  if (s.phase === 'over') return { state: s, events: [], error: 'the game is over' };
  if (s.pending && a.type !== 'decide' && a.type !== 'shutdown') return { state: s, events: [], error: 'decide first' };
  const r = runAction(GAME, s, a, now);
  return { state: r.state as GameState, events: r.events, error: r.error };
}

/** Play the next game month. With `paced`, months come from the allowance (one every few hours). */
export function month(s: GameState, now = 0, paced = false) {
  if (s.phase === 'over') return { state: s, events: [], error: 'the game is over' };
  if (s.pending) return { state: s, events: [], error: 'decide first' };
  if (paced && !monthsInfo(s, now).ok) return { state: s, events: [], error: 'next month is not ready yet' };
  const r = runMonth(GAME, s, now), next = r.state as GameState;
  if (paced) useMonth(next, now);
  return { state: next, events: r.events };
}

/** What the player may see: hidden numbers (a negotiator's limit, a candidate's real potential, right answers) stay on the server. */
export function publicView(s: GameState) {
  const v: any = structuredClone(s);
  delete v.seed; delete v.meta; if (v.brain) delete v.brain.samples;
  if (v.market) { delete v.market.fit; }
  const c = v.pace?.cur;
  if (c?.k === 'neg' && !c.done) delete c.floor;
  if (c?.k === 'draft' && !c.done) for (const x of c.cands) delete x.hidden;
  if (c?.k === 'call') c.qs = c.qs.map((q: any, i: number) => (i < c.ans.length ? q : { q: q.q, a: q.a }));
  if (v.pending) v.pending.choices = v.pending.choices.map((x: any) => ({ label: x.label, risky: x.odds != null }));
  return v;
}

export const info = (s: GameState, sys: string, name: string) => readInfo(GAME, s, 0, sys, name);
export * from './econ.ts';
export { fundingOf, pitchScore } from './systems/funding.ts';
export { monthsInfo, paceOf, KINDS, SOONER, soonerBy } from './systems/pace.ts';
export { view, type View } from './view.ts';
export type { GameState } from './state.ts';
