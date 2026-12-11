import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';

/* Realistic money scenarios: every one builds from the company's own numbers, reads cleanly,
   and every choice changes cash in a way the ledger records. */
const T0 = 1_800_000_000_000;
const BAD = /NaN|undefined|Infinity|\[object/;

test('money scenarios build cleanly for every business type and country', () => {
  let made = 0;
  for (const country of ['in', 'us', 'uk']) {
    (E as any).setCountry(country);
    const cities = country === 'in' ? E.CITIES : (E as any).PACKS[country].cities;
    for (const sec of (E.SECTORS as any[]).filter((x) => !x.hidden)) {
      const s: any = E.newGame({ name: 'Asha', co: 'TestCo', city: cities[0], sector: sec.id, year: 2026, seed: 3, now: T0, demo: true, lvl: 3, country } as any).state;
      s.phase = 'hq'; s.users = 20000; s.mi = 30; s.staff = { eng: 4, sup: 2 }; s.flags = s.flags || {};
      E.bindView(s);
      const T = (E as any)._test;
      for (const ch of T.chal()) {
        let ok = false; try { ok = ch.when(); } catch { ok = false; }
        if (!ok) continue;
        const e = ch.make(); made++;
        const txt = JSON.stringify(e);
        assert.doesNotMatch(txt, BAD, `${country}/${sec.id}: ${e.title}`);
        if (country !== 'in') assert.doesNotMatch(e.text, /₹|lakh|crore/, `${country}: ${e.text}`);
        for (const c of e.c) for (const fx of [c.fx, c.win?.fx, c.lose?.fx].filter(Boolean)) for (const v of Object.values(fx)) assert.ok(Number.isFinite(v as number), `${e.title}: ${c.l} has a bad number`);
      }
    }
  }
  (E as any).setCountry('in');
  assert.ok(made >= 30, `built ${made} scenarios`);
});

test('riders and warehouse events only reach businesses that have them', async () => {
  const { H_MORE } = await import('../lib/engine/scenarios.ts');
  const valid = ['software', 'fintech', 'marketplace', 'brand', 'food', 'hardware', 'health', 'edu', 'property'];
  for (const e of H_MORE as any[]) if (e.arch) for (const a of e.arch) assert.ok(valid.includes(a), `${e.title}: ${a}`);
  for (const t of ['A heatwave', 'Mumbai floods', 'Labour inspection']) {
    const e = (H_MORE as any[]).find((x) => x.title === t);
    assert.ok(e.arch && !e.arch.includes('property') && !e.arch.includes('software'), t);
  }
});

test('the edtech sector card reads right for a solo founder', () => {
  // the edtech sector card is always the first card, before any hire: it may not assume a call centre
  const calls = (E as any).cardById('s_edtech');
  assert.ok(!/telecaller|call centre/i.test(JSON.stringify(calls)), 'no in-house call centre for a solo founder');
});
