/*
 * the fight for the city
 *
 * Once the headquarters is finished (level 7) the city around the campus is fought over, district by district. The rules
 * are in ../turf.ts and know nothing about a company; this file reads the company for them (how good it really is at
 * price, service, product and name), rolls the dice from a stream of their own, and applies what they decide to its
 * money, customers, share price and people. core.ts calls it once a month and when the founder answers.
 */
import { S, M, QUIET, setM } from '../state.ts';
import * as Turf from '../turf.ts';
import {
  OUT,
  RIV,
  U,
  burn,
  cap,
  clamp,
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
  oddsWord,
  opsNow,
  rivalS,
  rng,
  snd,
  stat,
} from '../core.ts';
import { celebrate } from './cast.ts';

const nameOf = (id: string) => Turf.districtOf(S.city, id)?.n || id;
/** How good the company truly is, 0 to 100, at each thing a district can care about. */
export function turfStrength(): Turf.Strength {
  const L = lev(),
    mine = L.price * (1 - (L.disc || 0) / 100);
  return {
    service: opsNow().h,
    product: clamp(Math.round(50 + (mQual() - 1) * 45)),
    price: clamp(Math.round(55 + ((rivalS().price || 1) - mine) * 130)),
    name: clamp(Math.round(S.hype)),
  };
}
const might = () => clamp((rivalS().str || 0.3) * 100, 0, 100) / 100;
/** Who stands in front: the teammate who trusts you most. */
function leader() {
  return (S.ppl || [])
    .filter((p: any) => !p.gone && p.role !== 'cofounder' && (p.trust ?? 50) >= 55)
    .sort((a: any, b: any) => (b.trust ?? 50) - (a.trust ?? 50) || (b.xp || 0) - (a.xp || 0))[0];
}
const lift = (p: any) => (p ? Math.min(0.05, ((p.trust ?? 50) - 50) / 1000) : 0);

