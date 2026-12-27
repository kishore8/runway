/* The mind: a plan the founder is held to, a choice between two real problems, repeats that become rules, and a rival
   whose plan can be worked out (lib/engine/mind, lib/engine/systems/mind.ts). */
import test from 'node:test';
import assert from 'node:assert/strict';
import * as Plan from '../lib/engine/mind/strategy.ts';
import * as Tension from '../lib/engine/mind/tension.ts';
import * as Repeat from '../lib/engine/mind/habitual.ts';
import * as Plot from '../lib/engine/mind/plot.ts';
const E: any = await import('../lib/engine/core.ts');
const NOW = 1_800_000_000_000, clone = (x: any) => JSON.parse(JSON.stringify(x));

function campus(o: any = {}) {
  const s: any = E.newGame({ name: 'Uma', co: 'Kite', city: 'Pune', sector: 'saas', year: 2026, seed: 31, now: NOW, demo: true } as any).state;
  Object.assign(s, { phase: 'hq', pending: null, cash: 3e7, users: 6000, hype: 45, morale: 62, mi: 20, miU: 4, clock: 16 * 120 + 118, inbox: [], nextEvent: 99999, nextRaid: 99999 }, o);
  E.bindView(s);
  return s;
}

/* ---- the plan ---- */
test('the same choice fits one plan and goes against another', () => {
  const push = { fx: { cash: -900000, usersPct: 6, hype: 5, morale: -5 } };
  assert.equal(Plan.align('growth', push, 1e6), 1);
  assert.equal(Plan.align('profit', push, 1e6), -1);
  assert.equal(Plan.align('team', push, 1e6), -1);
  assert.equal(Plan.align('customers', { fx: { usersPct: 2 } }, 1e6), 0);
  assert.equal(Plan.align('team', { fx: { morale: 6 } }, 1e6), 1);
});
test('fitting the plan makes a gain bigger, going against it costs morale, and nothing else moves', () => {
  assert.deepEqual(Plan.applyPlan({ hype: 10, cash: -500 }, 1), { hype: 12, cash: -500 });
  assert.deepEqual(Plan.applyPlan({ hype: 10 }, -1), { hype: 10, morale: -2 });
  assert.deepEqual(Plan.applyPlan({ hype: 10 }, 0), { hype: 10 });
});
test('a choice that only hurts is counted against the plan, but not charged twice', () => {
  assert.deepEqual(Plan.applyPlan({ usersPct: -3 }, -1, Plan.tempting({ fx: { usersPct: -3 } })), { usersPct: -3 });
  assert.equal(Plan.tempting({ fx: { cash: 900, usersPct: -3 } }), true);
});
test('the yearly review judges what was done, and quotes the latest exception', () => {
  const good = Plan.review({ k: 'team', at: 0, fit: 6, against: 1, last: 'Work the weekend' }, { co: 'Kite' });
  const bad = Plan.review({ k: 'team', at: 0, fit: 1, against: 4, last: 'Work the weekend' }, { co: 'Kite' });
  assert.match(good.title, /A year of/);
  assert.match(bad.title, /You said/);
  assert.match(bad.text, /Work the weekend/);
});
test('what the card shows about the plan is what happens, and the plan keeps count', () => {
  const c = { l: 'Double the ads', fx: { cash: -300000, usersPct: 5 }, t: 'Done.' };
  const s = campus({ strat: { k: 'growth', at: 18, fit: 0, against: 0 }, pending: { k: 'event', e: { title: 'An opening', text: '', c: [c, { l: 'Skip it', fx: { usersPct: -3 }, t: '' }] } } });
  assert.equal(E.choicePreview(c).plan, 1);
  assert.equal(E.choicePreview({ l: 'Skip it', fx: { usersPct: -3 } }).plan, -1);
  const a = E.act(clone(s), { type: 'ev', i: 0 }, NOW).state, b = E.act(clone(s), { type: 'ev', i: 1 }, NOW).state;
  assert.equal(a.strat.fit, 1);
  assert.equal(b.strat.against, 1);
  assert.equal(b.strat.last, 'Skip it');
  assert.match(b.pending.r.luck, /against your plan/);
  assert.equal(b.pending.r.fx.morale, undefined, "it only hurt, so the plan adds nothing");
});

