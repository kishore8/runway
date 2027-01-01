// The longer arcs inside the fortnight (the brief's third delivery, in part): the founder's own stamina, and the
// market's money reaching the rival and the investor as it reaches the company (lib/engine/fortnight-squeeze.ts).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
import { Action } from '../lib/game/action-schema.ts';
import * as F from '../lib/engine/fortnight.ts';
import * as U from '../lib/engine/fortnight-squeeze.ts';
import { SLOT } from '../lib/engine/systems/fortnight.ts';

const facts = (more: Partial<F.Facts> = {}, sector = 'upi'): F.Facts => ({
  sector, units: 20000, cash: 5e7, burn: 2e6, costs: 4e6, health: 60, city: 'Hyderabad', staff: { eng: 4, sup: 3, rep: 3, ops: 1 },
  people: { ops: 'Ananya Rao', tech: 'Kabir Shah', fin: 'Meera Iyer' }, standing: { ops: true, tech: true, fin: true }, rival: { n: 'A rival', strength: 0.5 }, investor: { id: 'i', n: 'the fund' }, founder: { tired: 0, leaders: 0 }, ...more,
});
const read = (more?: Partial<F.Facts>, sector?: string) => U.read(facts(more, sector))!;
// with no operations lead who can run a late shift yet, the extra hours are the founder's own weekend
const alone1: Partial<F.Facts> = { standing: { ops: false, tech: true, fin: true } };
type Step = [string, number];
function play(sit: F.Situation, steps: Step[]) {
  const f = F.open(U.ID, sit);
  for (const [a, s] of steps) assert.deepEqual(F.schedule(f, U.actions(f), { a, s, rev: f.rev }, sit.cash), { ok: true }, a);
  for (let i = 0; !f.done && i < 9; i++) { F.advance(f, U.actions(f), F.SLOTS, sit.cash); if (f.hold) F.resume(f, f.rev); }
  return f;
}

test('a weekend worked is one more half-day now, on the one day it can go', () => {
  const sit = read(alone1);
  const f = F.open(U.ID, sit), go = (a: string, s: number) => F.schedule(f, U.actions(f), { a, s, rev: f.rev }, sit.cash);
  assert.equal(F.founderHas(f, U.actions(f)), 4);
  assert.deepEqual(go('work-weekend', 3), { ok: false, why: 'fixed' }, 'the weekend falls after Friday of week one');
  // four half-days of work, and no room for a fifth
  assert.equal(go('full-fix', 0).ok, true);
  assert.deepEqual(go('call-customers', 2), { ok: true });
  assert.deepEqual(go('lend-support', 3), { ok: true });
  assert.deepEqual(go('prepare-review', 4), { ok: false, why: 'time' });
  // with the weekend there is
  assert.equal(go('work-weekend', U.WEEKEND).ok, true);
  assert.equal(F.founderHas(f, U.actions(f)), 5);
  assert.equal(go('prepare-review', 4).ok, true);
  // and it cannot be taken back while the time it gave is in use
  assert.deepEqual(F.unschedule(f, { a: 'work-weekend', rev: f.rev }, U.actions(f)), { ok: false, why: 'time' });
  assert.equal(F.unschedule(f, { a: 'prepare-review', rev: f.rev }, U.actions(f)).ok, true);
  assert.equal(F.unschedule(f, { a: 'work-weekend', rev: f.rev }, U.actions(f)).ok, true);
  assert.equal(F.founderHas(f, U.actions(f)), 4);
});

