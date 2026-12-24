/*
 * Words the game did not write, on their way into a prompt for the AI, and numbers on their way back.
 *
 * A prompt marks where someone else's text starts and ends: three quote marks around a typed move, one quote mark
 * around the story it answers, a tag around a question. If the text can contain its own end mark, whoever typed it
 * can end their part early, and the rest of what they typed reads as the game's instructions. Each helper below takes
 * one mark out of the text that sits inside it and leaves the rest alone.
 *
 * No server imports, so this is tested without the AI (tests/ai-fence.test.ts).
 */

/** A typed move, ready to sit between """ marks: one line, 200 characters at most, never two quote marks in a row
 *  (not even with invisible characters between them) and none at either end. */
export function fenceMove(move: unknown): string {
  return String(move ?? '')
    .replace(/\s+/g, ' ')
    .replace(/"(?:[\p{Cc}\p{Cf}]*")+/gu, '"')
    .slice(0, 200)
    .replace(/^[\s"\p{Cc}\p{Cf}]+|[\s"\p{Cc}\p{Cf}]+$/gu, '');
}

/** The typed move with its marks. */
export const moveBlock = (move: unknown) => `"""${fenceMove(move)}"""`;

/** A story's title or text, ready to sit between single quote marks: its own quote marks become apostrophes. Story
 *  text carries names typed by players (this company's, and a league friend's when their company is the rival). */
export const inQuotes = (s: unknown) => String(s ?? '').replace(/"/g, "'");

/** A question for an adviser with its tag. Angle brackets in the question are written as &lt; and &gt;, so nothing
 *  in it can read as the tag closing. */
export const questionBlock = (q: unknown) => `<question>${String(q ?? '').replace(/</g, '&lt;').replace(/>/g, '&gt;')}</question>`;

/** What an AI answer may change, by name: the names its prompt gives it (FXRULE in the engine, REPLY_FX for a typed
 *  inbox reply). The engine limits how far each one moves; this is the list of which ones may move at all. */
export const FX_KEYS = ['cash', 'users', 'usersPct', 'hype', 'morale', 'own', 'pxPct'] as const;
export const REPLY_KEYS = ['morale', 'hype'] as const;

/** The effects an AI answer returned, cut down to the names it was offered. Everything else is dropped. */
export function keepFx(fx: unknown, keys: readonly string[]): Record<string, number> {
  const out: Record<string, number> = {};
  if (!fx || typeof fx !== 'object') return out;
  for (const k of keys) {
    const v = Object.hasOwn(fx, k) ? (fx as Record<string, unknown>)[k] : undefined;
    if (typeof v === 'number' && Number.isFinite(v)) out[k] = v;
  }
  return out;
}
