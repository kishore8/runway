/*
 * The brain remembers what a founder decides, and everybody else answers it.
 *
 * Every decision is already a push (link.ts): it is about price, service, product or a name. This file adds them up over
 * half a year, so the company has a direction: what it works on, and what it leaves alone. Three things read it:
 *
 *   the rival   answers: it meets a founder where they are winning, or goes where they never look. A rival who is another
 *               player's company does it with that player's own strengths and that player's own recent decisions
 *   the market  an event for everybody lands harder or softer depending on the months before it (the-market.ts)
 *   the card    says which decision it is about, in the founder's own words
 *
 * Pure rules and words. systems/turf-war.ts keeps the memory and applies the answers.
 */
import type { Focus, Strength } from './turf.ts';
/** One decision: what it was about, how much, when, and the words on the button. */
export type Did = { f: Focus; v: number; mi: number; t: string; /** an answer on a card, so it can be quoted; not a building or a price */ c?: 1 };
export type Lean = Record<Focus, number>;
export const FS: Focus[] = ['price', 'service', 'product', 'name'];
/** How long a decision is remembered, in months, and how many. */
export const KEEP = 6, MOST = 14;
/** Months between two answers, and how clear a direction has to be before anybody can answer it. */
export const EVERY = 3, CLEAR = 5;
const cl = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v)), r1 = (v: number) => Math.round(v * 10) / 10;

/** The words of a button without the price behind it. */
export const said = (t: any) => String(t ?? '').replace(/\s*\([^()]*\d[^()]*\)\s*$/, '').trim().slice(0, 48);
export function remember(list: Did[] | undefined, more: Did[], mi: number): Did[] {
  return [...more, ...(list || [])].filter((x) => mi - x.mi < KEEP).slice(0, MOST);
}
/** What the last half year was about. Newer decisions count for more. */
export function leanOf(list: Did[] | undefined, mi: number): Lean {
  const out: Lean = { price: 0, service: 0, product: 0, name: 0 };
  for (const x of list || []) if (x.f in out) out[x.f] += (Number(x.v) || 0) * Math.max(0, 1 - (mi - x.mi) / KEEP);
  for (const f of FS) out[f] = r1(cl(out[f], -40, 40));
  return out;
}
export const cleanLean = (x: any): Lean => Object.fromEntries(FS.map((f) => [f, r1(cl(Number(x?.[f]) || 0, -40, 40))])) as Lean;
/** What the company works on most, or null when it is a bit of everything. */
export const main = (l: Lean): Focus | null => { const f = FS.reduce((a, b) => (l[b] > l[a] ? b : a)); return l[f] >= CLEAR ? f : null; };
/** The answer that says it best, for "you chose". Buildings and prices count, but nobody said them. */
export const proof = (list: Did[] | undefined, f: Focus, up = true): Did | null => (list || []).filter((x) => x.c && x.f === f && (up ? x.v > 0 : x.v < 0)).sort((a, b) => Math.abs(b.v) - Math.abs(a.v))[0] || null;

/* ---- the rival ---- */
export type How = 'meet' | 'gap';
export type Reply = { how: How; f: Focus };
type Them = { /** how strong it is over one thing, 0 to 1 */ at: (f: Focus) => number; /** what its founder has been deciding, when it is another player's company */ lean?: Lean | null };
/**
 * What the rival does about it. It wants the street it can win, so it compares itself with the company on every thing; it
 * likes a thing the founder has turned away from, will not leave the founder's favourite alone, and does not do the same
 * twice. Null when the founder has shown no direction.
 */
export function reply(mine: Strength, lean: Lean, them: Them, last: Focus | null, _roll: number, /** what the districts in play want: nobody fights over anything else */ play: Focus[] = FS): Reply | null {
  const top = main(lean);
  if (!play.length || (!top && !FS.some((f) => lean[f] <= -CLEAR))) return null;
  const score = (f: Focus) => them.at(f) * 100 - mine[f] + (f === top ? 16 : -lean[f] * 1.6) + (them.lean ? them.lean[f] * 1.5 : 0) - (f === last ? 34 : 0);
  // Answer a visible commitment or gap in an active market. If the only signal
  // repeats the last attack, allow the rival to exploit a different weakness.
  const signals = play.filter(f => f !== last && (f === top || lean[f] <= -CLEAR));
  const candidates = signals.length ? signals : play;
  const f = [...candidates].sort((a, b) => score(b) - score(a))[0];
  return { how: f === top ? 'meet' : 'gap', f };
}
/** How hard the first blow is: a strong rival hits harder, and it never decides a street by itself. */
export const blow = (str: number) => r1(cl(3 + str * 5, 3, 7));

const DO: Record<Focus, string> = { price: 'being cheaper', service: 'looking after customers', product: 'the product itself', name: 'being known' },
  LET: Record<Focus, string> = { price: 'got dearer', service: 'let customers wait', product: 'let the product fall behind', name: 'gone quiet' },
  THING: Record<Focus, string> = { price: 'your price', service: 'your service', product: 'your product', name: 'your name' };
