/* No option is free, no real effect is hidden, and what the card shows is what the player pays (lib/engine/tradeoffs.ts). */
import test from 'node:test';
import assert from 'node:assert/strict';
import * as TO from '../lib/engine/tradeoffs.ts';
const E: any = await import('../lib/engine/core.ts');
const NOW = 1_800_000_000_000;

const calm: TO.Where = { hq: true, users: 5000, runway: 14, morale: 70, hype: 40, growth: 9, support: 1, full: 0.5, rival: 0.2, rivalName: 'Zipto' };
const rs = (n: number) => '₹' + n;

test('an option that only helps gets a price; one that already costs something is left alone', () => {
  for (const fx of [{ morale: 5 }, { hype: 8 }, { usersPct: 4 }, { cash: 9e5 }, { morale: 3, hype: 3 }, { morale: 4, hype: 6, usersPct: 3 }, { opsPct: -3 }]) {
    const p = TO.priceOf(fx as any, calm);
    assert.ok(p && Object.values(p.fx).every((v) => v < 0) && p.why, JSON.stringify(fx));
  }
  for (const fx of [{ morale: 5, hype: -1 }, { cash: -1, hype: 8 }, { layoff: 10, cashPct: 5 }, { usersPct: 3, opsPct: 2 }, {}, null]) assert.equal(TO.priceOf(fx as any, calm), null, JSON.stringify(fx));
});

test('the same option costs different companies different things', () => {
  const why = (o: Partial<TO.Where>, fx: any = { morale: 5 }) => TO.priceOf(fx, { ...calm, ...o })!;
  assert.match(why({ runway: 2.1 }).why, /2\.1 months of cash/);
  assert.match(why({ rival: 0.7 }).why, /Zipto/);
  assert.match(why({ growth: 0 }).why, /sales are already slow/);
  assert.ok(why({ runway: 2 }).fx.hype < why({}).fx.hype, 'holding back hurts more when cash is short');
  const push = { usersPct: 5 };
  assert.match(why({ support: 0.4 }, push).why, /support/);
  assert.ok(why({ support: 0.4 }, push).fx.morale < why({}, push).fx.morale, 'more customers hurt more when support is behind');
});

test('effects outside fx are put into words, good and bad', () => {
  const s = TO.sides({ price: [1, 0.8], promise: 'a raise', trust: -15, person: 'Asha', acct: { n: 'Rao Mart', share: 0.1 } }, rs);
  assert.ok(s.ups.includes('easier to win customers') && s.ups.includes('Rao Mart pays you more'));
  assert.ok(s.downs.includes('less money from every sale') && s.downs.includes('a promise to keep: a raise') && s.downs.includes('Asha trusts you much less') && s.downs.includes('you depend more on Rao Mart'));
  assert.deepEqual(TO.sides({}, rs), { ups: [], downs: [] });
});

function campus(o: any = {}) {
  const s: any = E.newGame({ name: 'A', co: 'K', city: 'Pune', sector: 'saas', year: 2026, seed: 9, now: NOW, demo: true } as any).state;
  Object.assign(s, { phase: 'hq', pending: null, cash: 20_000_000, users: 800, hype: 40, morale: 60 }, o);
  E.bindView(s);
  return s;
}

test('what the card shows is what the player pays', () => {
  const c = { l: 'Turn it down', fx: { morale: 6 }, t: 'Done.' };
  const s = campus({ pending: { k: 'event', e: { title: 'An offer', text: '', c: [c, { l: 'Take it', fx: { cash: 1e5, morale: -5 }, t: '' }] } } });
  const p = E.choicePreview(c);
  assert.ok(p.ups.some((x: string) => /^team morale/.test(x)) && p.downs.some((x: string) => /^hype/.test(x)) && p.price);
  const r = E.act(s, { type: 'ev', i: 0 }, NOW).state;
  /* the result's own numbers: badges unlocked by the same tap add hype of their own */
  assert.ok(r.pending.r.fx.morale > 0 && r.pending.r.fx.hype < 0, JSON.stringify(r.pending.r.fx));
  assert.match(r.pending.r.luck, /It had a price/);
});

test('a price change, a bet with nothing at stake and an ending all say what they do', () => {
  campus();
  assert.ok(E.choicePreview({ l: 'Cut the price', lev: { price: 0.8 } }).downs.includes('less money from every sale'));
  const bet = E.choicePreview({ l: 'Try it', odds: 0.5, win: { fx: { hype: 5 }, t: '' }, lose: { t: '' } });
  assert.ok(bet.downs.length && bet.price, 'losing costs something');
  assert.match(E.decisionAdvice({ l: 'Close', shut: 1 }), /game ends/);
});
