/*
 * No free options.
 *
 * Two things made a card easy to answer. Some options helped and cost nothing ("Decline: morale up"), so there was
 * nothing to weigh. Others did something real (a price change, a contract, a promise) that the card never showed.
 *
 * priceOf() gives an option that only helps a small cost, taken from what the company is weakest at today. The same
 * option is cheap for one company and expensive for another, and the card says why. It is charged when the option is
 * chosen, exactly as shown.
 * sides() puts into words the effects an option carries outside its fx.
 *
 * Pure rules: no game state, no random numbers. core.ts passes the company in and applies the result.
 */
import type { Fx } from './preview.ts';

export type Where = {
  /** the campus phase; the garage has no support team or capacity to read */
  hq: boolean;
  users: number;
  /** months of cash left; 99 when the company is not burning */
  runway: number;
  morale: number; hype: number;
  /** last month's sales growth in %, or null when it is not known yet */
  growth: number | null;
  /** share of customers support can handle, 0..1 */
  support: number;
  /** customers / capacity */
  full: number;
  rival: number; rivalName: string;
};
export type Price = { fx: Fx; why: string };

const n = (v: any): number => (typeof v === 'number' && Number.isFinite(v) ? v : 0);
const GAINS = ['fund', 'cash', 'cashPct', 'mrrPct', 'users', 'usersPct', 'sale', 'morale', 'hype', 'boardConf'];
const MONEY = ['fund', 'cash', 'cashPct', 'sale'], REACH = ['users', 'usersPct', 'mrrPct'];

/** True when an option helps and costs nothing at all. */
export function free(fx: Fx | null | undefined): boolean {
  if (!fx || !(GAINS.some((k) => n(fx[k]) > 0) || n(fx.opsPct) < 0)) return false;
  /* any other effect (a layoff, a pay cut, more running costs, a smaller budget) already is a cost */
  return !Object.keys(fx).some((k) => (k === 'salPct' ? n(fx[k]) !== 0 : k === 'opsPct' ? n(fx[k]) > 0 : n(fx[k]) < 0) || k === 'layoff');
}

const crowded = (w: Where) => w.hq && (w.support < 0.7 || w.full > 0.95);
function team(w: Where, heavy: boolean, plain?: string): Price {
  if (crowded(w)) return { fx: { morale: heavy ? -4 : -3 }, why: w.support < 0.7 ? 'support is already behind' : 'you are already full' };
  if (w.morale < 45) return { fx: { morale: -3 }, why: 'the team is already tired' };
  return { fx: { morale: heavy ? -2 : -1 }, why: plain || (heavy ? 'more work for the same team' : 'it takes your time away from the team') };
}
/** What losing a bet costs when the bet itself had nothing at stake. */
export const lostBet = (w: Where): Price => team(w, true, 'weeks of work for nothing');

/** What an option that only helps costs this company today, or null when it already has a cost. Values replace the option's own. */
export function priceOf(fx: Fx | null | undefined, w: Where): Price | null {
  if (!fx || !free(fx)) return null;
  const has = (ks: string[]) => ks.some((k) => n(fx[k]) > 0);
  const tight = w.runway < 4;
  const slow = w.growth != null && w.growth < 3, pressed = w.rival >= 0.5 && !!w.rivalName;
  const quiet = (): Price =>
    tight ? { fx: { hype: -3 }, why: `only ${Math.max(0, Math.round(w.runway * 10) / 10)} months of cash left, and people can tell` }
    : pressed ? { fx: { hype: -2 }, why: `${w.rivalName} gets the attention instead` }
    : slow ? { fx: { hype: -2 }, why: 'sales are already slow, and buyers hear nothing new' }
    : { fx: { hype: -1 }, why: 'nobody outside hears about it' };
  const morale = n(fx.morale) > 0, hype = n(fx.hype) > 0;

  /* helps on every side: the smaller gain turns into the cost */
  if (morale && hype && (has(REACH) || has(MONEY))) return n(fx.morale) <= n(fx.hype) ? team(w, true) : quiet();
  if (morale && hype) {
    if (w.users < 100) return n(fx.morale) <= n(fx.hype) ? team(w, false) : quiet();
    return slow ? { fx: { usersPct: -1 }, why: 'sales are already slow, and this takes selling time' }
      : { fx: { usersPct: -0.5 }, why: 'it takes a week of selling time' };
  }
  if (morale) return quiet();
  return team(w, has(REACH) || has(MONEY));
}

/** Everything an option does outside its fx, already looked up by the caller. */
export type Extra = {
  /** price now and after (1 = normal), discount in %, marketing a month */
  price?: [number, number]; disc?: [number, number]; budget?: [number, number];
  months?: number;
  acct?: { n: string; sat?: number; share?: number; leave?: boolean; part?: number; term?: number };
  allCustomers?: number;
  ops?: number; opsCut?: number; opsPct?: number; slow?: number; build?: boolean;
  salary?: number; hire?: string;
  trust?: number; person?: string; promise?: string; leaves?: boolean;
  check?: boolean; board?: number;
  loan?: [number, number]; bridge?: number; bridgeP?: number; stake?: number;
  city?: string; rival?: number; rivalName?: string; investor?: number; seats?: number; target?: number;
  spend?: number; save?: number; people?: boolean;
  pro?: string[]; con?: string[];
};

