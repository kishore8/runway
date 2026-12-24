/* Play many simulated games and list every option the player was shown that has no reason to pick it, or no reason not to.
   A pro is anything it helps, money it brings in, or being free today. A con is anything it hurts, what it costs, a loss if
   the gamble fails, or something that comes back later. Run: npm run audit:pros [games per sector] [months] */
import * as E0 from '../lib/engine/core.ts';
import '../lib/engine/content.ts';
import { play } from './sim.ts';
import { LINEUP_IN } from '../lib/engine/countries/lineup-in.ts';
const E: any = E0;

export type Side = { pro: boolean; con: boolean };
/** What the option's own card says, judged the way the player reads it. */
export function sides(c: any, all: any[], m?: any): Side {
  /* selling, listing and fighting the board carry their terms in words on their own cards */
  if (['sell', 'pe', 'retire', 'leader', 'fight', 'buyout', 'sme', 'mergeEq', 'defend'].some((k) => c[k]) || c.act === 'hire') return { pro: true, con: true };
  const p = E.choicePreview(c, m), x = E.choiceSides(c, all, m);
  return { pro: !!x.pro || !!p?.ups.length, con: !!x.con || !!p && (p.spend > 0 || p.downs.length > 0 || !!p.later) };
}
const seen = new Map<string, { src: string; title: string; l: string; miss: string; n: number }>();
let shown = 0;
const take = (src: string, title: string, cs: any[], m?: any) => {
  if (!Array.isArray(cs) || cs.length < 2) return;
  for (const c of cs) {
    shown++;
    const s = sides(c, cs, m);
    if (s.pro && s.con) continue;
    const miss = !s.pro && !s.con ? 'neither' : !s.pro ? 'no pro' : 'no con',
      k = `${src}|${title}|${c.l}|${miss}`.replace(/₹[\d.,]+\s?(Cr|L|k)?/g, '₹#').replace(/\d+/g, '#');
    const x = seen.get(k) || { src, title, l: c.l, miss, n: 0 };
    x.n++;
    seen.set(k, x);
  }
};
export function audit(perSector = 1, months = 40) {
  let games = 0;
  for (const e of LINEUP_IN as any[])
    for (let k = 0; k < perSector; k++) {
      const once = new Set<string>();
      const fresh = (id: string) => !once.has(id) && !!once.add(id);
      play(8100 + k * 17 + games, games % 2 ? 'risky' : 'diligent', typeof e === 'string' ? e : e.id, E.CITIES[games % 6], 2026, 'in', undefined, {
        site: games % 3, hire: games % 2, hold: true, maxMi: months,
        onStep: (s: any) => {
          const p = s.pending, at = `${s.mi}`;
          if (p?.k === 'event' && p.e && fresh('e' + at + p.e.title)) take('event', p.e.title, p.e.c);
          if (p?.k === 'scene' && p.choices && fresh('s' + at + (p.title || p.t))) take('scene', p.title || p.t || '', p.choices);
          if (s.phase === 'garage' && !s.out && !p && s.card) {
            const card = s.card === 'arc' ? s.arcCard : E.cardById(s.card);
            if (card?.c && fresh('g' + at + s.card)) take('garage', card.title, card.c);
          }
          for (const m of s.inbox || []) if (!m.res && m.c?.length > 1 && fresh('i' + m.id)) take('inbox', m.title, m.c, m);
        },
      } as any);
      games++;
    }
  return { games, shown, missing: [...seen.values()].sort((a, b) => b.n - a.n) };
}
if (process.argv[1]?.endsWith('pros-cons-audit.ts')) {
  const r = audit(Number(process.argv[2] || 1), Number(process.argv[3] || 40));
  const by = (m: string) => r.missing.filter((x) => x.miss === m).reduce((a, x) => a + x.n, 0);
  console.log(`${r.games} games, ${r.shown} options shown · no pro ${by('no pro')} · no con ${by('no con')} · neither ${by('neither')}`);
  for (const x of r.missing) console.log(`${x.miss.padEnd(8)} ${String(x.n).padStart(3)}  [${x.src}] ${x.title} → ${x.l}`);
}
