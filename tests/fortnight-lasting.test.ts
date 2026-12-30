// What a fortnight leaves behind (lib/engine/fortnight-lasting.ts): a problem that is left gets heavier every time,
// a pilot takes most of the weight off and a fix all of it, and the weight goes through the game's own churn, name and
// rival, by kind of business. Nothing here pays a founder for playing well: the gain is not carrying the weight.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
import { Action } from '../lib/game/action-schema.ts';
import * as F from '../lib/engine/fortnight.ts';
import * as L from '../lib/engine/fortnight-lasting.ts';
import { SLOT, fortnightChurn } from '../lib/engine/systems/fortnight.ts';

test('a problem weighs nothing until it has been left, more each time it is, and nothing once it is fixed', () => {
  assert.equal(L.weight(undefined, 500), 0);
  assert.equal(L.weight({ seen: 0, built: [], open: 400 }, 500), 0, 'a queue is not a weight until the problem behind it has been left');
  assert.deepEqual([1, 2, 3, 6, 9].map((seen) => L.weight({ seen, built: [] }, 500)), [0.05, 0.1, 0.15, 0.3, 0.3], 'heavier each time, up to a limit');
  assert.equal(L.weight({ seen: 4, built: ['pilot'] }, 500), 0.08, 'a pilot takes most of it off');
  assert.equal(L.weight({ seen: 9, built: ['pilot', 'fix'], open: 400 }, 500), 0, 'a fix takes all of it off');
  // complaints nobody answered weigh as well, up to their own limit
  assert.equal(L.weight({ seen: 1, built: [], open: 100 }, 500), 0.11);
  assert.equal(L.weight({ seen: 1, built: [], open: 5000 }, 500), 0.2);
});

test('the weight is felt in customers where they can leave, and in the company’s name where they cannot', () => {
  const left = { seen: 4, built: [] }, churn = (s: string) => L.churnFactor(s, left, 500), name = (s: string) => L.nameLoss(s, left, 500);
  assert.ok(churn('upi') > churn('coffee') && churn('coffee') > churn('saas') && churn('saas') > churn('ev'), 'switching payments is one tap; a scooter is already bought');
  assert.ok(name('ev') > name('skincare') && name('skincare') > name('coffee') && name('coffee') > name('saas'));
  assert.equal(churn('upi'), 1.3, 'at most: a fifth heavier, felt one and a half times over in payments');
  assert.equal(churn('ev'), 1.04);
  assert.equal(name('ev'), 1);
  for (const s of E.SECTORS as any[]) {
    assert.equal(L.churnFactor(s.id, { seen: 0, built: [] }, 500), 1, s.id + ': nothing left, nothing lost');
    assert.equal(L.nameLoss(s.id, { seen: 3, built: ['fix'] }, 500), 0, s.id);
    const worst = { seen: 99, built: [], open: 1e9 };
    assert.ok(L.churnFactor(s.id, worst, 500) <= 1.7 && L.nameLoss(s.id, worst, 500) <= 2.5, s.id + ': bounded');
  }
});

test('a rival is stronger for an offer that took customers or found the company behind, and weaker for one that won nothing', () => {
  assert.equal(L.rivalShift({ ran: false, took: 9, open: 900, customers: 500 }), 0);
  assert.equal(L.rivalShift({ ran: true, took: 12, open: 0, customers: 500 }), 0.03);
  assert.equal(L.rivalShift({ ran: true, took: 0, open: 300, customers: 500 }), 0.02);
  assert.equal(L.rivalShift({ ran: true, took: 0, open: 40, customers: 500 }), -0.02);
});

const T0 = 1800000000000;
function company(sector = 'upi') {
  const g: any = { now: T0 };
  g.s = E.newGame({ name: 'K', co: 'Roast', sector, city: 'Hyderabad', year: 2026, seed: 7, now: T0, country: 'in', demo: true, lvl: 3 } as any).state;
  g.s.pending = null;
  g.s.staff = { eng: 3, sup: 2, rep: 3, ops: 1, cfo: 1 };
  g.s.ppl = [{ n: 'Ananya Rao', role: 'ops' }, { n: 'Kabir Shah', role: 'eng' }, { n: 'Meera Iyer', role: 'cfo' }].map((p, i) => ({ id: 'p' + (i + 1), tr: 'loyal', trust: 60, xp: 0, ...p, mi: (g.s.mi || 0) - 30 }));
  g.s.pplN = 3;
  g.wait = (seconds: number) => {
    for (let left = seconds; left > 0; left -= 3) {
      g.s.cash = Math.max(g.s.cash, 5e7);
      g.now += 3000;
      g.s = E.advance(g.s, g.now, 'live').state;
      if (g.s.pending) g.s.pending = null;
    }
  };
  g.act = (a: any) => {
    const r = E.act(g.s, Action.parse({ type: 'fortnight', ...a, rev: g.s.fn?.cur?.rev }), g.now);
    g.s = r.state;
    if (g.s.pending) g.s.pending = null;
    return r.error;
  };
  g.info = (): any => (E.bindView(g.s), E.fortnightInfo());
  g.churn = (): number => (E.bindView(g.s), fortnightChurn());
  g.next = () => {
    for (let i = 0; i < 400 && !g.s.fn?.cur; i++) g.wait(3);
    assert.equal(g.s.fn.cur?.st, 'plan');
  };
  g.wait(121);
  return g;
}

