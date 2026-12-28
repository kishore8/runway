// One rhythm: on a held company's campus the month ends when the founder ends it, not on the clock.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
import { play } from './sim.ts';

/** A campus a few months in, from a bot game; `hold` switches the company to held months. */
function campus(hold: boolean) {
  let hq: any = null;
  play(4242, 'diligent', 'skincare', 'Bengaluru', 2026, 'in', undefined, { maxMi: 14, onStep: (s: any) => { if (!hq && s.phase === 'hq' && (s.mi || 0) >= 3 && !s.pending) hq = JSON.parse(JSON.stringify(s)); } } as any);
  assert.ok(hq, 'the bot reaches its campus');
  if (hold) hq.hold = 1; else delete hq.hold;
  return hq;
}
/** Time passes at the desk. An open decision stops the clock (tests/trust-bugs.test.ts), so any that comes up is dealt with. */
const wait = (s: any, secs: number) => E.advance({ ...s, pending: null }, s.ts + secs * 1000).state as any;

test('a held month waits at its end for as long as it takes', () => {
  let s = campus(true); const mi = s.mi;
  for (let i = 0; i < 12; i++) s = wait(s, 60); // twelve minutes at the desk: six months on the old clock
  assert.equal(s.mi, mi, 'no month closed by itself');
  E.bindView(s); const h: any = E.holdInfo();
  assert.ok(h.ready, 'the month is waiting to be closed'); assert.equal(h.left, 0);
});

test('the same campus without the flag still closes its months on the clock', () => {
  let s = campus(false); const mi = s.mi;
  for (let i = 0; i < 12; i++) s = wait(s, 60);
  assert.ok(s.mi >= mi + 4, `months passed on their own (${mi} -> ${s.mi})`);
  E.bindView(s); assert.equal(E.holdInfo(), null);
  assert.equal(E.act(s, { type: 'endMonth' }, s.ts + 1000).error, 'not now');
});

test('ending the month closes exactly one, and the books close with it', () => {
  let s = campus(true);
  for (let i = 0; i < 3; i++) s = wait(s, 60);
  const mi = s.mi, months = s.fin.months.length;
  const r = E.act(s, { type: 'endMonth' }, s.ts + 1000); s = r.state;
  assert.equal(r.error, undefined);
  if (s.phase !== 'hq') return; // the month that closed ended the company: that is an answer too
  assert.equal(s.mi, mi + 1, 'one month, not more');
  assert.equal(s.fin.months.length, months + 1, 'the ledger closed that month');
  E.bindView(s); const h: any = E.holdInfo();
  assert.equal(h.closed.mi, mi); assert.ok(!h.ready && h.left >= 119, 'a fresh month has started');
});

test('a month can be ended early, and what was being built gets the rest of the month', () => {
  let s = campus(true);
  s = E.act(s, { type: 'endMonth' }, s.ts + 1000).state; // start from the top of a month
  if (s.phase !== 'hq') return;
  const b = s.b.find((x: any) => !x.up && x.lvl > 0 && x.t !== 'hq');
  const up = E.act(s, { type: 'upgrade', i: b.i, on: false }, s.ts + 1000);
  if (up.error || !up.state.b.find((x: any) => x.i === b.i).up) return; // not affordable on this seed: nothing to check
  s = up.state; const mi = s.mi, lvl = b.lvl, due = s.b.find((x: any) => x.i === b.i).up - s.clock;
  assert.ok(due > 2 && due < 118, `an upgrade is under way and ends inside this month (${Math.round(due)} s)`);
  s = E.act(s, { type: 'endMonth' }, s.ts + 2000).state; // two seconds in, the founder ends the month
  if (s.phase !== 'hq') return;
  assert.equal(s.mi, mi + 1);
  assert.equal(s.b.find((x: any) => x.i === b.i).lvl, lvl + 1, 'the upgrade finished: it was given the rest of the month');
});

test('builds keep finishing while a month waits', () => {
  let s = campus(true);
  s = E.act(s, { type: 'endMonth' }, s.ts + 1000).state;
  if (s.phase !== 'hq') return;
  // Decisions can pause a live tick partway through. Wait for the held boundary before testing construction.
  const waitingMonth = s.mi;
  for (let i = 0; i < 24; i++) {
    s = wait(s, 10);
    E.bindView(s);
    if (E.holdInfo()?.ready) break;
  }
  assert.equal(s.mi, waitingMonth, 'the clock must stop at the same month');
  E.bindView(s); assert.ok((E.holdInfo() as any).ready);
  const b = s.b.find((x: any) => !x.up && x.lvl > 0 && x.t !== 'hq');
  const up = E.act(s, { type: 'upgrade', i: b.i, on: false }, s.ts + 1000);
  if (up.error || !up.state.b.find((x: any) => x.i === b.i).up) return;
  s = up.state; const mi = s.mi, lvl = b.lvl;
  for (let i = 0; i < 4; i++) s = wait(s, 60);
  assert.equal(s.mi, mi, 'still the same month');
  assert.equal(s.b.find((x: any) => x.i === b.i).lvl, lvl + 1, 'the upgrade finished while the month waited');
});

test('a new company is held only when asked, and the garage is untouched by it', () => {
  const o = { name: 'A', co: 'B', city: 'Pune', sector: 'saas', year: 2026, seed: 11, now: 1_800_000_000_000 };
  assert.equal((E.newGame({ ...o, hold: true }).state as any).hold, 1);
  assert.equal((E.newGame(o).state as any).hold, undefined);
  const g = E.newGame({ ...o, hold: true }).state; E.bindView(g);
  assert.equal(E.holdInfo(), null, 'nothing to hold in the garage');
  assert.equal(E.act(g, { type: 'endMonth' }, o.now + 1000).error, 'not now');
});

test('whole bot games finish on held months: no soft lock, same kind of endings', () => {
  const ends: Record<string, number> = {};
  for (const [seed, style, sector] of [[3, 'diligent', 'saas'], [8, 'risky', 'food'], [15, 'lazy', 'coffee'], [21, 'diligent', 'qcom']] as const) {
    const r: any = play(seed, style, sector, 'Bengaluru', 2026, 'in', undefined, { hold: true, maxMi: 60 } as any);
    assert.notEqual(r.end, 'STUCK', `seed ${seed} got stuck at ${r.stuck || ''}`);
    assert.notEqual(r.end, 'timeout', `seed ${seed} ran out of steps`);
    assert.equal(r.errors, 0, `seed ${seed}: ${r.errors} action errors`);
    ends[r.end] = (ends[r.end] || 0) + 1;
  }
  assert.ok(Object.keys(ends).length >= 1);
});
