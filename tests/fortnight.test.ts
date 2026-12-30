// The founder's fortnight, as rules alone (lib/engine/fortnight.ts, lib/engine/fortnight-squeeze.ts).
// The figures are the fixtures of the design brief: three plans from one save, a healthier company, a poorer one.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../lib/engine/fortnight.ts';
import * as U from '../lib/engine/fortnight-squeeze.ts';
import { promiseTarget, reviewTarget } from '../lib/engine/investor-review.ts';

type Step = [action: string, slot: number];
const MON_AM = 0, MON_PM = 1, TUE_AM = 2, WED_AM = 4;

/** Play a plan to the end the way the game does: schedule, run, and carry on after anything found. */
function play(kind: Parameters<typeof U.fixture>[0], steps: Step[], opts: { after?: Record<string, Step[]>; cash?: number } = {}) {
  const f = F.open(U.ID, U.fixture(kind));
  let cash = opts.cash ?? f.sit.cash;
  for (const [a, s] of steps) assert.deepEqual(F.schedule(f, U.actions(f), { a, s, rev: f.rev }, cash), { ok: true }, a);
  for (let guard = 0; !f.done && guard < 9; guard++) {
    cash -= F.advance(f, U.actions(f), F.SLOTS, cash);
    if (f.hold) {
      const fact = f.hold.fact;
      assert.deepEqual(F.resume(f, f.rev), { ok: true });
      for (const [a, s] of opts.after?.[fact] || []) assert.deepEqual(F.schedule(f, U.actions(f), { a, s, rev: f.rev }, cash), { ok: true }, a);
    }
  }
  assert.ok(f.done);
  return { f, cash };
}
const PLAN_1: Step[] = [['full-fix', MON_AM], ['lend-support', TUE_AM], ['prepare-review', WED_AM]];
const PLAN_2: Step[] = [['big-account', MON_AM], ['promotion', TUE_AM], ['prepare-review', WED_AM]];
const PLAN_3: Step[] = [['call-customers', MON_AM], ['lend-support', TUE_AM], ['prepare-review', WED_AM]];
const PLAN_3_AFTER = { cause: [['narrow-fix', MON_PM]] as Step[] };

test('three plans from the same save end at 20, 170 and 35 open complaints', () => {
  const one = play('strained', PLAN_1).f;
  assert.equal(one.open, 20);
  assert.equal(F.founderUsed(one, U.actions(one)), 4);
  assert.equal(one.meet!.kept, true, 'the report started on day one is there on Tuesday of week two');
  assert.deepEqual(U.carryLines(one).slice(0, 3), ['Delivered the report.', 'Ordinary onboarding fell by 20.', 'The retail chain did not get its integration.']);

  const two = play('strained', PLAN_2);
  assert.equal(two.f.open, 170);
  assert.equal(two.f.metrics.account, 80);
  assert.equal(two.f.metrics.trial, 160);
  assert.equal(two.f.spent, 300000);
  assert.equal(two.cash, 2400000 - 300000, 'the campaign is the only money the fortnight takes: the ledger posts the burn');
  assert.equal(two.f.meet!.kept, false);
  assert.equal(
    U.receiptLine(two.f),
    '80 stores went live. We closed 100 complaints and received 150, leaving 170 open. At Wednesday’s meeting the fund asked for the missing report.',
  );
  assert.ok(U.carryLines(two.f).includes('The fund still lacks the promised report.'));

  const three = play('strained', PLAN_3, { after: PLAN_3_AFTER }).f;
  assert.equal(three.open, 35);
  assert.equal(F.founderUsed(three, U.actions(three)), 4);
  const lines = U.carryLines(three);
  for (const line of ['Pilot stores can reconcile.', 'The engineering team has one week free.', 'The report is still owed.']) assert.ok(lines.includes(line), line);
});

