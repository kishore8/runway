// Saved games for the city shots (tests/ui/city-shots.py): the 3D garage, and a grown company in each city named.
// Every city has its own 3D map, so a change to the city should be looked at in more than Bengaluru.
//   node --experimental-strip-types --import ./tests/setup.ts tests/ui/make-city-states.ts /tmp/city Mumbai Hyderabad
import { writeFileSync } from 'node:fs';
import { play } from '../sim.ts';
import { CITIES, open, sideOf } from '../../lib/engine/turf.ts';
const out = process.argv[2] || '/tmp/ui';
const saved: string[] = [];
// the garage once the co-founder card is answered: before that the screen shows the founder's portrait, not the 3D garage
{
  let home: any = null;
  play(4242, 'diligent', 'skincare', 'Bengaluru', 2026, 'in', undefined, { maxMi: 6, onStep: (s: any) => {
    if (!home && s.phase === 'garage' && s.card !== 'cofounder' && !s.pending) home = JSON.parse(JSON.stringify(s));
  } });
  if (home) { writeFileSync(`${out}/s_garage_home.json`, JSON.stringify(home)); saved.push('garage_home'); }
}
// the city being fought over (HQ level 7): every district must be told apart from the air, in every light
{
  let s: any = null;
  play(4242, 'diligent', 'skincare', 'Bengaluru', 2026, 'in', undefined, { maxMi: 40, onStep: (x: any) => {
    if (!s && x.phase === 'hq' && (x.mi || 0) >= 30 && !x.pending) s = JSON.parse(JSON.stringify(x));
  } });
  if (!s) throw new Error('no grown company in Bengaluru');
  Object.assign(s.b.find((b: any) => b.t === 'hq'), { lvl: 7, up: 0 });
  const share = [80, 20, 50, 75, 25, 85, 50, 15], roll = () => 0.5;
  s.turf = open(s.city, { price: 50, service: 50, product: 50, name: 50 }, 0.4, s.mi, roll);
  CITIES[s.city].forEach((d, i) => { s.turf.d[d.id] = share[i]; s.turf.held[d.id] = sideOf(share[i]); });
  writeFileSync(`${out}/s_districts.json`, JSON.stringify(s));
  saved.push('districts');
}
for (const city of process.argv.slice(3)) {
  let late: any = null;
  play(4242, 'diligent', 'skincare', city, 2026, 'in', undefined, { maxMi: 40, onStep: (s: any) => {
    if (!late && s.phase === 'hq' && (s.mi || 0) >= 30 && !s.pending) late = JSON.parse(JSON.stringify(s));
  } });
  // a city nobody can start in quietly becomes Bengaluru, and the picture would carry the wrong name
  if (!late || late.city !== city) throw new Error(`no grown company in ${city}: a new company cannot start there`);
  const slug = city.toLowerCase().replace(/[^a-z]+/g, '-');
  writeFileSync(`${out}/s_city_${slug}.json`, JSON.stringify(late));
  saved.push(slug);
}
console.log('saved', saved.join(','));
