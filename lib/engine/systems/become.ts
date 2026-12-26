/*
 * What the company becomes, inside a company: the choice, the landmarks, the house and the giant.
 *
 * The rules and the words are in ../become.ts. This file takes the money, counts the months of work, and stops the work
 * in a district the rival has taken. core.ts calls becomeMonth once a month and becomeAct when the founder decides;
 * turf-war.ts asks for the bonus, and says when the giant has been driven out.
 */
import { M, QUIET, S, setM } from '../state.ts';
import * as B from '../become.ts';
import * as Turf from '../turf.ts';
import { IN, OUT, burn, clamp, inboxAdd, log, mrr, news, no, snd, stat } from '../core.ts';
import { celebrate } from './cast.ts';

const held = (): Record<string, string> => S.turf?.held || {};
const name = (id: string) => Turf.districtOf(S.city, id)?.n || id;
const words = () => B.wordsFor(S.sector, S.be.p);
export const becomeBonus = (city: string) => B.bonus(S?.be, held(), city === S.city);
export const showdownWeight = (won: boolean) => (S.be ? (won ? B.PATHS[S.be.p as B.Path].win : B.PATHS[S.be.p as B.Path].lose) : 1);
const afford = (c: number) => S.cash - c >= Math.max(0, burn());

/** Asked once the company has won two showdowns at home, when nothing else is open. Returns true when it opened. */
export function becomeOpen() {
  if (M || QUIET || S.phase !== 'hq' || !S.turf || S.be || S.beAsked || !Turf.full(S.turf) || S.turf.wins < 2 || S.turf.b || S.turf.due) return false;
  S.beAsked = 1;
  setM({ k: 'become', mi: S.mi || 0 });
  snd('win');
  return true;
}
export function becomeMonth() {
  const b: B.Become | null = S.be;
  if (!b || QUIET || S.phase !== 'hq' || !S.turf) return;
  const t: Turf.Turf = S.turf,
    m = B.monthly(b, Turf.count(t, 'you'), Turf.count(t, 'rival')),
    r = mrr(),
    pay = Math.round(r * m.pay),
    keep = Math.round(r * m.keep);
  if (pay > 0) S.cash += IN(pay, 'turf', b.p === 'rails' ? 'Fees from rivals in the city' : 'Income from the districts you hold');
  if (keep > 0) S.cash -= OUT(keep, 'turf', 'Landmarks and running the group');
  for (const id of B.MARK_IDS) {
    const w = b.marks[id];
    if (!w?.left) continue;
    if (held()[w.d] === 'rival') {
      if (!S.beStop) log(`Work on ${B.MARKS[id].n.toLowerCase()} in ${name(w.d)} has stopped. ${S.rival?.n || 'Your rival'} holds the district now.`, 'bad');
      S.beStop = 1;
      continue;
    }
    S.beStop = 0;
    if (--w.left > 0) continue;
    S.trophies = (S.trophies || 0) + 25;
    stat('landmark');
    if (id === 'stadium') S.hype = clamp(S.hype + 8);
    log(`${B.MARKS[id].n} opens in ${name(w.d)}. ${B.MARKS[id].t}`, 'good');
    news('hq', `${S.co} opened ${B.MARKS[id].n.toLowerCase()} in ${name(w.d)}, ${S.city}`);
    celebrate('hq', `${B.MARKS[id].n} for ${S.city}`, B.MARKS[id].t);
  }
  if (b.left && held()[b.d] !== 'rival' && --b.left === 0) {
    delete b.left;
    b.lvl++;
    log(`${words().house} has a new floor. ${b.lvl === B.TOP ? 'It is finished.' : 'People have started using it to give directions.'}`, 'good');
    celebrate('hq', words().house, b.lvl === B.TOP ? 'It is finished, and somebody has noticed.' : 'Another floor, and you can see it from the ring road.');
    if (b.lvl === B.TOP) giant();
  }
}
/* the house stands, so the biggest company in the trade buys the rival and comes itself */
function giant() {
  const b: B.Become = S.be,
    old = S.rival?.n || 'your rival',
    g = words().giant;
  b.giant = g;
  S.rival = { ...S.rival, n: g, str: 0.85, q: 1.25, giant: 1 };
  for (const k of ['real', 'fr', 'opening', 'priceReplies']) delete S.rival[k];
  S.turf.beat = 0;
  log(`${g} has bought ${old}. They have been the biggest in the trade since before you were born.`, 'bad');
  inboxAdd({ title: `${g} is coming`, from: g, text: `We watched you build ${words().house}. It is very handsome. We have bought ${old}, and we will take ${S.city} from you one district at a time. Beat us three times and hold all eight, and there is nobody left who is bigger than you.` });
}
/** The rival has just been driven out. If it was the giant, this is what the path was for. */
export function giantGone(): boolean {
  const b: B.Become | null = S.be;
  if (!b?.giant || b.done || !S.rival?.giant) return false;
  const now = (b.done = S.mi || 0);
  S.trophies = (S.trophies || 0) + 200;
  S.hype = clamp(S.hype + 15);
  S.morale = clamp(S.morale + 15);
  stat('became');
  log(`${b.giant} has left ${S.city}. ${words().end}`, 'good');
  news('hq', `${S.co} drove ${b.giant} out of ${S.city}`);
  celebrate('goal', words().n, words().end);
  inboxAdd({ title: words().n, from: 'Your notebook', text: `${words().end} It took ${now - b.at} months from the night you chose. You can retire on it from Company, or stay: somebody new has already rented an office here.` });
  return true;
}

