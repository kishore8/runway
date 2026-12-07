// Brain v2: the read, weights and reasons are pure data-driven functions.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as B from '../lib/engine2/brain/index.ts';
import * as W1 from '../lib/engine2/brain/weights.v1.ts';

const calm = { hq: true, mi: 20, runway: 30, growth: 0.02, supCov: 1, full: 0.4, users: 1000, morale: 65, hype: 30, rival: 0.2, habits: {} };

test('a calm company has no pressures', () => {
  const r = B.readCompany(calm);
  assert.equal(r.pressures.length, 0);
  assert.deepEqual(r.strengths.map((s) => s.id), ['runway_long']);
});

test('pressures are ranked and explained in plain words', () => {
  const r = B.readCompany({ ...calm, runway: 3, full: 0.95, morale: 40 }, 'Zappy');
  assert.deepEqual(r.pressures.map((p) => p.k), ['cash', 'capacity', 'team']);
  assert.equal(r.pressures[0].why, 'only about 3 months of cash left');
  assert.equal(r.pressures[0].ev, 'money');
});

test('campus-only signals stay quiet in the garage', () => {
  const r = B.readCompany({ ...calm, hq: false, supCov: 0.2, full: 2, rival: 0.9 });
  assert.equal(r.pressures.length, 0);
});

test('base weights follow the company state', () => {
  const f = B.featuresOf(calm), hot = B.featuresOf({ ...calm, hype: 90 });
  assert.ok(B.baseWeight('media', hot) > B.baseWeight('media', f));
  assert.equal(B.baseWeight('outage', B.featuresOf({ ...calm, nearCap: true })), 3);
  assert.equal(B.baseWeight('nothing', f), 1);
});

test('habits tilt the odds and name the cause', () => {
  const f = B.featuresOf({ ...calm, habits: { buffer: 0.1 } });
  assert.equal(B.habitWeight('money', f), 1.7);
  assert.deepEqual(B.habitCause('money', f), ['buffer', 'lo']);
  assert.equal(B.habitCause('media', f), null);
});

test('the story beat pulls towards its own kind of event', () => {
  assert.equal(B.beatWeight('money', 'threat', 'money'), 3.5);
  assert.equal(B.beatWeight('media', 'threat', 'money'), 0.5);
  assert.equal(B.beatWeight('outage', 'opportunity', undefined, 'media'), 0.4);
});

test('a learned layer can tilt weights, and v1 learns nothing', () => {
  const f = B.featuresOf({ ...calm, runway: 4 });
  assert.equal(B.learnedWeight('money', f), 1);
  const prev = B.useWeights({ ...W1, VERSION: 99, LEARNED: { money: { runway: -0.1 } } } as any);
  try {
    assert.ok(B.learnedWeight('money', f) < 1);
    assert.equal(B.weightsVersion(), 99);
  } finally { B.useWeights(prev); }
});

test('samples are fixed-length vectors tagged with the weights version', () => {
  const s = B.sampleOf(calm, 'money');
  assert.equal(s.v.length, B.VECTOR_KEYS.length);
  assert.equal(s.kind, 'money');
  assert.equal(s.wv, 1);
});
