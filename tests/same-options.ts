/* Lists the decisions where two options read exactly alike on the card: same pros, same cons, same cost. Not a decision. */
import * as E0 from '../lib/engine/core.ts';
import '../lib/engine/content.ts';
import { play } from './sim.ts';
import { LINEUP_IN } from '../lib/engine/countries/lineup-in.ts';
const E: any = E0;
/** Everything the player can read about an option, except its name. */
export const reads = (c: any, all: any[], m?: any) => {
  const p = E.choicePreview(c, m), s = E.choiceSides(c, all, m);
  return JSON.stringify([c.odds ? E.oddsWord(E.oddsNow(c).p) : '', p?.spend || 0, p?.ups || [], p?.downs || [], !!p?.later, p?.either || [], s]);
};
export function twins(per = 1, months = 40) {
  const out = new Map<string, number>();
  let g = 0, cards = 0;
  const look = (title: string, cs: any[], m?: any) => {
    if (!Array.isArray(cs) || cs.length < 2) return;
    cards++;
    const r = cs.map((c) => (c.sell || c.shut || c.pe || c.act === 'hire' || c.fight || c.buyout || c.sme || c.leader || c.retire ? c.l : reads(c, cs, m)));
    r.forEach((x, i) => { const j = r.indexOf(x); if (j < i) { const k = `${title.replace(/^[A-Z]\S+ [A-Z]\S+ /, 'NAME ')}: “${cs[j].l}” = “${cs[i].l}”`.replace(/[\d.,]+/g, '#'); out.set(k, (out.get(k) || 0) + 1); } });
  };
  for (const e of LINEUP_IN as any[]) for (let k = 0; k < per; k++) {
    const once = new Set<string>(), fresh = (id: string) => !once.has(id) && !!once.add(id);
    play(9100 + k * 31 + g, g % 2 ? 'risky' : 'diligent', typeof e === 'string' ? e : e.id, E.CITIES[g % 6], 2026, 'in', undefined, { site: g % 3, hire: g % 2, hold: true, maxMi: months, onStep: (s: any) => {
      const p = s.pending;
      if (p?.k === 'event' && fresh(s.mi + p.e.title)) look(p.e.title, p.e.c);
      if (p?.k === 'scene' && p.choices && fresh(s.mi + (p.title || p.t))) look(p.title || p.t, p.choices);
      if (s.phase === 'garage' && !s.out && !p && s.card) { const c = s.card === 'arc' ? s.arcCard : E.cardById(s.card); if (c?.c && fresh(s.mi + s.card)) look(c.title, c.c); }
      for (const m of s.inbox || []) if (!m.res && m.c?.length > 1 && fresh('i' + m.id)) look(m.title, m.c, m);
    } } as any);
    g++;
  }
  return { cards, list: [...out].sort((a, b) => b[1] - a[1]) };
}
if (process.argv[1]?.endsWith('same-options.ts')) {
  const r = twins(Number(process.argv[2] || 1), Number(process.argv[3] || 40));
  console.log(`${r.cards} decisions, ${r.list.reduce((a, x) => a + x[1], 0)} with two options that read alike`);
  for (const [k, n] of r.list) console.log(String(n).padStart(3), k);
}
