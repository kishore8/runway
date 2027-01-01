// What a long company costs: the size of its save, the memory the engine holds, and how long an action and a month take,
// year by year. Run: npm run long (LONG_YEARS=20 for longer). It measures and prints; it does not pass or fail.
// The numbers are this machine's. What matters is whether they grow with the years.
import { play } from './sim.ts';
import * as E from '../lib/engine/core.ts';
const X = E as any, YEARS = Number(process.env.LONG_YEARS || 12), GAMES = Number(process.env.LONG_GAMES || 4);
const gc = (globalThis as any).gc as undefined | (() => void), kb = (n: number) => Math.round(n / 1024);
type Row = { size: number[]; act: number[]; close: number[]; heap: number[]; big: Record<string, number> };
const rows: Record<number, Row> = {};
const med = (a: number[]) => (a.length ? a.slice().sort((x, y) => x - y)[a.length >> 1] : 0), top = (a: number[]) => (a.length ? Math.max(...a) : 0);
const SECTORS = ['qcom', 'saas', 'coffee', 'shoes', 'food', 'upi', 'edtech', 'chips'];
for (let g = 0; g < GAMES; g++) {
  let last = -1;
  play(41 + g, 'diligent', SECTORS[g % SECTORS.length], 'Pune', 2026, 'in', undefined, {
    maxMi: YEARS * 12,
    onStep: (s: any) => {
      if (s.phase !== 'hq' || s.mi === last || s.mi % 3) return;
      last = s.mi;
      const y = Math.floor(s.mi / 12) + 1, r = (rows[y] ||= { size: [], act: [], close: [], heap: [], big: {} }), text = JSON.stringify(s);
      r.size.push(text.length);
      for (const k in s) r.big[k] = Math.max(r.big[k] || 0, JSON.stringify(s[k] ?? null).length);
      const time = (a: any) => { const c = JSON.parse(text); c.pending = null; c.pendingEv = null; c.hold = 1; const t = performance.now(); X.act(c, a, c.ts || 1.8e12); return performance.now() - t; };
      r.act.push(time({ type: 'levers', price: 1 })); r.close.push(time({ type: 'endMonth' }));
      if (gc) { gc(); r.heap.push(process.memoryUsage().heapUsed); }
    },
  } as any);
}
console.log('year | save KB (most) | an action ms (most) | a month ms (most) | engine memory MB');
for (const y of Object.keys(rows).map(Number).sort((a, b) => a - b)) { const r = rows[y]; console.log(`${String(y).padStart(4)} | ${kb(med(r.size))} (${kb(top(r.size))}) | ${med(r.act).toFixed(1)} (${top(r.act).toFixed(0)}) | ${med(r.close).toFixed(1)} (${top(r.close).toFixed(0)}) | ${r.heap.length ? Math.round(med(r.heap) / 1048576) : 'run with --expose-gc'}`); }
const end = rows[Math.max(...Object.keys(rows).map(Number))]; console.log('largest parts of the save at the end:', Object.entries(end.big).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([k, v]) => `${k} ${kb(v)}KB`).join(', '));
