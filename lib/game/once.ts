/*
 * A move is applied once.
 *
 * The page sends an id with every request that changes the game (`x-runway-move`). The server keeps the last few ids
 * inside the saved company, written in the same update as the move's result. So "this move was applied" and "its id is
 * remembered" cannot come apart: either both are saved or neither is. A request whose id is already in the save is
 * answered with the save as it stands, and nothing is applied again.
 *
 * What this is for: the same request arriving twice. The page itself never re-sends a failed request (it re-reads the
 * save), but a browser, a proxy or a phone waking up can deliver one request twice, and a tap must not hire twice or
 * pay twice because of it. A request without an id (an older page still open) is handled as before.
 *
 * The ids live in the save and nowhere else, so there is no table to clean and nothing to migrate.
 */
import type { GameState } from '@/lib/engine/core';

export const HEADER = 'x-runway-move';
/** How many ids a save remembers. A repeat arrives within seconds, so a handful is plenty. */
export const KEEP = 16;

/** The id the page sent, if it is one: letters, digits, dash and underscore, 8 to 48 long. */
export function moveId(req: Request): string | null {
  const v = req.headers.get(HEADER) || '';
  return /^[A-Za-z0-9_-]{8,48}$/.test(v) ? v : null;
}

/** Has this save already taken the move with this id? */
export function taken(state: GameState, id: string | null): boolean {
  const list = (state as any)?.rq;
  return !!id && Array.isArray(list) && list.includes(id);
}

/** The same state, remembering this id. Does not change the state it is given. */
export function remember(state: GameState, id: string | null): GameState {
  if (!id || taken(state, id)) return state;
  const list = Array.isArray((state as any).rq) ? (state as any).rq : [];
  return { ...(state as any), rq: [...list, id].slice(-KEEP) } as GameState;
}
