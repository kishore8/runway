/*
 * the fight for the city
 *
 * Once the headquarters is finished (level 7) the city around the campus is fought over, district by district. The rules
 * are in ../turf.ts and know nothing about a company; this file reads the company for them (how good it really is at
 * price, service, product and name), rolls the dice from a stream of their own, and applies what they decide to its
 * money, customers, share price and people. core.ts calls it once a month and when the founder answers.
 */
import { M, QUIET, S, setM } from '../state.ts';
import * as Turf from '../turf.ts';
import {
  OUT,
  RIV,
  U,
  burn,
  cap,
  cityHealth,
  cityL,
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

/* One fight: a city, who holds it, and who the company is up against there. At home that is the main rival; every branch
   city has a local one of its own. A branch counts for less than half of what home does, and comes round half as often. */
type Front = { c: string; t: Turf.Turf; home: boolean };
const BRANCH = { size: 0.4, every: 6, office: 3 };
const front = (c: string): Front | null => {
  const t = c === S.city ? S.turf : S.fronts?.[c];
  return t && Turf.has(c) ? { c, t, home: c === S.city } : null;
};
const fronts = () => [S.city, ...Object.keys(S.fronts || {})].map(front).filter(Boolean) as Front[];
const foe = (f: Front): { n: string; str: number } => (f.home ? S.rival : f.t.foe) || { n: 'Your rival', str: 0.3 };
const nameOf = (f: Front, id: string) => Turf.districtOf(f.c, id)?.n || id;
/** How good the company truly is, 0 to 100, at each thing a district can care about. */
export function turfStrength(c = S.city): Turf.Strength {
  const L = lev(),
    mine = L.price * (1 - (L.disc || 0) / 100);
  /* a branch is only as good as the team that is there */
  const local = c === S.city ? 1 : 0.45 + 0.55 * cityHealth(c);
  return {
    service: Math.round(opsNow().h * local),
    product: clamp(Math.round(50 + (mQual() - 1) * 45)),
    price: clamp(Math.round(55 + ((rivalS().price || 1) - mine) * 130)),
    name: clamp(Math.round(S.hype * (0.4 + 0.6 * local))),
  };
}
const might = (f: Front) => clamp((foe(f).str || 0.3) * 100, 0, 100) / 100;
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
  if (Turf.has(S.city) && !S.turf && hqL() >= 7) return begin(S.city);
  if (S.turf) neglected(S.turf);
  for (const f of fronts()) drift(f);
  /* one more city at a time, once home has been fought over for a while */
  if (S.turf && S.turf.wins + S.turf.losses >= 2 && mi - (S.frontAt ?? -99) >= 4) {
    const c = (S.cities || []).find((x: string) => x !== S.city && !front(x) && Turf.has(x) && cityL(x) >= BRANCH.office);
    if (c) begin(c);
  }
  /* never two showdowns in one month: the one that has waited longest goes first, home before a branch */
  const open = fronts();
  if (open.some((f) => f.t.b || f.t.due)) return;
  const next = open.filter((f) => mi >= f.t.at).sort((a, b) => a.t.at - b.t.at || Number(b.home) - Number(a.home))[0];
  if (next) next.t.due = 1;
  for (const f of open)
    if (mi === f.t.at - 1 && f !== next)
      log(`${foe(f).n} will come for ${nameOf(f, f.t.next)}${f.home ? '' : `, ${f.c},`} next month. It starts with ${Turf.MOVES[f.t.plan[0]].a}.`, 'bad');
}
function begin(c: string) {
  const mi = S.mi || 0,
    home = c === S.city;
  let who = S.rival.n;
  if (!home) for (let j = 0; j < 8 && fronts().some((f) => foe(f).n === who); j++) who = RIV();
  const str = home ? S.rival.str || 0.3 : 0.3 + rng() * 0.2,
    t = Turf.open(c, turfStrength(c), str, mi, rng);
  if (home) S.turf = t;
  else {
    t.foe = { n: who, str };
    (S.fronts = S.fronts || {})[c] = t;
    S.frontAt = mi;
  }
  const f = front(c)!;
  log(home ? `Your headquarters is finished. ${who} has noticed: the fight for ${c} begins.` : `${who} rules ${c}, and has noticed your office there. A second fight begins.`, 'good');
  inboxAdd({
    title: `${who} wants ${c}`,
    from: who,
    text: `${home ? 'Nice tower. We can see it from every district we are about to take.' : `We heard you were somebody in ${S.city}. This is ${c}.`} You hold ${Turf.count(t, 'you')} of the eight, we hold ${Turf.count(t, 'rival')}, and nobody owns the rest yet. We start with ${nameOf(f, t.next)}.`,
  });
  celebrate('turf', `The fight for ${c}`, `Eight districts. ${who} wants all of them.`);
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
  for (const c of Turf.month(f.t, f.c, turfStrength(f.c), might(f))) {
    if (c.to === 'rival') hit({ users: -1.5 }, f.home);
    else if (c.to === 'you') hit({ users: 1 }, f.home);
    if (c.to === 'open' || shown++ > (f.home ? 1 : 0)) continue;
    const d = Turf.districtOf(f.c, c.id)!,
      where = f.home ? d.n : `${d.n}, ${f.c},`;
    log(
      c.to === 'you'
        ? `${where} is yours. They wanted ${Turf.FOCUS[d.f]}, and you had it.`
        : `${where} drifted to ${foe(f).n}. They wanted ${Turf.FOCUS[d.f]}, and you did not have it.`,
      c.to === 'you' ? 'good' : 'bad',
    );
  }
  crowned(f);
}
/* every district held: this rival is done, and the next one is better */
function crowned(f: Front) {
  const t = f.t,
    old = foe(f).n;
  if (!Turf.crown(t, f.c, rng)) return false;
  let n = RIV();
  for (let j = 0; j < 8 && fronts().some((x) => foe(x).n === n); j++) n = RIV();
  const str = Math.min(0.95, Math.round((0.35 + 0.1 * t.tier) * 100) / 100);
  if (f.home) S.rival = { n, price: 1, q: Math.min(1.25, Math.round((0.95 + 0.04 * t.tier) * 100) / 100), str };
  else t.foe = { n, str };
  hit({ px: 10, hype: 10, morale: f.home ? 10 : 5 }, f.home);
  stat('crown');
  log(`All of ${f.c} is yours. ${old} has closed its last office here. ${n} has just rented it.`, 'good');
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
  const f = fronts().find((x) => x.t.b) || fronts().find((x) => x.t.due);
  if (!f) return false;
  delete f.t.due;
  /* a showdown that was left open comes back where it stopped */
  f.t.b = f.t.b || Turf.start(f.t, f.c, rng);
  setM({ k: 'turf', mi: S.mi || 0, c: f.c });
  snd('raid');
  return true;
}
const fee = (f: Front, p: Turf.Play) => Turf.price(p, f.t.b?.st, mrr() * (f.home ? 1 : BRANCH.size), S.cash * (f.home ? 1 : BRANCH.size));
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
    if (!(a.id in Turf.STANCES) || (a.id === 'all' && !b.d2)) return 'bad choice';
    b.st = a.id as Turf.Stance;
    if (b.st === 'yield') finish(f);
    return;
  }
  /* i is the round the founder was looking at, so a second tap never plays the next one */
  if (a.i !== b.rounds.length || !b.hand.includes(a.id)) return 'not now';
  const p = a.id as Turf.Play,
    d = Turf.PLAYS[p],
    c = fee(f, p);
  if (!afford(c)) return no('That would leave less than a month of costs in the bank.', 'keep');
  const who = leader(),
    odds = Turf.chance(t, f.c, turfStrength(f.c), might(f), p, lift(who));
  if (c) S.cash -= OUT(c, 'turf', `${nameOf(f, b.d)}: ${d.n.toLowerCase()}`);
  hit({ morale: d.morale, hype: d.hype }, f.home);
  const won = rng() < odds;
  snd(won ? 'ok' : 'bad');
  if (Turf.round(t, p, won, rng)) finish(f);
}
function finish(f: Front) {
  const t = f.t,
    r = foe(f),
    who = leader(),
    o = Turf.settle(t, f.c, S.mi || 0, turfStrength(f.c), rng, f.home ? Turf.EVERY : BRANCH.every)!,
    where = [...o.took, ...o.lost].map((id) => nameOf(f, id)).join(' and ');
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
  crowned(f);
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

/** Everything the screen needs for one city: the map, and the showdown or vote that is open. */
export function turfView(city?: string) {
  if (!S?.turf || S.phase !== 'hq') return null;
  const f = front(M?.k === 'turf' ? M.c || S.city : city && front(city) ? city : S.city);
  if (!f) return null;
  const { t, c } = f,
    s = turfStrength(c),
    r = foe(f).n,
    list = Turf.CITIES[c].map((d) => ({
      ...d,
      share: Math.round(t.d[d.id]),
      side: t.held[d.id],
      wants: Turf.FOCUS[d.f],
      trend: Math.sign(Math.round((Turf.rest(d.f, s, might(f), t.tier) - t.d[d.id]) / 6)),
      next: d.id === t.next,
    })),
    b = t.b,
    who = leader(),
    low = S.turf.low;
  return {
    city: c,
    home: f.home,
    listed: !!S.listed,
    rival: r,
    list,
    you: Turf.count(t, 'you'),
    them: Turf.count(t, 'rival'),
    strength: s,
    in: Math.max(0, t.at - (S.mi || 0)),
    next: nameOf(f, t.next),
    move: t.plan[0] ? Turf.MOVES[t.plan[0]].a : '',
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
            wants: Turf.FOCUS[Turf.districtOf(c, b.d)!.f],
            why: Turf.districtOf(c, b.d)!.why,
            st: b.st,
            no: b.rounds.length,
            rounds: b.rounds.map((x) => ({ ...x, mv: Turf.MOVES[x.mv].a, play: Turf.PLAYS[x.play].n })),
            now: Turf.MOVES[b.mv[b.rounds.length]],
            then: b.mv[b.rounds.length + 1] ? Turf.MOVES[b.mv[b.rounds.length + 1]] : null,
            lead: who ? { n: who.n, id: who.id, role: who.role } : null,
            over: b.over ? { ...b.over, took: b.over.took.map((id) => nameOf(f, id)), lost: b.over.lost.map((id) => nameOf(f, id)) } : null,
            stances: (Object.keys(Turf.STANCES) as Turf.Stance[])
              .filter((id) => id !== 'all' || b.d2)
              .map((id) => ({ id, ...Turf.STANCES[id] })),
            hand: b.st && !b.over ? b.hand.map((p) => playView(f, s, p, who)) : [],
          }
        : null,
    vote:
      M?.k === 'turfvote'
        ? { months: low, cost: rescue(), ok: afford(rescue()), odds: oddsWord(stay()), own: S.own }
        : null,
  };
}
function playView(f: Front, s: Turf.Strength, p: Turf.Play, who: any) {
  const t = f.t,
    d = Turf.PLAYS[p],
    b = t.b!,
    mv = b.mv[b.rounds.length],
    c = fee(f, p),
    seen = Turf.habit(t, p),
    pro: string[] = [],
    con: string[] = [];
  if (p === 'hold') pro.push(Turf.lastStand(b) ? 'costs nothing, and you are stronger in the next showdown' : 'costs nothing, and your next play is much stronger');
  if (d.beats.includes(mv)) pro.push(`made for ${Turf.MOVES[mv].a}`);
  if (d.f && d.f === Turf.districtOf(f.c, b.d)!.f) pro.push('it is what this district cares about');
  if (d.f && s[d.f] >= 65) pro.push(`you are strong here (${s[d.f]} out of 100)`);
  if (d.hype > 0) pro.push('people talk about you');
  if (!pro.length) pro.push('they are not expecting it');
  if (d.weak.includes(mv)) con.push(p === 'hold' ? (Turf.lastStand(b) ? 'you almost certainly lose the showdown' : 'you almost certainly lose this round') : `weak against ${Turf.MOVES[mv].a}`);
  if (d.f && s[d.f] < 45) con.push(`you are weak here (${s[d.f]} out of 100)`);
  if (seen) con.push(seen > 1 ? `they have seen it ${seen} times lately` : 'they have seen it before');
  if (d.morale < 0) con.push('it tires the team');
  if (c) con.push(`costs ${money(c)}`);
  return { id: p, n: d.n, t: d.t, cost: c, ok: afford(c), odds: oddsWord(Turf.chance(t, f.c, s, might(f), p, lift(who))), pro, con };
}
