/*
 * The race to the campus.
 *
 * The first rival started the same month and wants the same thing: a crore a year, and a building with their name on it.
 * From the day they are met, both are on one line. Every month they show their next move and the one after it, and the
 * founder's answer is how the month ends: there is no empty "Next month" any more. Answers are the same plays, and beat
 * the same moves, as in the fight for the city later on (turf.ts), so the garage teaches it.
 *
 * Reading the rival is worth more than any habit; three right in a row and the company is on a roll. Whoever arrives first gets
 * something for it, and the other one has to answer for it.
 *
 * Pure rules: systems/race.ts applies them.
 */
import { MOVES, PLAYS, scorePlay, type Focus, type Move, type Play } from './turf.ts';
export type Race = {
  at: number;
  /** how far the rival has come, 0 to 100 */
  them: number;
  /** this month's move, and the next */
  mv: Move[];
  hand: Play[];
  used: Play[];
  row: number; best: number; won: number; lost: number;
  last?: { mv: Move; play: Play; won: boolean; users: number; /** score and street movement */ why?: string };
  /** who got there first; news not yet told */
  first?: 'you' | 'them'; tell?: 1;
};
export const ROLL = 3, FROM = 2;
type G = { n: string; t: string; /** share of a month's revenue */ cost: number; morale: number; hype: number; pro: string; con: string };
export const GARAGE: Record<Play, G> = {
  match: { n: 'Match their price', t: 'You ring every customer who has seen their offer.', cost: 0.12, morale: 0, hype: 0, pro: 'nobody leaves you over money', con: 'costs part of a month’s revenue' },
  serve: { n: 'Look after the ones you have', t: 'You turn up in person, one after another, until it is dark.', cost: 0, morale: -4, hype: 0, pro: 'people remember who turned up', con: 'it tires you' },
  loud: { n: 'Make a noise', t: 'Posters, a borrowed loudspeaker, and a friend with a good camera.', cost: 0.07, morale: -1, hype: 2, pro: 'everybody hears your name', con: 'costs a little, and everybody sees if it fails' },
  build: { n: 'Ship something new', t: 'You finish at four in the morning, and it works.', cost: 0.03, morale: -4, hype: 0, pro: 'something nobody else can sell', con: 'two weeks of short nights' },
  hold: { n: 'Take a breath', t: 'You go home at six. It feels illegal.', cost: 0, morale: 6, hype: 0, pro: 'you and the team rest, and morale comes back', con: 'they get this month to themselves' },
};
const ks = Object.keys(MOVES) as Move[], PAID: Play[] = ['match', 'serve', 'loud', 'build'];
const cl = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const other = (last: Move | undefined, roll: () => number) => { const free = ks.filter((k) => k !== last); return free[Math.floor(roll() * free.length)]; };
/** Always one that answers what is coming, one more, and a rest. */
export function deal(mv: Move, roll: () => number): Play[] {
  const good = PAID.filter((p) => PLAYS[p].beats.includes(mv)), a = good[Math.floor(roll() * good.length)], rest = PAID.filter((p) => p !== a), b = rest[Math.floor(roll() * rest.length)];
  return roll() < 0.5 ? [a, b, 'hold'] : [b, a, 'hold'];
}
/** It starts about level: a little ahead of whoever they met. */
export function begin(mi: number, you: number, roll: () => number): Race {
  const a = other(undefined, roll), b = other(a, roll);
  return { at: mi, them: Math.round(cl(you + 4 + roll() * 6, 8, 60)), mv: [a, b], hand: deal(a, roll), used: [], row: 0, best: 0, won: 0, lost: 0 };
}
/** What they gain in a month nobody touches them. Far ahead they get careless; far behind they borrow money. */
export const pace = (them: number, you: number, roll: () => number) => (7.5 + roll() * 4) * (them > you + 30 ? 0.6 : you > them + 30 ? 1.35 : 1);
export const habit = (r: Race, p: Play) => (p === 'hold' ? 0 : r.used.slice(-4).filter((x) => x === p).length);
/** Local fit can make a different strategy viable. Repeating the same answer costs six points. */
export function matchup(r: Race, p: Play, fit: number, focus?: Focus) {
  return scorePlay(p, r.mv[0], fit, focus, habit(r, p), 30, [['streak', r.row >= ROLL ? 5 : 0]]);
}
/** Preview and settlement share the same streak reward. */
export const gain = (r: Race, p: Play, won: boolean) => p === 'hold' ? 0 : !won ? -2 : (r.row + 1) % ROLL === 0 ? 8 : 4;
/** One month's answer. Percentages of customers, and points on their line. */
export function answer(r: Race, p: Play | null, won: boolean, roll: () => number): { users: number; them: number; roll: boolean } {
  const mv = r.mv[0];
  const users = p ? gain(r, p, won) : 0;
  let them = 0, on = false;
  if (p === 'hold') { r.row = 0; them = 2; }
  else if (won) { r.row++; r.won++; r.best = Math.max(r.best, r.row); them = -4; if (r.row % ROLL === 0) { on = true; them = -7; } }
  else { r.row = 0; r.lost++; them = 3; }
  if (r.first !== 'them') r.them = cl(Math.round((r.them + them) * 10) / 10, 0, 100);
  if (p) {
    r.last = { mv, play: p, won, users };
    r.used.push(p);
    if (r.used.length > 6) r.used.shift();
  } else delete r.last;
  r.mv = [r.mv[1], other(r.mv[1], roll)];
  r.hand = deal(r.mv[0], roll);
  return { users, them, roll: on };
}

