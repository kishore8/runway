import { marketFor, marketStrength, rivalMove, tactic, exposure } from '../markets.ts';
const market = () => marketFor(S.sector);
const action = (p: Turf.Play) => tactic(S.sector,p,Turf.PLAYS[p]);
const rivalAction = (mv: Turf.Move) => rivalMove(S.sector,mv,Turf.MOVES[mv]);
/*
 * the fight for the city
 *
 * Once the headquarters is finished (level 7) the city around the campus is fought over, district by district. The rules
 * are in ../turf.ts and know nothing about a company; this file reads the company for them (how good it really is at
 * price, service, product and name), rolls the dice from a stream of their own, and applies what they decide to its
 * money, customers, share price and people. core.ts calls it once a month and when the founder answers.
 *
 * The rival can be a copy of another player's company (../foes.ts). The server leaves copies in S.foes; this file only
 * picks from them, and says in an event who was fought and who won, so the server can tell the other founder.
 */
import { M, QUIET, S, setM } from '../state.ts';
import * as Link from '../link.ts';
import * as Turf from '../turf.ts';
import * as Home from '../home-ground.ts';
import * as Ans from '../answers.ts';
import * as Foes from '../foes.ts';
import { BUY_AT, CHEST, FM, PEACE, buyPrice, leverage, trick, type FounderMove, type TrickId } from '../founder-moves.ts';
import { MORE, moreTrick, nextTrick, type MoreId } from '../rival-tricks.ts';
import {
  OUT,
  apply,
  RIV,
  U,
  burn,
  cap,
  cityHealth,
  cityL,
  clamp,
  districtPays,
  districtTakes,
  emit,
  end,
  hqL,
  inboxAdd,
  lev,
  log,
  mQual,
  mcapNow,
  money,
  mrr,
  news,
  no,
  opsNow,
  rivalS,
  rng,
  snd,
  stat,
  supCov,
} from '../core.ts';
import { celebrate } from './cast.ts';
import { becomeBonus, giantGone, showdownWeight } from './become.ts';

/* One fight: a city, who holds it, and who the company is up against there. At home that is the main rival; every branch
   city has a local one of its own. A branch counts for less than half of what home does, and comes round half as often. */
type Front = { c: string; t: Turf.Turf; home: boolean };
const BRANCH = { size: 0.4, every: 6, office: 3 };
const front = (c: string): Front | null => {
  const t = c === S.city ? S.turf : S.fronts?.[c];
  return t && Turf.has(c) ? { c, t, home: c === S.city } : null;
};
const fronts = () => [S.city, ...Object.keys(S.fronts || {})].map(front).filter(Boolean) as Front[];
const foe = (f: Front): Foes.Foe => (f.home ? S.rival : f.t.foe) || { n: 'Your rival', str: 0.3 };
// Stable ids preserve existing saves. Online businesses compete for cohorts sourced from each office.
const cohorts: Record<string,string[]> = {
  saas:['Startups','Agencies','Retail teams','Finance','Health teams','Logistics','Enterprise','Education'],
  aiglobal:['US boutiques','US chains','Agencies','Apparel','Home goods','Electronics','Beauty','Wholesale'],
  gaming:['Casual','Competitive','Creators','Guilds','Streamers','Collectors','Speedrunners','Social'],
  edtech:['Schools','Colleges','Test prep','Career switch','Languages','Certification','Tutoring','Corporate'],
  insure:['Families','Employees','First policy','Self-employed','Retirees','Small firms','Renewals','Savers'],
};
const marketName = (city:string,id:string) => {
  const index = Turf.CITIES[city]?.findIndex(x=>x.id===id) ?? -1;
  return cohorts[S.sector]?.[index] || Turf.districtOf(city,id)?.n || id;
};
const nameOf = (f: Front, id: string) => marketName(f.c,id);
/** How good the company truly is, 0 to 100, at each thing a district can care about. */
export function turfStrength(c = S.city): Turf.Strength {
  const L = lev(),
    mine = L.price * (1 - (L.disc || 0) / 100);
  /* a branch is only as good as the team that is there */
  const local = c === S.city ? 1 : 0.45 + 0.55 * cityHealth(c);
  /* what the company became, and the landmarks it still holds (become.ts) */
  const b = becomeBonus(c);
  return marketStrength(S, {
    /* a good operation nobody can reach is not good service: customers who get no answer count */
    service: clamp(Math.round(opsNow().h * local * (0.6 + 0.4 * Math.min(1, supCov() / 0.9))) + b.service),
    product: clamp(Math.round(50 + (mQual() - 1) * 45) + b.product),
    price: clamp(Math.round(55 + ((rivalS().price || 1) - mine) * 130) + b.price),
    name: clamp(Math.round(S.hype * (0.4 + 0.6 * local)) + b.name),
  });
}
const might = (f: Front) => {
  const x = foe(f);
  return (d: Turf.Focus) => Foes.mightAt({ ...x, str: x.str || 0.3 }, d);
};
const likes = (f: Front) => foe(f).real?.moves || [];
/** What the last half year of decisions was about. */
const leanNow = () => Ans.leanOf(S.did, S.mi || 0);
/** Every decision is remembered, whether or not a street in play cares about it (answers.ts). */
function note(list: Link.Push[], what: string, chosen = false) {
  const mi = S.mi || 0;
  if (S.phase === 'hq' && list.length) S.did = Ans.remember(S.did, list.filter((p) => Math.abs(p.v) >= Link.LEAST).map((p) => ({ f: p.f, v: p.v, mi, t: Ans.said(what), ...(chosen ? { c: 1 as const } : {}) })), mi);
}
/** How the months before it change a market event, and the sentence that says so. */
export function readEvent(side: 'up' | 'down' | 'none', about?: string | null): { read?: number; because?: string } {
  const r = Ans.readFor(leanNow(), side, about);
  return r.f ? { read: r.k, because: Ans.readWhy(r, side, Ans.proof(S.did, r.f, !!r.up)) } : {};
}
/** Who comes next: a real founder's company when the server knows a fair one, an invented one otherwise. */
function newFoe(c: string, str: number): Foes.Foe {
  const taken = [S.co, ...fronts().map((x) => foe(x).n)],
    real = Foes.pick(S.foes, c, str, taken, S.sector);
  if (real) {
    S.foes = S.foes.filter((x: any) => x.id !== real.id);
    /* it is as strong as it really is, but never far from what this rival would have been */
    return { ...Foes.asFoe(real), str: clamp(Math.round(real.str * 100), Math.round(str * 100) - 10, Math.round(str * 100) + 15) / 100 };
  }
  let n = RIV();
  for (let j = 0; j < 8 && taken.includes(n); j++) n = RIV();
  return { n, str };
}
/* the main rival is one company for the whole game: its price and quality carry on under the new name */
const crownRival = (x: Foes.Foe, more: object = {}) => {
  const { priceReplies, opening, fr, real, giant, ...old } = S.rival || {};
  S.rival = { ...old, ...more, ...x };
};
/** Who stands in front: the teammate who trusts you most. */
function leader() {
  return (S.ppl || [])
    .filter((p: any) => !p.gone && p.role !== 'cofounder' && (p.trust ?? 50) >= 55)
    .sort((a: any, b: any) => (b.trust ?? 50) - (a.trust ?? 50) || (b.xp || 0) - (a.xp || 0))[0];
}
const lift = (p: any) => (p ? Math.min(0.05, ((p.trust ?? 50) - 50) / 1000) : 0);

