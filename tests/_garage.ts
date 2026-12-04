import * as E from '../lib/engine/core.ts';
const [seed, origin, country, sector] = process.argv.slice(2);
let now = 1_800_000_000_000;
const city = country === 'in' ? 'Pune' : undefined;
let { state }: any = E.newGame({ name: 'A', co: 'Kite', city, sector: sector || 'saas', year: 2026, seed: +seed, now, country, origin } as any);
console.log('twists', state.twists, 'cash', state.cash);
const act = (a: any) => { now += 1500; const r = E.act(state, a, now); if (r.error && !['cash','not now','locked'].includes(r.error)) console.log('ERR', a.type, r.error); state = r.state; return r; };
for (let g = 0; g < 400 && state.phase !== 'over' && state.phase !== 'hq'; g++) {
  E.bindView(state); const p = state.pending;
  if (p) {
    if (p.k === 'scene') { console.log(`  [m${state.month}] SCENE ${p.title || ''}: ${(p.lines || []).map((l: any) => l[0] + ': ' + l[1]).join(' / ').slice(0, 260)}`); if (p.choices) { const i = p.choices.findIndex((c: any) => !c.shut); console.log('     -> ' + p.choices[i].l); act({ type: 'scene', i }); } else act({ type: 'dismiss' }); continue; }
    if (p.k === 'event') { console.log(`  [m${state.month}] EVENT ${p.e.title}: ${(p.e.text || '').slice(0, 200)} || ${p.e.c.map((c: any) => c.l).join(' | ')}`); act({ type: 'ev', i: 0 }); continue; }
    if (p.k === 'quiz') { act({ type: 'ans', i: 0 }); continue; }
    act({ type: 'dismiss' }); continue;
  }
  if (state.out) { console.log(`     => ${state.out.t || ''} | cash ${Math.round(state.cash)} users ${state.users} mrr ${Math.round(E.mrr())}`); act({ type: 'next' }); continue; }
  for (const r of E.dueList().filter((r: any) => !E.pend(r.id) && (r.req || []).every((x: string) => E.done(x))).slice(0, 2)) if (state.cash > E.regCost(r) + 50000) { act({ type: 'file', id: r.id, ...(r.id === 'incorp' ? { v: 'pvt' } : {}) }); if (state.pending?.k === 'quiz') act({ type: 'ans', i: 0 }); }
  if (state.card === 'ai_wait') { state = E.applyAiCard(state, null, 'card', now).state; continue; }
  const card = state.card === 'arc' ? state.arcCard : E.cardById(state.card);
  if (!card) { console.log('NO CARD', state.card); break; }
  const open = card.c.map((c: any, i: number) => ({ c, i })).filter(({ c }: any) => !c.need || E.done(c.need));
  console.log(`[m${state.month}] CARD ${card.title}: ${String(card.text || (card.lines || []).map((l: any) => l[1]).join(' / ')).slice(0, 200)} || ${card.c.map((c: any) => c.l).join(' | ')}`);
  const pick = open[Math.floor((+seed * 7 + state.month) % open.length)];
  console.log('     -> ' + pick.c.l);
  act({ type: 'choose', i: pick.i });
}
console.log('END phase', state.phase, state.end || '', 'month', state.month, 'cash', Math.round(state.cash), 'mrr', Math.round(E.mrr()));
