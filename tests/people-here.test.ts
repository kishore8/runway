// Who works here: the named people whose job is done in a building, listed inside it (lib/client/people-here.ts).
import test from 'node:test';
import assert from 'node:assert/strict';
import { SHOWN, peopleAt, peopleHere } from '../lib/client/people-here.ts';
import { workplaceOf } from '../lib/client/workplace.ts';
import { storeLive } from '../lib/client/store-screen.ts';

const here = [{ i: 0, t: 'hq', lvl: 3 }, { i: 1, t: 'sales', lvl: 2 }, { i: 2, t: 'farm', lvl: 1 }, { i: 3, t: 'lab', lvl: 2 }, { i: 4, t: 'shield', lvl: 0 }];
const ppl = [
  { id: 'p0', n: 'Aarushi Iyer', role: 'cofounder', trust: 87, tr: 'cofounder' },
  { id: 'p1', n: 'Muskan Tandon', role: 'rep', trust: 100, tr: 'loyal' },
  { id: 'p2', n: 'Uma Rao', role: 'ops', trust: 82, tr: 'steady' },
  { id: 'p3', n: 'Sreya Bose', role: 'eng', trust: 45, tr: 'perfectionist' },
  { id: 'p4', n: 'Rahul Naik', role: 'eng', trust: 90, tr: 'loyal' },
  { id: 'p5', n: 'Gone Person', role: 'eng', trust: 99, tr: 'loyal', gone: 1 },
  { id: 'p6', n: 'Leela Shah', role: 'law', trust: 30, tr: 'restless' },
];
const kit = { esc: (s: any) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'), job: (r: string) => ({ rep: 'Sales rep', ops: 'Operations', eng: 'Engineer', law: 'Lawyer' })[r] || r };
const names = (i: number, works: number | null = 2) => peopleAt(ppl, here, works, i).map((p) => p.n);

test('each named person is listed in the building the walking figures of their job go to, and nowhere else', () => {
  assert.deepEqual(names(1), ['Muskan Tandon']);
  assert.deepEqual(names(2), ['Uma Rao'], 'operations work at the company’s works');
  assert.deepEqual(names(3), ['Rahul Naik', 'Sreya Bose'], 'most trusted first');
  assert.deepEqual(names(0), ['Aarushi Iyer', 'Leela Shah'], 'the co-founder, and a lawyer whose own building is not finished');
  const all = [0, 1, 2, 3, 4].flatMap((i) => names(i));
  assert.equal(all.length, 6, 'everybody who is still here appears once'); assert.ok(!all.includes('Gone Person'));
  for (const p of ppl.filter((x) => !x.gone)) assert.equal(workplaceOf(p.role === 'cofounder' ? 'founder' : p.role, here, 2)!.i, [0, 1, 2, 3].find((i) => names(i).includes(p.n)));
  assert.deepEqual(peopleAt(undefined, here, 2, 0), []);
});
test('the list says who each person is: their job, how they are, and where they stand with the founder', () => {
  const h = peopleHere(peopleAt(ppl, here, 2, 3), kit);
  assert.match(h, /Who works here/);
  assert.match(h, /<b>Rahul Naik<\/b><span>Engineer · loyal · trusts you<\/span>/);
  assert.match(h, /<b>Sreya Bose<\/b><span>Engineer · a perfectionist · unsure of you<\/span>/);
  assert.match(peopleHere(peopleAt(ppl, here, 2, 0), kit), /<b>Aarushi Iyer<\/b><span>Co-founder · trusts you<\/span>.*<b>Leela Shah<\/b><span>Lawyer · restless · losing faith<\/span>/);
  assert.equal(peopleHere([], kit), '');
  assert.ok(!/\d/.test(h.replace(/<[^>]+>/g, '')), 'no trust number: the founder is told how it stands, not a score');
});
test('whoever has been given standing work there is marked, with the last thing they did, and never hidden', () => {
  const h = peopleHere(peopleAt(ppl, here, 2, 2), kit, { pid: 'p2', what: 'Minding the shelves', note: 'Uma Rao bought more stock on day 25 for ₹17.1k.' });
  assert.match(h, /<li class="ph-on"><b>Uma Rao<\/b>.*<em>Minding the shelves · Uma Rao bought more stock on day 25 for ₹17\.1k\.<\/em>/);
  const crowd = Array.from({ length: 10 }, (_, k) => ({ id: 'e' + k, n: 'Engineer ' + k, role: 'eng', trust: 90 - k, tr: 'steady' }));
  const many = peopleHere(crowd, kit, { pid: 'e9', what: 'Minding the shelves' });
  assert.equal((many.match(/<li/g) || []).length, SHOWN); assert.match(many, /and 4 more/);
  assert.match(many, /^<section[^>]*><small>Who works here<\/small><ul><li class="ph-on"><b>Engineer 9<\/b>/, 'the least trusted of ten, but the one with the job: shown first');
  assert.ok(!peopleHere(crowd, kit).includes('ph-on'));
});
test('names are escaped', () => {
  const h = peopleHere([{ id: 'x', n: '<img onerror=1>', role: 'eng', trust: 50, tr: 'steady' }], kit, { pid: 'x', what: 'Minding', note: '<b>note' });
  assert.ok(!h.includes('<img') && !h.includes('<b>note'));
});
test('the store’s panel says who is minding the shelves and what they last did', () => {
  const v = { day: 13, booked: 'Buy a small batch', demand: 141, dispatch: 108, now: { came: 56, served: 43, missed: 13, turned: 0, left: 49, bound: 'dispatch', orders: 141, riders: 108, outDay: null, outByDay: 26 }, end: { came: 141, served: 92, missed: 49, turned: 0, left: 0 }, moves: [] };
  const k = { esc: kit.esc, money: (n: number) => '₹' + n, fmt: String };
  assert.match(storeLive(v, k, 20, { name: 'Uma Rao', note: 'Uma Rao bought more stock on day 25.' }), /<b>Uma Rao<\/b> is minding the shelves this month\. Uma Rao bought more stock on day 25\./);
  assert.ok(!/minding the shelves/.test(storeLive(v, k, 20)));
  assert.ok(!/minding the shelves/.test(storeLive(v, k, 20, null)));
});