/* what a result does to the company; every figure is a percentage */
function hit(y: { users?: number; px?: number; hype?: number; morale?: number }, home = true) {
  const k = home ? 1 : BRANCH.size,
    x = { users: (y.users || 0) * k, px: (y.px || 0) * k, hype: Math.round((y.hype || 0) * k), morale: y.morale };
  if (x.users) S.users = Math.max(0, Math.round(Math.min(Math.max(S.users, cap()), S.users * (1 + x.users / 100))));
  if (x.px && S.listed) {
    S.px = Math.max(1, Math.round(S.px * (1 + x.px / 100) * 100) / 100);
    (S.pxHist = S.pxHist || []).push(S.px);
    if (S.pxHist.length > 80) S.pxHist.shift();
    S.mcap = mcapNow();
    S.peakMcap = Math.max(S.peakMcap || 0, S.mcap);
  }
  if (x.hype) S.hype = clamp(S.hype + x.hype);
  if (x.morale) S.morale = clamp(S.morale + x.morale);
}
const pct = (v: number) => `${Math.abs(Math.round(v * 10) / 10)}%`;

/** Once a month, after the books close. */
export function turfMonth__() {
  if (QUIET || !S.clim || S.phase !== 'hq' || !S.rival?.n) return;
  const mi = S.mi || 0;
  const size = Turf.OPENS[Math.min(7, hqL())];
  if (Turf.has(S.city) && !S.turf && size) return begin(S.city, size);
  if (S.turf && size > (S.turf.n ?? 8)) wider(size);
  /* a rival does not wait for your headquarters: every third showdown it opens one more district */
  else if (S.turf && Turf.spread(S.turf) > (S.turf.n ?? 8)) wider(Turf.spread(S.turf), true);
  /* months of bad service reach the board only once the company is big enough to have one that worries */
  if (Turf.full(S.turf)) neglected(S.turf);
  for (const f of fronts()) if (!f.t.b && !(f.t.peace && f.t.peace > mi)) drift(f);
  if (S.turf && S.turf.wins + S.turf.losses + (S.turf.contested || 0) >= 1) takeOver();
  tricks();
  answerBack();
  /* one more city at a time, once home has been fought over for a while */
  if (S.turf && Turf.full(S.turf) && S.turf.wins + S.turf.losses + (S.turf.contested || 0) >= 2 && mi - (S.frontAt ?? -99) >= 4) {
    const c = (S.cities || []).find((x: string) => x !== S.city && !front(x) && Turf.has(x) && cityL(x) >= BRANCH.office);
    if (c) begin(c);
  }
  for (const f of fronts()) {
    const t = f.t;
    if (t.b || (t.peace && t.peace > mi)) continue;
    if (mi >= t.at || t.due) reviewMarket(f,mi);
    else if (crowned(f)) Turf.nextMarket(t,f.c,turfStrength(f.c),might(f));
  }
}
const REAL = 'It is a company built by another player, and it fights the way its founder does.';
/** A real founder's company takes the invented rival's place, as soon as the server knows a fair one and the fight has
    begun. A former teammate's company is a better story than either, and so is the giant: those stay. */
