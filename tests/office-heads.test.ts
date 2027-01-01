// A named person at the head of the sales office or of marketing (lib/engine/office-heads.ts and systems/office-heads.ts):
// one thing given, one thing cost, for as long as they are there.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
import '../lib/engine/content.ts';
import { Action } from '../lib/game/action-schema.ts';
import * as H from '../lib/engine/office-heads.ts';
import { chargeHere, headJob } from '../lib/client/in-charge-here.ts';
const X = E as any, T0 = 1_800_000_000_000;
const TRAITS = ['ambitious', 'restless', 'perfectionist', 'loyal', 'steady'] as const;
const who = (tr: string, trust = 70, months = 0) => ({ tr, trust, months });
// (two companies a move apart are a fraction of a second apart too, so figures that drift with the clock are compared closely, not exactly)
const near = (a: number, b: number, m?: string) => assert.ok(Math.abs(a - b) < 1e-4 * Math.max(1, Math.abs(b)), `${m || ''} ${a} ${b}`);

test('everyone gives one thing and costs another, in both offices', () => {
  for (const o of H.OFFICES) for (const tr of TRAITS) {
    const makes = [H.makes(o, who(tr), false), H.makes(o, who(tr), true)], c = H.close(o, who(tr)), rest = [c.sat, c.hype, c.morale];
    assert.ok(makes.some((m) => m > 1) || rest.some((n) => n > 0), `${o} ${tr} gives`); assert.ok(makes.some((m) => m < 1) || rest.some((n) => n < 0), `${o} ${tr} costs`);
  }
  assert.deepEqual([H.makes('sales', who('cofounder'), false), H.close('sales', who('cofounder'))], [1, { sat: 0, hype: 0, morale: 0 }]);
});
test('what they give follows trust and time in the job; what they cost does not', () => {
  near(H.makes('sales', who('ambitious', 70), false), 1.2); near(H.makes('sales', who('ambitious', 50), false), 1.1); near(H.makes('sales', who('ambitious', 30), false), 1); near(H.makes('sales', who('ambitious', 70, 6), false), 1.25);
  for (const trust of [70, 50, 30]) { assert.equal(H.close('sales', who('ambitious', trust)).sat, -2); near(H.makes('mkt', who('perfectionist', trust), false), 0.85); }
  assert.equal(H.close('mkt', who('perfectionist', 30)).hype, 0);
  near(H.makes('mkt', who('steady'), true), 1.3); near(H.makes('mkt', who('steady'), false), 0.94); near(H.makes('mkt', who('steady', 30), true), 1);
});
test('taken off before the month ends: the cost is felt, and what they would have given is not', () => {
  assert.deepEqual(H.close('sales', who('ambitious'), true), { sat: -2, hype: 0, morale: 0 }); assert.deepEqual(H.close('sales', who('perfectionist'), true), { sat: 0, hype: 0, morale: 0 });
});