test('it is paid for in the next fortnight, unless enough leads can carry work without the founder', () => {
  const alone = play(read(alone1), [['work-weekend', U.WEEKEND]]), staffed = play(read({ ...alone1, founder: { tired: 0, leaders: 2 } }), [['work-weekend', U.WEEKEND]]);
  assert.deepEqual([U.outcome(alone).tired, U.outcome(alone).morale], [1, -2]);
  assert.equal(U.outcome(staffed).tired, 0, 'a staffed leadership team changes what the founder can sustain');
  assert.match(U.carryLines(alone).join(' '), /You worked the weekend\. You start the next fortnight with a half-day less\./);
  assert.match(U.carryLines(staffed).join(' '), /Your leads carried enough that it does not follow you\./);
  // tired: three half-days, then two, and never fewer
  assert.deepEqual([0, 1, 2, 5].map((tired) => read({ founder: { tired, leaders: 0 } }).founderHalfDays), [4, 3, 2, 2]);
  assert.match(U.opening(read({ founder: { tired: 1, leaders: 0 } })).notes.join(' '), /You are tired: three half-days of your own time this fortnight, not four\./);
  // rest takes it off: a fortnight without a weekend, and faster with a team that can carry work
  assert.equal(U.outcome(play(read({ founder: { tired: 2, leaders: 0 } }), [])).tired, 1);
  assert.equal(U.outcome(play(read({ founder: { tired: 2, leaders: 3 } }), [])).tired, 0);
  assert.match(U.carryLines(play(read({ founder: { tired: 1, leaders: 0 } }), [])).join(' '), /You are rested\./);
  // an untouched fortnight has no weekend in it, so leaving it alone never tires anybody
  assert.equal(U.outcome(F.untouched(U.SCENARIO, read())).morale, 0);
});

test('once an operations lead can run a late shift, the extra hours are the support team’s and not the founder’s weekend', () => {
  const ids = (sit: F.Situation) => U.actions(F.open(U.ID, sit)).map((a) => a.id);
  assert.ok(ids(read()).includes('overtime') && !ids(read()).includes('work-weekend'));
  for (const more of [alone1, { people: { tech: 'Kabir Shah' } }, { staff: { eng: 4, sup: 0, rep: 3, ops: 1 } }] as Partial<F.Facts>[]) assert.ok(ids(read(more)).includes('work-weekend') && !ids(read(more)).includes('overtime'), JSON.stringify(more));
  // a fortnight that was on the calendar before this existed has no late team in it, and keeps its weekend
  const old = read(); old.teams = old.teams.filter((t) => t.id !== 'late'); delete old.n.lateCloses; delete old.n.lateCost;
  assert.ok(ids(old).includes('work-weekend') && !ids(old).includes('overtime'));
});

test('overtime closes more that week, takes none of the founder’s time, and costs money and the team’s mood', () => {
  const sit = read({ health: 30 }), none = play(sit, []), late = play(read({ health: 30 }), [['overtime', 0]]), d = U.actions(F.open(U.ID, sit)).find((a) => a.id === 'overtime')!;
  assert.equal(none.open - late.open, sit.n.lateCloses); assert.ok(sit.n.lateCloses > 0);
  assert.equal(late.spent, sit.n.lateCost); assert.equal(sit.n.lateCost, 120000, 'three in a hundred of a month’s costs');
  assert.equal(F.founderUsed(late, U.actions(late)), 0); assert.equal(F.founderHas(late, U.actions(late)), 4, 'and it gives the founder none');
  assert.deepEqual([U.outcome(none).morale, U.outcome(late).morale], [0, -2]); assert.equal(U.outcome(late).tired, 0);
  assert.match(U.carryLines(late).join(' '), /The support team worked late for a week, and it shows in their mood\./);
  // one week, any week that fits; not a second time; and only with the money for it
  const f = F.open(U.ID, sit), ok = (s: number, cash = sit.cash) => F.check(f, U.actions(f), 'overtime', s, cash);
  assert.deepEqual([ok(0).ok, ok(10).ok, ok(12)], [true, true, { ok: false, why: 'late' }]); assert.deepEqual(ok(0, d.cash! - 1), { ok: false, why: 'cash' });
  assert.equal(F.schedule(f, U.actions(f), { a: 'overtime', s: 0, rev: f.rev }, sit.cash).ok, true); assert.deepEqual(ok(10), { ok: false, why: 'duplicate' });
  // in a company that closes everything anyway, it buys nothing
  const well = { health: 100, before: { open: 0, built: ['fix'], owed: { what: 'fix', who: 'the fund', id: 'i' } } };
  const quiet = read(well); if (quiet) assert.equal(play(quiet, [['overtime', 0]]).open, play(read(well)!, []).open);
});