/* ---- two problems ---- */
test('the question is built from the two worst problems, and only when there are two', () => {
  const f = (id: Tension.Id, score: number) => ({ id, score, fact: `${id}.` });
  assert.equal(Tension.pair([f('support', 0.9)]), null);
  assert.deepEqual(Tension.pair([f('team', 0.4), f('support', 0.9), f('ops', 0.6)])!.map((x) => x.id), ['support', 'ops']);
  assert.deepEqual(Tension.pair([f('rival', 0.9), f('growth', 0.8), f('team', 0.4)])!.map((x) => x.id), ['rival', 'team']);
  const c = Tension.card(f('support', 0.9), f('team', 0.6));
  assert.equal(c.c.length, 4);
  assert.deepEqual((c.c[0].mind as any).leave, ['team']);
});
test('the problem you leave costs you if it is still there, and nothing if you fixed it', () => {
  const left = { fires: [{ id: 'team', at: 21, mi: 18, pick: 'Clear the support queue' }], stratNo: 1, fireAt: 20 };
  const go = (morale: number) => { const s = campus({ ...clone(left), morale }); return monthEnd(s); };
  const bad = go(30), ok = go(85);
  assert.ok(bad.inbox.some((m: any) => /problem you left/.test(m.title) && /Clear the support queue/.test(m.text)));
  assert.ok(ok.inbox.some((m: any) => /it could wait/.test(m.title)));
  assert.equal(bad.fires.length, 0);
});
function monthEnd(s: any) {
  const mi = s.mi;
  let t = NOW, x = s;
  for (let k = 0; k < 400 && x.mi === mi; k++) { t += 5000; x = E.advance(x, t).state; if (x.pending) x = E.act(x, x.pending.k === 'event' ? { type: 'ev', i: 0 } : { type: 'dismiss', t: String(x.pending.k).slice(0, 10) }, t).state; if (x.hold) x = E.act(x, { type: 'endMonth' }, t).state; }
  assert.equal(x.mi, mi + 1, 'a month closed');
  return x;
}

/* ---- repeats ---- */
const city = (n: number) => ({ title: `Nagpur${n} is short of people`, text: 'Only 1 of 6 desks is filled.', from: 'x', exp: 40, c: [{ l: 'Send two people from HQ', fx: { morale: -3 }, t: 'a' }, { l: 'Pay a recruiter', fx: { cash: -100000 }, t: 'b' }, { l: 'Leave it for now', fx: { usersPct: -1.5 }, t: 'c' }] });
test('when a problem returns it offers a rule and a cure; a rule then answers for you until you end it', () => {
  let s = campus({ stratNo: 1 });
  const file = (n: number) => { E.bindView(s); return E.inboxAdd(city(n)); };
  const pick = (m: any, i: number) => { const r = E.act(s, { type: 'msg', id: m.id, i }, NOW); assert.ok(!r.error, r.error); s = r.state; };
  let m = file(1); assert.equal(m.c.length, 3); pick(m, 0);
  m = file(2); assert.match(m.text, /2nd time.*Send two people from HQ/); assert.equal(m.c.length, 5); assert.equal(m.c[4].l, 'Leave it for now', 'doing nothing is still the default');
  const rule = m.c.findIndex((c: any) => c.rule), cure = m.c.findIndex((c: any) => c.cure);
  assert.ok(rule > 0 && cure > 0);
  const before = clone(s);
  pick(m, rule);
  m = file(4); assert.match(m.res, /Your rule handled it/);
  assert.equal(E.rulesInfo()[0].used, 1);
  s = E.act(s, { type: 'rule', id: 'city' }, NOW).state;
  m = file(5); assert.ok(!m.res, 'it asks again once the rule is over');
  s = before; E.bindView(s);
  pick(s.inbox[0], cure);
  assert.equal(file(6), undefined, 'a fixed cause stays away');
});
test('a rule stops to ask when the bill is large', () => {
  const s = campus({ stratNo: 1, cash: 200000, rules: { city: { i: 1, l: 'Pay a recruiter', at: 10, n: 2 } } });
  const m = E.inboxAdd(city(1));
  assert.ok(!m.res);
  assert.match(m.text, /stopped to ask/);
  assert.equal(s.rules.city.n, 2);
});
test('every repeat family has a cure that costs money and stays away for a year or more', () => {
  for (const [k, f] of Object.entries(Repeat.FAMILIES)) assert.ok(f.share > 0 && f.quiet >= 12 && f.fix && f.t, k);
  assert.equal(Repeat.familyOf('Rao Mart is unhappy'), 'unhappy');
  assert.equal(Repeat.familyOf('Your first hire'), null);
});

