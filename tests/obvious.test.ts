import test from 'node:test';
import assert from 'node:assert/strict';
import { obvious } from '../lib/game/obvious.ts';

test('a card is flagged when one option takes most of the picks, and not before enough people played it', () => {
  const rows = [
    { ev: 'A process keeps breaking', c: 'Fix it', n: 90 }, { ev: 'A process keeps breaking', c: 'Work around it', n: 10 },
    { ev: 'The buyer asks for priority', c: 'Nights', n: 40 }, { ev: 'The buyer asks for priority', c: 'Cover', n: 35 }, { ev: 'The buyer asks for priority', c: 'Limits', n: 25 },
    { ev: 'Rare card', c: 'A', n: 9 }, { ev: 'Rare card', c: 'B', n: 1 },
  ];
  assert.deepEqual(obvious(rows), [{ ev: 'A process keeps breaking', total: 100, top: 'Fix it', share: 0.9 }]);
  assert.equal(obvious(rows, 5).length, 2);
});