function takeOver() {
  const was = S.rival?.n;
  if (!was || S.rival.fr || S.rival.real || S.rival.giant || !S.foes?.length || S.turf?.b || S.turf?.due) return false;
  const x = newFoe(S.city, S.rival.str || 0.3);
  if (!x.real) return false;
  crownRival(x);
  log(`${x.n} has bought ${was}. ${REAL}`, 'bad');
  inboxAdd({ title: `${x.n} has bought ${was}`, from: 'Market news', text: `${REAL} From now on, what they decide moves your city, and what you decide moves theirs.` });
  return true;
}
/* the headquarters has grown, and so has the part of the city it can fight for */
function wider(n: number, theirs = false) {
  const f = front(S.city)!,
    swept = theirs && Turf.count(f.t, 'you') >= (f.t.n ?? 8),
    more = Turf.grow(f.t, f.c, n, turfStrength(), might(f), () => .5);
  if (!more.length) return;
  Turf.introduceMarkets(f.t,more.map(d=>d.id));
  const names = more.map((d) => nameOf(f,d.id)).join(' and ');
  if (n < 8) takeOver();
  log(swept ? `You lead every active market, so ${S.rival.n} has opened in ${names}.` : theirs ? `${S.rival.n} has opened in ${names}. The fight has a new front, whatever the size of your headquarters.` : `Your headquarters has grown, and so has the fight: ${names} ${more.length === 1 ? 'is' : 'are'} in play now.`, theirs ? 'bad' : 'good');
  if (theirs) inboxAdd({ title: `${S.rival.n} has opened in ${names}`, from: S.rival.n, text: swept ? `Keep those accounts. We found another market: ${names}. Come and see it before everybody there knows our name.` : `We did not wait for you to finish your building. We are in ${names} now, and it is going well.` });
  if (n < 8) return;
  takeOver();
  inboxAdd({ title: `${S.rival.n} wants all of ${f.c}`, from: S.rival.n, text: `So the tower is finished. It is a good tower. We now compete for all eight markets.${S.rival.real ? ` (${REAL})` : ''}` });
  celebrate('turf', `All of ${f.c} is in play`, `All eight markets are open.`);
}
function begin(c: string, n0 = 8) {
  const mi = S.mi || 0,
    home = c === S.city,
    /* the streets won and lost in the garage come to the campus */
    had: Home.Street[] = home ? S.home?.l || [] : [],
    n = Math.max(n0, had.length);
  const x: Foes.Foe = home ? S.rival : newFoe(c, 0.3 + rng() * 0.2);
  const who = home ? S.rival.n : x.n,
    t = Turf.open(c, turfStrength(c), (d) => Foes.mightAt({ ...x, str: x.str || 0.3 }, d), mi, () => .5, x.real?.moves, home ? n : 8, Object.fromEntries(had.map((s) => [s.id, Home.carry(s)])));
  if (home) {
    S.turf = t;
    delete S.home;
  }
  else {
    t.foe = x;
    (S.fronts = S.fronts || {})[c] = t;
    S.frontAt = mi;
  }
  const f = front(c)!;
  Turf.introduceMarkets(t,Object.keys(t.d).filter(id=>!had.some(h=>h.id===id)));
  Turf.nextMarket(t,c,turfStrength(c),might(f));
  const names = Turf.inPlay(t,c).map(d=>nameOf(f,d.id)),
    small = home && n < 8;
  log(home ? (small ? `${who} has noticed your headquarters: the fight for ${c} begins with ${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}.` : `Your headquarters is finished. ${who} has noticed: the fight for ${c} begins.`) : `${who} rules ${c}, and has noticed your office there. A second fight begins.`, 'good');
  inboxAdd({
    title: had.length ? `${who} knows where you moved` : small ? `${who} saw your new sign` : `${who} wants ${c}`,
    from: who,
    text: cohorts[S.sector] ? `We serve ${market().audience} too. Our next campaign is aimed at ${nameOf(f,t.next)}.` : had.length
      ? `So you have a campus now. We remember ${nameOf(f, had[0].id)}. You hold ${Turf.count(t, 'you')} of the ${names.length} districts we are both in, and we hold ${Turf.count(t, 'rival')}. We start with ${nameOf(f, t.next)}. As you grow, so will this.`
      : small
      ? `A campus already. We are in ${names.slice(0, -1).join(', ')} and ${names[names.length - 1]} too. We are competing for ${market().audience}. We start with ${nameOf(f, t.next)}. As you grow, so will this.`
      : `${home ? 'Nice tower. We can see it from every district we are about to take.' : `We heard you were somebody in ${S.city}. This is ${c}.`} You hold ${Turf.count(t, 'you')} of the eight, we hold ${Turf.count(t, 'rival')}, and nobody owns the rest yet. We start with ${nameOf(f, t.next)}.${x.real ? ` (${REAL})` : ''}`,
  });
  celebrate('turf', `Market share · ${c}`, `${names.length} markets. You and ${who} compete for ${market().audience}.`);
}
function neglected(t: Turf.Turf) {
  const health = opsNow().h,
    bad = Turf.neglect(t, health);
  if (!bad) return;
  hit({ users: bad.users, px: bad.px });
  log(
    `Service closed the month at ${health} out of 100. ${pct(bad.users)} of your ${U()} left${S.listed ? ` and the share price fell ${pct(bad.px)}` : ''}.${t.low > 1 ? ` It has been this bad for ${t.low} months.` : ''}`,
    'bad',
  );
  if (bad.warn)
    inboxAdd({
      title: 'The board has read the complaints',
      from: 'Your board',
      text: `Service has been under ${Turf.BAD} for ${t.low} months. Customers are leaving faster every month it lasts. If it is still this low in ${Turf.VOTE - t.low} months, we will vote on whether you should run this company.`,
    });
  if (bad.vote) t.vote = 1;
}
function drift(f: Front) {
  let shown = 0;
  for (const c of Turf.closeMarkets(f.t, f.c, S.mi || 0, turfStrength(f.c), might(f), Math.round(lift(leader())*100))) {
    if (c.to === 'rival') hit({ users: -1.5 * exposure(S.sector) }, f.home);
    else if (c.to === 'you') hit({ users: exposure(S.sector) }, f.home);
    if (c.to === 'open' || shown++ > (f.home ? 1 : 0)) continue;
    const d = Turf.districtOf(f.c, c.id)!,
      where = f.home ? nameOf(f,d.id) : `${nameOf(f,d.id)}, ${f.c},`;
    log(
      c.to === 'you'
        ? `${where} is yours. They wanted ${market().focus[d.f]}, and you had it.`
        : `${where} drifted to ${foe(f).n}. They wanted ${market().focus[d.f]}, and you did not have it.`,
      c.to === 'you' ? 'good' : 'bad',
    );
  }
}
/** Scheduled reviews record the standing already earned in monthly operations. */
function reviewMarket(f: Front, mi: number) {
  const {t,c} = f, id = t.next, r = foe(f), share = Math.round(t.d[id]), held = t.held[id];
  const h = t.history?.[id];
  const reason = h ? market().focus[h.focus] + ' · ' + (h.delta > 0 ? '+' : '') + h.delta + ' pp this month' : '';
  t.review = {mi,id,held,share,reason};
  delete t.due;
  delete t.chest;
  delete t.ready;
  if (held === 'you') {
    t.wins++; t.beat++; t.row=Math.max(1,t.row+1);
    S.trophies = (S.trophies || 0) + 10;
    stat('turfWin');
  } else if (held === 'rival') {
    t.losses++; t.row=Math.min(-1,t.row-1);
    stat('turfLoss');
  } else { t.row=0; t.contested=(t.contested||0)+1; }
  if (held !== 'open' && r.real) emit({t:'foe',to:r.real.id,won:held==='rival',c,d:id});
  log(`${nameOf(f,id)} · ${share}% share · ${held==='open'?'contested':held==='you'?'you lead':r.n+' leads'}. ${reason}`,
    held==='open'?'':held==='you'?'good':'bad');
  t.at = mi + (f.home ? Turf.EVERY : BRANCH.every);
  crowned(f);
  Turf.nextMarket(t,c,turfStrength(c),might(f));
}
/* every district held: this rival is done, and the next one is better */
function crowned(f: Front) {
  const t = f.t,
    old = foe(f).n;
  // The next rival enters where our existing share is weakest.
  const markets = Turf.inPlay(t,f.c);
  const weakest = markets.reduce((a,b)=>t.d[a.id]<=t.d[b.id]?a:b);
  if (!Turf.crown(t, f.c, () => markets.indexOf(weakest)/markets.length)) return false;
  delete t.history;
  delete t.review;
  if (f.home) giantGone();
  /* a friend who is beaten stays beaten for a year; then they can try again */
  if (f.home && S.rival.fr) S.frOut = { n: S.rival.n, until: (S.mi || 0) + AWAY };
  const x = newFoe(f.c, Math.min(0.95, Math.round((0.35 + 0.1 * t.tier) * 100) / 100)),
    n = x.n;
  if (f.home) crownRival(x, { price: 1, q: Math.min(1.25, Math.round((0.95 + 0.04 * t.tier) * 100) / 100) });
  else t.foe = x;
  hit({ px: 10, hype: 10, morale: f.home ? 10 : 5 }, f.home);
  stat('crown');
  log(`All of ${f.c} is yours. ${old} has closed its last office here. ${n} has just rented it.${x.real ? ` ${REAL}` : ''}`, 'good');
  news('hq', `${S.co} drove ${old} out of ${f.c}`);
  celebrate('turf', `${f.c} is yours`, `${old} is gone. ${n} is stronger, and already here.`);
  if (t.b?.over) t.b.over.crown = n;
  return true;
}
/** Opens what is waiting, when nothing else is on screen. Returns true when it did. */
export function turfOpen__() {
  if (M || QUIET || S.phase !== 'hq' || !S.turf) return false;
  if (S.turf.vote) {
    delete S.turf.vote;
    setM({ k: 'turfvote', mi: S.mi || 0 });
    snd('bad');
    return true;
  }
  const f = fronts().find((x) => x.t.b);
  if (!f) return false;
  delete f.t.due;
  /* a showdown that was left open comes back where it stopped */
  // Only an unfinished battle from a previous version uses this route.
  setM({ k: 'turf', mi: S.mi || 0, c: f.c });
  snd('raid');
  return true;
}
const fee = (f: Front, p: Turf.Play) =>
  f.t.chest ? 0 : Turf.price(p, f.t.b?.st, mrr() * (f.home ? 1 : BRANCH.size), S.cash * (f.home ? 1 : BRANCH.size));
