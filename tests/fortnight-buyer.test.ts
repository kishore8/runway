// A company with a sale offer open is visited by the buyer during the fortnight, in the place of the investor's review.
// What the buyer finds on the day is in their offer afterwards: a cut for each thing found wanting, never a rise, and
// they do not come back to ask twice. (lib/engine/systems/fortnight.ts, VISIT)
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
import { Action } from '../lib/game/action-schema.ts';
import * as F from '../lib/engine/fortnight.ts';
import { SLOT, VISIT } from '../lib/engine/systems/fortnight.ts';

const T0 = 1800000000000, PRICE = 500_000_000, FUND = 'Peak Ventures';
function company(sale: 'open' | 'expired' | 'none' = 'open', fund?: { owed?: string; gone?: boolean }) {
  const g: any = { now: T0, sale };
  g.s = E.newGame({ name: 'K', co: 'Roast', sector: 'saas', city: 'Hyderabad', year: 2026, seed: 7, now: T0, country: 'in', demo: true, lvl: 3 } as any).state;
  g.s.pending = null;
  g.s.staff = { eng: 3, sup: 2, rep: 3, ops: 1, cfo: 1 };
  g.s.ppl = [{ n: 'Ananya Rao', role: 'ops' }, { n: 'Kabir Shah', role: 'eng' }].map((p, i) => ({ id: 'p' + (i + 1), tr: 'loyal', trust: 60, xp: 0, ...p, mi: (g.s.mi || 0) - 30 }));
  g.s.pplN = 2;
  g.keep = () => {
    g.s.inbox = [];
    // a fund on the cap table, and (where the test asks) something promised to it at an earlier review
    if (fund) {
      g.s.cap = [{ n: 'You', kind: 'founder', p: 80 }, ...(fund.gone ? [] : [{ n: FUND, kind: 'inv', p: 20 }])];
      if (fund.owed && !g.s.fn?.cur && !g.promised) g.s.fn = { ...(g.s.fn || {}), before: { open: 0, built: [], known: [], cause: 0, seen: 1, ...(g.s.fn?.before || {}), owed: { what: fund.owed, who: FUND, id: 'cap:' + FUND } } };
    }
    if (g.sale === 'none') delete g.s.exit;
    else g.s.exit = { at: (g.s.mi || 0) - (g.sale === 'expired' ? 4 : 0), offers: [{ kind: 'acqhire', buyer: 'Smallco', val: PRICE / 5, earn: 0, st: 'open', d: '' }, { kind: 'pe', buyer: 'Vertex Capital', val: PRICE, earn: 0, st: 'open', d: '' }] };
  };
  g.wait = (seconds: number) => {
    for (let left = seconds; left > 0; left -= 3) {
      g.s.cash = Math.max(g.s.cash, 5e7); g.s.users = Math.max(g.s.users, 3000);
      g.now += 3000;
      g.s = E.advance(g.s, g.now, 'live').state;
      if (g.s.pending) g.s.pending = null;
    }
  };
  g.act = (a: any) => { const r = E.act(g.s, Action.parse({ type: 'fortnight', ...a, rev: g.s.fn?.cur?.rev }), g.now); g.s = r.state; if (g.s.pending) g.s.pending = null; return r.error; };
  g.info = (): any => (E.bindView(g.s), E.fortnightInfo());
  g.offer = () => g.s.exit.offers[1];
  for (let i = 0; i < 60 && !g.s.fn?.cur; i++) { g.keep(); g.wait(3); }
  assert.equal(g.s.fn.cur?.st, 'plan');
  return g;
}
const play = (g: any, steps: [string, number][]) => {
  for (const [a, s] of steps) assert.equal(g.act({ do: 'add', a, s }), undefined, a);
  assert.equal(g.act({ do: 'begin' }), undefined);
  g.wait(F.SLOTS * SLOT + 3);
  assert.ok(!g.s.fn.cur || g.s.fn.cur.st !== 'run', 'the fortnight is over');
};
const text = (g: any) => g.info().cur.opening.notes.join(' ');
const action = (g: any, id: string) => g.info().cur.actions.find((a: any) => a.id === id);

test('with an offer open, the visitor is the buyer behind the largest offer, and the work is named for a visit', () => {
  const g = company();
  assert.equal(g.s.fn.cur.sit.meeting.who, 'Vertex Capital');
  assert.equal(g.s.fn.cur.sit.meeting.buyer, true);
  assert.match(text(g), /Vertex Capital has an offer open and is coming to see the company next/);
  assert.equal(action(g, 'prepare-review').n, 'Prepare for the buyer’s visit');
  assert.doesNotMatch(JSON.stringify(g.info().cur), /investor review/i);
});

