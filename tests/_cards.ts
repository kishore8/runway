import * as E from '../lib/engine/core.ts';
import { readFileSync } from 'node:fs';
const X: any = E;
const g = E.newGame({ name: 'A', co: 'B', city: 'Bengaluru', sector: 'saas', year: 2026, seed: 1, now: 1.8e12, country: 'in' } as any).state;
E.bindView(g);
const src = readFileSync('lib/engine/core.ts', 'utf8');
const ids = [...src.slice(src.indexOf('const G=['), src.indexOf('const G=[') + 200000).matchAll(/\{id:'([a-z0-9_]+)'/g)].map((m) => m[1]);
for (const id of [...new Set(ids)]) {
  const c = X.cardById ? X.cardById(id) : null; if (!c || !c.c) continue;
  const free = c.c.filter((x: any) => { const f = x.fx || {}; const cash = typeof f.cash === 'number' ? f.cash : 0; return cash > 0 && !x.odds; });
  if (free.length) console.log(id, '|', c.title, '|', free.map((x: any) => `${x.l} (+${x.fx.cash}${x.fx.morale ? ' m' + x.fx.morale : ''}${x.fx.own ? ' own' + x.fx.own : ''})`).join(' || '), c.when ? '[when]' : '', c.need ? '[need]' : '');
}
