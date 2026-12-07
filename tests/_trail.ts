import * as E from '../lib/engine/core.ts';
import { play } from './sim.ts';
const r = play(5004, 'lazy' as any, 'saas', 'Bengaluru', 2026, 'in');
const t: any = (E as any).trailInfo(r.state);
console.log(r.end, r.gameMonths, 'series', t.series.length, 'trail', t.trail.length, JSON.stringify(t.counts));
console.log('worst', t.worst.map((x: any) => x.t + ' ' + x.dc).join(' | '));
console.log('best', t.best.map((x: any) => x.t + ' ' + x.dc).join(' | '));
console.log(t.trail.slice(0, 12).map((x: any) => `${x.mi} ${x.k} ${x.t} ${x.dc}`).join('\n'));
