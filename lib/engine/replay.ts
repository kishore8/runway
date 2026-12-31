/*
 * A game can be played again from its tape.
 *
 * The engine keeps its dice in the saved game and reads no clock of its own, so the same calls in the same order give
 * the same game, to the last byte. A tape is those calls: how the company was started, then every move and every
 * tick of the clock with the time it was given. `replay` runs a tape and returns the game it ends in.
 *
 * What this is for: proving a change to the engine changes nothing (replay yesterday's tapes and compare), finding
 * the first step where two versions part, and reproducing a player's game from its log of moves.
 *
 * It reads nothing but the tape and holds no state of its own.
 */
import * as E from './core.ts';

export type Step =
  | { k: 'new'; args: Record<string, unknown> }
  | { k: 'act'; a: Record<string, unknown>; now: number; pick?: boolean }
  | { k: 'advance'; now: number; mode?: string; pick?: boolean }
  | { k: 'ai'; now: number };

/** Play one step on a game. The first step of a tape starts the company and ignores the game it is given. */
export function step(state: any, s: Step): any {
  if (s.k === 'new') return E.newGame(s.args as any).state;
  if (s.k === 'act') return (E as any).act(state, structuredClone(s.a), s.now, !!s.pick).state;
  if (s.k === 'advance') return (E as any).advance(state, s.now, s.mode, !!s.pick).state;
  if (s.k === 'ai') return (E as any).applyAiCard(state, null, 'card', s.now).state;
  throw new Error('unknown step on the tape');
}

/** Run a tape (or its first `until` steps) and return the game. `each` sees the game after every step. */
export function replay(tape: Step[], until = tape.length, each?: (state: any, i: number, s: Step) => any): any {
  if (!tape.length || tape[0].k !== 'new') throw new Error('a tape begins with how the company was started');
  let state: any = null;
  for (let i = 0; i < Math.min(until, tape.length); i++) {
    state = step(state, tape[i]);
    const swapped = each?.(state, i, tape[i]);
    if (swapped) state = swapped;
  }
  return state;
}

/** The first step after which two runs of the same tape differ, or -1. For finding where a change first shows. */
export function firstDifference(
  tape: Step[],
  a: (state: any, s: Step) => any,
  b: (state: any, s: Step) => any,
): number {
  let x: any = null,
    y: any = null;
  for (let i = 0; i < tape.length; i++) {
    x = a(x, tape[i]);
    y = b(y, tape[i]);
    if (JSON.stringify(x) !== JSON.stringify(y)) return i;
  }
  return -1;
}
