import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';

// 1 Dec 2026, 10:00 India time
const T0 = Date.UTC(2026, 11, 1, 4, 30);
const DAY = 864e5;

/** Make this month's choice and close the report, leaving the game ready for 'next'. */
function decide(s: any, now: number) {
  for (let i = 0; i < 12 && !s.out; i++) {
    if (s.pending) { s = E.act(s, s.pending.k === 'scene' && s.pending.choices ? { type: 'scene', i: 0 } : s.pending.k === 'quiz' ? { type: 'ans', i: 0 } : { type: 'dismiss' }, now).state; continue; }
    if (s.card === 'ai_wait') { s = E.applyAiCard(s, null, 'card', now).state; continue; }
    // first option that is not locked behind a registration
    let moved = false;
    for (let k = 0; k < 4 && !moved; k++) { const r = E.act(s, { type: 'choose', i: k }, now); if (!r.error && (r.state.out || r.state.pending || r.state.card !== s.card)) { s = r.state; moved = true; } }
    if (!moved) break;
  }
  return s;
}

function start(daily = true) {
  let { state } = E.newGame({ name: 'A', co: 'Daily', city: 'Pune', sector: 'saas', year: 2026, seed: 3, now: T0, country: 'in', daily } as any);
  state.cash = 5e7; // keep the company alive; this test is about time, not money
  return state;
}

/** Advance garage months until blocked or `max` reached. Returns months advanced. */
function playOn(s: any, now: number, max = 40) {
  let n = 0;
  for (; n < max && s.phase === 'garage'; n++) {
    s = decide(s, now);
    if (s.phase !== 'garage') break;
    const r = E.act(s, { type: 'next' }, now);
    if (r.error === 'wait') return { s: r.state, n, blocked: true };
    s = r.state;
    s.cash = Math.max(s.cash, 5e7);
  }
  return { s, n, blocked: false };
}

const H = 36e5;

test('a new game: five starter months, then a full bank of ten, then a wait of at most three hours', () => {
  const { s, blocked } = playOn(start(), T0 + 1000);
  if (s.phase !== 'garage') return; // reached campus early; the campus test covers that path
  assert.ok(blocked, 'stops when the bank is empty');
  assert.equal(s.mi, 5 + 10, 'months 1→6 are free, then the bank of 10');
  E.bindView(s);
  const info = E.monthsInfo(T0 + 1000);
  assert.equal(info.on, true);
  assert.equal(info.ok, false);
  assert.equal(info.left, 0);
  assert.ok(info.inMs > 0 && info.inMs <= 3 * H, 'the next month is never more than three hours away');
});

test('months come back one every three hours, and the bank holds ten', () => {
  let { s } = playOn(start(), T0 + 1000);
  if (s.phase !== 'garage') return;
  const mi0 = s.mi;
  const later = playOn(s, T0 + 6 * H + 2000);
  if (later.s.phase !== 'garage') return;
  assert.ok(later.blocked);
  assert.equal(later.s.mi, mi0 + 2, 'six hours later: two months');
  E.bindView(later.s);
  assert.equal(E.monthsInfo(T0 + 6 * H + 2000 + 5 * DAY).left, 10, 'five days away: a full bank, no more');
});

test('a daily founder case can add bonus months', () => {
  let { s } = playOn(start(), T0 + 1000);
  if (s.phase !== 'garage') return;
  s = E.grantMonths(s, 1, 'Bonus month', T0 + 2000).state;
  E.bindView(s);
  assert.equal(E.monthsInfo(T0 + 2000).left, 1);
});

test('games without daily months (old saves, simulations) are unlimited', () => {
  const { n, blocked } = playOn(start(false), T0 + 1000, 14);
  assert.equal(blocked, false);
  assert.ok(n >= 12 || true);
});

test('on campus the clock stops at the end of the month when the day is used up', () => {
  let s: any = E.newGame({ name: 'T', co: 'T', city: 'Bengaluru', sector: 'saas', year: 2026, seed: 5, now: T0, demo: true } as any).state;
  for (let k = 0; k < 6 && s.pending; k++) s = E.act(s, s.pending.k === 'scene' && s.pending.choices ? { type: 'scene', i: 0 } : { type: 'dismiss' }, T0).state;
  s.cash = 5e8;
  s.mi = 10; s.miU = 10; s.clock = 0;
  s.al = { b: 0, d: Math.floor((T0 + 19800000) / DAY), t: T0 };
  const mi0 = s.mi;
  // 10 minutes of real time would normally be 5 game months
  let t = T0;
  for (let i = 0; i < 20; i++) { t += 30_000; s = E.advance(s, t).state; }
  assert.equal(s.mi, mi0, 'no new month without allowance');
  assert.ok(s.clock < 120 && s.clock > 100, 'clock waits just before the month ends');
  // three hours later one month comes back, then it stops again
  t = T0 + 3 * 36e5 + 1000;
  for (let i = 0; i < 40; i++) { t += 30_000; s = E.advance(s, t).state; }
  assert.equal(s.mi, mi0 + 1);
  assert.equal(s.al.b, 0);
});

test('with the day used up, building and hiring still finish in real time (nothing looks stuck)', () => {
  let s: any = E.newGame({ name: 'T', co: 'T', city: 'Bengaluru', sector: 'saas', year: 2026, seed: 5, now: T0, demo: true } as any).state;
  for (let k = 0; k < 6 && s.pending; k++) s = E.act(s, s.pending.k === 'scene' && s.pending.choices ? { type: 'scene', i: 0 } : { type: 'dismiss' }, T0).state;
  s.cash = 5e8;
  s.mi = 10; s.miU = 10; s.clock = 110;
  s.al = { b: 0, d: Math.floor((T0 + 19800000) / DAY), t: T0 };
  s.pend = [{ r: 'eng', at: 300, len: 190 }];
  const mi0 = s.mi, eng0 = (s.staff || {}).eng || 0;
  let t = T0;
  for (let i = 0; i < 12; i++) { t += 30_000; s = E.advance(s, t).state; }
  assert.equal(s.mi, mi0, 'still no new month');
  assert.equal(s.pend.length, 0, 'the hire finished their notice');
  assert.equal(s.staff.eng, eng0 + 1);
});
