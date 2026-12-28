/*
 * The fight for the city: what there is to do once the headquarters is finished.
 *
 * The city is split into eight districts. The first ones are fought over in the garage (home-ground.ts). Two or three are in
 * play from the month the campus opens, and every headquarters level brings in more, until it is all eight at level 7. Every
 * one is held by the founder, held by the rival, or contested. Each district cares most about one thing (price, service,
 * product or name), so the way the company is run every month decides which ones drift away.
 * Every three months the rival comes for one of them, and says a month ahead which one and how.
 *
 * A showdown is three rounds. The rival shows this round's move and the next one. The founder answers with one of three
 * plays: each is strong against some moves and weak against others, costs something real, leans on how good the company
 * truly is at that thing, and is worth less each time it is repeated. How much is at stake is chosen before the first round.
 *
 * Holding all eight beats the rival for good, and a stronger one arrives. There is no last level.
 *
 * Pure rules: core.ts passes plain values in, applies money and customers, and rolls the dice.
 */
import { CITIES } from './turf-cities.ts';
export type Focus = 'price' | 'service' | 'product' | 'name';
export type Strength = Record<Focus, number>;
export type District = { id: string; n: string; f: Focus; why: string };
export type Move = 'cut' | 'poach' | 'blitz' | 'doubt';
export type Play = 'match' | 'serve' | 'loud' | 'build' | 'hold';
export type Stance = 'line' | 'all' | 'yield';
export type Side = 'you' | 'open' | 'rival';
export type Round = { mv: Move; play: Play; won: boolean; /** what it taught (lesson) */ why?: string };
export type Battle = {
  /** the district fought over, and a second one that falls to the winner when everything is staked */
  d: string; d2?: string;
  st?: Stance;
  /** the rival's three moves. Only this round's and the next are ever shown to the browser */
  mv: Move[];
  /** the founder's options this round */
  hand: Play[];
  rounds: Round[];
  /** strength saved by holding back, for the next round only */
  charge: number;
  /** The live clock must not move the goalposts while a player is reading a round. */
  offers?: Partial<Record<Play, { score: Score; cost: number }>>;
  rallied?: true;
  /** a head start in every round, from a district given up last time */
  edge: number;
  over?: { won: boolean; took: string[]; lost: string[]; users: number; px: number; hype: number; crown?: string };
};
export type Turf = {
  /** how many districts are in play so far, clockwise from the east; all eight when it is not there */
  n?: number;
  /** each district: 0 is all theirs, 100 is all yours */
  d: Record<string, number>;
  /** who holds each one. Not simply read off the number: a district that is held has to slip a good way before it is lost */
  held: Record<string, Side>;
  /** the month the next showdown comes, and where */
  at: number; next: string; plan: Move[];
  /** showdowns won against this rival: nobody is driven out of a city by luck */
  beat: number;
  tier: number; row: number; wins: number; losses: number; crowns: number;
  /** what was played lately, newest last: the rival prepares for a habit */
  used: Play[];
  /** months in a row with service on its knees */
  low: number;
  /** a district was given up to get ready for the next showdown */
  ready?: 1;
  due?: 1; vote?: 1; b?: Battle | null;
  /** a branch city: who is fighting for it there. At home it is the company's main rival */
  foe?: { n: string; str: number; real?: unknown };
  /** the showdown (its month) the last founder move was made for: one each */
  fm?: number;
  /** new money raised for one reason: plays are free in the next showdown */
  chest?: 1;
  /** peace until this month: nothing drifts and nobody comes */
  peace?: number;
};

