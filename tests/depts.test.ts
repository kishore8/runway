import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
const T0 = Date.UTC(2026, 11, 4, 5, 0);

test('the company view lists every department, in the garage and on the campus', () => {
  for (const [country, sector, demo] of [['in', 'saas', false], ['in', 'saas', true], ['uk', 'prop', true], ['us', 'aiapp', true], ['ng', 'agri', false]] as any) {
    const { state } = E.newGame({ name: 'A', co: 'K', city: undefined, sector, year: 2026, seed: 3, now: T0, country, demo } as any);
    E.bindView(state);
    const d: any = (E as any).deptInfo();
    assert.ok(d && d.list.length >= 6, `${country}/${sector}: departments listed`);
    for (const x of d.list) {
      assert.ok(x.n && x.what && x.metric && x.note, `${x.k} is described`);
      assert.ok(Number.isFinite(x.h) && x.h >= 0 && x.h <= 100, `${x.k} health in range`);
      assert.ok(!/undefined|NaN/.test(JSON.stringify(x)), `${x.k} has no missing values`);
    }
    if (state.phase === 'hq') assert.ok(d.list.some((x: any) => x.k === 'sup') && d.list.some((x: any) => x.k === 'ops' || !state.clim));
  }
});
