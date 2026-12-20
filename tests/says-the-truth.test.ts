// Messages about the company's money and products match the company: found by reading three whole games.
import test from 'node:test';
import assert from 'node:assert/strict';
import { play } from './sim.ts';
import * as E from '../lib/engine/core.ts';
import { launchIn } from '../lib/engine/accounts.ts';

type Seen = { kind: string; title: string; text: string; mi: number; months: number; listed: boolean; owes: boolean };
const seen: Seen[] = [];
const boardLog: string[] = [];
const watch = (id: number) => (s: any) => {
  E.bindView(s);
  const ri = s.phase === 'hq' ? E.runwayInfo() : null, months = ri ? (ri.k === 'burn' ? ri.m : s.cash / Math.max(1, ri.costs)) : 99;
  for (const m of (s.inbox || []).slice(0, 3)) if (m.mi === s.mi && !seen.some((x) => x.kind === id + m.id)) seen.push({ kind: id + m.id, title: m.title, text: String(m.text), mi: s.mi, months, listed: !!s.listed, owes: s.ap >= 1 });
  for (const l of (s.log || []).slice(0, 4)) { const m = String(l.m || ''); if (/^Board meeting:/.test(m) && !boardLog.includes(m)) boardLog.push(m); }
  const p = s.pending; if (p?.k === 'event') seen.push({ kind: 'ev', title: p.e.title, text: String(p.e.text), mi: s.mi, months, listed: !!s.listed, owes: s.ap >= 1 });
};
(E as any).setShockP(0); // these games were picked for the messages they reach; outside shocks would change their course
for (const [seed, sector, city, country, origin] of [[350, 'solar', 'Ibadan', 'ng', 'serial'], [3501, 'regtech', 'Jurong', 'sg', 'returnee'], [3502, 'modest', 'Sharjah', 'ae', 'quit']] as any)
  play(seed, 'diligent', sector, city, 2026, country, undefined, { origin, onStep: watch(seed) } as any);
(E as any).setShockP(16);
const of = (re: RegExp) => seen.filter((x) => re.test(x.title));

test('a rival only counts on your cash cushion when there is one', () => {
  for (const x of of(/has studied you/)) if (/cash cushion/.test(x.text)) assert.ok(x.months >= 2.5, `month ${x.mi}: ${x.months.toFixed(1)} months of cash`);
});

test('"do we even need a round" never claims growing cash over a nearly empty account', () => {
  const xs = of(/^Do we even need/);
  assert.ok(xs.length > 2);
  for (const x of xs) assert.ok(!/cash growing every month/.test(x.text), x.text);
});

test('the press does not ask about "your round" after the company has listed', () => {
  for (const x of of(/wants the story of your round/)) assert.ok(!x.listed, `month ${x.mi}`);
});

test('a board that is owed an answer about unpaid salaries does not call it a great quarter', () => {
  // the board now interrupts only when there is something to decide; quiet quarters go to the feed
  const xs = of(/^Quarterly board meeting/);
  // A meeting called over unpaid bills says what is owed. The card is written when the board meets, so the test goes by
  // what the meeting was called for, not by what the company owes when the card is read: a bill that falls due while the
  // card waits for an answer (the founder took another decision first) is not on it, and that is not a wrong card.
  const overBills = xs.filter((x) => /unpaid bills/.test(x.title));
  assert.ok(overBills.length > 0, 'these games reach a meeting about unpaid bills');
  for (const x of overBills) assert.ok(/We still owe/.test(x.text), x.text);
  // and whatever the card was written for, one that is read while salaries are overdue never praises the quarter
  for (const x of xs) if (x.owes) assert.ok(!/makes the next round easy|Solid\. Now show us/.test(x.text), x.text);
  assert.ok(boardLog.some((m) => /^Board meeting:/.test(m)), 'quiet quarters are minuted in the feed');
});

test('a company that promised to stay in profit, and did, is "still" profitable; one that was losing money "now makes a profit"', () => {
  // checked directly: three sampled games may or may not reach this board meeting, depending on the dice
  const T0 = 1_800_000_000_000;
  for (const [burnBefore, said] of [[0, /the company is still profitable/], [400_000, /the company now makes a profit/]] as const) {
    const s: any = E.newGame({ name: 'A', co: 'K', city: 'Pune', sector: 'saas', year: 2026, seed: 9, now: T0, demo: true } as any).state;
    s.phase = 'hq'; s.pending = null; s.mi = 12; s.users = 40_000; s.cash = 900_000_000;
    s.hist = [9e6, 9.5e6, 10e6, 10.5e6]; s.fin.months = Array.from({ length: 6 }, (_, i) => ({ m: i, rev: 10e6, net: 2e6, ebitda: 2e6, pbt: 2e6, oneoff: 0 }));
    s.bp = { k: 'profit', mi: 9, burn: burnBefore, rev: 10e6 };
    E.bindView(s); (E as any).boardNow();
    const text = [...(s.log || []).map((l: any) => String(l.m)), String(s.pending?.e?.text || '')].join(' ');
    assert.match(text, said, text.slice(0, 300));
  }
});

test('product names keep their capitals in the middle of a sentence', () => {
  assert.equal(launchIn('AI assistant inside the product'), 'AI assistant inside the product');
  assert.equal(launchIn('Enterprise security (SSO, audit logs)'), 'enterprise security (SSO, audit logs)');
  assert.equal(launchIn('A new variant'), 'a new variant');
  for (const x of of(/is asking for/)) assert.ok(!/\bai\b|\bsso\b/.test(x.title), x.title);
});
