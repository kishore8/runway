// Three faults a review of the fortnight found, each reproduced here before it was fixed:
// a lead who has left could still be handed work and finish it, a promise made to one investor could be checked
// against another, and a problem that was already fixed (or was being fixed) still offered its narrow fix.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
import { Action } from '../lib/game/action-schema.ts';
import * as F from '../lib/engine/fortnight.ts';
import * as U from '../lib/engine/fortnight-squeeze.ts';
import { SLOT } from '../lib/engine/systems/fortnight.ts';

const T0 = 1800000000000;
const PEOPLE = [{ n: 'Ananya Rao', role: 'ops' }, { n: 'Kabir Shah', role: 'eng' }, { n: 'Meera Iyer', role: 'cfo' }];
function company(people: any[] = PEOPLE, sector = 'coffee') {
  const g: any = { now: T0 };
  g.s = E.newGame({ name: 'K', co: 'Roast', sector, city: 'Hyderabad', year: 2026, seed: 7, now: T0, country: 'in', demo: true, lvl: 3 } as any).state;
  g.s.pending = null;
  g.s.staff = { eng: 3, sup: 2, rep: 3, ops: 1, cfo: 1 };
  g.s.ppl = people.map((p, i) => ({ id: 'p' + (i + 1), tr: 'loyal', trust: 60, xp: 0, ...p, mi: (g.s.mi || 0) - 30 }));
  g.s.pplN = people.length;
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
  g.who = (role: string) => g.s.ppl.find((p: any) => p.role === role);
  g.next = () => {
    for (let i = 0; i < 400 && !g.s.fn?.cur; i++) g.wait(3);
    assert.equal(g.s.fn.cur?.st, 'plan');
  };
  return g;
}
const opt = (g: any, id: string) => g.info().cur.actions.find((a: any) => a.id === id);

test('work handed to a lead who leaves before it starts does not happen, and nobody else is given it', () => {
  const g = company();
  g.wait(121);
  assert.equal(g.act({ do: 'add', a: 'call-customers', s: 6, by: 1 }), undefined);
  assert.equal(g.act({ do: 'begin' }), undefined);
  g.wait(6);
  g.who('ops').gone = 1;
  // somebody new in the same job is not handed what the person before them was given
  g.s.ppl.push({ id: 'p9', n: 'Divya Menon', role: 'ops', tr: 'loyal', trust: 90, xp: 0, mi: g.s.mi - 40 });
  g.wait(F.SLOTS * SLOT + 3);
  const f = g.s.fn.last.f;
  assert.deepEqual(f.plan.map((i: any) => [i.a, i.st, i.why]), [['call-customers', 'void', 'gone']]);
  assert.ok(!f.known.includes('cause'), 'the calls were never made, so nothing was learnt');
  assert.ok(g.info().last.carry.some((l: string) => /did not happen: the person it was handed to has left/.test(l)));
  assert.deepEqual(g.info().last.people, [], 'and nobody remembers making them');
  assert.equal(g.s.ppl.find((p: any) => p.id === 'p9').mem, undefined);
});

test('a lead who leaves partway takes the work with them: it is not delivered', () => {
  const g = company();
  g.wait(121);
  assert.equal(g.act({ do: 'add', a: 'full-fix', s: 0, by: 1 }), undefined);
  assert.equal(g.act({ do: 'begin' }), undefined);
  g.wait(15);
  assert.equal(g.s.fn.cur.plan[0].st, 'on');
  g.s.ppl = g.s.ppl.filter((p: any) => p.role !== 'eng');
  g.wait(F.SLOTS * SLOT);
  const f = g.s.fn.last.f;
  assert.deepEqual([f.plan[0].st, f.plan[0].why], ['void', 'gone']);
  assert.deepEqual(g.s.fn.before.built, [], 'the fix was not built');
  assert.equal(g.s.fn.nextCause, undefined, 'so the business is still on its first problem');
});

test('once a lead has left, the screen stops offering them and the engine refuses to hand them work', () => {
  const g = company();
  g.wait(121);
  assert.equal(opt(g, 'call-customers').hand.to, 'Ananya Rao');
  g.who('ops').gone = 1;
  g.wait(3);
  assert.equal(opt(g, 'call-customers').hand, null, 'nobody named runs operations now');
  assert.match(String(g.act({ do: 'add', a: 'call-customers', s: 2, by: 1 })), /standing to take this/);
  assert.equal(g.s.fn.cur.plan.length, 0);
  assert.equal(g.info().cur.opening.lines[0].from, 'Your café operations manager', 'and she is no longer quoted');
  // a replacement with the standing can be handed it
  g.s.ppl.push({ id: 'p9', n: 'Divya Menon', role: 'ops', tr: 'loyal', trust: 90, xp: 0, mi: g.s.mi - 40 });
  g.wait(3);
  assert.equal(opt(g, 'call-customers').hand.to, 'Divya Menon');
  assert.equal(g.act({ do: 'add', a: 'call-customers', s: 2, by: 1 }), undefined);
});

