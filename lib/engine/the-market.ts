/*
 * The Market: one event for everybody, chosen by the owner on the desk (/desk).
 *
 * It always warns first, a month or two ahead on each company's own clock. The warning is a decision, and what the
 * founder does with it changes how the event lands. Every event has trades that win and trades that lose: it moves
 * whole trades and never one company. A small one is a twist, a big one is a boss event with a table of who came through.
 *
 * How much one event can take is fixed here, not on the desk.
 *
 * Pure rules: systems/the-market.ts applies them, lib/game/the-market.ts brings the events, app/api/desk sends them.
 */
export type MarketKind = 'twist' | 'boss';
/** What a boss event does to the fight for the city: every rival comes at once, or the districts that want one thing move. */
export type MarketTurf = 'attack' | 'price' | 'service' | 'product' | 'name';
export type Side = 'up' | 'down' | 'none';
export type Prep = 'half' | 'turn' | 'ride' | 'push' | 'keep' | 'lock';
export type MarketEvent = {
  id: string; kind: MarketKind; title: string; body: string;
  /** trades that win, and trades that lose; everybody else only hears about it */
  up: string[]; down: string[];
  /** how far costs and demand move, in percent */
  pct: number;
  /** how long it lasts, and how long before it the warning comes, in game months */
  months: number; warn: number;
  turf?: MarketTurf | null;
  /** who loses: every company in the losing trades, or only the ones that are far ahead (ahead.ts). One rule for all of them */
  aim?: 'all' | 'top';
  /** what loans cost, in points, when the news is about interest rates: every company with a loan feels it */
  loans?: number;
  /** the real story it came from */
  source?: string | null;
  /** a try-out on the owner's own test accounts: it may come in the first year too */
  test?: 1;
};
/** What a company carries while an event is coming or running. */
export type InMarket = MarketEvent & { side: Side; at: number; on?: 1; until?: number; prep?: Prep; v0?: number; /** what the months before it did to how it lands (answers.ts), and why */ read?: number; because?: string };

export const LIMIT = { twist: { pct: [3, 10], months: [2, 3] }, boss: { pct: [10, 25], months: [3, 5] }, warn: [1, 2] } as const;
/** The most one event may take from a company, whatever was typed on the desk. */
export const CAP = { costs: 25, users: 9, px: 10 };
/** No company meets the Market in its first year. */
export const FROM = 12;
/** Every point on interest rates moves the payments on a loan by this share. */
export const POINT = 0.06, LOANS = 3;
export const TURF: Record<MarketTurf, string> = {
  attack: 'every rival comes at once', price: 'districts that want price move', service: 'districts that want service move', product: 'districts that want a better product move', name: 'districts that want a big name move',
};
const cl = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const r1 = (v: number) => Math.round(v * 10) / 10;

