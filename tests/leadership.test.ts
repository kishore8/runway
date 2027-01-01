// The leadership table (lib/engine/leadership.ts, systems/leadership.ts): what people believe, what it gives and costs, and what
// happens when two of them disagree.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
import '../lib/engine/content.ts';
import * as L from '../lib/engine/leadership.ts';
import { Action } from '../lib/game/action-schema.ts';
import { leadershipTable } from '../lib/client/leadership-screen.ts';
const X = E as any, T0 = 1_800_000_000_000;
const sit = (key: any, want: L.Want, trust = 70, months = 1): L.Sitting => ({ key, want, trust, months });
const good = { net: 1, runway: 99, users: 0.1, health: 90, morale: 90 };

test('every belief gives one thing and costs another, and what it costs does not wait for trust', () => {
  for (const w of L.WANTS) {
    const on = L.monthOf(sit('cfo', w), 'plain'), cold = L.monthOf(sit('cfo', w, 20), 'plain'), v = (p: L.Part) => [p.cash, p.users, -p.debt, p.morale];
    assert.ok(v(on).some((n) => n > 0) && v(on).some((n) => n < 0), w); assert.ok(!v(cold).some((n) => n > 0) && v(cold).some((n) => n < 0), w + ' without trust');
  }
});
test('people judge the company by what it did', () => {
  assert.equal(L.judge('profit', { ...good, net: -1, runway: 5 }), -1); assert.equal(L.judge('growth', { ...good, net: -1, runway: 5 }), 1);
  assert.equal(L.judge('growth', { ...good, users: 0 }), -1); assert.equal(L.judge('growth', { ...good, users: null }), 0);
  assert.equal(L.judge('quality', { ...good, health: 30 }), -1); assert.equal(L.judge('people', { ...good, morale: 30 }), -1);
});
test('a quarrel in hand halves what both cost; one left alone halves what both give; a table that always agrees costs more', () => {
  const t = [sit('cfo', 'profit'), sit('cpo', 'growth')], same = [sit('cfo', 'growth'), sit('cpo', 'growth')];
  assert.equal(L.moodOf(t[0], t, {}), 'argue'); assert.equal(L.moodOf(t[0], t, { 'cfo|cpo': 60 }), 'odds'); assert.equal(L.moodOf(same[0], same, {}), 'same'); assert.equal(L.moodOf(t[0], [t[0]], {}), 'alone');
  const m = (mood: L.Mood) => L.monthOf(t[1], mood);
  assert.equal(m('argue').cash, L.COSTS.growth.cash / 2); assert.equal(m('same').cash, L.COSTS.growth.cash * 1.5); assert.equal(m('odds').users, L.GIVES.growth.users / 2); assert.equal(m('odds').morale, -1);
});
test('a growing company that loses money sets its CFO against its CPO; a good month calms both', () => {
  const a = sit('cfo', 'profit'), b = sit('cpo', 'growth'), burning = { ...good, net: -1, runway: 5 };
  assert.ok(L.drift(a, b, burning, false) > L.drift(a, b, { ...good, users: 0.02, net: -1, runway: 20 }, false)); assert.ok(L.drift(a, b, good, false) < 0);
  assert.equal(L.drift(a, b, burning, true), L.drift(a, b, burning, false) / 2, 'a CHRO halves it');
});

function company(lvl = 5): any {
  const s: any = E.newGame({ name: 'Asha', co: 'Works', city: 'Hyderabad', sector: 'saas', year: 2026, seed: 19, now: T0, demo: true, lvl: 4 } as any).state;
  Object.assign(s, { pending: null, inbox: [], endQ: [], pendingEv: null, nextEvent: 1e9, boardAt: 1e9, crunchAt: 1e9, cash: 5e9, hold: 1 });
  s.b.find((b: any) => b.t === 'hq').lvl = lvl;
  s.staff = { ...s.staff, fin: 1 }; s.ppl = [{ id: 'p1', tr: 'steady', n: 'Meena', role: 'fin', trust: 80, xp: 9, mi: 0 }];
  return s;
}
const send = (s: any, a: any) => E.act(s, Action.parse(a), s.ts + 10);
const act = (s: any, a: any): any => { const r = send(s, a); assert.equal(r.error, undefined, JSON.stringify(a) + r.error); return r.state; };
const info = (s: any) => (X.bindView(s), X.tableInfo());
const seat = (s: any, k: string) => info(s).seats.find((x: any) => x.key === k);
const month = (s: any) => { const r = act(s, { type: 'endMonth' }); Object.assign(r, { pending: null, pendingEv: null, endQ: [] }); return r; };
const bring = (s: any, k: string, want: L.Want) => { const c = seat(s, k).outside[0], r = act(s, { type: 'seat', t: k, i: 0, k: c.q % 100 }); r.ppl.at(-1).want = want; return r; };

