// Sounds, played once. A quick action (build, hire, collect) is guessed in the browser the moment it is tapped and
// sent to the server a second later. The engine asks for the action's sound both times: in the guess and in the
// server's answer. The browser plays the guessed one at the tap, so the sound belongs to the finger, and this takes
// the same sound out of the server's answer so it is not heard twice. Everything else in the answer is left alone:
// a sound the guess did not ask for (a building that finished meanwhile) still plays.
// Plain data in and out (tests/heard.test.ts); send and flush in game-ui.ts use it.

export type GameEvent = { t: string; k?: unknown; [key: string]: unknown };

/** `events` without one 'snd' event for each sound in `heard` (matched by kind, first match first). */
export function unheard<T extends GameEvent>(events: readonly T[] | null | undefined, heard: readonly string[]): T[] {
  const left = [...(heard || [])];
  return (events || []).filter((e) => {
    if (!e || e.t !== 'snd') return true;
    const i = left.indexOf(String(e.k));
    if (i < 0) return true;
    left.splice(i, 1);
    return false;
  });
}
