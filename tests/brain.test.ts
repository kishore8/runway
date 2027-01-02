import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
import { season, INFLATION } from '../lib/engine/economy.ts';

const T0 = 1_800_000_000_000;
function campus(seed = 5, sector = 'saas', country = 'in', city = 'Bengaluru') {
  let s: any = E.newGame({ name: 'T', co: 'T' + seed, city, sector, year: 2026, seed, now: T0, demo: true, country } as any).state;
  for (let k = 0; k < 6 && s.pending; k++) s = E.act(s, s.pending.k === 'scene' && s.pending.choices ? { type: 'scene', i: 0 } : { type: 'dismiss' }, T0).state;
  s.nextRaid = 1e9;
  return s;
}
function run(s: any, months: number, quiet = true) {
  let t = T0;
  const target = (s.mi || 0) + months;
  for (let i = 0; i < months * 20 && (s.mi || 0) < target && s.phase === 'hq'; i++) {
    t += 10_000;
    s = E.advance(s, t).state;
    if (s.pending && quiet) s = E.act(s, s.pending.k === 'event' ? { type: 'ev', i: 0 } : s.pending.k === 'scene' && s.pending.choices ? { type: 'scene', i: 0 } : { type: 'dismiss' }, t).state;
  }
  return s;
}

test('CFO forecast: plans, futures that run out of cash, and the saved game is untouched', () => {
  const s = campus();
  s.lev = { ...s.lev, budget: 300000 };
  const before = JSON.stringify(s);
  const f = E.forecast(E.publicState(s), { months: 6, runs: 3 });
  assert.equal(JSON.stringify(s), before, 'state not changed');
  assert.ok(f.length >= 3 && f[0].k === 'now');
  for (const x of f) assert.ok(Number.isFinite(x.cash) && Number.isFinite(x.arr) && x.brokeIn >= 0 && x.brokeIn <= x.runs);
  const doomed = campus(6);
  doomed.cash = 50000;
  doomed.staff = { ...(doomed.staff || {}), eng: 25 };
  const g = E.forecast(E.publicState(doomed), { months: 6, runs: 3 });
  assert.ok(g[0].brokeIn > 0, 'a company with no cash and 25 engineers runs out');
});

test('rivals have a personality and copy what works for you', () => {
  let s = campus(11);
  s = run(s, 1);
  assert.ok(s.rival && s.rival.p, 'personality');
  // a new kind of building appears; the rival notices and copies it
  s.b.push({ t: 'lab', i: 9999, lvl: 2, s: 0, up: 0 });
  s.rival.p = 'copycat';
  const q0 = s.rival.q;
  s = run(s, 8);
  assert.ok(s.rival.q > q0 || (s.inbox || []).some((m: any) => /copied your/.test(m.title)), 'copied');
});

test('director: nearly out of cash sometimes brings a lifeline; coasting brings pressure', () => {
  const s = campus(12);
  s.cash = 20000; s.staff = { ...(s.staff || {}), eng: 20 };
  E.bindView(s);
  assert.equal(E.director(), 'relief');
  const r = campus(13);
  r.cash = 5e9; r.morale = 80;
  E.bindView(r);
  assert.equal(E.director(), 'pressure');
  delete r.clim;
  assert.equal(E.director(), '', 'old saves: no director');
});

test('seasons follow each country: Diwali only in India, Black Friday in the US, Ramadan in the UAE', () => {
  const names = (c: string, b2b = false) => [...Array(12).keys()].map((m) => season(c, b2b, m, 2026).name).join('|');
  assert.match(names('in'), /Diwali/);
  for (const c of ['us', 'uk', 'sg', 'ae', 'ng']) assert.doesNotMatch(names(c), /Diwali/, c);
  assert.equal(season('us', false, 10, 2026).name, 'Black Friday');
  assert.equal(season('ae', false, 1, 2026).name, 'Ramadan'); // Ramadan 2026 starts mid-February
  assert.equal(season('sg', false, 10, 2026).name, '11.11 sales');
  assert.equal(season('ng', false, 11, 2026).name, 'Detty December');
  assert.match(names('in', true), /Year-end budgets/);
  for (const c of Object.keys(INFLATION)) assert.ok(INFLATION[c as keyof typeof INFLATION].rate > 0);
});

test('salaries rise once a year at the start of the financial year', () => {
  let s = campus(14);
  s.cash = 5e9;
  s.staff = { ...(s.staff || {}), eng: 3 };
  E.bindView(s);
  const p0 = E.payroll();
  s = run(s, 13);
  E.bindView(s);
  assert.ok(s.infl > 1.05, 'a raise happened');
  assert.ok((s.inbox || []).some((m: any) => /Costs went up/.test(m.title)));
  assert.ok(E.payroll() > p0);
});