const afford = (c: number) => c <= 0 || S.cash - c >= Math.max(0, burn());

export function turfAct__(a: any) {
  if (M?.k === 'turfvote') return voteAct(a);
  const f = M?.k === 'turf' ? front(M.c || S.city) : null,
    t = f?.t,
    b = t?.b;
  if (!f || !t || !b) return 'not now';
  if (b.over) {
    if (a.id !== 'done') return 'not now';
    t.b = null;
    setM(null);
    return;
  }
  if (!b.st) {
    if (!Object.hasOwn(Turf.STANCES, a.id) || (a.id === 'all' && !b.d2)) return 'bad choice';
    b.st = a.id as Turf.Stance;
    if (b.st === 'yield') finish(f);
    else lockRound(f);
    return;
  }
  /* i is the round the founder was looking at, so a second tap never plays the next one */
  if (a.i !== b.rounds.length || !b.hand.includes(a.id)) return 'not now';
  const p = a.id as Turf.Play, d = Turf.PLAYS[p], { cost: c, score, evidence } = offer(f, p);
  if (!afford(c)) return no('That would leave less than a month of costs in the bank.', 'keep');
  const extra = a.on === true;
  if (extra && (p === 'hold' || !Turf.canRally(S.morale + d.morale, b.rallied))) return 'not now';
  if (c) S.cash -= OUT(c, 'turf', `${nameOf(f, b.d)}: ${action(p).n.toLowerCase()}`);
  if (extra) b.rallied = true;
  hit({ morale: d.morale - (extra ? Turf.FATIGUE : 0), hype: d.hype }, f.home);
  const won = p !== 'hold' && Turf.winsRound(score, extra);
  snd(won ? 'ok' : 'bad');
  const why = p === 'hold'
    ? Turf.lastStand(b) ? `Conceded the showdown. +${Turf.HEAD_START} in each round next time.` : `Conceded the round. +${Turf.PREP} on your next play.`
    : Turf.receipt(score, b.mv[b.rounds.length], extra, rivalAction(b.mv[b.rounds.length]).n);
  const done = Turf.round(t, p, won, rng);
  b.rounds[b.rounds.length - 1].why = evidence ? why + ' ' + evidence : why;
  delete b.offers;
  if (!done) lockRound(f);
  if (done) finish(f);
}
function finish(f: Front) {
  const t = f.t,
    r = foe(f),
    who = leader(),
    o = Turf.settle(t, f.c, S.mi || 0, turfStrength(f.c), rng, f.home ? Turf.EVERY : BRANCH.every, likes(f))!,
    where = [...o.took, ...o.lost].map((id) => nameOf(f, id)).join(' and '),
    /* while only part of the city is in play, a showdown moves a smaller part of the company */
    w = exposure(S.sector) * (f.home && t.b!.st !== 'yield' ? showdownWeight(o.won) : 1) * (0.5 + Math.min(8, t.n ?? 8) / 16);
  /* the path a company chose changes how much a win or a loss is worth */
  if (w !== 1) for (const k of ['users', 'px', 'hype'] as const) o[k] = Math.round(o[k] * w * 10) / 10;
  hit({ users: o.users, px: o.px, hype: o.hype }, f.home);
  if (!f.home) for (const k of ['users', 'px', 'hype'] as const) o[k] = Math.round(o[k] * BRANCH.size);
  r.str = Math.max(0.1, Math.min(0.95, Math.round(((r.str || 0.3) + (o.won ? -0.05 : 0.04) * (o.took.length || o.lost.length)) * 100) / 100));
  if (who && t.b!.st !== 'yield') who.trust = clamp((who.trust ?? 50) + (o.won ? 4 : -3));
  if (o.won) {
    S.trophies = (S.trophies || 0) + 10 * o.took.length;
    stat('turfWin');
    log(`You won ${where}. ${t.row > 1 ? `That is ${t.row} in a row.` : `${r.n} packs up overnight.`}`, 'good');
    news('raid', `${S.co} won ${where} from ${r.n}`);
    snd('win');
  } else {
    stat('turfLoss');
    log(
      t.b!.st === 'yield' ? `You gave up ${where} without a fight, and kept your strength.` : `${r.n} took ${where}. Your ${U()} there went with it.`,
      'bad',
    );
  }
  /* the other founder hears how their copy did, the next time they play */
  if (r.real && t.b!.st !== 'yield') for (const id of o.won ? o.took : o.lost) emit({ t: 'foe', to: r.real.id, won: !o.won, c: f.c, d: id });
  crowned(f);
}

/* ---- founder moves: one between two showdowns, and the rival makes them too ---- */
const MOVES = Object.keys(FM) as FounderMove[],
  /* first the fight itself, then what a founder can do around it */ MOVES_AT = 4;
const moveFee = (f: Front, id: FounderMove) =>
  id === 'buy'
    ? Math.round((buyPrice(8 - Turf.count(f.t, 'you'), foe(f).str || 0.3, mrr(), S.cash) * (f.home ? 1 : BRANCH.size)) / 1000) * 1000
    : FM[id].cost
      ? Math.max(1000, Math.round((Math.max(mrr(), S.cash * 0.12) * FM[id].cost * (f.home ? 1 : BRANCH.size)) / 1000) * 1000)
      : 0;
