// What stands between the founder and their main rival (lib/engine/rivalry.ts, systems/rivalry.ts,
// lib/client/between-here.ts): agreements asked for, kept and broken, and remembered.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
import '../lib/engine/content.ts';
import { Action } from '../lib/game/action-schema.ts';
import * as R from '../lib/engine/rivalry.ts';
import { betweenHere } from '../lib/client/between-here.ts';
const X = E as any, T0 = 1_800_000_000_000, STYLES: R.Style[] = ['cutter', 'copycat', 'deep', 'poacher'];
const b0 = R.fresh('Zap'), w = { r: 'Zap', boss: 'Ira Sen', co: 'Works', people: 'customers', money: (n: number) => '₹' + n, month: 1e6 };

test('each kind of rival refuses one thing from a stranger, and not from somebody who kept a year with it', () => {
  for (const s of STYLES) { const no = R.KINDS.filter((k) => !R.answer(k, s, b0, 30).yes); assert.equal(no.length, s === 'copycat' ? 0 : 1, s); for (const k of no) { assert.ok(R.answer(k, s, b0, 30).why); assert.ok(R.answer(k, s, { ...b0, kept: 1 }, 30).yes); } }
  for (const s of STYLES) for (const k of R.KINDS) assert.ok(!R.answer(k, s, { ...b0, broke: 1, brokeAt: 20 }, 30).yes, 'a founder who walked away is refused everything'); assert.ok(R.answer('share', 'cutter', { ...b0, broke: 1, kept: 1, brokeAt: 20 }, 30).yes, 'until a year kept stands against it'); assert.ok(R.answer('share', 'cutter', { ...b0, broke: 1, brokeAt: 20 }, 44).yes, 'or two years have gone by');
});
test('a rival never breaks one out of nowhere: it goes quiet first, and comes back if the founder recovers', () => {
  const p: R.Pact = { k: 'share', at: 20, until: 32 };
  const a = R.month(p, 'deep', 'weak', 22); assert.equal(a.did, 'quiet'); assert.equal(R.month(a.pact!, 'deep', 'weak', 23).did, ''); assert.equal(R.month(a.pact!, 'deep', 'weak', 24).did, 'broke');
  const back = R.month(a.pact!, 'deep', '', 23); assert.equal(back.did, 'back'); assert.equal(back.pact!.quiet, undefined);
  assert.equal(R.month(p, 'deep', '', 32).did, 'kept'); assert.equal(R.month(p, 'copycat', 'weak', 25).did, '');
  assert.equal(R.weak({ morale: 60, runway: null, misses: 0 }), ''); for (const s of [{ morale: 30 }, { runway: 3 }, { misses: 2 }]) assert.ok(R.weak({ morale: 60, runway: null, misses: 0, ...s }));
});
test('every agreement costs something, none is about prices, and each changes only what it says', () => {
  for (const k of R.KINDS) { const d = R.PACTS[k]; assert.ok(d.binds && d.costs && d.gives && R.grows(k) > 0); assert.doesNotMatch(Object.values(d).join(' '), /agree.*price|same price/i); }
  const p = (k: R.Kind): R.Pact => ({ k, at: 0, until: 12 });
  for (const what of ['costs', 'leads', 'churn', 'pay']) assert.equal(R.worth(what), 1); assert.ok(R.worth('costs', p('share')) < 1); assert.equal(R.worth('leads', p('share')), 1); assert.ok(R.worth('leads', p('refer')) > 1 && R.worth('churn', p('refer')) > 1); assert.equal(R.worth('costs', p('truce')), 1);
});
test('kept years lower the price of the company and broken ones raise it, within limits', () => {
  assert.equal(R.price(), 1); assert.equal(R.ear(), 0); assert.ok(R.price({ ...b0, kept: 3 }) < R.price({ ...b0, kept: 1 })); assert.equal(R.price({ ...b0, kept: 9 }), R.price({ ...b0, kept: 3 })); assert.ok(R.price({ ...b0, broke: 1 }) > 1 && R.ear({ ...b0, broke: 1 }) < 0);
});
test('the two decisions have three ways out, and each of them costs something', () => {
  for (const k of R.KINDS) for (const c of [R.keptCard(k, 1, w), R.keptCard(k, 3, w), R.brokeCard(k, 'why', w)]) { assert.equal(c.c.length, 3); assert.doesNotMatch(JSON.stringify(c), /undefined|NaN\b/); for (const o of c.c) { const v = Object.values(o.fx) as number[]; assert.ok(v.some((n) => n < 0) && v.some((n) => n > 0), o.l); } }
});