test('every number on the receipt adds up from the events behind it', () => {
  for (const [kind, steps, after] of [['strained', PLAN_1], ['strained', PLAN_2], ['strained', PLAN_3, PLAN_3_AFTER], ['healthy', PLAN_2]] as any[]) {
    const f = play(kind, steps, { after }).f, r = F.receipt(f);
    const sum = (list: F.Ev[], k: string) => list.filter((e) => e.k === k).reduce((n, e) => n + (e.n || 0), 0);
    assert.equal(sum(r.received.from, 'arrived'), r.received.n);
    assert.equal(sum(r.closed.from, 'closed'), r.closed.n);
    assert.equal(r.opened + r.received.n - r.closed.n, r.open.n);
    assert.equal(sum(r.spent.from, 'spend'), r.spent.n);
    for (const m of Object.values(r.metrics)) assert.equal(m.from.reduce((n, e) => n + (e.n || 0), 0), m.n);
    assert.ok(U.receiptLine(f).split('. ').length <= 4);
  }
});

test('a healthier company clears the queue with the growth plan, and is never offered the closing-time fix', () => {
  const sit = U.fixture('healthy');
  assert.ok(!U.actions(F.open(U.ID, sit)).some((a) => a.id === 'full-fix' || a.id === 'narrow-fix'));
  const f = play('healthy', PLAN_2).f;
  assert.equal(f.open, 0, '15 + 30 + 30 + 40 is below what the team can close');
  assert.equal(f.spent, 300000, 'it still spends the money');
  assert.equal(f.metrics.trial, 160, 'and the payers are still only on trial');
  assert.ok(U.outcome(f).trial.kept < 160 * U.READ.unitsPerTrial, 'not all of them come back');

  // calling merchants who do not have the problem finds nothing, and the fix stays off the list
  const called = play('healthy', [['call-customers', MON_AM]]).f;
  assert.ok(called.ev.some((e) => e.k === 'nothing-new'));
  assert.ok(!called.known.includes('cause'));
  assert.ok(!U.actions(called).some((a) => a.id === 'narrow-fix'));
});

test('the fix appears only after the founder has heard it, and the same call teaches nothing twice', () => {
  const f = F.open(U.ID, U.fixture());
  assert.ok(!U.actions(f).some((a) => a.id === 'narrow-fix'));
  assert.equal(F.check(f, U.actions(f), 'narrow-fix', MON_PM, f.sit.cash).ok, false);
  F.schedule(f, U.actions(f), { a: 'call-customers', s: MON_AM, rev: f.rev }, f.sit.cash);
  F.advance(f, U.actions(f), F.SLOTS, f.sit.cash);
  assert.equal(f.at, 1, 'the fortnight waits where the discovery was made');
  assert.deepEqual(f.hold, { fact: 'cause', a: 'call-customers' });
  assert.equal(F.schedule(f, U.actions(f), { a: 'narrow-fix', s: MON_PM, rev: f.rev }, f.sit.cash).ok, false, 'read it first');
  F.resume(f, f.rev);
  assert.ok(U.actions(f).some((a) => a.id === 'narrow-fix'));
  assert.match(U.SCENARIO.words.found('cause', f.sit.w).text, /closing time/);

  // the next fortnight starts from what is known: the same people have nothing new to say
  const next = F.open(U.ID, { ...U.fixture(), known: ['cause'] });
  F.schedule(next, U.actions(next), { a: 'call-customers', s: MON_AM, rev: next.rev }, next.sit.cash);
  F.advance(next, U.actions(next), F.SLOTS, next.sit.cash);
  assert.equal(next.hold, undefined);
  assert.ok(next.ev.some((e) => e.k === 'nothing-new'));
});

