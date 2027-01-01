// Two investors want the same round (lib/engine/bidding.ts, systems/bidding.ts), and what a founder can show them (evidence.ts).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
import '../lib/engine/content.ts';
import * as B from '../lib/engine/bidding.ts';
import * as Ev from '../lib/engine/evidence.ts';
import { pitchQs } from '../lib/engine/pitchq.ts';
import { Action } from '../lib/game/action-schema.ts';
import { biddingRoom } from '../lib/client/bidding-room.ts';
const X = E as any, T0 = 1_800_000_000_000, CR = 1e7;
const offer = (id: string, pre: number, more: any = {}): B.Offer => ({ id, pre, amt: pre / 5, liq: 1, part: 0, ratchet: 'broad', base: pre, ...more });
const who = (temper: B.Temper, want = 0.8): B.Who => ({ temper, want });

test('the one behind answers by itself, each in their own way, and nobody passes their limit', () => {
  const end = (t: B.Temper) => { const a = offer('a', 100), b = offer('b', 104), W = (id: string) => (id === 'a' ? who(t) : who('quiet')); const seen: string[] = []; let l = [a, b]; for (let i = 1; i < 14; i++) { const h = B.turn(l, W, i * B.GAP); seen.push(...h.map((x) => x.k)); l = l.filter((o) => !h.some((x) => x.k === 'leave' && x.id === o.id)); for (const o of l) assert.ok(o.pre <= B.limit(o, W(o.id)) + 1, `${t} ${o.pre}`); } return { seen, l }; };
  assert.ok(end('hunter').seen.includes('dated') && end('hunter').seen.includes('lapse')); assert.ok(end('proud').seen.includes('leave')); assert.ok(end('quiet').l.length === 2);
  const c = offer('a', 100, { liq: 2, part: 1, ratchet: 'full' }); assert.equal(B.answer(c, who('careful'), 110, 0).k, 'clean'); assert.ok(!B.unclean(c) && c.pre === 100);
});
test('a dated price is better until its date, and then it is gone', () => {
  const a = offer('a', 100); B.answer(a, who('hunter'), 102, 0); assert.ok(B.today(a, 1) > a.pre * 1.07); assert.equal(B.today(a, B.DATED + 1), a.pre);
  assert.ok(B.moreDays(a) && a.dated!.pct === 4 && !B.moreDays(a), 'once, for half');
});
test('the last one in the room comes down; a better company is worth more to all of them', () => {
  const a = offer('a', 120, { base: 100 }); assert.equal(B.turn([a], () => who('quiet'), 50)[0].k, 'alone'); assert.ok(a.pre < 120);
  assert.ok(B.limit(offer('a', 100), who('quiet', 1)) > B.limit(offer('a', 100), who('quiet', 0)));
});
test('an invented offer works on some, and never for a founder whose word is poor', () => {
  assert.equal(B.bluff(offer('a', 100), who('quiet'), 0.8, 0).caught, false); assert.equal(B.bluff(offer('a', 100), who('quiet'), 0.2, 0).caught, true); assert.equal(B.bluff(offer('a', 100), who('careful'), 0.9, 0).caught, true); assert.equal(B.bluff(offer('a', 100), who('quiet'), 0.9, 1).caught, true);
});

