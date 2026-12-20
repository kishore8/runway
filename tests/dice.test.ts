import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';

const X = E as any, T0 = 1_800_000_000_000;
const game = (seed = 9) => { const s: any = E.newGame({ name: 'A', co: 'K', city: 'Pune', sector: 'saas', year: 2026, seed, now: T0 } as any).state; E.bindView(s); return s; };

test('a named stream never moves the shared dice, or another stream', () => {
  const s = game(), seed0 = s.seed;
  const a = [X.diceRoll('board'), X.diceRoll('board'), X.diceRoll('board')];
  assert.equal(s.seed, seed0, 'the shared stream did not move');
  const s2 = game(); X.diceRoll('listing'); X.diceRoll('listing');
  assert.deepEqual([X.diceRoll('board'), X.diceRoll('board'), X.diceRoll('board')], a, 'drawing from one stream leaves the other where it was');
  assert.equal(s2.seed, seed0);
});

test('streams differ from each other and between games, and repeat for the same game', () => {
  game(9); const b = X.diceRoll('board'), l = X.diceRoll('listing');
  assert.notEqual(b, l);
  game(9); assert.equal(X.diceRoll('board'), b, 'same game, same roll');
  game(10); assert.notEqual(X.diceRoll('board'), b, 'another game, another roll');
});

test('rolls are spread evenly between 0 and 1', () => {
  game(3); let sum = 0, lo = 1, hi = 0; const N = 4000;
  for (let i = 0; i < N; i++) { const v = X.diceRoll('spread'); sum += v; lo = Math.min(lo, v); hi = Math.max(hi, v); assert.ok(v >= 0 && v < 1); }
  assert.ok(Math.abs(sum / N - 0.5) < 0.02); assert.ok(lo < 0.01 && hi > 0.99);
});

test('the position of each stream is saved with the game', () => {
  const s = game(); X.diceRoll('board');
  const copy = JSON.parse(JSON.stringify(s)); const next = X.diceRoll('board');
  E.bindView(copy); assert.equal(X.diceRoll('board'), next, 'a reloaded game continues the stream where it left off');
});

test('the streams never reach the browser, any more than the seed does', () => {
  const s = game(); X.diceRoll('board'); X.diceRoll('listing');
  assert.ok(s.dice, 'the server keeps their positions');
  const pub: any = E.publicState(s);
  assert.equal(pub.seed, undefined); assert.equal(pub.dice, undefined);
  assert.equal(JSON.stringify(pub).includes(String(s.dice.board)), false);
});