test('two projects cannot have the same team: the second is refused and nothing else moves', () => {
  const f = F.open(U.ID, U.fixture());
  assert.equal(F.schedule(f, U.actions(f), { a: 'full-fix', s: MON_AM, rev: f.rev }, f.sit.cash).ok, true);
  const before = JSON.stringify(f);
  assert.deepEqual(F.schedule(f, U.actions(f), { a: 'big-account', s: TUE_AM, rev: f.rev }, f.sit.cash), { ok: false, why: 'booked', team: 'core' });
  assert.equal(JSON.stringify(f), before, 'no time, no money and no booking changed');
  assert.equal(F.founderUsed(f, U.actions(f)), 2);
  assert.deepEqual(F.bookings(f, U.actions(f)), [{ team: 'core', a: 'full-fix', from: 1, to: 10 }], 'the calendar says who has the team');
  // moving unstarted work that cannot go where it is asked keeps it where it was
  assert.equal(F.reschedule(f, U.actions(f), { a: 'full-fix', s: TUE_AM, rev: f.rev }, f.sit.cash).ok, false);
  assert.equal(JSON.stringify(f), before);
  // taking it off frees the team for the other project
  assert.equal(F.unschedule(f, { a: 'full-fix', rev: f.rev }).ok, true);
  assert.equal(F.schedule(f, U.actions(f), { a: 'big-account', s: MON_AM, rev: f.rev }, f.sit.cash).ok, true);
});

test('the founder has four half-days, one place at a time, and work that started cannot be taken back', () => {
  const f = F.open(U.ID, U.fixture());
  const go = (a: string, s: number) => F.schedule(f, U.actions(f), { a, s, rev: f.rev }, f.sit.cash);
  assert.equal(go('full-fix', MON_AM).ok, true);
  assert.deepEqual(go('lend-support', MON_PM), { ok: false, why: 'busy' });
  assert.equal(go('lend-support', TUE_AM).ok, true);
  assert.equal(go('prepare-review', WED_AM).ok, true);
  assert.deepEqual(go('promotion', 6), { ok: false, why: 'time' });
  assert.deepEqual(go('prepare-review', 8), { ok: false, why: 'duplicate' });
  F.advance(f, U.actions(f), 1, f.sit.cash);
  assert.deepEqual(F.unschedule(f, { a: 'full-fix', rev: f.rev }), { ok: false, why: 'started' });
  assert.equal(F.unschedule(f, { a: 'prepare-review', rev: f.rev }).ok, true, 'unstarted work can still change');
  assert.deepEqual(F.schedule(f, U.actions(f), { a: 'prepare-review', s: 0, rev: f.rev }, f.sit.cash), { ok: false, why: 'past' });
  assert.deepEqual(F.schedule(f, U.actions(f), { a: 'prepare-review', s: 14, rev: f.rev }, f.sit.cash), { ok: false, why: 'late' }, 'not after the meeting');
  // time may be left unallocated
  F.advance(f, U.actions(f), F.SLOTS, f.sit.cash);
  assert.ok(f.done);
  assert.ok(F.carry(f, U.actions(f)).some((c) => c.id === 'time-unused' && c.n === 1));
});

test('with ₹2 lakh the ₹3 lakh campaign cannot start, the rest of the plan stays, and no smaller pilot is invented', () => {
  const f = F.open(U.ID, U.fixture('short'));
  assert.equal(F.schedule(f, U.actions(f), { a: 'full-fix', s: MON_AM, rev: f.rev }, f.sit.cash).ok, true);
  const before = JSON.stringify(f);
  assert.deepEqual(F.schedule(f, U.actions(f), { a: 'promotion', s: TUE_AM, rev: f.rev }, f.sit.cash), { ok: false, why: 'cash' });
  assert.equal(JSON.stringify(f), before);
  assert.deepEqual(U.actions(f).filter((a) => a.tag === 'campaign').map((a) => a.id), ['promotion']);

  // money that was there when it was planned and gone when the day came: that work does not start, the rest does
  const g = F.open(U.ID, U.fixture());
  F.schedule(g, U.actions(g), { a: 'promotion', s: TUE_AM, rev: g.rev }, g.sit.cash);
  F.schedule(g, U.actions(g), { a: 'lend-support', s: WED_AM, rev: g.rev }, g.sit.cash);
  assert.equal(F.advance(g, U.actions(g), F.SLOTS, 200000), 0);
  assert.equal(g.spent, 0);
  assert.equal(g.plan.find((i) => i.a === 'promotion')!.st, 'void');
  assert.equal(g.plan.find((i) => i.a === 'lend-support')!.st, 'done');
  assert.equal(g.metrics.trial, undefined);
  assert.ok(U.carryLines(g).some((l) => /did not start/.test(l)));
});

