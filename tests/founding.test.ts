import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
import { groups, markets } from '../lib/founding.ts';

test('every home choice is playable and city comparisons match the Indian simulation', () => {
  E.setCountry('in');
  const ids = groups.flatMap(g => g.ideas.map(i => i[0])).sort();
  assert.deepEqual(ids, E.SECTORS.filter((s:any) => !s.hidden).map((s:any) => s.id).sort());
  assert.deepEqual(Object.keys(markets), E.CITIES.slice(0,6));
  for (const [city, market] of Object.entries(markets)) {
    assert.equal(market.ops, E.CITYP[city].ops);
    for (const id of ids) assert.equal(market.fit[id] || 0, Math.round(100 * (E.CITYP[city].aff[id] || 0)));
  }
});