export function becomeAct(a: any) {
  const id = String(a.id || '');
  if (M?.k === 'become' || (!S.be && B.PATH_IDS.includes(id as B.Path))) {
    if (id === 'later') {
      setM(null);
      return;
    }
    if (S.be || !Turf.full(S.turf) || S.phase !== 'hq' || !B.PATH_IDS.includes(id as B.Path) || (M && M.k !== 'become')) return 'not now';
    /* the house goes where the company is strongest, but not in the two districts beside the city's own monument */
    const d = Turf.CITIES[S.city].slice(0, 6).map((x) => x.id).sort((x, y) => S.turf.d[y] - S.turf.d[x])[0];
    S.be = { p: id as B.Path, at: S.mi || 0, d, lvl: 1, marks: {} };
    if (M) setM(null);
    log(`${S.co} has chosen what to become: ${words().n.toLowerCase()}. The first floor of ${words().house} goes up in ${name(d)}.`, 'good');
    news('hq', `${S.co} begins ${words().house} in ${S.city}`);
    celebrate('hq', words().n, words().line);
    return;
  }
  const b: B.Become | null = S.be;
  if (!b || !S.turf || M || S.phase !== 'hq') return 'not now';
  if (id === 'house') {
    if (!B.houseReady(b)) return 'not now';
    const c = B.housePrice(b.lvl, mrr(), S.cash);
    if (!afford(c)) return no('That would leave less than a month of costs in the bank.', 'keep');
    S.cash -= OUT(c, 'turf', words().house);
    b.left = B.HOUSE_MONTHS;
    log(`Work begins on the next floor of ${words().house}.`);
    return;
  }
  const mark = id as B.Mark,
    list = Turf.CITIES[S.city] || [],
    d = list[a.i ?? -1]?.id;
  if (!B.MARK_IDS.includes(mark) || !d) return 'bad choice';
  const bar = markBar(b, mark, d);
  if (bar) return no(bar, 'keep');
  const c = markCost(b);
  S.cash -= OUT(c, 'turf', B.MARKS[mark].n);
  b.marks[mark] = { d, left: B.MONTHS, paid: c };
  if (mark === 'school') S.morale = clamp(S.morale - 5);
  /* the rival reads the papers too: unless a showdown is already on its way, it comes for the building site */
  if (!S.turf.due && !S.turf.b && S.turf.at - (S.mi || 0) >= 1 && S.turf.next !== d) S.turf.next = d;
  log(`${B.MARKS[mark].n} for ${name(d)}: work starts on Monday, and takes ${B.MONTHS} months. ${S.rival?.n || 'Your rival'} will come for ${name(d)} next.`, 'good');
}
const markCost = (b: B.Become) => B.markPrice(Object.keys(b.marks).length, mrr(), S.cash);
function markBar(b: B.Become, m: B.Mark, d?: string): string {
  if (b.marks[m]) return 'There is one of each, and you have this one.';
  if (B.MARK_IDS.some((x) => b.marks[x]?.left)) return 'One at a time. Finish the one you are building.';
  if (d && held()[d] !== 'you') return 'You can only build in a district you hold.';
  if (d && B.MARK_IDS.some((x) => b.marks[x]?.d === d)) return 'That district has one already.';
  if (!afford(markCost(b))) return 'That would leave less than a month of costs in the bank.';
  return '';
}
/** For the screen and the city. Null until there is a city to change. */
export function becomeView() {
  if (!S?.turf || S.phase !== 'hq') return null;
  const b: B.Become | null = S.be || null,
    h = held(),
    r = mrr(),
    paths = B.PATH_IDS.map((id) => ({ id, ...B.wordsFor(S.sector, id), pro: B.PATHS[id].pro, con: B.PATHS[id].con }));
  if (!b) return { co: S.co, city: S.city, path: null, paths, ready: Turf.full(S.turf) && S.turf.wins >= 2 };
  const m = B.monthly(b, Turf.count(S.turf, 'you'), Turf.count(S.turf, 'rival')),
    w = words(),
    list = Turf.CITIES[S.city],
    free = list.map((d, i) => ({ i, id: d.id, n: d.n })).filter((d) => h[d.id] === 'you' && !B.MARK_IDS.some((x) => b.marks[x]?.d === d.id));
  return {
    co: S.co, city: S.city, path: b.p, ...w, pro: B.PATHS[b.p].pro, con: B.PATHS[b.p].con,
    d: b.d, at: name(b.d), lvl: b.lvl, top: B.TOP, left: b.left || 0, standing: B.built(b), needs: B.NEEDS[b.lvl + 1] || 0, houseReady: B.houseReady(b), houseCost: B.housePrice(b.lvl, r, S.cash), houseOk: afford(B.housePrice(b.lvl, r, S.cash)),
    pay: Math.round(r * m.pay), keep: Math.round(r * m.keep), coming: b.giant || '', done: b.done != null,
    cost: markCost(b), free,
    marks: B.MARK_IDS.map((id) => {
      const x = b.marks[id];
      return { id, ...B.MARKS[id], d: x?.d || '', at: x ? name(x.d) : '', left: x?.left || 0, up: !!x && !x.left, lost: !!x && h[x.d] === 'rival', mine: !!x && h[x.d] === 'you', bar: x ? '' : markBar(b, id) || (free.length ? '' : 'You need to hold a district that has no landmark yet.') };
    }),
    paths,
  };
}
