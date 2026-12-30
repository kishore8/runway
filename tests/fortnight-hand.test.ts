// Handing the founder's part of a piece of work to a lead, and what named people remember of a fortnight
// (lib/engine/fortnight.ts, lib/engine/fortnight-squeeze.ts, lib/engine/systems/fortnight.ts).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
import { Action } from '../lib/game/action-schema.ts';
import * as F from '../lib/engine/fortnight.ts';
import * as U from '../lib/engine/fortnight-squeeze.ts';
import { SLOT, STANDING } from '../lib/engine/systems/fortnight.ts';

type Step = [action: string, slot: number, by?: boolean];
function play(steps: Step[], after: Step[] = [], sit = U.fixture()) {
  const f = F.open(U.ID, sit);
  let cash = sit.cash;
  for (const [a, s, by] of steps) assert.deepEqual(F.schedule(f, U.actions(f), { a, s, rev: f.rev, by }, cash), { ok: true }, a);
  for (let i = 0; !f.done && i < 9; i++) {
    cash -= F.advance(f, U.actions(f), F.SLOTS, cash);
    if (f.hold) {
      F.resume(f, f.rev);
      for (const [a, s, by] of after) assert.deepEqual(F.schedule(f, U.actions(f), { a, s, rev: f.rev, by }, cash), { ok: true }, a);
    }
  }
  return f;
}

test('a lead can make the calls: it takes none of the founder’s time, and their own queue closes less while they do', () => {
  const alone = play([['full-fix', 0], ['lend-support', 2], ['prepare-review', 4]]);
  const handed = play([['call-customers', 6, true], ['full-fix', 0], ['lend-support', 2], ['prepare-review', 4]]);
  assert.equal(F.founderUsed(handed, U.actions(handed)), 4, 'four half-days of the founder’s own, and the calls on top');
  assert.equal(alone.open, 20);
  assert.equal(handed.open, 30, 'ten complaints the operations team did not close while its lead was on the phone');
  assert.equal(handed.closed, alone.closed - 10);
  assert.equal(F.receipt(handed).handed.n, 10);
  assert.ok(handed.known.includes('cause'), 'what the lead heard, the founder now knows');
  assert.equal(handed.plan.find((i) => i.a === 'call-customers')!.by, 'ops-lead');
});

test('only one thing a fortnight can be handed over, only to a lead with standing, and some work needs the founder', () => {
  const f = F.open(U.ID, U.fixture());
  const go = (a: string, s: number, by = true) => F.schedule(f, U.actions(f), { a, s, rev: f.rev, by }, f.sit.cash);
  assert.deepEqual(go('promotion', 0), { ok: false, why: 'cannot-hand' });
  assert.deepEqual(go('big-account', 0), { ok: false, why: 'cannot-hand' });
  assert.equal(go('call-customers', 0).ok, true);
  const before = JSON.stringify(f);
  assert.deepEqual(go('prepare-review', 2), { ok: false, why: 'handed' });
  assert.deepEqual(go('full-fix', 0), { ok: false, why: 'handed' });
  assert.equal(JSON.stringify(f), before, 'a refusal changes nothing');
  // the lead is busy for that half-day: the founder cannot have them on something else at the same time
  assert.equal(F.unschedule(f, { a: 'call-customers', rev: f.rev }).ok, true);
  assert.equal(go('call-customers', 0, false).ok, true);
  assert.deepEqual(go('lend-support', 0), { ok: false, why: 'booked', team: 'ops-lead' });
  assert.equal(go('lend-support', 2).ok, true, 'another half-day is free');
  // moving handed work keeps it handed
  assert.equal(F.reschedule(f, U.actions(f), { a: 'lend-support', s: 4, rev: f.rev }, f.sit.cash).ok, true);
  assert.deepEqual(f.plan.find((i) => i.a === 'lend-support'), { a: 'lend-support', s: 4, st: 'set', by: 'ops-lead' });
  assert.equal(F.founderUsed(f, U.actions(f)), 1);

  const green = U.fixture();
  for (const t of green.teams) t.standing = false;
  const g = F.open(U.ID, green);
  assert.deepEqual(F.schedule(g, U.actions(g), { a: 'call-customers', s: 0, rev: 0, by: true }, green.cash), { ok: false, why: 'no-lead', team: 'ops-lead' });
  assert.equal(F.schedule(g, U.actions(g), { a: 'call-customers', s: 0, rev: 0 }, green.cash).ok, true, 'the founder can still do it');
});