function round(n = 2): any {
  const s: any = E.newGame({ name: 'Asha', co: 'Works', city: 'Hyderabad', sector: 'saas', year: 2026, seed: 19, now: T0, demo: true, lvl: 4 } as any).state;
  Object.assign(s, { pending: null, inbox: [], endQ: [], pendingEv: null, nextEvent: 1e9, nextRaid: 1e9, boardAt: 1e9, crunchAt: 1e9, cash: 5e8, hold: 1 });
  const ids = ['peak', 'banyan', 'gateway', 'accord', 'blume'].filter((id) => E.INV.some((x: any) => x.id === id)).concat(E.INV.filter((x: any) => x.t === 'vc').map((x: any) => x.id)).filter((x, i, l) => l.indexOf(x) === i).slice(0, n);
  s.fr = { g: 1, lead: 'traction', story: 0, intros: 1, inv: ids.map((id) => ({ id, st: 'sheet', at: 0, warm: 0, pitched: 1 })), dd: null, start: s.clock,
    sheets: ids.map((id, i) => ({ id, pre: (20 + i) * CR, amt: 4 * CR, inst: 'CCPS', liq: 1, part: 0, ratchet: 'broad', board: 1, esop: 10, proRata: 1, foreign: 0, countered: 0, mi: s.mi, arr: 1 })) };
  return s;
}
const tick = (s: any, sec: number) => E.advance(s, s.ts + sec * 1000).state as any;
const send = (s: any, a: any) => E.act(s, Action.parse(a), s.ts + 10);
const room = (s: any) => (X.bindView(s), X.bidInfo());
test('the contest starts when a second offer is on the table, and moves with the days', () => {
  assert.equal(room(tick(round(1), 5)), null);
  let s = tick(round(), 2); assert.ok(s.fr.bid && room(s).offers.length === 2); const first = room(s).feed.length, was = s.fr.sheets.map((x: any) => x.pre);
  for (let i = 0; i < 12; i++) s = tick(s, 4);
  assert.ok(room(s).feed.length > first); assert.notDeepEqual(s.fr.sheets.map((x: any) => x.pre), was);
});
test('a last offer is asked for, arrives, and runs out if nobody signs', () => {
  let s = tick(round(3), 2); s = send(s, { type: 'bid', t: 'last' }).state; assert.ok(room(s).call); assert.ok(send(s, { type: 'bid', t: 'bluff', k: 0 }).error);
  for (let i = 0; i < 7; i++) s = tick(s, 4); assert.ok(room(s).last && room(s).ends);
  let gone = false; for (let i = 0; i < 20 && s.fr; i++) { s = tick(s, 4); if (s.pending) s.pending = null; gone ||= !s.fr || !s.fr.sheets.length; } assert.ok(gone);
});
test('signing takes the dated price, and closes the room', () => {
  const s = tick(round(), 2), sh = s.fr.sheets[0]; sh.dated = { pct: 8, until: s.clock + 20 }; const pre = sh.pre, amt = sh.amt, r = send(s, { type: 'sign', k: 0 }).state;
  assert.equal(r.fr.dd.sheet.pre, Math.round(pre * 1.08)); assert.ok(r.fr.dd.sheet.amt > amt * 1.07); assert.equal(r.fr.bid, undefined);
});
test('the page shows prices, dates and words, and not what anybody is like', () => {
  const s = tick(round(), 2); s.fr.sheets[0].dated = { pct: 8, until: s.clock + 20 }; const h = biddingRoom(room(s), { esc: String, money: (n) => '₹' + n });
  assert.match(h, /if you sign by/); assert.match(h, /Ask everybody for one last offer/); assert.doesNotMatch(h, /undefined|NaN|hunter|careful|proud|quiet|limit/);
});

const facts: Ev.Facts = { money: (n) => '₹' + n, U: 'users', growth: 0.12, profit: 5, rw: 7, profitable: false, churn: 6, cac: 10, ltv: 30, ltvcac: 3, heads: 9, leader: { n: 'Jay', title: 'CFO', trust: 70, money: true }, top: { n: 'Big Co', sat: 40 }, cities: ['A', 'B'], led: 2, disc: 0, launched: '', morale: 60, years: 4 };
const ctx: any = { money: (n: number) => '₹' + n, U: 'users', co: 'X', rw: 5, profitable: false, burnMult: 3, growth: 0.04, growthPrev: 0.12, seasonLow: false, ltvcac: 1.2, cac: 10, ltv: 12, churn: 8, own: 70, raised: 0, growthSinceRound: null, worst: null, fired12: 0, disc: 20, rival: null, need: null, gap: null, topShare: 0.4, topName: 'Big Co', cities: 1, heads: 9 };
test('straight answers are things this company can show, nothing is shown twice, and what fits counts for more', () => {
  const qs = Ev.deal(pitchQs(ctx).slice(0, 3), Ev.cards(facts), 'team'), shown = qs.flatMap((q) => q.a.filter((a) => a[2] === 'plan').map((a) => a[0]));
  assert.equal(new Set(shown).size, shown.length); assert.ok(qs.every((q) => q.a.length === 4 && q.a.some((a) => a[2] === 'promise') && q.a.some((a) => a[2] === 'bold')));
  const c = Ev.cards(facts).find((x) => x.k === 'stay')!; assert.ok(Ev.fits(c, 'churn_hi') > Ev.fits(c, 'burn', 'customers') && Ev.fits(c, 'burn', 'customers') > Ev.fits(c, 'burn', 'team'));
  const other = Ev.deal(pitchQs(ctx).slice(0, 3), Ev.cards({ ...facts, growth: -0.1, leader: null, heads: 1, profitable: true }), 'team'); assert.notDeepEqual(other.map((q) => q.a.map((a) => a[0])), qs.map((q) => q.a.map((a) => a[0])), 'another company has other things to show');
});
test('a question asked months ago comes back as a comparison, and getting better counts', () => {
  const q = pitchQs(ctx).find((x) => x.k === 'churn_hi')!, when = () => 'Mar 2028', up = Ev.again(q, { mi: 2, by: 'Banyan', n: 1, v: 12 }, ctx, when), down = Ev.again(q, { mi: 2, by: 'Banyan', n: 1, v: 4 }, ctx, when);
  assert.match(up.q, /Banyan asked you this in Mar 2028.*12%.*8%/); assert.ok(up.s > q.s && down.s < q.s); assert.equal(Ev.again(q, undefined, ctx, when), q);
});