/* ---- the rival ---- */
const W: Plot.Weak = { price: 0.3, people: 0.8, accounts: 0.6, product: 0.2, city: 0.1 };
test('the rival goes for a real weak spot, and never the same way twice running', () => {
  assert.equal(Plot.choose(W, null, 0.1), 'people');
  assert.equal(Plot.choose(W, null, 0.9), 'accounts');
  assert.equal(Plot.choose(W, 'people', 0.1), 'accounts');
});
test('the letter can be solved from its signs, and never says the answer', () => {
  const plain = (t: string) => t.replace(/Zhatpatly/g, '{r}');
  for (const plot of Object.keys(Plot.PLOTS) as Plot.Plot[]) for (let v = 0; v < 12; v++) {
    const L = Plot.letter(plot, W, { rival: 'Zhatpatly', cost: (x) => Math.round(x * 1e6), money: (n) => '₹' + n, h: (k) => [...(k + v)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) });
    const text = plain(L.text), score = (p: Plot.Plot) => Plot.PLOTS[p].signs.filter((x) => text.includes(x)).length;
    assert.equal(score(plot), 2, `${plot}: two real signs`);
    assert.ok((Object.keys(Plot.PLOTS) as Plot.Plot[]).every((p) => p === plot || score(p) === 0));
    const guards = L.c.map((c: any) => c.mind.k);
    assert.ok(guards.includes(plot) && guards.at(-1) === 'none' && new Set(guards).size === guards.length);
  }
});
test('reading the rival right hurts them, reading them wrong hurts you', () => {
  assert.ok(Plot.reveal('people', 'people', { rival: 'K' }).rival < 0);
  const miss = Plot.reveal('people', 'price', { rival: 'K' });
  assert.ok(miss.rival > 0 && miss.fx.morale < 0);
});
test('the browser never learns the plan before it happens', () => {
  const s = campus({ plot: { k: 'people', at: 19, guard: 'price' } });
  assert.equal((E.publicState(s) as any).plot.k, undefined);
  assert.equal((E.publicState({ ...s, plot: { ...s.plot, done: 1 } }) as any).plot.k, 'people');
});

