// "Built to last" is one of the four ways to win. It has to mean it: five years, a steady profit by the bankers' own
// measure, and a stake that is worth to the founder what a winning sale would pay.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
import { play } from './sim.ts';
import { handoverLine, shortHandover } from '../lib/engine/handed-on.ts';

/** A campus from a bot game, aged to six years, with the last twelve months of books written by the test. */
function company(months: { rev: number; net: number }[], patch: any = {}) {
  let hq: any = null;
  play(4242, 'diligent', 'skincare', 'Bengaluru', 2026, 'in', undefined, { maxMi: 14, onStep: (s: any) => { if (!hq && s.phase === 'hq' && (s.mi || 0) >= 3 && !s.pending) hq = JSON.parse(JSON.stringify(s)); } } as any);
  assert.ok(hq, 'the bot reaches its campus');
  hq.mi = 72; hq.fin = { ...(hq.fin || {}), months: months.map((m) => ({ ...m, oneoff: 0 })) };
  delete hq.cap; // a plain cap table: the founder's share of a sale is their percentage
  return Object.assign(hq, patch);
}
const year = (rev: number, net: number, lossMonths = 0) => Array.from({ length: 12 }, (_, i) => ({ rev, net: i < lossMonths ? -Math.abs(net) : net }));
const CR = 1e7;
function stepDown(s: any) {
  const r: any = E.act(s, { type: 'retire' }, s.ts);
  assert.equal(r.error, undefined);
  E.bindView(r.state);
  return { s: r.state, win: E.endWin(r.state), grade: E.endGrade() as any };
}

test('five years, a steady 12% and a stake worth a life-changing sum: built to last', () => {
  const { s, win, grade } = stepDown(company(year(5 * CR, 1 * CR), { own: 60, val: 400 * CR }));
  assert.equal(s.end, 'retire');
  assert.equal(win, true);
  assert.equal(grade.n, 'Built to last');
});

test('profit that only scrapes above zero is stepping down, not a win', () => {
  const { win, grade } = stepDown(company(year(50 * CR, 1 * CR), { own: 60, val: 4000 * CR })); // 2% of revenue
  assert.equal(win, false);
  assert.equal(grade.n, 'A profitable handover');
  assert.match(grade.d, /2% of its revenue/);
});

test('too many losing months, or too young a company, is not a win either', () => {
  assert.equal(stepDown(company(year(5 * CR, 1 * CR, 4), { own: 60, val: 400 * CR })).win, false, 'four losing months of twelve');
  assert.equal(stepDown(company(year(5 * CR, 1 * CR), { own: 60, val: 400 * CR, mi: 48 })).win, false, 'four years is not five');
});

test('a profitable company whose founder would take home less than a winning sale pays is handed over, not won', () => {
  const small = company(year(0.5 * CR, 0.1 * CR), { own: 30, val: 5 * CR, users: 0, arpu: 0 }); // worth a few crore, the founder owns 30%
  const { win, grade } = stepDown(small);
  assert.equal(win, false);
  assert.equal(grade.n, 'Handed over');
  assert.match(grade.d, /stake was not worth enough/);
});

/* A playtest on 1 January 2027: 11 profitable months of 12 at a 9% margin, and the last screen said the company shut down. */
test('a company its founder steps down from goes on: it is never said to shut down', () => {
  const months = year(1 * CR, 0.09 * CR, 0);
  months[3].net = -0.05 * CR;
  const { s, win, grade } = stepDown(company(months, { own: 95, val: 2 * CR }));
  assert.equal(win, false, 'the bar for a win has not moved');
  assert.equal(s.handed.profitable, 11);
  assert.equal(grade.n, 'A profitable handover');
  assert.match(grade.d, /11 of its last 12 months/);
  assert.match(grade.d, /12%/);
  assert.match(shortHandover({ ...s.handed, margin: 0.118 }).d, /kept 11\.8% /);
  const [first] = E.epilogue();
  assert.doesNotMatch(first, /shuts down|notebook/);
  assert.match(first, /11 of its last 12 months/);
});

test('a company handed over at a loss is said to be losing money, with the cash it has left', () => {
  const { s, grade } = stepDown(company(year(1 * CR, -0.1 * CR), { own: 60, cash: 0.45 * CR }));
  assert.equal(s.handed.runway, 4);
  assert.equal(grade.n, 'Handed over at a loss');
  assert.match(E.epilogue()[0], /losing money, with about 4 months of cash/);
});

test('a company that really closes still shuts down, and an older save without the record still reads', () => {
  const { s } = stepDown(company(year(1 * CR, 0.2 * CR), { own: 60 }));
  delete s.handed;
  E.bindView(s);
  assert.doesNotMatch(E.epilogue()[0], /shuts down/);
  s.end = 'broke';
  E.bindView(s);
  assert.match(E.epilogue()[0], /shuts down/);
  assert.equal(shortHandover().n, 'Stepped down early');
  assert.doesNotMatch(handoverLine('Mira', 'LedgerKite'), /shuts down/);
});
