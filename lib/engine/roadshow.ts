/* The roadshow: three rooms before the company is listed, and the book of orders that comes out of them.

   The listing used to be four fixed questions that never looked at the company, one price, and a first day drawn from a
   hat. Now each room is full of somebody in particular, who asks about what this company's own books and people show.
   What they are told goes into their order: shown a fact, they sign for what they ask for; told something bold, they say
   yes and have not signed. Then the founder picks the price. A higher one brings more money and sends some of them home,
   most of all those who had only said yes. The first day follows from how many were left wanting shares.

   Pure: no game and no dice here. core.ts reads the company and adds the small part of the first day that is the market. */
import type { PQ } from './pitchq.ts';
export type RoomId = 'pension' | 'fund' | 'abroad' | 'street';
export const ROOMS: Record<RoomId, { n: string; w: number; focus: string }> = {
  pension: { n: 'The pension fund', w: 0.38, focus: 'margin' },
  fund: { n: 'The growth funds', w: 0.34, focus: 'growth' },
  abroad: { n: 'The fund from overseas', w: 0.32, focus: 'team' },
  street: { n: 'The brokers, for people with small savings', w: 0.28, focus: 'customers' },
};
export type Books = {
  co: string; U: string; money: (n: number) => string;
  /** of the last twelve months, and the year's profit as a share of sales */
  profitable: number; margin: number;
  growth: number | null; growthYear: number | null; churn: number; disc: number;
  owes: number; top: { n: string; share: number } | null;
  /** seats filled at the leadership table, a quarrel that has gone too far, and who would take over */
  seats: number; quarrel: string; fired: number; hype: number; rival: string; rivalCheaper: boolean; cities: number; own: number;
  /** the last roadshow that failed, in months */
  pulled: number | null;
};
export type RoomQ = PQ & { room: RoomId };
const cl = (v: number) => Math.max(0.05, Math.min(1, Number.isFinite(v) ? v : 0.5));
const pct = (v: number) => Math.round(v * 100) + '%';
type Ask = [k: string, w: number, s: number, q: string, plan: string, promise: string, bold: string];
function asks(r: RoomId, x: Books): Ask[] {
  const out: Ask[] = [];
  if (r === 'pension') {
    if (x.pulled != null) out.push(['rs_again', 12, 0.4, `"You were here ${x.pulled} months ago and went home without a listing. What is different?"`, 'Put both sets of accounts side by side', 'Promise to report every month until this is done', 'Say the company was ready and the market was not']);
    if (x.top && x.top.share >= 0.25) out.push(['rs_top', 9, 1 - x.top.share, `"${x.top.n} is ${pct(x.top.share)} of your sales. Our members retire in thirty years. Will they still be paying you?"`, 'Show the contract and the day it ends', 'Promise nobody will be over a fifth of sales in a year', `Say ${x.top.n} needs you more than you need them`]);
    if (x.owes > 0) out.push(['rs_debt', 8, 0.45, `"You owe ${x.money(x.owes)}. Who is paid first in a bad year, the bank or us?"`, 'Read the loan terms aloud, all of them', 'Promise to clear it with the money you raise', 'Say debt is how you kept the shares worth owning']);
    if (x.margin < 0.2) out.push(['rs_thin', 7, x.margin * 4, `"You keep ${pct(x.margin)} of what you sell. One bad quarter takes all of it. Then what?"`, 'Show what you would cut, in order', 'Promise a fifth of sales kept within two years', 'Say a thin margin is what keeps everybody else out']);
    out.push(['rs_profit', 4, x.profitable / 12, `"${x.profitable >= 12 ? 'Every one' : x.profitable} of your last twelve months made money. Tell us about the next twelve."`, 'Give the budget, and what it assumes', 'Promise a first dividend within two years', 'Say you have only started charging what it is worth']);
  } else if (r === 'fund') {
    if (x.growth != null && x.growth < 0.01) out.push(['rs_flat', 10, 0.3, `"Sales ${x.growth < 0 ? 'fell ' + pct(-x.growth) : 'stood still'} last month. Are we buying the top?"`, 'Say what slowed, and what you changed', 'Promise growth within two quarters', 'Say you stopped to build the next thing']);
    if (x.rival) out.push(['rs_rival', x.rivalCheaper ? 8 : 5, x.rivalCheaper ? 0.4 : 0.6, `"We also hold ${x.rival}${x.rivalCheaper ? ', and they are cheaper than you' : ''}. Why should we own both?"`, 'Show who moved, in both directions', 'Promise to be ahead of them within a year', `Say they should sell ${x.rival}`]);
    if (x.growthYear != null) out.push(['rs_year', 6, x.growthYear, `"Sales are ${x.growthYear >= 0 ? 'up' : 'down'} ${pct(Math.abs(x.growthYear))} in a year. Where does the next ${x.cities > 1 ? 'city' : 'customer'} come from?"`, 'Name where growth runs out, and what opens next', 'Promise to double sales in three years', 'Say the whole country, and mean it']);
    out.push(['rs_use', 3, 0.5, '"What does our money do that yours could not?"', 'Go through it line by line', 'Promise a report on every rupee', 'Say it buys the market before anybody else wakes up']);
  } else if (r === 'abroad') {
    if (x.quarrel) out.push(['rs_quarrel', 11, 0.25, `"We hear ${x.quarrel} are not speaking. We have seen this before, in companies that are not there now."`, 'Tell them what it is about', 'Promise it is settled before the first day', 'Say a room with no arguments is a room with no ideas']);
    if (x.seats < 2) out.push(['rs_alone', 9, x.seats * 0.25, x.seats ? '"I count one person beside you who could run this. What happens when you are ill?"' : '"I see your name on every page. What happens when you are ill?"', 'Say who would open the office tomorrow', 'Promise a full leadership team within a year', 'Say they are buying you, and should be glad of it']);
    if (x.fired >= 2) out.push(['rs_fired', 7, 0.4, `"You let ${x.fired} people go this year, and now you are ringing a bell. How does that look from the inside?"`, 'Say what you got wrong', 'Promise nobody will go this year', 'Say they are the reason there is a bell']);
    if (x.own >= 60) out.push(['rs_own', 6, 0.5, `"You will still own most of this. What do you do when we disagree with you?"`, 'Show the times the board said no, and won', 'Promise a board where you can be outvoted', 'Say they will not disagree for long']);
    out.push(['rs_board', 3, 0.35 + x.seats * 0.12, '"Who in this company tells you that you are wrong?"', 'Name the last person who did, and about what', 'Promise two outside directors by the summer', 'Say nobody has needed to lately']);
  } else {
    if (x.churn > 4) out.push(['rs_leave', 9, 1 - x.churn / 12, `"My clients will ask me why ${100 - Math.round(100 - x.churn)} in every hundred of your ${x.U} leave each month. What do I tell them?"`, 'Give them the reasons, in plain words', 'Promise to halve it in six months', 'Say look at the ones who stay']);
    if (x.disc >= 10) out.push(['rs_sale', 7, 1 - x.disc / 40, `"You are always on sale. ${x.disc}% off today. What is the real price?"`, 'Say when the discount ends, and what you expect', 'Promise full price by the next results', 'Say a full shop is the best advertisement']);
    if (x.hype < 35) out.push(['rs_who', 6, x.hype / 60, `"I rang twenty clients. Two had heard of ${x.co}. Why should the rest put their savings in it?"`, 'Explain what you do, as you would to your mother', 'Promise shareholders a say, and a letter every quarter', 'Say they will have heard of you by Friday']);
    out.push(['rs_sell', 3, 0.55, '"Will you be selling your own shares the day ours go up?"', 'Say how many, and when', 'Promise not to sell one for two years', 'Say ask me when they have doubled']);
  }
  return out.sort((a, b) => b[1] - a[1]);
}
/** The three rooms with the most to ask, each with its one question. `last` are the questions of the roadshow before. */
export function roadshow(x: Books, last: string[] = []): RoomQ[] {
  return (Object.keys(ROOMS) as RoomId[])
    .map((room) => { const l = asks(room, x), a = l.find((y) => !last.includes(y[0])) || l[0]; return { room, a }; })
    .sort((p, q) => q.a[1] - p.a[1])
    .slice(0, 3)
    .map(({ room, a }) => ({ room, k: a[0], w: a[1], s: cl(a[2]), q: a[3], a: [[a[4], 0, 'plan'], [a[5], 0, 'promise'], [a[6], 0, 'bold']] }));
}

