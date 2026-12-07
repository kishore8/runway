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

/** Month order matters: build, sell, people, books, then what happens and whether it is over. */
export const GAME = new Registry().add(product).add(market).add(team).add(finance).add(funding).add(events).add(endings);

export function newGame(o: NewGame): GameState { return newState(o); }

export function act(s: GameState, a: { type: string; [k: string]: unknown }, now = 0) {
  if (s.phase === 'over') return { state: s, events: [], error: 'the game is over' };
  if (s.pending && a.type !== 'decide' && a.type !== 'shutdown') return { state: s, events: [], error: 'decide first' };
  const r = runAction(GAME, s, a, now);
  return { state: r.state as GameState, events: r.events, error: r.error };
}

export function month(s: GameState, now = 0) {
  if (s.phase === 'over') return { state: s, events: [], error: 'the game is over' };
  if (s.pending) return { state: s, events: [], error: 'decide first' };
  const r = runMonth(GAME, s, now);
  return { state: r.state as GameState, events: r.events };
}

export const info = (s: GameState, sys: string, name: string) => readInfo(GAME, s, 0, sys, name);
export * from './econ.ts';
export { fundingOf, pitchScore } from './systems/funding.ts';
export type { GameState } from './state.ts';