const PEOPLE = [['p2', 'ambitious', 'Uma', 80], ['p3', 'perfectionist', 'Ravi', 80], ['p4', 'loyal', 'Meena', 70], ['p5', 'restless', 'Kiran', 70], ['p6', 'steady', 'Farah', 70]].map(([id, tr, n, trust]) => ({ id, tr, n, trust, role: 'ops', xp: 9, mi: 0 }));
function company(sector = 'coffee'): any {
  const s: any = E.newGame({ name: 'Asha', co: 'Works', city: 'Hyderabad', sector, year: 2026, seed: 19, now: T0, demo: true, lvl: 4 } as any).state;
  Object.assign(s, { pending: null, inbox: [], endQ: [], pendingEv: null, nextEvent: 1e9, boardAt: 1e9, crunchAt: 1e9, cash: 5e8, hold: 1 });
  s.staff = { ...s.staff, ops: 2, eng: 2, rep: 3, mkt: 2 }; s.ppl = PEOPLE.map((p) => ({ ...p }));
  const free = s.b.filter((b: any) => b.t !== 'hq');
  if (!s.b.some((b: any) => b.t === 'sales')) free[0].t = 'sales';
  if (!s.b.some((b: any) => b.t === 'mkt')) { const at = free.find((b: any) => b.t !== 'sales'); if (at) at.t = 'mkt'; else s.b.push({ ...free[0], t: 'mkt', i: free[0].i + 1 }); }
  for (const b of s.b) if (b.t === 'sales' || b.t === 'mkt') Object.assign(b, { lvl: 2, up: 0, s: 0 });
  s.lev = { ...s.lev, budget: 200000 };
  return s;
}
const send = (s: any, a: any) => E.act(s, Action.parse(a), s.ts + 10);
const act = (s: any, a: any): any => { const r = send(s, a); assert.equal(r.error, undefined, JSON.stringify(a) + r.error); return r.state; };
const info = (s: any, o: string) => (X.bindView(s), X.headInfo(o));
const rate = (s: any, t: string) => (X.bindView(s), X.prod(s.b.find((b: any) => b.t === t)).r);
const month = (s: any) => { const r = act(s, { type: 'endMonth' }); Object.assign(r, { pending: null, pendingEv: null, inbox: [], endQ: [] }); return r; };

