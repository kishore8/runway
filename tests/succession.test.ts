// Handing the company on (lib/engine/succession.ts, systems/succession.ts): what each successor does follows from the
// company they are given, the choice says who they are and not how it will go, and a year later it is looked at again.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
import '../lib/engine/content.ts';
import { Action } from '../lib/game/action-schema.ts';
import * as U from '../lib/engine/succession.ts';
const X = E as any, T0 = 1_800_000_000_000;
const sound: U.Given = { profit: true, listed: false, partner: 70, passed: 0, aim: false };
const ALL: U.Who[] = ['child', 'partner', 'inside', 'outside'];

test('the same successor does something else to a company that is losing money, and to one that is listed', () => {
  assert.ok(U.does('child', { ...sound, profit: false }).morale < U.does('child', sound).morale);
  assert.ok(U.does('partner', { ...sound, partner: 20 }).morale < 0 && U.does('partner', sound).morale > 0);
  assert.equal(U.does('outside', sound).px, 0, 'no share price to move');
  assert.ok(U.does('outside', { ...sound, listed: true }).px > 0); assert.ok(U.does('outside', { ...sound, listed: true, profit: false }).px < 0);
  assert.equal(U.does('outside', { ...sound, aim: true }).aim, 'back'); assert.equal(U.does('inside', { ...sound, aim: true }).aim, 'kept');
  assert.equal(U.does('inside', sound).passed, 0); assert.ok(U.does('inside', { ...sound, passed: 2 }).passed < 0);
});
test('nobody is free: each of the four costs something in every company, and the choice does not say how it will go', () => {
  for (const profit of [true, false]) for (const listed of [true, false]) for (const partner of [20, 80]) for (const who of ALL) {
    const g = { ...sound, profit, listed, partner }, d = U.does(who, g), all = [d.morale, d.hype, d.px, d.trust, d.passed];
    assert.ok(all.some((n) => n < 0), `${who} ${JSON.stringify(g)}`);
    assert.doesNotMatch(U.reads(who, g), /morale|hype|trust|investor|share price|[+−]\d/i, 'an option is not told by its outcome');
    assert.ok(U.says(d).length > 5 && U.reads(who, g).length > 20); assert.doesNotMatch(U.says(d) + U.reads(who, g), /undefined|NaN\b/);
  }
});

function company(edit: (s: any) => void = () => {}) {
  let s: any = X.newGame({ sector: 'fintech', city: 'Pune', name: 'Meera Rao', co: 'Works', demo: true, lvl: 4, seed: 7 }).state ?? X.newGame({ sector: 'fintech', city: 'Pune', name: 'Meera Rao', co: 'Works', demo: true, lvl: 4, seed: 7 });
  Object.assign(s, { phase: 'hq', mi: 72, hold: 1, pending: null, pendingEv: null, endQ: [], sceneQ: [], inbox: [], age0: 50, genAt: 72, ts: T0 });
  s.fin = s.fin || {}; s.fin.months = Array.from({ length: 24 }, () => ({ rev: 1e6, net: 2e5 }));
  s.ppl = [
    { id: 'p1', n: 'Asha Iyer', role: 'eng', tr: 'loyal', trust: 80, mi: 10, xp: 5 },
    { id: 'p2', n: 'Ravi Menon', role: 'sales', tr: 'ambitious', trust: 70, mi: 12, xp: 5 },
    { id: 'p3', n: 'New Person', role: 'eng', tr: 'loyal', trust: 95, mi: 65, xp: 1 },
  ];
  s.staff = { ...s.staff, eng: 3, sales: 2 };
  edit(s); return s;
}
const act = (s: any, a: any) => X.act(s, a, T0);
const open = (s: any) => { const r = act(s, { type: 'succMenu' }); assert.equal(r.error, undefined, r.error); return r.state ?? r; };

