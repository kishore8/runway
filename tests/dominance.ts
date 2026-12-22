/*
 * Finds decision cards where one option is at least as good as another on every stat, and better on one.
 * Such a card is not a decision: everyone picks the same option. Run: npm run dominance
 *
 * It walks every exported card the engine knows (events, crises, stories, twists, calendar and country cards),
 * and compares the fixed effects (fx) of each pair of plain options. A gamble (odds), an option with a delayed
 * consequence (later, or a label listed in LATER), or one that sets a flag for a follow-up has costs the numbers
 * do not show, so it is never counted as the winner. Unknown effect keys make a pair incomparable.
 */
import * as E from '../lib/engine/core.ts';
import '../lib/engine/content.ts';
import { LATER } from '../lib/engine/consequences.ts';
import { readdirSync } from 'node:fs';

const HIGHER = new Set(['cash', 'cashPct', 'users', 'usersPct', 'hype', 'morale', 'own', 'boardConf', 'fund', 'ops', 'opsCut', 'trust']);
const PLAIN = new Set(['l', 't', 'fx', 'ops', 'opsCut', 'trust', 'm', 'need', 'id', 'pro', 'con']);
const hidden = (c: any) => !!(c.odds || c.r || c.later || (LATER as any)[c.l] || c.flag || c.set || c.arc || c.act || c.x || c.next);
/* an option's effects: its fx plus the operations score some cards keep beside it (ops, opsCut); no fx means nothing */
const vec = (c: any) => {
  if (!c || typeof c.l !== 'string' || c.odds || c.r || (c.fx && typeof c.fx !== 'object')) return null;
  /* any other effect (slow, hireOps, refer, an AI-judged reply...) is one this check cannot weigh */
  if (Object.keys(c).some((k) => !PLAIN.has(k))) return null;
  const v: Record<string, number> = { ...(c.fx || {}) };
  for (const k of ['ops', 'opsCut', 'trust']) if (typeof c[k] === 'number') v[k] = c[k];
  for (const [k, x] of Object.entries(v)) if (!HIGHER.has(k) || !Number.isFinite(x as number)) return null;
  return v;
};
export function dominated(card: any): [string, string] | null {
  const cs = (card.c || []).filter((c: any) => c && typeof c.l === 'string');
  for (const a of cs)
    for (const b of cs) {
      if (a === b || hidden(a) || hidden(b)) continue;
      const va = vec(a), vb = vec(b);
      if (!va || !vb) continue;
      const ks = new Set([...Object.keys(va), ...Object.keys(vb)]);
      let ge = true, gt = false;
      for (const k of ks) {
        const x = va[k] || 0, y = vb[k] || 0;
        if (x < y) ge = false;
        if (x > y) gt = true;
      }
      if (ge && gt) return [a.l, b.l];
    }
  return null;
}

export async function allCards() {
  const mods: any[] = [E];
  const dirs = ['lib/engine', 'lib/engine/countries'];
  for (const d of dirs)
    for (const f of readdirSync(new URL('../' + d, import.meta.url)))
      if (f.endsWith('.ts')) try { mods.push(await import(`../${d}/${f}`)); } catch { /* not a content module */ }
  const out = new Map<string, any>(), seen = new Set<any>();
  /* cards built by make(x) (calendar, rare events) are built against a sample company */
  const X: any = new Proxy(Object.assign(Object.create({ valueOf: () => 1e8 }), { co: 'Co', rival: 'Rival', mrr: 1e7, money: (n: number) => String(n) }), {
    get: (t, k) => (k in t ? t[k] : k === Symbol.toPrimitive ? undefined : new Proxy({}, { get: (_, j) => (j === Symbol.toPrimitive ? () => 'thing' : 'thing') })),
  });
  const walk = (v: any, depth: number) => {
    if (!v || typeof v !== 'object' || seen.has(v) || depth > 6) return;
    seen.add(v);
    if (typeof v.make === 'function') { try { walk(v.make(X), depth + 1); } catch { /* needs a real company */ } }
    /* card builders kept as plain functions (ops.ts): build them against the sample */
    if (fnOk) for (const k of Object.keys(v)) if (typeof v[k] === 'function' && v[k].length === 1) { try { walk(v[k](X), depth + 1); } catch { /* not a card */ } }
    if (typeof v.title === 'string' && Array.isArray(v.c) && v.c.length >= 2 && !out.has(v.title)) out.set(v.title, v);
    for (const k of Object.keys(v)) { try { walk(v[k], depth + 1); } catch { /* getters */ } }
  };
  let fnOk = false;
  for (const m of mods) for (const k of Object.keys(m)) { try { walk(m[k], 0); } catch { /* skip */ } }
  fnOk = true; seen.clear();
  for (const m of mods.slice(1)) for (const k of Object.keys(m)) if (typeof m[k] === 'object') { try { walk(m[k], 0); } catch { /* skip */ } }
  return [...out.values()];
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const cards = await allCards();
  const bad = cards.map((c) => [c.title, dominated(c)] as const).filter(([, d]) => d);
  for (const [t, d] of bad) console.log(`${t}\n   "${d![0]}" beats "${d![1]}"`);
  console.log(`\n${bad.length} of ${cards.length} cards have an option that is at least as good on every stat.`);
}
