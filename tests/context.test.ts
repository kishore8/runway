// The same decision does different things in different companies, says why, and what follows can be headed off.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as CX from '../lib/engine/context.ts';
import * as E from '../lib/engine/core.ts';

/** A healthy, ordinary company: nothing here moves a decision. */
const base: CX.Situation = {
  mi: 30, cash: 20_000_000, runway: 14, morale: 65, heads: 8, marketers: 0, fired: 0, care: 0.5,
  quality: 0.95, full: 0.5, support: 0.9, hype: 55, rival: 0.4, rivalName: 'ZipHaat', season: 1, seasonName: '',
  promise: 0.5, recent: {}, arch: 'software',
};
const co = (o: Partial<CX.Situation>): CX.Situation => ({ ...base, ...o });
const SPEND = { cash: -500_000, usersPct: 8, hype: 6 }; // "Spend ₹5 lakh on marketing"
const run = (s: CX.Situation, fx: any = SPEND, u = 0.5) => { const k = CX.kindOf(fx)!; const r = CX.read(k, fx, s, u); return { r, fx: CX.applyTo(fx, r), note: CX.say(r) }; };
const ids = (r: CX.Read) => r.factors.map((f) => f.id);
const echoes = (r: CX.Read) => r.echoes.map((e) => e.id);
const US = Array.from({ length: 40 }, (_, i) => (i * 0.025 + 0.011) % 1); // a spread of dice rolls

test('what a decision is comes from what it does: spending for customers, cutting, or spending on the team', () => {
  assert.equal(CX.kindOf(SPEND), 'push');
  assert.equal(CX.kindOf({ budgetPct: 40, usersPct: 5 }), 'push');
  assert.equal(CX.kindOf({ budgetPct: -50, morale: -3 }), 'cut');
  assert.equal(CX.kindOf({ salPct: -20, morale: -8 }), 'cut');
  assert.equal(CX.kindOf({ cash: -200_000, morale: 6 }), 'people');
  // free gains, plain costs, fundraising and a sale are left alone
  for (const fx of [{ usersPct: 5 }, { cash: -100_000 }, { fund: 5_000_000, own: -10, hype: 5 }, { sale: 1 }, {}, null]) assert.equal(CX.kindOf(fx as any), null);
});

test('an ordinary company gets the effect as written, with nothing to explain', () => {
  const a = run(base);
  assert.equal(a.r.mult, 1); assert.deepEqual(a.fx, SPEND); assert.equal(a.note, ''); assert.deepEqual(a.r.echoes, []);
});

test('spend ₹5 lakh on marketing: six companies, six outcomes', () => {
  // excellent product, low awareness: rapid growth
  const gem = run(co({ quality: 1.15, hype: 25 }));
  assert.ok(gem.fx.usersPct > SPEND.usersPct && gem.fx.hype > SPEND.hype); assert.match(gem.note, /bigger than planned.*few people had heard of it/);
  // poor product: fewer customers now, and refunds planted for later
  const weak = run(co({ quality: 0.7 }));
  assert.ok(weak.fx.usersPct < SPEND.usersPct); assert.match(weak.note, /smaller than planned.*lets new customers down/);
  const refund = US.map((u) => run(co({ quality: 0.7 }), SPEND, u)).filter((a) => echoes(a.r).includes('refunds'));
  assert.equal(refund.length, US.length); assert.match(refund[0].note, /money back/);
  // two months of runway and a spend that is most of the cash: the size is untouched, the risk is planted
  const broke = run(co({ runway: 2, cash: 900_000 }));
  assert.equal(broke.fx.usersPct, SPEND.usersPct); assert.deepEqual(echoes(broke.r), ['thin']); assert.match(broke.note, /large share of the cash/);
  // a rival slow to answer: more now, and a first-mover follow-up can come
  const first = run(co({ rival: 0.2 }));
  assert.ok(first.fx.usersPct > SPEND.usersPct); assert.match(first.note, /ZipHaat was slow to answer/);
  assert.ok(US.every((u) => echoes(run(co({ rival: 0.2 }), SPEND, u).r).includes('firstmover')));
  // a strong rival answers back
  assert.ok(run(co({ rival: 0.8 })).fx.usersPct < SPEND.usersPct);
  // too few people for the work: delays planted
  const thin = run(co({ support: 0.5 }));
  assert.ok(ids(thin.r).includes('stretched'));
  const late = US.map((u) => run(co({ support: 0.5 }), SPEND, u)).filter((a) => echoes(a.r).includes('strain'));
  assert.equal(late.length, US.length); assert.match(late[0].note, /delays/);
  // strong marketing people run it better; a big team with nobody on marketing runs it worse
  assert.ok(run(co({ marketers: 3 })).fx.usersPct > SPEND.usersPct);
  assert.ok(run(co({ marketers: 0, heads: 20 })).fx.usersPct < SPEND.usersPct);
  // season and history
  assert.ok(run(co({ season: 1.25, seasonName: 'Diwali season' })).fx.usersPct > SPEND.usersPct);
  assert.ok(run(co({ season: 0.93, seasonName: 'Monsoon slowdown' })).fx.usersPct < SPEND.usersPct);
  assert.ok(run(co({ promise: 0.2 })).fx.hype < SPEND.hype);
});

