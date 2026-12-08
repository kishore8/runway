// Threat forecast: the real odds of next month's trouble, read without changing the game.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
const T0 = 1_800_000_000_000;

function grown() {
  let s: any = E.newGame({ name: 'A', co: 'K', city: 'Pune', sector: 'saas', year: 2026, seed: 4, now: T0, demo: true } as any).state;
  s.wev = Math.floor((Math.floor((T0 + 19800000) / 864e5) + 3) / 7); s.mi = Math.max(6, s.mi || 0);
  E.bindView(s); return s;
}

test('the forecast lists one or two kinds of trouble with real percentages and a way to prepare', () => {
  const s = grown(); s.staff = { ...(s.staff || {}), sup: 0 }; E.bindView(s); s.users = Math.round(E.cap() * 0.95);
  const f: any = E.forecastInfo();
  assert.ok(f && f.list.length >= 1 && f.list.length <= 2, JSON.stringify(f));
  for (const x of f.list) { assert.ok(x.pct >= 15 && x.pct <= 100); assert.ok(x.prep.length > 10); }
});

test('reading the forecast does not change the game (no dice rolled, nothing spent)', () => {
  const s = grown();
  E.bindView(s); E.forecastInfo(); // the first read may settle this month's story beat, as the next event would
  const before = JSON.stringify(s);
  E.bindView(s); E.forecastInfo(); E.forecastInfo();
  assert.equal(JSON.stringify(s), before);
});

test('a company near its capacity sees outages coming', () => {
  const s = grown(); E.bindView(s); s.users = Math.round(E.cap() * 0.99);
  const f: any = E.forecastInfo();
  assert.ok(f && f.list.some((x: any) => x.k === 'outage'), JSON.stringify(f && f.list));
});
