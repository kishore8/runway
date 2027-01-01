// A named person in charge of the company's works (lib/engine/in-charge.ts, lib/engine/systems/operations.ts): they
// stay until told otherwise, and the kind of person they are shows in each month's result, as a give and a cost.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
import '../lib/engine/content.ts';
import { Action } from '../lib/game/action-schema.ts';
import * as C from '../lib/engine/in-charge.ts';
const X = E as any;
const T0 = 1_800_000_000_000;
const TRAITS: C.Trait[] = ['ambitious', 'restless', 'perfectionist', 'loyal', 'steady'];
const GOOD = { users: 1000, debt: 0, sales: 40000 }, BAD = { users: -400, debt: 3, sales: 0 };
const who = (tr: string, trust = 70, months = 0) => ({ n: 'Uma', tr, trust, months });

/* ---- the rule by itself ---- */
test('each kind of person gives one thing and costs another', () => {
  const t = (tr: string, m = GOOD) => { const { note, ...x } = C.tilt(m, who(tr))!; return x; };
  assert.deepEqual(t('ambitious'), { users: 150, debt: 0, morale: 0, sales: -6000 });
  assert.deepEqual(t('perfectionist'), { users: -120, debt: -2, morale: 0, sales: 0 });
  assert.deepEqual(t('steady'), { users: -60, debt: 0, morale: 0, sales: 0 });
  assert.deepEqual(t('steady', BAD), { users: 200, debt: 0, morale: 0, sales: 0 });
  assert.deepEqual(t('loyal'), { users: -80, debt: 0, morale: 1, sales: 0 });
  assert.deepEqual(t('restless'), { users: 100, debt: 0, morale: -1, sales: 0 });
  assert.equal(C.tilt(GOOD, who('cofounder')), null, 'the co-founder has their own part');
});
test('nobody is free: over a good month and a bad one, everyone makes something better and something worse', () => {
  for (const tr of TRAITS) {
    const both = [GOOD, BAD].map((m) => C.tilt(m, who(tr))!);
    const better = both.some((x) => x.users > 0 || x.debt < 0 || x.morale > 0), worse = both.some((x) => x.users < 0 || x.debt > 0 || x.morale < 0 || x.sales < 0);
    assert.ok(better && worse, tr + ' ' + JSON.stringify(both));
    assert.ok(C.STYLE[tr].give && C.STYLE[tr].take);
  }
});
test('what they give follows their trust in the founder; what they cost does not', () => {
  assert.deepEqual([80, 60, 59, 40, 39, 0].map((t) => C.heart(t, 0)), [1, 1, 0.5, 0.5, 0, 0]);
  const full = C.tilt(GOOD, who('ambitious', 70))!, half = C.tilt(GOOD, who('ambitious', 50))!, none = C.tilt(GOOD, who('ambitious', 30))!;
  assert.deepEqual([full.users, half.users, none.users], [150, 75, 0]);
  assert.deepEqual([full.sales, half.sales, none.sales], [-6000, -6000, -6000], 'the bonus is taken whatever they think of you');
  assert.equal(C.tilt(GOOD, who('perfectionist', 30))!.users, -120); assert.ok(Object.is(C.tilt(GOOD, who('perfectionist', 30))!.debt, 0), 'and never a negative zero');
  assert.equal(C.tilt(GOOD, who('loyal', 30))!.morale, 0); assert.equal(C.tilt(GOOD, who('restless', 30))!.morale, -1);
});
test('six months in the job and they are better at it; the cost stays the same', () => {
  assert.equal(C.heart(70, C.SEASONED - 1), 1); assert.equal(C.heart(70, C.SEASONED), 1.25); assert.equal(C.heart(30, 99), 0);
  const a = C.tilt(GOOD, who('ambitious', 70, 6))!, p = C.tilt(GOOD, who('perfectionist', 70, 6))!;
  assert.deepEqual([a.users, a.sales], [188, -6000]); assert.deepEqual([p.users, p.debt], [-120, -3]);
  assert.equal(C.tilt(BAD, who('steady', 70, 6))!.users, 200, 'a steady hand never turns a loss into more than half saved');
});
test('the month’s summary says who was in charge and what they changed', () => {
  assert.equal(C.tilt(GOOD, who('ambitious'), (n) => '₹' + n)!.note, 'Uma in charge: +150 customers, ₹6000 of the receipts as a bonus');
  assert.equal(C.tilt(GOOD, who('perfectionist'))!.note, 'Uma in charge: -120 customers, -2 operations debt');
  assert.equal(C.tilt({ users: 0, debt: 0, sales: 0 }, who('steady'))!.note, 'Uma in charge: no change this month');
});