export const doing = (f: Focus) => DO[f];
type W = { rival: string; users: string; pay: number; money: (n: number) => string; /** the decision it is about */ because: Did | null; top: Focus | null; best: Focus; /** the event everybody is in */ event?: string; /** how the founder answered the last one */ habit?: Kind | null };
export type Kind = 'beat' | 'turn' | 'wait';
const MEET: Record<Focus, [string, string]> = {
  price: ['has gone below your price', 'Being cheaper was yours. Now it is a race, and the two of you are running it downhill.'],
  service: ['answers the phone faster than you do', 'It has hired a whole floor of people to do what you became known for.'],
  product: ['has copied what you just made better', 'It took them six weeks. Side by side, most people cannot tell which came first.'],
  name: ['is on every wall you are on', 'Wherever your name is, theirs is now beside it, slightly larger.'],
};
const GAP: Record<Focus, [string, string]> = {
  price: ['is selling to the people you made it dear for', 'They did not have to be better than you. They only had to be cheaper.'],
  service: ['is calling the customers you keep waiting', 'Somebody over there reads your complaints every morning, and then picks up the phone.'],
  product: ['has built the thing your customers keep asking for', 'They asked you first. It is in your inbox, more than once.'],
  name: ['is the one people are talking about', 'You were busy. Somebody else told the story of your whole trade, with themselves in it.'],
};
/** The answer, as a decision. The first blow has landed already: this is what the founder does about it. */
export function replyCard(r: Reply, w: W): { title: string; text: string; nomore: 1; answer: 1; why: string; c: any[] } {
  const [t, x] = (r.how === 'meet' ? MEET : GAP)[r.f],
    q = w.because ? `“${w.because.t}”` : '',
    /* which decision this is about: the one they copy, the one that left the door open, or the one that kept the founder busy */
    because = r.how === 'meet' ? (q ? `You chose ${q}, and it worked. ` : '') : q && w.because!.f === r.f ? `You chose ${q}, and left a door open. ` : w.top ? `While you were busy with ${DO[w.top]}${q ? ` (${q})` : ''}, they looked where you were not looking. ` : '',
    story = `${because}${x}${w.event ? ` It is doing it in the middle of “${w.event}”, when everybody has less to spare.` : ''}`,
    /* the same answer twice running is one they are ready for */
    tired = (k: Kind) => w.habit === k, v = (k: Kind, n: number) => (tired(k) ? Math.round(n / 2) : n), seen = (k: Kind) => (tired(k) ? ['you did the same last time, and they are ready for it'] : []),
    other = w.best;
  return {
    title: `${w.rival} ${t}`,
    text: story,
    nomore: 1,
    answer: 1,
    why: `Why now: ${w.top ? `you have spent months on ${DO[w.top]}` : `you have ${LET[r.f]}`}, and ${w.rival} has answered.`,
    c: [
      { l: `Beat them at it (${w.money(w.pay)})`, ans: 'beat', fx: { cash: -w.pay }, turf: { f: r.f, v: v('beat', 9) }, con: seen('beat'), t: 'You put your best people and real money on it. By the end of the month they are the ones explaining themselves.' },
      { l: `Make ${THING[other]} the only thing people talk about`, ans: 'turn', fx: { morale: -4 }, turf: { f: other, v: v('turn', 7) }, con: [`they keep the ones who care most about ${r.f === 'name' ? 'a big name' : r.f === 'product' ? 'the product' : r.f}`, ...seen('turn')], t: 'You change what the argument is about. It costs the team three weekends.' },
      { l: 'Let them spend, and wait', ans: 'wait', odds: tired('wait') ? 0.35 : 0.5, win: { fx: { hype: -2 }, wear: 1, t: 'They cannot keep it up. In the sixth week it quietly stops, and so do some of their people.' }, lose: { fx: { usersPct: -3 }, turf: { f: r.f, v: -6 }, t: `They keep it up. Some of your ${w.users} have stopped comparing.` }, pro: ['costs no money'], con: seen('wait') },
    ],
  };
}

/* ---- the market ---- */
/** How the months before an event change how it lands: 1 is as sent, less is softer. `f` and `up` say why. */
export type Read = { k: number; f?: Focus; up?: boolean };
export function readFor(lean: Lean, side: 'up' | 'down' | 'none', about?: string | null): Read {
  if (side === 'none') return { k: 1 };
  const on = FS.includes(about as Focus) ? (about as Focus) : null, w: Lean = side === 'down'
    /* customers who are looked after stay; a company that sells cheap has nothing left to give when costs move */
    ? { service: 0.6, product: 0.4, name: 0.1, price: -0.6 }
    /* good news finds the company people have heard of and like */
    : { name: 0.6, product: 0.4, service: 0.2, price: 0.1 };
  /* an event about one thing is met by whoever worked on that thing */
  if (on) w[on] = 1;
  const parts = FS.map((f) => ({ f, v: lean[f] * w[f] })), sum = parts.reduce((a, p) => a + p.v, 0), k = side === 'down' ? cl(1 - sum / 55, 0.75, 1.3) : cl(1 + sum / 55, 0.8, 1.3);
  const best = parts.reduce((a, b) => (Math.sign(b.v) === Math.sign(sum) && Math.abs(b.v) > Math.abs(a.v) ? b : a), { f: 'price' as Focus, v: 0 });
  return Math.abs(k - 1) < 0.05 || !best.v ? { k: 1 } : { k: Math.round(k * 100) / 100, f: best.f, up: lean[best.f] > 0 };
}
/** The reason, for the warning. `x` is the decision behind it. */
export function readWhy(r: Read, side: 'up' | 'down' | 'none', x: Did | null): string {
  if (!r.f || side === 'none') return '';
  const how = side === 'down' ? (r.k < 1 ? 'so it will hit you less than most' : 'so it will hit you harder than most') : r.k > 1 ? 'so you will get more of it than most' : 'so you will get less of it than most';
  return `${r.up ? `You have spent months on ${DO[r.f]}` : `You have ${LET[r.f]}`}${x ? ` (“${x.t}”)` : ''}, ${how}.`;
}
