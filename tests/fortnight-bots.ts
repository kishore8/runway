// Three ways of playing the founder's fortnight, for the simulator (tests/sim.ts) and tests/fortnight-ways.ts.
// Each bot is shown what the player's screen shows (E.fortnightInfo(): the options, the half-days each can start in,
// who can take what, the open count, what is owed) and the cash in the bank. None of them sees a size, a chance, what
// has not been found out yet, or anything that has not happened.
import type { FortnightBot } from './sim.ts';

type Tap = Parameters<FortnightBot>[1];
type Opt = { id: string; t?: string; cash: number; slots: number[]; item?: any; hand?: { slots: number[] } | null };
const open = (info: any, id: string): Opt | undefined => info.cur?.actions.find((a: Opt) => a.id === id && !a.item);
/** While the fortnight runs a tap takes a moment to land: a bot, like a person, does not aim at the half-day already under way. */
const soon = (info: any, slots: number[]) => (info.st === 'run' && !info.cur.hold ? slots.filter((s) => s > info.cur.at + 1) : slots);
/** Put it on the first half-day it can start in. */
const place = (info: any, tap: Tap, id: string, how: 'me' | 'lead' | 'either' = 'me') => {
  const a = open(info, id);
  if (!a) return false;
  const mine = soon(info, a.slots), theirs = soon(info, a.hand?.slots || []);
  if (how !== 'lead' && mine.length) return !tap({ do: 'add', a: id, s: mine[0] });
  if (how !== 'me' && theirs.length) return !tap({ do: 'add', a: id, s: theirs[0], by: 1 });
  return false;
};
/** The bots re-read the screen after every tap, as a player does. */
type Read = () => any;

/** Taps anything the screen allows, including starting with half the calendar empty. */
export const randomBot = (rnd: () => number, read: Read): FortnightBot => (first, tap) => {
  let info = first;
  if (info.follow) return void tap({ do: rnd() < 0.5 ? 'recommit' : 'withdraw' });
  if (info.cur.hold) return void tap({ do: 'go' });
  for (let i = 0; i < 6; i++) {
    const moves: { a: string; s: number; by?: 1 }[] = [];
    for (const a of info.cur.actions as Opt[]) {
      if (a.item) continue;
      for (const s of soon(info, a.slots)) moves.push({ a: a.id, s });
      for (const s of soon(info, a.hand?.slots || [])) moves.push({ a: a.id, s, by: 1 });
    }
    // while it runs the bot mostly watches; while planning it sometimes begins early
    if (!moves.length || rnd() < (info.st === 'run' ? 0.9 : 0.25)) break;
    tap({ do: 'add', ...moves[Math.floor(rnd() * moves.length)] });
    info = read();
    if (!info?.cur) return;
  }
  if (info.st === 'plan') tap({ do: 'begin' });
};

/** The same growth plan every time: the big account, the offer, the review, more hands on support. Never asks why. */
export const growthBot = (read: Read): FortnightBot => (info, tap) => {
  if (info.follow) return void tap({ do: 'recommit' });
  if (info.cur.hold) return void tap({ do: 'go' });
  if (info.st !== 'plan') return;
  for (const id of ['big-account', 'promotion', 'prepare-review', 'lend-support']) place(read(), tap, id);
  tap({ do: 'begin' });
};

/**
 * Reads the company first. Something owed, or a problem with a fix on offer, comes before growth. It spends on an
 * offer only when the bank can take it and the queue is not already growing, hands over what a lead can carry, and
 * tells an investor the truth about what it can still deliver.
 *
 * It also reads what kind of business this is, from the same words the player reads on the fix: where the whole fix
 * "changes what you make from now on" or "reaches new orders first" it will not help this fortnight, so the founder
 * hears the cause and pilots the narrow fix first, and does the whole fix the next time. It remembers only what a
 * player would: that it has run the pilot for the problem in front of it.
 */
export const readerBot = (read: Read): FortnightBot => {
  const notes = { piloted: false };
  return (first, tap, state) => readerTurn(read, notes, first, tap, state);
};
function readerTurn(read: Read, notes: { piloted: boolean }, first: any, tap: Tap, state: any) {
  let info = first;
  // it can still promise the fix only while the fix is something the company can build
  if (info.follow) return void tap({ do: info.cur ? (open(info, 'full-fix') ? 'recommit' : 'withdraw') : 'recommit' });
  if (info.cur.hold) {
    tap({ do: 'go' });
    info = read();
    // the narrow fix, if the team is still free for it; handed over if the founder's own time has gone
    if (info?.cur && place(info, tap, 'narrow-fix', 'either')) notes.piloted = true;
    return;
  }
  if (info.st !== 'plan') return;
  const c = info.cur;
  const fix = open(info, 'full-fix'), broken = !!fix;
  // the whole fix does little for the customers who already have the problem: pilot the narrow one first
  const slow = !!fix && /from now on|new orders first/.test(fix.t || '') && !notes.piloted;
  const promo = open(info, 'promotion');
  if (slow) {
    place(info, tap, 'call-customers');
  } else if (broken && notes.piloted && open(info, 'big-account')) {
    // the pilot is holding most of the problem's weight off, and an account is asking for the same team: the account
    // is served now, and the whole fix waits for a fortnight when nobody else wants the team
    place(info, tap, 'big-account');
  } else if (broken) {
    // otherwise the problem comes before the account that wants the same team: it gets heavier every fortnight it is left
    // (lib/engine/fortnight-lasting.ts), and the account can be served once it is gone. The whole fix is started on
    // Monday by the founder so it is there for the meeting. Whatever comes after it is a new problem, with its own
    // pilot to run
    if (place(info, tap, 'full-fix')) notes.piloted = false;
  } else place(info, tap, 'big-account');
  place(read(), tap, 'prepare-review', 'either');
  if (c.open > 0) place(read(), tap, 'lend-support', 'either');
  // an offer brings people the support team must also answer: only with money to spare and a queue that is not growing
  if (promo && !broken && state.cash > promo.cash * 6) place(read(), tap, 'promotion');
  tap({ do: 'begin' });
}
