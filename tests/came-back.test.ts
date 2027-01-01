// A card that has come before (lib/engine/came-back.ts, systems/came-back.ts): the second time it is about the first.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
import '../lib/engine/content.ts';
import * as A from '../lib/engine/came-back.ts';
import { ASKS, differed } from '../lib/engine/people.ts';
import { review } from '../lib/engine/mind/strategy.ts';
const X = E as any, T0 = 1_800_000_000_000;
const w: A.Words = { co: 'Works', rival: 'Zap', people: 'customers', money: (n) => '₹' + n, spend: (m) => Math.round(m * 1e6), ago: 'two years ago' };
const sides = (o: any) => { const v: number[] = [...Object.entries(o.fx || {}).map(([k, n]) => (k === 'opsPct' ? -(n as number) : (n as number))), ...(o.board ? [o.board] : []), ...(o.turf ? [o.turf.v] : [])]; if (o.odds) { v.push(...sides(o.win).map((n: number) => n), ...sides(o.lose)); } return v; };

test('the first time nothing changes; after that it is a different card each time, and it quotes the last answer', () => {
  for (const k of ['reg', 'rival', 'slump', 'story', 'stall'] as A.Kind[]) {
    assert.equal(A.again(k, undefined, w), null); assert.equal(A.again(k, { n: 0, at: 1, l: 'x' }, w), null);
    const two = A.again(k, { n: 1, at: 20, l: 'Pay them off (₹2.5L)' }, w)!, three = A.again(k, { n: 2, at: 40, l: 'Wait · ₹40,000' }, w)!;
    assert.match(two.text, /Pay them off/); assert.doesNotMatch(two.text, /2\.5L/, 'without the old price'); assert.match(three.text, /Wait/); assert.doesNotMatch(three.text, /40,000/);
    assert.notEqual(two.title, three.title); assert.equal(two.c.filter((o) => three.c.some((p) => p.l === o.l)).length, 0, 'no answer is offered twice');
  }
});
test('every answer gains something and gives something up, and says nothing about which to take', () => {
  for (const { k, card } of A.all(w, 'Hold your price')) { assert.equal(card.c.length, 3, k); assert.doesNotMatch(JSON.stringify(card), /undefined|NaN|\$\{/); assert.match(card.text, /^[A-Z“]/); for (const o of card.c) { const v = sides(o); assert.ok(v.some((n) => n > 0) && v.some((n) => n < 0), `${k}: ${o.l} ${v}`); assert.doesNotMatch(o.l, /\b(best|safe|properly|right answer)\b/i); } }
});
test('how long ago is said the way people say it', () => { assert.deepEqual([1, 5, 13, 30, 200].map(A.agoWords), ['last month', 'five months ago', 'last year', 'two years ago', '16 years ago']); });
test('in a game: an answer is remembered with its words, and the next one of its kind is about it', () => {
  const r = X.newGame({ sector: 'saas', city: 'Pune', name: 'Meera', co: 'Works', demo: true, lvl: 4, seed: 7 }), s: any = r.state ?? r;
  Object.assign(s, { phase: 'hq', mi: 60, hold: 1, endQ: [], inbox: [], sceneQ: [], pendingEv: null, ts: T0, cash: 1e9 });
  s.pending = { k: 'event', e: { title: 'A new rule for your sector', text: 'x', again: 'reg', c: [{ l: 'Drop the part of the business it covers', fx: { hype: -1 }, t: 'Done.' }] } };
  const n = X.act(s, { type: 'ev', i: 0 }, T0), a = n.state ?? n; assert.equal(n.error, undefined); assert.deepEqual(a.again.reg, { n: 1, at: 60, l: 'Drop the part of the business it covers' });
});
test('a co-founder who argued before does not start again from nothing', () => {
  const p = { n: 'Priya', mem: [] as any[] }; assert.equal(differed(p), null); assert.match(ASKS.cofounder(p).title, /disagrees with your plan/);
  p.mem = [{ m: 'overruled me on focus', mi: 9 }]; const two = ASKS.cofounder(p) as any; assert.match(two.text, /you overruled them on focus/); p.mem.push({ m: 'let me decide about cities', mi: 20 }); const three = ASKS.cofounder(p) as any; assert.match(three.text, /you let them decide about cities/); assert.notEqual(two.title, three.title);
  for (const e of [two, three]) { assert.deepEqual(e.c.map((c: any) => c.partnerPlan), ['focus', 'grow', undefined]); for (const c of e.c) { const v = [...Object.values(c.fx) as number[], c.trust]; assert.ok(v.some((n) => n < 0) && v.some((n) => n > 0), c.l); } }
});
test('the second year of the same plan asks how far to take it', () => {
  const p = { k: 'growth' as const, at: 1, fit: 6, against: 1 }; const a = review(p, { co: 'Works' }), b = review({ ...p, y: 2 }, { co: 'Works' }), c = review({ ...p, y: 3, fit: 0, against: 4 }, { co: 'Works' });
  assert.match(a.title, /^A year of/); assert.match(a.c[2].l, /Drop it/); assert.match(b.title, /^A second year of/); assert.match(b.c[2].l, /pay people by it/); assert.match(c.title, /for the third time/); assert.equal(c.c.length, 3);
});