test('seats open with the headquarters; two people from outside never want the same, and their want is not on the page', () => {
  assert.deepEqual(info(company(1)).seats.filter((x: any) => x.open).map((x: any) => x.key), ['cto', 'coo', 'cpo']); assert.ok(send(company(1), { type: 'seat', t: 'cfo', i: 0, k: 0 }).error);
  const s = company();
  for (const x of info(s).seats) { assert.equal(x.outside.length, 2); assert.ok(x.outside.every((c: any) => c.want === undefined)); const [a, b] = x.outside.map((c: any) => L.WANTS.find((w) => L.SAID[w].includes(c.said))); assert.notEqual(a, b); }
});
test('somebody from outside is paid for, starts next month and is on the payroll; letting them go costs a month', () => {
  const s = company(), c = seat(s, 'cfo').outside[0], before = (X.bindView(s), X.payrollInfo().total), t = bring(s, 'cfo', 'profit');
  assert.ok(Math.abs(s.cash - t.cash - c.fee) < c.fee * 0.05, `${s.cash - t.cash} ${c.fee}`);
  X.bindView(t); const pay = X.payrollInfo(); assert.ok(pay.total > before); assert.equal(pay.rows.find((r: any) => r.r === 'exec').k, 1);
  assert.equal(t.staff.fin, s.staff.fin, 'nobody’s desk is taken'); assert.equal(seat(t, 'cfo').holder.started, false);
  const off = act(t, { type: 'seat', t: 'cfo' }); assert.equal(off.mandates.cfo, undefined); assert.ok(!off.ppl.some((p: any) => p.exec)); assert.equal(off.staff.fin, s.staff.fin);
  assert.ok(send(s, { type: 'seat', t: 'cfo', i: 0, k: (c.q + 1) % 100 }).error, 'last quarter’s people have gone');
});
test('somebody from inside can be promoted, and goes back to their job', () => {
  const s = act(company(), { type: 'seat', t: 'cfo', id: 'p1' }); assert.equal(s.mandates.cfo.pid, 'p1');
  const t = act(s, { type: 'seat', t: 'cfo' }); assert.ok(t.ppl.some((p: any) => p.id === 'p1'));
});
test('left alone, a CFO and a CPO who want opposite things fall out, and one of them goes', () => {
  let s = bring(bring(company(), 'cfo', 'profit'), 'cpo', 'growth'), told = false, out = false;
  for (let i = 0; i < 30 && !out; i++) { s.ppl.forEach((p: any) => { if (p.exec) p.trust = 60; }); s.fin.months.forEach((m: any) => { m.net = -1e9; }); s = month(s); if (s.phase !== 'hq') break; told ||= s.inbox.some((m: any) => /stopped agreeing/.test(m.title)); out = s.inbox.some((m: any) => /is out$/.test(m.title)); }
  assert.ok(told && out, `${told} ${out} ${JSON.stringify(s.table)}`); assert.equal(s.ppl.filter((p: any) => p.exec).length, 1);
});
test('the founder can step in once a month: back one, or give them the evenings', () => {
  let s = bring(bring(company(), 'cfo', 'profit'), 'cpo', 'growth'); s = month(month(s)); s.table.q['cfo|cpo'] = 60;
  const who = (x: any, k: string) => x.ppl.find((p: any) => p.id === x.mandates[k].pid);
  const back = act(s, { type: 'seat', t: 'cfo', r: 'cpo' }); assert.equal(back.table.q['cfo|cpo'], 20); assert.ok(who(back, 'cfo').trust > who(s, 'cfo').trust && who(back, 'cpo').trust < who(s, 'cpo').trust);
  assert.ok(send(back, { type: 'seat', t: 'cpo', r: 'cfo' }).error, 'once a month');
  const talk = act(s, { type: 'seat', t: 'cfo', r: 'cpo', on: true }); assert.equal(talk.table.q['cfo|cpo'], 35); assert.ok(talk.hype < s.hype); assert.equal(Math.round(who(talk, 'cfo').trust), Math.round(who(s, 'cfo').trust));
});
test('the page says what they cost and what they say, and never what they want before it is plain', () => {
  let s = company(); const kit = { esc: String, money: (n: number) => '₹' + n, armed: () => false };
  const plain = Object.values(L.PLAIN), draw = (x: any) => leadershipTable(info(x), kit);
  assert.match(draw(s), /Bring in .* a month/); assert.ok(plain.every((p) => !draw(s).includes(p)));
  s = month(bring(s, 'cfo', 'profit')); assert.ok(plain.every((p) => !draw(s).includes(p)));
  for (let i = 0; i < 3; i++) s = month(s);
  assert.ok(draw(s).includes(L.PLAIN.profit)); assert.match(draw(s), /Last month: /); assert.doesNotMatch(draw(s), /undefined|NaN/);
});
test('with nobody at the table nothing changes', () => { const s = month(company()); assert.equal(s.table, undefined); });