test('a promise is owed to the investor it was made to: it never moves to another', () => {
  const holders = (g: any, list: [string, number][]) => (g.s.cap = [...(g.s.cap || []).filter((x: any) => x.kind !== 'inv'), ...list.map(([n, p]) => ({ n, p, kind: 'inv' }))]);
  const promised = () => {
    const g = company(PEOPLE, 'upi');
    holders(g, [['Anil Rao', 5], ['Deccan Seed Fund', 12]]);
    g.wait(121);
    assert.equal(g.act({ do: 'begin' }), undefined);
    g.wait(F.SLOTS * SLOT + 3);
    assert.deepEqual(g.s.fn.before.owed, { what: 'fix', who: 'Deccan Seed Fund', id: 'cap:Deccan Seed Fund' });
    return g;
  };
  // the fund sells its shares: the other shareholder was promised nothing
  const sold = promised();
  holders(sold, [['Anil Rao', 5]]);
  sold.next();
  assert.deepEqual(sold.info().cur.meeting, { slot: 14, who: 'Anil Rao', owes: '' });
  assert.equal(sold.s.fn.before.owed, undefined, 'a promise to somebody who has gone is owed to nobody');
  assert.equal(sold.s.fn.cur.sit.meeting.promised, undefined);
  assert.equal(sold.s.fn.cur.sit.meeting.wants, 'fix', 'he may still ask to see it fixed');

  // a new investor starts talks: the review is still with the fund that is owed, not with the newcomer
  const courted = promised();
  courted.s.fr = { g: 0, lead: 'team', story: 0, intros: 0, inv: [{ id: 'kaveri', st: 'meeting', at: 1e9, warm: 0, bonus: 0 }], sheets: [], dd: null, start: 0 };
  courted.next();
  assert.deepEqual(courted.info().cur.meeting, { slot: 14, who: 'Deccan Seed Fund', owes: 'settlement report' });
  assert.equal(courted.s.fr.inv[0].bonus, 0);

  // and a larger shareholder arriving does not inherit it either
  const diluted = promised();
  holders(diluted, [['Anil Rao', 5], ['Deccan Seed Fund', 12], ['Sequel Capital', 30]]);
  diluted.next();
  assert.equal(diluted.info().cur.meeting.who, 'Deccan Seed Fund');
});

test('a situation read for one investor never marks another’s promise as owed', () => {
  const facts: F.Facts = { sector: 'upi', units: 5000, cash: 3e6, burn: 5e5, costs: 5e5, health: 60, city: 'Hyderabad', staff: { eng: 4, sup: 3 }, people: {} };
  const owed = { what: 'fix', who: 'Deccan Seed Fund', id: 'cap:Deccan Seed Fund' };
  assert.equal(U.read({ ...facts, investor: { id: 'cap:Deccan Seed Fund', n: 'Deccan Seed Fund' }, before: { owed } })!.meeting!.promised, 'fix');
  assert.equal(U.read({ ...facts, investor: { id: 'kaveri', n: 'Kaveri Angels' }, before: { owed } })!.meeting!.promised, undefined);
  // a promise saved before ids were kept is matched by name
  assert.equal(U.read({ ...facts, investor: { id: 'x', n: 'Deccan Seed Fund' }, before: { owed: { what: 'fix', who: 'Deccan Seed Fund' } } })!.meeting!.promised, 'fix');
  assert.equal(U.read({ ...facts, investor: { id: 'x', n: 'Anil Rao' }, before: { owed: { what: 'fix', who: 'Deccan Seed Fund' } } })!.meeting!.promised, undefined);
});

