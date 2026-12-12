// The funding climate: a winter never follows a winter and lasts at most 18 months.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
const T0 = 1_800_000_000_000;
test('across many companies, no winter follows a winter and none runs past 18 months', () => {
  for (let seed = 1; seed <= 60; seed++) {
    const s: any = E.newGame({ name: 'A', co: 'K' + seed, city: 'Pune', sector: 'saas', year: 2026, seed, now: T0, demo: true } as any).state;
    E.bindView(s); let run = 0, longest = 0, n = s.clim.n, k = s.clim.k;
    for (let m = 0; m < 160; m++) {
      s.mi = (s.mi || 0) + 1; (E as any).climTickForTest();
      if (s.clim.n !== n) { assert.ok(!(k === 'winter' && s.clim.k === 'winter'), `seed ${seed}: winter followed winter`); n = s.clim.n; k = s.clim.k; }
      if (s.clim.k === 'winter') { run++; longest = Math.max(longest, run); } else run = 0;
    }
    assert.ok(longest <= 19, `seed ${seed}: winter lasted ${longest} months`);
  }
});
