// Customers you can look at (lib/client/customers-here.ts): the key customers by name, and the customers who have a
// problem now, in the building where they are looked after.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as E from '../lib/engine/core.ts';
import '../lib/engine/content.ts';
import { Action } from '../lib/game/action-schema.ts';
import { LAUNCHES } from '../lib/engine/accounts.ts';
import { TRADES } from '../lib/engine/fortnight-trades.ts';
import { customersHere, howLong, troubleHere } from '../lib/client/customers-here.ts';
import { SLOT } from '../lib/engine/systems/fortnight.ts';
import * as F from '../lib/engine/fortnight.ts';
const X = E as any, T0 = 1_800_000_000_000;
const kit = { esc: (s: any) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!), money: (n: number) => '₹' + n };

function company(sector = 'upi') {
  const g: any = { now: T0 };
  g.s = E.newGame({ name: 'K', co: 'Roast', sector, city: 'Hyderabad', year: 2026, seed: 7, now: T0, country: 'in', demo: true, lvl: 3 } as any).state;
  g.s.pending = null; g.s.staff = { eng: 3, sup: 2, rep: 3, ops: 1 };
  g.wait = (sec: number) => { for (let left = sec; left > 0; left -= 3) { g.s.cash = Math.max(g.s.cash, 5e7); g.now += 3000; g.s = E.advance(g.s, g.now, 'live').state; g.s.pending = null; g.s.inbox = []; } };
  g.act = (a: any) => { const r = E.act(g.s, Action.parse({ type: 'fortnight', ...a, rev: g.s.fn?.cur?.rev }), g.now); g.s = r.state; g.s.pending = null; return r.error; };
  g.see = (k: string) => { X.bindView(g.s); return X[k](); };
  for (let i = 0; i < 400 && !g.s.fn?.cur; i++) g.wait(3);
  assert.equal(g.s.fn.cur.st, 'plan');
  return g;
}

test('each key customer opens to what they are worth, how they feel, what they want and when their contract comes up', () => {
  const g = company(), want = LAUNCHES.fintech[0];
  g.s.accts = [
    { id: 'a1', n: 'Rao <Bank>', share: 0.08, sat: 31, since: g.s.mi - 26, asked: 0, warn: 1, want: want.id, care: 'support', why: 'their tickets wait days for a reply', deals: 2, last: 'cut', notices: 1 },
    { id: 'a2', n: 'Nair Traders', share: 0.05, sat: 80, since: g.s.mi - 12, asked: 0, warn: 0, want: null, care: 'price', why: '', until: g.s.mi + 30, px: 1, deals: 1, last: 'flat' },
  ];
  const before = JSON.stringify(g.s), list = g.see('accountsInfo'), h = customersHere(list, kit);
  assert.equal(JSON.stringify(g.s), before, 'looking changes nothing');
  assert.equal(h.match(/<details>/g)!.length, 2);
  assert.ok(h.includes('<b>Rao &lt;Bank&gt;</b>')); assert.ok(h.includes('<span class="bad">satisfaction 31</span>')); assert.ok(h.includes('<span class="good">satisfaction 80</span>'));
  for (const t of ['<dt>Why they are unhappy</dt><dd>Their tickets wait days for a reply.</dd>', '<dd>How fast somebody answers</dd>', `<dt>What they have asked for</dt><dd>${want.ask[0].toUpperCase() + want.ask.slice(1)}.</dd>`, '2 years and 2 months. About 8% of what you earn.', 'Comes up in 10 months. Last time: They stayed because you matched a rival’s price.', 'They have given notice once.'])
    assert.ok(h.includes(t), t);
  // the second signed for longer: the anniversaries inside the term are not when it comes up
  assert.equal(list[1].due, 36); assert.ok(h.includes('Comes up in 3 years. Until then they pay the price they signed at. Last time: The price was held for them.')); assert.ok(h.includes('<dd>Nothing in particular, good or bad.</dd>'));
  assert.equal(h.match(/What they have asked for/g)!.length, 1); assert.equal(h.match(/given notice/g)!.length, 1);
});
test('the month it says is the month the contract really comes up', () => {
  for (const [since, until] of [[3, 0], [0, 0], [5, 40], [12, 24]]) {
    const g = company(), mi = g.s.mi; g.s.accts = [{ id: 'a1', n: 'A', share: 0.05, sat: 60, since: mi - since, until: until ? mi - since + until : undefined, asked: -99, care: 'ops' }];
    const due = g.see('accountsInfo')[0].due, a = g.s.accts[0];
    const comes = (m: number) => m - a.since > 0 && (m - a.since) % 12 === 0 && !(a.until > m); // accountsStep's own rule
    let k = 1; while (!comes(mi + k)) k++;
    assert.equal(due, k, `since ${since}, until ${until}`);
  }
});
test('how long, in words', () => { assert.deepEqual([1, 5, 12, 13, 24, 30].map(howLong), ['1 month', '5 months', '1 year', '1 year and 1 month', '2 years', '2 years and 6 months']); });

