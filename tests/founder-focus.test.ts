import test from 'node:test';
import assert from 'node:assert/strict';
import { founderFocus, cashReview, filingQueue, quickFiling, handOver } from '../lib/client/founder-focus.ts';

const base = { mi: 10, clim: true, morale: 55 };
const need = { say: 'Almost full', why: 'You are at 97% of capacity.' };
const person = { id: 'p1', n: 'Chirag', pr: { due: 11, what: 'the lead on our next launch' } };
const msg = { pid: 'p1', prDue: 1, exp: 13, c: [{}] };
test('healthy campus uses the actual need, and has no invented problem when healthy', () => {
  assert.equal(founderFocus(base, 99), null);
  assert.equal(founderFocus(base, 6, need)?.title, need.say);
  assert.equal(founderFocus(base, 3, need)?.page, 'depts');
  assert.equal(founderFocus(base, 2.99, need)?.action, 'fin');
});
test('burnout follows the sustained low morale counter and clears on recovery', () => {
  const low = { ...base, morale: 12, lowM: 8 };
  assert.match(founderFocus(low, 5, need)!.detail, /1 more month,/);
  assert.equal(founderFocus(low, 0.9, need)?.action, 'fin');
  assert.equal(founderFocus({ ...low, morale: 13 }, 6), null);
  assert.equal(founderFocus({ ...low, clim: false }, 6), null);
  assert.equal(founderFocus({ ...low, lowM: 0 }, 6), null);
});
test('a promise points to people before it is due and to the inbox only with a live decision', () => {
  const s = { ...base, ppl: [person] };
  assert.equal(founderFocus(s, 6)?.page, 'people');
  assert.equal(founderFocus({ ...s, mi: 9 }, 6), null);
  const due = { ...s, mi: 11, inbox: [msg] };
  assert.equal(founderFocus(due, 6)?.action, 'inbox');
  assert.match(founderFocus(due, 6)!.title, /Chirag/);
  for (const change of [{ ans: 0 }, { res: true }, { exp: 10 }, { prDue: 0 }, { pid: 'elsewhere' }])
    assert.equal(founderFocus({ ...due, inbox: [{ ...msg, ...change }] }, 6), null);
  assert.equal(founderFocus({ ...due, ppl: [{ ...person, gone: true }] }, 6), null);
});
test('the earliest open promise comes first without reordering the save', () => {
  const s = {
    ...base,
    mi: 11,
    ppl: [person, { ...person, n: 'Meera', id: 'p2' }],
    inbox: [msg, { ...msg, pid: 'p2', exp: 12 }],
  };
  assert.match(founderFocus(s, 5)!.title, /Meera/);
  assert.equal(s.inbox[0].pid, 'p1');
});
test('a zero-budget garage still has an editable plan and no premature funding or sale prompt', () => {
  const review = cashReview(false, false, false);
  assert.match(review.buttons, /data-act="finTab" data-v="plan"/);
  assert.doesNotMatch(review.buttons, /exit|cfoFix|raise/);
  assert.equal(review.note, '');
});
test('reviewing an existing round is only offered when one exists', () => {
  assert.match(cashReview(true, true, false).buttons, /data-act="raise"/);
  assert.doesNotMatch(cashReview(true, false, false).buttons, /data-act="raise"/);
  assert.equal(cashReview(true, false, true).note, '');
});

test('a shared pending prerequisite does not hide independent steps or duplicate inspection notices', () => {
  const list = ['gst', 'post', 'pt', 'se'].map((id) => ({ id }));
  const first = (id: string) => (['gst', 'pt'].includes(id) ? 'incorp' : id);
  const q = filingQueue(list, first, (id) => id === 'incorp', ['se']);
  assert.deepEqual(q, { ready: ['post'], waiting: ['incorp'] });
  assert.deepEqual(filingQueue(list, first, () => false).ready, ['incorp', 'post', 'se']);
});
test('only affordable, ready routine steps can skip the detail screen', () => {
  assert.ok(quickFiling('in', 'bank', 0, 0, true));
  assert.ok(quickFiling('in', 'gst', 2000, 2000, true));
  assert.equal(quickFiling('in', 'gst', 1999, 2000, true), false);
  assert.equal(quickFiling('in', 'gst', 20000, 2000, false), false);
  assert.equal(quickFiling('us', 'gst', 20000, 2000, true), false);
  for (const id of ['incorp', 'annual', 'tm', 'unknown']) assert.equal(quickFiling('in', id, 500000, 0, true), false);
});
test('routine forms go to the CA together, within the bank, and never the ones that need a decision', () => {
  const fee = (id: string) => ({ gst: 2000, se: 3000, pt: 5000 })[id] ?? 0;
  assert.deepEqual(handOver('in', ['gst', 'incorp', 'se', 'pt'], 6000, fee, () => true), { ids: ['gst', 'se'], bill: 5000 });
  assert.equal(handOver('in', ['gst', 'incorp'], 1e6, fee, () => true), null, 'one form is not worth handing over');
  assert.equal(handOver('us', ['gst', 'se'], 1e6, fee, () => true), null);
});

test('the promise reminder points at its own inbox decision', () => {
  assert.equal(founderFocus({ ...base, mi: 11, ppl: [person], inbox: [{ id: 'm1', c: [{}], exp: 12 }, { ...msg, id: 'm4' }] }, 5)?.messageId, 'm4');
});
