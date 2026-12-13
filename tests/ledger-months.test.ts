// The money history: day-to-day sales and costs make one Operations line per month, never a pile of $0 lines.
import test from 'node:test';
import assert from 'node:assert/strict';
import { play } from './sim.ts';

test('one Operations line per month, filed under the month it covers, and no empty ones', () => {
  const r: any = play(4242, 'diligent', 'saas', 'Bengaluru', 2026, 'in', undefined, { maxMi: 30 });
  const e = r.state.led.e, ops = e.filter((x: any) => x.c === 'op');
  const per: Record<number, number> = {};
  for (const x of ops) per[x.m] = (per[x.m] || 0) + 1;
  assert.ok(Object.values(per).every((n) => n <= 1), `months with several Operations lines: ${JSON.stringify(per)}`);
  assert.ok(ops.every((x: any) => Math.abs(x.a) >= 0.5 || (x.x && Math.abs(x.x.rev) >= 0.5)), 'an empty Operations line');
  for (let i = 1; i < e.length; i++) assert.ok(Math.abs(e[i - 1].b + e[i].a - e[i].b) <= 1, `balances break at line ${i}`);
});
