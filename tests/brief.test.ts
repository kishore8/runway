import test from 'node:test';
import assert from 'node:assert/strict';
import { splitLead, hireBrief } from '../lib/client/brief.ts';

test('the first sentence is the lead, the rest is kept whole', () => {
  assert.deepEqual(splitLead('+33% Sales Office output each. Shelf space in stores is hard to win and easy to lose.'), [
    '+33% Sales Office output each.',
    'Shelf space in stores is hard to win and easy to lose.',
  ]);
  assert.deepEqual(splitLead('One thing. Two things. Three things.'), ['One thing.', 'Two things. Three things.']);
  assert.deepEqual(splitLead('Just the one sentence.'), ['Just the one sentence.', '']);
  assert.deepEqual(splitLead('No full stop at all'), ['No full stop at all', '']);
  assert.deepEqual(splitLead(''), ['', '']);
});

test('a full stop inside an amount does not end the sentence', () => {
  assert.deepEqual(splitLead('Costs ₹1.5L a month and lifts output 2.5x. Worth it once you have 3 shops.'), [
    'Costs ₹1.5L a month and lifts output 2.5x.',
    'Worth it once you have 3 shops.',
  ]);
  assert.deepEqual(splitLead('Saves ₹80.5k. ₹20k of it in month one.'), ['Saves ₹80.5k.', '₹20k of it in month one.']);
});

test('nothing is lost: what is shown and what is folded add up to the description', () => {
  for (const d of ['A. B. C.', 'Only one.', '+12% retention each. Customers who get an answer stay.', '']) {
    for (const reason of [true, false]) {
      const b = hireBrief(d, reason);
      assert.equal([b.shown, b.folded].filter(Boolean).join(' '), d);
    }
  }
});

test('a card that already gives its reason folds the whole description; one without shows what the role does', () => {
  const d = '+33% Sales Office output each. Shelf space in stores is hard to win and easy to lose.';
  assert.deepEqual(hireBrief(d, true), { shown: '', folded: d });
  assert.deepEqual(hireBrief(d, false), {
    shown: '+33% Sales Office output each.',
    folded: 'Shelf space in stores is hard to win and easy to lose.',
  });
});
