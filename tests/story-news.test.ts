import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
import { problems, storyChoices, turn, type StoryCard } from '../lib/engine/story-news.ts';
import type { Shock } from '../lib/engine/shock.ts';
import { play } from './sim.ts';

const card: StoryCard = { c: [
  { l: 'Tell everyone', t: 'Nobody leaves.', fx: { morale: 6, hype: -4 } },
  { l: 'Buy your way out', t: 'It costs you.', fx: { cash: -1, hype: 3, costs: 10, months: 4 } },
  { l: 'Bluff', t: 'It works.', fx: { hype: 9 }, odds: 0.5, bad: { t: 'It does not.', fx: { morale: -9 } } },
] };
const send = (x: Partial<Shock> = {}): Shock => ({ id: 'n1', kind: 'story', title: 'A leak', text: 'Your plans are all over the internet.', pct: 5, months: 2, sectors: [], card, stage: 'all', ...x });

test('a scenario is checked before players see it', () => {
  assert.deepEqual(problems(card), []);
  assert.match(problems({ c: [card.c[0]] })[0], /two or three/);
  assert.match(problems({ c: [{ l: 'A', t: 'x', fx: { morale: 5 } }, { l: 'B', t: 'y', fx: { morale: 2 } }] })[0], /nobody would pick “B”/);
  assert.match(problems({ c: [{ ...card.c[2], bad: undefined }, card.c[0]] })[0], /gamble/);
});

test('money is counted in the company’s own months, so one scenario is fair to every size', () => {
  assert.equal(storyChoices(card, 2e5)[1].fx.cash, -2e5);
  assert.equal(storyChoices(card, 5e7)[1].fx.cash, -5e7);
});

test('weekly and monthly scenarios come back in India time, once each', () => {
  const mon = Date.parse('2026-12-21T00:10:00+05:30'), sun = mon - 20 * 60e3, h = 3600e3;
  assert.notEqual(turn('a', 'week', sun), turn('a', 'week', mon));
  assert.equal(turn('a', 'week', mon), turn('a', 'week', mon + 6 * 24 * h));
  assert.notEqual(turn('a', 'month', Date.parse('2026-12-31T23:50:00+05:30')), turn('a', 'month', Date.parse('2027-01-01T00:10:00+05:30')));
  assert.equal(turn('a', 'once', mon), 'a');
});

let campus: any = null, garage: any = null;
play(502, 'diligent', 'coffee', 'Hyderabad', 2026, 'in', undefined, { site: 1, hire: 0, hold: true, maxMi: 26, onStep: (s: any) => {
  if (s.phase === 'garage' && s.mi >= 6 && !s.out && !s.pending && !garage) garage = JSON.parse(JSON.stringify(s));
  if (s.phase === 'hq' && s.mi >= 18 && !s.pending && !s.pendingEv && !s.listed) campus = JSON.parse(JSON.stringify(s));
} });

test('a campus company meets it, decides, and meets it again only in its next turn', () => {
  const a = E.injectShock(campus, send({ key: 'n1:w1' }), campus.ts + 1000).state as any;
  assert.equal(a.pending.e.title, 'A leak');
  const i = a.pending.e.c.findIndex((c: any) => c.l === 'Buy your way out'), b = E.act(a, { type: 'ev', i }, a.ts + 1000).state as any;
  assert.ok(b.cash < a.cash);
  assert.equal(b.tradeHits.at(-1).pct, 10);
  const calm = { ...b, pending: null, pendingEv: null };
  assert.equal((E.injectShock(calm, send({ key: 'n1:w1' }), b.ts + 1000).state as any).pending, null);
  assert.equal((E.injectShock(calm, send({ key: 'n1:w2' }), b.ts + 1000).state as any).pending.e.title, 'A leak');
});

test('a garage company gets it as next month’s card, and can finish the month', () => {
  assert.ok(garage, 'a garage company to test with');
  let s = E.injectShock(garage, send(), garage.ts + 1000).state as any;
  assert.equal(s.q[0], 'live');
  for (let n = 0; n < 6 && s.card !== 'live'; n++) {
    if (s.pending) s = E.act(s, { type: 'dismiss' }, s.ts + 1000).state;
    s = s.out ? E.act(s, { type: 'next' }, s.ts + 1000).state : E.act(s, { type: 'choose', i: 0 }, s.ts + 1000).state;
  }
  assert.equal(s.card, 'live');
  const r = E.act(s, { type: 'choose', i: 0 }, s.ts + 1000);
  assert.equal(r.error, undefined);
  assert.ok((r.state as any).out);
  assert.equal((E.injectShock(garage, send({ stage: 'campus' }), garage.ts + 1000).state as any).q.includes('live'), garage.q.includes('live'));
});
