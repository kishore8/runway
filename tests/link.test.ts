// One brain: decisions, rivals and the market all push the same city (lib/engine/link.ts), and focus.ts reads the same pushes.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
import '../lib/engine/content.ts';
import * as Link from '../lib/engine/link.ts';
import * as Turf from '../lib/engine/turf.ts';
import * as Focus from '../lib/engine/focus.ts';
import { castName, castRole } from '../lib/engine/core.ts';
import { play } from './sim.ts';

const C = 'Bengaluru', even: Turf.Strength = { price: 50, service: 50, product: 50, name: 50 };
const dice = (n: number) => () => ((n = (n * 48271) % 2147483647) / 2147483647);
const at = (l: Link.Push[], f: string) => l.find((p) => p.f === f)?.v || 0;

test('every kind of effect reaches the thing it changes, both ways, and never too far', () => {
  assert.ok(at(Link.pushes({ fx: { hype: 6 } }), 'name') > 0); assert.ok(at(Link.pushes({ fx: { hype: -6 } }), 'name') < 0);
  assert.ok(at(Link.pushes({ fx: { morale: -8 } }), 'service') < 0); assert.ok(at(Link.pushes({ ops: 8 }), 'service') > 0);
  assert.ok(at(Link.pushes({ lev: { price: 0.9 } }, { price: 1 }), 'price') > 0); assert.ok(at(Link.pushes({ lev: { price: 1.1 } }, { price: 1 }), 'price') < 0);
  assert.ok(at(Link.pushes({ hire: 'eng' }), 'product') > 0); assert.ok(at(Link.pushes({ hire: 'sup' }), 'service') > 0);
  assert.ok(at(Link.pushes({ leave: 'sup' }), 'service') < 0, 'somebody poached is a loss on the street too');
  assert.ok(at(Link.pushes({ l: 'Fix the app first', fx: { hype: 6, usersPct: 3 } }), 'product') > 0, 'work on the thing itself is felt where people want a better product');
  assert.deepEqual(Link.pushes({ fx: { cash: -5e5 } }), []); assert.deepEqual(Link.pushes({ fx: { hype: 1 } }), []);
  for (const p of Link.pushes({ fx: { hype: 900, morale: -900 } })) assert.ok(Math.abs(p.v) <= Link.CAP);
  assert.deepEqual(Link.pushes({ fx: { hype: 6 }, turf: { f: 'name', v: -9 } }), [{ f: 'name', v: -9 }], 'a card that names its push means it');
});
test('two companies in one city: the same decision helps whoever made it, and equal ones cancel out', () => {
  const city = () => Turf.open(C, even, () => 0.5, 0, dice(5)), sum = (t: Turf.Turf) => Object.values(t.d).reduce((a, b) => a + b, 0);
  const did = Link.pushes({ fx: { hype: 8, morale: 6 } }), put = (t: Turf.Turf, by: Link.By) => did.forEach((p) => Turf.lean(t, C, p.f, Link.towards(by, p.v)));
  const a = city(), b = city(), both = city(), base = sum(city());
  put(a, 'you'); put(b, 'rival'); put(both, 'you'); put(both, 'rival');
  assert.ok(sum(a) > base); assert.ok(sum(b) < base); assert.ok(Math.abs(sum(both) - base) < 1.5);
});
test('the month before a showdown is what matters most, unless the bank or the team is worse', () => {
  const co = { runway: 30, thin: false, morale: 70, hype: 60, support: 1, full: 0.5 }, fight = { rival: 'R', at: 'Uppal', wants: 'service' as const, word: 'service', share: 48 };
  assert.equal(Focus.pick(co), 'growth'); assert.equal(Focus.pick({ ...co, fight }), 'rival'); assert.equal(Focus.pick({ ...co, thin: true, fight }), 'cash');
  assert.match(Focus.why('rival', { ...co, fight }, ''), /R comes for Uppal next month, and people there want service/);
  const cards = [{ fx: { morale: 9 } }, { fx: { hype: 9 } }, { fx: { morale: -9 } }];
  assert.ok(Focus.judge('rival', 0, cards, 1e6, 'service') > 0.5); assert.ok(Focus.judge('rival', 2, cards, 1e6, 'service') < -0.5); assert.ok(Focus.judge('rival', 1, cards, 1e6, 'name') > 0.5);
});
test('a street that leans to you makes a showdown easier there, and only a little', () => {
  const p = (share: number) => { const t = Turf.open(C, even, () => 0.5, 0, dice(7)); t.d[t.next] = share; t.b = Turf.start(t, C, dice(9)); return Turf.matchup(t, C, even, () => 0.5, t.b.hand.find((h) => h !== 'hold')!).points; };
  assert.ok(p(80) > p(50) && p(50) > p(20)); assert.ok(p(100) - p(0) <= 20);
});
test('the rival spreads without waiting for the headquarters, but the whole city needs the tower', () => {
  const t = { wins: 0, losses: 0, n: 2, held: {} } as any as Turf.Turf; assert.equal(Turf.spread(t), 2); t.wins = 2; t.losses = 1; assert.equal(Turf.spread(t), 3); t.losses = 50; assert.equal(Turf.spread(t), 6);
  assert.equal(Turf.spread({ wins: 1, losses: 0, n: 2, held: { a: 'you', b: 'you' } } as any), 3, 'nothing left to stand on: it opens somewhere new');
  assert.equal(Turf.spread({ wins: 1, losses: 0 } as Turf.Turf), 8, 'a city already in full play stays so');
});