export { CITIES };
export const FOCUS: Record<Focus, string> = { price: 'price', service: 'service', product: 'a better product', name: 'a big name' };
/** How dangerous the rival is, 0 to 1: one number, or one for each thing a district can care about. */
export type Might = number | ((f: Focus) => number);
const at = (m: Might, f: Focus) => (typeof m === 'number' ? m : m(f));
export const HOLD = 60, LOSE = 40, SLIP = 6, EVERY = 3, ROUNDS = 3, BEAT = 3;
export const MOVES: Record<Move, { n: string; /** in the middle of a sentence */ a: string; t: string }> = {
  cut: { n: 'Price war', a: 'a price war', t: 'They sell below cost on every street.' },
  poach: { n: 'Poaching', a: 'poaching', t: 'Their people sit with your best customers and offer them a deal.' },
  blitz: { n: 'Ad blitz', a: 'an ad blitz', t: 'Every bus, wall and phone says their name.' },
  doubt: { n: 'Whispers', a: 'whispers', t: 'They tell everyone about the day you let a customer down.' },
};
type PlayDef = { n: string; f: Focus | null; beats: Move[]; weak: Move[]; /** share of a month's revenue */ cost: number; morale: number; hype: number; t: string; /** what it is good for, whatever they do */ pro: string };
export const PLAYS: Record<Play, PlayDef> = {
  match: { n: 'Beat their price', f: 'price', beats: ['cut'], weak: ['doubt'], cost: 0.1, morale: 0, hype: 0, t: 'You match every offer, street by street.', pro: 'nobody leaves you over money' },
  serve: { n: 'Put your best people at every counter', f: 'service', beats: ['doubt', 'poach'], weak: ['blitz'], cost: 0.02, morale: -5, hype: 0, t: 'Your own team stands behind the counter until closing.', pro: 'people remember who looked after them' },
  loud: { n: 'Take over the neighbourhood', f: 'name', beats: ['blitz'], weak: ['poach'], cost: 0.08, morale: 0, hype: 2, t: 'For one weekend the whole place is your colour.', pro: 'people talk about you' },
  build: { n: 'Launch what they cannot copy', f: 'product', beats: ['cut', 'poach'], weak: ['blitz'], cost: 0.05, morale: -3, hype: 0, t: 'The thing you were saving for next year ships tonight.', pro: 'something nobody else can sell' },
  hold: { n: 'Hold back and get ready', f: null, beats: [], weak: ['cut', 'poach', 'blitz', 'doubt'], cost: 0, morale: 0, hype: -1, t: 'You let them have the day and count what they spent.', pro: 'costs nothing, and your next play is much stronger' },
};
export const STANCES: Record<Stance, { n: string; pro: string; con: string }> = {
  line: { n: 'Defend it', pro: 'win and the district is yours', con: 'lose and it goes to them, with its customers' },
  all: { n: 'Go all in', pro: 'win and you take a second district too', con: 'plays cost twice as much, and a loss costs you two districts' },
  yield: { n: 'Give it up', pro: 'no fight and nothing spent, and you are stronger in the next one', con: 'the district goes to them today' },
};

const clamp = (v: number, a = 0, b = 100) => Math.max(a, Math.min(b, v));
export const has = (city: string) => !!CITIES[city];
export const sideOf = (share: number): Side => (share >= HOLD ? 'you' : share <= LOSE ? 'rival' : 'open');
export const districtOf = (city: string, id: string) => (CITIES[city] || []).find((x) => x.id === id);
/** How much of the city is in play at each headquarters level. */
export const OPENS: Record<number, number> = { 1: 2, 2: 3, 3: 4, 4: 5, 5: 6, 6: 7, 7: 8 };
export const opensAt = (i: number) => Number(Object.keys(OPENS).find((l) => OPENS[+l] > i) || 7);
export const inPlay = (t: Turf, city: string) => (CITIES[city] || []).slice(0, t.n ?? 8);
export const full = (t: Turf | null | undefined) => !!t && (t.n ?? 8) >= 8;
/** A bigger headquarters brings new districts into the fight. Returns the new ones. */
export function grow(t: Turf, city: string, n: number, s: Strength, rival: Might, roll: () => number): District[] {
  const was = t.n ?? 8, more = CITIES[city].slice(was, n);
  if (n <= was) return [];
  t.n = n;
  more.forEach((x, i) => put(t, x.id, first(x, i, s, rival, roll)));
  return more;
}
const first = (x: District, i: number, s: Strength, rival: Might, roll: () => number) => Math.round(clamp(rest(x.f, s, rival, 1) * 0.5 + 25 + (i % 2 ? 6 : -6) + (roll() - 0.5) * 12, 22, 78));
export const count = (t: Turf, s: Side) => Object.values(t.held).filter((v) => v === s).length;
/** Taken at 60 (or 40), lost again only 6 points back, so nothing flickers on the line. */
const keepSide = (was: Side, v: number): Side => (was === 'you' && v > HOLD - SLIP ? 'you' : was === 'rival' && v < LOSE + SLIP ? 'rival' : sideOf(v));
const put = (t: Turf, id: string, v: number) => { t.d[id] = v; t.held[id] = sideOf(v); };
/** Which district a point on the city map is in: eight slices, clockwise from the east. */
export const slice = (x: number, z: number) => ((Math.round(Math.atan2(z, x) / (Math.PI / 4)) % 8) + 8) % 8;

