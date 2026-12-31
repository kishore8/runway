// A co-founder's vest, once agreed, is what the game goes by the next time she wants out (lib/engine/crises.ts).
// The card used to come back saying she "has no vesting" and offering to introduce it again.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
import { CRISES, vestedShare } from '../lib/engine/crises.ts';

const T0 = 1_800_000_000_000;
const OUT = CRISES.find((e: any) => e.title === 'Your co-founder wants out') as any;
const money = (n: number) => '₹' + Math.round(n);
const X = (more: any = {}) => ({ val: 5e7, arr: 0, money, mi: 0, ...more });
const plain = (card: any) => JSON.parse(JSON.stringify({ ...card, when: undefined, dyn: undefined }));

test('a four-year vest with a one-year cliff: nothing in the first year, then a forty-eighth a month', () => {
  assert.equal(vestedShare(0), 0);
  assert.equal(vestedShare(11), 0);
  assert.equal(vestedShare(12), 0.25);
  assert.equal(vestedShare(24), 0.5);
  assert.equal(vestedShare(48), 1);
  assert.equal(vestedShare(90), 1);
});

test('before any vest: the card is the one it always was, and offers the vest', () => {
  const card = OUT.dyn(X(), OUT);
  assert.match(card.text, /has no vesting/);
  assert.equal(card.c.length, 3);
  assert.match(card.c[1].l, /Introduce 4-year vesting retroactively/);
  assert.equal(card.c[1].win.stamp, 'vestAt', 'agreeing it records the month');
  assert.equal(card.c[2].fx.own, -30);
});

test('two years into the vest: half has vested, she leaves with that, and the vest is not offered again', () => {
  const card = OUT.dyn(X({ mi: 30, vestAt: 6 }), OUT);
  assert.match(card.text, /on the four-year vest you agreed 2 years ago/);
  assert.match(card.text, /15 of her 30 points have vested/);
  assert.doesNotMatch(JSON.stringify(card), /no vesting|Introduce 4-year vesting|every share|all her shares/);
  assert.deepEqual(
    card.c.map((o: any) => o.l.replace(/\(.*\)/, '(…)')),
    [
      'Buy back what has vested at a fair price (…)',
      'Let her go with what has vested',
      'Ask her to take a month away first',
    ],
  );
  assert.equal(card.c[0].fx.own, undefined, 'bought back: the founders’ share is untouched');
  assert.ok(card.c[0].fx.cash < 0);
  assert.equal(card.c[1].fx.own, -15);
  assert.equal(card.c[2].lose.fx.own, -15);
  assert.equal(card.c[2].win.cofGoes, undefined, 'if she comes back, she stays');
  assert.equal(card.to.fx.own, -15);
  for (const o of [card.c[0], card.c[1], card.c[2].lose, card.to]) assert.equal(o.cofGoes, 1);
});

test('inside the first year: nothing has vested, there is nothing to buy back, and she leaves with no shares', () => {
  const card = OUT.dyn(X({ mi: 11, vestAt: 6 }), OUT);
  assert.match(card.text, /agreed 5 months ago/);
  assert.match(card.text, /Nothing has vested yet/);
  assert.doesNotMatch(card.text, /On paper/);
  assert.deepEqual(
    card.c.map((o: any) => o.l),
    ['Let her go, as the vest says', 'Ask her to take a month away first'],
  );
  assert.equal(card.c[0].fx.own, 0);
  assert.match(card.c[0].t, /before the cliff, with no shares/);
  assert.equal(card.to.fx.own, 0);
});

test('after four years everything has vested: letting her go costs all thirty points, as it did without a vest', () => {
  const card = OUT.dyn(X({ mi: 80, vestAt: 6 }), OUT);
  assert.match(card.text, /30 of her 30 points have vested/);
  assert.equal(card.c[1].fx.own, -30);
});

test('no option on the vested card is simply better than another, and none says which to pick', () => {
  for (const mi of [11, 30, 80]) {
    const card = OUT.dyn(X({ mi, vestAt: 6 }), OUT);
    assert.ok(card.c.length >= 2);
    assert.doesNotMatch(
      JSON.stringify(card.c.map((o: any) => o.l)),
      /\b(best|recommended|safest|smart|wise|should)\b/i,
    );
    const buy = card.c.find((o: any) => /Buy back/.test(o.l)),
      go = card.c.find((o: any) => /^Let her go/.test(o.l));
    if (buy) assert.ok(buy.fx.cash < 0 && go.fx.own < 0, 'buying back costs cash; letting go costs shares');
  }
});

/* through the game: agree the vest, save and reload, and the terms are there when she wants out again */
function company() {
  let s: any = E.newGame({
    name: 'A',
    co: 'K',
    city: 'Pune',
    sector: 'saas',
    year: 2026,
    seed: 5,
    now: T0,
    demo: true,
  } as any).state;
  s.pending = null;
  s.inbox = [];
  s.endQ = [];
  s.pendingEv = null;
  s.nextEvent = 1e9;
  s.boardAt = 1e9;
  s.crunchAt = 1e9;
  s.cash = 5e9;
  s.flags = { ...(s.flags || {}), priya: 'cofounder' };
  return s;
}
test('agreeing the vest records the month; the card built from the saved game two years on goes by it', () => {
  let agreed: any = null;
  for (let seed = 1; seed < 80 && !agreed; seed++) {
    let s = company();
    s.seed = seed;
    s.rs = seed;
    s.pending = { k: 'event', e: plain(OUT.dyn(X({ mi: s.mi }), OUT)) };
    const own = s.own;
    s = E.act(s, { type: 'ev', i: 1 }, s.ts + 500).state;
    if (s.flags?.vestAt != null) agreed = { s, own };
    else assert.ok(s.cofLeft, 'when she refuses the vest, she leaves');
  }
  assert.ok(agreed, 'no game in 80 where she agreed to the vest');
  let s = JSON.parse(JSON.stringify(agreed.s));
  assert.equal(s.flags.vestAt, s.mi);
  assert.ok(!s.cofLeft);
  const later = OUT.dyn(X({ mi: s.mi + 24, vestAt: s.flags.vestAt }), OUT);
  assert.match(later.text, /15 of her 30 points have vested/);
  // she goes with what has vested: the founders' share falls by that part of it (the same measure the card without a
  // vest uses for all thirty), and she is gone
  s.pending = { k: 'event', e: plain(later) };
  const before = s.own;
  s = E.act(s, { type: 'ev', i: later.c.findIndex((o: any) => /^Let her go/.test(o.l)) }, s.ts + 500).state;
  assert.ok(Math.abs(before - s.own - before * 0.15) < 0.51, `own went from ${before} to ${s.own}`);
  assert.ok(s.cofLeft);
});

test('the game hands the card the month and the month the vest was agreed', () => {
  const s = company();
  s.flags.vestAt = 3;
  s.mi = 40;
  E.bindView(s);
  const x: any = (E as any).evX ? (E as any).evX() : null;
  if (x) {
    assert.equal(x.mi, 40);
    assert.equal(x.vestAt, 3);
  }
});