function requirement(f: Front, id: FounderMove) {
  if (id !== 'hire' && id !== 'leak') return null;
  return leverage(id, turfStrength(f.c), S.morale, might(f)(id === 'hire' ? 'product' : 'name'));
}
/** Why a move cannot be made now; empty when it can. */
function moveBar(f: Front, id: FounderMove): string {
  const t = f.t,
    mi = S.mi || 0;
  if (t.fm === t.at) return 'You have already used this period’s founder action.';
  if (t.peace && t.peace > mi) return 'You are at peace here for now.';
  if (t.b || t.due || mi >= t.at) return 'The market review is due.';
  if (id === 'peace' && t.wins + t.losses < 1) return 'They will not talk until one of you leads a market at review.';
  if (id === 'buy' && (Turf.count(t, 'you') < BUY_AT || t.beat < 1)) return `They will not sell until you hold ${BUY_AT} districts and have led a market at review.`;
  if (id === 'chest' && (S.own || 0) < 12) return 'You have too little of the company left to give away.';
  const need = requirement(f, id);
  if (need && !need.ready) return need.label;
  if (!afford(moveFee(f, id))) return 'That would leave less than a month of costs in the bank.';
  return '';
}
export function founderMove__(a: any) {
  const f = front(a.on === true && S.fronts ? Object.keys(S.fronts)[a.k || 0] || S.city : S.city),
    id = a.id as FounderMove;
  if (!f || M || S.phase !== 'hq' || !MOVES.includes(id) || (f.t.n ?? 8) < MOVES_AT) return 'not now';
  const bar = moveBar(f, id);
  if (bar) return no(bar, 'keep');
  const t = f.t,
    r = foe(f),
    c = moveFee(f, id),
    d = FM[id],
    soft = (n: number) => Math.max(0.1, Math.min(0.95, Math.round(((r.str || 0.3) + n) * 100) / 100));
  if (c) S.cash -= OUT(c, 'turf', d.n);
  t.fm = t.at;
  if (id === 'hire') {
    r.str = soft(-0.07);
    Turf.lean(t, f.c, 'product', 8);
    hit({ morale: -4 });
    log(`Their best engineer joins. Product districts shift up to 8 points toward you. Your team sees the offer and loses 4 morale.`, 'good');
  } else if (id === 'client') {
    hit({ users: 4 }, f.home);
    Turf.lean(t, f.c, 'service', -6);
    log(`The big one signs. Your best people are busy with them for weeks, and the smaller ones notice.`, 'good');
  } else if (id === 'chest') {
    apply({ own: -CHEST.own * 100 });
    if (S.listed) hit({ px: CHEST.px });
    t.chest = 1;
    log(`You raised money for one thing only. ${r.n} has heard, and is counting its own.`, 'good');
  } else if (id === 'leak') {
    r.str = soft(-0.04);
    Turf.lean(t, f.c, 'name', 9);
    hit({ hype: -5 });
    log(`The story runs. Districts that care about reputation lean toward you, but the coverage costs you 5 hype.`, 'good');
  } else if (id === 'peace') {
    t.peace = (S.mi || 0) + PEACE;
    t.at = t.fm = t.at + PEACE;
    t.beat = 0;
    r.str = soft(0.08);
    log(`You and ${r.n} shake hands on six quiet months. Neither of you believes it will be longer.`, 'good');
  } else {
    hit({ morale: -8 });
    Turf.sweep(t, f.c);
    log(`You bought ${r.n} out of ${f.c}. Two teams who hated each other now share a kitchen.`, 'good');
    crowned(f);
  }
  snd('ok');
}
/** About a month before a showdown at home, the rival tries one of its own. Never the same one twice running. */
function tricks() {
  const t: Turf.Turf = S.turf;
  if (!t || (t.n ?? 8) < MOVES_AT || t.wins + t.losses < 1 || (S.mi || 0) !== t.at - 2 || (t.peace && t.peace > (S.mi || 0)) || S.endQ?.some((e: any) => e.trick) || rng() > 0.6) return;
  const who = leader(),
    old: TrickId[] = who ? ['offer', 'story', 'client'] : ['story', 'client'],
    /* a company saved before there were more of them remembers only the last one */
    seen: string[] = S.trickSeen || (S.trickLast ? [S.trickLast] : []),
    id = nextTrick<TrickId | MoreId>([...old, ...MORE], seen, rng());
  S.trickSeen = [...seen, id].slice(-16);
  const pay = Math.max(50000, Math.round((Math.max(mrr(), S.cash * 0.12) * 0.06) / 1000) * 1000);
  const w = { rival: S.rival.n, person: who?.n || '', users: U().toLowerCase(), money, pay };
  (S.endQ = S.endQ || []).push({ ...(MORE.includes(id as MoreId) ? moreTrick(id as MoreId, w) : trick(id as TrickId, w)), trick: 1 });
}
/** Every few months the rival answers what this founder has been deciding (answers.ts). */
function answerBack() {
  const t: Turf.Turf = S.turf,
    mi = S.mi || 0;
  if (!t || t.b || t.due || mi < (S.ansAt ?? 0) || (t.peace && t.peace > mi) || S.endQ?.length || S.pendingEv || t.at - mi === 1) return;
  const f = front(S.city)!,
    lean = leanNow(),
    s = turfStrength(),
    play = Ans.FS.filter((x) => wanting(t, x).length),
    r = Ans.reply(s, lean, { at: might(f), lean: S.rival?.real?.lean }, S.ansF || null, rng(), play);
  if (!r) return;
  S.ansAt = mi + Ans.EVERY + (rng() < 0.5 ? 1 : 0);
  S.ansF = r.f;
  const top = Ans.main(lean),
    /* the founder's best other thing that somebody on these streets wants */
    other = play.filter((x) => x !== r.f),
    best = (other.length ? other : Ans.FS.filter((x) => x !== r.f)).reduce((a, b) => (s[b] > s[a] ? b : a));
  push([{ f: r.f, v: Ans.blow(S.rival.str || 0.3) }], 'rival', `${S.rival.n} answered you`);
  (S.endQ = S.endQ || []).push(
    Ans.replyCard(r, { rival: S.rival.n, users: U().toLowerCase(), money, pay: Math.max(50000, Math.round((Math.max(mrr(), S.cash * 0.12) * 0.1) / 1000) * 1000), because: r.how === 'meet' ? Ans.proof(S.did, r.f) : Ans.proof(S.did, r.f, false) || (top ? Ans.proof(S.did, top) : null), top, best, event: S.mktEv?.on ? S.mktEv.title : '', habit: S.ansBy || null }),
  );
}
/** What the founder of the rival company has decided since we last looked: their decisions move this city too. */
export function rivalNow(x: any) {
  const c = Foes.clean(x), me = S.rival?.real;
  if (!c || !me || me.id !== c.id || !home()) return;
  const was = Ans.cleanLean(me.lean), now = Ans.cleanLean(c.lean), moved = Ans.FS.map((f) => ({ f, v: Math.max(-5, Math.min(5, (now[f] - was[f]) * 0.4)) })).filter((p) => Math.abs(p.v) >= Link.LEAST).sort((a, b) => Math.abs(b.v) - Math.abs(a.v))[0];
  S.rival.real = { ...me, s: c.s, lean: now, moves: Foes.asFoe(c).real!.moves, ...(typeof x.seen === 'string' ? { seen: x.seen.slice(0, 40) } : {}) };
  if (moved) push([moved], 'rival', `${S.rival.n}: ${moved.v > 0 ? 'months of work on' : 'less and less on'} ${Ans.doing(moved.f)}`);
}
/* ---- a friend as the rival: two people, two companies, one city ---- */
/** How long a friend who was driven out of the city stays away, in months. */
const AWAY = 12;
type Friend = { n: string; by: string; price: number; users: number; copy?: Foes.Copy; seen?: string; /** from the open market, not a friend (../open-market.ts) */ open?: 1; /** its game id, on the server only */ gid?: string };
/** What the server sent about how a friend fights, made safe. Nothing until their own fight has begun. */
export function friendCopy(x: any): { copy?: Foes.Copy; seen?: string } {
  const c = x?.copy ? Foes.clean(x.copy) : null;
  return c ? { copy: c, ...(typeof x.seen === 'string' ? { seen: x.seen.slice(0, 40) } : {}) } : {};
}
/** The friend who competes here now; null when there is none, or when this company drove them out less than a year ago. */
export const friendHere = (): Friend | null => (S.frRival && !(S.frOut && S.frOut.n === S.frRival.n && S.frOut.until > (S.mi || 0)) ? S.frRival : null);
/** Their true strengths and favourite plays. While it is the same friend, changes come through rivalNow, so they are felt. */
export const friendReal = (f: Friend, was: any) => (!f.copy ? undefined : was?.fr && was.real?.id === f.copy.id ? was.real : { ...Foes.asFoe(f.copy).real, ...(f.seen ? { seen: f.seen } : {}) });
/** Once a month: say who it is when they arrive, and let what they decided since then move the city. */
export function friendMonth(was: any) {
  const f = friendHere();
  if (!f || !S.rival?.fr) return;
  if (f.open && (!was?.fr || was.n !== S.rival.n)) {
    /* another founder's company: say that it is real, and nothing about whose it is */
    log(`${f.n}, another founder’s company, is your rival in ${S.city} now.`, 'bad');
    S.rival.since = S.mi || 0;
    inboxAdd({ title: `${f.n} is your rival now`, from: 'Market news', text: `${f.n} is a real company, run by another founder. It sells the same kind of thing in ${S.city}, and it competes at the price and size its founder last left it at. ${f.copy ? 'It fights for the city with its real strengths.' : 'When both of you fight for the city, it will fight with its real strengths.'}` });
  } else if (!was?.fr || was.n !== S.rival.n) {
    log(`${f.by}’s ${f.n} is your rival in ${S.city} now.`, 'bad');
    inboxAdd({ title: `${f.by} is your rival now`, from: 'Market news', text: `${f.n}, your friend’s company, sells the same kind of thing in the same city. ${f.copy ? 'It fights with its real strengths. What they decide moves your streets, and what you decide moves theirs.' : 'When both of you fight for the city, what each of you decides will move the other’s streets.'}` });
  } else if (f.copy && f.seen && f.seen !== S.rival.real?.seen) rivalNow({ ...f.copy, seen: f.seen });
}
/* ---- one brain: every decision reaches the street (link.ts) ---- */
/** The showdown one month away, for what matters most (focus.ts). */
export function fightNext() {
  const t: Turf.Turf | null = S.turf;
  if (!t || t.b || S.phase !== 'hq' || (t.peace && t.peace > (S.mi || 0)) || !(t.due || t.at - (S.mi || 0) <= 1)) return null;
  const x = Turf.districtOf(S.city, t.next);
  return x ? { rival: S.rival?.n || 'Your rival', at: marketName(S.city,x.id), wants: x.f, word: market().focus[x.f], share: t.d[t.next] ?? 50 } : null;
}
const priceNow = () => ({ price: lev().price, disc: lev().disc || 0 });
const home = () => (S?.turf && S.phase === 'hq' ? (S.turf as Turf.Turf) : null);
/** Districts in play that want this, the one the rival comes for next first. */
const wanting = (t: Turf.Turf, f: Turf.Focus) => Turf.inPlay(t, S.city).filter((x) => x.f === f).sort((a, b) => Number(b.id === t.next) - Number(a.id === t.next)).map((x) => marketName(S.city,x.id));
const few = (l: string[]) => (l.length > 1 ? `${l[0]} and ${l.length === 2 ? l[1] : `${l.length - 1} more`}` : l[0]);
/** Puts pushes on the map and remembers them. Returns the ones a district in play cared about. */
export function push(list: Link.Push[], by: Link.By, title: string): Link.Moved[] {
  const t = home();
  if (!t) return [];
  const out = list
    .map((p) => ({ f: p.f, v: Link.towards(by, p.v), by, mi: S.mi || 0, t: String(title || '').slice(0, 60), d: few(wanting(t, p.f)) || '' }))
    .filter((p) => p.d);
  for (const p of out) Turf.lean(t, S.city, p.f, p.v);
  if (out.length) S.moves = [...out, ...(S.moves || [])].slice(0, 6);
  return out;
}
/** Running the company is a decision too: a lab, a price, a new colleague, a product that ships. */
export function turfDid(list: Link.Push[], what: string) {
  if (QUIET || !list.length) return;
  note(list, what);
  if (home()) push(list.filter((p) => Math.abs(p.v) >= Link.LEAST), 'you', what);
}
/** The role of the person who leaves with this answer, if somebody does. */
const goes = (c: any, pid: any) => (c.act === 'leave' && pid ? (S.ppl || []).find((p: any) => p.id === pid)?.role : undefined);
/** An answer was given. `r` is how it turned out. Returns the sentence for the result. */
export function feedFight(c: any, r: any, title: string, text = '', pid?: any): string {
  if (QUIET || !c || S.phase !== 'hq' || Link.grave(title, text)) return '';
  if (c.ans) {
    S.ansBy = c.ans;
    /* they spent it for nothing */
    if (r?.wear && S.rival) S.rival.str = Math.max(0.1, Math.round(((S.rival.str || 0.3) - 0.05) * 100) / 100);
  }
  const list = Link.pushes({ ...c, ...(r || {}), turf: r?.turf || c.turf, leave: goes(c, pid) }, priceNow());
  note(list, c.l || title, !!c.l);
  if (!home()) return '';
  const out = push(list, 'you', c.l || title);
  return out.map((p) => `${p.d} ${/ and /.test(p.d) ? 'lean' : 'leans'} to ${p.v > 0 ? 'you' : S.rival.n}.`).join(' ');
}
/** Is the card on screen one of the serious ones? */
export const graveNow = (m?: any) => (m ? Link.grave(m.title, m.text) : Link.grave(M?.e?.title || M?.title, M?.e?.text));
/** The same thing before it is chosen, for the two sides of an option. */
export function fightSides(c: any, m?: any): { pro: string[]; con: string[] } {
  const t = home(),
    o = { pro: [] as string[], con: [] as string[] };
  if (!t || !c || c.odds || graveNow(m)) return o;
  for (const p of Link.pushes({ ...c, leave: goes(c, m?.pid) }, priceNow())) {
    const d = few(wanting(t, p.f));
    if (d) (p.v > 0 ? o.pro : o.con).push(`${d} ${/ and /.test(d) ? 'lean' : 'leans'} to ${p.v > 0 ? 'you' : S.rival.n}`);
  }
  return o;
}
/** For the buildings list: the districts the next headquarters level brings in. */
export function turfOpens(lvl: number): string[] {
  const t = home();
  return t ? Turf.CITIES[S.city].slice(t.n ?? 8, Turf.OPENS[lvl] || 0).map((x) => marketName(S.city,x.id)) : [];
}

