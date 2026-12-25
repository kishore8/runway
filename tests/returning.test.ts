// Messages that came back for years as the same decision. In sixteen simulated ten-year games, contract renewals were put to
// the founder 123 times after year three (108 of them a card already seen) and "has N empty desks" 66 times. Two causes:
// a signed term was never kept (two "quiet years" renewed again after one, and every customer asked the same question every
// year), and the desks message offered a hire the engine then refused, so it returned every four months and never changed.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as A from '../lib/engine/accounts.ts';
import * as E from '../lib/engine/core.ts';
import * as Usual from '../lib/engine/mind/usual.ts';
import { sides } from '../lib/engine/tradeoffs.ts';

/** One key customer and the months passing: a message is answered as soon as it arrives, with the option the test names. */
function customer(sat = 70, old: any = {}) {
  /* acctAddAt: no second customer signs on, so every message is about this one */
  const S: any = { clim: 1, phase: 'hq', mi: 0, acctAddAt: 9999, inbox: [], accts: [{ id: 'a1', n: 'Rao Supermarkets', share: 0.1, sat, since: 0, asked: -99, warn: 0, care: 'quality', ...old }] };
  /* delivery is held where the test wants satisfaction to sit, so only renewals are in play */
  const api: any = { sector: 'chips', arch: 'brand', ctry: 'in', mrr: () => 1e7, quality: () => (sat >= 60 ? 1.1 : 0.9), supCov: () => 1, opsHealth: () => (sat >= 60 ? 80 : 62), price: () => 1, outage: () => false,
    hh: () => 0, money: (v: number) => String(v), rival: () => 'Jaldi', log: () => {}, usersPct: () => {}, inboxAdd: (m: any) => S.inbox.push({ ...m, mi: S.mi }) };
  const asked: any[] = [];
  /** run to month `to`; `pick(message)` returns the option to take */
  const run = (to: number, pick: (m: any) => any) => {
    while (S.mi < to) {
      S.mi++; S.accts[0].sat = sat;
      A.accountsStep(S, api);
      for (const m of S.inbox.splice(0)) { if (!/renewal|agreement/.test(m.title)) continue; asked.push(m); const c = pick(m), r = c.odds != null ? c.win : c; A.accountApply(S, api, r.acct || c.acct); }
    }
    return asked;
  };
  return { S, api, run, asked };
}
const byLabel = (re: RegExp) => (m: any) => m.c.find((c: any) => re.test(c.l)) || m.c[0];

test('two years at the same price is two years: the next renewal comes when the term ends, not a year later', () => {
  const { run, S } = customer();
  const asked = run(35, byLabel(/same price for two years/));
  assert.deepEqual(asked.map((m) => m.mi), [12], 'asked once in three years');
  assert.equal(S.accts[0].until, 36);
  assert.equal(run(36, byLabel(/./)).length, 2, 'and again when the two years are up');
});

test('a customer who has renewed before and is happy asks for a long agreement, and it says what happened last time', () => {
  const { run } = customer();
  const asked = run(36, byLabel(/same price for two years|Sign the three years/));
  const [first, second] = asked;
  assert.equal(first.title, 'Rao Supermarkets\' contract is up for renewal');
  assert.equal(second.title, 'Rao Supermarkets wants a three-year agreement', 'a different decision, under its own name');
  assert.match(second.text, /The price you held for them has run its term/);
  assert.match(second.text, /one rise of 8% now/, 'after a held price they accept that it goes up once');
  assert.match(second.text, /with you for 3 years/);
  assert.deepEqual(second.c.map((c: any) => (c.odds != null ? 'gamble' : 'sure')), ['sure', 'gamble', 'gamble']);
  assert.notDeepEqual(second.c.map((c: any) => c.l), first.c.map((c: any) => c.l));
  /* signed for three years: nothing until month 72 */
  const later = run(100, byLabel(/Sign the three years/));
  assert.deepEqual(later.map((m) => m.mi), [12, 36, 72], 'three questions in eight years, where there were eight');
  assert.match(later[2].text, /They paid the higher price you asked for last time/);
  assert.match(later[2].text, /three years at today’s price/);
});

test('a founder who asks for 10% every year is still asked every year, and the customer remembers the last rise', () => {
  const { run } = customer();
  const asked = run(36, byLabel(/10%/));
  assert.deepEqual(asked.map((m) => m.mi), [12, 24, 36]);
  const again = asked[1].c.find((c: any) => /10% now/.test(c.l)), first = asked[0].c.find((c: any) => /10%/.test(c.l));
  assert.ok(again.odds < first.odds, 'a second rise running is harder to get');
  assert.match(again.win.t, /second rise running/);
});

