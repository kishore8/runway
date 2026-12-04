import * as E from '../lib/engine/core.ts';
import { play } from './sim.ts';
const [seed, style, sector, city, country] = process.argv.slice(2);
const seen: string[] = []; let last = '';
const r: any = play(+seed, style as any, sector, city, 2026, country || 'in', (v: any) => {
  if (!v) return;
  if (v.k === 'event' && v.e) { const t = `EVENT ${v.e.title} :: ${String(v.e.text || (v.e.lines || []).map((l: any) => l[0] + ': ' + l[1]).join(' / ')).slice(0, 220)} || ${v.e.c.map((c: any) => c.l).join(' | ')}`; if (t !== last) { seen.push(t); last = t; } }
  else if (v.k === 'scene') { const t = `SCENE ${v.title || ''} :: ${(v.lines || []).map((l: any) => l[0] + ': ' + l[1]).join(' / ').slice(0, 300)}${v.choices ? ' || ' + v.choices.map((c: any) => c.l).join(' | ') : ''}`; if (t !== last) { seen.push(t); last = t; } }
});
const st = r.state;
console.log('END', r.end, 'months', r.months, 'mi', r.gameMonths, 'ch', r.ch, 'twists', st.twists, 'origin', st.origin, 'stuck', r.stuckAt, 'errors', r.log.join(' | '));
console.log('--- story ---'); seen.forEach((s) => console.log(s));
console.log('--- log ---'); (st.log || []).forEach((l: any) => console.log(typeof l === 'string' ? l : (l.t || l.m || JSON.stringify(l)).slice(0, 240)));