/* ---- copies of other players' companies ---- */
/** What the server may show to somebody else's city: how this company fights. Null until it has a fight of its own. */
export function turfCopy() {
  if (!S?.turf || S.phase !== 'hq') return null;
  const s = turfStrength();
  return { co: Foes.cleanName(S.co), city: S.city, sector: S.sector, s, str: Foes.strengthOf(s, S.turf.crowns), plays: Foes.favourites(S.turf.used), lean: leanNow() };
}
/** Does this company need copies to meet? Asked before the database is. */
export const wantsFoes = (s: any) => s?.phase === 'hq' && !!s.clim && !!s.turf && !(s.foes?.length >= 2);
/** The server found companies this one could meet. They wait here until a rival is needed. */
export function foesFound(list: any[]) {
  const have = new Set([S.frRival?.copy?.id, ...(S.foes || []).map((x: any) => x.id), ...fronts().map((f) => foe(f).real?.id)]);
  S.foes = [...(S.foes || []), ...list.map(Foes.clean).filter((x): x is Foes.Copy => !!x && !have.has(x.id))].slice(0, 4);
}
/** What happened to this company's own copy in other cities. */
export function foeReports(list: { co: string; city: string; id: string; won: boolean; by?: any }[]) {
  let lost = false;
  for (const x of Foes.worth(list.map((y) => ({ ...y, co: Foes.cleanName(y.co) || 'Another company' })))) {
    const f = front(x.city),
      d = Turf.districtOf(x.city, x.id)?.n;
    if (!d) continue;
    if (x.won) {
      inboxAdd({ title: `Your team held ${d}`, from: x.co, text: `${x.co} came for ${d}, ${x.city}, while you were away. Your people fought the way you taught them to, and won.` });
      continue;
    }
    const by = Foes.clean((list.find((y) => y.id === x.id && !y.won) as any)?.by);
    /* only one district slips however many people came by, and only where this company really is */
    const slips = !!f && !lost && f.t.held[x.id] === 'you' && !f.t.b && !f.t.due;
    if (slips) {
      lost = true;
      f!.t.d[x.id] = Math.min(f!.t.d[x.id], Math.max(Foes.FLOOR, f!.t.d[x.id] - Foes.SLIP));
      f!.t.held[x.id] = 'open';
      f!.t.next = x.id;
    }
    if (by && !(S.foes || []).some((y: any) => y.id === by.id)) S.foes = [{ ...by, revenge: 1 }, ...(S.foes || [])].slice(0, 4);
    inboxAdd({
      title: slips ? `${x.co} pushed you out of ${d}` : `${x.co} beat your team in ${d}`,
      from: x.co,
      text: slips
        ? `It happened while you were away. ${d} is contested now, and the next showdown is there: win it and it is yours again. ${x.co} is another player’s company, and may be your next rival.`
        : `It happened in ${x.city} while you were away. You lost nothing by it. ${x.co} is another player’s company, and may be your next rival.`,
    });
  }
}
/* the board votes: months of bad service have a price in the end */
const VOTES = ['plan', 'share', 'face'];
const rescue = () => Math.max(100000, Math.round((Math.max(mrr() * 0.6, S.cash * 0.05) || 0) / 1000) * 1000);
const stay = () => Turf.voteOdds({ own: S.own || 0, beats: S.beats || 0, wins: S.turf.wins, losses: S.turf.losses });
function voteAct(a: any) {
  if (!VOTES.includes(a.id)) return 'bad choice';
  const t: Turf.Turf = S.turf,
    mi = S.mi || 0;
  if (a.id === 'plan') {
    const c = rescue();
    if (!afford(c)) return no('That would leave less than a month of costs in the bank.', 'keep');
    S.cash -= OUT(c, 'turf', 'Service rescue plan');
    S.opsDebt = 0;
    S.opsBoost = { v: 40, until: mi + 4 };
    hit({ morale: -6 });
    t.low = 2;
    log('The board accepts your rescue plan. Four months of extra hands, and everybody is watching.', 'bad');
  } else if (a.id === 'share') {
    S.opsDebt = 0;
    S.opsBoost = { v: 30, until: mi + 8 };
    S.boardSeats = (S.boardSeats || 0) + 1;
    hit({ hype: -6 });
    t.low = 2;
    log('The board sends in its own head of operations, who gets a seat beside yours.', 'bad');
  } else if (stay() >= 0.5) {
    t.low = Turf.WARN + 1;
    hit({ hype: 8, morale: 6 });
    log('You asked for the vote and won it. Nobody in that room will forget it, and service is still broken.', 'good');
    celebrate('goal', 'You kept your company', 'The board voted. You stay.');
  } else {
    setM(null);
    return end('ousted');
  }
  setM(null);
}

