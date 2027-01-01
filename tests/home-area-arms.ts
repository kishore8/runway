// Does it matter where a company begins, and is one place the best for everybody? Plays the same company from each of its three parts
// of the city. Run: node --experimental-strip-types --import ./tests/setup.ts --no-warnings tests/home-area-arms.ts [companies] [online]
import '../lib/engine/content.ts';
import * as E0 from '../lib/engine/core.ts';
import * as Turf from '../lib/engine/turf.ts';
import { online } from '../lib/engine/markets.ts';
import { play } from './sim.ts';
const E = E0 as any, N = Number(process.argv[2]) || 60, secs = E.SECTORS.filter((s: any) => !s.hidden && (process.argv[3] !== 'online' || online(s.id))), cities = Object.keys(Turf.CITIES);
type R = { n: number; campus: number; at: number; users: number; firsts: number };
const by: Record<string, R> = {}; let differ = 0, pairs = 0;
for (let k = 0; k < N; k++) {
  const sec = secs[k % secs.length].id, city = cities[k % 6], res: { f: string; campus: number; users: number; score: number }[] = [];
  for (let area = 0; area < 3; area++) {
    let want = '', campus = 0, users = 0;
    play(81000 + k, (['diligent', 'risky'] as const)[k % 2], sec, city, 2026, 'in', undefined, { hold: true, site: k % 3, hire: k % 2, area, maxMi: 36, onStep: (s: any) => { if (!want && s.homeAt) want = Turf.districtOf(city, s.homeAt)!.f; if (!campus && s.phase === 'hq') { campus = s.mi; } if (s.mi === 12 && !users) users = s.users; } } as any);
    const g = `${online(sec) ? 'online' : 'local '} ${want}`, o = (by[g] ??= { n: 0, campus: 0, at: 0, users: 0, firsts: 0 });
    o.n++; if (campus) { o.campus++; o.at += campus; } res.push({ f: g, campus: campus || 99, users, score: users });
  }
  const m = res.reduce((a, r) => a + r.users, 0) / 3; for (const r of res) by[r.f].users += r.users / Math.max(1, m);
  res.sort((a, b) => b.score - a.score); by[res[0].f].firsts++; pairs++; if (res[0].score > res[2].score * 1.1) differ++;
}
for (const g of Object.keys(by).sort()) { const o = by[g]; console.log(`${g.padEnd(16)} ${o.n} starts · customers after a year ${(100 * o.users / o.n).toFixed(0)}% of the same company's average · campus ${(100 * o.campus / o.n).toFixed(0)}% in month ${(o.at / Math.max(1, o.campus)).toFixed(1)} · best of its three ${(100 * o.firsts / o.n).toFixed(0)}%`); }
console.log(`best and worst start more than 10% apart in ${differ} of ${pairs}`);
