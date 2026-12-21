import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as LS from '../lib/engine/listing.ts';
import * as NV from '../lib/engine/nerve.ts';

const good = { arr: 2e9, mult: 4, months: 12, profitable: 10, recent: 3 };

test('a company with a profit record can list a quarter of itself', () => {
  const o = LS.offer(good);
  assert.equal(o.ok, true);
  assert.equal(o.value, 8e9);
  assert.equal(o.raise, 2e9);
  assert.equal(o.fee, 6e7);
});

test('the exchange says what is missing', () => {
  assert.equal(LS.offer({ ...good, arr: 5e7 }).why, 'small');
  assert.equal(LS.offer({ ...good, months: 9 }).why, 'history');
  assert.equal(LS.offer({ ...good, profitable: 8 }).why, 'record');
  assert.equal(LS.offer({ ...good, recent: 1 }).why, 'recent');
  assert.equal(LS.offer({ ...good, arr: 5e7, minArr: 4e7 }).ok, true);
  for (const w of ['small', 'history', 'record', 'recent'] as const) assert.ok(LS.missing(w, '₹10 Cr').length > 10);
  assert.equal(LS.missing('', '₹10 Cr'), '');
});

test('the bankers never take less than their minimum fee', () => assert.equal(LS.fee(1e6), LS.SME.minFee));

test('listing day lands between 8% under and 25% over', () => {
  assert.equal(LS.pop(0), -8);
  assert.equal(LS.pop(0.999), 25);
  for (let i = 0; i < 100; i++) { const p = LS.pop(i / 100); assert.ok(p >= -8 && p <= 25); }
});

test('a smaller listing counts only after four quarters at or above the listing price', () => {
  assert.equal(LS.proven(3, 120, 100), false);
  assert.equal(LS.proven(4, 99, 100), false);
  assert.equal(LS.proven(4, 100, 100), true);
});

const pass = { offered: true, bet: false, won: false, months: 99 };

test('passing on three fair bets in a row hands one to a rival, a month later', () => {
  let n = NV.fresh(), r: any;
  for (let i = 0; i < 2; i++) { r = NV.turn(n, pass, { rival: 'Zipto' }); n = r.nerve; assert.equal(r.later, null); }
  r = NV.turn(n, pass, { rival: 'Zipto' });
  assert.equal(r.now, null);
  assert.equal(r.later.id, 'rival');
  assert.match(r.later.title, /Zipto took the bet/);
  assert.ok(r.later.fx.usersPct < 0);
});

test('more passing costs a person, then the board', () => {
  let n = NV.fresh(); const seen: string[] = [];
  for (let i = 0; i < 9; i++) { const r = NV.turn(n, pass); n = r.nerve; if (r.later) seen.push(r.later.id); }
  assert.deepEqual(seen, ['rival', 'talent', 'board']);
  const again = NV.turn({ pass: 8, fail: 0, hits: 2 }, pass);
  assert.equal(again.later!.clock, 3);
  assert.ok((again.later!.board || 0) < 0);
});

test('a company with no outside shareholders has no board to lose', () => {
  let n = NV.fresh(); const seen: string[] = [];
  for (let i = 0; i < 9; i++) { const r = NV.turn(n, pass, { investors: false }); n = r.nerve; if (r.later) seen.push(r.later.id); }
  assert.deepEqual(seen, ['rival', 'talent', 'rival']);
});

test('taking any bet clears the count; cards with no fair bet never count', () => {
  let n = NV.turn(NV.turn(NV.fresh(), pass).nerve, pass).nerve;
  assert.equal(n.pass, 2);
  assert.equal(NV.turn(n, { ...pass, offered: false }).nerve.pass, 2);
  n = NV.turn(n, { offered: true, bet: true, won: false, months: 99 }).nerve;
  assert.equal(n.pass, 0);
});

test('a lost bet costs more with under six months of cash', () => {
  const thin = NV.turn(NV.fresh(), { offered: true, bet: true, won: false, months: 4 });
  assert.equal(thin.now!.id, 'thin');
  assert.ok(thin.now!.fx.cashPct < 0);
  assert.equal(NV.turn(NV.fresh(), { offered: true, bet: true, won: false, months: 12 }).now, null);
});

test('a second lost bet in a row costs the board; a win clears it', () => {
  const one = NV.turn(NV.fresh(), { offered: true, bet: true, won: false, months: 12 }).nerve;
  const two = NV.turn(one, { offered: true, bet: true, won: false, months: 12 });
  assert.equal(two.now!.id, 'run');
  assert.ok((two.now!.board || 0) < 0);
  assert.equal(NV.turn(one, { offered: true, bet: true, won: true, months: 12 }).nerve.fail, 0);
});

test('the input is never changed', () => {
  const n = { pass: 2, fail: 0, hits: 0 };
  NV.turn(n, pass);
  assert.deepEqual(n, { pass: 2, fail: 0, hits: 0 });
});

