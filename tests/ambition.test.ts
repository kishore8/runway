// What the company is for (lib/engine/ambition.ts, systems/ambition.ts, lib/client/aim-here.ts): one long aim, kept
// month by month, with three stages over more than two years.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
import '../lib/engine/content.ts';
import { Action } from '../lib/game/action-schema.ts';
import * as A from '../lib/engine/ambition.ts';
import { aimHere, aimLine } from '../lib/client/aim-here.ts';
const X = E as any, T0 = 1_800_000_000_000;
const good: A.Facts = { worst: 80, support: 1, net: 100, raised: false, morale: 70, people: ['a', 'b'], quality: 1.2, cities: 4, cityWorst: 1 };
const bad: Record<A.Kind, Partial<A.Facts>> = { keep: { worst: 40 }, own: { net: -1 }, place: { morale: 50 }, craft: { quality: 0.9 }, reach: { cityWorst: 0.2 } };
const start = (k: A.Kind) => A.begin(k, 24, { ...good, cities: 1 });
const words = { co: 'Works', people: 'customers', rival: 'Zap', month: 1e6, money: (n: number) => '₹' + n };

test('a month that meets the standard counts, one that does not moves it back, and never below a stage reached', () => {
  for (const k of A.KINDS) {
    let a = start(k); const reached: number[] = [];
    for (let m = 1; m <= 27; m++) { const r = A.month(a, good, 24 + m); a = r.aim; if (r.reached) reached.push(m); }
    assert.deepEqual(reached, A.STAGES, k);
    assert.ok(A.met(k, good, start(k))); assert.ok(!A.met(k, { ...good, ...bad[k] }, start(k)), k); assert.ok(A.short(k, { ...good, ...bad[k] }, start(k)), k); assert.equal(A.short(k, good, start(k)), '');
    a = { ...start(k), n: 7, stage: 1 };
    for (const want of [6, 6]) { a = A.month(a, { ...good, ...bad[k] }, 40).aim; assert.equal(a.n, want, k); }
  }
});
test('each standard is its own: raising money, a named person leaving, a city short', () => {
  assert.equal(A.month({ ...start('own'), n: 14, stage: 1 }, { ...good, raised: true }, 50).aim.n, 6, 'a round sets it back to the last stage');
  const p = start('place'); assert.ok(!A.met('place', { ...good, people: ['a'] }, p)); assert.ok(A.met('place', { ...good, people: ['a', 'b', 'new'] }, p));
  const after = A.month(p, { ...good, people: ['a'] }, 30).aim; assert.ok(A.met('place', { ...good, people: ['a'] }, after), 'it costs the month they left, and not every month after');
  const r = A.begin('reach', 24, { ...good, cities: 2 }); assert.ok(A.met('reach', { ...good, cities: 3 }, r)); assert.ok(!A.met('reach', { ...good, cities: 3 }, { ...r, stage: 1 }));
  assert.ok(A.met('keep', { ...good, worst: null }, start('keep')), 'a company with no key customers is not failed for it');
});
test('three bad months in a row are put to the founder, at most once a year', () => {
  let a = start('keep'); const told: number[] = [];
  for (let m = 25; m < 60; m++) { const r = A.month(a, { ...good, worst: 20 }, m); a = r.aim; if (r.trouble) told.push(m); if (m === 30 || m === 42) a = { ...a, bad: 0 }; }
  assert.ok(told.length >= 1 && told.length <= 3); for (let i = 1; i < told.length; i++) assert.ok(told[i] - told[i - 1] >= 12);
});
test('the stages change one thing each, a little, and they add up across aims', () => {
  assert.equal(A.lasting('churn', []), 1);
  for (const k of A.KINDS) { const d = A.AIMS[k], full = A.lasting(d.lasts, [{ k, stage: 3 }]); assert.ok(full !== 1 && Math.abs(full - 1) <= 0.0601, k); assert.equal(A.KINDS.filter((x) => A.AIMS[x].lasts === d.lasts).length, 1); }
  assert.ok(Math.abs(A.lasting('churn', [{ k: 'keep', stage: 2 }, { k: 'own', stage: 3 }]) - 0.96) < 1e-9);
});
test('every decision is a trade-off: each option gains something and gives something up, none is better than another in everything, and nothing says which is right', () => {
  const KEYS = ['cash', 'usersPct', 'hype', 'morale', 'acct'] as const;
  const all = [...A.KINDS.flatMap((k) => [1, 2, 3].map((n) => A.card(k, n, words))), ...A.KINDS.map((k) => A.troubleCard(k, 'Why.', words))];
  for (const c of all) {
    assert.equal(c.c.length, 3, c.title);
    const v = c.c.map((o) => KEYS.map((k) => (k === 'acct' ? o.acctAll || 0 : o.fx[k] || 0)));
    for (const [i, o] of v.entries()) assert.ok(o.some((n) => n > 0) && (o.some((n) => n < 0) || v.some((p, j) => j !== i && p.some((n, x) => n > o[x]))), `${c.title}: ${c.c[i].l}`);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) if (i !== j) assert.ok(!v[i].every((n, x) => n >= v[j][x]), `${c.title}: "${c.c[i].l}" beats "${c.c[j].l}"`);
    assert.doesNotMatch(JSON.stringify(c), /\bundefined\b|\bNaN\b|\b(best choice|wisely|properly|smart|the right thing)\b/i);
  }
  assert.equal(new Set(all.slice(0, 15).map((c) => c.title)).size, 15, 'fifteen different decisions');
});