/** How far an answer moves a room, from how far it would have moved one investor. The rooms talk to each other: the second
    promise of the week is worth less than the first, and the third is hardly heard. Something bold that lands goes further
    here than in a meeting room, because everybody repeats it. */
export const moved = (kind: string, d: number, promised: number) => (kind === 'promise' ? Math.round(d * [1, 0.6, 0.25][Math.min(2, promised)]) : kind === 'bold' && d > 0 ? Math.round(d * 1.33) : d);
/** What a room took away: how far its confidence moved, and whether it only said yes. */
export type Heard = { room: RoomId; d: number; said?: 1 };
export type Order = { room: RoomId; n: string; /** times the whole issue */ x: number; said: boolean };
/** The book at the middle price: `cov` shared among the rooms by size, and by how well each one went. */
export function orders(cov: number, heard: Heard[]): Order[] {
  const w = heard.map((h) => ROOMS[h.room].w * Math.max(0.35, 1 + h.d / 30)), all = w.reduce((a, b) => a + b, 0) || 1;
  return heard.map((h, i) => ({ room: h.room, n: ROOMS[h.room].n, x: (cov * w[i]) / all, said: !!h.said }));
}
export type Price = 0 | 1 | 2;
/** Under, at and over the middle of the band. `at`: the price; `keep`: orders at it; `yes`: how many who only said yes still come. */
export const PRICES: { n: string; at: number; keep: number; yes: number }[] = [
  { n: 'Below the band', at: 0.88, keep: 1.18, yes: 0.95 },
  { n: 'The middle of the band', at: 1, keep: 1, yes: 0.85 },
  { n: 'The top of the band', at: 1.12, keep: 0.83, yes: 0.6 },
];
/** Orders in hand at a price, counting everybody who said yes. */
export const asked = (o: Order[], p: Price) => o.reduce((n, y) => n + y.x, 0) * PRICES[p].keep;
/** Who is there on the day. With no rooms on record (a listing under way before this rule) the book is as it was. */
export const came = (o: Order[], p: Price) => o.reduce((n, y) => n + y.x * (y.said ? PRICES[p].yes : 1), 0) * PRICES[p].keep;
/** The first day, in percent: people who wanted shares and did not get them buy them now. `market` is the day's own weather, -1 to 1. */
export const firstDay = (cov: number, market: number) => Math.round(Math.max(-15, Math.min(70, 6 + (cov - 1) * 62 + market * 8)));
