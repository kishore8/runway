import test from 'node:test';
import assert from 'node:assert/strict';
import '../lib/engine/content.ts';
import * as E0 from '../lib/engine/core.ts';
import * as Spend from '../lib/engine/spend.ts';
import { Action } from '../lib/game/action-schema.ts';
import { play } from './sim.ts';
const E = E0 as any;
const money = (n: number) => '₹' + n;

test('a button says what the spend leaves, and only a dangerous one asks twice', () => {
  const safe = Spend.after(2e5, 50e5, 14, 4e5, money);
  assert.equal(safe.risky, false); assert.match(safe.say, /^leaves 14 months of cash$/);
  const short = Spend.after(2e5, 9e5, 2.4, 4e5, money);
  assert.equal(short.risky, true); assert.match(short.warn, /2\.4 months/);
  const thin = Spend.after(2e5, 3e5, null, 4e5, money); // earns more than it spends, but the bank is nearly empty
  assert.equal(thin.risky, true); assert.match(thin.say, /under a month of costs/);
  const rich = Spend.after(2e5, 90e5, null, 4e5, money);
  assert.equal(rich.risky, false);
  assert.equal(Spend.after(9e5, -1, 1, 4e5, money).risky, false, 'what you cannot afford is refused, not asked about');
});

test('calling it off: an order not started costs nothing, work under way and offers cost something', () => {
  assert.equal(Spend.refundShare('queued'), 1);
  assert.equal(Spend.refundShare('build', 0.2), 0.8);
  assert.equal(Spend.refundShare('build', 0.7), 0.5);
  assert.equal(Spend.refundShare('hire'), 0.5);
});

/* the first company on the campus with a free desk, and an HQ tall enough for one of its other buildings to be upgraded: when the rules of
   the game change, a fixed seed can turn into a company with a full office and nothing to upgrade */
const roomy = (b: any) => b.lvl && !b.up && !b.queued && b.t !== 'hq' && b.lvl < E.maxL(b.t, E.cityOf(b.i));
const firstRole = (s: any) => { E.bindView(s); return Object.keys(E.ROLES).find((x) => E.rOK(x) && !(E.ROLES[x].max && (s.staff?.[x] || 0) >= E.ROLES[x].max))!; };
const desk = (s: any) => { const c = structuredClone(s); c.pending = null; c.cash = Math.max(c.cash, 5e7); c.hireCd = {}; return E.act(c, { type: 'hire', r: firstRole(c) }, c.ts + 20000).state.pend.length > c.pend.length; };
function grown(maxMi: number) {
  for (let seed = 61002; seed < 61022; seed++) {
    const r: any = play(seed, 'diligent', E.SECTORS[3].id, E.CITIES[2], 2026, 'in', undefined, { hold: true, site: 0, hire: 1, maxMi } as any);
    E.bindView(r.state);
    if (r.state.phase === 'hq' && r.state.b.some(roomy) && desk(r.state)) return r;
  }
  throw new Error('no company in twenty reached that size');
}