/** Everything the screen needs for one city: the map, and the showdown or vote that is open. */
export function turfView(city?: string) {
  if (!S?.turf || S.phase !== 'hq') return null;
  const f = front(M?.k === 'turf' ? M.c || S.city : city && front(city) ? city : S.city);
  if (!f) return null;
  const { t, c } = f,
    s = turfStrength(c),
    r = foe(f).n,
    list = Turf.CITIES[c].map((d, i) => ({
      ...d,
      n: nameOf(f,d.id),
      /* the headquarters level that brings this one into play; 0 when it already is */
      locked: t.held[d.id] ? 0 : Turf.opensAt(i),
      share: Math.round(t.d[d.id] ?? 0),
      side: t.held[d.id] || 'none',
      wants: market().focus[d.f],
      trend: Math.sign(t.history?.[d.id]?.delta ?? 0),
      delta: t.history?.[d.id]?.delta,
      issue: t.history?.[d.id] ? market().focus[t.history[d.id].issue] : undefined,
      sustained: Math.abs(t.history?.[d.id]?.streak || 0) === 1,
      next: d.id === t.next,
    })),
    b = t.b,
    who = leader(),
    low = S.turf.low;
  return {
    city: c,
    audience: market().audience,
    remote: !!cohorts[S.sector],
    limiting: Math.min(s.product,s.service)<30 ? market().focus[s.product<s.service?'product':'service'] : '',
    review: t.review && {...t.review, name: nameOf(f,t.review.id)},
    alerts: S.sector==='upi' ? (S.industry?.last?.carry || 0) : undefined,
    recent: t.used.slice(-5).map((p: Turf.Play) => action(p).n),
    home: f.home,
    listed: !!S.listed,
    rival: r,
    real: !!foe(f).real,
    /** the friend whose company it is, and how good they are at each thing: friends may compare */
    friend: f.home && !S.rival?.open ? S.rival?.fr || '' : '',
    theirs: f.home && S.rival?.fr && !S.rival.open ? foe(f).real?.s || null : null,
    habit: foe(f).real?.moves[0] ? rivalAction(foe(f).real!.moves[0]).a : '',
    peace: t.peace && t.peace > (S.mi || 0) ? t.peace - (S.mi || 0) : 0,
    chest: !!t.chest,
    n: t.n ?? 8,
    /** a month's sales one district is worth: yours adds it, theirs takes it away (branches weigh less, and are not shown in money) */
    pays: f.home ? districtPays() : 0,
    takes: f.home ? districtTakes() : 0,
    moved: c === S.city ? (S.moves || []).slice(0, 4).map((x: Link.Moved) => ({ by: x.by, t: x.t, d: x.d, up: x.v > 0, w: market().focus[x.f], ago: Math.max(0, (S.mi || 0) - x.mi) })) : [],
    moves: ((t.n ?? 8) < MOVES_AT ? [] : MOVES).map((id) => ({ id, n: FM[id].n, t: id==='chest' ? 'Issue 3% of your stake to fund this campaign.' : FM[id].t, pro: FM[id].pro, con: FM[id].con, cost: moveFee(f, id), need: requirement(f, id)?.label, bar: moveBar(f, id) })),
    front: f.home ? -1 : Object.keys(S.fronts || {}).indexOf(c),
    list,
    you: Turf.count(t, 'you'),
    them: Turf.count(t, 'rival'),
    strength: s,
    in: Math.max(0, t.at - (S.mi || 0)),
    next: nameOf(f, t.next),
    move: t.plan[0] ? rivalAction(t.plan[0]).a : '',
    tier: t.tier,
    row: t.row,
    beat: Math.min(Turf.BEAT, t.beat),
    need: Turf.BEAT,
    crowns: t.crowns,
    low,
    voteIn: low > 0 && low < Turf.VOTE ? Turf.VOTE - low : 0,
    /** the other cities being fought over, for the row under the map */
    others: fronts().filter((x) => x.c !== c).map((x) => ({ city: x.c, you: Turf.count(x.t, 'you'), rival: foe(x).n, in: Math.max(0, x.t.at - (S.mi || 0)) })),
    battle:
      b && M?.k === 'turf'
        ? {
            at: nameOf(f, b.d),
            second: b.d2 ? nameOf(f, b.d2) : '',
            wants: market().focus[Turf.districtOf(c, b.d)!.f],
            why: 'The contest is for ' + market().audience + '. ' + Math.round(t.d[b.d] ?? 50) + '% support you.' + (S.sector === 'upi' ? ' Open fraud alerts: ' + (S.industry?.last?.carry || 0) + '.' : ''),
            st: b.st,
            no: b.rounds.length,
            pressure: Turf.pressure(t),
            rounds: b.rounds.map((x) => ({ ...x, mv: rivalAction(x.mv).a, play: action(x.play).n })),
            now: rivalAction(b.mv[b.rounds.length]),
            then: b.mv[b.rounds.length + 1] ? rivalAction(b.mv[b.rounds.length + 1]) : null,
            lead: who ? { n: who.n, id: who.id, role: who.role } : null,
            over: b.over ? { ...b.over, took: b.over.took.map((id) => nameOf(f, id)), lost: b.over.lost.map((id) => nameOf(f, id)) } : null,
            stances: (Object.keys(Turf.STANCES) as Turf.Stance[])
              .filter((id) => id !== 'all' || b.d2)
              .map((id) => ({ id, ...Turf.STANCES[id], ...(t.held[b.d] === 'you' ? {} : Turf.NOT_YOURS[id] || {}) })),
            hand: b.st && !b.over ? b.hand.map((p) => playView(f, p)) : [],
          }
        : null,
    vote:
      M?.k === 'turfvote'
        ? { months: low, cost: rescue(), ok: afford(rescue()), own: S.own }
        : null,
  };
}
/** Keep the offer stable across live ticks and reloads. Old saves receive a live quote until the next round. */
function quote(f: Front, p: Turf.Play) {
  const alerts = S.industry?.last?.carry || 0;
  const evidence = S.sector === 'upi' && alerts && (p === 'serve' || p === 'loud')
    ? `${alerts} open fraud alert${alerts === 1 ? '' : 's'} weakened ${p === 'serve' ? 'settlement support' : 'merchant trust'}.` : '';
  return { cost: fee(f, p), score: Turf.matchup(f.t, f.c, turfStrength(f.c), might(f), p, lift(leader())), evidence };
}
function lockRound(f: Front) {
  const b = f.t.b!;
  b.offers = Object.fromEntries(b.hand.map(p => [p, quote(f, p)]));
}
function offer(f: Front, p: Turf.Play) {
  return f.t.b!.offers?.[p] ?? quote(f, p);
}
function playView(f: Front, p: Turf.Play) {
  const d = Turf.PLAYS[p], b = f.t.b!, last = Turf.lastStand(b), { score, cost } = offer(f, p);
  const rest = p === 'hold', rally = !rest && afford(cost) && Turf.canRally(S.morale + d.morale, b.rallied);
  const pro = [rest ? last ? `+${Turf.HEAD_START} every round next showdown` : `+${Turf.PREP} next round` : d.pro];
  const con = [rest ? last ? 'concede this showdown' : 'concede this round' : d.morale ? `${d.morale} morale` : 'spend the fee even if you lose'];
  return { id: p, ...action(p), cost, ok: afford(cost), pro, con, score, morale: d.morale, hype: Math.round(d.hype * (f.home ? 1 : BRANCH.size)), rally };
}