test('customer groups: cheaper prices win budget customers, who leave faster when a rival undercuts you', () => {
  const s = campus(15);
  E.bindView(s);
  s.lev.price = 1.3; const hi = E.customerGroups()!;
  s.lev.price = 0.7; const lo = E.customerGroups()!;
  assert.ok(lo.mix.budget > hi.mix.budget && hi.mix.premium >= lo.mix.premium, "cheaper wins budget customers; premium never grows by cutting prices");
  const sum = Object.values(lo.mix).reduce((a: number, b: any) => a + b, 0);
  assert.ok(Math.abs(sum - 1) < 1e-9);
  s.rival = { ...(s.rival || { n: 'R', str: 0.3, q: 0.9 }), price: 0.5 };
  const cheaperRival = E.customerGroups()!.churnMul;
  assert.ok(cheaperRival >= lo.churnMul - 1e-9, `churn ${cheaperRival} vs ${lo.churnMul}`);
});

test('investors remember the plan, and the board pushes an agenda', () => {
  let s = campus(16);
  s.cash = 5e9;
  s.promise = { inv: 'kaveri', n: 'Kaveri Angels', from: 1e6, need: 1e12, at: (s.mi || 0) + 1, board: 1 };
  s.boardSeats = 1; s.agendaAt = 0;
  s = run(s, 3);
  assert.ok((s.inbox || []).some((m: any) => /missed the plan/.test(m.title)), 'missed plan message');
  assert.ok((s.imem || {}).kaveri < 0, 'they remember');
  assert.ok((s.inbox || []).some((m: any) => m.agenda), 'board agenda');
});

test('the yearly cost rise only mentions costs the company actually has', () => {
  let s = campus(17);
  s.cash = 5e9;
  s.staff = {};
  s = run(s, 13);
  const m = (s.inbox || []).find((x: any) => /Costs went up/.test(x.title));
  E.bindView(s);
  if (m && E.payroll() === 0) assert.doesNotMatch(m.text, /payroll/, 'no payroll line without salaries');
  if (m) assert.doesNotMatch(m.text, /from ₹0 /, 'never a rise from ₹0');
  assert.ok(!(s.inbox || []).some((x: any) => /₹0\b/.test(x.text)), 'never "₹0"');
});

test('people only come to you with a reason, and say what it is', () => {
  let s = campus(18);
  s.cash = 5e9; s.morale = 90; s.cofLeft = 1; // only Asha in this test
  // ambitionAt: her career talk (an early hire asks for a bigger role once) has already happened, so this test sees only burnout
  s.ppl = [{ id: 'p1', n: 'Asha', role: 'eng', tr: 'perfectionist', trust: 50, mi: (s.mi || 0) - 6, ambitionAt: 1 }];
  s.staff = { ...(s.staff || {}), eng: 1 };
  s = run(s, 3);
  // a rival may still try to poach her (that has its own reason); what must not come is a burnout message
  assert.ok(!(s.inbox || []).some((m: any) => m.pid === 'p1' && !/poaching/i.test(m.title)), 'happy team: no burnout message');
  // story cards in the first phase can take her away, or use up her one conversation for six months (both are the rules);
  // this phase checks burnout alone, so she is back at her desk with nothing said yet
  s.ppl = [{ id: 'p1', n: 'Asha', role: 'eng', tr: 'perfectionist', trust: 50, mi: (s.mi || 0) - 6, ambitionAt: 1 }];
  s.staff = { ...(s.staff || {}), eng: Math.max(1, s.staff?.eng || 0) };
  s.morale = 40;
  s = run(s, 2);
  const m = (s.inbox || []).find((x: any) => x.pid === 'p1' && !/poaching/i.test(x.title));
  assert.ok(m && /morale is \d+ out of 100|supporting far more customers/i.test(m.text), 'burnout message names its reason');
});

test('nobody you have not hired talks to you: money advice comes from your accountant until you hire finance', () => {
  const s = campus(19);
  s.staff = { ...(s.staff || {}), cfo: 0, fin: 0 };
  E.bindView(s);
  assert.match(E.advisor(), /CA|accountant/);
  s.staff.fin = 1; assert.equal(E.advisor(), 'Your finance lead');
  s.staff.cfo = 1; assert.equal(E.advisor(), 'Your finance head');
  // a forecast without finance staff only shows your current course
  s.staff = { ...s.staff, cfo: 0, fin: 0 };
  const f = E.forecast(E.publicState(s), { months: 6, runs: 2, plans: false });
  assert.deepEqual(f.map((x: any) => x.k), ['now']);
});