test('in a real company: withdraw an offer and stop a build, and the books still add up', () => {
  const r: any = grown(26);
  let s = r.state, now = s.ts + 1000;
  assert.equal(s.phase, 'hq');
  s.pending = null; s.cash = Math.max(s.cash, 5e7);
  const act = (a: any) => { assert.ok(Action.safeParse(a).success, 'the server accepts the shape of ' + a.type); const q = E.act(s, a, (now += 1500)); s = q.state; s.pending = null; return q; };
  E.bindView(s);
  let did = 0;
  // a hire
  const role = firstRole(s);
  let n0 = s.pend.length, tries = 0;
  while (s.pend.length === n0 && tries++ < 12) { now += 20000; s.hireCd = {}; act({ type: 'hire', r: role }); }
  if (s.pend.length > n0) {
    E.bindView(s);
    const x = E.refundInfo('hire', role), fee = s.pend[s.pend.length - 1].fee;
    assert.equal(x.back, Math.round(fee / 2), 'half the fee comes back');
    // against the same moment without it: the company earns and spends every second
    const without = E.advance(s, now + 1500).state.cash;
    act({ type: 'unhire', r: role });
    assert.equal(s.pend.length, n0, 'the offer is gone'); did++;
    assert.ok(Math.abs(s.cash - without - x.back) < 2, `exactly the refund reached the bank (${Math.round(s.cash - without)} vs ${x.back})`);
  }
  assert.equal(act({ type: 'unhire', r: 'nobody' }).error, 'bad role');
  // an upgrade under way
  E.bindView(s);
  const b = s.b.find((y: any) => y.lvl && !y.up && !y.queued && y.t !== 'hq' && y.lvl < E.maxL(y.t, E.cityOf(y.i)));
  for (const y of s.b) if (y.up) { y.up = 0; y.lvl++; } // let the crews finish, so one is free
  if (b) {
    const lvl = b.lvl;
    act({ type: 'upgrade', i: b.i });
    const mine = s.b.find((y: any) => y.i === b.i);
    if (mine.up) {
      const paid = mine.paid; assert.ok(paid > 0);
      E.bindView(s);
      const x = E.refundInfo('build', b.i);
      assert.ok(x && x.back <= paid && x.back >= paid * 0.5);
      const without = E.advance(s, now + 1500).state.cash;
      act({ type: 'unbuild', i: b.i });
      assert.ok(Math.abs(s.cash - without - x.back) < 2, 'exactly the refund reached the bank');
      const after = s.b.find((y: any) => y.i === b.i);
      did++; assert.equal(after.lvl, lvl); assert.ok(!after.up && !after.queued, 'the building is as it was');
    }
  }
  { const idle = s.b.find((y: any) => !y.up && !y.queued); assert.equal(act({ type: 'unbuild', i: idle.i }).error, 'nothing to stop'); }
  assert.equal(did, 2, 'both the hire and the build were exercised');
  // a few more months: nothing unrecorded in the ledger, no bad numbers
  for (let k = 0; k < 40; k++) { now += 30000; s = E.advance(s, now).state; if (s.pending && s.pending.k !== 'event') s.pending = null; else if (s.pending) s = E.act(s, { type: 'ev', i: 0 }, now).state; }
  for (const k of ['cash', 'users', 'morale', 'hype']) assert.ok(Number.isFinite(s[k]), k);
  for (const m of (s.fin?.months || []).slice(-3)) if (m.start != null) assert.ok(Math.abs(m.start + m.rev - m.sal - m.ops + m.other - m.tax + m.fund - m.debt - m.end) < 3, 'books add up in ' + m.m);
});

test('money that rounds up to the next unit is written in it', () => {
  const { state } = E.newGame({ name: 'T', co: 'T', city: E.CITIES[0], sector: E.SECTORS[0].id, year: 2026, seed: 3, now: 1_800_000_000_000 } as any);
  E.bindView(state);
  assert.equal(E.money(99975), '₹1L'); assert.equal(E.money(99000), '₹99k'); assert.equal(E.money(9998000), '₹1Cr'); assert.equal(E.money(150000), '₹1.5L');
});

/* The game refuses a build or upgrade that would leave less than a month of costs in the bank. The button must know:
   it used to ask "Upgrade anyway? Tap again" and then refuse. */
test('a build or upgrade the game would refuse is never offered, and every one offered is accepted', () => {
  const kept = Spend.held(Spend.after(5e5, 4e5, null, 8e5, money), 8e5, money);
  assert.equal(kept.blocked, 4e5); assert.equal(kept.risky, false); assert.match(kept.say, /short: a month of costs must stay/);
  assert.equal(Spend.held(Spend.after(5e5, 9e5, null, 8e5, money), 8e5, money).blocked, undefined);

  const r: any = grown(20);
  let offered = 0, refused = 0;
  for (const cash of [2e5, 6e5, 12e5, 25e5, 60e5, 3e7]) {
    const base = JSON.parse(JSON.stringify(r.state)); base.pending = null; base.cash = cash;
    E.bindView(base);
    const tries: any[] = [
      ...Object.keys(E.B).filter((t) => t !== 'hq' && E.bOK(t)).map((t) => ({ kind: 'build', id: t })),
      ...base.b.filter((b: any) => b.lvl > 0 && !b.up && b.lvl < E.maxL(b.t, E.cityOf(b.i))).map((b: any) => ({ kind: 'upgrade', id: b.i })),
    ];
    for (const x of tries) {
      E.bindView(base);
      const info = E.spendInfo(x.kind, x.id);
      if (!info || info.left < 0) continue;
      const s = JSON.parse(JSON.stringify(base));
      E.bindView(s);
      const at = x.kind === 'build' ? E.buildSite(x.id, s.city) : null;
      if (at && at.i < 0) continue;
      const q: any = E.act(s, x.kind === 'build' ? { type: 'build', i: at.i, t: x.id } : { type: 'upgrade', i: x.id }, s.ts + 1000);
      if (info.blocked) { assert.equal(q.error, 'keep', `${x.kind} ${x.id} at ₹${cash} is shown as blocked, so the game refuses it`); refused++; }
      else if (q.error !== 'keep') offered++;
      else assert.fail(`${x.kind} ${x.id} at ₹${cash} was offered ("${info.say}") and then refused`);
    }
  }
  assert.ok(offered > 0 && refused > 0, `both paths ran: ${offered} offered, ${refused} held back`);
});
