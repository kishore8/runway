// What a department works for first (lib/engine/priority.ts, systems/priority.ts, lib/client/priority-here.ts).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
import '../lib/engine/content.ts';
import { Action } from '../lib/game/action-schema.ts';
import * as P from '../lib/engine/priority.ts';
import { priorityHere } from '../lib/client/priority-here.ts';
const X = E as any, T0 = 1_800_000_000_000;
const good = (w: P.Way) => { const x = w.worth, d = w.drift || {}; return [(x.hire ?? 1) > 1, (x.learn ?? 1) > 1, (x.leads ?? 1) > 1, (x.raise ?? 1) > 1, (x.churn ?? 1) < 1, (x.costs ?? 1) < 1, (d.morale ?? 0) > 0, (d.hype ?? 0) > 0, (d.trust ?? 0) > 0].filter(Boolean).length; };
const bad = (w: P.Way) => { const x = w.worth, d = w.drift || {}; return [(x.hire ?? 1) < 1, (x.learn ?? 1) < 1, (x.leads ?? 1) < 1, (x.raise ?? 1) < 1, (x.churn ?? 1) > 1, (x.costs ?? 1) > 1, (d.morale ?? 0) < 0, (d.hype ?? 0) < 0].filter(Boolean).length; };

test('three ways for each, every one gains something and gives something up, and no two gain the same', () => {
  for (const t of P.DEPTS) { const ws = P.WAYS[t].ways; assert.equal(ws.length, 3); for (const w of ws) { assert.ok(good(w) >= 1 && bad(w) >= 1, t + w.k); assert.ok(w.more && w.less && w.line); } assert.equal(new Set(ws.map((w) => w.more)).size, 3); }
});
test('nothing is changed by a department nobody told, before it starts, or once there is nobody to tell', () => {
  const on = { mkt: { k: 'now', from: 31 } }; assert.equal(P.worth('leads', undefined, 40, () => true), 1); assert.equal(P.worth('leads', on, 30, () => true), 1); assert.equal(P.worth('leads', on, 31, () => true), 1.1); assert.equal(P.worth('leads', on, 31, () => false), 1); assert.equal(P.worth('hire', on, 31, () => true), 1);
  assert.equal(P.worth('costs', { acad: { k: 'stay', from: 1 }, fin: { k: 'spend', from: 1 } }, 9, () => true), 1.01 * 0.98, 'two departments add up');
});
function company(edit: (s: any) => void = () => {}) {
  const r = X.newGame({ sector: 'fintech', city: 'Pune', name: 'Meera Rao', co: 'Works', demo: true, lvl: 4, seed: 7 }), s: any = r.state ?? r, hq = s.b.find((b: any) => b.t === 'hq') || s.b[0];
  Object.assign(s, { phase: 'hq', mi: 30, hold: 1, pending: null, pendingEv: null, endQ: [], sceneQ: [], inbox: [], ts: T0, cash: 1e9, morale: 60, prio: undefined }); s.staff = { ...s.staff, fin: 1, mkt: 1 };
  s.b = [...s.b.filter((b: any) => b.t !== 'acad' && b.t !== 'mkt'), { t: 'acad', lvl: 3, i: hq.i + 1, s: 0 }, { t: 'mkt', lvl: 3, i: hq.i - 1, s: 0 }]; s.ppl = [{ id: 'p1', n: 'Asha', role: 'eng', tr: 'loyal', trust: 50, mi: 2, xp: 4 }]; edit(s); return s;
}
const act = (s: any, a: any) => { const r = X.act(s, a, T0); return { s: r.state ?? r, error: r.error }; };
const see = (s: any, t: string) => { X.bindView(s); return X.prioInfo(t); };

test('told one thing it starts next month, holds for half a year, and can then go back', () => {
  let { s, error } = act(company(), { type: 'prio', t: 'mkt', id: 'own' }); assert.equal(error, undefined); assert.deepEqual(s.prio.mkt, { k: 'own', from: 31 }); assert.equal(see(s, 'mkt').starts, 1); assert.ok(see(s, 'mkt').held >= 6);
  assert.deepEqual(act(s, { type: 'prio', t: 'mkt', id: 'now' }).s.prio.mkt, { k: 'own', from: 31 }, 'not changed again at once'); s = { ...s, mi: 37 }; assert.equal(see(s, 'mkt').held, 0); assert.equal(act(s, { type: 'prio', t: 'mkt' }).s.prio, undefined);
});
test('the figures it names are the ones that move', () => {
  const s = company(); X.bindView(s); const hire0 = X.hireCost?.('eng'); const t = { ...s, prio: { acad: { k: 'teach', from: 1 } } }; X.bindView(t); if (hire0) assert.ok(X.hireCost('eng') > hire0);
  const close = (prio: any) => { const x = company((c) => { c.prio = prio; c.mi = 31; }); return act(x, { type: 'endMonth' }).s; };
  const plain = close(undefined), stay = close({ acad: { k: 'stay', from: 2 } }), spend = close({ fin: { k: 'spend', from: 2 } }); assert.equal(stay.mi, 32); assert.ok(stay.ppl.find((p: any) => p.id === 'p1').trust > plain.ppl.find((p: any) => p.id === 'p1').trust); assert.ok(spend.morale < plain.morale);
  const learnt = (k?: string) => { let x = company((c) => { c.ppl[0].trust = 50; c.prio = k ? { acad: { k, from: 2 } } : undefined; }); for (let i = 0; i < 6; i++) { x = act(x, { type: 'endMonth' }).s; x.pending = null; x.pendingEv = null; x.endQ = []; x.inbox = []; } return x.ppl.find((p: any) => p.id === 'p1')?.xp; };
  const [a, b, c] = [learnt('new'), learnt(), learnt('teach')]; assert.ok(Number.isInteger(a) && Number.isInteger(c)); assert.ok(a < b && b < c, `${a} ${b} ${c}`);
});
test('nobody to tell, nothing shown', () => {
  assert.equal(see(company((s) => { s.b = s.b.filter((b: any) => b.t !== 'acad'); }), 'acad'), null); assert.equal(see(company((s) => { s.staff = { ...s.staff, fin: 0, cfo: 0 }; }), 'fin'), null); assert.equal(see(company(), 'sales'), null); assert.ok(act(company(), { type: 'prio', t: 'sales', id: 'now' }).error);
});
test('the screen gives both sides of each and marks none', () => {
  for (const t of P.DEPTS) { const h = priorityHere(see(company(), t), { esc: String }); assert.equal(h.match(/<dt>Does/g)!.length, 3); assert.equal(h.match(/<dt>Costs/g)!.length, 3); assert.doesNotMatch(h, /undefined|best|should|recommended|disabled/i); }
  const on = priorityHere(see(act(company(), { type: 'prio', t: 'fin', id: 'time' }).s, 'fin'), { esc: String }); assert.match(on, /Starts next month/); assert.match(on, /disabled/); assert.equal(priorityHere(null, { esc: String }), ''); assert.ok(Action.safeParse({ type: 'prio', t: 'acad', id: 'teach' }).success);
});