test('a fortnight nobody began happens anyway: it ends with a receipt, and the problem has been left once', () => {
  const g = company();
  assert.equal(g.info().st, 'plan');
  assert.equal(g.churn(), 1, 'nothing has been left yet');
  g.wait(125);
  assert.equal(g.s.fn.cur.st, 'run', 'the month turned and nobody had begun it');
  g.wait(F.SLOTS * SLOT + 3);
  assert.equal(g.s.fn.cur, undefined);
  assert.equal(g.s.fn.before.seen, 1);
  assert.match(g.info().last.line, /We closed \d+ complaints and received \d+/);
  assert.ok(g.churn() > 1, 'and from now on customers leave a little faster');
  assert.match(g.info().last.carry.join(' '), /The problem is still there\. More customers leave over it every month\./);
});

test('left three times it weighs three times as much; fixed, the weight is gone', () => {
  const g = company();
  const seen: number[] = [];
  for (let i = 0; i < 3; i++) {
    assert.equal(g.act({ do: 'begin' }), undefined);
    g.wait(F.SLOTS * SLOT + 3);
    seen.push(g.churn());
    g.next();
  }
  assert.ok(seen[0] > 1 && seen[1] > seen[0] && seen[2] > seen[1], JSON.stringify(seen));
  assert.match(g.info().cur.opening.lines[0].text, /^It has not gone away\./);
  assert.equal(g.act({ do: 'add', a: 'full-fix', s: 0 }), undefined);
  assert.equal(g.act({ do: 'begin' }), undefined);
  g.wait(F.SLOTS * SLOT + 3);
  assert.deepEqual([g.s.fn.before.seen, g.churn()], [0, 1]);
  assert.doesNotMatch(g.info().last.carry.join(' '), /still there/);
});

test('the game’s own churn carries the weight: the same company loses customers faster with the problem left', () => {
  const g = company();
  const rate = () => (E.bindView(g.s), (E as any).econ().churn as number);
  const before = rate();
  g.s.fn.before = { seen: 6, built: [], known: [], open: 0 };
  const left = rate();
  g.s.fn.before = { seen: 6, built: ['fix'], known: [], open: 0 };
  assert.ok(left > before, `${before} -> ${left}`);
  assert.equal(rate(), before, 'and exactly as before once it is fixed');
});

test('and the customers really go: the same company, three months on, is smaller with the problem left than with it fixed', () => {
  // the figure on the screen and the customers on the clock are worked out in two places (churnM and tick, core.ts):
  // the first version of this weight reached only the figure
  const g = company();
  g.s.fn.before = { seen: 6, built: [], known: [], open: 0 };
  delete g.s.fn.cur;
  g.s.fn.at = g.s.mi + 50;
  const fixed = structuredClone(g.s);
  fixed.fn.before.built = ['fix'];
  const run = (s: any) => { let now = g.now; for (let i = 0; i < 130; i++) { now += 3000; s = E.advance(s, now, 'live').state; if (s.pending) s.pending = null; } return s; };
  const a = run(structuredClone(g.s)), b = run(fixed);
  assert.equal(a.mi, b.mi);
  assert.ok(a.users < b.users * 0.99, `left ${Math.round(a.users)}, fixed ${Math.round(b.users)}`);
});

test('in a scooter maker the weight falls on the company’s name, month after month', () => {
  const g = company('ev');
  g.s.fn.before = { seen: 6, built: [], known: [], open: 0 };
  delete g.s.fn.cur;
  g.s.fn.at = g.s.mi + 50;
  const fixed = structuredClone(g.s);
  fixed.fn.before.built = ['fix'];
  const run = (s: any) => { let now = g.now; for (let i = 0; i < 160; i++) { now += 3000; s = E.advance(s, now, 'live').state; if (s.pending) s.pending = null; } return s; };
  const a = run(structuredClone(g.s)), b = run(fixed);
  assert.equal(a.mi, b.mi);
  assert.ok(a.mi >= g.s.mi + 3);
  assert.ok(a.hype < b.hype, `left ${a.hype}, fixed ${b.hype}`);
});

test('a save from before any of this loads and plays: no weight, no crash', () => {
  const g = company();
  delete g.s.fn;
  assert.equal(g.churn(), 1);
  g.wait(125);
  g.s.fn = { n: 2, at: 0, before: { open: 12 } };
  assert.equal(g.churn(), 1);
  g.wait(125);
  assert.ok(g.s.mi > 0);
});