/** Where a district settles if nothing changes: mostly the thing it cares about, a little of everything else. */
export function rest(f: Focus, s: Strength, rival: Might, tier: number): number {
  const all = (s.price + s.service + s.product + s.name) / 4;
  return clamp(8 + s[f] * 0.72 + all * 0.32 - at(rival, f) * 22 - (Math.min(8, tier) - 1) * 5);
}
export function open(city: string, s: Strength, rival: Might, mi: number, roll: () => number, likes: Move[] = [], n = 8, had: Record<string, number> = {}): Turf {
  const t: Turf = { d: {}, held: {}, at: mi + 2, next: '', plan: [], tier: 1, beat: 0, row: 0, wins: 0, losses: 0, crowns: 0, used: [], low: 0, ...(n < 8 ? { n } : {}) };
  /* the first map is a real contest whatever the company is like: nobody starts with the city won, or lost */
  /* the streets of the garage come along as they were (home-ground.ts) */
  inPlay(t, city).forEach((x, i) => put(t, x.id, had[x.id] ?? first(x, i, s, rival, roll)));
  aim(t, city, s, roll, likes);
  return t;
}
/** Where they come next: a district worth fighting for, usually the one the company is weakest in. Never the same one twice running. */
export function aim(t: Turf, city: string, s: Strength, roll: () => number, likes: Move[] = []) {
  const last = t.next,
    list = inPlay(t, city).filter((x) => x.id !== last && t.held[x.id] !== 'rival').map((x) => ({ x, w: 130 - s[x.f] + (t.held[x.id] === 'you' ? 25 : 0) })),
    pool = list.length ? list : inPlay(t, city).filter((x) => x.id !== last).map((x) => ({ x, w: 50 }));
  let r = roll() * pool.reduce((a, b) => a + b.w, 0);
  t.next = (pool.find((p) => (r -= p.w) <= 0) || pool[pool.length - 1]).x.id;
  const ks = Object.keys(MOVES) as Move[];
  t.plan = [];
  for (let i = 0; i < ROUNDS; i++) {
    /* a copy of a real founder opens the way that founder plays, about half the time: worth knowing, never certain */
    const free = ks.filter((k) => k !== t.plan[i - 1]), theirs = free.filter((k) => likes.slice(0, 2).includes(k)), pool2 = theirs.length && roll() < 0.5 ? theirs : free;
    t.plan.push(pool2[Math.floor(roll() * pool2.length)]);
  }
}
/** A month passes: districts drift toward where the company deserves them to be. Returns the ones that changed hands. */
export function month(t: Turf, city: string, s: Strength, rival: Might): { id: string; from: Side; to: Side }[] {
  const out: { id: string; from: Side; to: Side }[] = [];
  for (const x of inPlay(t, city)) {
    const a = t.d[x.id], b = Math.round((a + (rest(x.f, s, rival, t.tier) - a) * 0.12) * 10) / 10, from = t.held[x.id], to = keepSide(from, b);
    t.d[x.id] = b;
    t.held[x.id] = to;
    if (from !== to) out.push({ id: x.id, from, to });
  }
  return out;
}
/** Customers leaving, as a multiplier: a city that is mostly theirs pulls yours away, one that is mostly yours keeps them. */
export const pull = (t: Turf | null | undefined, branches: Turf[] = []) => {
  const one = (x: Turf) => count(x, 'rival') * 0.07 - count(x, 'you') * 0.025;
  /* all the branch cities together weigh as much as half the home city */
  return 1 + (t ? one(t) : 0) + (branches.length ? (branches.reduce((a, x) => a + one(x), 0) / branches.length) * 0.5 : 0);
};

/** What the map is worth: every district you hold adds this share to your sales, and every one the rival holds takes a smaller one away. */
export const PAYS = 0.05, TAKES = 0.02;
/** Sales, as a multiplier. All the branch cities together weigh as much as half the home city. */
export const earn = (t: Turf | null | undefined, branches: Turf[] = []) => {
  const one = (x: Turf) => count(x, 'you') * PAYS - count(x, 'rival') * TAKES;
  return 1 + (t ? one(t) : 0) + (branches.length ? (branches.reduce((a, x) => a + one(x), 0) / branches.length) * 0.5 : 0);
};

