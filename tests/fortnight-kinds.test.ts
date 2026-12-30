// A fortnight does not work the same way in every kind of business (lib/engine/fortnight-kinds.ts). The same company
// figures are read as a software company, a payments company, a kitchen, a brand and a scooter maker, and each
// difference is checked for its direction. The last test checks that the plan that does best is not the same everywhere.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
import * as F from '../lib/engine/fortnight.ts';
import * as U from '../lib/engine/fortnight-squeeze.ts';
import { KINDS, kindName, kindOf } from '../lib/engine/fortnight-kinds.ts';

const facts = (sector: string, more: Partial<F.Facts> = {}): F.Facts => ({
  sector, units: 20000, cash: 5e7, burn: 2e6, costs: 4e6, health: 60, city: 'Hyderabad',
  staff: { eng: 4, sup: 3, rep: 3, ops: 1 }, people: { ops: 'Ananya', tech: 'Kabir' }, standing: { ops: true, tech: true },
  rival: { n: 'A rival', strength: 0.5 }, account: { id: 'a', n: 'the account', share: 0.2 }, ...more,
});
const read = (sector: string, more?: Partial<F.Facts>) => U.read(facts(sector, more))!;
type Step = [string, number];
function play(sit: F.Situation, steps: Step[], after: Step[] = []) {
  const f = F.open(U.ID, sit);
  let cash = sit.cash;
  for (const [a, s] of steps) F.schedule(f, U.actions(f), { a, s, rev: f.rev }, cash);
  for (let i = 0; !f.done && i < 9; i++) {
    cash -= F.advance(f, U.actions(f), F.SLOTS, cash);
    if (f.hold) {
      F.resume(f, f.rev);
      for (const [a, s] of after) F.schedule(f, U.actions(f), { a, s, rev: f.rev }, cash);
    }
  }
  return f;
}
/** What a plan changed, against the same two weeks left alone: customers (with those from an offer who stay) and the company's name. */
function moved(sit: F.Situation, steps: Step[], after: Step[] = []) {
  const o = U.outcome(play(sit, steps, after)), b = U.outcome(F.untouched(U.SCENARIO, sit));
  return { customers: o.units - b.units + o.trial.kept, name: o.hype - b.hype };
}
const offered = (sit: F.Situation, known: string[] = []) => U.actions({ sit, known }).map((a) => a.id);
const def = (sit: F.Situation, id: string, known: string[] = []) => U.actions({ sit, known }).find((a) => a.id === id)!;

test('every sector in the game is one of the kinds', () => {
  for (const s of E.SECTORS as any[]) assert.ok(KINDS[kindName(s.id)], s.id);
  assert.deepEqual(['saas', 'upi', 'qcom', 'skincare', 'coffee', 'ev', 'health', 'edtech', 'prop'].map(kindName), ['software', 'fintech', 'marketplace', 'brand', 'food', 'hardware', 'health', 'edu', 'property']);
});

test('a software fix reaches everyone at once; a redesign does nothing for what is already out there', () => {
  const stops = (sector: string) => [read(sector).n.fixStops, read(sector).n.narrowStops];
  for (const sector of ['saas', 'upi']) assert.ok(stops(sector)[0] > stops(sector)[1], sector + ': the whole fix stops more than the narrow one');
  assert.equal(stops('ev')[0], 0, 'a new charging controller changes no scooter already on the road');
  assert.ok(stops('ev')[1] > 0, 'the setting pushed to the pilot city does');
  assert.ok(stops('skincare')[0] > 0 && stops('skincare')[0] < stops('skincare')[1], 'a new formula reaches new orders first');
  // and the option says so, in words
  assert.match(U.WORDS['full-fix'](read('ev').w).t, /not what is already out there/);
  assert.match(U.WORDS['full-fix'](read('skincare').w).t, /new orders first/);
  assert.doesNotMatch(U.WORDS['full-fix'](read('saas').w).t, /out there|new orders/);
  // this fortnight, in a scooter company, the field workaround beats the redesign on customers and on the company's name
  const ev = read('ev');
  const narrow = moved(ev, [['call-customers', 0]], [['narrow-fix', 1]]), full = moved(ev, [['full-fix', 0]]);
  assert.ok(narrow.customers > full.customers && narrow.name > full.name, JSON.stringify({ narrow, full }));
  // in a payments company it is the other way round
  const upi = read('upi');
  assert.ok(moved(upi, [['full-fix', 0]]).customers > moved(upi, [['call-customers', 0]], [['narrow-fix', 1]]).customers);
});

