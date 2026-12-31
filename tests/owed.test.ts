// A promise made in words on a card comes due in a known month, and the founder is asked to keep it. (lib/engine/owed.ts)
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import * as E from '../lib/engine/core.ts';
import * as Owed from '../lib/engine/owed.ts';
import { H_EXTRA } from '../lib/engine/events-more.ts';
import { CRISES } from '../lib/engine/crises.ts';
import * as PeopleCards from '../lib/engine/people.ts';
import * as Live from '../lib/engine/live.ts';

const T0 = 1_800_000_000_000;
function co() {
  const s: any = E.newGame({ name: 'A', co: 'K', city: 'Pune', sector: 'saas', year: 2026, seed: 4, now: T0, demo: true } as any).state;
  s.wev = Math.floor((Math.floor((T0 + 19800000) / 864e5) + 3) / 7);
  s.pending = null; s.inbox = []; s.endQ = []; s.pendingEv = null;
  s.nextEvent = 1e9; s.boardAt = 1e9; s.crunchAt = 1e9; s.cash = 5e10;
  return s;
}
const month = (s: any) => { s.clock = 119; s.miU = s.mi; const now = s.ts + 3000; s.ts = now - 2000; return E.advance(s, now, 'live').state; };
const answer = (s: any, i: number) => { s = E.act(s, { type: 'ev', i }, s.ts + 500).state; return s.pending ? E.act(s, { type: 'dismiss' }, s.ts + 500).state : s; };
const promise = (months: number, k: string) => ({ title: 'A test', text: '.', c: [{ l: 'Give your word', fx: {}, owe: { months, k }, t: 'Done.' }, { l: 'No', fx: {}, t: 'Fine.' }] });

