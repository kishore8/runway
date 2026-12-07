// Fresh engine, stage F2: fundraising, dilution, exits, and the balance target.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../../lib/engine2/game/api.ts';
import { play, type Style } from './sim.ts';

const company = () => { let s: any = G.newGame({ name: 'A', co: 'Acme', city: 'Pune', sector: 'saas', seed: 11 }); s = G.act(s, { type: 'register' }).state; return s; };

test('raising: investors reply over the next months, a yes is a term sheet', () => {
  let s = company(); s.launched = true; s.product.quality = 80; s.market.users = 600; s.market.hype = 60;
  s.books = [1, 2, 3, 4].map((i) => ({ mi: i, revenue: 300_000 * 1.15 ** i } as any));
  s = G.act(s, { type: 'raise' }).state;
  assert.equal(G.act(s, { type: 'raise' }).error, 'you are already raising');
  for (let i = 0; i < 3; i++) { if (s.pending) s = G.act(s, { type: 'decide', i: 0 }).state; s = G.month(s).state; }
  const f = G.fundingOf(s);
  assert.equal(f.ask, null, 'everyone has replied');
  assert.ok(f.offers.length >= 1, 'a strong angel pitch gets at least one yes');
});

test('accepting dilutes the founder and adds cash; seed adds the employee pool', () => {
  let s = company(); const f = G.fundingOf(s);
  f.offers = [{ id: 1, who: 'x', round: 'Angel round', amount: 5_000_000, post: 50_000_000, until: 9 }];
  const cash = s.cash; s = G.act(s, { type: 'accept', id: 1 }).state;
  const g = G.fundingOf(s);
  assert.equal(s.cash, cash + 5_000_000);
  assert.ok(Math.abs(g.stake - 0.9) < 1e-9);
  g.offers = [{ id: 2, who: 'y', round: 'Seed round', amount: 50_000_000, post: 250_000_000, until: 9 }];
  s = G.act(s, { type: 'accept', id: 2 }).state;
  const h = G.fundingOf(s);
  assert.equal(h.esop, 0.1);
  assert.ok(Math.abs(h.stake - 0.9 * 0.9 * 0.8) < 1e-9);
  assert.equal(h.raised, 55_000_000);
});

test('selling pays investors back first, then the founder by stake', () => {
  let s = company(); const f = G.fundingOf(s);
  f.stake = 0.5; f.raised = 100_000_000; f.acq = { id: 9, who: 'a listed Indian company', round: 'acquisition', amount: 0, post: 500_000_000, until: 99 };
  s = G.act(s, { type: 'sell' }).state;
  assert.equal(s.end!.kind, 'acq');
  assert.equal(s.end!.payout, 200_000_000);
});

test('listing needs scale and a profit record', () => {
  const s = company();
  assert.match(G.act(s, { type: 'list' }).error!, /yearly revenue/);
});

test('balance: about 10% of games are real wins, and careful play beats lazy and reckless', () => {
  const styles: Style[] = ['careful', 'lazy', 'risky'], sect = ['saas', 'fintech', 'market', 'd2c', 'edtech', 'health'] as const;
  const won: Record<string, number> = { careful: 0, lazy: 0, risky: 0 }; let n = 0, w = 0;
  for (let i = 0; i < 120; i++) {
    const st = styles[i % 3], s = play(1000 + i, st, sect[i % 6]);
    const win = s.end?.kind === 'ipo' || (s.end?.kind === 'acq' && (s.end.payout || 0) > 0);
    n++; if (win) { w++; won[st]++; }
  }
  const rate = w / n;
  assert.ok(rate >= 0.05 && rate <= 0.16, `win rate ${(rate * 100).toFixed(1)}%`);
  assert.ok(won.careful > won.risky && won.careful > won.lazy, JSON.stringify(won));
});
