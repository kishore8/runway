import * as E from '../lib/engine/core.ts';
import { play } from './sim.ts';
for (const [sd, st] of [[51, 'diligent'], [52, 'lazy'], [53, 'risky']] as const) {
  const r = play(sd, st as any, 'saas', 'Hyderabad', 2026, 'in');
  E.bindView(r.state); const rc: any = (E as any).reportInfo();
  console.log(st, r.end, rc && rc.overall, rc && rc.areas.map((a: any) => a.n + ':' + a.g).join(' '), '|', rc && rc.focus);
  if (sd === 51) { console.log(rc.areas.map((a: any) => '  ' + a.did).join('\n')); console.log(rc.steps.map((x: any) => '  - ' + x.n + ': ' + x.real).join('\n'), rc.firstHires); }
}