test('costs are never changed, signs never flip, and the swing stays within bounds', () => {
  const worst = co({ quality: 0.5, support: 0.3, full: 0.97, rival: 0.9, season: 0.85, marketers: 0, heads: 40, promise: 0.1, recent: { push: 5 } });
  const best = co({ quality: 1.3, hype: 10, rival: 0.1, season: 1.25, marketers: 4, promise: 0.9 });
  for (const u of [0, 0.25, 0.5, 0.75, 0.999]) for (const s of [worst, best, base]) {
    const a = run(s, SPEND, u);
    assert.equal(a.fx.cash, SPEND.cash, 'you pay what you agreed to pay');
    assert.ok(a.fx.usersPct > 0 && a.fx.hype > 0);
    assert.ok(a.r.mult >= 0.6 && a.r.mult <= 1.45, `mult ${a.r.mult}`);
  }
  assert.equal(run(worst).fx.hype >= 1, true, 'a small gain is never rounded away');
});

test('no winning move on repeat: the same push works less each time', () => {
  const first = run(co({ recent: {} })).fx.usersPct, third = run(co({ recent: { push: 2 } })).fx.usersPct, fourth = run(co({ recent: { push: 3 } })).fx.usersPct;
  assert.ok(first > third && third > fourth, `${first} > ${third} > ${fourth}`);
  assert.match(run(co({ recent: { push: 2 } })).note, /third push in four months/);
  // other kinds of decision are not held against it
  assert.equal(run(co({ recent: { cut: 4, people: 4 } })).r.mult, 1);
});

test('cuts and treats read the team: trust softens a cut, layoffs sour a bonus', () => {
  const CUT = { budgetPct: -50, morale: -6 }, BONUS = { cash: -300_000, morale: 8 };
  assert.ok(run(co({ care: 0.8 }), CUT).fx.morale > CUT.morale, 'a trusted founder loses less morale');
  assert.ok(run(co({ fired: 3, morale: 50 }), CUT).fx.morale < CUT.morale, 'on top of layoffs it hurts more');
  assert.ok(US.every((u) => echoes(run(co({ morale: 35 }), CUT, u).r).includes('attrition')), 'a tired team may start leaving');
  assert.equal(run(base, CUT).fx.budgetPct, -50);
  assert.ok(run(co({ fired: 1 }), BONUS).fx.morale < BONUS.morale); assert.match(run(co({ fired: 1 }), BONUS).note, /rang hollow/);
  assert.ok(run(co({ promise: 0.9 }), BONUS).fx.morale > BONUS.morale);
  assert.equal(run(co({ fired: 1 }), BONUS).fx.cash, BONUS.cash);
});

test('what follows is judged when it is due: fix the cause in time and most of it is spared', () => {
  const q = (id: CX.EchoId): CX.Queued => ({ id, at: 32, mi: 30, src: 'A marketing push', pick: 'Spend ₹5 lakh on marketing' });
  const x = { when: 'Jun 2028', U: 'customers' };
  const bad = CX.settle(q('refunds'), co({ quality: 0.7 }), x)!, fixed = CX.settle(q('refunds'), co({ quality: 1 }), x)!;
  assert.equal(bad.good, false); assert.ok(bad.fx!.usersPct <= -3 && bad.fx!.hype < 0);
  assert.match(bad.text, /In Jun 2028 you chose “Spend ₹5 lakh on marketing” while the product was weak/);
  assert.equal(fixed.good, true); assert.ok(fixed.fx!.usersPct > bad.fx!.usersPct, 'a fixed product keeps most of them');
  // the kind of business decides how hard it bites
  const food = CX.settle(q('refunds'), co({ quality: 0.7, arch: 'food' }), x)!;
  assert.ok(food.fx!.usersPct < bad.fx!.usersPct); assert.match(food.text, /one bad order/);
  const hw = CX.settle(q('strain'), co({ full: 0.99, arch: 'hardware' }), x)!, sw = CX.settle(q('strain'), co({ full: 0.99, arch: 'software' }), x)!;
  assert.ok(hw.fx!.morale < sw.fx!.morale, 'a full factory hurts a hardware company more');
  assert.equal(CX.settle(q('strain'), co({ support: 0.95, full: 0.6 }), x)!.good, true);
  // ones that no longer apply pass silently
  assert.equal(CX.settle(q('thin'), co({ runway: 9 }), x), null);
  assert.equal(CX.settle(q('attrition'), co({ morale: 70 }), x), null);
  assert.equal(CX.settle(q('firstmover'), co({ rival: 0.7 }), x), null);
  assert.equal(CX.settle(q('firstmover'), co({ rival: 0.2 }), x)!.good, true);
});

