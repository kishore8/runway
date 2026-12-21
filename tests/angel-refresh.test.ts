import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';

const now = 1_800_000_000_000;

test('an angel offer dealt before counteroffers could fail is dealt again with the gamble', () => {
  let s: any = E.newGame({ name: 'A', co: 'K', city: 'Pune', sector: 'saas', year: 2026, seed: 3, now, demo: true } as any).state;
  s.flags = { ...s.flags, rivalMet: 'service', crisisMet: 'limit' };
  s.card = 'arc';
  s.arcCard = {
    id: 'arc', beat: 'angel', title: 'Your first investment offer', evidence: [], text: 'old',
    c: [
      { l: '₹10L for 9%', stake: 9, fx: { fund: 1000000 }, flag: { angelMet: 'took' }, t: '' },
      { l: '₹6.5L for 6%', stake: 6, fx: { fund: 650000 }, flag: { angelMet: 'negotiated' }, t: '' },
      { l: 'Decline funding', stake: 0, fx: { morale: 3 }, flag: { angelMet: 'declined' }, t: '' },
    ],
  };
  s = E.advance(s, now + 1000).state;
  assert.equal(s.arcCard.beat, 'angel');
  assert.ok(s.arcCard.c[1].odds > 0 && s.arcCard.c[1].lose, 'the counter can now be refused');
});
