import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as FM from '../lib/engine/first-mistake.ts';
import * as E from '../lib/engine/core.ts';

const T0 = 1_800_000_000_000;
const SECTORS = (E as any).SECTORS.filter((s: any) => !s.hidden);
const fresh = (sector: string) => E.newGame({ name: 'A', co: 'K', city: 'Pune', sector, year: 2026, seed: 9, now: T0 } as any).state as any;

test('every industry a founder can pick has its own first mistake', () => {
  for (const s of SECTORS) assert.ok(FM.forSector(s.id), `${s.name} has none`);
  assert.equal(FM.CARDS.length, SECTORS.length, 'and there are no cards for industries that do not exist');
  assert.equal(new Set(FM.CARDS.map((c) => c.title)).size, FM.CARDS.length, 'no two share a title');
});

test('it is the first card in the queue, ahead of the general ones', () => {
  for (const s of SECTORS) { const g = fresh(s.id); assert.equal(g.q[0], 'fm_' + s.id, s.id); }
});

test('each one can be put right from a new company’s bank balance, and every answer says what happened', () => {
  for (const c of FM.CARDS) {
    assert.ok(c.learn.length > 40, c.id + ' has a lesson');
    assert.ok(c.c.length === 3, c.id + ' has three answers');
    const price = -(c.c[0].fx?.cash || 0);
    assert.ok(price >= 0 && price <= 150_000, c.id + ' can be fixed for 15% of the opening cash or less');
    for (const o of c.c) {
      if (o.odds) { assert.ok(o.win?.t && o.lose?.t, c.id); assert.ok(o.odds >= 0.3 && o.odds <= 0.7); }
      else assert.ok(o.t && o.fx, c.id + ': ' + o.l);
      for (const fx of [o.fx, o.win?.fx, o.lose?.fx]) if (fx?.usersPct) assert.ok(fx.usersPct >= -12, c.id + ' never takes more than an eighth of the customers');
    }
    // pushing it back on the customer is never free
    const last = c.c[2].fx || c.c[2].lose!.fx; assert.ok((last.usersPct || 0) < 0 || (last.hype || 0) < 0, c.id);
  }
});

test('a founder could name the industry from the card alone: no card borrows another’s words', () => {
  const words: Record<string, RegExp> = { qcom: /dark store/, upi: /payments? failed/, saas: /support tickets/, health: /doctor/, edtech: /mock test/, food: /lunch/, ev: /scooters?/, skincare: /serum/, chips: /cartons/, coffee: /roast/, shoes: /size 8/, razor: /blades/, logistics: /parcels/, agri: /tomatoes/, prop: /flat/, solar: /roof/, aiglobal: /AI agent/, insure: /claim/, gaming: /[Ee]pisode/, deeptech: /drone/ };
  for (const c of FM.CARDS) {
    assert.match(c.title + ' ' + c.text, words[c.sec], c.id + ' names its own trade');
    for (const [sec, re] of Object.entries(words)) if (sec !== c.sec) assert.doesNotMatch(c.title + ' ' + c.text, re, `${c.id} reads like ${sec}`);
  }
});

test('the card plays through the engine like any other', () => {
  let s = fresh('ev'), now = T0;
  const act = (a: any) => { const r = E.act(s, a, (now += 5000)); if (!r.error) s = r.state as any; };
  act({ type: 'dismiss' });
  for (let k = 0; k < 8 && s.card !== 'fm_ev'; k++) { if (s.pending) act({ type: 'dismiss' }); act({ type: 'choose', i: 0 }); if (s.pending) act({ type: 'dismiss' }); act({ type: 'next' }); if (s.pending) act({ type: 'dismiss' }); }
  assert.equal(s.card, 'fm_ev', 'it comes up within the first cards');
  const cash0 = s.cash;
  act({ type: 'choose', i: 0 });
  assert.ok(s.cash < cash0, 'putting it right costs money');
  assert.ok(s.used.includes('fm_ev'), 'and it does not come back');
});