test('the rule: a promise is due in its month, not before, and by no roll', () => {
  const list = Owed.owe(undefined, { months: 12, k: 'audit' }, 10);
  assert.deepEqual(list, [{ at: 22, k: 'audit' }]);
  assert.deepEqual(Owed.due(list, 21), { now: [], later: list });
  assert.equal(Owed.due(list, 22).now[0].title, Owed.OWED.audit.title);
  assert.deepEqual(Owed.due(list, 22).later, []);
  assert.deepEqual(Owed.due([{ at: 1, k: 'a card since removed' }], 5), { now: [], later: [] }, 'an unknown key from an old save is dropped, not thrown on');
  assert.doesNotMatch(readFileSync(new URL('../lib/engine/owed.ts', import.meta.url), 'utf8'), /\brng\(|\brnd\(|\bdice\(|Math\.random|\bhh\(/);
});

test('the two cards that used to forget their promise now record it', () => {
  const chain: any = H_EXTRA.find((e: any) => e.title === 'A European chain wants security proof');
  assert.deepEqual(chain.c[1].win.owe, { months: 12, k: 'audit' });
  assert.equal(chain.c[1].lose.owe, undefined, 'nothing is owed to a customer who said no');
  const big: any = CRISES.find((e: any) => e.title === 'Your biggest customer threatens to leave');
  assert.deepEqual(big.c[1].win.owe, { months: 24, k: 'term', off: 12 });
});

test('every promise anywhere in the engine names a card that exists, and every such card has a way to keep it and a way not to', () => {
  const dir = new URL('../lib/engine/', import.meta.url);
  const keys = new Set<string>();
  for (const f of readdirSync(dir).filter((f) => f.endsWith('.ts')))
    for (const m of readFileSync(new URL(f, dir), 'utf8').matchAll(/owe:\s*\{\s*months:\s*\d+,\s*k:\s*'([a-zA-Z]+)'(?:,\s*off:\s*\d+)?(?:,\s*who:\s*'[a-z]+')?\s*\}/g)) keys.add(m[1]);
  assert.ok(keys.size >= 3, [...keys].join());
  for (const k of keys) assert.ok(Owed.OWED[k], k + ' is owed but has no card');
  for (const [k, c] of Object.entries(Owed.OWED) as any) {
    assert.ok(c.c.length >= 2, k);
    for (const o of c.c) assert.ok(!('pro' in o) && !('con' in o) && !/\b(best|safe|wise|risky|recommended)\b/i.test(o.l), `${k}: ${o.l}`);
  }
  assert.equal(Owed.OWED.auditLast.c.some((o: any) => o.owe || o.win?.owe), false, 'the extension cannot be asked for twice');
});

test('in the game: a word given comes back in its month, as a card, and is settled by the answer', () => {
  let s: any = co();
  s.pending = { k: 'event', e: promise(2, 'audit') };
  s = answer(s, 0);
  assert.deepEqual(s.owed, [{ at: s.mi + 2, k: 'audit' }]);
  s = month(s);
  assert.ok(!s.pending && s.owed.length === 1, 'not after one month');
  const again = JSON.parse(JSON.stringify(s));
  s = month(s);
  for (let i = 0; i < 30 && !s.pending; i++) s = E.advance(s, s.ts + 5000, 'live').state;
  assert.equal(s.pending?.e?.title, 'The German chain asks for the audit you promised');
  assert.deepEqual(s.owed, [], 'it is asked once');
  const cash = s.cash;
  s = answer(s, 0);
  assert.ok(cash - s.cash >= 2_400_000, 'keeping it costs what the card said');
  assert.deepEqual(s.owed, []);
  // the same save, reloaded in between, asks in the same month
  let t: any = month(again);
  for (let i = 0; i < 30 && !t.pending; i++) t = E.advance(t, t.ts + 5000, 'live').state;
  assert.equal(t.pending?.e?.title, 'The German chain asks for the audit you promised');
});

test('renewing a two-year contract for two more years comes due again; ending it does not', () => {
  let s: any = co();
  s.pending = { k: 'event', e: structuredClone(Owed.OWED.term) };
  s = answer(s, 0);
  assert.deepEqual(s.owed, [{ at: s.mi + 24, k: 'term', off: 12 }]);
  let u: any = co();
  u.pending = { k: 'event', e: structuredClone(Owed.OWED.term) };
  u = answer(u, 2);
  assert.ok(!u.owed || u.owed.length === 0);
});

test('a save from before this has nothing owed and plays on', () => {
  const s: any = co(); delete s.owed;
  assert.equal(month(s).owed, undefined);
});

/* The price that was agreed is what the next renewal starts from. (A full-price renewal used to come back two years
   later as "they signed at 12% off".) */
const TERM = 'The two-year contract with your biggest customer is up';
const isTerm = (s: any) => /^The two-year contract with /.test(s.pending?.e?.title || '');
/* wait for the contract's card; anything else the game raises on the way is put aside, not answered */
const dueCard = (s: any) => {
  for (let i = 0; i < 60 && !isTerm(s); i++) {
    if (s.pending) s.pending = null;
    s.nextEvent = 1e9; s.pendingEv = null;
    s = E.advance(s, s.ts + 5000, 'live').state;
  }
  return s;
};
const years2 = (s: any) => { for (let i = 0; i < 24; i++) { s = month(s); s.cash = 5e10; if (s.pending && !isTerm(s)) s.pending = null; if (s.pending) break; } return dueCard(s); };
const reload = (s: any) => JSON.parse(JSON.stringify(s));
const pick = (s: any, label: RegExp) => { const i = s.pending.e.c.findIndex((o: any) => label.test(o.l)); assert.ok(i >= 0, 'no option ' + label + ' among ' + s.pending.e.c.map((o: any) => o.l).join(' / ')); return answer(s, i); };
/* a company whose full-price renewal is accepted (the customer says yes half the time; find a game where they do) */
function renewedAtFullPrice() {
  for (let seed = 1; seed < 60; seed++) {
    let s: any = co(); s.seed = seed; s.rs = seed;
    s.pending = { k: 'event', e: structuredClone(Owed.OWED.term) };
    const i = s.pending.e.c.findIndex((o: any) => /full price/.test(o.l) && o.odds);
    s = answer(s, i);
    if (s.owed?.length) return s;
  }
  throw new Error('no game in 60 where the customer accepted the full price');
}

test('the rule keeps the price: what was agreed is what the save holds and what the card says', () => {
  assert.deepEqual(Owed.owe(undefined, { months: 24, k: 'term', off: 0 }, 5), [{ at: 29, k: 'term', off: 0 }]);
  assert.deepEqual(Owed.owe(undefined, { months: 24, k: 'term', off: 12 }, 5), [{ at: 29, k: 'term', off: 12 }]);
  assert.match(Owed.card({ at: 1, k: 'term', off: 12 }).text, /at 12% off/);
  assert.match(Owed.card({ at: 1, k: 'term', off: 0 }).text, /at the full price/);
  assert.doesNotMatch(Owed.card({ at: 1, k: 'term', off: 0 }).text, /12%/);
  assert.match(Owed.card({ at: 1, k: 'term' }).text, /at 12% off/, 'a save from before prices were kept: the contract every one began as');
  assert.equal(Owed.due([{ at: 3, k: 'term', off: 0 }], 3).now[0], Owed.OWED.termFull);
});

test('every renewal on either card says what price it is at', () => {
  for (const k of ['term', 'termFull'])
    for (const o of Owed.OWED[k].c) {
      const w = o.owe || o.win?.owe;
      if (!w) continue;
      assert.equal(w.k, 'term', k + ': ' + o.l);
      assert.equal(w.off, /12% off/.test(o.l) ? 12 : 0, k + ': ' + o.l);
    }
});

test('renewed at the full price: two years on the card says the full price, not the old discount', () => {
  let s: any = renewedAtFullPrice();
  assert.equal(s.owed[0].off, 0);
  s = years2(reload(s));
  assert.equal(s.pending?.e?.title, TERM);
  assert.match(s.pending.e.text, /renewed for two years at the full price/);
  assert.doesNotMatch(JSON.stringify(s.pending.e), /signed for two years at 12% off|the same 12% off/);
});

test('three renewals in a row, saved and reloaded between each: every card starts from the last price agreed', () => {
  let s: any = renewedAtFullPrice(); // 12% off → full price
  s = years2(reload(s));
  assert.match(s.pending.e.text, /at the full price/);
  s = pick(s, /^Two more years at the full price$/); // full price → full price
  assert.deepEqual(s.owed.map((w: any) => w.off), [0]);
  s = years2(reload(s));
  assert.match(s.pending.e.text, /at the full price/);
  s = pick(s, /12% off/); // full price → 12% off
  assert.deepEqual(s.owed.map((w: any) => w.off), [12]);
  s = years2(reload(s));
  assert.match(s.pending.e.text, /signed for two years at 12% off/);
  s = pick(s, /the same 12% off/); // 12% off → 12% off
  assert.deepEqual(s.owed.map((w: any) => w.off), [12]);
  s = years2(reload(s));
  assert.match(s.pending.e.text, /signed for two years at 12% off/);
  s = pick(s, /month to month/); // and it ends
  assert.deepEqual(s.owed, []);
});

test('a save made before prices were kept still has its contract come due, as the 12% contract', () => {
  let s: any = co();
  s.owed = [{ at: s.mi + 1, k: 'term' }];
  s = dueCard(month(reload(s)));
  assert.match(s.pending?.e?.text || '', /at 12% off/);
});

/* The two-year discounts agreed in a message (a big customer deciding on the day, the largest customer asking
   overnight) are contracts too: the game used to take the money and forget the two years. */
test('a contract at another discount, or with another large customer, is the same card in its own words', () => {
  const big15 = Owed.card({ at: 1, k: 'term', off: 15 });
  assert.match(big15.text, /signed for two years at 15% off/);
  assert.equal(big15.title, Owed.OWED.term.title);
  assert.deepEqual(big15.c.map((o: any) => o.l), ['Two more years at the same 15% off', 'Two more years at the full price', 'No contract: month to month at the full price']);
  assert.deepEqual(big15.c[0].owe, { months: 24, k: 'term', off: 15 });
  assert.deepEqual(big15.c[1].win.owe, { months: 24, k: 'term', off: 0 });
  assert.doesNotMatch(JSON.stringify(big15), /12%/);
  const large7 = Owed.card({ at: 1, k: 'term', off: 7, who: 'large' });
  assert.equal(large7.title, 'The two-year contract with a large customer is up');
  assert.match(large7.text, /at 7% off/);
  assert.deepEqual(large7.c[0].owe, { months: 24, k: 'term', off: 7, who: 'large' });
  assert.deepEqual(large7.c[1].win.owe, { months: 24, k: 'term', off: 0, who: 'large' });
  const largeFull = Owed.card({ at: 1, k: 'term', off: 0, who: 'large' });
  assert.match(largeFull.title, /a large customer/);
  assert.match(largeFull.text, /at the full price/);
  assert.deepEqual(largeFull.c[1].owe, { months: 24, k: 'term', off: 12, who: 'large' }, 'the discount on offer from the full price is the standard one');
  // the two cards that were there before are untouched
  assert.equal(Owed.card({ at: 1, k: 'term', off: 12 }), Owed.OWED.term);
  assert.equal(Owed.card({ at: 1, k: 'term' }), Owed.OWED.term);
  assert.equal(Owed.card({ at: 1, k: 'term', off: 0 }), Owed.OWED.termFull);
  assert.equal(JSON.stringify(Owed.OWED.term).includes('15%'), false, 'building one card changes no other');
});

test('the largest customer’s overnight discount is a two-year contract: it comes up for renewal at 15% off, across a save', () => {
  const { AWAY } = PeopleCards;
  const away = AWAY.find((a: any) => /discount to renew/.test(a.make({ rival: 'R' }).title))!.make({ rival: 'R' });
  const signed = away.c.find((o: any) => /15% and a longer contract/.test(o.l));
  assert.deepEqual(signed.owe, { months: 24, k: 'term', off: 15 });
  let s: any = co();
  s.inbox = [{ id: 'away-discount', title: away.title, text: away.text, from: 'While you were away', c: away.c, exp: s.mi + 1 }];
  const r = E.act(s, { type: 'msg', id: 'away-discount', i: away.c.indexOf(signed) }, s.ts + 500);
  assert.ok(!r.error, String(r.error));
  s = r.state;
  assert.deepEqual(s.owed, [{ at: s.mi + 24, k: 'term', off: 15 }]);
  s = years2(reload(s));
  assert.equal(s.pending?.e?.title, TERM);
  assert.match(s.pending.e.text, /signed for two years at 15% off/);
  s = pick(s, /the same 15% off/);
  assert.deepEqual(s.owed.map((w: any) => w.off), [15]);
});

test('a big customer won on the day: 15% off, or 7% after a counter, is what its contract says two years on', () => {
  const ctx: any = { mrr: 4e6, users: 5000, reach: 1, money: (n: number) => '₹' + n, cust: 'business customer', rng: () => 0.5 };
  const deal = Live.LIVE.deal(ctx)!;
  assert.deepEqual(deal.c[0].owe, { months: 24, k: 'term', off: 15, who: 'large' });
  assert.deepEqual(deal.c[1].r![0].owe, { months: 24, k: 'term', off: 7, who: 'large' });
  assert.equal(deal.c[1].r![1].owe, undefined, 'they went elsewhere: nothing was signed');
  assert.equal(deal.c[2].owe, undefined);
  // answered from the inbox, as the game shows it (a counter that is accepted)
  let s: any = co();
  const c = deal.c.map((ch: any) => (ch.r ? { l: ch.l, t: ch.t, odds: 1, win: { fx: ch.r[0].fx, t: ch.r[0].t, owe: ch.r[0].owe }, lose: { fx: ch.r[1].fx, t: ch.r[1].t } } : ch));
  s.inbox = [{ id: 'live-deal', title: deal.title, text: deal.d, from: deal.from, c, live: 'deal' }];
  const r = E.act(s, { type: 'msg', id: 'live-deal', i: 1 }, s.ts + 500);
  assert.ok(!r.error, String(r.error));
  s = r.state;
  assert.deepEqual(s.owed, [{ at: s.mi + 24, k: 'term', off: 7, who: 'large' }]);
  s = years2(reload(s));
  assert.equal(s.pending?.e?.title, 'The two-year contract with a large customer is up');
  assert.match(s.pending.e.text, /at 7% off/);
});

test('the game carries a promise from a live decision’s outcome into the message it shows', () => {
  const core = readFileSync(new URL('../lib/engine/core.ts', import.meta.url), 'utf8');
  assert.match(core, /win: \{ fx: ch\.r\[0\]\.fx, t: ch\.r\[0\]\.t, \.\.\.\(ch\.r\[0\]\.owe \? \{ owe: ch\.r\[0\]\.owe \} : \{\}\) \}/);
  assert.equal(core.split('S.owed = Owed.owe(S.owed, r.owe || c.owe, S.mi || 0)').length - 1, 2, 'a card’s answer and a message’s answer both record what is owed');
});
