import test from 'node:test';
import assert from 'node:assert/strict';
import * as SP from '../lib/engine/sector-profile.ts';
import * as E from '../lib/engine/core.ts';
import { LINEUP_IN } from '../lib/engine/countries/lineup-in.ts';

const now = 1_800_000_000_000;

test('every Indian business type has a profile the start screen can show', () => {
  for (const e of LINEUP_IN) {
    const id = typeof e === 'string' ? e : e.id;
    assert.ok(SP.PROFILE[id], id);
    const p = SP.PROFILE[id];
    assert.ok(p.usd >= 0 && p.usd <= 1 && p.usdCost >= 0 && p.usdCost <= 1 && p.risks.length >= 2, id);
    E.newGame({ name: 'A', co: 'K', city: 'Pune', sector: id, year: 2026, seed: 1, now, demo: true } as any);
    const pv = E.sectorPreview(id)!;
    assert.ok(pv.profile.market && pv.profile.margin && pv.profile.currency, id);
  }
  assert.match(E.sectorPreview('aiglobal')!.profile.currency, /dollars/);
  assert.equal(E.sectorPreview('razor')!.profile.currency, 'Rupees');
});

test('the rate starts at ₹85, drifts within bounds, and a shock fades', () => {
  const s = { name: 'A', co: 'K', flags: {} as any };
  assert.equal(SP.rateAt(s, 0), 85);
  for (let m = 0; m < 240; m++) { const r = SP.rateAt(s, m); assert.ok(r >= 74 && r <= 96, String(r)); }
  const shocked = { ...s, flags: { fxShock: -0.06, fxShockAt: 10 } };
  const a = SP.rateAt(shocked, 10) - SP.rateAt(s, 10), b = SP.rateAt(shocked, 20) - SP.rateAt(s, 20);
  assert.ok(a < -4 && Math.abs(b) < Math.abs(a) / 3, `${a} ${b}`);
});

test('a locked rate holds for twelve months', () => {
  const s = { name: 'A', co: 'K', flags: { fxLock: 88, fxLockAt: 3 } };
  assert.equal(SP.rateFor(s, 14), 88);
  assert.equal(SP.rateFor(s, 15), SP.rateAt(s, 15));
});

test('dollar revenue moves with the rupee; rupee revenue does not', () => {
  const ai = SP.PROFILE.aiglobal, razor = SP.PROFILE.razor;
  assert.ok(SP.revenueMul(ai, 90) > 1.04 && SP.revenueMul(ai, 80) < 0.96);
  assert.equal(SP.revenueMul(razor, 90), 1);
  assert.ok(SP.costMul(razor, 90) > 1, 'imported blade steel costs more when the rupee weakens');
  assert.equal(SP.dollarsOf(ai, 8_500_000, 85), Math.round(8_500_000 * 0.85 / 85));
});

test('the engine books dollar revenue at the month\'s rate', () => {
  const s: any = E.newGame({ name: 'A', co: 'K', city: 'Pune', sector: 'aiglobal', year: 2026, seed: 5, now, demo: true } as any).state;
  s.phase = 'hq'; s.users = 2000; E.bindView(s);
  const m0 = E.moneyMix()!;
  s.flags.fxShock = 0.08; s.flags.fxShockAt = s.mi; E.bindView(s);
  const m1 = E.moneyMix()!;
  assert.ok(m1.rate > m0.rate);
  assert.equal(m1.dollars, m0.dollars, 'the same dollar invoices');
});
