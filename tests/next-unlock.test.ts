// The next-unlock chip says what is left: revenue to go, then the filings, and "Ready" only when nothing is.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';

const start = () => E.newGame({ name: 'Asha', co: 'TestCo', city: 'Bengaluru', sector: 'qcom', year: 2026, seed: 7, now: 1_800_000_000_000, country: 'in', origin: 'laidoff' } as any).state;

test('a new company is told how much revenue the campus needs, and which filings', () => {
  const s = start();
  E.bindView(s);
  const m: any = (E as any).milestoneInfo();
  assert.equal(m.n, 'Campus');
  assert.ok(m.left > 0, 'revenue still to go');
  assert.ok(m.pct < 100);
  assert.ok(m.filings > 0, 'filings are still open at the start');
  assert.match(m.d, /filing/);
});

test('enough revenue but filings missing is not "Ready"', () => {
  const s: any = start();
  s.users = 5_000_000;
  E.bindView(s);
  const m: any = (E as any).milestoneInfo();
  assert.equal(m.left, 0);
  assert.ok(m.filings > 0);
  assert.ok(m.pct < 100, `pct ${m.pct}`);
  assert.match(m.d, /Revenue is there\. Finish \d+ filing/);
});