/* ---- arriving ---- */
type W = { co: string; rival: string; founder: string; city: string; users: string; money: (n: number) => string; pay: number };
export function wonCard(w: W): any {
  return { title: `You got here before ${w.rival}`, text: `${w.founder} is standing across the road from your new gate, looking at the sign. Half of ${w.rival} is still in a garage. For one month, you can take something from them.`, nomore: 1, why: 'Why now: you reached the campus first.', c: [
    { l: 'Their customers', fx: { usersPct: 9, morale: -5 }, con: ['your team works every evening moving people over'], t: `Your team rings every name on their list. Most of them were waiting to be asked.` },
    { l: `Their two best people (${w.money(w.pay)})`, fx: { cash: -w.pay, morale: 7, hype: 3 }, pro: ['people who know how the other side thinks'], t: 'They bring their own chairs, and a list of everything their old company got wrong.' },
    { l: 'The story', fx: { hype: 14 }, rivalHeat: 1, con: [`${w.founder} will remember every word of it`], t: `“From a garage to a gate in ${w.city}.” It is on a front page. ${w.founder} has it framed.` },
  ] };
}
export function lostCard(w: W): any {
  return { title: `${w.rival} has a campus`, text: `There is a ribbon, a mayor and a very large cake. ${w.founder} sends you a slice, in a box, with a note: “Come and see it some time.” You are still in the garage.`, nomore: 1, why: `Why now: ${w.rival} got to its first campus before you did.`, c: [
    { l: `Copy what worked for them (${w.money(w.pay)})`, fx: { cash: -w.pay, usersPct: 7 }, con: ['you are following now, and you both know it'], t: 'It is a good idea. It was a good idea when they had it, too.' },
    { l: 'Tell everyone you will pass them within the year', odds: 0.5, win: { fx: { hype: 12, morale: 5 }, t: 'It is quoted everywhere, and people start keeping count for you.' }, lose: { fx: { hype: -7, morale: -5 }, t: 'It is quoted everywhere, mostly as a joke.' }, pro: ['a promise people remember'] },
    { l: 'Eat the cake and get back to work', fx: { morale: 6, hype: -5 }, pro: ['the team laughs for the first time in weeks'], t: 'It is a very good cake. Somebody pins the note above the kettle.' },
  ] };
}
