/* The contest for a round, in the game: it starts by itself when a second private offer is on the table (`S.fr.bid`), moves
   with the clock, and answers what the founder does. The rules are ../bidding.ts. */
import { S } from '../state.ts';
import * as B from '../bidding.ts';
import { hash } from './cast.ts';
import { INVD, dstr, econ, hv, invN, lastM, log, mom, money, toast } from '../core.ts';
import { partner } from '../partners.ts';

type Bid = { at: number; feed: { mi: number; d: number; t: string }[]; gone: number; call?: number; last?: number; ends?: number };
const cl = (v: number) => Math.max(0, Math.min(1, Number.isFinite(v) ? v : 0.4));
const focusOf = (id: string): string => {
  const f = partner(id)?.focus as string | undefined;
  return f || ({ traction: 'growth', market: 'market', team: 'team' } as Record<string, string>)[INVD(id).likes] || 'growth';
};
/** How they behave, and how much they want this company today: read from the figures they care about. */
export function bidder(id: string): B.Who {
  const f = focusOf(id), m = lastM() || {}, g = mom() || 0, rev = m.rev || 1;
  const want = f === 'margin' ? 0.35 + ((m.net || 0) - (m.oneoff || 0)) / rev * 2
    : f === 'customers' ? 1 - econ().churn / 9
    : f === 'team' ? (S.morale || 0) / 90
    : 0.2 + g * 6;
  return { temper: B.temperOf(f, hash([S.name, S.co, 'bid', id].join('|'))), want: cl(want) };
}
const says = (id: string) => { const t = B.SAYS[bidder(id).temper]; return t[hash(S.co + id) % t.length]; };
const open = (): any[] => (S.fr?.sheets || []).filter((s: any) => !s.govt);
const day = () => Math.min(30, 1 + Math.floor((((S.clock % 120) + 120) % 120) / B.DAY));
/** A day on the calendar for a moment on the clock. */
export const dayOf = (clock: number) => {
  const now = S.clock - (((S.clock % 120) + 120) % 120), n = Math.floor((clock - now) / 120), d = Math.min(30, 1 + Math.floor((clock - now - n * 120) / B.DAY));
  return `${d} ${dstr((S.mi || 0) + n).split(' ')[0]}`;
};
function tell(b: Bid, t: string, tone = '') {
  b.feed = [...b.feed, { mi: S.mi || 0, d: day(), t }].slice(-8);
  log(t, tone);
}
function out(id: string, why: string) {
  const f = S.fr!;
  f.sheets = f.sheets.filter((s: any) => s.id !== id);
  const x = f.inv.find((y: any) => y.id === id);
  if (x) { x.st = 'pass'; x.why = why; }
}
function say(b: Bid, h: B.Happened) {
  const n = invN(h.id);
  if (h.k === 'raise') tell(b, `${n} raised to ${money(h.to!)}.`, 'good');
  else if (h.k === 'dated') tell(b, `${n} raised to ${money(h.to!)}, and ${h.pct}% more if you sign by ${dayOf(S.clock + B.DATED)}.`, 'good');
  else if (h.k === 'ultimatum') tell(b, `${n} will walk away if you have not signed by ${dayOf(S.clock + B.DATED)}.`);
  else if (h.k === 'clean') tell(b, `${n} kept the price and took the hard terms out.`, 'good');
  else if (h.k === 'lapse') tell(b, `${n}’s date has passed. The extra ${h.pct}% is gone.`, 'bad');
  else if (h.k === 'alone') tell(b, `${n} knows nobody else is left, and came down to ${money(h.to!)}.`, 'bad');
  else if (h.k === 'last') tell(b, `${n}’s last offer: ${money(h.to!)}.`);
  else if (h.k === 'leave') { out(h.id, 'Left the contest for your round'); b.gone++; tell(b, `${n} has pulled out.`, 'bad'); }
}
/** With the clock, in the browser and on the server alike: nothing here is drawn by chance. */
export function bidTick() {
  const f: any = S.fr;
  if (!f || f.dd) return;
  const o = open();
  if (!f.bid) {
    if (o.length < 2) return;
    for (const s of o) s.base ??= s.pre;
    const b: Bid = { at: S.clock + 3 * B.DAY, feed: [], gone: 0 };
    f.bid = b;
    tell(b, `${invN(o[0].id)} and ${invN(o[1].id)} both want your round, and each has heard about the other.`, 'good');
    toast('Two investors want this round');
    return;
  }
  const b: Bid = f.bid;
  for (const s of o) if (s.base == null) {
    s.base = s.pre;
    tell(b, `${invN(s.id)} has joined at ${money(s.pre)}.`, 'good');
  }
  if (b.ends && S.clock >= b.ends) {
    /* the last evening is over: those who were not chosen do not wait */
    for (const s of o) out(s.id, 'You did not sign their last offer in time');
    tell(b, 'The last offers have run out. Nobody waits twice.', 'bad');
    toast('The last offers have run out');
    delete f.bid;
    return;
  }
  if (b.call && S.clock >= b.call) {
    delete b.call;
    b.last = 1;
    b.ends = S.clock + B.LAST;
    B.lastOffers(o, bidder).forEach((h) => say(b, h));
    toast('The last offers are in');
    return;
  }
  if (b.last || b.call || S.clock < b.at || !o.length) return;
  b.at = S.clock + B.GAP;
  const h = B.turn(o, bidder, S.clock);
  h.forEach((x) => say(b, x));
  if (h.length && h[0].k !== 'hold') toast(`${invN(h[0].id)} has made a move`);
}
/** Signing takes the price as it stands today. */
export function bidPrice(sh: any) {
  const now = B.today(sh, S.clock);
  if (now !== sh.pre) {
    sh.amt = Math.round((sh.amt * now) / sh.pre);
    sh.pre = now;
  }
  delete sh.dated;
}

