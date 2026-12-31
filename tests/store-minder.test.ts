// Somebody minding the store: the acting COO of a quick-commerce company, when the founder says they may, looks at
// the dark store when its sign goes up and buys more stock if they judge it pays (lib/engine/systems/operations.ts).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
import '../lib/engine/content.ts';
import { Action } from '../lib/game/action-schema.ts';
const X = E as any;
const T0 = 1_800_000_000_000;

function shop(budget = 1e7): any {
  let s: any = E.newGame({ name: 'Asha', co: 'Quick Basket', city: 'Hyderabad', sector: 'qcom', year: 2026, seed: 19, now: T0, demo: true } as any).state;
  Object.assign(s, { pending: null, inbox: [], endQ: [], pendingEv: null, nextEvent: 1e9, boardAt: 1e9, crunchAt: 1e9, cash: 5e8, hold: 1 });
  s.clock = Math.floor(s.clock / 120) * 120;
  s.staff = { ...s.staff, ops: Math.max(1, s.staff?.ops || 0) };
  s.ppl = [...(s.ppl || []).filter((p: any) => p.id !== 'p2'), { id: 'p2', tr: 'loyal', n: 'Uma', role: 'ops', trust: 80, xp: 9, mi: 0 }];
  s = act(s, { type: 'delegate', id: 'coo', t: 'p2', budget, i: s.mi }).state;
  assert.ok(s.mandates?.coo, 'Uma is seated as COO');
  s.mandates.coo.from = s.mi; // on duty from this month, for the test
  s.mandates.coo.checked = s.mi; // this month's batch is booked by hand below
  X.bindView(s);
  const p = X.industryInfo().options.find((o: any) => o.id === 'lean');
  return act(s, { type: 'operate', id: 'lean', i: p.month, budget: p.fee }).state;
}
function act(s: any, a: any) { const r = E.act(s, Action.parse(a), s.ts + 10); assert.equal(r.error, undefined, JSON.stringify(a)); return r; }
const at = (s: any, part: number) => ({ ...structuredClone(s), clock: Math.floor(s.clock / 120) * 120 + part * 120 });
const tick = (s: any) => E.advance(s, s.ts + 1000).state as any;
const lowDay = (s: any) => { X.bindView(at(s, 0.5)); return X.storeInfo().now.outByDay as number; };
const seat = (s: any) => { X.bindView(s); return X.mandateInfo().find((m: any) => m.key === 'coo'); };

test('unless the founder says so, nobody steps in at the store', () => {
  const s = shop(), near = tick(at(s, (lowDay(s) - 2) / 30));
  assert.equal(seat(s).canMind, true); assert.equal(seat(s).minds, false);
  assert.equal(near.industry.order.live, undefined);
});
test('told they may, the COO looks when the sign goes up, buys stock if it pays, and says what they did', () => {
  const s = act(shop(), { type: 'storeMinder', on: true }).state;
  assert.equal(seat(s).minds, true);
  const early = tick(at(s, 0.1));
  assert.equal(early.industry.order.live, undefined, 'not before there is anything to see');
  const day = lowDay(s), near = tick(at(s, (day - 2) / 30)), note = near.mandates.coo.note as string;
  assert.match(note, /^Uma (bought more stock on day \d+ for .+\.|looked at the shelves on day \d+ and judged more stock not worth .+\.)$/);
  assert.equal((near.industry.order.live || []).some((m: any) => m.id === 'stock'), /bought/.test(note));
  assert.ok(near.log.some((l: any) => (l.m || l.t || l) === note || JSON.stringify(l).includes('Uma')), 'and it is in the company’s log');
  const again = tick(at(near, (day + 1) / 30));
  assert.deepEqual(again.industry.order.live, near.industry.order.live, 'one look a month');
  assert.equal(again.mandates.coo.note, note);
});
test('they buy when the customers kept are worth it and leave it when they are not', () => {
  const s = act(shop(), { type: 'storeMinder', on: true }).state, day = lowDay(s);
  const rich = at(s, (day - 2) / 30); rich.hist = [...(rich.hist || []), 5e8]; // a company whose customers spend a great deal
  const bought = tick(rich);
  assert.match(bought.mandates.coo.note, /^Uma bought more stock on day/); assert.deepEqual(bought.industry.order.live.map((m: any) => m.id), ['stock']);
  const poor = at(s, (day - 2) / 30); poor.hist = [...(poor.hist || []), 1]; poor.users = 1e7; // customers who spend next to nothing
  const left = tick(poor);
  assert.match(left.mandates.coo.note, /judged more stock not worth/); assert.equal(left.industry.order.live, undefined);
});
test('they stay inside their monthly limit and the cash reserve, and say so', () => {
  const tight = act(shop(30000), { type: 'storeMinder', on: true }).state, day = lowDay(tight);
  const t = at(tight, (day - 2) / 30); t.hist = [...(t.hist || []), 5e8];
  const over = tick(t);
  assert.match(over.mandates.coo.note, /would go over the monthly limit/); assert.equal(over.industry.order.live, undefined);
  const s = act(shop(), { type: 'storeMinder', on: true }).state;
  const broke = at(s, (lowDay(s) - 2) / 30); broke.hist = [...(broke.hist || []), 5e8]; broke.cash = 1000;
  const kept = tick(broke);
  assert.match(kept.mandates.coo.note, /the cash reserve comes first/); assert.equal(kept.industry.order.live, undefined);
});
test('someone who has left or lost the founder’s trust does not act, and the founder can call them off', () => {
  const s = act(shop(), { type: 'storeMinder', on: true }).state, day = lowDay(s);
  const gone = at(s, (day - 2) / 30); gone.ppl.find((p: any) => p.id === 'p2').trust = 30;
  const r = tick(gone);
  assert.match(r.mandates.coo.note, /On hold/); assert.equal(r.industry.order.live, undefined);
  const off = act(s, { type: 'storeMinder', on: false }).state;
  assert.equal(seat(off).minds, false);
  assert.equal(tick(at(off, (day - 2) / 30)).industry.order.live, undefined);
});
test('the switch is refused where there is no dark store or no COO', () => {
  const coffee: any = E.newGame({ name: 'A', co: 'Roast', city: 'Pune', sector: 'coffee', year: 2026, seed: 3, now: T0, demo: true } as any).state;
  coffee.pending = null;
  assert.ok(E.act(coffee, Action.parse({ type: 'storeMinder', on: true }), coffee.ts + 10).error);
  const q: any = E.newGame({ name: 'A', co: 'Quick', city: 'Pune', sector: 'qcom', year: 2026, seed: 3, now: T0, demo: true } as any).state;
  q.pending = null;
  assert.ok(E.act(q, Action.parse({ type: 'storeMinder', on: true }), q.ts + 10).error);
});