/* ---- through the engine ---- */
const T0 = 1_800_000_000_000;
function campus(o: any = {}) {
  const s: any = E.newGame({ name: 'A', co: 'K', city: 'Pune', sector: 'saas', year: 2026, seed: 9, now: T0, demo: true } as any).state;
  s.phase = 'hq'; Object.assign(s, o); E.bindView(s); return s;
}
const X = E as any;

test('the engine reads the real company, and leaves other effects and other phases alone', () => {
  const s = campus();
  const now = X.contextNow();
  for (const k of ['runway', 'morale', 'quality', 'full', 'support', 'hype', 'season']) assert.ok(Number.isFinite(now[k]), k);
  assert.equal(now.arch, 'software');
  assert.equal(X.contextRead({ fund: 1_000_000, own: -5 }), null);
  assert.deepEqual(X.contextApply({ cash: -5000 }, { l: 'Pay the bill' }, 'A bill'), { fx: { cash: -5000 }, note: '' });
  s.phase = 'garage'; E.bindView(s);
  assert.equal(X.contextApply(SPEND, { l: 'x' }, 'y').note, ''); assert.equal(s.cx, undefined, 'nothing is recorded before the campus');
});

test('a push on a stretched company comes back as a named message, once, and remembers the choice', () => {
  // far more customers than a founder can support, so support cover is low and the team is stretched
  const s = campus({ users: 60_000 });
  assert.ok(X.contextNow().support < 0.6);
  let planted = false;
  for (let k = 0; k < 20 && !planted; k++) { X.contextApply(SPEND, { l: 'Spend ₹5 lakh on marketing' }, 'A marketing push'); planted = s.cx.q.some((q: any) => q.id === 'strain'); }
  assert.ok(planted, 'the follow-up is planted');
  assert.equal(s.cx.q.filter((q: any) => q.id === 'strain').length, 1, 'never twice at once');
  assert.ok(s.cx.h.length >= 1 && s.cx.h.every((h: any) => h.k === 'push'));
  const morale0 = s.morale, inbox0 = (s.inbox || []).length;
  // one lands each month; a company this stretched may have refunds due as well
  const due = s.cx.q.length;
  s.mi += 3; for (let k = 0; k < due; k++) { X.contextStep(); s.mi++; }
  const m = s.inbox.find((y: any) => y.title === 'Delays and a tired team');
  assert.equal(s.inbox.length, inbox0 + due); assert.ok(m, 'the message arrives'); assert.match(m.text, /you chose “Spend ₹5 lakh on marketing”/);
  assert.ok(s.morale < morale0, 'it costs morale');
  assert.ok(!s.cx.q.some((q: any) => q.id === 'strain'), 'and it is gone from the queue');
  assert.ok((s.trail || []).some((t: any) => t.k === 'later' && t.t === 'Delays and a tired team'), 'it is on the founder\'s trail');
});

test('repeating the same push in the engine is remembered for four months, then forgotten', () => {
  const s = campus();
  for (let k = 0; k < 3; k++) X.contextApply(SPEND, { l: 'Run the campaign again' }, 'Campaign');
  assert.equal(X.contextNow().recent.push, 3);
  assert.ok(X.contextRead(SPEND).factors.some((f: any) => f.id === 'worn-out'));
  s.mi += 4;
  assert.equal(X.contextNow().recent.push, undefined);
});

test('the severity of an unresolved problem determines the recovery window', () => {
  const delay = (quality: number) => run(co({ quality })).r.echoes.find(e => e.id === 'refunds')?.in;
  assert.equal(delay(.6), 1);
  assert.equal(delay(.7), 2);
  assert.equal(delay(1), undefined);
});
