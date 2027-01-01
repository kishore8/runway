// A software company competes for the same customer groups from its first month to its last. A playtest on 1 January 2027 won
// "Whitefield" and "Koramangala" in the garage and then found "Startups" and "Agencies" on the campus: the same two markets.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
import * as Turf from '../lib/engine/turf.ts';
import { marketNamed, online } from '../lib/engine/markets.ts';
import { streetLine, streetSays } from '../lib/client/race-screen.ts';
import { play } from './sim.ts';

const X = E as any, C = 'Bengaluru', esc = (s: any) => String(s);
const places = Turf.CITIES[C].map((d) => d.n);
function game(sector: string) {
  const garage: any[] = []; let hq: any = null;
  play(8003, 'diligent', sector, C, 2026, 'in', undefined, { maxMi: 40, onStep: (s: any) => {
    if (s.phase === 'garage' && s.home && !garage.some((x) => x.mi === s.mi && !!x.out === !!s.out)) garage.push(structuredClone(s));
    if (!hq && s.phase === 'hq' && s.turf) hq = structuredClone(s);
  } } as any);
  return { garage, hq };
}
const said = (s: any) => { X.bindView(s); const h = X.homeView(), r = X.raceView(); return { h, text: [streetLine(h, { esc }), r?.district?.n, r?.last?.why, ...(r?.hand || []).map((x: any) => x.street)].join(' | ') }; };

for (const sector of ['saas', 'edtech', 'insure', 'gaming', 'aiglobal'])
  test(`${sector}: no district of the city is named as something won or lost, and the names are the campus's own`, () => {
    const { garage, hq } = game(sector);
    assert.ok(online(sector) && garage.length > 2);
    for (const s of garage) {
      const { h, text } = said(s);
      assert.equal(h.online, true);
      assert.equal(h.at, marketNamed(sector, C, s.home.l[s.home.at].id));
      for (const p of places) assert.ok(!text.includes(p), `${p} in: ${text}`);
      assert.doesNotMatch(text, /Your streets/);
    }
    const logs = JSON.stringify((hq || garage.at(-1)).log || []);
    for (const p of places) assert.ok(!logs.includes(`${p} is yours`) && !logs.includes(`holds ${p}`), p);
    assert.match(streetSays(said(garage[0]).h, 0), /online/);
    if (!hq) return;
    X.bindView(hq);
    const v = X.turfView();
    assert.equal(v.remote, true);
    assert.deepEqual(v.list.map((d: any) => d.n), said(garage[0]).h.list.map((d: any) => d.n), 'garage and campus name the same markets');
  });

test('a business that sells on the ground still fights for its streets', () => {
  const { garage } = game('coffee'), { h, text } = said(garage[0]);
  assert.equal(h.online, false);
  assert.equal(h.at, places[0]);
  assert.match(text, /Your streets in Bengaluru/);
});
