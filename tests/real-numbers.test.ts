// Every number in a saved game is a real number, and an effect a card states is an effect the game applies.
// Found by checking saved games after every step of eighteen simulated games (lib/engine/invariants.ts):
//   - "revenue +9%" on a card (the effect mrrPct) made a field called mrrPct holding NaN, and left revenue alone;
//   - revenue-based financing was stored with an instalment of NaN.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
import { readFileSync } from 'node:fs';
import { loanPayment } from '../lib/engine/systems/board-and-debt.ts';

const T0 = 1_800_000_000_000;
function company() {
  let s: any = E.newGame({
    name: 'A',
    co: 'K',
    city: 'Pune',
    sector: 'saas',
    year: 2026,
    seed: 9,
    now: T0,
    demo: true,
  } as any).state;
  s.pending = null;
  s.inbox = [];
  s.endQ = [];
  s.pendingEv = null;
  s.nextEvent = 1e9;
  s.boardAt = 1e9;
  s.crunchAt = 1e9;
  s.cash = 5e9;
  return s;
}
const unreal = (v: any, path = '', out: string[] = []): string[] => {
  if (typeof v === 'number') {
    if (!Number.isFinite(v)) out.push(path);
  } else if (v && typeof v === 'object') for (const k of Object.keys(v)) unreal(v[k], path ? path + '.' + k : k, out);
  return out;
};
const answer = (s: any, card: any, i: number) => {
  s.pending = { k: 'event', e: card };
  const r = E.act(s, { type: 'ev', i }, s.ts + 500);
  assert.ok(!r.error, String(r.error));
  return r.state;
};
const revenue = (s: any) => {
  E.bindView(s);
  return (E as any).mrr();
};

/* The game scales a card's gains by how the company stands (lib/engine/context.ts), as it does for customers and
   hype, so +9 on the card is about +9 to +11 in the game. What matters here: revenue moves, by what was applied. */
test('a card that says revenue goes up 9% moves revenue by about that, with the same customers', () => {
  let s = company();
  const users = s.users,
    before = revenue(s);
  assert.ok(before > 0, 'the company has revenue');
  s = answer(
    s,
    {
      title: 'A test of revenue',
      text: '',
      c: [
        { l: 'Take it', fx: { mrrPct: 9 }, t: 'Done.' },
        { l: 'Leave it', fx: {}, t: 'Left.' },
      ],
    },
    0,
  );
  const after = revenue(s);
  assert.ok(after / before > 1.07 && after / before < 1.14, `revenue went from ${before} to ${after}`);
  assert.ok(
    Math.abs(after / before - s.vpuX) < 0.002,
    'revenue moved by exactly what was applied to what each customer is worth',
  );
  assert.equal(s.users, users, 'no customers were added');
  assert.ok(!('mrrPct' in s), 'and no stray field was made');
  assert.deepEqual(unreal(s), []);
});

test('a fall and then a rise multiply', () => {
  let s = company();
  const before = revenue(s);
  s = answer(
    s,
    {
      title: 'T',
      text: '',
      c: [
        { l: 'A', fx: { mrrPct: -4 }, t: '.' },
        { l: 'B', fx: {}, t: '.' },
      ],
    },
    0,
  );
  s.pending = null;
  s = answer(
    s,
    {
      title: 'T2',
      text: '',
      c: [
        { l: 'A', fx: { mrrPct: 10 }, t: '.' },
        { l: 'B', fx: {}, t: '.' },
      ],
    },
    0,
  );
  const ratio = revenue(s) / before;
  assert.ok(ratio > 1.03 && ratio < 1.1, `revenue is ${ratio} of what it was`);
  assert.ok(Math.abs(ratio - s.vpuX) < 0.002);
});

test('the cards that state a revenue change are real cards, and there are some', () => {
  const src = readFileSync(new URL('../lib/engine/scale-stories.ts', import.meta.url), 'utf8');
  assert.ok((src.match(/fx: \{[^}]*mrrPct/g) || []).length >= 4, 'cards with a revenue effect');
});

test('revenue-based financing is stored with real numbers and survives a save unchanged', () => {
  let s = company();
  s = answer(
    s,
    {
      title: 'Money',
      text: '',
      c: [
        { l: 'Take revenue-based financing', loan: { k: 'rbf', amt: 4e6, share: 0.08, left: 5.2e6 }, t: 'In.' },
        { l: 'No', fx: {}, t: '.' },
      ],
    },
    0,
  );
  const loan = s.loans.find((l: any) => l.k === 'rbf');
  assert.ok(loan, 'the financing is on the books');
  assert.equal(loan.emi, 0, 'it has no instalment: it takes a share of revenue');
  assert.equal(loan.share, 0.08);
  assert.deepEqual(unreal(s), []);
  assert.deepEqual(JSON.parse(JSON.stringify(s.loans)), s.loans, 'what is saved is what was in hand');
});

test('an ordinary loan keeps its instalment', () => {
  let s = company();
  s = answer(
    s,
    {
      title: 'Money',
      text: '',
      c: [
        { l: 'Take the loan', loan: { k: 'debt', amt: 1e6, emi: 50000, left: 1.2e6 }, t: 'In.' },
        { l: 'No', fx: {}, t: '.' },
      ],
    },
    0,
  );
  const loan = s.loans.find((l: any) => l.k === 'debt');
  E.bindView(s);
  assert.equal(loan.emi, loanPayment(50000));
  assert.ok(loan.emi >= 50000);
});