test('a kitchen changes how it works in a week; an engineering team needs both, and a redesign is not ready for Wednesday', () => {
  const days = (sector: string) => (def(read(sector), 'full-fix').book![0] as any).days;
  assert.equal(days('coffee'), 5);
  assert.equal(days('chips'), 5);
  for (const sector of ['saas', 'upi', 'ev', 'health']) assert.equal(days(sector), 10, sector);
  assert.ok(!offered(read('coffee'), ['cause']).includes('narrow-fix'), 'with the whole fix this quick there is no narrow one');
  assert.ok(offered(read('saas'), ['cause']).includes('narrow-fix'));
  // so a roastery can hear the cause on Monday and still fix all of it, and have its team back for week two
  const coffee = play(read('coffee'), [['call-customers', 0]], [['full-fix', 1]]);
  assert.deepEqual(coffee.plan.map((i) => [i.a, i.st]), [['call-customers', 'done'], ['full-fix', 'done']]);
  assert.deepEqual(F.bookings(coffee, U.actions(coffee)).filter((b) => b.team === 'core').map((b) => [b.from, b.to]), [[1, 5]]);
  // so the same work is ready to show on Wednesday in a software company and not in a scooter company
  const owed = { investor: { id: 'i', n: 'the fund' }, before: { owed: { what: 'fix', who: 'the fund', id: 'i' } } };
  assert.equal(play(read('saas', owed), [['full-fix', 0]]).meet!.kept, true);
  const ev = play(read('ev', owed), [['full-fix', 0]]);
  assert.ok(!ev.evid.some((e) => e.id === 'fix' && e.s <= ev.sit.meeting!.slot), 'not there on Wednesday');
  assert.ok(ev.evid.some((e) => e.id === 'fix'), 'it is built by the end of the fortnight');
});

test('no business is held to a date it cannot meet: what an investor is owed by the review can be shown by then', () => {
  for (const sec of E.SECTORS as any[]) for (const what of ['fix', 'pilot']) {
    const owed = { investor: { id: 'i', n: 'the fund' }, before: { owed: { what, who: 'the fund', id: 'i' } } };
    const sit = read(sec.id, owed), slow = !kindOf(sec.id).fixTakes;
    assert.equal(sit.meeting!.promised, slow ? 'pilot' : 'fix', sec.id);
    // the quickest honest way to it: start the whole fix on Monday, or hear the cause on Monday and pilot the narrow fix
    const f = slow ? play(sit, [['call-customers', 0]], [['narrow-fix', 1]]) : play(sit, [['full-fix', 0]]);
    assert.equal(f.meet!.kept, true, `${sec.id}: the ${sit.meeting!.promised} can be there on Wednesday`);
    assert.equal(U.outcome(f).fund > 0, true, sec.id);
  }
  // a scooter maker is told what it promised in those words, and doing the whole redesign instead is a real choice:
  // the fund is not shown what it was promised on Wednesday, and nothing is left owed once the redesign is done
  const owed = { investor: { id: 'i', n: 'the fund' }, before: { owed: { what: 'fix', who: 'the fund', id: 'i' } } };
  const ev = read('ev', owed);
  assert.match(U.opening(ev).notes.join(' '), /promised the pilot results by then/);
  const redesign = play(ev, [['full-fix', 0]]);
  assert.equal(redesign.meet!.kept, false);
  assert.match(U.receiptLine(redesign), /asked for the missing pilot results/);
  // and the summary agrees with itself: the redesign is done, so nothing is said to be outstanding
  const lines = U.carryLines(redesign).join(' ');
  assert.equal(F.owing(redesign), undefined);
  assert.match(lines, /The fund is no longer owed the pilot results: the whole fix is done\./);
  assert.doesNotMatch(lines, /still lacks|still owed|now expects/);
  assert.deepEqual(F.carry(redesign, U.actions(redesign)).filter((c) => c.id.startsWith('promise')).map((c) => c.id), ['promise-settled']);
  // the same when nothing was promised and the fund only asked: asked on Wednesday, redesign done on Friday
  const asked = play(read('ev', { investor: { id: 'i', n: 'the fund' } }), [['full-fix', 0]]);
  assert.equal(asked.meet!.asked, 'pilot');
  assert.equal(F.owing(asked), undefined);
  assert.doesNotMatch(U.carryLines(asked).join(' '), /now expects|still lacks|still owed/);
  // with nothing done it is still owed, and the summary says so once
  const idle = F.untouched(U.SCENARIO, ev);
  assert.equal(F.owing(idle), 'pilot');
  assert.equal(U.carryLines(idle).filter((l) => /pilot results/.test(l)).join(' '), 'The fund still lacks the promised pilot results.');
  // once the pilot has run there is nothing more a redesign can show by a Wednesday, so nothing is asked for
  const after = read('ev', { ...owed, before: { ...owed.before, built: ['pilot'] } });
  assert.deepEqual(after.meeting, { slot: 14, who: 'the fund' });
  // and a payments company is still promised the report itself
  assert.match(U.opening(read('upi', owed)).notes.join(' '), /promised the settlement report by then/);
});