/* what a result does to the company; every figure is a percentage */
function hit(x: { users?: number; px?: number; hype?: number; morale?: number }) {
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
  if (QUIET || !S.clim || S.phase !== 'hq' || !Turf.has(S.city) || !S.rival?.n) return;
  const mi = S.mi || 0,
    r = S.rival;
  if (!S.turf) {
    if (hqL() < 7) return;
    const t = (S.turf = Turf.open(S.city, turfStrength(), might(), mi, rng));
    log(`Your headquarters is finished. ${r.n} has noticed: the fight for ${S.city} begins.`, 'good');
    inboxAdd({
      title: `${r.n} wants ${S.city}`,
      from: r.n,
      text: `Nice tower. We can see it from every district we are about to take. You hold ${Turf.count(t, 'you')} of the eight, we hold ${Turf.count(t, 'rival')}, and nobody owns the rest yet. We start with ${nameOf(t.next)}.`,
    });
    celebrate('turf', `The fight for ${S.city}`, `Eight districts. ${r.n} wants all of them.`);
    return;
  }
  const t: Turf.Turf = S.turf,
    s = turfStrength(),
    bad = Turf.neglect(t, s.service);
  if (bad) {
    hit({ users: bad.users, px: bad.px });
    log(
      `Service closed the month at ${s.service} out of 100. ${pct(bad.users)} of your ${U()} left${S.listed ? ` and the share price fell ${pct(bad.px)}` : ''}.${t.low > 1 ? ` It has been this bad for ${t.low} months.` : ''}`,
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
  let shown = 0;
  for (const c of Turf.month(t, S.city, s, might())) {
    if (c.to === 'rival') hit({ users: -1.5 });
    else if (c.to === 'you') hit({ users: 1 });
    if (c.to === 'open' || shown++ > 1) continue;
    const d = Turf.districtOf(S.city, c.id)!;
    log(
      c.to === 'you'
        ? `${d.n} is yours. They wanted ${Turf.FOCUS[d.f]}, and you had it.`
        : `${d.n} drifted to ${r.n}. They wanted ${Turf.FOCUS[d.f]}, and you did not have it.`,
      c.to === 'you' ? 'good' : 'bad',
    );
  }
  crowned(t);
  if (t.b) return;
  if (mi >= t.at) t.due = 1;
  else if (mi === t.at - 1)
    log(`${r.n} will come for ${nameOf(t.next)} next month. It starts with ${Turf.MOVES[t.plan[0]].a}.`, 'bad');
}
/* every district held: this rival is done, and the next one is better */
function crowned(t: Turf.Turf) {
  const old = S.rival.n;
  if (!Turf.crown(t, S.city, rng)) return false;
  let n = RIV();
  for (let j = 0; j < 8 && n === old; j++) n = RIV();
  S.rival = {
    n,
    price: 1,
    q: Math.min(1.25, Math.round((0.95 + 0.04 * t.tier) * 100) / 100),
    str: Math.min(0.95, Math.round((0.35 + 0.1 * t.tier) * 100) / 100),
  };
  hit({ px: 10, hype: 10, morale: 10 });
  stat('crown');
  log(`All of ${S.city} is yours. ${old} has closed its last office here. ${n} has just rented it.`, 'good');
  news('hq', `${S.co} drove ${old} out of ${S.city}`);
  celebrate('turf', `${S.city} is yours`, `${old} is gone. ${n} is stronger, and already here.`);
  if (t.b?.over) t.b.over.crown = n;
  return true;
}
/** Opens what is waiting, when nothing else is on screen. Returns true when it did. */
export function turfOpen__() {
  const t: Turf.Turf | undefined = S.turf;
  if (M || QUIET || !t || S.phase !== 'hq') return false;
  if (t.vote) {
    delete t.vote;
    setM({ k: 'turfvote', mi: S.mi || 0 });
    snd('bad');
    return true;
  }
  if (!t.due && !t.b) return false;
  delete t.due;
  /* a showdown that was left open comes back where it stopped */
  t.b = t.b || Turf.start(t, S.city, rng);
  setM({ k: 'turf', mi: S.mi || 0 });
  snd('raid');
  return true;
}
const fee = (p: Turf.Play) => Turf.price(p, S.turf.b?.st, mrr(), S.cash);
const afford = (c: number) => c <= 0 || S.cash - c >= Math.max(0, burn());

export function turfAct__(a: any) {
  if (M?.k === 'turfvote') return voteAct(a);
  const t: Turf.Turf = S.turf,
    b = t?.b;
  if (!b || M?.k !== 'turf') return 'not now';
  if (b.over) {
    if (a.id !== 'done') return 'not now';
    t.b = null;
    setM(null);
    return;
  }
  if (!b.st) {
    if (!(a.id in Turf.STANCES) || (a.id === 'all' && !b.d2)) return 'bad choice';
    b.st = a.id as Turf.Stance;
    if (b.st === 'yield') finish(t);
    return;
  }
  /* i is the round the founder was looking at, so a second tap never plays the next one */
  if (a.i !== b.rounds.length || !b.hand.includes(a.id)) return 'not now';
  const p = a.id as Turf.Play,
    d = Turf.PLAYS[p],
    c = fee(p);
  if (!afford(c)) return no('That would leave less than a month of costs in the bank.', 'keep');
  const who = leader(),
    odds = Turf.chance(t, S.city, turfStrength(), might(), p, lift(who));
  if (c) S.cash -= OUT(c, 'turf', `${nameOf(b.d)}: ${d.n.toLowerCase()}`);
  hit({ morale: d.morale, hype: d.hype });
  const won = rng() < odds;
  snd(won ? 'ok' : 'bad');
  if (Turf.round(t, p, won, rng)) finish(t);
}
function finish(t: Turf.Turf) {
  const r = S.rival,
    who = leader(),
    o = Turf.settle(t, S.city, S.mi || 0, turfStrength(), rng)!,
    where = [...o.took, ...o.lost].map(nameOf).join(' and ');
  hit({ users: o.users, px: o.px, hype: o.hype });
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
  crowned(t);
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
  } else if (rng() < stay()) {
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

/** Everything the screen needs: the map, and the showdown or vote that is open. */
export function turfView() {
  const t: Turf.Turf | undefined = S?.turf;
  if (!t || S.phase !== 'hq' || !Turf.has(S.city)) return null;
  const s = turfStrength(),
    r = S.rival?.n || 'Your rival',
    list = Turf.CITIES[S.city].map((d) => ({
      ...d,
      share: Math.round(t.d[d.id]),
      side: t.held[d.id],
      wants: Turf.FOCUS[d.f],
      trend: Math.sign(Math.round((Turf.rest(d.f, s, might(), t.tier) - t.d[d.id]) / 6)),
      next: d.id === t.next,
    })),
    b = t.b,
    who = leader();
  return {
    city: S.city,
    listed: !!S.listed,
    rival: r,
    list,
    you: Turf.count(t, 'you'),
    them: Turf.count(t, 'rival'),
    strength: s,
    in: Math.max(0, t.at - (S.mi || 0)),
    next: nameOf(t.next),
    move: t.plan[0] ? Turf.MOVES[t.plan[0]].a : '',
    tier: t.tier,
    row: t.row,
    beat: Math.min(Turf.BEAT, t.beat),
    need: Turf.BEAT,
    crowns: t.crowns,
    low: t.low,
    voteIn: t.low > 0 && t.low < Turf.VOTE ? Turf.VOTE - t.low : 0,
    battle:
      b && M?.k === 'turf'
        ? {
            at: nameOf(b.d),
            second: b.d2 ? nameOf(b.d2) : '',
            wants: Turf.FOCUS[Turf.districtOf(S.city, b.d)!.f],
            why: Turf.districtOf(S.city, b.d)!.why,
            st: b.st,
            no: b.rounds.length,
            rounds: b.rounds.map((x) => ({ ...x, mv: Turf.MOVES[x.mv].a, play: Turf.PLAYS[x.play].n })),
            now: Turf.MOVES[b.mv[b.rounds.length]],
            then: b.mv[b.rounds.length + 1] ? Turf.MOVES[b.mv[b.rounds.length + 1]] : null,
            lead: who ? { n: who.n, id: who.id, role: who.role } : null,
            over: b.over ? { ...b.over, took: b.over.took.map(nameOf), lost: b.over.lost.map(nameOf) } : null,
            stances: (Object.keys(Turf.STANCES) as Turf.Stance[])
              .filter((id) => id !== 'all' || b.d2)
              .map((id) => ({ id, ...Turf.STANCES[id] })),
            hand: b.st && !b.over ? b.hand.map((p) => playView(t, s, p, who)) : [],
          }
        : null,
    vote:
      M?.k === 'turfvote'
        ? { months: t.low, cost: rescue(), ok: afford(rescue()), odds: oddsWord(stay()), own: S.own }
        : null,
  };
}
function playView(t: Turf.Turf, s: Turf.Strength, p: Turf.Play, who: any) {
  const d = Turf.PLAYS[p],
    b = t.b!,
    mv = b.mv[b.rounds.length],
    c = fee(p),
    seen = Turf.habit(t, p),
    pro: string[] = [],
    con: string[] = [];
  if (p === 'hold') pro.push(Turf.lastStand(b) ? 'costs nothing, and you are stronger in the next showdown' : 'costs nothing, and your next play is much stronger');
  if (d.beats.includes(mv)) pro.push(`made for ${Turf.MOVES[mv].a}`);
  if (d.f && d.f === Turf.districtOf(S.city, b.d)!.f) pro.push('it is what this district cares about');
  if (d.f && s[d.f] >= 65) pro.push(`you are strong here (${s[d.f]} out of 100)`);
  if (d.hype > 0) pro.push('people talk about you');
  if (!pro.length) pro.push('they are not expecting it');
  if (d.weak.includes(mv)) con.push(p === 'hold' ? (Turf.lastStand(b) ? 'you almost certainly lose the showdown' : 'you almost certainly lose this round') : `weak against ${Turf.MOVES[mv].a}`);
  if (d.f && s[d.f] < 45) con.push(`you are weak here (${s[d.f]} out of 100)`);
  if (seen) con.push(seen > 1 ? `they have seen it ${seen} times lately` : 'they have seen it before');
  if (d.morale < 0) con.push('it tires the team');
  if (c) con.push(`costs ${money(c)}`);
  return { id: p, n: d.n, t: d.t, cost: c, ok: afford(c), odds: oddsWord(Turf.chance(t, S.city, s, might(), p, lift(who))), pro, con };
}
