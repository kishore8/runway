import * as E from '../lib/engine/core.ts';
import { play } from './sim.ts';
const r: any = play(+process.argv[2], process.argv[3] as any, process.argv[4], process.argv[5], +process.argv[6]);
const s = r.state; E.bindView(s);
console.log(r.end, 'mi', s.mi, 'cash', s.cash, 'mrr', E.mrr(), 'users', s.users, 'payroll', E.payroll(), 'ops', (E as any)._test.opsCost(), 'heads', E.heads(), 'loans', JSON.stringify(s.loans), 'pending', JSON.stringify(s.pending)?.slice(0, 200), 'card', s.card, 'lev', JSON.stringify(s.lev), 'ap', s.ap, s.apM, s.ultAt, s.ultOpen, JSON.stringify((E as any)._test.mDist?.() || null));
console.log((s.log || []).slice(0, 15).map((l: any) => typeof l === 'string' ? l : l.t).join('\n'));