test('an unanswered problem costs a payments company its customers and a scooter maker its name', () => {
  const alone = (sector: string) => U.outcome(F.untouched(U.SCENARIO, read(sector)));
  const [upi, saas, ev, brand] = ['upi', 'saas', 'ev', 'skincare'].map(alone);
  assert.equal(upi.open, ev.open, 'the same queue');
  assert.ok(upi.parts.leaving > saas.parts.leaving && saas.parts.leaving > ev.parts.leaving, 'switching apps is one tap; a customer of yours is locked in; a scooter is already bought');
  assert.ok(ev.hype < upi.hype && brand.hype < saas.hype, 'people who cannot leave tell everyone');
});

test('an offer brings a brand a crowd that mostly goes, and a software company a few who mostly stay', () => {
  const well = { health: 95, before: { built: ['fix'] } };
  const offer = (sector: string) => {
    const sit = read(sector, well), f = play(sit, [['promotion', 0]]), o = U.outcome(f);
    return { came: f.metrics.trial, stayed: o.trial.kept / U.READ.unitsPerTrial / f.metrics.trial, toRival: f.metrics.toRival, cases: sit.n.promoCases };
  };
  const saas = offer('saas'), brand = offer('skincare'), upi = offer('upi'), qcom = offer('qcom');
  assert.ok(brand.came > saas.came * 2, 'a free sample brings more people than a free month of software');
  assert.ok(saas.stayed > brand.stayed * 2, 'and more of the software trials stay');
  assert.ok(upi.stayed < saas.stayed, 'cashback payers leave with the cashback');
  assert.ok(brand.toRival > saas.toRival, 'a rival’s answer bites harder where switching is a shelf away');
  assert.ok(qcom.cases > saas.cases, 'an offer fills the riders and stores that were already stretched');
});

test('people from sales can help a software support desk, and can hardly help a clinic or a service centre', () => {
  const closes = (sector: string) => read(sector).n.lendCloses;
  assert.ok(closes('saas') > closes('coffee') && closes('coffee') > closes('ev') && closes('ev') > closes('health'));
  assert.match(U.WORDS['lend-support'](read('health').w).t, /as far as people from sales can/);
  assert.doesNotMatch(U.WORDS['lend-support'](read('saas').w).t, /as far as/);
});

test('one account is a larger part of a scooter maker than of a skincare brand, served or kept waiting', () => {
  const ev = read('ev'), brand = read('skincare');
  assert.ok(ev.n.accountCount > brand.n.accountCount * 2);
  assert.ok(ev.n.kMissUnits > brand.n.kMissUnits * 3);
  const waiting = (sit: F.Situation) => U.outcome(F.untouched(U.SCENARIO, sit)).parts.waiting;
  assert.equal(waiting(ev), ev.n.kMissUnits, 'an account that asked and was ignored takes business elsewhere');
  assert.equal(U.outcome(play(ev, [['big-account', 0]])).parts.waiting, 0);
  assert.equal(waiting(read('ev', { account: undefined })), 0, 'nobody asked, nobody waits');
});

test('the plan that does best is not the same in every kind of business', () => {
  const PLANS: Record<string, [Step[], Step[]]> = {
    'fix first': [[['full-fix', 0], ['lend-support', 2]], []],
    'hear it, then fix it': [[['call-customers', 0]], [['full-fix', 1], ['narrow-fix', 1]]],
    'serve the account and run the offer': [[['big-account', 0], ['promotion', 2]], []],
    'run the offer': [[['promotion', 0], ['lend-support', 1]], []],
  };
  const best = (sector: string) => {
    const sit = read(sector);
    return Object.entries(PLANS).map(([n, [steps, after]]) => [n, moved(sit, steps, after).customers] as const).sort((a, b) => b[1] - a[1])[0][0];
  };
  const winners = Object.fromEntries(['saas', 'upi', 'qcom', 'skincare', 'coffee', 'ev', 'health', 'edtech', 'prop'].map((s) => [s, best(s)]));
  assert.ok(new Set(Object.values(winners)).size >= 3, JSON.stringify(winners));
  assert.equal(winners.upi, 'fix first', 'a payments company bleeds customers until the cause is gone');
  assert.equal(winners.coffee, 'hear it, then fix it', 'a roastery can hear the cause and fix all of it in the same fortnight');
  assert.equal(winners.ev, 'serve the account and run the offer', 'a fleet order is a third of a scooter maker’s sales, and a redesign helps nobody this month');
  assert.notEqual(winners.saas, winners.upi);
  // and running an offer into a queue that is already behind is the worst of these everywhere
  for (const sector of Object.keys(winners)) {
    const sit = read(sector);
    const offer = moved(sit, ...PLANS['run the offer']).customers;
    assert.ok(offer < moved(sit, ...PLANS['fix first']).customers || kindOf(sector).fixNow < 1, sector);
  }
});

test('the brief’s fixtures carry no kind, so they play exactly as before', () => {
  const sit = U.fixture();
  assert.ok(!('kFixDays' in sit.n));
  assert.deepEqual([(def(sit, 'full-fix').book![0] as any).days, def(sit, 'full-fix').takes], [10, 7]);
  assert.equal(U.outcome(play(sit, [['full-fix', 0], ['lend-support', 2], ['prepare-review', 4]])).hype, 0);
});