let s0: any = null;
play(8101, 'diligent', 'upi', C, 2026, 'in', undefined, { maxMi: 50, onStep: (s: any) => { if (!s0 && s.turf && !s.pending && !s.turf.b && s.turf.wins + s.turf.losses >= 1) s0 = structuredClone(s); } });
test('an answer moves the street it said it would, is remembered, and tells the player', () => {
  assert.ok(s0); const s = structuredClone(s0), f = Turf.CITIES[C].find((x) => x.id === s.turf.next)!.f;
  const fx: any = { price: { opsPct: -20 }, service: { morale: 14 }, product: {}, name: { hype: 10 } };
  const card = { title: 'A test', text: '', c: [{ l: 'Yes', fx: fx[f], ...(f === 'product' ? { hire: 'eng' } : {}), t: 'Done.' }, { l: 'No', fx: { cash: -1000 }, t: 'Fine.' }] };
  s.pending = { k: 'event', e: card }; const was = s.turf.d[s.turf.next];
  const r = (E as any).act(s, { type: 'ev', i: 0 }, s.ts + 100).state;
  assert.ok(r.turf.d[s.turf.next] > was); assert.equal(r.moves[0].by, 'you'); assert.equal(r.moves[0].t, 'Yes', 'by the answer, not by the name of the card');
  // the result card on screen says so. (This used to look through the whole inbox, and passed because an older, unrelated
  // message in that simulated game happened to hold the same words.)
  assert.match(JSON.stringify(r.res || ''), /leans? to you/);
  E.bindView(r); assert.equal((E as any).turfView().moved[0].up, true);
});
test('running the company moves the city too, and so does what the rival does', () => {
  const s = structuredClone(s0); s.lev.price = 1; s.lev.disc = 0; const p = Turf.CITIES[C].find((x) => x.f === 'price' && s.turf.held[x.id]);
  const up = (E as any).act(structuredClone(s), { type: 'levers', price: 0.85 }, s.ts + 100).state;
  if (p) { assert.ok(up.turf.d[p.id] >= s.turf.d[p.id]); assert.equal(up.moves[0].t, 'You got cheaper'); const back = (E as any).act(up, { type: 'levers', price: 1 }, up.ts + 100).state; assert.ok(Math.abs(back.turf.d[p.id] - s.turf.d[p.id]) < 1.5, 'going down and up again gains nothing'); }
  for (const k of Object.keys(Link.BUILDS)) assert.ok(Math.abs(Link.BUILDS[k].v) <= Link.CAP); assert.equal(Link.joins('eng')[0].f, 'product'); assert.deepEqual(Link.joins('cfo'), []);
});
test('somebody hurt or harassed is never a way to win a street', () => {
  for (const t of ['A complaint under the POSH Act', 'A rider had an accident', 'Priya is in hospital', 'You collapsed at the airport']) assert.ok(Link.grave(t), t);
  for (const t of ['A wave of one-star reviews overnight', 'A bill you still owe', 'A hospital group wants to partner', 'Your bank has collapsed']) assert.ok(!Link.grave(t), t);
  const s = structuredClone(s0), c = [{ l: 'Yes', fx: { morale: 9, hype: 9 }, t: 'Done.' }, { l: 'No', fx: { morale: -9 }, t: 'No.' }];
  s.focus = { k: 'rival', mi: s.mi }; s.pending = { k: 'event', e: { title: 'A complaint under the POSH Act', text: '', c } }; E.bindView(s);
  assert.notEqual((E as any).focusInfo().k, 'rival'); assert.doesNotMatch(JSON.stringify((E as any).choicePreview(c[0])), /leans? to/);
  const d = JSON.stringify(s.turf.d), r = (E as any).act(s, { type: 'ev', i: 0 }, s.ts + 100).state; assert.equal(JSON.stringify(r.turf.d), d);
});
test('there is one rival: the company and the founder in every story are the ones across the street', () => {
  const s = structuredClone(s0); s.rival = { ...s.rival, n: 'Zed', opening: { name: 'Asha Rao', company: 'Zed', style: 'poacher', face: 'x' } };
  assert.equal(castRole(s, 'kabir'), 'Founder, Zed'); assert.equal(castName(s, 'kabir'), 'Asha Rao');
  s.rival.n = 'Other'; assert.notEqual(castName(s, 'kabir'), 'Asha Rao', 'a new rival has its own founder');
  s.rival.fr = 'A friend'; assert.equal(castRole(s, 'kabir'), 'Founder, Jhapaak', 'nobody puts invented words in a real person’s mouth');
});
