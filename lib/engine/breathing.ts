/*
 * A breathing space between the cards the game raises.
 *
 * The campus clock opens a card whenever one is due and nothing is on screen: the next event, the board, a cash
 * warning, the quarter, a card that was queued. So the moment the founder answered one, the next could open in the
 * same second. Measured over six whole games (444 campus months), a quarter of all cards arrived within 32 seconds
 * of the one before. That is what "pop-up after pop-up" is.
 *
 * Now, when the founder has dealt with a card the game raised, nothing new is raised for BREATH seconds of play. A
 * card that comes due in that time is not dropped and not answered for them: it waits, and opens when the space is
 * over. Its own time limit starts when it opens, as before.
 *
 * Screens the founder opens themselves (a city launch, the pitch, the deck) do not count: closing your own screen
 * buys no quiet, and the quiet does not stop you opening one.
 *
 * The end of a game is never held back. Nor is a card waiting in the engine's single `pendingEv` slot (mostly the
 * answer to something the founder just did): that slot is overwritten by the next card, so holding it could lose it.
 */
/** Seconds of play with nothing new after a card is dealt with. A campus month is 120. */
export const BREATH = 45;
/** Cards the game raises on its own. A screen the founder opened (a city launch, the pitch, "you need a bigger office") is not one. */
export const RAISED = new Set(['event', 'evout', 'yearend', 'qtr', 'goal', 'unlock', 'listed']);
export type Quiet = { to?: number };

/**
 * Call when the clock has moved, with the kind of card on screen (undefined: none). While a card the game raised is
 * up, the space is pushed out to BREATH seconds from now, so it runs from when the founder deals with it. A card
 * raised and answered inside one step of the clock still counts: it was seen at the end of that step.
 */
export function seen(q: Quiet | undefined, kind: string | undefined, clock: number): Quiet {
  return kind && RAISED.has(kind) ? { to: clock + BREATH } : q || {};
}
/** May the game raise something new? */
export const free = (q: Quiet | undefined, clock: number): boolean => clock >= (q?.to || 0);
