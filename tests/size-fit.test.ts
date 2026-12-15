// Small-company crises stay with small companies: a listed company with 60+ people was asked to pay
// salaries from the founder's savings over a fixed settlement hold, to buy back 30% of itself for a
// seed-stage sum "before the next round", and to chase "our first engineer" for the server passwords.
import test from 'node:test';
import assert from 'node:assert/strict';
import { play } from './sim.ts';
import * as E from '../lib/engine/core.ts';

test('small-company crises do not reach a big or listed company', () => {
  const small = /The payment gateway holds your settlement|Your co-founder wants out|The only person with the passwords quit|A (GST|VAT|sales tax) notice lands/;
  const hits: string[] = [];
  play(349, 'diligent', 'agri', 'Ibadan', 2026, 'ng', undefined, { origin: 'heir', onStep: (s: any) => {
    const p = s.pending; if (p?.k !== 'event' || !small.test(p.e.title)) return;
    E.bindView(s); const people = (s.phase === 'hq' ? E.heads() : 0) + (s.team || 0);
    if (s.listed || people > 30) hits.push(`m${s.mi} ${p.e.title} (${people} people${s.listed ? ', listed' : ''})`);
  } } as any);
  assert.deepEqual([...new Set(hits)], []);
});