test('the fix run by the tech lead lands a day later: the founder keeps two half-days and misses Wednesday', () => {
  const own = play([['full-fix', 0], ['prepare-review', 4]]);
  const handed = play([['full-fix', 0, true], ['prepare-review', 4], ['promotion', 6], ['lend-support', 8]]);
  assert.equal(own.meet!.kept, true);
  assert.equal(handed.meet!.kept, false, 'the report is a day late for the meeting');
  assert.ok(handed.evid.some((e) => e.id === 'fix'), 'but it was built');
  assert.ok(U.carryLines(handed).includes('The report came after the meeting.'));
  assert.equal(F.receipt(handed).prevented.n, F.receipt(own).prevented.n, 'and it stops the same complaints');
  assert.equal(F.founderUsed(handed, U.actions(handed)), 3);
  assert.ok(U.outcome(handed).fund < U.outcome(own).fund);
  // with no meeting to be late for, handing it over costs nothing but the day
  const sit = U.fixture();
  delete sit.meeting;
  const free = play([['full-fix', 0, true]], [], sit);
  assert.equal(free.open, play([['full-fix', 0]], [], U.fixture()).open);
});

test('a review prepared by finance is as good as the founder’s, unless something owed is missing', () => {
  const fund = (steps: Step[]) => U.outcome(play(steps)).fund;
  assert.equal(fund([['full-fix', 0], ['prepare-review', 4, true]]), fund([['full-fix', 0], ['prepare-review', 4]]), 'the report is there: nobody minds who prepared it');
  const cold = play([['big-account', 0], ['prepare-review', 4, true]]);
  assert.equal(cold.meet!.cold, true);
  assert.ok(U.outcome(cold).fund < fund([['big-account', 0], ['prepare-review', 4]]), 'the report is missing and the founder did not come to say so');
  assert.ok(U.outcome(cold).fund < fund([['big-account', 0]]) + 5);
});

test('saved and reloaded with work handed over, it ends exactly the same', () => {
  const straight = play([['call-customers', 0, true], ['full-fix', 0]], [['lend-support', 4]]);
  let f = F.open(U.ID, U.fixture());
  let cash = f.sit.cash;
  F.schedule(f, U.actions(f), { a: 'call-customers', s: 0, rev: f.rev, by: true }, cash);
  F.schedule(f, U.actions(f), { a: 'full-fix', s: 0, rev: f.rev }, cash);
  f = JSON.parse(JSON.stringify(f));
  cash -= F.advance(f, U.actions(f), F.SLOTS, cash);
  f = JSON.parse(JSON.stringify(f));
  F.resume(f, f.rev);
  F.schedule(f, U.actions(f), { a: 'lend-support', s: 4, rev: f.rev }, cash);
  f = JSON.parse(JSON.stringify(f));
  F.advance(f, U.actions(f), F.SLOTS, cash);
  assert.deepEqual(f.ev, straight.ev);
  assert.deepEqual([f.open, f.closed, f.spare, f.plan], [straight.open, straight.closed, straight.spare, straight.plan]);
});

