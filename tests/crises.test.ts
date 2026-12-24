import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';

const T0 = 1_800_000_000_000;

test('timed crises: every city, random choices and timeouts never corrupt the state', () => {
  let seen = 0, timeouts = 0;
  for (const city of E.CITIES) {
    for (const sector of ['qcom', 'food', 'saas', 'upi']) {
      let now = T0;
      let { state } = E.newGame({ name: 'T', co: 'T', city, sector, year: 2026, seed: 11, now, demo: true } as any);
      // this test is about crisis timers, not survival: keep the company solvent
      delete (state as any).clim;
      (state as any).cash = 1e10;
      for (let i = 0; i < 160; i++) {
        now += 25_000;
        const r = E.advance(state, now);
        state = r.state;
        const P = state.pending as any;
        if (P && P.k === 'event' && P.dl) {
          seen++;
          if (seen % 3 === 0) { // every third one seen: counting steps lined up with the event clock and never hit
            // let the clock run out: the engine must resolve it as a timeout
            // while the player is away the timer is frozen (a long gap must not time out a crisis they never saw)
            const away = E.advance(state, now + 20 * 60 * 1000).state;
            assert.equal((away.pending as any)?.k, 'event', 'a crisis must wait through a long absence');
            for (let k = 0; k < 10 && (state.pending as any)?.k === 'event'; k++) { now += 10_000; state = E.advance(state, now).state; }
            const o = state.pending as any;
            assert.equal(o?.k, 'evout', 'time ran out, so the crisis resolves');
            assert.match(o.r.t, /^Time ran out/);
            timeouts++;
          } else {
            state = E.act(state, { type: 'ev', i: i % P.e.c.length }, now).state;
          }
        } else if (P && P.k === 'event') {
          state = E.act(state, { type: 'ev', i: 0 }, now).state;
        } else if (P && P.k === 'scene' && P.choices) {
          state = E.act(state, { type: 'scene', i: 0 }, now).state;
        } else if (P) {
          state = E.act(state, { type: 'dismiss' }, now).state;
        }
        for (const k of ['cash', 'users', 'hype', 'morale']) assert.ok(Number.isFinite((state as any)[k]), `${city}/${sector}: ${k} is ${(state as any)[k]}`);
      }
    }
  }
  assert.ok(timeouts > 0, 'timeouts were exercised');
  assert.ok(seen > 0, 'at least one timed crisis should appear across all games');
  console.log('timed crises seen:', seen, 'timed out:', timeouts);
});

test('every crisis is well formed', async () => {
  const { CRISES } = await import('../lib/engine/crises.ts');
  const titles = new Set<string>();
  for (const c of CRISES as any[]) {
    assert.ok(!titles.has(c.title), 'duplicate title ' + c.title);
    titles.add(c.title);
    assert.ok(c.tl >= 30 && c.tl <= 60, c.title + ' time limit');
    assert.ok(c.to && c.to.t, c.title + ' needs a timeout outcome');
    assert.ok(c.c.length >= 2 && c.c.length <= 4, c.title + ' choices');
    for (const x of c.c) assert.ok(x.l && (x.t || (x.win && x.lose)), c.title + ' choice text');
  }
});

test('crises fit the company: a payroll shortfall needs thin cash, and goods businesses get no app-only wording', async () => {
  const { CRISES } = await import('../lib/engine/crises.ts') as any;
  const pay = CRISES.find((c: any) => /^Payroll is short/.test(c.title));
  assert.equal(pay.need({ cash: 1e9, burn: 1e6 }), false, 'a company with years of cash is never "short" for payroll');
  assert.equal(pay.need({ cash: 2e6, burn: 1e6 }), true);
  for (const c of CRISES) assert.ok(!/installs|opened the app|the app has been/i.test(c.title + ' ' + c.text), c.title);
});