function company(mi = 30, more: any = {}): any {
  const s: any = E.newGame({ name: 'Asha', co: 'Works', city: 'Hyderabad', sector: 'coffee', year: 2026, seed: 19, now: T0, demo: true, lvl: 3 } as any).state;
  Object.assign(s, { pending: null, inbox: [], endQ: [], pendingEv: null, nextEvent: 1e9, boardAt: 1e9, crunchAt: 1e9, cash: 5e8, hold: 1, mi, ...more });
  s.staff = { ...s.staff, sup: 6, eng: 4 };
  return s;
}
const send = (s: any, a: any) => E.act(s, Action.parse(a), s.ts + 10);
const act = (s: any, a: any): any => { const r = send(s, a); assert.equal(r.error, undefined, String(r.error)); return r.state; };
const info = (s: any) => (X.bindView(s), X.aimInfo());
const month = (s: any) => { const r = act(s, { type: 'endMonth' }); return Object.assign(r, { pending: null, pendingEv: null, inbox: [] }); };

test('it is offered from the third year; choosing, keeping and giving up, through a save', () => {
  assert.equal(info(company(12)), null); assert.ok(send(company(12), { type: 'ambition', id: 'keep' }).error);
  let s = act(company(), { type: 'ambition', id: 'keep' }); assert.equal(s.aim.k, 'keep'); assert.ok(send(s, { type: 'ambition', id: 'own' }).error, 'one at a time'); assert.ok(send(company(), { type: 'ambition', id: 'nope' }).error);
  s.morale = 80; const n = s.aim.n; s = month(JSON.parse(JSON.stringify(s))); assert.equal(s.aim.n, n + 1); assert.equal(s.aim.last, 'met');
  const before = s.morale, off = act(s, { type: 'ambition' }); assert.equal(off.aim, undefined); assert.ok(Math.abs(before - 4 - off.morale) < 0.1); assert.deepEqual([off.aims[0].k, off.aims[0].stage, off.aims[0].done], ['keep', 0, undefined]);
  assert.equal(info(off).wait, A.REST); assert.ok(send(off, { type: 'ambition', id: 'keep' }).error, 'not straight away'); off.mi += A.REST; assert.ok(!send(off, { type: 'ambition', id: 'keep' }).error); assert.ok(send(off, { type: 'ambition' }).error);
});
test('a stage reached brings its decision, in the company’s own words, and answering it is accepted; the third ends the aim', () => {
  let s = act(company(), { type: 'ambition', id: 'keep' }); s.aim.n = 26; s.aim.stage = 2; s = act(s, { type: 'endMonth' });
  assert.equal(s.aim, undefined); assert.deepEqual([s.aims[0].stage, s.aims[0].done], [3, 1]);
  const c = [s.pending?.e, ...(s.endQ || [])].find((e: any) => e?.aim); assert.ok(c); assert.match(c.why, /27 good months/); assert.ok(s.cash > 0);
  s.endQ = []; s.pending = { k: 'event', e: c }; const r = send(s, { type: 'ev', i: 1 }); assert.equal(r.error, undefined);
  const x = info({ ...s, pending: null, mi: s.mi + A.REST }); assert.ok(!x.open.some((o: any) => o.k === 'keep'), 'a finished aim is not kept twice'); assert.equal(x.open.length, 4);
});
test('with no aim a company is as it was; with stages behind it the one figure moves', () => {
  const s = company(), q = (s: any) => { X.bindView(s); return X.mQual(); };
  assert.ok(Math.abs(q({ ...s, aims: [{ k: 'craft', stage: 3 }] }) / q(s) - 1.03) < 1e-9); assert.equal(q({ ...s, aims: [{ k: 'keep', stage: 3 }] }), q(s));
});
test('the panel: what each asks, costs and changes, how the company stands, and every button’s move is accepted', () => {
  const kit = { esc: (v: any) => String(v ?? '') }, s = company(), h = aimHere(info(s), kit);
  for (const k of A.KINDS) { const d = A.AIMS[k]; for (const t of [d.n, d.standard, d.costs, d.gives]) assert.ok(h.includes(t), t); }
  const ids = [...h.matchAll(/data-act="ambition" data-v="(\w+)"/g)].map((m) => m[1]); assert.deepEqual(ids, A.KINDS);
  for (const id of ids) { const on = act(s, { type: 'ambition', id }), p = aimHere(info(on), kit); assert.ok(p.includes('<h3>' + A.AIMS[id as A.Kind].n)); assert.ok(p.includes('data-v="">Give it up')); assert.equal(aimLine(info(on)), A.AIMS[id as A.Kind].n + ' · 0 of 3'); }
  assert.equal(aimLine(info(s)), 'What is the company for?'); assert.equal(aimHere(null, kit), ''); assert.equal(aimLine(null), ''); assert.doesNotMatch(h, /recommended|best for|suits|should/i);
});