export function sides(e: Extra, money: (v: number) => string): { ups: string[]; downs: string[] } {
  const ups = [...(e.pro || [])], downs = [...(e.con || [])], when = e.months ? ` for ${e.months} months` : '';
  if (e.stake) downs.push(`you give up ${e.stake}% of the company`);
  if (e.bridge) { ups.push(`${money(e.bridge)} comes in`); downs.push(`you give up about ${e.bridgeP || 4}% of the company, and they will not do it twice`); }
  if (e.loan) { ups.push(`${money(e.loan[0])} comes in`); downs.push(e.loan[1] > 0 ? `${money(e.loan[1])} a month to repay` : 'a share of sales to repay'); }
  if (e.save) ups.push(`${money(e.save)} comes in`);
  if (e.spend) downs.push(`costs ${money(e.spend)}`);
  if (e.price && e.price[1] !== e.price[0]) {
    if (e.price[1] < e.price[0]) { ups.push('easier to win customers'); downs.push('less money from every sale'); }
    else { ups.push('more money from every sale'); downs.push('harder to win customers'); }
  }
  if (e.disc && e.disc[1] !== e.disc[0]) {
    if (e.disc[1] > e.disc[0]) { ups.push(`easier to win customers${when}`); downs.push(`less money from every sale${when}`); }
    else { ups.push('more money from every sale'); downs.push('harder to win customers'); }
  }
  if (e.budget && e.budget[1] !== e.budget[0]) {
    const d = Math.abs(e.budget[1] - e.budget[0]);
    if (e.budget[1] > e.budget[0]) { ups.push(`more people hear about you${when}`); downs.push(`${money(d)} more a month on marketing${when}`); }
    else { ups.push(`saves ${money(d)} a month on marketing`); downs.push('fewer new customers'); }
  }
  if (e.slow) { ups.push('eases the load'); downs.push('fewer new customers'); }
  if (e.acct) {
    const a = e.acct;
    if (a.leave) downs.push(`${a.n} leaves${a.part ? `, about ${Math.max(1, Math.round(a.part * 100))}% of revenue` : ''}`);
    if (n(a.share) > 0) { ups.push(`${a.n} pays you more`); downs.push(`you depend more on ${a.n}`); }
    if (n(a.share) < 0) downs.push(`${a.n} pays you less`);
    if (n(a.sat) > 0) ups.push(`${a.n} is ${n(a.sat) >= 12 ? 'much ' : ''}happier`);
    if (n(a.sat) < 0) downs.push(`${a.n} is less happy`);
    if (n(a.term) > 12) { ups.push(`${a.n} is signed for ${Math.round(n(a.term) / 12)} years`); downs.push(`no chance to raise their price until then`); }
  }
  if (n(e.allCustomers) > 0) ups.push('your key customers are happier');
  if (e.build) { ups.push('room to grow'); downs.push('you pay for the building'); }
  if (e.ops != null) { if (e.ops > 0) ups.push(e.ops >= 8 ? 'operations improve a lot' : 'operations improve'); else if (!e.build && !e.slow) downs.push('the problem gets worse underneath'); }
  if (n(e.opsCut) > 0) ups.push('running costs ↓');
  if (n(e.opsPct) > 0) downs.push('running costs ↑ for three months');
  if (e.hire) { ups.push(`${e.hire} joins`); downs.push(e.salary ? `${money(e.salary)} a month in salary` : 'another salary every month'); }
  const who = e.person || 'they';
  const trusts = `${who} ${e.person ? 'trusts' : 'trust'} you`, far = Math.abs(n(e.trust)) >= 12 ? 'much ' : '';
  if (n(e.trust) > 0) ups.push(`${trusts} ${far || 'a little '}more`);
  if (n(e.trust) < 0) downs.push(`${trusts} ${far || 'a little '}less`);
  if (e.promise) downs.push(`a promise to keep: ${e.promise}`);
  if (e.leaves) downs.push(`${e.person || 'they'} ${e.person ? 'leaves' : 'leave'}`);
  if (e.check) downs.push('you will be held to this target');
  if (n(e.board) > 0) ups.push('the board trusts you more');
  if (n(e.board) < 0) downs.push('the board trusts you less');
  if (e.city) ups.push(`${e.city} grows faster for two months`);
  if (n(e.rival) > 0) downs.push(`${e.rivalName || 'your rival'} gets stronger`);
  if (n(e.rival) < 0) ups.push(`${e.rivalName || 'your rival'} gets weaker`);
  if (n(e.investor) > 0) ups.push('the investor is more interested');
  if (n(e.investor) < 0) downs.push('the investor is less interested');
  if (n(e.seats) > 0) downs.push('outsiders get more say on your board');
  if (e.target) downs.push(`you must deliver ${e.target}, in public`);
  if (e.people) downs.push('people lose their jobs');
  return { ups: [...new Set(ups)], downs: [...new Set(downs)] };
}