/** { t: 'tell', k: offer, i: other } shows one what another offered; { t: 'bluff', k } claims an offer that is not there;
    { t: 'days', k } asks for longer on a dated price; { t: 'last' } asks everybody for a last offer. */
export function bidAct(a: any) {
  const f: any = S.fr, b: Bid | undefined = f?.bid;
  if (S.phase !== 'hq' || !f || f.dd || !b) return 'not now';
  if (b.last || b.call) return 'the last offers have been asked for';
  const s = f.sheets[a.k], n = s && invN(s.id), mem = (S.imem = S.imem || {});
  if (a.t === 'last') {
    if (open().length < 2) return 'nobody to compare';
    const by = (b.call = S.clock + B.CALL);
    tell(b, `You asked everybody for one last offer by ${dayOf(by)}.`);
    return;
  }
  if (!s || s.govt) return 'no such offer';
  if (a.t === 'days') return B.moreDays(s) ? void tell(b, `${n} gave you until ${dayOf(s.dated.until)}, for ${s.dated.pct}%.`) : 'no more days';
  if (a.t === 'tell') {
    const y = f.sheets[a.i];
    if (!y || y.govt || y === s) return 'no such offer';
    const beat = B.today(y, S.clock);
    if (beat <= B.today(s, S.clock)) return 'their offer is already the better one';
    if ((s.told || 0) >= 2) return 'they have heard enough';
    s.told = (s.told || 0) + 1;
    const h = B.answer(s, bidder(s.id), beat, S.clock);
    tell(b, `You told ${n} what ${invN(y.id)} is offering.`);
    if (h.k === 'hold') tell(b, `${n} did not move.`);
    else say(b, h);
    b.at = Math.max(b.at, S.clock + B.GAP / 2);
    return;
  }
  if (a.t === 'bluff') {
    if (s.bluffed) return 'once is enough';
    s.bluffed = 1;
    const r = B.bluff(s, bidder(s.id), hv('promise'), b.gone);
    if (r.caught) {
      mem[s.id] = (mem[s.id] || 0) - 15;
      for (const o of open()) if (o !== s) mem[o.id] = (mem[o.id] || 0) - 5;
      out(s.id, 'Caught you naming an offer that was not there');
      b.gone++;
      tell(b, `${n} rang around, found no such offer, and pulled out. The others have heard.`, 'bad');
    } else tell(b, `You told ${n} about an offer that is not there. They are at ${money(s.pre)}.`);
    return;
  }
  return 'bad move';
}

/** For the screen. Null when nobody is competing. */
export function bidInfo() {
  const f: any = S?.fr, b: Bid | undefined = f?.bid;
  if (!b || f.dd) return null;
  const list = f.sheets.map((s: any, k: number) => ({ s, k })).filter((x: any) => !x.s.govt), best = Math.max(0, ...list.map((x: any) => B.today(x.s, S.clock)));
  return {
    today: dayOf(S.clock), call: b.call ? dayOf(b.call) : '', last: !!b.last, ends: b.ends ? dayOf(b.ends) : '', endsIn: b.ends ? Math.max(0, Math.ceil((b.ends - S.clock) / B.DAY)) : 0,
    feed: b.feed.slice().reverse().map((x) => ({ when: `${x.d} ${dstr(x.mi).split(' ')[0]}`, t: x.t })),
    offers: list.map(({ s, k }: any) => {
      const now = B.today(s, S.clock), over = list.filter((x: any) => x.s !== s && B.today(x.s, S.clock) > now).sort((x: any, y: any) => y.s.pre - x.s.pre)[0];
      return {
        k, id: s.id, n: invN(s.id), pre: s.pre, now, base: s.base || s.pre, lead: now === best, say: s.say || says(s.id),
        dated: s.dated && S.clock <= s.dated.until ? { pct: s.dated.pct, by: dayOf(s.dated.until), days: Math.max(0, Math.ceil((s.dated.until - S.clock) / B.DAY)), more: !s.dated.more } : null,
        walks: s.until && S.clock <= s.until ? { by: dayOf(s.until), days: Math.max(0, Math.ceil((s.until - S.clock) / B.DAY)) } : null,
        tell: !b.last && !b.call && over && (s.told || 0) < 2 ? { i: over.k, n: invN(over.s.id), pre: B.today(over.s, S.clock) } : null,
        bluff: !b.last && !b.call && !s.bluffed,
      };
    }),
  };
}
