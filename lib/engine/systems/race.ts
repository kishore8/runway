/*
 * The race to the campus, inside a company. The rules and the words are in ../race.ts; this file reads how far the
 * company has come, rolls the dice from a stream of their own, and pays for the plays. core.ts calls raceMonth when a
 * garage month has been worked out, raceAnswer when the founder ends it, and raceHome on the day the campus opens.
 */
import { M, S, setM } from '../state.ts';
import * as R from '../race.ts';
import { MOVES, PLAYS, type Play } from '../turf.ts';
import { GOALS, OUT, U, burn, clamp, emit, log, mQual, money, mrr, news, oddsWord, opsNow, rng, snd, stat, toast } from '../core.ts';
import { celebrate } from './cast.ts';

export const racing = () => !!S.race && S.phase === 'garage' && !!S.out && S.cash >= 0 && S.morale > 0;
const you = () => Math.min(100, Math.round((mrr() / GOALS[0].at) * 1000) / 10);
const words = () => ({ co: S.co, rival: S.rival.n, founder: S.rival.opening?.name || 'Their founder', city: S.city, users: U().toLowerCase(), money, pay: Math.max(30000, Math.round((Math.max(burn(), mrr()) * 0.35) / 1000) * 1000) });
/** How good the company is at what a play leans on, 0 to 100. */
const fit = (p: Play) => {
  const f = PLAYS[p].f;
  return f === 'name' ? clamp(S.hype) : f === 'product' ? clamp(Math.round(50 + (mQual() - 1) * 45)) : f === 'service' ? clamp(S.morale) : clamp(Math.round(35 + Math.min(40, (S.cash / Math.max(1, burn())) * 6)));
};
/** A garage month has just been worked out: the race begins, or the rival moves. */
export function raceMonth() {
  if (!S.clim || S.phase !== 'garage' || !S.rival?.n) return;
  if (!S.race) {
    if (!S.flags?.rivalMet || (S.mi || 0) < R.FROM || you() >= 85) return;
    S.race = R.begin(S.mi || 0, you(), rng);
    return;
  }
  const r: R.Race = S.race;
  if (r.first) return;
  r.them = Math.min(100, Math.round((r.them + R.pace(r.them, you(), rng)) * 10) / 10);
  if (r.them >= 100 && you() < 100) {
    r.first = 'them';
    r.tell = 1;
  }
}
/** The founder's answer is how the month ends. Without one the month simply passes. */
export function raceAnswer(id: any) {
  if (!racing()) return;
  const r: R.Race = S.race;
  /* a month that passes without an answer has no result to show, so the one before it is not told twice */
  delete r.last;
  if (!r.hand.includes(id)) return;
  const p = id as Play,
    g = R.GARAGE[p],
    c = cost(p),
    mv = r.mv[0];
  if (c && S.cash < c) return;
  const won = p !== 'hold' && rng() < R.chance(r, p, fit(p));
  if (c) S.cash -= OUT(c, 'event', g.n);
  const o = R.answer(r, p, won, rng);
  S.morale = clamp(S.morale + g.morale);
  S.hype = clamp(S.hype + (p === 'loud' ? (won ? g.hype : -g.hype) : 0));
  if (o.users) S.users = Math.max(1, Math.round(S.users * (1 + o.users / 100)));
  if (won) stat('raceWin');
  const line = p === 'hold' ? `You took a breath, and ${S.rival.n} had the month to themselves.` : won ? `${g.n} worked against ${MOVES[mv].a}. ${o.roll ? `That is ${r.row} in a row: you are on a roll. ` : ''}+${o.users}% ${U().toLowerCase()}.` : `${g.n} did not hold off ${MOVES[mv].a}. ${o.users}% ${U().toLowerCase()}.`;
  log(line, p === 'hold' ? '' : won ? 'good' : 'bad');
  toast(line);
  snd(won ? 'ok' : p === 'hold' ? 'coin' : 'bad');
  if (o.roll) emit({ t: 'confetti', x: 0, z: 0, n: 60 });
}
/** They got there first: said once, on a month with nothing else on screen. */
export function raceNews() {
  const r: R.Race | undefined = S.race;
  if (!r?.tell || M || S.phase !== 'garage') return;
  delete r.tell;
  S.rival.str = Math.min(0.95, Math.round(((S.rival.str || 0.2) + 0.08) * 100) / 100);
  setM({ k: 'event', e: R.lostCard(words()) });
  log(`${S.rival.n} opened a campus before you did.`, 'bad');
}
/** The campus is open. If the rival is still on the road, that is worth something. */
export function raceHome() {
  const r: R.Race | undefined = S.race;
  if (!r || !S.rival?.n || r.first) return;
  r.first = 'you';
  delete r.tell;
  stat('raceFirst');
  (S.endQ = S.endQ || []).push(R.wonCard(words()));
  log(`You reached the campus before ${S.rival.n}. They still had ${Math.max(1, Math.round(100 - r.them))}% of the way to go.`, 'good');
  news('hq', `${S.co} beat ${S.rival.n} to the campus in ${S.city}`);
  celebrate('goal', 'First to the campus', `${S.rival.n} is still in its garage.`);
}
const cost = (p: Play) => (R.GARAGE[p].cost ? Math.max(1000, Math.round((mrr() * R.GARAGE[p].cost) / 500) * 500) : 0);
/** For the screen: null when there is no race, or the month is not over. */
export function raceView() {
  if (!racing() || !S.rival?.n) return null;
  const r: R.Race = S.race;
  return {
    rival: S.rival.n, founder: S.rival.opening?.name || '', face: S.rival.opening?.face || '',
    you: you(), them: Math.round(r.them), arrived: r.first === 'them', row: r.row, roll: R.ROLL, last: r.last ? { ...r.last, mv: MOVES[r.last.mv].a, play: R.GARAGE[r.last.play].n } : null, isNew: (S.mi || 0) === r.at,
    now: MOVES[r.mv[0]], then: MOVES[r.mv[1]].n,
    hand: r.hand.map((p) => {
      const g = R.GARAGE[p], c = cost(p), seen = R.habit(r, p), d = PLAYS[p], pro: string[] = [], con: string[] = [];
      if (d.beats.includes(r.mv[0])) pro.push(`made for ${MOVES[r.mv[0]].a}`);
      if (p === 'hold') pro.push('you and the team rest, and morale comes back');
      if (!pro.length) pro.push(fit(p) >= 60 ? 'you are good at this' : 'they do not expect it');
      if (p !== 'hold' && d.weak.includes(r.mv[0])) con.push(`weak against ${MOVES[r.mv[0]].a}`);
      if (seen) con.push(seen > 1 ? `they have seen it ${seen} times lately` : 'they have seen it before');
      con.push(g.con);
      return { id: p, n: g.n, cost: c, ok: !c || S.cash >= c, odds: p === 'hold' ? '' : oddsWord(R.chance(r, p, fit(p))), pro, con };
    }),
  };
}
