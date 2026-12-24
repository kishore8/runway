// An echo of an old decision names the decision in its title, and the rules that space echoes out still know it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CALLBACKS, short } from '../lib/engine/callbacks.ts';
import { rare, shape } from '../lib/engine/mind/usual.ts';
import { familyOf } from '../lib/engine/mind/habitual.ts';

const ctx = (quote: string) => ({ quote, when: 'March 2029', co: 'Marigold Pay', rival: 'Lapaak', offer: 120000, money: (n: number) => '₹' + n, U: 'users' });
const title = (k: keyof typeof CALLBACKS, q: string) => CALLBACKS[k].make(ctx(q) as any).title;

test('two echoes of different days have different titles', () => {
  for (const k of ['fan', 'lost', 'proud', 'hurt'] as const) {
    const a = title(k, 'Pay everyone on time'), b = title(k, 'Cut the bonus this year');
    assert.notEqual(a, b, k);
    assert.ok(a.includes('“Pay everyone on time”'), `${k}: ${a}`);
  }
});
test('a long choice is cut short, with its end marked', () => {
  const q = 'Promise a full leadership team within six months and say so in public';
  assert.equal(short(q).length, 37);
  assert.ok(short(q).endsWith('…') && title('proud', q).length < 70);
  assert.equal(short('Short one'), 'Short one');
});
test('echoes are still spaced years apart, and are one matter to the team whatever they quote', () => {
  assert.equal(rare(title('proud', 'A')), 40);
  assert.equal(rare(title('hurt', 'A')), 36);
  assert.equal(rare(title('lost', 'A')), 40);
  assert.equal(rare('The customers you lost are still out there'), 40, 'a message filed before this change');
  assert.equal(shape(title('proud', 'Pay everyone on time')), shape(title('proud', 'Cut the bonus')));
});
test('a returning customer is still the same family, old wording or new', () => {
  assert.equal(familyOf(title('fan', 'Take the meeting yourself')), 'fan');
  assert.equal(familyOf('A customer you won is back, with a bigger company'), 'fan');
});