/** What is wrong with an event, in plain words; empty when it can be sent. */
export function marketProblems(e: Omit<MarketEvent, 'id'>, trades: string[]): string[] {
  const out: string[] = [], L = LIMIT[e.kind];
  if (!L) return ['Choose a small twist or a boss event.'];
  if (e.title.trim().length < 4 || e.title.length > 70) out.push('The headline needs 4 to 70 letters.');
  if (e.body.trim().length < 10 || e.body.length > 300) out.push('Say what is coming in 10 to 300 letters.');
  if (!e.up.length) out.push('Choose at least one trade that wins from it.');
  if (!e.down.length) out.push('Choose at least one trade that loses from it.');
  if (e.up.some((x) => e.down.includes(x))) out.push('A trade cannot win and lose at the same time.');
  if ([...e.up, ...e.down].some((x) => !trades.includes(x))) out.push('One of the trades does not exist.');
  if (!(e.pct >= L.pct[0] && e.pct <= L.pct[1])) out.push(`This kind of event moves prices ${L.pct[0]}% to ${L.pct[1]}%.`);
  if (!(e.months >= L.months[0] && e.months <= L.months[1])) out.push(`This kind of event lasts ${L.months[0]} to ${L.months[1]} months.`);
  if (!(e.warn >= LIMIT.warn[0] && e.warn <= LIMIT.warn[1])) out.push('Warn players 1 or 2 months ahead.');
  if (e.loans && !(Number.isInteger(e.loans) && Math.abs(e.loans) <= LOANS)) out.push(`Interest rates can move ${LOANS} points at most.`);
  if (e.source && !/^https:\/\/[^\s"'<>]{4,400}$/.test(e.source)) out.push('The link to the story does not look right.');
  if (e.turf && e.kind !== 'boss') out.push('Only a boss event can touch the fight for the city.');
  return out;
}
export const sideOf = (e: Pick<MarketEvent, 'up' | 'down' | 'aim'>, sector: string, ahead = 0): Side => (e.down.includes(sector) ? (e.aim === 'top' && !ahead ? 'none' : 'down') : e.up.includes(sector) ? 'up' : 'none');

/** How it lands: running costs for some months, and customers and share price on the day. Percentages. */
export function landing(e: Pick<InMarket, 'side' | 'pct' | 'months' | 'prep' | 'read'>): { costs: number; months: number; users: number; px: number } {
  if (e.side === 'none') return { costs: 0, months: 0, users: 0, px: 0 };
  if (e.side === 'down') {
    const k = (e.prep === 'half' ? 0.5 : e.prep === 'turn' ? 0.75 : 1) * (e.read || 1);
    return { costs: Math.round(cl(e.pct * k, 1, CAP.costs)), months: e.months, users: -r1(cl(e.pct * 0.35 * k * (e.prep === 'turn' ? 0.3 : 1), 0, CAP.users)), px: -r1(cl(e.pct * 0.4 * k, 0, CAP.px)) };
  }
  const k = (e.prep === 'push' ? 1.7 : e.prep === 'lock' ? 0.6 : 1) * (e.read || 1);
  return { costs: -Math.round(cl(e.pct * 0.4 * k, 1, 18)), months: e.months * (e.prep === 'lock' ? 2 : 1), users: r1(cl(e.pct * 0.3 * k, 0, 12)), px: r1(cl(e.pct * 0.3 * k, 0, 10)) };
}

type Standing = { co: string; users: string; costs: number; rival: string; money: (n: number) => string };
const months = (n: number) => (n === 1 ? 'one month' : n === 2 ? 'two months' : `${n} months`);
const say = (l: ReturnType<typeof landing>, users: string) => `running costs ${l.costs > 0 ? 'up' : 'down'} ${Math.abs(l.costs)}% for ${months(l.months)}, and ${Math.abs(l.users)}% ${l.users < 0 ? 'fewer' : 'more'} ${users}`;
/** The warning, as a decision. Null for a trade it does not touch: that one only reads about it. */
export function warning(e: MarketEvent & Pick<InMarket, 'read' | 'because'>, side: Side, w: Standing): any | null {
  if (side === 'none') return null;
  const at = (prep: Prep) => say(landing({ ...e, side, prep }), w.users), third = (k: number) => Math.max(1000, Math.round((w.costs * k) / 1000) * 1000);
  const base = { title: e.title, text: `${e.body} It arrives in ${months(e.warn)}.${e.because ? ` ${e.because}` : ''}`, nomore: 1, market: 1, why: `Why now: The Market sent this to everybody. ${side === 'down' ? (e.aim === 'top' ? 'It is hardest on companies as far ahead as yours.' : 'Your trade is one that loses from it.') : 'Your trade is one that wins from it.'}` };
  if (side === 'down') {
    const c = third(0.8);
    return { ...base, c: [
      { l: `Buy ahead and fill the store room (${w.money(c)})`, mkt: 'half', fx: { cash: -c }, pro: [`it lands at half strength: ${at('half')}`], t: 'The store room is full and the money is in it. Now you wait.' },
      { l: 'Change how you work before it comes', mkt: 'turn', fx: { morale: -9 }, pro: [`you keep nearly all your ${w.users}: ${at('turn')}`], con: ['the team works through two weekends for something that has not happened yet'], t: 'Half the routines you had are gone. Some of them were good ones.' },
      { l: 'Carry on, and spend it on growing instead', mkt: 'ride', fx: { usersPct: 3 }, pro: ['the money goes into customers today'], con: [`it lands in full: ${at('ride')}`], t: 'Everyone else is filling sandbags. You are putting up posters.' },
    ] };
  }
  const c = third(0.9);
  return { ...base, c: [
    { l: `Go big on it (${w.money(c)})`, mkt: 'push', fx: { cash: -c, morale: -5 }, pro: [`you get much more of it: ${at('push')}`], t: 'You hire, you stock up, you book every wall in the city.' },
    { l: 'Lock in the good price for longer', mkt: 'lock', fx: { hype: -4 }, pro: [`less of it, for twice as long: ${at('lock')}`], con: ['nobody writes about a contract'], t: 'You sign for the long run while everyone else celebrates.' },
    { l: 'Take it as it comes', mkt: 'keep', pro: [`nothing spent: ${at('keep')}`], con: [w.rival ? `${w.rival} will not take it as it comes` : 'your rivals will go further'], fx: { hype: -1 }, t: 'It is good news. You let it be good news.' },
  ] };
}

/** Events to start from. The owner can change every word and number. */
export const IDEAS: Omit<MarketEvent, 'id'>[] = [
  { kind: 'twist', title: 'Rain for three weeks', body: 'The monsoon is heavier than anyone planned for. Streets flood by four every afternoon.', up: ['qcom', 'food', 'gaming', 'edtech'], down: ['logistics', 'solar', 'shoes', 'ev'], pct: 7, months: 2, warn: 1 },
  { kind: 'twist', title: 'Exam season', body: 'Every parent in the country has cancelled their evenings, and their children’s.', up: ['edtech', 'coffee', 'chips'], down: ['gaming', 'food', 'shoes'], pct: 6, months: 2, warn: 1 },
  { kind: 'twist', title: 'A cricket final nobody will miss', body: 'India is in the final. Nothing else will be talked about, bought or fixed that week.', up: ['chips', 'food', 'qcom', 'gaming'], down: ['saas', 'prop', 'edtech', 'health'], pct: 6, months: 2, warn: 1 },
  { kind: 'twist', title: 'Diesel jumps again', body: 'Fuel goes up on the first. Your transporters have already called.', up: ['ev', 'solar'], down: ['logistics', 'qcom', 'agri', 'food'], pct: 9, months: 3, warn: 1 },
  { kind: 'twist', title: 'The Reserve Bank raises rates', body: 'The repo rate goes up. Every loan in the country gets dearer by the end of the month, and people think twice about big things.', up: ['insure', 'coffee', 'chips'], down: ['prop', 'ev', 'solar', 'shoes'], pct: 7, months: 3, warn: 1, loans: 1 },
  { kind: 'twist', title: 'The Reserve Bank cuts rates', body: 'The repo rate comes down. Loans get cheaper, and so do excuses.', up: ['prop', 'ev', 'solar'], down: ['insure', 'razor', 'chips'], pct: 7, months: 3, warn: 1, loans: -1 },
  { kind: 'boss', title: 'Too big', body: 'The government has decided that some companies have won too much. The new rules do not name anybody. They do not need to.', up: ['agri', 'coffee', 'razor', 'skincare'], down: ['qcom', 'food', 'upi', 'logistics', 'gaming', 'saas'], pct: 20, months: 4, warn: 2, turf: 'attack', aim: 'top' },
  { kind: 'boss', title: 'The money stops', body: 'Investors have stopped answering calls. Whoever lives on other people’s money is about to find out how long it lasts.', up: ['razor', 'chips', 'coffee', 'skincare', 'shoes'], down: ['upi', 'qcom', 'edtech', 'aiglobal', 'saas', 'insure'], pct: 18, months: 4, warn: 2, turf: 'attack' },
  { kind: 'boss', title: 'The price war to end price wars', body: 'A foreign giant is coming with ten years of money and one idea: be cheaper than you.', up: ['logistics', 'saas', 'deeptech'], down: ['qcom', 'food', 'shoes', 'skincare', 'razor'], pct: 16, months: 4, warn: 2, turf: 'price' },
  { kind: 'boss', title: 'Chips run out', body: 'The factories that make every chip have stopped for a quarter. What you have in stock is what you have.', up: ['chips', 'agri', 'coffee', 'prop'], down: ['ev', 'solar', 'deeptech', 'aiglobal', 'gaming'], pct: 20, months: 4, warn: 2, turf: 'product' },
  { kind: 'boss', title: 'The great data leak', body: 'One company lost the details of eighty million people. Nobody trusts an app this month, yours included.', up: ['coffee', 'chips', 'shoes', 'prop'], down: ['upi', 'insure', 'health', 'saas', 'edtech'], pct: 17, months: 3, warn: 1, turf: 'name' },
];
/** Growth over an event, for the table: how much more or less the company is worth than the day it landed. */
export const grew = (v0: number, v1: number) => (v0 > 0 ? Math.round(cl((v1 / v0 - 1) * 100, -100, 999) * 10) / 10 : 0);