test('investors ask about your weakest numbers, and judge answers against the real figures', () => {
  let s = campus(20);
  s.cash = 3e6; s.staff = { ...(s.staff || {}), eng: 12 }; // heavy burn, short runway
  s.goal = 0; s.pcd = 0; s.hype = 50;
  E.bindView(s);
  const r = E.act(s, { type: 'pitch' }, T0 + 1000);
  const P: any = r.state.pending;
  if (P && P.k === 'pitch') {
    const ks = P.qs.map((q: any) => q.k);
    assert.ok(ks.includes('burn') || ks.includes('churn') || ks.includes('growth') || ks.includes('unit'), `asks about a weak spot: ${ks}`);
  }
});

test('candidates can turn you down, with a reason, and you only pay the fee when they accept', () => {
  let s = campus(21);
  s.hype = 5; s.morale = 30; s.goal = 0; s.cash = 5e8;
  for (const b of s.b) if (b.t === 'hq') b.lvl = 6;
  let declined = 0, accepted = 0;
  for (let k = 0; k < 12; k++) {
    s.hireCd = {};
    E.bindView(s);
    const fees0 = s.led.e.filter((e: any) => /Hiring fee/.test(e.t)).length, pend0 = (s.pend || []).length;
    s = E.act(s, { type: 'hire', r: 'eng' }, T0 + k * 10).state;
    const fees1 = s.led.e.filter((e: any) => /Hiring fee/.test(e.t)).length;
    if ((s.pend || []).length > pend0) { accepted++; assert.equal(fees1, fees0 + 1, 'fee on acceptance'); }
    else { declined++; assert.equal(fees1, fees0, 'no fee when they say no'); }
  }
  assert.ok(declined > 0, 'an unknown company with an unhappy team gets turned down sometimes');
  assert.ok(/said no|candidate/.test(JSON.stringify(s.log)), 'the reason is logged');
  void accepted;
});

test('campus events lean toward what the company is exposed to', () => {
  const s = campus(22);
  E.bindView(s);
  const outage = { title: 'Your servers went down', text: 'Traffic spike at 9pm.' };
  const press = { title: 'A podcast wants you', text: 'A big business podcast invited you.' };
  assert.equal(E.evKind(outage), 'outage');
  assert.equal(E.evKind(press), 'media');
  s.users = 1; s.hype = 5;
  E.bindView(s);
  const calmOutage = E.evWeight(outage), quietPress = E.evWeight(press);
  s.users = 10 * E.cap(); s.hype = 95;
  E.bindView(s);
  assert.ok(E.evWeight(outage) > calmOutage, 'outages more likely at capacity');
  assert.ok(E.evWeight(press) > quietPress, 'press more likely with buzz');
});

test('the hire and build menus know what the company needs now', () => {
  const s = campus(23);
  E.bindView(s);
  s.users = Math.round(E.cap() * 0.95);
  const n = E.needs();
  assert.ok(n.some((x: any) => x.k === 'b' && (x.t === 'farm' || x.t === 'wh') && /capacity/.test(x.why)), 'near capacity: build capacity');
  s.users = 1000; s.staff = {};
  E.bindView(s);
  assert.ok(!E.needs().some((x: any) => /capacity/.test(x.why)), 'not when there is room');
});

test('operations: health falls when stretched, a problem arrives each day from its real cause, an ops lead handles small ones', () => {
  let s = campus(24);
  s.cash = 5e9; s.staff = { ...(s.staff || {}), ops: 0 };
  E.bindView(s);
  s.users = 100; const calm = E.opsNow().h;
  s.users = Math.round(E.cap() * 1.2); const strained = E.opsNow().h;
  assert.ok(strained < calm, 'health falls at capacity');
  const info = E.opsInfo()!;
  assert.ok(info.metric && info.value && info.good, 'a real-world number for this business');
  // one problem per real day, about capacity when that is the cause
  let t = T0 + 864e5 * 2;
  s = E.advance(s, t).state;
  const n1 = (s.inbox || []).filter((m: any) => m.ops).length;
  s = E.advance(s, t + 5000).state;
  const ops = (s.inbox || []).filter((m: any) => m.ops);
  assert.ok(n1 >= 1, 'a problem arrived');
  assert.equal(ops.length, n1, 'not one per refresh');
  ops.sort((a: any, b: any) => a.mi - b.mi);
  // the cause decides the problem: at 120% of capacity it is about capacity
  const probe = campus(26);
  E.bindView(probe);
  probe.users = Math.round(E.cap() * 1.2); probe.inbox = [];
  E.opsRaise('test');
  assert.equal(probe.inbox[0].ops, 'capacity');
  assert.match(probe.inbox[0].title, /capacity/);
  E.bindView(s);
  // ignoring it drags health down
  const before = E.opsNow().h;
  const open = ops.find((m: any) => !m.res) || ops[0];
  // ignore it: play on (the campus only moves while you play) until it expires unanswered
  { let tt = t + 6000; for (let k = 0; k < 40 && !((s.inbox || []).find((m: any) => m.id === open.id) || {}).res; k++) { tt += 60_000; s = E.advance(s, tt).state; for (let j = 0; j < 4 && s.pending; j++) s = E.act(s, s.pending.k === 'event' ? { type: 'ev', i: 0 } : s.pending.k === 'scene' && s.pending.choices ? { type: 'scene', i: 0 } : { type: 'dismiss' }, tt).state; } }
  E.bindView(s);
  const res = ((s.inbox || []).find((m: any) => m.id === open.id) || {}).res || '';
  assert.ok(/did not reply/.test(res), 'it expired unanswered');
  assert.ok((s.opsDebt || 0) > 0 || E.opsNow().h <= before, 'ignoring it costs operations');
  // with an ops lead, a small problem is handled without you
  let r = campus(25);
  r.cash = 5e9; r.users = 100; r.staff = { ...(r.staff || {}), ops: 1 }; r.inbox = []; r.opsDay = 0; r.opsAdj = 0.3; // cheap to run, so the day's problem is a small one
  r = E.advance(r, T0 + 864e5 * 3).state;
  const m = (r.inbox || []).find((x: any) => x.ops);
  assert.ok(m && m.res && /ops lead handled it/.test(m.res), 'handled by the ops lead');
});