test('saved before the meeting, reloaded and submitted twice, it ends exactly like an uninterrupted run', () => {
  const straight = play('strained', PLAN_2).f;

  let f = F.open(U.ID, U.fixture());
  let cash = f.sit.cash;
  for (const [a, s] of PLAN_2.slice(0, 2)) F.schedule(f, U.actions(f), { a, s, rev: f.rev }, cash);
  cash -= F.advance(f, U.actions(f), 3, cash);
  f = JSON.parse(JSON.stringify(f)); // the save
  const seen = f.rev;
  assert.equal(F.schedule(f, U.actions(f), { a: 'prepare-review', s: WED_AM, rev: seen }, cash).ok, true);
  const once = JSON.stringify(f);
  assert.deepEqual(F.schedule(f, U.actions(f), { a: 'prepare-review', s: WED_AM, rev: seen }, cash), { ok: false, why: 'stale' }, 'the second tap');
  assert.deepEqual(F.schedule(f, U.actions(f), { a: 'prepare-review', s: WED_AM, rev: f.rev }, cash), { ok: false, why: 'duplicate' });
  assert.equal(JSON.stringify(f), once);
  f = JSON.parse(JSON.stringify(f));
  cash -= F.advance(f, U.actions(f), 9, cash);
  f = JSON.parse(JSON.stringify(f));
  cash -= F.advance(f, U.actions(f), F.SLOTS, cash);

  assert.equal(cash, 2400000 - 300000, 'charged once');
  assert.deepEqual(f.ev, straight.ev, 'the same events on the same half-days');
  for (const k of ['open', 'closed', 'spent', 'metrics', 'meet', 'rival', 'evid', 'got', 'plan'] as const) assert.deepEqual(f[k], straight[k], k);
  assert.equal(U.receiptLine(f), U.receiptLine(straight));
});

test('the order of the buttons, their words and the AI decide nothing', () => {
  const base = play('strained', PLAN_2).f;
  // the same plan entered in another order, against a list of actions shown in another order
  const f = F.open(U.ID, U.fixture());
  let cash = f.sit.cash;
  const shuffled = () => [...U.actions(f)].reverse();
  for (const [a, s] of [...PLAN_2].reverse()) assert.equal(F.schedule(f, shuffled(), { a, s, rev: f.rev }, cash).ok, true);
  cash -= F.advance(f, shuffled(), F.SLOTS, cash);
  const sorted = (x: F.Fortnight) => ({ ...x, plan: [...x.plan].sort((a, b) => (a.a < b.a ? -1 : 1)), rev: 0 });
  assert.deepEqual(sorted(f), sorted(base));
  // words are looked up by id and never read by the rules
  const src = String(F.schedule) + String(F.advance) + String(F.check);
  assert.ok(!/WORDS|\.label|\.n\b.*===/.test(src));
  for (const a of U.actions(base)) assert.ok(U.WORDS[a.id], a.id + ' has words');
});

test('the options never carry a grade, a chance, a size or a recommendation', () => {
  const sit = U.fixture();
  for (const a of U.actions({ sit, known: ['cause'] })) {
    const w = U.WORDS[a.id](sit.w), text = [w.n, w.t].join(' ');
    assert.deepEqual(Object.keys(w).sort(), ['n', 's', 't'], a.id + ' says what it is and nothing for or against it');
    assert.ok(!/\d+ ?%|recommended|best|likely|chance|odds/i.test(text), a.id);
    for (const size of Object.values(sit.n)) if (size > 9) assert.ok(!text.includes(String(size)), `${a.id} shows ${size}`);
  }
});