/* The first version of Bengaluru was live with shorter ids. A company saved then keeps every district it holds. */
const WAS: Record<string, string> = { koramang: 'koramangal', ecity: 'electronic', rajajinag: 'rajajinaga', mallesh: 'malleshwar', indira: 'indiranaga' };
export function heal(t: Turf | null | undefined) {
  if (!t?.d || !Object.keys(t.d).some((id) => WAS[id])) return;
  const to = (id: string) => WAS[id] || id;
  const keys = <T>(o: Record<string, T>) => Object.fromEntries(Object.entries(o).map(([id, v]) => [to(id), v])) as Record<string, T>;
  t.d = keys(t.d);
  t.held = keys(t.held);
  t.next = to(t.next);
  if (!t.b) return;
  t.b.d = to(t.b.d);
  if (t.b.d2) t.b.d2 = to(t.b.d2);
  if (t.b.over) { t.b.over.took = t.b.over.took.map(to); t.b.over.lost = t.b.over.lost.map(to); }
}

/* ---- a showdown ---- */
/** Three plays: always the free one, always one that answers what is coming, and one more. */
export function deal(b: Battle, roll: () => number): Play[] {
  const mv = b.mv[b.rounds.length], paid: Play[] = ['match', 'serve', 'loud', 'build'],
    good = paid.filter((p) => PLAYS[p].beats.includes(mv)), a = good[Math.floor(roll() * good.length)], rest2 = paid.filter((p) => p !== a),
    c = rest2[Math.floor(roll() * rest2.length)];
  return roll() < 0.5 ? [a, c, 'hold'] : [c, a, 'hold'];
}
/** The same three choices when the district is not yours to defend. */
export const NOT_YOURS: Partial<Record<Stance, Partial<{ n: string; pro: string; con: string }>>> = { line: { n: 'Fight for it' }, yield: { n: 'Let them have it' } };
/** How many districts the rival has opened by itself: one more every third showdown, and one more when it has nothing left to
    stand on, up to six. The rest need the tower. */
export const spread = (t: Turf) => (full(t) ? 8 : Math.min(6, Math.max(2 + Math.floor((t.wins + t.losses) / 3), t.wins > 0 && count(t, 'you') >= t.n! ? t.n! + 1 : 0)));
export function start(t: Turf, city: string, roll: () => number): Battle {
  const list = inPlay(t, city), i = list.findIndex((x) => x.id === t.next);
  /* the second prize is the nearest one that is not yours already, so going all in always has something to win */
  const near = list
    .map((x, j) => ({ x, far: Math.min((j - i + 8) % 8, (i - j + 8) % 8) }))
    .filter(({ x, far }) => far && t.held[x.id] !== 'you')
    .sort((a, b) => a.far - b.far || t.d[b.x.id] - t.d[a.x.id])[0]?.x;
  const b: Battle = { d: t.next, ...(near ? { d2: near.id } : {}), mv: t.plan.slice(), hand: [], rounds: [], charge: 0, edge: t.ready ? 0.1 : 0 };
  delete t.ready;
  b.hand = deal(b, roll);
  return b;
}
/** Losing this round would end the showdown. */
export const lastStand = (b: Battle) => b.rounds.filter((x) => !x.won).length === 1;
/** How often this has been played lately: they are ready for a habit. */
export const habit = (t: Turf, p: Play) => (p === 'hold' ? 0 : t.used.slice(-5).filter((x) => x === p).length);
/** No random draw decides a play. Both the preview and the receipt use these integer points.
 * Only the rival's plans and the deal vary. Ties go to the founder. */