test('customers with a problem: the symptom first, what they said only once they have been asked, and nothing after it is fixed', () => {
  const g = company(), t = TRADES.upi, see = () => g.see('customerTrouble');
  let x = see(), h = troubleHere(x, kit);
  assert.equal(x.heard, null); assert.equal(x.open, g.s.fn.cur.open); assert.ok(!JSON.stringify(x).includes(t.found), 'what nobody has found out is not in what the screen is given');
  assert.ok(h.includes('<small>Merchants with a problem</small>')); assert.ok(h.includes('complaints open. Nobody has asked them why yet.')); assert.ok(h.includes(t.symptom)); assert.ok(!h.includes('“'));
  const call = g.see('fortnightInfo').cur.actions.find((a: any) => a.id === 'call-customers');
  assert.equal(g.act({ do: 'add', a: 'call-customers', s: call.slots[0] }), undefined); assert.equal(g.act({ do: 'begin' }), undefined);
  for (let i = 0; i < 60 && !g.s.fn.cur.hold; i++) g.wait(3);
  assert.ok(g.s.fn.cur.hold); assert.equal(see().heard, null, 'it is read on the calendar page first');
  assert.equal(g.act({ do: 'go' }), undefined);
  x = see(); assert.equal(x.heard.text, t.found); h = troubleHere(x, kit); assert.ok(h.includes('The cause is known, and it is still there.')); assert.ok(h.includes('“' + kit.esc(t.found) + '”'));
  g.wait(F.SLOTS * SLOT + 3); assert.equal(g.s.fn.cur, undefined);
  x = see(); assert.equal(x.open, g.s.fn.before.open, 'between fortnights, the queue that was left'); assert.equal(x.heard.text, t.found);
  assert.ok(troubleHere({ ...x, pilot: true }, kit).includes('fixed for some of them'));
  g.s.fn.before.built = ['fix']; assert.equal(see(), null);
  // the next problem has begun and nobody has been told: nothing is said
  g.s.fn.before = { open: 9, cause: 1, built: [], known: [] }; assert.equal(see(), null);
  assert.equal(troubleHere(null, kit), ''); assert.equal(customersHere([], kit), '');
});
test('neither list says what to do', () => {
  const g = company(); g.s.accts = [{ id: 'a1', n: 'A', share: 0.05, sat: 20, since: 0, asked: 0, care: 'ops', why: 'things keep breaking', notices: 2 }];
  assert.doesNotMatch(customersHere(g.see('accountsInfo'), kit) + troubleHere(g.see('customerTrouble'), kit), /\b(should|visit them|call them|fix it|recommended|best)\b/i);
});
test('the lists are in the building: the key customers in the sales office, the problem where the calls are made', () => {
  const ui = readFileSync(new URL('../lib/client/game-ui.ts', import.meta.url), 'utf8');
  assert.ok(ui.includes("return customersHere(E.accountsInfo(), { esc, money });")); assert.ok(ui.includes('${troubleAt(b)}${fortnightAt(b)}'));
  assert.match(ui, /fnHomeOf\('call-customers', here, E\.worksInfo\(\)\?\.i\)\?\.i === b\.i/);
});