function company(style: R.Style, edit: (s: any) => void = () => {}) {
  const r = X.newGame({ sector: 'fintech', city: 'Pune', name: 'Meera Rao', co: 'Works', demo: true, lvl: 4, seed: 7 }), s: any = r.state ?? r;
  Object.assign(s, { phase: 'hq', mi: 30, hold: 1, pending: null, pendingEv: null, endQ: [], sceneQ: [], inbox: [], ts: T0, cash: 1e9, morale: 75 });
  s.rival = { ...s.rival, n: 'Zap', p: style, str: 0.4, q: 1, price: 1, seen: [], cities: 9, acted: 0 }; delete s.rival.fr; delete s.rival.real; edit(s); return s;
}
const act = (s: any, a: any) => { const r = X.act(s, a, T0); return { s: r.state ?? r, error: r.error }; };
const info = (s: any) => { X.bindView(s); return X.betweenInfo(); };
const close = (s: any) => { s.pending = null; s.pendingEv = null; s.endQ = []; s.morale = 75; s.cash = Math.max(s.cash, 1e9); if (s.service) s.service.misses = 0; return act(s, { type: 'endMonth' }).s; };

test('asked and refused: they say why, and are not asked again for four months', () => {
  const r = act(company('cutter'), { type: 'pact', id: 'truce' }); assert.equal(r.error, undefined); assert.ok(!r.s.between.pact); const i = info(r.s); assert.equal(i.wait, 4); assert.equal(i.open.length, 0); assert.match(betweenHere(i, { esc: String }), /said no/);
  assert.ok(act(r.s, { type: 'pact', id: 'share' }).s.between.pact === undefined);
});
test('a year kept: counted once, its decision comes, and the company costs less to buy', () => {
  let s = act(company('copycat'), { type: 'pact', id: 'share' }).s; assert.equal(s.between.pact.until, 42); X.bindView(s);
  const str = s.rival.str; let asked = false; for (let i = 0; i < 14 && s.between.pact; i++) { s = close(s); asked ||= /A year with Zap/.test(JSON.stringify([s.pending, s.endQ, s.pendingEv])); }
  assert.equal(s.between.kept, 1); assert.ok(asked); assert.ok(s.rival.str > str); assert.ok(s.mi >= 42);
  X.bindView(s); const ask = X.buyRivalInfo().ask; const t = { ...s, between: undefined }; X.bindView(t); assert.ok(ask < X.buyRivalInfo().ask);
});
test('ended early by the founder: it is remembered, and the next one is refused', () => {
  const s = act(company('copycat'), { type: 'pact', id: 'refer' }).s, hype = s.hype, e = act(s, { type: 'pact' }).s; assert.equal(e.between.broke, 1); assert.equal(e.between.pact, undefined); assert.ok(e.hype <= Math.max(0, hype - 2.9)); assert.ok(!act(e, { type: 'pact', id: 'share' }).s.between.pact);
});
test('nothing is said for a real player’s company, a new rival starts from nothing, and early months have nobody to ask', () => {
  assert.equal(info(company('deep', (s) => { s.rival.fr = 1; })), null); assert.equal(info(company('deep', (s) => { s.mi = 5; })), null);
  const i = info(company('deep', (s) => { s.between = { ...R.fresh('Old'), kept: 2, log: [{ mi: 3, t: 'x' }] }; })); assert.equal(i.kept, 0); assert.equal(i.log.length, 0); assert.equal(i.open.length, 3);
});
test('the screen gives the same three facts for each, and does not say which to take', () => {
  const h = betweenHere(info(company('deep')), { esc: String }); for (const k of R.KINDS) assert.ok(h.includes(R.PACTS[k].n)); assert.equal(h.match(/Binds you to/g)!.length, 3); assert.doesNotMatch(h, /undefined|best|should|recommended|will (accept|agree|refuse)/i); assert.equal(betweenHere(null, { esc: String }), '');
  assert.ok(Action.safeParse({ type: 'pact', id: 'truce' }).success && Action.safeParse({ type: 'pact' }).success);
});
