import test from 'node:test';
import assert from 'node:assert/strict';
import { senderOf, womanName, mark } from '../lib/client/sender.ts';
import { POOL } from '../lib/engine/systems/cast.ts';

const people = [
  { id: 'p0', n: 'Shruti Patel', role: 'cofounder' },
  { id: 'p1', n: 'Neha Desai', role: 'rep' },
  { id: 'p2', n: 'Vignesh Pillai', role: 'pm' },
];

test("the game's own names say whether a face is a woman's or a man's", () => {
  assert.equal(womanName('Neha Desai', POOL), true);
  assert.equal(womanName('Vignesh Pillai', POOL), false);
  assert.equal(womanName('Malhotra Mart', POOL), null);
  assert.equal(womanName('', POOL), null);
  // every name in the pools is found, so nobody on a team gets the wrong face
  for (const region of Object.values(POOL) as any[]) {
    for (const n of region.f) assert.equal(womanName(n + ' ' + region.l[0], POOL), true, n);
    for (const n of region.m) assert.equal(womanName(n + ' ' + region.l[0], POOL), false, n);
  }
});

test('a message from one of your people gets that person', () => {
  assert.deepEqual(senderOf({ from: 'Neha Desai', pid: 'p1' }, people, POOL), {
    kind: 'person',
    name: 'Neha Desai',
    cofounder: false,
    woman: true,
  });
  assert.deepEqual(senderOf({ from: 'Vignesh Pillai' }, people, POOL), {
    kind: 'person',
    name: 'Vignesh Pillai',
    cofounder: false,
    woman: false,
  });
});

test('the co-founder is found by name and by "Your co-founder"', () => {
  for (const from of ['Shruti Patel', 'Your co-founder', 'Your cofounder']) {
    const s = senderOf({ from }, people, POOL);
    assert.equal(s.kind, 'person');
    if (s.kind === 'person') {
      assert.equal(s.name, 'Shruti Patel');
      assert.equal(s.cofounder, true);
    }
  }
  assert.equal(
    senderOf({ from: 'Your co-founder' }, [], POOL).kind,
    'source',
    'no co-founder on the team: a mark, not a made-up face',
  );
});

test('someone who has left the team still gets a face; a company or a desk gets a mark', () => {
  const left = senderOf({ from: 'Vikrant Gill', pid: 'p6' }, people, POOL);
  assert.deepEqual(left, { kind: 'person', name: 'Vikrant Gill', cofounder: false, woman: false });
  for (const [from, want] of [
    ['Market news', 'MN'],
    ['Your CA', 'CA'],
    ['Operations', 'Op'],
    ['Board review', 'BR'],
    ['Breaking', 'Br'],
    ['Malhotra Mart', 'MM'],
    ['Every founder this week', 'FT'],
    ['Your team', 'Te'],
    ['', '··'],
  ]) {
    const s = senderOf({ from }, people, POOL);
    assert.deepEqual(s, { kind: 'source', mark: want }, from);
    assert.equal(mark(from), want);
  }
});

test("a message about someone, sent by a desk, is not shown with that person's face", () => {
  // `pid` says who the message is about; `from` says who sent it
  assert.equal(senderOf({ from: 'Operations', pid: 'p1' }, people, POOL).kind, 'source');
});