export const EXTRA = 10, FATIGUE = 8;
export type Score = { points: number; target: number; parts: string; won: boolean };
export function scorePlay(p: Play, mv: Move, fit: number, focus: Focus | undefined, seen: number, target: number,
  modifiers: [string, number][] = []): Score {
  if (p === 'hold') return { points: 0, target, parts: 'Rest', won: false };
  const d = PLAYS[p], skill = Math.round(clamp(fit) * 0.4);
  const parts: [string, number][] = [
    [({ name: 'Reach', service: 'Service', product: 'Product', price: 'Price' })[d.f!], skill],
    d.beats.includes(mv) ? ['counter', 18] : d.weak.includes(mv) ? ['mismatch', -5] : ['indirect', 6],
    ['local fit', d.f === focus ? 10 : 0], ['repeat', -6 * seen], ...modifiers,
  ];
  const points = parts.reduce((a, [, n]) => a + n, 0);
  const detail = parts.filter(([, n], i) => !i || n).map(([label, n], i) =>
    i ? `${n < 0 ? '−' : '+'}${Math.abs(n)} ${label}` : `${label} ${n}`).join(' ');
  return { points, target, parts: detail, won: points >= target };
}
export function canRally(score: Score, morale: number, used = false) {
  return !used && !score.won && score.points + EXTRA >= score.target && morale > FATIGUE;
}
export function receipt(score: Score, mv: Move, rallied = false) {
  const total = score.points + (rallied ? EXTRA : 0);
  return `${MOVES[mv].n} · ${total}/${score.target} needed. ${score.parts}${rallied ? ' +' + EXTRA + ' overtime' : ''}.`;
}
export function matchup(t: Turf, city: string, s: Strength, rival: Might, p: Play, lead = 0): Score {
  const b = t.b!, f = PLAYS[p].f, here = districtOf(city, b.d)!;
  const target = 28 + Math.round(at(rival, here.f) * 20) + (Math.min(8, t.tier) - 1) * 3;
  return scorePlay(p, b.mv[b.rounds.length], f ? s[f] : 0, here.f, habit(t, p), target, [
    ['support', Math.round(((t.d[b.d] ?? 50) - 50) / 5)],
    ['prep', Math.round((b.charge + b.edge) * 100)], ['lead', Math.round(lead * 100)],
  ]);
}
const list = (l: string[]) => (l.length < 2 ? l[0] || '' : `${l.slice(0, -1).join(', ')} or ${l[l.length - 1]}`);
const low = (t: string) => t.charAt(0).toLowerCase() + t.slice(1);
/**
 * What a round taught, once it is over. The card never says which play answers a move: this is where a founder learns it.
 * `seen` is how often they had met this play lately, `weak` the thing it leaned on when the company is poor at it.
 */
export function lesson(p: Play, mv: Move, won: boolean, seen: number, weak: string, name: (p: Play) => string): string {
  if (p === 'hold') return '';
  const d = PLAYS[p], a = MOVES[mv].a, right = d.beats.includes(mv);
  if (won) return right ? `It was the right answer to ${a}.` : d.weak.includes(mv) ? `It is a poor answer to ${a}, and you got away with it.` : `It is not the answer to ${a}, but this time you were good enough.`;
  if (right) return `It was the right answer to ${a}${seen ? ', but they had seen it coming' : weak ? `, but your ${weak} is not strong enough yet` : '. This time they were better'}.`;
  const stops = (Object.keys(PLAYS) as Play[]).filter((x) => PLAYS[x].beats.includes(mv)).map((x) => low(name(x)));
  return `It ${d.weak.includes(mv) ? 'is a poor answer' : 'is not the answer'} to ${a}. What stops ${a}: ${list(stops)}.`;
}
/** What a play costs: a share of a month's revenue, or of the bank when that is larger, so it is felt at any size. */
export function price(p: Play, st: Stance | undefined, revenue: number, cash: number): number {
  const base = Math.max(revenue, cash * 0.12) * PLAYS[p].cost * (st === 'all' ? 2 : 1);
  return base <= 0 ? 0 : Math.max(1000, Math.round(base / 1000) * 1000);
}
export function round(t: Turf, p: Play, won: boolean, roll: () => number): boolean {
  const b = t.b!;
  b.rounds.push({ mv: b.mv[b.rounds.length], play: p, won });
  b.charge = p === 'hold' ? 0.22 : 0;
  t.used.push(p);
  if (t.used.length > 8) t.used.shift();
  const w = b.rounds.filter((x) => x.won).length, l = b.rounds.length - w;
  if (w >= 2 || l >= 2) {
    /* holding back in the deciding round saves the strength for the next showdown */
    if (p === 'hold') t.ready = 1;
    return true;
  }
  b.hand = deal(b, roll);
  return false;
}
/** The showdown is over: who holds what now, and what it does to the company. Percentages. */
export function settle(t: Turf, city: string, mi: number, s: Strength, roll: () => number, every = EVERY, likes: Move[] = []) {
  const b = t.b!, st = b.st || 'line', won = st !== 'yield' && b.rounds.filter((x) => x.won).length >= 2, all = st === 'all',
    ids = all && b.d2 ? [b.d, b.d2] : [b.d];
  for (const id of ids) put(t, id, won ? Math.max(t.d[id], 78) : Math.min(t.d[id], 22));
  if (won) { t.wins++; t.beat++; t.row = Math.max(1, t.row + 1); } else { t.losses++; t.row = Math.min(-1, t.row - 1); }
  if (st === 'yield') t.ready = 1;
  const k = ids.length;
  b.over = st === 'yield'
    ? { won: false, took: [], lost: ids, users: -2, px: -3, hype: -2 }
    : won
      ? { won: true, took: ids, lost: [], users: 3 * k, px: 5 * k, hype: 5 * k }
      : { won: false, took: [], lost: ids, users: -5 * k, px: -7 * k, hype: -5 * k };
  t.at = mi + every;
  delete t.chest;
  aim(t, city, s, roll, likes);
  return b.over;
}
/** Every district is yours: this rival is finished and a stronger one takes a corner of the city. */
export function crown(t: Turf, city: string, roll: () => number): boolean {
  if (!full(t) || t.beat < BEAT || count(t, 'you') < 8) return false;
  t.crowns++;
  t.tier++;
  t.row = 0;
  t.beat = 0;
  t.used = [];
  const from = Math.floor(roll() * 8);
  CITIES[city].forEach((x, i) => { const far = Math.min((i - from + 8) % 8, (from - i + 8) % 8); put(t, x.id, far <= 1 ? 25 : far === 2 ? 50 : 66); });
  return true;
}

