// Rules the AI game master is given when it judges a move the founder typed ("Write your own move").
// Plain text builders with no server imports, so they can be tested without the AI.
import { COF_STAKE } from '../engine/core.ts';

/** What a typed move is answering, from the engine's moveTarget(): the story, and what it decides when it decides something the game tracks. */
export type MoveTarget = { title: string; text: string; ask?: 'cofounder'; who?: string };

/* The story must never promise what the game cannot do. The judge may describe only results that its own fields carry out;
   anything else (a person joining, a share changing hands, a new salary) would read as true and then not be. */
export const HONEST = 'Your text must describe only results that your fx carries out. Do not say that anyone joined, left, signed or was hired, that ownership or a salary changed, or that a deal closed, unless a field you return says so.';

/** The reply shape asked of the judge. The co-founder decision adds two fields the engine acts on.
 *  The text is the headline of the month's result, so it is asked for short: a live reply to 'max 45 words'
 *  came back at about 65 and filled the panel. */
export const replyShape = (t: MoveTarget) =>
  `{"verdict":"great"|"good"|"mixed"|"bad","text":"what happens, in two short sentences, 35 words at most","fx":{}${t.ask === 'cofounder' ? ',"joins":true|false,"stake":number' : ''}}`;

/** The extra instruction for a decision the game tracks beyond fx, or '' when the move decides nothing of that kind. */
export function askRule(t: MoveTarget): string {
  if (t.ask !== 'cofounder') return '';
  // the name comes from the game's own cast, but it is still only ever a name here
  const who = String(t.who || '').replace(/[^\p{L} .'-]/gu, '').trim().slice(0, 30) || 'the co-founder';
  return ` This move decides whether ${who} joins as co-founder. Also return "joins" (true or false) and "stake": the share of the company ${who} gets, a whole number from ${COF_STAKE.min} to ${COF_STAKE.max}. The ask was ${COF_STAKE.max}; a fair, well-argued offer can bring it down. The game sets a co-founder's pay itself, so do not state a salary. Your text must agree with joins and stake exactly: if joins is false, nobody joins and no equity changes hands. Leave "own" out of fx.`;
}
