/* Play many simulated games and collect every decision the player is shown: pending events and scenes, arc cards
   (angel, pilot, buyer...), and inbox decisions. Then check each, as it was shown, for an option that is at least as
   good as another on every stat. "strict": nothing hides a cost. "flag only": the only thing that could hide a cost is
   a flag (a follow-up may or may not exist). */
const R = new URL('..', import.meta.url).pathname.replace(/\/$/, '');
const E: any = await import(R + '/lib/engine/core.ts');
await import(R + '/lib/engine/content.ts');
const { play } = await import(R + '/tests/sim.ts');
const { LINEUP_IN } = await import(R + '/lib/engine/countries/lineup-in.ts');
const { LATER } = await import(R + '/lib/engine/consequences.ts');

const HIGHER = new Set(['cash', 'cashPct', 'users', 'usersPct', 'hype', 'morale', 'own', 'boardConf', 'fund', 'ops', 'opsCut', 'trust']);
const PLAIN = new Set(['l', 't', 'fx', 'ops', 'opsCut', 'trust', 'm', 'need', 'id', 'flag', 'stake', 'hint', 'arc', 'pro', 'con']);
const vec = (c: any) => {
  if (!c || typeof c.l !== 'string' || c.odds || c.r || c.later || LATER[c.l]) return null;
  if (Object.keys(c).some((k) => !PLAIN.has(k))) return null;
  const v: any = { ...(c.fx || {}) };
  for (const k of ['ops', 'opsCut', 'trust']) if (typeof c[k] === 'number') v[k] = c[k];
  for (const [k, x] of Object.entries(v)) if (!HIGHER.has(k) || !Number.isFinite(x as number)) return null;
  return v;
};
function dom(cs: any[]) {
  for (const a of cs) for (const b of cs) {
    if (a === b) continue;
    const va = vec(a), vb = vec(b);
    if (!va || !vb) continue;
    let ge = true, gt = false;
    for (const k of new Set([...Object.keys(va), ...Object.keys(vb)])) { const x = va[k] || 0, y = vb[k] || 0; if (x < y) ge = false; if (x > y) gt = true; }
    if (ge && gt) return { win: a.l, lose: b.l, flagOnly: !!(a.flag) };
  }
  return null;
}
const seen = new Map<string, any>();
const take = (src: string, title: string, c: any[]) => {
  if (!title || !Array.isArray(c) || c.length < 2) return;
  const k = src + '|' + title;
  if (!seen.has(k)) seen.set(k, { src, title, c: JSON.parse(JSON.stringify(c)), n: 0 });
  seen.get(k).n++;
};
const sectors = LINEUP_IN.map((e: any) => (typeof e === 'string' ? e : e.id));
const N = Number(process.argv[2] || 1);
let games = 0;
for (const sector of sectors) for (let k = 0; k < N; k++) for (const style of ['diligent', 'risky']) {
  try {
    play(7000 + k * 13 + sector.length, style, sector, 'Bengaluru', 2026, 'in', undefined, { maxMi: 48, onStep: (s: any) => {
      const p = s.pending;
      if (p && p.k === 'event' && p.e) take('event', p.e.title, p.e.c);
      if (p && p.k === 'scene' && p.choices) take('scene', p.title || p.t || '', p.choices);
      if (s.card === 'arc' && s.arcCard) take('arc', s.arcCard.title, s.arcCard.c);
      for (const m of s.inbox || []) if (!m.res && m.c && m.c.length > 1) take('inbox', m.title, m.c);
    } } as any);
    games++;
  } catch (e) { /* a sim crash is not this audit's business */ }
}
const all = [...seen.values()];
const bad = all.map((x) => ({ ...x, d: dom(x.c) })).filter((x) => x.d);
console.log(`games ${games}, distinct decisions shown ${all.length} (events ${all.filter(x=>x.src==='event').length}, scenes ${all.filter(x=>x.src==='scene').length}, arc ${all.filter(x=>x.src==='arc').length}, inbox ${all.filter(x=>x.src==='inbox').length})`);
for (const x of bad.sort((a, b) => Number(a.d.flagOnly) - Number(b.d.flagOnly) || b.n - a.n))
  console.log(`${x.d.flagOnly ? 'FLAG ' : 'STRICT'} [${x.src}] ${x.title} (seen ${x.n})\n     "${x.d.win}" beats "${x.d.lose}"   ${x.c.map((o: any) => o.l + ' ' + JSON.stringify(o.fx || (o.odds ? 'odds' : ''))).join(' | ')}`);
console.log(`\n${bad.filter(x=>!x.d.flagOnly).length} strict, ${bad.filter(x=>x.d.flagOnly).length} only hidden by a flag`);