/* ---- the first rival, in the garage ---- */
import * as First from '../lib/engine/mind/first-read.ts';
function garage(seed: number, i: number) {
  let s: any = E.newGame({ name: 'Uma', co: 'Rain' + seed * 97, city: 'Pune', sector: 'saas', year: 2026, seed, country: 'in', now: NOW } as any).state;
  Object.assign(s, { mi: 3, out: {}, card: null, pending: null, cash: 4e6 });
  s.flags = { priya: 'declined' };
  const go = (a: any) => { const r = E.act(s, a, NOW); assert.ok(!r.error, a.type + ' ' + r.error); s = r.state; };
  go({ type: 'next' });
  assert.equal(s.arcCard.beat, 'rival');
  const card = clone(s.arcCard), pub = clone(E.publicState(s)), style = s.rival.opening.style;
  go({ type: 'choose', i });
  assert.equal(s.out.read, undefined, 'nothing is given away the month you answer');
  go({ type: 'next' });
  if (s.pending) go({ type: 'dismiss' });
  go({ type: 'choose', i: 2 });
  return { s, card, pub, style };
}
test('the first rival shows two signs of its plan and one that means nothing, and the quote fits the plan', () => {
  for (let k = 0; k < 40; k++) for (const a of First.AIMS) {
    const L = First.signs(a, 'Kite', (x) => k * 7 + x.length + x.charCodeAt(0));
    const real = First.READ[a].signs.map((x) => x.replace('{r}', 'Kite'));
    assert.equal(new Set(L).size, 3);
    assert.equal(L.filter((x) => real.includes(x)).length, 2);
  }
  assert.deepEqual(['cutter', 'copycat', 'poacher'].map((x) => First.aim(x, 1)), ['price', 'product', 'customers']);
});
test('a month later exactly one of the three answers was right, and it pays', () => {
  const seen = new Set<string>();
  for (const seed of [22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33]) {
    const runs = [0, 1, 2].map((i) => garage(seed, i)), right = runs.filter((r) => r.s.out.read.ok);
    assert.equal(runs[0].card.signs.length, 3);
    assert.equal(right.length, 1, 'one answer fits');
    assert.ok(right[0].s.out.read.fx.usersPct > 0);
    for (const r of runs) {
      assert.equal(r.s.reads.n, 1);
      assert.ok(!('aim' in r.pub.read1), 'the plan is not in what the browser gets');
      if (!r.s.out.read.ok) assert.ok(r.s.out.read.fx.usersPct < 0);
    }
    seen.add(String(runs.findIndex((r) => r.s.out.read.ok)));
  }
  assert.ok(seen.size >= 2, 'the right answer is not always the same');
});
test('a game that met its first rival before the signs existed is not judged on them', () => {
  const { s } = garage(22, 0);
  delete s.read1; delete s.out; s.out = {};
  const r = E.act(s, { type: 'next' }, NOW).state;
  assert.equal(r.out?.read, undefined);
});

/* ---- "Needed now" ---- */
test('what the campus calls needed really keeps more customers, and names no building that hardly helps', () => {
  let asked = 0;
  for (const sector of ['agri', 'saas', 'qcom', 'food', 'upi', 'edtech']) for (const labs of [0, 1, 4, 9]) for (const sup of [0, 2, 8]) {
    const s = campus({ sector, users: 40000, staff: { eng: 3, sup } });
    for (let i = 0; i < labs; i++) s.b.push({ t: 'lab', i: 30 + i, lvl: 2 });
    E.bindView(s);
    const before = E.econ().churn, x = E.needs().find((y: any) => / leave every month/.test(y.why));
    assert.equal(s.b.length, E.bindView(s) || s.b.length, 'asking changes nothing');
    if (!x) continue;
    asked++;
    if (x.k === 'b') s.b.push({ t: x.t, i: 60, lvl: 1 }); else s.staff[x.t] = (s.staff[x.t] || 0) + 1;
    const after = E.econ().churn;
    assert.ok(after < before, `${sector}: ${x.t} takes ${before}% to ${after}%`);
assert.match(x.why, new RegExp(`About ${after}%`.replace('.', '\\.')));
    assert.doesNotMatch(x.why + x.say, /one more|build|hire|lab|support/i, 'it says what is wrong, not what to do');
  }
  assert.ok(asked > 5);
});

/* ---- found by playing the live game ---- */
import { WORLD } from '../lib/engine/world.ts';
import * as TR from '../lib/engine/tradeoffs.ts';
import * as Prev from '../lib/engine/preview.ts';
test('a garage message never loses people the founder does not have', () => {
  const w = WORLD.find((x: any) => /hiring again/.test(x.make({ co: 'Kite' }).title))!;
  for (const mate of ['Swathi Mehta', '']) {
    const m: any = w.make({ co: 'Kite', small: true, mate }), all = JSON.stringify(m);
    assert.equal(m.c.length, 3);
    assert.doesNotMatch(all, /your team|good people|all-hands|payroll/i);
    if (mate) assert.match(all, /Swathi Mehta/); else assert.match(m.text, /wrote to you/);
  }
  assert.match(JSON.stringify(w.make({ co: 'Kite' })), /all-hands/, 'a campus keeps its own version');
});
test('a raise shows that salaries go up, and is not charged a second, made-up cost', () => {
  const fx = { salPct: 3, morale: 5 };
  assert.equal(TR.free(fx), false);
  assert.match(Prev.effects(fx, { money: String, users: 'customers' }).downs.join(), /salaries/);
});