/* ---- in a company ---- */
const PEOPLE = [
  { id: 'p2', tr: 'ambitious', n: 'Uma', role: 'ops', trust: 80, xp: 9, mi: 0 },
  { id: 'p3', tr: 'perfectionist', n: 'Ravi', role: 'eng', trust: 80, xp: 9, mi: 0 },
  { id: 'p4', tr: 'loyal', n: 'Meena', role: 'ops', trust: 45, xp: 2, mi: 0 },
  { id: 'p5', tr: 'restless', n: 'Kiran', role: 'rep', trust: 70, xp: 2, mi: 0 },
];
function shop(sector = 'insure'): any {
  const s: any = E.newGame({ name: 'Asha', co: 'Works', city: 'Hyderabad', sector, year: 2026, seed: 19, now: T0, demo: true } as any).state;
  Object.assign(s, { pending: null, inbox: [], endQ: [], pendingEv: null, nextEvent: 1e9, boardAt: 1e9, crunchAt: 1e9, cash: 5e8, hold: 1 });
  s.clock = Math.floor(s.clock / 120) * 120;
  s.staff = { ...s.staff, ops: Math.max(1, s.staff?.ops || 0), eng: Math.max(1, s.staff?.eng || 0), rep: Math.max(1, s.staff?.rep || 0) };
  s.ppl = [...(s.ppl || []).filter((p: any) => !PEOPLE.some((q) => q.id === p.id)), ...PEOPLE.map((p) => ({ ...p }))];
  return s;
}
const send = (s: any, a: any) => E.act(s, Action.parse(a), s.ts + 10);
function act(s: any, a: any): any { const r = send(s, a); assert.equal(r.error, undefined, JSON.stringify(a)); return r.state; }
const info = (s: any) => { X.bindView(s); return X.industryInfo(); };
const charge = (s: any) => { X.bindView(s); return X.chargeInfo(); };
const book = (s: any) => { const o = info(s).options.find((o: any) => !o.lock); return act(s, { type: 'operate', id: o.id, i: o.month, budget: o.fee }); };
const close = (s: any) => act(s, { type: 'endMonth' });

