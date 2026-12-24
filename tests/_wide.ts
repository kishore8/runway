import * as E from '../lib/engine/core.ts';
import { play } from './sim.ts';
import { PACKS } from '../lib/engine/countries/index.ts';
const OR = ['laidoff', 'quit', 'sidehustle', 'student', 'heir', 'returnee', 'serial'];
const styles: any[] = ['diligent', 'lazy', 'risky'];
const out: any[] = []; let n = 0;
const C = (process.argv[2] || 'in,us,uk,sg,ae,ng').split(',');
for (const c of C) {
  E.setCountry(c);
  const secs = (E as any).SECTORS.map((s: any) => s.id), cities = (E as any).CITIES.slice(0, 4);
  for (let k = 0; k < +(process.argv[3] || 12); k++, n++) {
    const st = styles[k % 3], sec = secs[k % secs.length], city = cities[k % cities.length], o = OR[(k + n) % 6];
    const probs: string[] = [];
    let r: any;
    try { r = play(5000 + n, st, sec, city, 2026, c, undefined, { origin: o, report: (a, b) => probs.length < 3 && probs.push(a + ': ' + b) }); }
    catch (e: any) { console.log('CRASH', c, sec, city, o, st, e.message, (e.stack || '').split('\n')[1]); continue; }
    out.push({ c, st, sec, o, end: r.end, mo: r.months, mi: r.gameMonths, ch: r.ch, err: r.log.join(' | '), stuck: r.stuckAt, probs });
  }
}
const by = (f: (r: any) => string) => out.reduce((a: any, r: any) => ((a[f(r)] = (a[f(r)] || 0) + 1), a), {});
console.log('games', out.length, by((r) => r.end));
for (const s of styles) console.log(s, by((r) => (r.st === s ? r.end : '_')));
for (const c of C) console.log(c, by((r) => (r.c === c ? r.end : '_')));
console.log('quick deaths (<=6 months):', out.filter((r) => ['broke', 'burnout'].includes(r.end) && r.mo <= 6).map((r) => `${r.c}/${r.sec}/${r.o}/${r.st}@${r.mo}`).join(' '));
out.filter((r) => r.stuck || r.err || r.end === 'timeout' || r.end === 'STUCK' || r.probs.length).forEach((r) => console.log('PROBLEM', r.c, r.sec, r.o, r.st, r.end, r.stuck, r.err, r.probs.join(' ; ')));
