import test from 'node:test';
import assert from 'node:assert/strict';
import '../lib/engine/content.ts';
import * as Core from '../lib/engine/core.ts';
import * as Way from '../lib/engine/second-chance.ts';
import { play } from './sim.ts';
const E = Core as any, money = (v: number) => '₹' + v;

const team = (over = {}) => Way.teamCard({ who: 'Kavya', month: 5e5, cash: 5e7, board: true, money, ...over });
const board = (over = {}) => Way.boardCard({ who: 'Meera', fall: 58, cash: 5e7, money, ...over });
/** A campus company, some way into its life. */
const company = () => {
  const r: any = play(4242, 'diligent', 'saas', 'Bengaluru', 2026, 'in', undefined, { maxMi: 30 });
  const s = structuredClone(r.state);
  assert.equal(s.phase, 'hq');
  return Object.assign(s, { pending: null, endQ: [] });
};

test('every way back costs something, and one of them costs no money', () => {
  for (const card of [team(), team({ board: false }), board()]) {
    for (const c of card.c) {
      const worst = [c.fx, c.win?.fx, c.lose?.fx].filter(Boolean) as Record<string, number>[];
      const costs = worst.some((f) => Object.values(f).some((v) => v < 0)) || (c.board || 0) < 0 || !!c.levB || !!c.con?.length;
      assert.ok(costs, `"${c.l}" is free`);
    }
    assert.ok(card.c.some((c) => !c.fx?.cash && !c.lose?.fx?.cash), 'a company with no cash has nothing to pick');
  }
});
test('the bill is never more than the bank can bear', () => {
  assert.ok(-team({ cash: 1e5, month: 9e6 }).c[1].fx!.cash <= 4e4);
  assert.ok(-board({ cash: 1e8 }).c[0].fx!.cash <= 2e7);
});
test('a founder with no board is not told to ask one', () => {
  assert.doesNotMatch(JSON.stringify(team({ board: false })), /board/);
});
test('what an answer to the board does: the price, the patience and the seat', () => {
  const s = Object.assign(company(), { listed: true, px: 40, ipoPx: 100, shares: 1e6, weak: 1, boardSeats: 1, pxHist: [100, 40], own: 20, qn: 5, mood: 0, nextMkt: 1e12, qtrAt: 1e12, qtrBase: 1e6, guide: 0.06 });
  const pickOf = (i: number) => {
    const at = structuredClone(s);
    at.pending = { k: 'event', e: board({ cash: Math.max(1e7, at.cash) }) };
    return (E.act(at, { type: 'ev', i }, at.ts + 1000) as any).state;
  };
  assert.ok(pickOf(0).px > 45, 'buying back shares lifts the price');
  const seat = pickOf(1);
  assert.equal(seat.boardSeats, 2);
  assert.equal(seat.weak, -2, 'two more quarters');
  const lean = pickOf(2);
  assert.ok(lean.px > 40 && lean.weak === -1);
});