test('put in charge before the month is booked, they start this month and the forecast shows their part', () => {
  const s = act(act(shop(), { type: 'inCharge', id: 'p3' }), { type: 'inCharge' }); // a first move settles the new company; compare from there
  const plain = info(s).options, led = act(s, { type: 'inCharge', id: 'p2' });
  assert.deepEqual(led.industry.charge, { pid: 'p2', name: 'Uma', from: s.mi });
  const c = charge(led);
  assert.equal(c.holder.name, 'Uma'); assert.equal(c.holder.n, 'Pushes the month'); assert.equal(c.holder.heart, 1); assert.equal(c.holder.started, true);
  assert.equal(c.people.some((p: any) => p.pid === 'p2'), false, 'the holder is not offered again');
  const now = info(led).options;
  assert.ok(plain.length && plain.some((o: any) => o.result.users > 0), 'this company has a month worth pushing');
  for (const [i, o] of plain.entries()) {
    const t = C.tilt(o.result, who('ambitious', 80))!;
    assert.equal(now[i].result.users, o.result.users + t.users, o.id); assert.equal(now[i].result.sales, o.result.sales + t.sales, o.id); assert.equal(now[i].result.debt, o.result.debt, o.id);
    assert.ok(now[i].result.summary.includes(' · Uma in charge: '), now[i].result.summary);
    assert.equal(now[i].fee, o.fee, 'the price of the plan is the same');
  }
});
test('the month settles as forecast: the same company with and without her differs by exactly her part', () => {
  for (const [pid, tr, trust] of [['p2', 'ambitious', 80], ['p3', 'perfectionist', 80], ['p4', 'loyal', 45], ['p5', 'restless', 70]] as const) {
    const s = shop(), plain = close(book(s)), led = close(book(act(s, { type: 'inCharge', id: pid })));
    const t = C.tilt(plain.industry.last, who(tr, trust))!;
    assert.equal(led.industry.last.users, plain.industry.last.users + t.users, tr + ' customers');
    assert.equal(led.industry.last.debt, plain.industry.last.debt + t.debt, tr + ' debt');
    assert.equal(led.industry.last.sales, plain.industry.last.sales + t.sales, tr + ' receipts');
    assert.ok(Math.abs(led.users - plain.users - t.users) < 1, tr + ': the company’s customers moved by her part and nothing else');
    if (tr === 'ambitious') assert.ok(t.sales < 0 && led.cash < plain.cash, 'her bonus came out of the month’s receipts');
    if (tr === 'perfectionist') assert.equal(t.debt, -2);
    if (tr === 'restless') assert.ok(led.morale < plain.morale, 'the team is unsettled');
    if (tr === 'loyal') assert.equal(t.morale, 1, 'trust 45 gives half of one, which still rounds to one');
  }
});
test('put in charge after the month is booked, they take over next month: booked terms stay as booked', () => {
  const s = book(shop()), before = info(s).active.result, led = act(s, { type: 'inCharge', id: 'p2' });
  assert.equal(led.industry.charge.from, s.mi + 1); assert.equal(charge(led).holder.started, false); assert.equal(charge(s).from, s.mi + 1);
  assert.deepEqual(info(led).active.result, before);
  const next = close(led), plainNext = close(s);
  assert.deepEqual(next.industry.last, plainNext.industry.last, 'this month closed as it was booked');
  assert.equal(charge(next).holder.started, true);
  assert.notEqual(info(next).options[0].result.summary, info(plainNext).options[0].result.summary);
  assert.match(info(next).options[0].result.summary, /Uma in charge: /);
});
test('they stay until told otherwise, get better with time, and taking them off puts the forecast back', () => {
  let s = act(shop(), { type: 'inCharge', id: 'p2' });
  for (let i = 0; i < C.SEASONED; i++) { assert.equal(charge(s).holder.months, i); assert.equal(charge(s).holder.heart, 1); s = close(book(s)); assert.equal(s.industry.charge.pid, 'p2'); }
  assert.equal(charge(s).holder.heart, C.SEASON, 'six months in');
  const again = JSON.parse(JSON.stringify(s)); // through a save
  assert.deepEqual(info(again).options.map((o: any) => o.result), info(s).options.map((o: any) => o.result));
  const off = act(s, { type: 'inCharge' });
  assert.equal(off.industry.charge, undefined); assert.equal(charge(off).holder, null);
  for (const o of info(off).options) assert.doesNotMatch(o.result.summary, /in charge/);
  assert.equal(send(off, { type: 'inCharge' }).error, 'nobody is in charge');
});
test('one person, one job', () => {
  const s = shop();
  const seated = act(s, { type: 'delegate', id: 'coo', t: 'p2', budget: 1e6, i: s.mi });
  assert.ok(send(seated, { type: 'inCharge', id: 'p2' }).error, 'an acting executive is not put in charge of the works');
  assert.equal(charge(seated).people.find((p: any) => p.pid === 'p2').lock, 'Acting as an executive');
  const led = act(s, { type: 'inCharge', id: 'p2' });
  assert.ok(send(led, { type: 'delegate', id: 'coo', t: 'p2', budget: 1e6, i: led.mi }).error, 'and someone in charge is not seated as an executive');
  X.bindView(led); assert.notEqual(X.mandateInfo().find((m: any) => m.key === 'coo').pid, 'p2');
  assert.ok(send(led, { type: 'inCharge', id: 'p2' }).error, 'already there');
  assert.equal(act(led, { type: 'inCharge', id: 'p3' }).industry.charge.pid, 'p3', 'putting someone else in replaces her');
  const away = { ...s, leads: { Pune: 'p3' } };
  assert.equal(charge(away).people.find((p: any) => p.pid === 'p3').lock, 'Leading Pune'); assert.ok(send(away, { type: 'inCharge', id: 'p3' }).error);
  assert.ok(send(s, { type: 'inCharge', id: 'nobody' }).error);
});
test('when they leave, the post is empty: no part in the month, and the company is told', () => {
  const led = book(act(shop(), { type: 'inCharge', id: 'p2' })), plain = book(shop());
  led.ppl = led.ppl.map((p: any) => (p.id === 'p2' ? { ...p, gone: 1 } : p));
  assert.equal(charge(led).holder, null); assert.deepEqual(info(led).active.result, info(plain).active.result);
  const after = close(led);
  assert.deepEqual(after.industry.last, close(plain).industry.last); assert.equal(after.industry.charge, undefined);
  assert.ok(JSON.stringify(after.log).includes('Uma has left. Nobody is in charge of the works.'));
});
test('it works in every business that has a works, and only there', () => {
  for (const sector of ['qcom', 'coffee', 'saas', 'insure']) {
    const s = act(shop(sector), { type: 'inCharge', id: 'p2' }), o = info(s).options.find((o: any) => !o.lock);
    assert.match(o.result.summary, / · Uma in charge: /, sector);
    const done = close(book(s)); assert.match(done.industry.last.summary, / · Uma in charge: /, sector);
  }
  const garage: any = E.newGame({ name: 'Asha', co: 'Works', city: 'Hyderabad', sector: 'coffee', year: 2026, seed: 19, now: T0 } as any).state;
  X.bindView(garage); assert.equal(X.chargeInfo(), null); assert.ok(send(garage, { type: 'inCharge', id: 'p2' }).error);
});