test('a lukewarm customer still gets the rival card, with what happened last time, and an old save renews on its anniversary', () => {
  const cold = customer(50);
  const asked = cold.run(24, byLabel(/Match the rival/));
  assert.deepEqual(asked.map((m) => m.title), Array(2).fill('Rao Supermarkets\' contract is up for renewal'));
  assert.match(asked[1].text, /They stayed last time because you matched a rival’s price\. They are also talking to Jaldi/);
  /* an account saved before terms were kept has no `until`: it renews on its anniversary, as every yearly contract does */
  const old = customer(70, { since: 5, asked: 20 });
  old.S.mi = 28;
  assert.deepEqual(old.run(41, byLabel(/./)).map((m) => m.mi), [29, 41]);
});

test('the card says what a long term gives and takes, and the team never signs one for you', () => {
  const { run } = customer();
  const long = run(36, byLabel(/same price for two years|Sign the three years/))[1].c[0];
  const s = sides({ acct: { n: 'Rao Supermarkets', sat: long.acct.sat, share: long.acct.share, term: long.acct.term } } as any, (v: number) => String(v));
  assert.ok(s.ups.some((x: string) => /signed for 3 years/.test(x)) && s.downs.some((x: string) => /no chance to raise their price/.test(x)), JSON.stringify(s));
  assert.equal(Usual.yours('Rao Supermarkets wants a three-year agreement'), true, 'a price fixed for three years is the founder’s to give');
});

const T0 = 1_800_000_000_000;
/** A campus with a second city, a lab with an empty engineer's desk, and head office with `free` desks left. */
function campus(free: number) {
  const s: any = E.newGame({ name: 'Asha', co: 'Daybreak', city: 'Bengaluru', sector: 'saas', year: 2026, seed: 13, now: T0, country: 'in', demo: true } as any).state;
  s.pending = null; s.cash = 5e9; s.inbox = [];
  s.cities.push('Pune');
  s.b.push({ t: 'hq', i: E.PLOT + s.b[0].i, lvl: 1, s: 0, up: 0 });
  const plot = [...Array(E.PLOT).keys()].find((i) => !s.b.some((b: any) => b.i === i) && E.plotOpen(i))!;
  s.b.push({ t: 'lab', i: plot, lvl: 1, s: 0, up: 0 });
  E.bindView(s);
  const hd = (E as any).seatInfo(s).cities.find((x: any) => x.city === 'Bengaluru').desks;
  s.staff = { rep: hd - free }; s.place = {};
  E.bindView(s);
  return s;
}
/** Two years of months; every "empty desks" message is answered with its hire, and what came of it is kept. */
function deskMessages(s: any) {
  const out: any[] = [];
  let now = T0;
  for (let k = 0; k < 24 * 4; k++) {
    now += 30_000; s = E.advance(s, now).state;
    if (s.pending) s = E.act(s, s.pending.k === 'event' ? { type: 'ev', i: s.pending.e.c.length - 1 } : s.pending.k === 'scene' && s.pending.choices ? { type: 'scene', i: 0 } : { type: 'dismiss' }, now).state;
    for (const m of (s.inbox || []).filter((m: any) => m.seat && m.c && !m.res)) {
      const r = E.act(s, { type: 'msg', id: m.id, i: 0 }, now).state, x = r.inbox.find((y: any) => y.id === m.id);
      out.push({ title: m.title, hiring: x.hiring, res: x.res });
      s = r; s.staff = { ...s.staff, rep: (s.staff.rep || 0) }; s.pend = []; // the offer is withdrawn, so the desk stays empty and the question can return
    }
  }
  return out;
}

test('an empty desk is only raised when somebody could sit at it', () => {
  E.bindView(campus(0));
  assert.ok((E as any).seatInfo().gaps.some((g: any) => g.role === 'eng'), 'the lab has an engineer’s desk, and no engineer');
  const full = deskMessages(campus(0));
  assert.deepEqual(full.filter((m) => m.hiring === 'blocked').map((m) => m.res), [], 'no hire is offered that the game then refuses');
  assert.deepEqual(full.filter((m) => /Dev Lab|engineer/i.test(m.title)), [], 'engineers work from head office, and head office is full');
  const room = deskMessages(campus(2));
  assert.ok(room.some((m) => m.hiring === 'pending'), 'with a desk free at head office the message comes, and its hire goes through: ' + JSON.stringify(room.slice(0, 2)));
});
