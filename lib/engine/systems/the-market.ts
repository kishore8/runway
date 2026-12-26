/*
 * The Market inside one company: the warning, the day it lands, and how the company came out of it.
 *
 * The rules are in ../the-market.ts. The server brings events on a refresh (marketNews); after that a company's own calendar
 * runs them, so nobody misses the warning by being away. An event taken back on the desk before it lands simply does not
 * happen. core.ts calls marketMonth once a month.
 *
 * The event is S.mktEv. S.mkt is something else: how many founders share the city (setContext), written on every refresh.
 */
import { M, QUIET, S, setM } from '../state.ts';
import * as Mk from '../the-market.ts';
import * as Turf from '../turf.ts';
import * as Ahead from '../ahead.ts';
import { U, emit, empireInfo, inboxAdd, log, mcapNow, money, mrr, opsCost, rng, tradeHit } from '../core.ts';
import { celebrate } from './cast.ts';
import { push, readEvent } from './turf-war.ts';

const worth = () => {
  try {
    return Math.max(0, Math.round((empireInfo(S) as any)?.value || 0));
  } catch {
    return 0;
  }
};
/** How far ahead this company is, by the one rule in ../ahead.ts. */
export function aheadNow(): 0 | 1 | 2 | 3 {
  const m = S.fin?.months?.at(-1);
  if (S.phase !== 'hq' || !m) return 0;
  return Ahead.levelOf({ net: m.net || 0, costs: (m.rev || 0) - (m.net || 0), cash: S.cash, held: S.turf ? Turf.count(S.turf, 'you') : 0, crowns: S.turf?.crowns || 0 });
}
/** Once a month: a company that has been far ahead for half a year meets the price of it. */
export function aheadMonth() {
  if (QUIET || !S.clim || S.phase !== 'hq' || (S.mi || 0) < 24) return;
  const mi = S.mi || 0,
    level = aheadNow(),
    a = (S.ahead = S.ahead || { n: 0, at: 0, seen: [] });
  /* one bad month sets it back, it does not wipe it out */
  a.n = level ? a.n + 1 : Math.max(0, a.n - 3);
  /* one hard thing at a time: never on top of a market event, or with something already waiting */
  if (!level || a.n < Ahead.AFTER || mi - a.at < Ahead.gap(level) || S.mktEv || S.pendingEv || S.endQ?.length || S.turf?.b || S.turf?.due) return;
  const m = S.fin.months.at(-1),
    who = (S.ppl || []).filter((p: any) => !p.gone && p.role !== 'cofounder').sort((x: any, y: any) => (y.trust ?? 50) - (x.trust ?? 50))[0],
    id = Ahead.nextCard(a.seen, !!S.turf, rng());
  a.at = mi;
  a.seen = [...a.seen, id].slice(-12);
  /* a real bill: a month and a half of costs, or a slice of the bank when that is larger */
  const bill = Math.max((m.rev - m.net) * 1.5, S.cash * 0.1, mrr() * 0.5);
  (S.endQ = S.endQ || []).push(Ahead.hardCard(id, { co: S.co, rival: S.rival?.n || 'Your rival', person: who?.n || '', users: U().toLowerCase(), money, bill, cash: S.cash, level, fight: !!S.turf }));
}
/** Events running now, and ones taken back. Called when the player opens or refreshes the game. */
export function marketNews__(live: Mk.MarketEvent[], gone: string[]) {
  const k: Mk.InMarket | null = S.mktEv,
    mi = S.mi || 0;
  if (k && !k.on && gone.includes(k.id)) {
    S.mktEv = null;
    inboxAdd({ title: `It did not happen: ${k.title}`, from: 'The Market', text: 'What everybody was getting ready for is not coming. Anything you spent preparing is spent.' });
    return;
  }
  if (k || !S.clim || S.phase !== 'hq' || M || S.pendingEv || S.endQ?.length || S.turf?.b) return;
  const seen = (S.mktSeen = S.mktSeen || []),
    e = live.find((x) => !seen.includes(x.id) && (x.test || mi >= Mk.FROM));
  if (!e) return;
  seen.push(e.id);
  if (seen.length > 40) seen.shift();
  const side = Mk.sideOf(e, S.sector, aheadNow()),
    owes = !!e.loans && !!S.loans?.length;
  if (side === 'none' && !(e.turf && S.turf) && !owes) {
    inboxAdd({ title: e.title, from: 'The Market', text: `${e.body} It is not aimed at your trade. Watch who it is aimed at.` });
    return;
  }
  /* the months before it decide how it lands */
  S.mktEv = { ...e, side, at: mi + e.warn, ...readEvent(side, e.turf) };
  const card = Mk.warning(S.mktEv, side, { co: S.co, users: U().toLowerCase(), /* a share of the bank when that is larger, so getting ready is felt at any size */ costs: Math.max(50000, opsCost(), S.cash * 0.08), rival: S.rival?.n || '', money });
  if (card) setM({ k: 'event', e: card });
  else inboxAdd({ title: e.title, from: 'The Market', text: `${e.body} Your own trade is safe, but ${[e.turf && S.turf ? Mk.TURF[e.turf] : '', owes ? `your loan payments ${e.loans! > 0 ? 'go up' : 'come down'}` : ''].filter(Boolean).join(', and ')}, in ${e.warn === 1 ? 'one month' : 'two months'}.` });
}
export function marketPrep(p: Mk.Prep | undefined) {
  if (p && S.mktEv && !S.mktEv.on) S.mktEv.prep = p;
}
export function marketMonth__() {
  const k: Mk.InMarket | null = S.mktEv,
    mi = S.mi || 0;
  if (!k || QUIET || S.phase !== 'hq') return;
  if (!k.on) {
    if (mi >= k.at) land(k);
    return;
  }
  if (mi < (k.until || 0)) return;
  const v1 = worth(),
    pct = Mk.grew(k.v0 || 0, v1);
  S.mktEv = null;
  (S.mktDone = S.mktDone || []).push({ n: k.title, kind: k.kind, pct, mi });
  if (S.mktDone.length > 12) S.mktDone.shift();
  emit({ t: 'mkt', on: 'done', id: k.id, v0: k.v0 || 0, v1 });
  log(`${k.title}: it is over. ${S.co} is worth ${Math.abs(pct)}% ${pct < 0 ? 'less' : 'more'} than the day it began.`, pct < 0 ? 'bad' : 'good');
  if (k.kind === 'boss') celebrate('goal', 'You came through', `${k.title} is over. See who else did.`);
}
function land(k: Mk.InMarket) {
  const l = Mk.landing(k),
    mi = S.mi || 0;
  k.on = 1;
  k.v0 = worth();
  k.until = mi + Math.max(k.months, 1);
  if (l.costs) tradeHit(k.title, { pct: l.costs, months: l.months });
  if (l.users) S.users = Math.max(0, Math.round(S.users * (1 + l.users / 100)));
  if (l.px && S.listed) {
    S.px = Math.max(1, Math.round(S.px * (1 + l.px / 100) * 100) / 100);
    (S.pxHist = S.pxHist || []).push(S.px);
    if (S.pxHist.length > 80) S.pxHist.shift();
    S.mcap = mcapNow();
  }
  if (k.loans && S.loans?.length) {
    const by = 1 + k.loans * Mk.POINT;
    for (const x of S.loans) if (x.emi) x.emi = Math.round(x.emi * by);
    log(`${k.title}: your loan payments are ${Math.round(Math.abs(by - 1) * 100)}% ${k.loans > 0 ? 'higher' : 'lower'} from now on.`, k.loans > 0 ? 'bad' : 'good');
  }
  const t: Turf.Turf | null = S.turf;
  if (k.turf && t) {
    if (k.turf === 'attack') {
      /* everybody at once: at home next month, and one city a month after that. Peace does not hold today */
      delete t.peace;
      [t, ...(Object.values(S.fronts || {}) as Turf.Turf[])].forEach((x, i) => {
        if (!x.b && !x.due) x.at = Math.min(x.at, mi + 1 + i);
      });
      log('Every rival has seen the same headline. They are all coming at once.', 'bad');
    } else push([{ f: k.turf, v: k.side === 'up' ? 8 : -8 }], 'market', k.title);
  }
  /* the rival stands in the same weather. Whoever got ready for it gains on the one who did not */
  if (t && k.side === 'down') push(k.prep === 'half' || k.prep === 'turn' ? [{ f: 'service', v: 5 }, { f: 'price', v: 4 }] : [{ f: 'service', v: -4 }, { f: 'price', v: -4 }], 'market', k.title);
  /* the people who have to live through it: told in time, or finding out on the day */
  if (k.side === 'down') S.morale = Math.max(0, Math.min(100, S.morale + (k.prep === 'half' ? 3 : k.prep === 'ride' || !k.prep ? -5 : 0)));
  /* the rival is in the same trade: one that never looked after its customers is caught out too */
  if (t && k.side === 'down' && S.rival) {
    const real = S.rival.real?.s?.service, ready = real != null ? real >= 55 : (S.rival.str || 0.3) >= 0.5;
    if (!ready) {
      S.rival.str = Math.max(0.1, Math.round(((S.rival.str || 0.3) - 0.04) * 100) / 100);
      log(`${S.rival.n} was not ready for it either, and is weaker for it.`, 'good');
    }
  }
  emit({ t: 'mkt', on: 'hit', id: k.id, v0: k.v0, side: k.side, prep: k.prep || '' });
  if (k.side !== 'none')
    log(
      `${k.title}: it is here. ${Math.abs(l.users)}% ${l.users < 0 ? `of your ${U().toLowerCase()} left` : `more ${U().toLowerCase()} came`}${l.px && S.listed ? `, and the share price moved ${l.px > 0 ? '+' : '−'}${Math.abs(l.px)}%` : ''}.`,
      l.users < 0 ? 'bad' : 'good',
    );
}
/** For the strip over the dock. */
export function marketView() {
  const k: Mk.InMarket | null = S?.mktEv;
  if (!k || S.phase !== 'hq') return null;
  const mi = S.mi || 0,
    l = Mk.landing(k);
  return { id: k.id, kind: k.kind, title: k.title, body: k.body, side: k.side, on: !!k.on, in: Math.max(0, k.at - mi), left: Math.max(0, (k.until || 0) - mi), prep: k.prep || '', because: k.because || '', costs: l.costs, users: l.users, turf: k.turf ? Mk.TURF[k.turf] : '', now: k.on ? Mk.grew(k.v0 || 0, worth()) : 0 };
}