test('the rival pays for its cashback, and cannot run a second week it cannot afford', () => {
  const answered = play('strained', PLAN_2).f;
  assert.deepEqual(answered.rival, { budget: 200000, weeks: 2 }, 'it answers a cashback pilot with a second week');
  assert.equal(answered.metrics.toRival, 60);
  const quiet = play('strained', PLAN_1).f;
  assert.deepEqual(quiet.rival, { budget: 500000, weeks: 1 }, 'left alone, it keeps its money');
  assert.equal(quiet.metrics.toRival, 30);
  const sit = U.fixture();
  sit.rival!.budget = 100000;
  const f = F.open(U.ID, sit);
  for (const [a, s] of PLAN_2) F.schedule(f, U.actions(f), { a, s, rev: f.rev }, sit.cash);
  F.advance(f, U.actions(f), F.SLOTS, sit.cash);
  assert.deepEqual(f.rival, { budget: 100000, weeks: 1 });
  assert.ok(f.ev.some((e) => e.k === 'rival-broke'));
  assert.equal(f.metrics.toRival, 30);
});

test('things due on the same day are read on that day, in a fixed order, even if nobody looks until later', () => {
  // the meeting, a delivery and the rival all fall on fixed half-days: playing to the end in one go, or a slot at a
  // time with the founder away, reads the same evidence at the same moment
  const slow = F.open(U.ID, U.fixture());
  for (const [a, s] of PLAN_1) F.schedule(slow, U.actions(slow), { a, s, rev: slow.rev }, slow.sit.cash);
  for (let s = 1; s <= F.SLOTS; s++) F.advance(slow, U.actions(slow), s, slow.sit.cash);
  const fast = play('strained', PLAN_1).f;
  assert.deepEqual(slow.ev, fast.ev);
  assert.deepEqual(fast.meet, { s: 14, kept: true, prepared: true, evid: ['fix'], open: fast.meet!.open });
  const at = (k: string) => fast.ev.findIndex((e) => e.k === k);
  assert.ok(at('evidence') < at('meeting'), 'the report existed before the meeting read it');
  // preparing a review does not make a missing report appear
  const prepared = play('strained', PLAN_2).f;
  assert.deepEqual([prepared.meet!.prepared, prepared.meet!.kept], [true, false]);
  assert.ok(U.outcome(prepared).fund < U.outcome(fast).fund);
  // within one slot: meeting, then starts, then arrivals, then closures, then deliveries
  const order = ['meeting', 'start', 'arrived', 'closed', 'done'];
  for (let s = 0; s < F.SLOTS; s++) {
    const kinds = fast.ev.filter((e) => e.s === s).map((e) => order.indexOf(e.k)).filter((i) => i >= 0);
    assert.deepEqual(kinds, [...kinds].sort((a, b) => a - b), 'slot ' + s);
  }
});

test('a signed promise to halve churn is met at 4% and missed at 4.1%; sales cannot stand in for it; no signature, no promise', () => {
  const start = { burn: 900, sales: 100, churn: 8, discount: 0, concentration: 0.2, launches: 1, payback: 12 };
  const target = promiseTarget('own_churn_hi', start)!;
  assert.equal(target.months, 6);
  assert.equal(reviewTarget(target, { ...start, churn: 4 }).kept, true);
  assert.equal(reviewTarget(target, { ...start, churn: 4.1 }).kept, false);
  assert.equal(reviewTarget(target, { ...start, churn: 8, sales: 200 }).kept, false);
  assert.equal(promiseTarget('churn_hi', start), null, 'an answer that was not a promise sets no target');
});

test('the same actions end differently in a different company', () => {
  const strained = play('strained', PLAN_2).f, healthy = play('healthy', PLAN_2).f;
  assert.deepEqual(strained.plan.map((i) => [i.a, i.s]), healthy.plan.map((i) => [i.a, i.s]));
  assert.deepEqual([strained.open, healthy.open], [170, 0]);
  assert.ok(U.outcome(strained).units < U.outcome(healthy).units, 'merchants left behind leave');
  assert.ok(U.outcome(strained).trial.kept < U.outcome(healthy).trial.kept, 'and fewer trial payers come back');
});