/* ---------- inside a real company ---------- */
const T0 = 1800000000000;
function company(people: any[]) {
  const g: any = { now: T0 };
  g.s = E.newGame({ name: 'K', co: 'Roast', sector: 'coffee', city: 'Hyderabad', year: 2026, seed: 7, now: T0, country: 'in', demo: true, lvl: 3 } as any).state;
  g.s.pending = null;
  g.s.staff = { eng: 3, sup: 2, rep: 3, ops: 1, cfo: 1 };
  // 'new' means hired this month; everybody else has been here for years
  g.s.ppl = people.map((p, i) => ({ id: 'p' + (i + 1), tr: 'loyal', trust: 60, xp: 0, ...p, mi: p.mi === 'new' ? g.s.mi || 0 : (g.s.mi || 0) - 30 }));
  g.s.pplN = people.length;
  g.wait = (seconds: number) => {
    for (let left = seconds; left > 0; left -= 3) {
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
  g.who = (role: string) => g.s.ppl.find((p: any) => p.role === role);
  g.wait(121);
  return g;
}
const PEOPLE = [{ n: 'Ananya Rao', role: 'ops' }, { n: 'Kabir Shah', role: 'eng' }, { n: 'Meera Iyer', role: 'cfo' }];

test('the screen offers to hand work to a named lead who has been here long enough, and says what it costs in words', () => {
  const g = company(PEOPLE);
  const opt = (id: string) => g.info().cur.actions.find((a: any) => a.id === id);
  assert.equal(opt('call-customers').hand.to, 'Ananya Rao');
  assert.deepEqual(opt('call-customers').hand.con, ['complaints left open while they are away']);
  assert.deepEqual(opt('full-fix').hand.con, ['it lands a day later']);
  assert.equal(opt('full-fix').hand.to, 'Kabir Shah');
  assert.equal(opt('promotion').hand, null, 'some work cannot be handed over');
  assert.ok(opt('call-customers').hand.slots.length > 0);
  for (const a of g.info().cur.actions) if (a.hand) assert.ok(!/\d/.test(a.hand.con.join(' ')), 'no sizes');

  // somebody hired last month does not have the standing yet; a co-founder always does
  const fresh = company([{ n: 'Ananya Rao', role: 'ops', mi: 'new' }, { n: 'Kavya Singh', role: 'cofounder', mi: 'new' }]);
  const calls = fresh.info().cur.actions.find((a: any) => a.id === 'call-customers');
  assert.deepEqual(calls.hand.slots, []);
  assert.match(calls.hand.why, /standing to take this/);
  assert.ok(fresh.info().cur.actions.find((a: any) => a.id === 'full-fix').hand.slots.length > 0);
  assert.match(String(fresh.act({ do: 'add', a: 'call-customers', s: 0, by: 1 })), /standing to take this/);
  const doubted = company([{ n: 'Ananya Rao', role: 'ops', trust: STANDING.trust - 1 }]);
  assert.deepEqual(doubted.info().cur.actions.find((a: any) => a.id === 'call-customers').hand.slots, [], 'nor does somebody who does not trust the founder');
});

test('people remember the fortnight in their own words, and their trust moves with it', () => {
  const g = company(PEOPLE);
  assert.equal(g.act({ do: 'add', a: 'call-customers', s: 0, by: 1 }), undefined);
  assert.equal(g.info().cur.actions.find((a: any) => a.id === 'call-customers').item.by, 'Ananya Rao');
  assert.equal(g.info().cur.used, 0, 'none of the founder’s own time');
  assert.equal(g.act({ do: 'add', a: 'full-fix', s: 0 }), undefined);
  assert.equal(g.act({ do: 'begin' }), undefined);
  g.wait(6);
  assert.equal(g.act({ do: 'go' }), undefined);
  g.wait(F.SLOTS * SLOT + 3);
  const people = g.info().last.people;
  assert.deepEqual(people, [
    { n: 'Ananya Rao', m: 'was trusted to make the customer calls alone', d: 4 },
    { n: 'Kabir Shah', m: 'got two weeks to fix it properly', d: 4 },
  ]);
  assert.equal(g.who('ops').trust, 64);
  assert.equal(g.who('eng').trust, 64);
  assert.equal(g.who('ops').mem.at(-1).m, 'was trusted to make the customer calls alone');
  assert.equal(g.who('cfo').mem, undefined, 'nobody remembers a fortnight they had no part in');
});

test('a fix that waits while the company chases growth is remembered by the person who wanted to build it', () => {
  const g = company(PEOPLE);
  assert.equal(g.act({ do: 'add', a: 'call-customers', s: 0 }), undefined);
  assert.equal(g.act({ do: 'add', a: 'promotion', s: 2 }), undefined);
  assert.equal(g.act({ do: 'begin' }), undefined);
  g.wait(6);
  assert.equal(g.act({ do: 'go' }), undefined);
  g.wait(F.SLOTS * SLOT + 3);
  const by = Object.fromEntries(g.info().last.people.map((p: any) => [p.n, p]));
  assert.equal(by['Kabir Shah'].m, 'watched the fix wait while we chased growth');
  assert.equal(g.who('eng').trust, 55);
  assert.equal(by['Ananya Rao'].m, 'sat beside you on the customer calls');
  // somebody who has left by the end remembers nothing, and is not listed
  const h = company(PEOPLE);
  h.act({ do: 'add', a: 'full-fix', s: 0 });
  h.act({ do: 'begin' });
  h.wait(9);
  h.who('eng').gone = 1;
  h.wait(F.SLOTS * SLOT + 3);
  assert.deepEqual(h.info().last.people, []);
});