test('a funding winter is the same weather for the rival and the investor as for the company', () => {
  const rival = { n: 'A rival', strength: 0.4 };
  const normal = read({ climate: 'normal', rival }), winter = read({ climate: 'winter', rival }), boom = read({ climate: 'boom', rival });
  assert.ok(winter.rival!.budget < normal.rival!.budget && normal.rival!.budget < boom.rival!.budget, 'the rival has less to spend in a winter');
  assert.ok(winter.n.promoTrials < normal.n.promoTrials && normal.n.promoTrials < boom.n.promoTrials, 'and an offer brings fewer when customers are cutting back');
  // in a winter the rival cannot pay for a second week of its offer; in a boom it can
  const offer = (sit: F.Situation) => play(sit, [['promotion', 0]]);
  assert.equal(offer(winter).rival!.weeks, 1);
  assert.equal(offer(normal).rival!.weeks, 2);
  assert.equal(offer(boom).rival!.weeks, 2);
  // an investor forgives a missing promise less in a winter, and values a kept one more
  const owed = { before: { owed: { what: 'fix', who: 'the fund', id: 'i' } } };
  const miss = (climate: any) => U.outcome(play(read({ climate, ...owed }), [])).fund, kept = (climate: any) => U.outcome(play(read({ climate, ...owed }), [['full-fix', 0]])).fund;
  assert.ok(miss('winter') < miss('normal') && miss('normal') < miss('boom'));
  assert.ok(kept('winter') > kept('normal'));
  // it is announced, as a fact, and said to have turned when it has
  assert.match(U.opening(winter).notes.join(' '), /^Money is tight: funds are slow to commit, a rival has less to spend, and customers are cutting back\./);
  assert.match(U.opening(read({ climate: 'winter', before: { climate: 'normal' } })).notes.join(' '), /The market has turned\. Money is tight/);
  assert.match(U.opening(boom).notes.join(' '), /Money is easy/);
  assert.doesNotMatch(U.opening(normal).notes.join(' '), /Money is/);
});

test('the brief’s fixture has no weekend, no tiredness and no weather, and ends where it always did', () => {
  const sit = U.fixture();
  assert.ok(!U.actions({ sit, known: [] }).some((a) => a.id === 'work-weekend'));
  assert.equal(sit.founderHalfDays, 4);
  const f = play(sit, [['full-fix', 0], ['lend-support', 2], ['prepare-review', 4]]);
  assert.equal(f.open, 20);
  assert.equal(U.outcome(f).fund, 9);
});

const T0 = 1800000000000;
function company() {
  const g: any = { now: T0 };
  g.s = E.newGame({ name: 'K', co: 'Roast', sector: 'upi', city: 'Hyderabad', year: 2026, seed: 7, now: T0, country: 'in', demo: true, lvl: 3 } as any).state;
  g.s.pending = null;
  g.s.staff = { eng: 3, sup: 2, rep: 3, ops: 1 };
  g.s.ppl = [{ n: 'Ananya Rao', role: 'ops', mi: 'new' }].map((p: any, i) => ({ id: 'p' + (i + 1), tr: 'loyal', trust: 60, xp: 0, ...p, mi: g.s.mi || 0 }));
  g.s.pplN = 1;
  g.wait = (seconds: number) => { for (let left = seconds; left > 0; left -= 3) { g.s.cash = Math.max(g.s.cash, 5e7); g.now += 3000; g.s = E.advance(g.s, g.now, 'live').state; if (g.s.pending) g.s.pending = null; g.s.inbox = []; if (g.climate) g.s.clim.k = g.climate; } };
  g.act = (a: any) => { const r = E.act(g.s, Action.parse({ type: 'fortnight', ...a, rev: g.s.fn?.cur?.rev }), g.now); g.s = r.state; if (g.s.pending) g.s.pending = null; return r.error; };
  g.info = (): any => (E.bindView(g.s), E.fortnightInfo());
  g.next = () => { for (let i = 0; i < 400 && !g.s.fn?.cur; i++) g.wait(3); assert.equal(g.s.fn.cur?.st, 'plan'); };
  g.wait(121);
  return g;
}

