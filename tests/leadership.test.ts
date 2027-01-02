// The leadership table (lib/engine/leadership.ts, systems/leadership.ts): what people believe, what it gives and costs, and what
// happens when two of them disagree.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
import '../lib/engine/content.ts';
import * as L from '../lib/engine/leadership.ts';
import { upgrade } from '../lib/engine/save-format.ts';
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

/* One CFO (Codex's review of 2 January 2027): hiring "a CFO" and filling the CFO seat were two people with one title. */
const finance = (o: any = {}) => { const s = company(); s.staff = { ...s.staff, fin: 0, cfo: 1 }; s.ppl = [{ id: 'p1', tr: 'steady', n: 'Meena', role: 'cfo', trust: 50, xp: 0, mi: 0, ...o }]; return s; };
const worth = (s: any) => (X.bindView(s), X._test.finM());
const title = (s: any, id = 'p1') => (X.bindView(s), X.personTitle(s.ppl.find((p: any) => p.id === id)));
test('the finance hire is a finance head, and the screen says why they cannot take the seat yet', () => {
  const s = finance(), c = seat(s, 'cfo'); assert.equal(title(s), 'Finance head'); assert.equal(c.holder, null); assert.deepEqual(c.inside, []); assert.deepEqual(c.soon, [{ n: 'Meena', role: 'Finance head', trust: 50, xp: 0 }]);
  const html = leadershipTable(info(s), { esc: String, money: String, armed: () => false }); assert.match(html, /Meena, finance head, is not ready for it: trust 50 of 60, 0 of 6 XP/);
  const low = finance(); low.b.find((b: any) => b.t === 'hq').lvl = 1; assert.match(leadershipTable(info(low), { esc: String, money: String, armed: () => false }), /CFO opens with level 2 of your headquarters\. Until then Meena looks after the money as finance head/);
});
test('the 20% goes with the seat: promoted, brought in from outside, taken out again, and after a reload', () => {
  const none = finance({ trust: 80, xp: 9 }), base = worth(none); assert.equal(X.advisor(), 'Your finance head');
  const at = act(none, { type: 'seat', t: 'cfo', id: 'p1' }); assert.equal(worth(at), base, 'not before they start'); assert.equal(title(at), 'Finance head, CFO from next month');
  const on = month(at); assert.ok(Math.abs(worth(on) / base - 1.2) < 0.001); assert.equal(title(on), 'CFO'); assert.equal(X.advisor(), 'Your CFO'); assert.equal(worth(JSON.parse(JSON.stringify(on))), worth(on));
  assert.ok(Math.abs(worth(act(on, { type: 'seat', t: 'cfo' })) - base) < 0.001);
  const out = month(bring(finance(), 'cfo', 'profit')), x = out.ppl.at(-1); assert.ok(Math.abs(worth(out) / base - 1.2) < 0.001); assert.equal(title(out, x.id), 'CFO'); assert.equal(title(out), 'Finance head'); assert.equal(X.advisor(), 'Your CFO');
  X.bindView(out); assert.equal(X.payrollInfo().rows.filter((r: any) => r.n === 'CFO').length, 0); assert.equal(X.financeOrder().active, true);
  const alone = month(bring(company(), 'cfo', 'profit')); alone.staff.fin = 0; X.bindView(alone); assert.equal(X.financeOrder().active, true, 'a CFO from outside can run the standing order');
  out.ppl.at(-1).trust = 20; assert.ok(Math.abs(worth(out) - base) < 0.001, 'nor for one who has stopped doing the job');
});
test('a CFO hired before the change keeps what they were hired for, until they leave', () => {
  const s = finance(); delete s.fmt; upgrade(s); assert.equal(s.cfoWas, 1); const on = month(s); assert.ok(Math.abs(worth(on) / worth({ ...finance(), mi: on.mi }) - 1.2) < 0.03); assert.equal(seat(on, 'cfo').was, true);
  on.staff.cfo = 0; on.ppl = []; const gone = month(on); assert.equal(gone.cfoWas, undefined);
  const fresh = finance(); assert.equal(fresh.cfoWas, undefined); const n: any = company(); delete n.fmt; upgrade(n); assert.equal(n.cfoWas, undefined);
});