test('they start on the first of next month, and then what the office makes changes by exactly their part', () => {
  for (const [t, other] of [['sales', 'mkt'], ['mkt', 'sales']] as const) {
    const s = act(company(), { type: 'officeHead', t, id: 'p3' }), off = act(s, { type: 'officeHead', t });
    assert.deepEqual(s.heads[t], { pid: 'p3', name: 'Ravi', from: s.mi + 1 }); near(rate(s, t), rate(off, t), 'nothing changes this month');
    assert.equal(info(s, t).holder.started, false);
    const on = { ...s, heads: { [t]: { ...s.heads[t], from: s.mi } } }; // the same company, once the month has turned
    assert.ok(rate(off, t) > 0); near(rate(on, t) / rate(off, t), 0.85, t); near(rate(on, other), rate(off, other), 'the other office is untouched');
  }
});
test('when a month closes, the rest is counted once: the same company with and without them differs by it', () => {
  const base = company(); base.accts = [{ id: 'a1', n: 'Big', share: 0.05, sat: 60, since: base.mi, asked: 99, care: 'quality' }];
  const run = (t: string, id: string | null) => { let s = structuredClone(base); s = act(s, { type: 'officeHead', t, id: id || 'p6' }); if (!id) s = act(s, { type: 'officeHead', t }); s = month(s); const first = { sat: s.accts[0].sat, hype: s.hype, morale: s.morale }; s = month(s); return { first, sat: s.accts[0].sat, hype: s.hype, morale: s.morale, mi: s.mi }; };
  const plain = run('sales', null), amb = run('sales', 'p2'), per = run('sales', 'p3');
  for (const k of ['sat', 'hype', 'morale'] as const) near(amb.first[k], plain.first[k], 'nothing is counted for the month they were named in: ' + k);
  assert.ok(amb.sat < plain.sat && per.sat > plain.sat, `${amb.sat} ${plain.sat} ${per.sat}`);
  const mk = run('mkt', null), mp = run('mkt', 'p3'), mr = run('mkt', 'p5');
  assert.ok(mp.hype > mk.hype, `${mp.hype} ${mk.hype}`); assert.ok(mr.morale < mk.morale);
});
test('taking someone off mid-month leaves that month’s cost behind, and there is nothing to gain by swapping', () => {
  const s = act(company(), { type: 'officeHead', t: 'sales', id: 'p5' }), on = { ...s, heads: { sales: { ...s.heads.sales, from: s.mi } } };
  const off = act(on, { type: 'officeHead', t: 'sales' }); assert.equal(off.heads.sales, undefined); assert.equal(Math.round(off.morale - act(on, { type: 'officeHead', t: 'mkt', id: 'p6' }).morale), -1);
  const swapped = act(on, { type: 'officeHead', t: 'sales', id: 'p6' }); assert.equal(Math.round(swapped.morale - off.morale), 0); assert.equal(swapped.heads.sales.from, s.mi + 1);
  // not started yet: nothing has been given, so nothing is owed
  assert.equal(Math.round(act(s, { type: 'officeHead', t: 'sales' }).morale - act(s, { type: 'officeHead', t: 'mkt', id: 'p6' }).morale), 0);
});
test('one person, one job, across every kind of job', () => {
  let s = act(company(), { type: 'officeHead', t: 'sales', id: 'p2' });
  for (const a of [{ type: 'officeHead', t: 'mkt', id: 'p2' }, { type: 'inCharge', id: 'p2' }, { type: 'delegate', id: 'coo', t: 'p2', budget: 1e6, i: s.mi }, { type: 'officeHead', t: 'sales', id: 'p2' }]) assert.ok(send(s, a).error, JSON.stringify(a));
  s.cities = [...new Set([...s.cities, 'Pune'])]; assert.ok(send(s, { type: 'cityLead', i: s.cities.indexOf('Pune'), id: 'p2' }).error);
  assert.match(info(s, 'mkt').people.find((p: any) => p.pid === 'p2').lock, /^At the head of /);
  s = act(s, { type: 'inCharge', id: 'p3' }); assert.ok(send(s, { type: 'officeHead', t: 'mkt', id: 'p3' }).error); assert.equal(info(s, 'mkt').people.find((p: any) => p.pid === 'p3').lock, 'In charge of the works');
  X.bindView(s); assert.ok(X.mandateInfo().every((m: any) => m.pid !== 'p2'));
});
test('when they leave, the post is empty and the company is told', () => {
  let s = act(company(), { type: 'officeHead', t: 'mkt', id: 'p4' }); s.ppl = s.ppl.map((p: any) => (p.id === 'p4' ? { ...p, gone: 1 } : p));
  assert.equal(info(s, 'mkt').holder, null); s = month(s); assert.equal(s.heads.mkt, undefined); assert.match(JSON.stringify(s.log), /Meena has left\. Nobody is at the head of /);
});
test('where the sales office is the company’s works, it has its own person in charge and no head', () => {
  const s = company('saas'); X.bindView(s); assert.equal(X.worksInfo().t, 'sales'); assert.equal(info(s, 'sales'), null); assert.ok(send(s, { type: 'officeHead', t: 'sales', id: 'p2' }).error); assert.ok(info(s, 'mkt'));
  assert.equal(info(s, 'lab'), null); assert.ok(send(s, { type: 'officeHead', t: 'lab', id: 'p2' }).error);
  s.b = s.b.filter((b: any) => b.t !== 'mkt'); assert.equal(info(s, 'mkt'), null, 'no studio, no head');
});
test('the panel in the building says what each would give and cost, and every button’s move is accepted', () => {
  const s = company(), kit = { esc: (x: any) => String(x ?? '') }, draw = (s: any) => chargeHere(info(s, 'sales'), s.mi, kit, headJob('sales', 'Sales Office')), h = draw(s);
  assert.ok(h.includes('aria-label="Head of Sales Office"')); for (const tr of TRAITS) assert.ok(h.includes(H.HEADS.sales[tr].give) && h.includes(H.HEADS.sales[tr].take), tr);
  const buttons = [...h.matchAll(/data-act="officeHead" data-v="sales\|(p\d)">Put (\w+) at the head</g)]; assert.equal(buttons.length, 5);
  for (const [, id, name] of buttons) { const on = act(s, { type: 'officeHead', t: 'sales', id }), d = draw(on); assert.ok(d.includes(`<b>${name}</b>`) && d.includes('Starts on the first of next month.') && d.includes(`data-v="sales|">Take ${name} off this`)); assert.equal(draw(act(on, { type: 'officeHead', t: 'sales' })), h); }
  assert.doesNotMatch(h, /good for|best for|suits|recommended|should/i);
});
