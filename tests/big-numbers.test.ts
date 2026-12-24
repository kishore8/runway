// A game that keeps going has to keep counting: amounts stay readable, and a save never carries a number the database refuses.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../lib/engine/content.ts';
import * as E from '../lib/engine/core.ts';
import { fmtI, loc } from '../lib/engine/countries/base.ts';
import { PACKS } from '../lib/engine/countries/index.ts';
import { dbInt } from '../lib/game/db-int.ts';
import { play } from './sim.ts';

test('amounts read well from a rupee to thousands of lakh crore', () => {
  E.newGame({ name: 'A', co: 'Kite', city: 'Pune', sector: 'saas', year: 2026, seed: 7, now: 0 } as any);
  const m = (E as any).money;
  assert.equal(m(9.9e11), '₹99,000Cr');
  assert.equal(m(1e12), '₹1 lakh Cr');
  assert.equal(m(7.35721e12), '₹7.36 lakh Cr');
  assert.equal(m(-5.32e13), '−₹53.2 lakh Cr');
  assert.equal(m(7.3e16), '₹73,000 lakh Cr');
  for (let v = 1; v < 1e17; v *= 3) assert.ok(m(v).length <= 15, m(v));
  assert.equal(fmtI(9.9e11), '990B');
  assert.equal(fmtI(1.234e12), '1.23T');
  assert.equal(fmtI(4.5e13), '45T');
});

test('a lakh crore written in a story converts abroad as one amount', () => {
  const t = loc((PACKS as any).us, 'They manage ₹2 lakh crore.');
  assert.ok(!/lakh|crore|₹/.test(t), t);
  assert.ok(/\dB|\dT/.test(t), t);
});

test('the ranking columns take any company, however large', () => {
  assert.equal(dbInt(12.6), 13);
  assert.equal(dbInt(1e21), Number.MAX_SAFE_INTEGER);
  assert.equal(dbInt(-1e30), -Number.MAX_SAFE_INTEGER);
  assert.equal(dbInt(Infinity), Number.MAX_SAFE_INTEGER);
  assert.equal(dbInt(NaN), 0);
  assert.equal(dbInt(undefined), 0);
});

test('a company with a million crore keeps running for years, and every number in it stays a number', () => {
  let rich = false;
  const r: any = play(31003, 'diligent', 'saas', 'Pune', 2026, 'in', undefined, { maxMi: 84, hold: true, onStep: (s: any) => {
    if (!rich && s.phase === 'hq' && s.mi >= 48) { rich = true; s.cash = 1e16; }
  } } as any);
  assert.ok(rich); assert.equal(r.errors, 0);
  const walk = (o: any, p: string, d = 0): void => { if (!o || d > 6) return; for (const k in o) { if (typeof o[k] === 'number') assert.ok(Number.isFinite(o[k]), p + k); else if (typeof o[k] === 'object') walk(o[k], p + k + '.', d + 1); } };
  walk(r.state, '');
});
