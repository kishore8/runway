// The founder's fortnight inside a real company (lib/engine/systems/fortnight.ts): offered, planned, run on the game
// clock, paid for once, closed with a receipt, and followed up. The rules alone are in tests/fortnight.test.ts.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
import { Action } from '../lib/game/action-schema.ts';
import { SLOT } from '../lib/engine/systems/fortnight.ts';
import * as F from '../lib/engine/fortnight.ts';

const T0 = 1800000000000;
type Game = { s: any; now: number };
function company(sector = 'upi', staff: Record<string, number> = { eng: 3, sup: 2, rep: 3, ops: 1 }): Game {
  const s: any = E.newGame({ name: 'K', co: 'PayNow', sector, city: 'Hyderabad', year: 2026, seed: 7, now: T0, country: 'in', demo: true, lvl: 3 } as any).state;
  s.pending = null;
  s.staff = { ...staff };
  return { s, now: T0 };
}
/** Let real time pass, answering nothing: pop-ups are cleared so the clock keeps going. */
function wait(g: Game, seconds: number) {
  for (let left = seconds; left > 0; left -= 3) {
    g.now += Math.min(3, left) * 1000;
    g.s = E.advance(g.s, g.now, 'live').state;
    if (g.s.pending) g.s.pending = null;
  }
}
/** Wait for the next fortnight to be offered. */
function next(g: Game) {
  for (let i = 0; i < 400 && !g.s.fn?.cur; i++) wait(g, 3);
  assert.equal(g.s.fn.cur?.st, 'plan');
}
function act(g: Game, a: any) {
  const r = E.act(g.s, Action.parse({ type: 'fortnight', ...a }), g.now);
  g.s = r.state;
  if (g.s.pending) g.s.pending = null;
  return r.error;
}
const info = (g: Game): any => (E.bindView(g.s), E.fortnightInfo());
const offered = (sector?: string, staff?: Record<string, number>) => {
  const g = company(sector, staff);
  wait(g, 121);
  return g;
};
const spent = (g: Game, title: RegExp) => JSON.stringify(g.s.led).match(new RegExp(title.source, 'g'))?.length || 0;