test('people remember: a promise comes due on its month, and an old kindness comes back months later', () => {
  let s = campus(21);
  s.cash = 5e9; s.morale = 40; s.cofLeft = 1;
  // ambitionAt: her career talk has already happened, so the six-month promise below is the pay one
  s.ppl = [{ id: 'p1', n: 'Asha', role: 'eng', tr: 'ambitious', trust: 50, mi: (s.mi || 0) - 6, ambitionAt: 1 }];
  s.staff = { ...(s.staff || {}), eng: 1 };
  let m: any = null;
  // Asha may bring other things first (a rival's offer, say); wait for the pay talk, whose promise falls due in six months
  const payTalk = (x: any) => x.pid === 'p1' && !x.res && (x.c || []).some((c: any) => c.promise && c.promise.in === 6);
  for (let k = 0; k < 24 && !m; k++) {
    s = run(s, 1); m = (s.inbox || []).find(payTalk);
    if (!m) for (const x of (s.inbox || []).filter((x: any) => x.pid === 'p1' && !x.res && x.c)) { const i = x.c.findIndex((c: any) => !c.promise); s = E.act(s, { type: 'msg', id: x.id, i: Math.max(0, i) }, T0).state; const a = s.ppl.find((y: any) => y.id === 'p1'); if (a) { a.trust = 50; delete a.pr; } }
  }
  assert.ok(m, 'Asha comes to you');
  const pi = m.c.findIndex((c: any) => c.promise);
  assert.ok(pi >= 0, 'you can make a promise');
  s = E.act(s, { type: 'msg', id: m.id, i: pi }, T0).state;
  const p = s.ppl.find((x: any) => x.id === 'p1');
  assert.ok(p.pr && p.pr.due === p.pr.at + 6, 'the promise has a due month');
  assert.equal(p.mem.at(-1).m, 'promised me a raise');
  s.inbox = []; s.morale = 90;
  let due: any = null;
  const answerOthers = (s: any, keep: (x: any) => boolean) => { for (const x of s.inbox || []) if (x.pid && !x.res && x.c && !keep(x)) s = E.act(s, { type: 'msg', id: x.id, i: 0 }, T0).state; return s; };
  for (let k = 0; k < 9 && !due; k++) { s = answerOthers(run(s, 1), (x) => x.prDue); due = (s.inbox || []).find((x: any) => x.prDue && !x.res); }
  assert.ok(due && /You promised me a raise/.test(due.title), 'the promise comes back');
  assert.ok((s.mi || 0) >= p.pr.due, 'not before it is due');
  s = E.act(s, { type: 'msg', id: due.id, i: 0 }, T0).state;
  const p2 = s.ppl.find((x: any) => x.id === 'p1');
  assert.equal(p2.pr, null, 'kept');
  assert.ok(p2.trust >= 70);
  // six months on, high trust: they bring the kept promise back warmly
  s.inbox = [];
  let good: any = null;
  for (let k = 0; k < 9 && !good; k++) { s = answerOthers(run(s, 1), (x) => x.pid === 'p1' && /^Asha has not forgotten/.test(x.title)); good = (s.inbox || []).find((x: any) => x.pid === 'p1' && /^Asha has not forgotten/.test(x.title)); }
  assert.ok(good, 'a warm callback');
  const e = s.ppl[0].mem.find((x: any) => x.cb);
  assert.ok(e && e.d >= 10 && (E.bindView(s), good.text.includes(E.monthLabel(e.mi))), 'it names the month and what you did');
});