test('without a sale, or once the offers have lapsed, nothing about a buyer appears', () => {
  for (const kind of ['none', 'expired'] as const) {
    const g = company(kind);
    assert.ok(!g.s.fn.cur.sit.meeting?.buyer, kind);
    assert.doesNotMatch(text(g), /offer open/, kind);
  }
});

test('a fortnight left alone: the buyer finds the problem still there and nothing in order, and cuts the offer for both', () => {
  const g = company();
  assert.ok(g.s.fn.cur.sit.meeting.wants, 'there is a problem they will ask about');
  play(g, []);
  const cut = VISIT.missing + VISIT.unprepared;
  assert.equal(g.offer().val, Math.round(PRICE * (1 - cut)));
  assert.equal(g.offer().visit.cut, Math.round(cut * 100));
  assert.ok(g.s.log.some((l: any) => /Vertex Capital cut its offer from .* after its visit: the problem they asked about was still there, nothing had been put in order for them\./.test(l.m)), g.s.log.slice(0, 4).map((l: any) => l.m).join(' | '));
  assert.equal(g.s.exit.offers[0].val, PRICE / 5, 'the other buyer did not visit');
});

test('prepared, with the problem still there: cut for the problem only', () => {
  const g = company();
  play(g, [['prepare-review', 12]]);
  assert.equal(g.offer().val, Math.round(PRICE * (1 - VISIT.missing)));
});

test('the problem dealt with and the company in order: the offer stands, and is never raised', () => {
  const g = company();
  const want = g.s.fn.cur.sit.meeting.wants;
  play(g, [[want === 'pilot' ? 'narrow-fix' : 'full-fix', 0], ['prepare-review', 12]]);
  assert.equal(g.offer().val, PRICE, g.s.log.slice(0, 3).map((l: any) => l.m).join(' | '));
  assert.equal(g.offer().visit, undefined);
  assert.ok(g.s.log.some((l: any) => /Vertex Capital visited and found the company as it was described\. Its offer stands\./.test(l.m)));
});

test('a buyer does not come back to ask twice: no follow-up, and nothing owed to them next time', () => {
  const g = company();
  play(g, []);
  assert.equal(g.s.fn.follow, undefined);
  assert.equal(g.s.fn.before.owed, undefined);
});

test('an offer already taken or turned down is not touched', () => {
  const g = company();
  g.s.exit.offers[1].st = 'declined';
  play(g, []);
  assert.equal(g.offer().val, PRICE);
});

/* Found by Codex's audit after this was merged: whether a promise stands and who is visiting were one test, so a
   buyer's visit deleted a promise the company still owed a fund that still held its shares. */
const PROMISE = { what: 'fix', who: FUND, id: 'cap:' + FUND };
const next = (g: any) => { for (let i = 0; i < 400 && !g.s.fn?.cur; i++) { g.keep(); g.wait(3); } assert.equal(g.s.fn.cur?.st, 'plan'); };

test('a buyer’s visit does not erase what is still owed to a fund that still holds its shares', () => {
  const g = company('open', { owed: 'fix' });
  assert.equal(g.s.fn.cur.sit.meeting.who, 'Vertex Capital', 'the buyer is the visitor');
  assert.deepEqual(g.s.fn.before.owed, PROMISE, 'and the promise to the fund is still on the books when the fortnight is offered');
  g.promised = true; // from here the game keeps the record itself
  play(g, [['prepare-review', 12]]);
  assert.deepEqual(g.s.fn.before.owed, PROMISE, 'and after the buyer has gone');
  // the sale lapses; the fund comes to the next review, and asks for what it was promised
  g.sale = 'none';
  next(g);
  assert.equal(g.s.fn.cur.sit.meeting.who, FUND);
  assert.equal(g.s.fn.cur.sit.meeting.promised, 'fix');
  assert.ok(!g.s.fn.cur.sit.meeting.buyer);
});

test('what was promised and then built during the buyer’s fortnight is no longer owed', () => {
  const g = company('open', { owed: 'fix' });
  g.promised = true;
  play(g, [['full-fix', 0], ['prepare-review', 12]]);
  assert.ok(g.s.fn.before.built.includes('fix'), 'the full fix was finished: ' + JSON.stringify(g.s.fn.before.built));
  assert.equal(g.s.fn.before.owed, undefined, JSON.stringify(g.s.fn.before.built));
});

test('a promise to a fund that is no longer an investor is owed to nobody, buyer or no buyer', () => {
  for (const sale of ['open', 'none'] as const) {
    const g = company(sale, { owed: 'fix', gone: true });
    assert.equal(g.s.fn.before?.owed, undefined, sale);
  }
});