test('a company on the campus is offered a fortnight at the start of a month', () => {
  const g = offered();
  assert.equal(g.s.fn.cur.st, 'plan');
  const v = info(g);
  assert.equal(v.st, 'plan');
  assert.deepEqual(v.cur.actions.map((a: any) => a.id), ['call-customers', 'full-fix', 'promotion', 'lend-support', 'work-weekend']);
  assert.equal(v.cur.halfDays, 4);
  assert.equal(v.cur.actions.find((a: any) => a.id === 'full-fix').with[0].endsWith('for both weeks'), true);
  // the screen is given names, time, people and money: never a size, a chance or what nobody has found out yet
  const shown = JSON.stringify(v);
  assert.ok(!/truths|"n":\{|fixStops|defect|closing time/.test(shown), 'nothing hidden reaches the screen');
  assert.equal(offered('coffee').s.fn.cur.st, 'plan', 'every business type has one, in its own words');
  // with nobody hired, the founding team is the engineering team, and work that needs other people is not offered
  assert.deepEqual(info(offered('upi', {})).cur.actions.map((a: any) => a.id), ['call-customers', 'full-fix', 'promotion', 'work-weekend']);
});

test('a fortnight nobody touched still happens: it costs nothing and moves nobody that fortnight, and the problem has been left once', () => {
  const g = offered();
  wait(g, 125);
  assert.equal(g.s.fn.cur.st, 'run', 'it began when the month turned');
  assert.deepEqual(g.s.fn.cur.plan, []);
  wait(g, F.SLOTS * SLOT + 3);
  assert.equal(g.s.fn.cur, undefined);
  // nothing was chosen, so nothing was changed by a choice: no customers moved, no name, no money
  assert.deepEqual([g.s.fn.last.units, g.s.fn.last.hype, g.s.fn.last.f.spent], [0, 0, 0]);
  assert.equal(spent(g, /cashback|report|Connect|review|onboarding/i), 0);
  // but the two weeks went by with the problem in them (what that costs from here on: tests/fortnight-lasting.test.ts)
  assert.equal(g.s.fn.before.seen, 1);
  assert.match(info(g).last.line, /We closed \d+ complaints and received \d+/);
});

test('a plan is charged once when its work starts, runs on the game clock, and closes with a receipt', () => {
  const g = offered();
  const cost = info(g).cur.actions.find((a: any) => a.id === 'promotion').cash;
  assert.equal(act(g, { do: 'add', a: 'promotion', s: 2, rev: g.s.fn.cur.rev }), undefined);
  assert.equal(spent(g, /Run a cashback pilot/), 0, 'planning costs nothing');
  assert.equal(info(g).cur.reserved, cost);
  assert.equal(act(g, { do: 'begin', rev: g.s.fn.cur.rev }), undefined);
  assert.equal(g.s.fn.cur.st, 'run');
  wait(g, 3 * SLOT + 1);
  assert.equal(spent(g, /Run a cashback pilot/), 1);
  assert.equal(g.s.fn.cur.plan[0].st, 'on');
  assert.match(String(act(g, { do: 'drop', a: 'promotion', rev: g.s.fn.cur.rev })), /already started/);
  wait(g, F.SLOTS * SLOT);
  assert.equal(g.s.fn.cur, undefined);
  assert.equal(spent(g, /Run a cashback pilot/), 1, 'charged once');
  const v = info(g);
  assert.equal(v.st, 'none');
  assert.match(v.last.line, /We closed \d+ complaints and received \d+, leaving \d+ open\./);
  const rows = Object.fromEntries(v.last.numbers.map((r: any) => [r.n, r]));
  assert.equal(rows['Money spent'].v, cost);
  assert.equal(rows.Received.days.reduce((n: number, d: any) => n + d.n, 0), rows.Received.v, 'the receipt opens onto the days behind each number');
  assert.ok(g.s.fn.trial.n > 0, 'payers on trial are kept apart from customers');
  assert.ok(g.s.log.some((l: any) => /We closed/.test(l.m || l)), 'and it is in the company log');
  // next month the trial is settled, once
  const before = g.s.fn.trial;
  wait(g, 125);
  assert.equal(g.s.fn.trial, undefined);
  assert.ok(before.kept <= before.n * 4);
  assert.equal(g.s.fn.cur, undefined, 'the next fortnight waits its turn');
});

test('saved and reloaded before the work starts, with a second tap, it ends like the uninterrupted game', () => {
  const run = (interrupt: boolean) => {
    const g = offered();
    const rev = g.s.fn.cur.rev;
    assert.equal(act(g, { do: 'add', a: 'full-fix', s: 0, rev }), undefined);
    if (interrupt) {
      g.s = JSON.parse(JSON.stringify(g.s));
      assert.match(String(act(g, { do: 'add', a: 'full-fix', s: 0, rev })), /plan changed/, 'the second tap carries the old plan number');
      assert.match(String(act(g, { do: 'add', a: 'full-fix', s: 0, rev: g.s.fn.cur.rev })), /Already on the calendar/);
    }
    assert.equal(act(g, { do: 'add', a: 'promotion', s: 4, rev: g.s.fn.cur.rev }), undefined);
    assert.equal(act(g, { do: 'begin', rev: g.s.fn.cur.rev }), undefined);
    wait(g, 9);
    if (interrupt) g.s = JSON.parse(JSON.stringify(g.s));
    wait(g, F.SLOTS * SLOT);
    return g;
  };
  const a = run(false), b = run(true);
  assert.deepEqual(b.s.fn.last.f.ev, a.s.fn.last.f.ev);
  for (const k of ['open', 'closed', 'spent', 'metrics', 'rival', 'evid']) assert.deepEqual(b.s.fn.last.f[k], a.s.fn.last.f[k], k);
  for (const k of ['cash', 'users']) assert.equal(b.s[k], a.s[k], k);
  assert.deepEqual(b.s.fn.before, a.s.fn.before);
  assert.deepEqual(a.s.fn.before.built, ['fix'], 'what was built is remembered');
});

test('a second project for a booked team is refused with the reason, and nothing is charged or cancelled', () => {
  const g = offered();
  // an account that asked for its own integration brings the second two-week project
  g.s.fn = undefined;
  g.s.accts = [{ id: 'a1', n: 'Ratna Stores', share: 0.2, sat: 60, want: 'api', since: 0 }];
  wait(g, 120);
  assert.ok(info(g).cur.actions.some((a: any) => a.n === 'Connect Ratna Stores'));
  assert.equal(act(g, { do: 'add', a: 'full-fix', s: 0, rev: g.s.fn.cur.rev }), undefined);
  const before = JSON.stringify([g.s.fn, g.s.cash, g.s.led]);
  assert.match(String(act(g, { do: 'add', a: 'big-account', s: 2, rev: g.s.fn.cur.rev })), /already booked/);
  assert.equal(JSON.stringify([g.s.fn, g.s.cash, g.s.led]), before);
  const blocked = info(g).cur.actions.find((a: any) => a.id === 'big-account');
  assert.deepEqual(blocked.slots, []);
  assert.deepEqual(blocked.blockedBy, [{ n: 'Rebuild settlement reports', from: 1, to: 10 }], 'the screen can show who has the team');
});

test('what the founder finds on the calls stops the fortnight until it is read, and opens the narrower fix', () => {
  const g = offered();
  assert.equal(act(g, { do: 'add', a: 'call-customers', s: 0, rev: g.s.fn.cur.rev }), undefined);
  assert.equal(act(g, { do: 'begin', rev: g.s.fn.cur.rev }), undefined);
  wait(g, 30);
  assert.equal(g.s.fn.cur.at, 1, 'half a month of clock went by and the fortnight is still on Monday');
  const v = info(g);
  assert.match(v.cur.hold.text, /closing time/);
  assert.ok(!v.cur.actions.some((a: any) => a.id === 'narrow-fix' && a.slots.length), 'not until it has been read');
  assert.equal(act(g, { do: 'go', rev: g.s.fn.cur.rev }), undefined);
  assert.ok(info(g).cur.actions.find((a: any) => a.id === 'narrow-fix').slots.includes(1));
  assert.equal(act(g, { do: 'add', a: 'narrow-fix', s: 1, rev: g.s.fn.cur.rev }), undefined);
  wait(g, F.SLOTS * SLOT + 3);
  assert.deepEqual(g.s.fn.before.known, ['cause']);
  assert.deepEqual(g.s.fn.before.built, ['pilot']);
  // the next fortnight starts from that: the pilot has run, so it is not offered a second time; the whole fix is,
  // and the calls have nothing new to say
  next(g);
  const again = info(g).cur;
  assert.ok(!again.actions.some((a: any) => a.id === 'narrow-fix'), 'a pilot that has run stops nothing more');
  assert.ok(again.actions.find((a: any) => a.id === 'full-fix').slots.includes(0));
  assert.equal(act(g, { do: 'add', a: 'call-customers', s: 0, rev: g.s.fn.cur.rev }), undefined);
  assert.equal(act(g, { do: 'begin', rev: g.s.fn.cur.rev }), undefined);
  wait(g, F.SLOTS * SLOT + 3);
  assert.ok(g.s.fn.last.f.ev.some((e: any) => e.k === 'nothing-new'));
});

test('a founder who heard the cause and did nothing about it is offered the narrow fix from Monday the next time', () => {
  const g = offered();
  assert.equal(act(g, { do: 'add', a: 'call-customers', s: 0, rev: g.s.fn.cur.rev }), undefined);
  assert.equal(act(g, { do: 'begin', rev: g.s.fn.cur.rev }), undefined);
  wait(g, 30);
  assert.equal(act(g, { do: 'go', rev: g.s.fn.cur.rev }), undefined);
  wait(g, F.SLOTS * SLOT + 3);
  assert.deepEqual([g.s.fn.before.known, g.s.fn.before.built], [['cause'], []]);
  next(g);
  assert.ok(info(g).cur.actions.find((a: any) => a.id === 'narrow-fix').slots.includes(0), 'what was heard is still known');
});

test('the fund that was promised a report and did not get one comes back, by name, with a decision', () => {
  const g = company();
  // in talks with one investor, whose own next step is far off
  g.s.fr = { g: 0, lead: 'team', story: 0, intros: 0, inv: [{ id: 'kaveri', st: 'meeting', at: 1e9, warm: 0, bonus: 0 }], sheets: [], dd: null, start: 0 };
  wait(g, 121);
  g.s.fn.before = { owed: { what: 'fix', who: 'Kaveri Angels' } };
  // offered again with the promise on file
  delete g.s.fn.cur;
  g.s.fn.at = -9;
  wait(g, 120);
  const v = info(g).cur;
  assert.deepEqual(v.meeting, { slot: 14, who: 'Kaveri Angels', owes: 'settlement report' });
  assert.ok(v.actions.some((a: any) => a.id === 'prepare-review'));
  assert.equal(act(g, { do: 'add', a: 'prepare-review', s: 0, rev: g.s.fn.cur.rev }), undefined);
  assert.equal(act(g, { do: 'begin', rev: g.s.fn.cur.rev }), undefined);
  wait(g, F.SLOTS * SLOT + 3);
  const inv = () => g.s.fr.inv.find((x: any) => x.id === 'kaveri');
  assert.ok(inv().bonus < 0, 'a prepared review does not stand in for the report');
  assert.match(info(g).last.line, /Kaveri Angels asked for the missing report/);
  assert.equal(info(g).follow, null, 'not the same day');
  wait(g, 120);
  const follow = info(g).follow;
  assert.equal(follow.from, 'Kaveri Angels');
  for (const c of follow.c) assert.deepEqual(Object.keys(c), ['k', 'n'], 'an answer is its own words, with nothing said for or against it');
  const was = inv().bonus, morale = g.s.morale;
  assert.equal(act(g, { do: 'recommit' }), undefined);
  assert.equal(inv().bonus, was + 2);
  assert.ok(g.s.morale < morale);
  assert.deepEqual(g.s.fn.before.owed, { what: 'fix', who: 'Kaveri Angels', id: 'kaveri' });
  assert.equal(info(g).follow, null);
  assert.equal(act(g, { do: 'recommit' }), 'not now', 'answered once');
});

test('an old save with no fortnight in it loads, plays and is offered one', () => {
  const g = company();
  assert.equal(g.s.fn, undefined);
  assert.equal(act(g, { do: 'begin', rev: 0 }), 'no fortnight');
  g.s = JSON.parse(JSON.stringify(g.s));
  wait(g, 121);
  assert.equal(g.s.fn.cur.st, 'plan');
  assert.ok(E.publicState(g.s).fn.cur, 'and the browser is sent it');
  assert.throws(() => Action.parse({ type: 'fortnight', do: 'add', a: 'Rebuild Reports', s: 0, rev: 0 }), 'an action is named by its id, never by its words');
  assert.throws(() => Action.parse({ type: 'fortnight', do: 'add', a: 'full-fix', s: 20, rev: 0 }));
});

test('with no round open, the review is with the largest shareholder, and what they make of it moves the board', () => {
  const holders = (g: Game) => (g.s.cap = [...(g.s.cap || []).filter((x: any) => x.kind !== 'inv'), { n: 'Anil Rao', p: 5, kind: 'inv' }, { n: 'Deccan Seed Fund', p: 12, kind: 'inv' }]);
  const g = company();
  holders(g);
  wait(g, 121);
  assert.equal(g.s.fr, undefined, 'nobody is being pitched');
  let v = info(g).cur;
  assert.deepEqual(v.meeting, { slot: 14, who: 'Deccan Seed Fund', owes: '' });
  assert.match(v.opening.notes.join(' '), /Deccan Seed Fund will meet you next Wednesday\./);
  // the first review: nothing was promised, the problem is there, so they ask to see it fixed by the next one
  const board = () => g.s.boardConf || 0;
  let was = board();
  assert.equal(act(g, { do: 'add', a: 'prepare-review', s: 0, rev: g.s.fn.cur.rev }), undefined);
  assert.equal(act(g, { do: 'begin', rev: g.s.fn.cur.rev }), undefined);
  wait(g, F.SLOTS * SLOT + 3);
  assert.match(info(g).last.line, /Deccan Seed Fund asked to see the settlement report at the next review/);
  assert.deepEqual(g.s.fn.before.owed, { what: 'fix', who: 'Deccan Seed Fund', id: 'cap:Deccan Seed Fund' });
  assert.equal(board(), was + 1, 'a prepared review, with nothing owed yet');
  // the second review: it was promised, and it is not there
  next(g);
  v = info(g).cur;
  assert.equal(v.meeting.owes, 'settlement report');
  was = board();
  assert.equal(act(g, { do: 'begin', rev: g.s.fn.cur.rev }), undefined);
  wait(g, F.SLOTS * SLOT + 3);
  assert.ok(board() < was, 'a promise missed, and nobody prepared');
  wait(g, 120);
  assert.equal(info(g).follow.from, 'Deccan Seed Fund');
  was = board();
  assert.equal(act(g, { do: 'withdraw' }), undefined);
  assert.ok(board() < was);
  assert.equal(g.s.fn.before.owed, undefined);

  // kept: the fix is there on the day
  const k = company();
  holders(k);
  wait(k, 121);
  k.s.fn.before = { owed: { what: 'fix', who: 'Deccan Seed Fund' } };
  delete k.s.fn.cur;
  k.s.fn.at = -9;
  wait(k, 120);
  const start = k.s.boardConf || 0;
  assert.equal(act(k, { do: 'add', a: 'full-fix', s: 0, rev: k.s.fn.cur.rev }), undefined);
  assert.equal(act(k, { do: 'add', a: 'prepare-review', s: 2, rev: k.s.fn.cur.rev }), undefined);
  assert.equal(act(k, { do: 'begin', rev: k.s.fn.cur.rev }), undefined);
  wait(k, 30);
  // a shareholder who sells out before the review has no view of it
  const sold = JSON.parse(JSON.stringify(k.s));
  wait(k, F.SLOTS * SLOT);
  assert.equal(k.s.boardConf || 0, start + 3);
  assert.match(info(k).last.line, /Deccan Seed Fund saw the settlement report at Wednesday’s meeting/);
  const gone: Game = { s: sold, now: k.now - F.SLOTS * SLOT * 1000 };
  gone.s.cap = gone.s.cap.filter((x: any) => x.n !== 'Deccan Seed Fund');
  wait(gone, F.SLOTS * SLOT);
  assert.equal(gone.s.boardConf || 0, start);
});

test('an investor being pitched comes before a shareholder', () => {
  const g = company();
  g.s.cap = [...(g.s.cap || []), { n: 'Deccan Seed Fund', p: 12, kind: 'inv' }];
  g.s.fr = { g: 0, lead: 'team', story: 0, intros: 0, inv: [{ id: 'kaveri', st: 'meeting', at: 1e9, warm: 0, bonus: 0 }], sheets: [], dd: null, start: 0 };
  wait(g, 121);
  assert.equal(info(g).cur.meeting.who, 'Kaveri Angels');
});
