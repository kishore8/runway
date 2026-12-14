// Milestone moments remember the player's own earlier choices, and never repeat a memory.
import test from 'node:test';
import assert from 'node:assert/strict';
import { MOMENTS, memories } from '../lib/engine/moments.ts';

test('moments recall your own choices, each memory once', () => {
  const S: any = { flags: { snapped: 'ignored', meera: 'mentor', debt: 'taken', supEnd: 'fixed' }, style: { risk: 9, safe: 3 }, morale: 40, cities: ['Pune', 'Mumbai'], fin: { months: [{ net: 5 }] }, mi: 25, users: 5000, hype: 20, origin: 'laidoff', country: 'in' };
  const told: string[] = [];
  for (const m of MOMENTS) told.push(...(m.lines(S) as any[]).map((l) => l[1]));
  for (const t of ['intern I snapped at', 'monthly coffees', 'time, not freedom', 'cheap quote', 'bet the company']) assert.equal(told.filter((x) => x.includes(t)).length, 1, t);
  assert.equal(memories({ flags: {}, style: {} }, 0).length, 0, 'no choices, no memories');
});

test('ten people sounds different for a reckless and a careful founder', () => {
  const ten = MOMENTS.find((m) => m.id === 'tenpeople')!;
  const base = { flags: {}, morale: 70, fin: { months: [] } };
  const a = JSON.stringify(ten.lines({ ...base, style: { risk: 10, safe: 2 } }));
  const b = JSON.stringify(ten.lines({ ...base, style: { risk: 0, safe: 20 } }));
  assert.notEqual(a, b);
  assert.match(a, /casino/); assert.match(b, /paid late/);
});
