import type { GameState, GameEvent } from '../engine/core.ts';

/* When a background refresh must write the game back to the database. Most refreshes are a
   player watching the city, and those are read-only. Kept separate from store.ts so it can be tested. */
const QUIET_EVENTS = new Set(['toast', 'snd', 'cameo', 'confetti', 'fx', 'ticker']);
/** Whether a refreshed game must be saved: a new month, popup, phase, story or reward, or a minute since the last save. */
export function needsSave(before: GameState, after: GameState, events: GameEvent[], forced: boolean, now: number): boolean {
  if (forced) return true;
  const b: any = before, a: any = after;
  if (b.phase !== a.phase || b.mi !== a.mi || b.month !== a.month || b.goal !== a.goal) return true;
  if (JSON.stringify(b.pending || null) !== JSON.stringify(a.pending || null)) return true;
  if (events.some((e: any) => !QUIET_EVENTS.has(e.t))) return true;
  if ((b.b || []).some((x: any, i: number) => (a.b[i] || {}).lvl !== x.lvl)) return true; // a building finished
  if ((b.pend || []).length !== (a.pend || []).length) return true; // a hire joined
  if ((b.inbox || []).length !== (a.inbox || []).length) return true; // a new message
  return now - (b.ts || 0) >= 60_000;
}