test('the one from inside is somebody who has been here two years and trusts the founder, and nobody if there is none', () => {
  const s = open(company()), o = s.pending.opts;
  assert.equal(o.length, 4); assert.equal(o[3].name, 'Asha Iyer', 'not the newcomer with more trust');
  assert.equal(open(company((c) => { c.ppl = c.ppl.filter((p: any) => p.id === 'p3'); })).pending.opts.length, 3);
  assert.equal(open(company((c) => { c.ppl[0].exec = 1; })).pending.opts[3].name, 'Ravi Menon', 'an executive from outside did not come up through the company');
  const r = act(open(company((c) => { c.ppl = []; })), { type: 'succeed', k: 3 }); assert.ok(r.error, 'a fourth that was not offered is refused');
});
test('what happened is told once it has, and the one chosen leaves their old desk', () => {
  const s0 = open(company((c) => { c.leads = { Pune: 'p1' }; c.mandates = { cto: { pid: 'p1', key: 'cto', from: 20, name: 'Asha Iyer' } }; c.morale = 50; })), m0 = s0.morale, desks = s0.staff.eng, t0 = s0.ppl.find((p: any) => p.id === 'p2').trust;
  const r = act(s0, { type: 'succeed', k: 3 }), s = r.state ?? r; assert.equal(r.error, undefined);
  assert.equal(s.name, 'Asha Iyer'); assert.equal(s.morale - m0, 5); const told = JSON.stringify(s.log); assert.match(told, /morale \+5/); assert.match(told, /−12 from the ambitious/); assert.doesNotMatch(JSON.stringify(s0.pending), /morale|hype/);
  assert.equal(s.ppl.find((p: any) => p.id === 'p2').trust, t0 - 12); assert.ok(!s.ppl.some((p: any) => p.id === 'p1')); assert.equal(s.staff.eng, desks - 1); assert.ok(!Object.values(s.leads || {}).includes('p1')); assert.ok(!Object.values(s.mandates || {}).some((m: any) => m.pid === 'p1'), 'and their seat at the table');
});
test('an outsider sets the aim back to its last stage, and nobody else does', () => {
  for (const [k, want] of [[2, 6], [1, 12]] as const) { const r = act(open(company((c) => { c.aim = { k: 'own', at: 40, n: 12, stage: 1, bad: 0 }; })), { type: 'succeed', k }), s = r.state ?? r; assert.equal(s.aim.n, want); }
});
test('a co-founder who has left is not offered', () => {
  const s = open(company((c) => { c.flags = { ...c.flags, priya: 'cofounder' }; c.cofLeft = 1; })); assert.notEqual(s.pending.opts[1].role, 'Your co-founder');
});
test('a year on the two years are set side by side, once', () => {
  const r = act(open(company()), { type: 'succeed', k: 1 }); let s = r.state ?? r; assert.equal(s.succ.rev, 12e6); assert.equal(s.succ.profit, 24e5);
  const mark = s.succ; s = JSON.parse(JSON.stringify(s)); s.mi += 11;
  for (let i = 0; i < 12 && s.succ; i++) { s.pending = null; s.pendingEv = null; s.endQ = []; const n = act(s, { type: 'endMonth' }); s = n.state ?? n; }
  assert.equal(s.succ, undefined); const cards = JSON.stringify([s.pending, s.endQ, s.pendingEv]); assert.match(cards, /first year/);
  for (const y of [U.yearOn(mark, 15e6, 3e6), U.yearOn(mark, 9e6, -1e6), U.yearOn({ ...mark, rev: 0 }, 1, 1)]) {
    const c = U.yearCard(mark, y, { co: 'Works', money: (n) => '₹' + n, month: 1e6 }); assert.equal(c.c.length, 3); assert.doesNotMatch(JSON.stringify(c), /undefined|NaN\b|null/);
    for (const o of c.c) { const v = Object.values(o.fx) as number[]; assert.ok(v.some((n) => n < 0) && v.some((n) => n > 0), o.l); }
  }
  assert.ok(U.yearOn(mark, 15e6, 3e6).better); assert.ok(!U.yearOn(mark, 15e6, 1e6).better);
});
test('the action takes the fourth', () => { assert.ok(Action.safeParse({ type: 'succeed', k: 3 }).success); });
