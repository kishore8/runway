import { marketNamed, marketStrength, marketFor, online, rivalMove, tactic, exposure } from '../markets.ts';
const garagePlay = (p: Play) => tactic(S.sector,p,R.GARAGE[p]);
const openingMove = (mv: keyof typeof MOVES) => rivalMove(S.sector,mv,MOVES[mv]);
const weight = (n:number) => Math.round(n*exposure(S.sector)*100)/100;
/*
 * The race to the campus, inside a company. The rules and the words are in ../race.ts; this file reads how far the
 * company has come, rolls the dice from a stream of their own, and pays for the plays. core.ts calls raceMonth when a
 * garage month has been worked out, raceAnswer when the founder ends it, and raceHome on the day the campus opens.
 */
import { M, S, setM } from '../state.ts';
import * as R from '../race.ts';
import * as Home from '../home-ground.ts';
import { CITIES, MOVES, PLAYS, districtOf, has, order, receipt, type Play } from '../turf.ts';
import { GOALS, OUT, U, burn, clamp, climH, emit, log, mQual, mom, money, mrr, news, opsNow, rng, snd, stat, toast } from '../core.ts';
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
  if (!S.clim || S.phase !== 'garage') return;
  streets();
  if (!S.rival?.n) return;
  if (!S.race) {
    if (!S.flags?.rivalMet || (S.mi || 0) < R.FROM || you() >= 85) return;
    S.race = R.begin(S.mi || 0, you(), rng);
    if (S.home) Home.met(S.home);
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
const named = (id: string) => marketNamed(S.sector, S.city, id);
/** Won, lost or nobody's, in words that fit what is fought over: a district is yours, in a customer group you lead. */
const nowYours = (id: string) => (online(S.sector) ? `You lead in ${named(id)}` : `${named(id)} is yours`);
const nowTheirs = (id: string) => (online(S.sector) ? `${S.rival.n} leads in ${named(id)} now.` : `${S.rival.n} holds ${named(id)} now.`);
const nobodys = (id: string) => (online(S.sector) ? `Nobody leads in ${named(id)} any more.` : `Nobody holds ${named(id)} any more.`);
/** The district outside the door (../home-ground.ts): it fills up by itself until the rival wants it too, and pays every month. */
function streets() {
  if (!has(S.city)) return;
  if (!S.home) {
    /* a garage that is already in its race when this arrives begins level with the rival, not behind it */
    S.home = Home.open((S.homeAt = campusAt(S.city)!.id));
    if (S.race) Home.met(S.home);
  }
  if (!S.race) {
    const was = S.home.l[S.home.at].side;
    Home.alone(S.home, mom() || 0);
    if (was !== 'you' && S.home.l[S.home.at].side === 'you') log(`${nowYours(S.home.l[S.home.at].id)}. Nobody there remembers who they used before.`, 'good');
  }
  const p = weight(Home.pull(S.home));
  if (p) S.users = Math.max(1, Math.round(S.users * (1 + p / 100)));
}
/** What the month's answer did to the streets, once the race has worked it out. */
function contest(won: boolean | null) {
  if (!S.home) return;
  Home.fought(S.home, won, order(S.city, campusIn(S.city)).map((d) => d.id));
  const l = S.home.last;
  if (l?.to) log(l.to === 'you' ? `${nowYours(l.id)}.${l.opened ? ` ${S.rival.n} is already in ${named(l.opened)}.` : ''}` : l.to === 'rival' ? nowTheirs(l.id) : nobodys(l.id), l.to === 'you' ? 'good' : 'bad');
  if (l?.to === 'you') celebrate('turf', nowYours(l.id), `+${weight(Home.PAYS)}% ${U().toLowerCase()} every month you ${online(S.sector) ? 'lead there' : 'hold it'}.`);
}
/** The district the campus stands in: the one the founder began in, and in a branch city the first on its list. A company from
    before this was kept began in the first as well. Null in a city with no districts of its own. */
export function campusAt(c: string) {
  const l = has(c) ? CITIES[c] : null;
  return l ? ((c === S.city && l.find((d) => d.id === (S.homeAt || S.home?.l[0]?.id))) || l[0]) : null;
}
export const campusIn = (c: string) => (has(c) ? CITIES[c].indexOf(campusAt(c)!) : -1);
/** Three places to begin, no two wanting the same thing, before the first door opens. Another company in the same city is
    offered others. Null in a city without districts of its own. Drawn from climH, which the page and the server both have:
    the page never gets the seed (publicState), so drawing from the seed showed one list and saved from another. */
export function areasNow(): { id: string; n: string; at: string; line: string }[] | null {
  if (!has(S.city)) return null;
  const l = CITIES[S.city], h = climH('area|' + S.city), wants = ['price', 'service', 'product', 'name'] as const, out = wants.filter((_, i) => i !== h % 4);
  return out
    .map((f, i) => { const two = l.filter((d) => d.f === f); return two[(h >>> (4 + i)) % two.length]; })
    .sort((a, b) => l.indexOf(a) - l.indexOf(b))
    .map((d) => ({ id: d.id, n: named(d.id), at: d.n, line: online(S.sector) ? GROUP[d.f] : d.why }));
}
/** What a group of customers is like, for a business that has no streets. */
const GROUP = {
  price: 'They have a spreadsheet of what everybody charges, and you are a row in it.',
  service: 'Somebody let them down last year. They can tell you the date.',
  product: 'They will find the one thing that does not work, in the first five minutes.',
  name: 'They use what the people they look up to use.',
};
export function areaAct(a: any) {
  const l = areasNow();
  if (!l || S.homeAt || S.home || !S.workplace || S.workplace.site != null || !Number.isInteger(a.i) || !l[a.i]) return 'not now';
  S.homeAt = l[a.i].id;
}
/** For the page and the map: the same shape as a district in the fight later on. Null in a city without one. */
export function homeView() {
  if (S?.phase !== 'garage' || !S.home || !has(S.city)) return null;
  const h: Home.Home = S.home, on = !!S.race;
  return {
    city: S.city, online: online(S.sector), rival: on ? S.rival?.n || '' : '', at: named(h.l[h.at].id), wants: '', pull: weight(Home.pull(h)), pays: weight(Home.PAYS), takes: weight(Home.TAKES), you: Home.count(h, 'you'),
    last: h.last ? { n: named(h.last.id), to: h.last.to || '', opened: h.last.opened ? named(h.last.opened) : '' } : null,
    list: CITIES[S.city].map((d, i) => {
      const x = h.l.find((y) => y.id === d.id);
      return { id: d.id, n: named(d.id), why: 'Competing for ' + marketFor(S.sector).audience + '.', in: !!x, side: x?.side || 'none', mine: Math.round(x?.you || 0), theirs: Math.round(x?.them || 0), share: x ? (x.them ? Math.round((x.you / Math.max(1, x.you + x.them)) * 100) : Math.round(x.you)) : 0, next: !!x && on && h.l[h.at] === x, i };
    }),
  };
}
/** The same close is shown on the receipt and settled once on Next. */
function garageReview(r: R.Race) {
  const rep = S.out.rep;
  const net = (rep.nu || 0) - (rep.churn || 0);
  const pressure = ({ cut: 'price', blitz: 'name', doubt: 'product', poach: 'service' } as const)[r.mv[0]];
  const market = marketFor(S.sector);
  const local = S.home && districtOf(S.city, S.home.l[S.home.at].id);
  const priority: typeof pressure = local && market.exposure >= .6 ? local.f : 'service';
  const strength = marketStrength(S, {
    price: fit('match'), service: fit('serve'), product: fit('build'), name: fit('loud'),
  });
  const growth = Math.max(-15, Math.min(15, net * 100 / Math.max(10, S.users - net)));
  const score = strength[pressure] * .45 + strength[priority] * .3 + strength.product * .25 + growth;
  // An established lead draws a stronger response. A flat customer base cannot win new territory.
  const bar = 55 + Math.min(12, r.row * 3) + Math.round((S.rival.str || 0) * 5);
  const won = net > 0 && strength.service >= 30 && score >= bar;
  const facts = [...new Set([pressure, priority, 'product' as const, 'service' as const])]
    .map(k => market.focus[k] + ' ' + Math.round(strength[k]) + '/100').join(' · ');
  return { won, text: S.rival.n + ' ran ' + openingMove(r.mv[0]).a + '. ' +
    (won ? 'You gained ground' : 'They gained ground') + ' with ' + market.audience + '. Net ' + U().toLowerCase() +
    ' ' + (net > 0 ? '+' : '') + net + '. ' + facts + '.' };
}

/** Older clients can still submit their offered tactic. */
export function raceAnswer(id: any) {
  if (!racing()) return;
  const r: R.Race = S.race;
  /* a month that passes without an answer has no result to show, so the one before it is not told twice */
  delete r.last;
  if (id == null && S.out.rep && S.rival?.n) {
    const review = garageReview(r);
    R.answer(r, null, review.won, rng);
    contest(review.won);
    if (review.won) stat('raceWin');
    log(review.text, review.won ? 'good' : 'bad');
    return;
  }
  if (!r.hand.includes(id)) return;
  const p = id as Play,
    g = {...R.GARAGE[p], ...garagePlay(p)},
    c = cost(p),
    mv = r.mv[0];
  if (c && S.cash < c) return;
  const { score, street } = plan(r, p), won = score.won;
  if (c) S.cash -= OUT(c, 'event', g.n);
  const o = R.answer(r, p, won, rng);
  const told = (S.race as R.Race).last;
  if (told) told.why = (p === 'hold' ? 'You rested.' : receipt(score, mv, false, openingMove(mv).n)) + (street ? ' ' + street + '.' : '');
  S.morale = clamp(S.morale + g.morale);
  S.hype = clamp(S.hype + (p === 'loud' ? (won ? g.hype : -g.hype) : 0));
  if (o.users) S.users = Math.max(1, Math.round(S.users * (1 + o.users / 100)));
  contest(p === 'hold' ? null : won);
  if (won) stat('raceWin');
  const line = p === 'hold' ? `You took a breath, and ${S.rival.n} had the month to themselves.` : won ? `${g.n} worked against ${openingMove(mv).a}. ${o.roll ? `That is ${r.row} in a row: you are on a roll. ` : ''}+${o.users}% ${U().toLowerCase()}.` : `${g.n} did not hold off ${openingMove(mv).a}. ${o.users}% ${U().toLowerCase()}.`;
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
/** Project both sides with the very same street rules as contest(), including clamping and transfers. */
function plan(r: R.Race, p: Play) {
  const home: Home.Home | undefined = S.home, current = home?.l[home.at];
  const district = current && districtOf(S.city, current.id);
  const score = R.matchup(r, p, fit(p), district?.f);
  if (!home || !district || !current) return { score, street: '', district };
  const copy = { at: home.at, l: home.l.map(s => ({ ...s })) }, next = copy.l[home.at];
  Home.fought(copy, p === 'hold' ? null : score.won, CITIES[S.city].map(d => d.id));
  const street = `${named(district.id)} · you ${current.you}→${next.you}% · rival ${current.them}→${next.them}%`;
  return { score, street, district };
}
/** For the screen: null when there is no race, or the month is not over. */
export function raceView() {
  if (!racing() || !S.rival?.n) return null;
  const r: R.Race = S.race;
  return {
    rival: S.rival.n, founder: S.rival.opening?.name || '', face: S.rival.opening?.face || '',
    you: you(), them: Math.round(r.them), arrived: r.first === 'them', row: r.row, roll: R.ROLL, last: r.last ? { ...r.last, mv: openingMove(r.last.mv).a, play: garagePlay(r.last.play).n } : null, isNew: (S.mi || 0) === r.at,
    review: S.out.rep ? garageReview(r).text : '',
    market: marketFor(S.sector), district: S.home ? { ...districtOf(S.city, S.home.l[S.home.at].id)!, n: named(S.home.l[S.home.at].id) } : undefined, now: openingMove(r.mv[0]), then: openingMove(r.mv[1]).n,
    hand: r.hand.map((p) => {
      const g = R.GARAGE[p], c = cost(p), { score, street } = plan(r, p);
      const users = R.gain(r, p, score.won);
      return { id: p, ...garagePlay(p), cost: c, ok: !c || S.cash >= c, pro: [g.pro], con: [g.con],
        score, street, users, morale: clamp(S.morale + g.morale) - S.morale, hype: clamp(S.hype + (score.won ? g.hype : -g.hype)) - S.hype };
    }),
  };
}
