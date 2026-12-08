import * as E from '../lib/engine/core.ts';
import { play } from './sim.ts';
import { PACKS } from '../lib/engine/countries/index.ts';
import { loc } from '../lib/engine/countries/base.ts';
const [seed, country, sector, city, origin] = process.argv.slice(2);
// show the text as the player sees it: localised for countries other than India
const L = (t: string) => (country && country !== 'in' && (PACKS as any)[country] ? loc((PACKS as any)[country], t) : t);
const seen = new Set<string>(); let lastMi = -1, lastCh = -1; const lines: string[] = [];
const fmt = (s: any) => `cash ${E.money ? (E as any).money?.(s.cash) ?? Math.round(s.cash) : Math.round(s.cash)}`;
const r: any = play(+seed, 'diligent', sector, city, 2026, country, undefined, { origin, onStep: (s: any) => {
  const key = (x: string) => { if (!seen.has(x)) { seen.add(x); lines.push(`[${s.phase} m${s.mi ?? s.month}] ${L(x)}`); } };
  if (s.phase === 'garage' && s.card) { const c = s.card === 'arc' ? s.arcCard : E.cardById(s.card); if (c) key(`CARD ${c.title}: ${c.text || (c.lines || []).map((l: any) => l[1]).join(' / ')} || ${c.c.map((x: any) => x.l).join(' | ')}`); }
  if (s.out) key(`  -> ${s.out.t || ''}`);
  const p = s.pending;
  if (p?.k === 'event') key(`EVENT ${p.e.title}: ${p.e.text || (p.e.lines || []).map((l: any) => l[0] + ': ' + l[1]).join(' / ')} || ${p.e.c.map((x: any) => x.l).join(' | ')}`);
  if (p?.k === 'scene') key(`SCENE ${p.title}: ${(p.lines || []).map((l: any) => l[0] + ': ' + l[1]).join(' / ')}${p.choices ? ' || ' + p.choices.map((x: any) => x.l).join(' | ') : ''}`);
  if (p && !['event', 'scene'].includes(p.k)) key(`MODAL ${p.k}${p.g ? ' ' + p.g.n : ''}`);
  for (const m of (s.inbox || []).slice(0, 4)) key(`INBOX ${m.title} (${m.from || ''}): ${String(m.text || '').replace(/\n/g, ' / ').slice(0, 260)}${m.c ? ' || ' + m.c.map((x: any) => x.l).join(' | ') : ''}`);
  if ((s.mi ?? 0) !== lastMi && (s.mi ?? 0) % 6 === 0) { lastMi = s.mi; E.bindView(s); lines.push(`   ~ m${s.mi} ${s.phase} cash ${Math.round(s.cash)} mrr ${Math.round(E.mrr())} users ${Math.round(s.users)} morale ${Math.round(s.morale)} hype ${Math.round(s.hype)} ch ${s.ch} goal ${s.goal} team ${s.phase === 'hq' ? E.heads() : s.team}`); }
} });
if (city && r.state.city !== city) console.log(`NOTE: city ${city} is locked for a new founder; the game used ${r.state.city}`);
console.log('RESULT', r.end, 'months', r.months, 'game months', r.gameMonths, 'chapter', r.ch, 'twists', r.state.twists, 'stuck', r.stuckAt, 'errors', r.log.join(' | '));
lines.forEach((l) => console.log(l));