/** Something happened that some districts care about: every one that wants it leans. It can become contested, never go straight to the other side. */
export function lean(t: Turf, city: string, f: Focus, v: number) {
  for (const x of inPlay(t, city)) {
    if (x.f !== f) continue;
    const a = t.d[x.id], was = t.held[x.id];
    t.d[x.id] = clamp(a + v, was === 'you' ? LOSE + 5 : 0, was === 'rival' ? HOLD - 5 : 100);
    t.held[x.id] = keepSide(was, t.d[x.id]);
  }
}
/** The rival is bought out: all of it is yours, for as long as you can keep it. */
export function sweep(t: Turf, city: string) {
  for (const x of CITIES[city]) if (t.held[x.id] !== 'you') put(t, x.id, HOLD + 6);
  t.beat = Math.max(t.beat, BEAT);
}

/* ---- service that hurts ---- */
/** Below this, customers walk; months of it in a row are worse each time. */
export const BAD = 30, WARN = 2, VOTE = 5;
/** A month closes with this much service. Returns what it cost, in percent, and whether the board steps in. */
export function neglect(t: Turf, health: number): { users: number; px: number; warn: boolean; vote: boolean } | null {
  if (health >= BAD) {
    t.low = Math.max(0, t.low - 2);
    return null;
  }
  t.low++;
  return { users: -Math.min(9, 1 + t.low * 1.5), px: -Math.min(12, 2 * t.low), warn: t.low === WARN, vote: t.low === VOTE || (t.low > VOTE && (t.low - VOTE) % 3 === 0) };
}
/** What weak service takes off a good quarter's share price, as a fraction. */
export const sting = (t: Turf | null | undefined) => (t && t.low > 0 ? -Math.min(0.24, t.low * 0.08) : 0);
/** The chance the board keeps the founder when it comes to a vote. */
export const voteOdds = (x: { own: number; beats: number; wins: number; losses: number }) =>
  Math.max(0.15, Math.min(0.85, 0.28 + x.own / 100 + Math.min(4, x.beats) * 0.06 + Math.max(-3, Math.min(3, x.wins - x.losses)) * 0.04));

/** What the browser may know: never the third move of a showdown, or the plan for the next one beyond its first move. */
export function forBrowser(t: Turf): Turf {
  const b = t.b;
  const { foe, ...rest } = t, real = foe?.real as { id: string } | undefined;
  return { ...rest, ...(foe ? { foe: real ? { ...foe, real: { ...real, id: '' } } : foe } : {}), plan: t.plan.slice(0, 1), ...(b ? { b: { ...b, mv: b.over ? b.mv : b.mv.slice(0, b.rounds.length + 2) } } : {}) };
}
