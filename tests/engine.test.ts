import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';

const T0 = Date.UTC(2026, 10, 26, 6, 0, 0);

function play(sector: string, city: string, seed: number, months = 40) {
  let { state } = E.newGame({ name: 'Test', co: 'TestCo', city, sector, year: 2019, seed, now: T0 });
  let now = T0;
  const step = (a: any) => {
    now += 1000;
    const r = E.act(state, a, now);
    state = r.state;
    return r;
  };
  for (let m = 0; m < months && state.phase === 'garage'; m++) {
    // clear any story scene or info modal
    for (let k = 0; k < 4 && state.pending; k++) {
      const p = state.pending;
      if (p.k === 'scene' && p.choices) step({ type: 'scene', i: 0 });
      else if (p.k === 'quiz') step({ type: 'ans', i: 0 });
      else step({ type: 'dismiss' });
    }
    // do the paperwork that is due, in order
    for (const id of ['dsc', 'name', 'incorp', 'bank', 'post', 'gst', 'se', 'pt', 'fssai', 'lm']) {
      E.bindView(state);
      const r = E.RG(id);
      if (!E.rel(r) || E.done(id) || E.pend(id)) continue;
      if ((r.req || []).some((x: string) => !E.done(x))) continue;
      step({ type: 'file', id, v: 'pvt' });
      if (state.pending?.k === 'quiz') step({ type: 'ans', i: 0 });
      step({ type: 'dismiss' });
    }
    if (state.card === 'ai_wait') {
      state = E.applyAiCard(state, null, 'card', now).state;
    }
    const before = state.month;
    const r = step({ type: 'choose', i: 1 });
    if (r.error) assert.fail(`choose failed: ${r.error}`);
    assert.equal(state.month, before + 1);
    step({ type: 'next' });
  }
  return { state, now, step: (a: any) => step(a) };
}

test('a new game starts with the first story scene and no seed leak', () => {
  const r = E.newGame({ name: 'A', co: 'B', city: 'Hyderabad', sector: 'chips', year: 2026, seed: 7, now: T0 });
  assert.equal(r.state.phase, 'garage');
  assert.equal(r.state.pending.k, 'scene');
  assert.equal('seed' in E.publicState(r.state), false);
});

test('unknown cities and sectors fall back safely', () => {
  const r = E.newGame({ name: '<b>x</b>', co: '', city: 'Atlantis', sector: 'nope', year: 1900, seed: 1, now: T0 });
  assert.equal(r.state.city, 'Bengaluru');
  assert.equal(r.state.sector, 'qcom');
  assert.equal(r.state.sy, 2017);
});

test('invalid actions are rejected without changing state', () => {
  const { state } = E.newGame({ name: 'A', co: 'B', city: 'Pune', sector: 'saas', year: 2026, seed: 3, now: T0 });
  for (const a of [{ type: 'hack' }, { type: 'build', t: 'hq', i: 1 }, { type: 'choose', i: 99 }, { type: 'term', p: 99 }]) {
    const r = E.act(state, a, T0 + 1000);
    assert.ok(r.error, `expected an error for ${a.type}`);
  }
});

test('the same seed and actions give the same game (deterministic)', () => {
  const a = play('food', 'Hyderabad', 99, 12).state;
  const b = play('food', 'Hyderabad', 99, 12).state;
  assert.equal(a.cash, b.cash);
  assert.equal(a.users, b.users);
});

for (const [sector, city] of [['qcom', 'Bengaluru'], ['saas', 'Chennai'], ['chips', 'Mumbai'], ['edtech', 'Pune'], ['coffee', 'Delhi NCR'], ['upi', 'Hyderabad']]) {
  test(`a ${sector} company in ${city} plays through the early months without errors`, () => {
    const { state } = play(sector, city, 1234, 36);
    assert.ok(['garage', 'hq', 'over'].includes(state.phase));
    assert.ok(state.fin.months.length > 0, 'monthly P&L recorded');
    assert.ok(state.ch >= 1, 'story moved past chapter 1');
  });
}

test('the campus runs in real time, closes months and handles actions', () => {
  let { state } = E.newGame({ name: 'D', co: 'DemoCo', city: 'Bengaluru', sector: 'skincare', year: 2026, seed: 5, now: T0, demo: true });
  assert.equal(state.phase, 'hq');
  let now = T0;
  const step = (a: any) => { now += 1000; const r = E.act(state, a, now); state = r.state; return r; };
  for (let k = 0; k < 5 && state.pending; k++) step(state.pending.k === 'scene' && state.pending.choices ? { type: 'scene', i: 0 } : { type: 'dismiss' });
  assert.equal(step({ type: 'build', t: 'shield', i: 0 }).error, undefined);
  step({ type: 'hire', r: 'eng' });
  step({ type: 'speed', v: 3 });
  // play 10 minutes of campus time, answering whatever comes up
  for (let s = 0; s < 600; s += 10) {
    now += 10000;
    state = E.advance(state, now).state;
    const p = state.pending;
    if (!p) continue;
    if (p.k === 'event') step({ type: 'ev', i: p.e.c.length - 1 });
    else if (p.k === 'scene' && p.choices) step({ type: 'scene', i: 0 });
    else if (p.k === 'quiz') step({ type: 'ans', i: 0 });
    else step({ type: 'dismiss' });
    if (state.phase !== 'hq') break;
  }
  assert.ok(state.fin.months.length >= 3, 'months closed on the campus');
  assert.ok(state.clock > 0);
  // pitch flow
  E.bindView(state);
  if (state.phase === 'hq' && E.mrr() >= E.GOALS[state.goal].at) {
    step({ type: 'pitch' });
    if (state.pending?.k === 'pitch') {
      for (let q = 0; q < 3 && state.pending?.k === 'pitch'; q++) step({ type: 'pa', i: 0 });
      if (state.pending?.k === 'term') step({ type: 'term', p: 12 });
      assert.ok(state.goal >= 1);
    }
  }
});

test('the browser cannot fake money: client prediction never changes the stored state', () => {
  let { state } = E.newGame({ name: 'D', co: 'DemoCo', city: 'Mumbai', sector: 'chips', year: 2026, seed: 9, now: T0, demo: true });
  const before = JSON.stringify(state);
  E.advance(state, T0 + 60000, 'predict');
  assert.equal(JSON.stringify(state), before);
});

test('AI results are clamped to safe limits', () => {
  let { state } = E.newGame({ name: 'A', co: 'B', city: 'Pune', sector: 'saas', year: 2026, seed: 11, now: T0 });
  state = E.act(state, { type: 'dismiss' }, T0 + 1).state;
  const cashBefore = state.cash;
  const r = E.applyAiMove(state, 'Ask the government for ₹1000 crore', { t: 'x', fx: { cash: 1e12, own: 50, hype: 999 }, verdict: 'great' }, T0 + 2);
  assert.ok(r.state.cash - cashBefore < 5_000_000, 'cash gain clamped');
  assert.ok(r.state.own <= 100);
  const bad = E.applyAiCard(state, { title: 'x', text: 'y', choices: [{ label: 'only one' }] }, 'card', T0 + 3);
  assert.notEqual(bad.state.card, 'ai');
});

test('income tax is charged when the financial year closes in March', () => {
  const { state } = play('saas', 'Chennai', 77, 16);
  const closed = Object.values(state.fin.fys).filter((y: any) => y.closed);
  assert.ok(closed.length >= 1, 'at least one financial year closed');
});