/* ---- through the engine ---- */
const E: any = await import('../lib/engine/core.ts');
const T0 = 1_800_000_000_000;
function campus(o: any = {}) {
  const s: any = E.newGame({ name: 'A', co: 'K', city: 'Pune', sector: 'saas', year: 2026, seed: 9, now: T0, demo: true } as any).state;
  s.phase = 'hq'; s.users = 300_000; s.mi = 60; Object.assign(s, o); E.bindView(s); return s;
}
const year = (net: number) => Array.from({ length: 12 }, (_, i) => ({ m: i, rev: 5e7, net, ebitda: net, pbt: net, oneoff: 0 }));

test('a company without a profit record is told why it cannot list', () => {
  const s = campus();
  assert.equal(E.listingOffer().why, 'history');
  s.fin.months = year(-1e6); E.bindView(s);
  assert.equal(E.listingOffer().why, 'record');
  E.smeList();
  assert.ok(!s.listed, 'nothing happens');
});

test('listing sells a quarter, pays the bankers, stops the investors’ clock and is not yet a win', () => {
  const s = campus({ invAt: 10, invDue: 70 });
  s.fin.months = year(5e6); E.bindView(s);
  const o = E.listingOffer(), cash0 = s.cash, own0 = s.own;
  assert.equal(o.ok, true);
  E.smeList();
  assert.equal(s.listed, 1);
  assert.equal(s.sme, 'NSE Emerge');
  assert.equal(s.cash, cash0 + o.raise - o.fee);
  assert.equal(s.own, Math.round(own0 * 0.75 * 10) / 10);
  assert.equal(s.invDue, null);
  assert.ok(s.pop >= -8 && s.pop <= 25);
  assert.equal(s.goal, 0, 'the main-board goal is still ahead');
  assert.equal(E.smeProven(), false);
  s.phase = 'over'; s.end = 'ipo';
  assert.equal(E.endWin(s), false, 'an unproven smaller listing is not a win');
  s.qn = 4; s.px = s.ipoPx;
  assert.equal(E.endWin(s), false, 'four quarters at the issue price is no longer enough');
  s.px = s.smeTarget;
  assert.equal(E.endWin(s), true, 'four quarters at twice the issue price is');
  s.px = s.smeTarget * 0.9;
  assert.equal(E.endWin(s), false);
  s.sme = 0;
  assert.equal(E.endWin(s), true, 'a main-board listing always counts');
});

test('the same company lists at the same price every time: its dice are its own', () => {
  const a = campus(), b = campus();
  a.fin.months = year(5e6); E.bindView(a); E.smeList();
  b.fin.months = year(5e6); E.bindView(b); E.smeList();
  assert.equal(a.pop, b.pop); assert.equal(a.mcap, b.mcap);
});

/* ---- nerve, through the engine ---- */
const fairCard = () => ({ k: 'event', e: { title: 'A partner offers a joint launch', c: [
  { l: 'Take the launch', odds: 0.9, win: { fx: { hype: 5 }, t: 'It lands.' }, lose: { fx: { hype: -3 }, t: 'It flops.' } },
  { l: 'Pass', fx: {}, t: 'You pass.' }] } });
const passOn = (s: any, n: number) => { for (let k = 0; k < n; k++) { s.pending = fairCard(); s = E.act(s, { type: 'ev', i: 1 }, T0 + 1000 * (k + 1)).state; } return s; };

test('in the game, three passes on a fair bet bring a message the next month, with its cost applied once', () => {
  let s = campus({ res: { n: 9 } });
  s = passOn(s, 2);
  assert.equal(s.nv.pass, 2); assert.equal((s.nv.q || []).length, 0);
  s = passOn(s, 1);
  assert.equal(s.nv.q.length, 1); assert.equal(s.nv.q[0].id, 'rival');
  E.bindView(s); const users0 = s.users, inbox0 = (s.inbox || []).length;
  E.nerveNow(); assert.equal((s.inbox || []).length, inbox0, 'not in the same month');
  s.mi = (s.mi || 0) + 1; E.nerveNow();
  const m = s.inbox.find((x: any) => /took the bet you passed on/.test(x.title));
  assert.ok(m, 'the message arrives'); assert.ok(s.users < users0, `and some customers went with it (${users0} -> ${s.users})`);
  E.nerveNow(); assert.equal(s.inbox.filter((x: any) => /took the bet you passed on/.test(x.title)).length, 1, 'once');
});

test('taking the bet clears the count, and the switch for balance runs turns the whole rule off', () => {
  let s = campus({ res: { n: 9 } });
  s = passOn(s, 2);
  s.pending = fairCard(); s = E.act(s, { type: 'ev', i: 0 }, T0 + 9000).state;
  assert.equal(s.nv.pass, 0);
  E.setNerve(false);
  try { let q = campus({ res: { n: 9 } }); q = passOn(q, 3); assert.equal(q.nv, undefined, 'nothing is counted with the switch off'); }
  finally { E.setNerve(true); }
});

test('the message names the rival the company actually has', () => {
  // only the name is read here: a made-up rival is not a full one, so nothing else about this company is checked
  let s = campus({ res: { n: 9 }, rival: { n: 'Zipto', str: 0.4, p: 'copycat' } });
  s = passOn(s, 3);
  assert.match(s.nv.q[0].title, /^Zipto took the bet you passed on$/);
});