test('the narrow fix is offered only while there is something left for it to fix', () => {
  const ids = (f: any) => U.actions(f).map((a) => a.id);
  const sit = U.fixture();
  assert.ok(ids({ sit, known: ['cause'], plan: [] }).includes('narrow-fix'));
  // not beside the full fix on the same calendar
  assert.ok(!ids({ sit, known: ['cause'], plan: [{ a: 'full-fix', s: 0, st: 'set' }] }).includes('narrow-fix'));
  assert.ok(ids({ sit, known: ['cause'], plan: [{ a: 'full-fix', s: 0, st: 'void', why: 'cash' }] }).includes('narrow-fix'), 'a fix that never started leaves the narrow one open');
  // not a second time: a pilot that has already run is in the pilot stores, and would stop nothing more
  const piloted = U.read({ sector: 'upi', units: 20000, cash: 5e7, burn: 2e6, costs: 4e6, health: 60, city: 'Hyderabad', staff: { eng: 4, sup: 3, rep: 3, ops: 1 }, people: { tech: 'Kabir' }, before: { built: ['pilot'], known: ['cause'] } } as any)!;
  assert.ok(piloted.cases.arrive.defect! > 0, 'the problem is smaller, and still there');
  assert.deepEqual([ids({ sit: piloted, known: ['cause'], plan: [] }).includes('narrow-fix'), ids({ sit: piloted, known: ['cause'], plan: [] }).includes('full-fix')], [false, true]);
  // not once the cause is gone
  const fixed = { ...sit, cases: { ...sit.cases, arrive: { ordinary: 40 } } };
  assert.ok(!ids({ sit: fixed, known: ['cause'], plan: [] }).includes('narrow-fix'));

  // in a real company: the cause is found and fully fixed, then an account asks, and the old narrow fix is not on the list
  const g = company(PEOPLE, 'upi');
  g.wait(121);
  assert.equal(g.act({ do: 'add', a: 'call-customers', s: 0, by: 1 }), undefined);
  assert.equal(g.act({ do: 'add', a: 'full-fix', s: 0 }), undefined);
  assert.equal(g.act({ do: 'begin' }), undefined);
  g.wait(6);
  assert.equal(g.act({ do: 'go' }), undefined);
  assert.ok(!opt(g, 'narrow-fix'), 'the full fix is already under way');
  g.wait(F.SLOTS * SLOT);
  assert.deepEqual(g.s.fn.before.built, ['fix']);
  assert.deepEqual(g.s.fn.before.known, ['cause']);
  g.s.accts = [{ id: 'a1', n: 'Ratna Stores', share: 0.2, sat: 60, want: 'api', since: 0 }];
  g.next();
  assert.deepEqual(g.info().cur.actions.map((a: any) => a.id), ['call-customers', 'promotion', 'big-account', 'lend-support', 'work-weekend']);
});

test('a scooter maker is promised to pilot results, can keep that promise, and is not chased for it once the redesign is done', () => {
  const start = () => {
    const g = company(PEOPLE, 'ev');
    g.s.cap = [...(g.s.cap || []).filter((x: any) => x.kind !== 'inv'), { n: 'Deccan Seed Fund', p: 12, kind: 'inv' }];
    g.wait(121);
    assert.equal(g.info().cur.meeting.owes, '', 'nothing was promised yet');
    assert.equal(g.s.fn.cur.sit.meeting.wants, 'pilot', 'a redesign cannot be ready by Wednesday, so that is not what they ask for');
    assert.equal(g.act({ do: 'begin' }), undefined);
    g.wait(F.SLOTS * SLOT + 3);
    assert.deepEqual(g.s.fn.before.owed, { what: 'pilot', who: 'Deccan Seed Fund', id: 'cap:Deccan Seed Fund' });
    g.next();
    assert.equal(g.info().cur.meeting.owes, 'pilot results');
    return g;
  };
  // hears the cause on Monday, pilots the narrow fix: it is there on Wednesday
  const kept = start();
  assert.equal(kept.act({ do: 'add', a: 'call-customers', s: 0 }), undefined);
  assert.equal(kept.act({ do: 'begin' }), undefined);
  kept.wait(SLOT * 2);
  assert.equal(kept.act({ do: 'go' }), undefined);
  assert.equal(kept.act({ do: 'add', a: 'narrow-fix', s: kept.s.fn.cur.at + 1 }), undefined);
  kept.wait(F.SLOTS * SLOT + 3);
  assert.equal(kept.s.fn.last.f.meet.kept, true);
  assert.equal(kept.s.fn.before.owed, undefined);
  assert.equal(kept.s.fn.follow, undefined);

  // does the whole redesign instead: not there on Wednesday, delivered by Friday, and nobody comes back asking for a pilot
  const redesigned = start();
  assert.equal(redesigned.act({ do: 'add', a: 'full-fix', s: 0 }), undefined);
  assert.equal(redesigned.act({ do: 'begin' }), undefined);
  redesigned.wait(F.SLOTS * SLOT + 3);
  assert.equal(redesigned.s.fn.last.f.meet.kept, false);
  assert.ok(redesigned.s.fn.before.built.includes('fix'));
  assert.equal(redesigned.s.fn.before.owed, undefined, 'the redesign covers the pilot');
  assert.equal(redesigned.s.fn.follow, undefined, 'and the fund does not come back for results of a pilot that is no longer needed');
  const said = JSON.stringify(redesigned.info().last);
  assert.match(said, /no longer owed the pilot results: the whole fix is done/, 'the summary the player reads says so');
  assert.doesNotMatch(said, /still lacks|still owed|now expects/);

  // does nothing again: the fund comes back, by name, for the pilot results
  const idle = start();
  assert.equal(idle.act({ do: 'begin' }), undefined);
  idle.wait(F.SLOTS * SLOT + 3);
  assert.equal(idle.s.fn.follow.what, 'pilot');
  idle.wait(120);
  assert.match(idle.info().follow.text, /We asked for the pilot results at the review/);
});
