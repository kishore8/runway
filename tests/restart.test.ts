import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';

const T0 = Date.UTC(2026, 11, 1, 4, 30);

function goBroke() {
  let { state } = E.newGame({ name: 'A', co: 'Burner', city: 'Pune', sector: 'qcom', year: 2026, seed: 9, now: T0, country: 'in' } as any);
  let now = T0;
  for (let n = 0; n < 200 && state.phase !== 'over'; n++) {
    now += 2000;
    const p: any = state.pending;
    if (p) { state = E.act(state, p.k === 'scene' && p.choices ? { type: 'scene', i: 0 } : p.k === 'quiz' ? { type: 'ans', i: 0 } : p.k === 'event' ? { type: 'ev', i: p.e.c.length - 1 } : { type: 'dismiss' }, now).state; continue; }
    if (state.out) { state = E.act(state, { type: 'next' }, now).state; continue; }
    if (state.card === 'ai_wait') { state = E.applyAiCard(state, null, 'card', now).state; continue; }
    // the most expensive option every time, and burn the savings
    const before = state.card;
    let moved = false;
    for (let k = 3; k >= 0 && !moved; k--) { const r = E.act(state, { type: 'choose', i: k }, now); if (!r.error && (r.state.out || r.state.pending || r.state.card !== before)) { state = r.state; moved = true; } }
    if (!moved) break;
    if (state.phase === 'garage') state.cash -= 300000;
  }
  return state;
}

test('a failed company gets a post-mortem in its own numbers and a lesson', () => {
  const s = goBroke();
  assert.equal(s.phase, 'over');
  E.bindView(s);
  const pm = E.postMortem()!;
  assert.ok(pm, 'post-mortem exists');
  assert.equal(pm.bad, ['broke', 'burnout', 'ousted'].includes(s.end));
  if (pm.bad) {
    assert.ok(pm.causes.length >= 1 && pm.causes.length <= 3, 'one to three causes');
    for (const c of pm.causes) assert.ok(typeof c === 'string' && c.length > 20);
    assert.ok(pm.lesson && E.LESSONS[pm.lesson.k], 'teaches a lesson');
  }
});

test('lessons carry into the next company', () => {
  const plain = E.newGame({ name: 'A', co: 'X', city: 'Pune', sector: 'saas', year: 2026, seed: 4, now: T0, country: 'in' } as any).state;
  const wiser = E.newGame({ name: 'A', co: 'X', city: 'Pune', sector: 'saas', year: 2026, seed: 4, now: T0, country: 'in', lessons: ['rest', 'board', 'nonsense'] } as any).state;
  assert.deepEqual(wiser.les, ['rest', 'board']);
  assert.equal(wiser.morale, Math.min(100, plain.morale + 10));
  assert.equal(wiser.boardConf, 10);
});

test('"same market, try again" replays the same climate and tailwind with a new company', () => {
  const a = E.newGame({ name: 'A', co: 'First', city: 'Pune', sector: 'saas', year: 2026, seed: 111, now: T0, country: 'in' } as any).state;
  for (let seed = 1; seed < 6; seed++) {
    const b = E.newGame({ name: 'B', co: 'Second', city: 'Delhi NCR', sector: 'qcom', year: 2026, seed, now: T0, country: 'in', climKey: a.climKey } as any).state;
    assert.deepEqual(b.clim, a.clim);
  }
});

test('every ending gets a grade, and the market is described for the UI', () => {
  const s = goBroke();
  E.bindView(s);
  const g = E.endGrade()!;
  assert.ok(['S', 'A', 'B', 'C', 'D', 'E'].includes(g.g) && g.n && g.d);
  const fresh = E.newGame({ name: 'A', co: 'Q', city: 'Pune', sector: 'saas', year: 2026, seed: 2, now: T0, country: 'in' } as any).state;
  E.bindView(fresh);
  const c = E.climateInfo()!;
  assert.ok(['boom', 'normal', 'winter'].includes(c.k) && c.title && c.demand && c.rivalText);
  assert.ok(fresh.clim.rv >= 0.75 && fresh.clim.rv <= 1.35);
});
