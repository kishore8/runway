import * as E from '../lib/engine/core.ts';
import { play } from './sim.ts';
const [seed, style, sector, city, country, origin] = process.argv.slice(2);
let last = -1;
const r: any = play(+seed, style as any, sector, city, 2026, country, undefined, { origin, onStep: (s: any) => {
  if (s.phase !== 'hq' || s.mi === last) return; last = s.mi; E.bindView(s); const X = E as any;
  const f = s.fin?.months?.slice(-1)[0];
  console.log(`m${s.mi} cash ${Math.round(s.cash/1e5)}L mrr ${Math.round(E.mrr()/1e5)}L payroll ${Math.round(E.payroll()/1e5)}L ops ${Math.round(X._test.opsCost()/1e5)}L heads ${E.heads()} staffN ${X._test.staffN?.()} users ${Math.round(s.users)} budget ${Math.round((s.lev?.budget||0)/1e5)}L wc ${Math.round((s.wc||0)/1e5)}L ap ${Math.round((s.ap||0)/1e5)}L loans ${(s.loans||[]).length} lastnet ${f?Math.round((f.net||0)/1e5):'-'}L items ${f?JSON.stringify(Object.fromEntries(Object.entries(f.items||{}).map(([k,v]:any)=>[k,Math.round(v/1e5)]))):''} pend ${s.pending?.k||''} ${s.pending?.e?.title||''}`);
  console.log('     log: ' + (s.log||[]).slice(0,4).map((l:any)=>(typeof l==='string'?l:(l.m||l.t||JSON.stringify(l)))).join(' || ').slice(0,400));
} });
console.log(r.end, r.gameMonths);