test('in a real company: the weekend is on the page, costs morale that fortnight, and the next one starts a half-day short', () => {
  const g = company();
  const opt = g.info().cur.actions.find((a: any) => a.id === 'work-weekend');
  assert.deepEqual([opt.n, opt.gives, opt.slots], ['Work through the weekend', 1, [U.WEEKEND]]);
  assert.equal(g.info().cur.halfDays, 4);
  assert.equal(g.act({ do: 'add', a: 'work-weekend', s: 3 }), 'That can only go on the Friday before the weekend.');
  assert.equal(g.act({ do: 'add', a: 'work-weekend', s: U.WEEKEND }), undefined);
  assert.equal(g.info().cur.halfDays, 5);
  assert.equal(g.act({ do: 'begin' }), undefined);
  g.wait(F.SLOTS * SLOT + 3);
  assert.equal(g.s.fn.before.tired, 1);
  assert.match(g.info().last.carry.join(' '), /You worked the weekend\. You start the next fortnight with a half-day less\./);
  g.next();
  assert.equal(g.info().cur.halfDays, 3);
  assert.match(g.info().cur.opening.notes.join(' '), /You are tired: three half-days/);
  // a fortnight of rest and it is back
  assert.equal(g.act({ do: 'begin' }), undefined);
  g.wait(F.SLOTS * SLOT + 3);
  assert.equal(g.s.fn.before.tired, undefined);
  g.next();
  assert.equal(g.info().cur.halfDays, 4);
});

test('in a real company: the game’s own funding climate is the fortnight’s, and a turn is announced', () => {
  const g = company();
  delete g.s.fn;
  g.climate = g.s.clim.k = 'normal';
  g.next();
  assert.equal(g.s.fn.cur.sit.w.climate, '');
  assert.doesNotMatch(g.info().cur.opening.notes.join(' '), /Money is/);
  assert.equal(g.act({ do: 'begin' }), undefined);
  g.wait(F.SLOTS * SLOT + 3);
  assert.equal(g.s.fn.before.climate, 'normal');
  g.climate = g.s.clim.k = 'winter';
  g.next();
  assert.equal(g.s.fn.cur.sit.w.climate, 'winter');
  assert.match(g.info().cur.opening.notes.join(' '), /The market has turned\. Money is tight/);
  // the next winter fortnight says it is tight, and not that it has turned again
  assert.equal(g.act({ do: 'begin' }), undefined);
  g.wait(F.SLOTS * SLOT + 3);
  g.next();
  const notes = g.info().cur.opening.notes.join(' ');
  assert.match(notes, /Money is tight/);
  assert.doesNotMatch(notes, /has turned/);
});

test('in a real company with an operations lead who can run it: overtime is offered, paid from the bank, felt by the team and remembered by the lead', () => {
  const g = company(); Object.assign(g.s.ppl.find((p: any) => p.role === 'ops'), { mi: g.s.mi - 6, trust: 75 }); delete g.s.fn; g.next();
  const opt = g.info().cur.actions.find((a: any) => a.id === 'overtime');
  assert.ok(opt, 'offered'); assert.ok(!g.info().cur.actions.some((a: any) => a.id === 'work-weekend'));
  assert.deepEqual([opt.halfDays, opt.gives, opt.with], [0, 0, ['Support team for one week']]); assert.ok(opt.cash > 0);
  assert.equal(g.act({ do: 'add', a: 'overtime', s: 0 }), undefined); assert.equal(g.act({ do: 'begin' }), undefined);
  assert.deepEqual(g.info().cur.teams.find((t: any) => t.id === 'late').booked, [{ n: opt.n, from: 1, to: 5 }]);
  g.wait(F.SLOTS * SLOT + 3);
  assert.equal(g.s.fn.last.f.spent, opt.cash); assert.equal(g.s.fn.before.tired, undefined, 'the founder is not the one who is tired');
  assert.match(g.info().last.carry.join(' '), /The support team worked late for a week/);
  assert.deepEqual(g.info().last.people.map((p: any) => [p.m, p.d]), [['kept the team late for a week because you asked', -2]]);
});