test('a company reads into a situation from its own figures, and only what fits it is offered', () => {
  const facts: F.Facts = {
    sector: 'upi', units: 5000, cash: 3000000, burn: 500000, costs: 500000, health: 60, city: 'Hyderabad',
    staff: { eng: 4, sup: 3, rep: 3 }, people: { ops: 'Ananya', tech: 'Kabir' }, roles: { ops: 'Settlement operations', tech: 'Payments engineer' },
  };
  const sit = U.read(facts)!;
  const ids = (s: any) => U.actions({ sit: s, known: s.known }).map((a) => a.id);
  assert.deepEqual(ids(sit), ['call-customers', 'full-fix', 'promotion', 'lend-support', 'work-weekend'], 'no account asked, no fund coming: neither is offered');
  const full = U.read({ ...facts, account: { id: 'a1', n: 'Ratna Stores', share: 0.3 }, investor: { id: 'i1', n: 'Blume' }, before: { owed: { what: 'fix', who: 'Blume' } }, people: { ...facts.people, fin: 'Meera' } })!;
  assert.deepEqual(ids(full), ['call-customers', 'full-fix', 'promotion', 'big-account', 'prepare-review', 'lend-support', 'work-weekend']);
  assert.equal(full.meeting!.promised, 'fix');
  assert.equal(U.WORDS['big-account'](full.w).n, 'Connect Ratna Stores');
  assert.equal(U.opening(full).lines[0].from, 'Ananya, settlement operations');
  assert.equal(U.opening(full).lines[1].from, 'Kabir, payments engineer');
  // an investor who was promised nothing asks for the fix if it is not there
  const asked = U.read({ ...facts, investor: { id: 'i1', n: 'Blume' } })!;
  assert.deepEqual(asked.meeting, { slot: 14, who: 'Blume', wants: 'fix' });
  // nobody in finance: the founder prepares the review alone, for twice the time
  assert.equal(U.actions({ sit: asked, known: [] }).find((a) => a.id === 'prepare-review')!.halfDays, 2);
  // a repaired defect is gone from the queue, and with it the work that repaired it
  const fixed = U.read({ ...facts, account: { id: 'a1', n: 'Ratna Stores', share: 0.3 }, before: { built: ['fix'] } })!;
  assert.equal(fixed.cases.arrive.defect, undefined);
  assert.ok(!ids(fixed).includes('full-fix'));
  // and with nothing pulling against anything else, there is no fortnight to plan
  assert.equal(U.read({ ...facts, before: { built: ['fix'] } }), null);
  // what support can close follows operations health, at any size, and a carried queue is capped
  for (const units of [600, 5000, 500000]) {
    const well = U.read({ ...facts, units, health: 95 })!, badly = U.read({ ...facts, units, health: 20 })!;
    assert.ok(well.cases.close > badly.cases.close && well.cases.arrive.ordinary < badly.cases.arrive.ordinary, String(units));
    assert.ok(well.cases.close >= well.cases.arrive.ordinary, 'a healthy company keeps up with everything but the unfound cause');
    assert.ok(U.read({ ...facts, units, before: { open: 1e9 } })!.cases.open <= 3 * (badly.cases.arrive.ordinary + badly.cases.arrive.defect));
    // lending people costs a small share of new customers, never a fifth of the company
    if (units >= 5000) assert.ok(well.n.lendLess * U.READ.unitsPerCustomer <= units * 0.02, String(units));
  }
  assert.equal(U.read({ ...facts, staff: { sup: 3 } }), null);
  assert.equal(U.read({ ...facts, sector: 'not-a-business' }), null);
  // every reading plays to the end without a negative or fractional count
  for (const health of [20, 60, 95]) for (const units of [600, 5000, 80000]) {
    const s = U.read({ ...facts, health, units, account: { id: 'a', n: 'C', share: 0.2 } })!, f = F.open(U.ID, s);
    for (const a of ['big-account', 'promotion']) F.schedule(f, U.actions(f), { a, s: a === 'big-account' ? 0 : 2, rev: f.rev }, 1e9);
    F.advance(f, U.actions(f), F.SLOTS, 1e9);
    for (const n of [f.open, f.closed, f.spare, ...Object.values(f.got), ...Object.values(f.metrics)]) assert.ok(Number.isInteger(n) && (n >= 0 || n === f.metrics.less), String(n));
  }
});
