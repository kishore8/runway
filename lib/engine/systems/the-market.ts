/*
 * The Market inside one company: the warning, the day it lands, and how the company came out of it.
 *
 * The rules are in ../the-market.ts. The server brings events on a refresh (marketNews); after that a company's own calendar
 * runs them, so nobody misses the warning by being away. An event taken back on the desk before it lands simply does not
 * happen. core.ts calls marketMonth once a month.
 */
import { M, QUIET, S, setM } from '../state.ts';
import * as Mk from '../the-market.ts';
import * as Turf from '../turf.ts';
import { U, emit, empireInfo, inboxAdd, log, mcapNow, money, opsCost, tradeHit } from '../core.ts';
import { celebrate } from './cast.ts';

const worth = () => {
  try {
    return Math.max(0, Math.round((empireInfo(S) as any)?.value || 0));
  } catch {
    return 0;
  }
};
/** Events running now, and ones taken back. Called when the player opens or refreshes the game. */
export function marketNews__(live: Mk.MarketEvent[], gone: string[]) {
  const k: Mk.InMarket | null = S.mkt,
    mi = S.mi || 0;
  if (k && !k.on && gone.includes(k.id)) {
    S.mkt = null;
    inboxAdd({ title: `It did not happen: ${k.title}`, from: 'The Market', text: 'What everybody was getting ready for is not coming. Anything you spent preparing is spent.' });
    return;
  }
  if (k || !S.clim || S.phase !== 'hq' || mi < Mk.FROM || M || S.pendingEv || S.endQ?.length || S.turf?.b) return;
  const seen = (S.mktSeen = S.mktSeen || []),
    e = live.find((x) => !seen.includes(x.id));
  if (!e) return;
  seen.push(e.id);
  if (seen.length > 40) seen.shift();
  const side = Mk.sideOf(e, S.sector);
  if (side === 'none' && !(e.turf && S.turf)) {
    inboxAdd({ title: e.title, from: 'The Market', text: `${e.body} It is not aimed at your trade. Watch who it is aimed at.` });
    return;
  }
  S.mkt = { ...e, side, at: mi + e.warn };
  const card = Mk.warning(e, side, { co: S.co, users: U().toLowerCase(), /* a share of the bank when that is larger, so getting ready is felt at any size */ costs: Math.max(50000, opsCost(), S.cash * 0.08), rival: S.rival?.n || '', money });
  if (card) setM({ k: 'event', e: card });
  else inboxAdd({ title: e.title, from: 'The Market', text: `${e.body} Your own trade is safe, but ${Mk.TURF[e.turf!]}, in ${e.warn === 1 ? 'one month' : 'two months'}.` });
}
export function marketPrep(p: Mk.Prep | undefined) {
  if (p && S.mkt && !S.mkt.on) S.mkt.prep = p;
}
export function marketMonth__() {
  const k: Mk.InMarket | null = S.mkt,
    mi = S.mi || 0;
  if (!k || QUIET || S.phase !== 'hq') return;
  if (!k.on) {
    if (mi >= k.at) land(k);
    return;
  }
  if (mi < (k.until || 0)) return;
  const v1 = worth(),
    pct = Mk.grew(k.v0 || 0, v1);
  S.mkt = null;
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
  const t: Turf.Turf | null = S.turf;
  if (k.turf && t) {
    if (k.turf === 'attack') {
      /* everybody at once: at home next month, and one city a month after that. Peace does not hold today */
      delete t.peace;
      [t, ...(Object.values(S.fronts || {}) as Turf.Turf[])].forEach((x, i) => {
        if (!x.b && !x.due) x.at = Math.min(x.at, mi + 1 + i);
      });
      log('Every rival has seen the same headline. They are all coming at once.', 'bad');
    } else Turf.lean(t, S.city, k.turf, k.side === 'up' ? 8 : -8);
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
  const k: Mk.InMarket | null = S?.mkt;
  if (!k || S.phase !== 'hq') return null;
  const mi = S.mi || 0,
    l = Mk.landing(k);
  return { id: k.id, kind: k.kind, title: k.title, body: k.body, side: k.side, on: !!k.on, in: Math.max(0, k.at - mi), left: Math.max(0, (k.until || 0) - mi), prep: k.prep || '', costs: l.costs, users: l.users, turf: k.turf ? Mk.TURF[k.turf] : '', now: k.on ? Mk.grew(k.v0 || 0, worth()) : 0 };
}
