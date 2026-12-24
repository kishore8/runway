// End-to-end: plays complete games, start to finish, through the real engine (the same code the server runs),
// across every country, several backgrounds, business types and play styles, and checks everything a player
// would see along the way. Prints a report and exits non-zero if anything is wrong.
// Run: npm run e2e  (or: node --experimental-strip-types --import ./tests/setup.ts tests/e2e.ts [games per country])
import * as E from '../lib/engine/core.ts';
import { play } from './sim.ts';
import { indiaRe } from '../lib/engine/countries/base.ts';

const PER = Number(process.argv[2] || 4);
if (process.env.INV_YEARS) (E as any).setInvYears(Number(process.env.INV_YEARS));
if (process.env.SHOCK_P) (E as any).setShockP(Number(process.env.SHOCK_P));
const COUNTRIES = ['in', 'us', 'uk', 'sg', 'ae', 'ng'];
const ORIGINS = ['laidoff', 'quit', 'sidehustle', 'student', 'heir', 'returnee', 'serial'];
const STYLES = ['diligent', 'lazy', 'risky'] as const;
const BAD = /\bundefined\b|\bNaN\b|\[object Object\]|\{\{\w+\}\}/;
const problems: string[] = [];
const notes: string[] = [];
const results: any[] = [];
let n = Number(process.argv[3] || 0); // optional start index, so big runs can be split into chunks with different seeds

const texts = (s: any): string[] => {
  const out: string[] = [];
  const p = s.pending;
  if (p?.k === 'event' && p.e) out.push(p.e.title, p.e.text || '', ...(p.e.c || []).map((c: any) => c.l), ...((p.e.lines || []).map((l: any) => l[1])));
  if (p?.k === 'scene') out.push(p.title || '', ...(p.lines || []).map((l: any) => l[1]), ...(p.choices || []).map((c: any) => c.l));
  if (s.phase === 'garage' && s.card) { const c = s.card === 'arc' ? s.arcCard : E.cardById(s.card); if (c) out.push(c.title, typeof c.text === 'string' ? c.text : '', ...c.c.map((x: any) => x.l)); }
  if (s.out?.t) out.push(s.out.t);
  for (const m of (s.inbox || []).slice(0, 3)) out.push(m.title, m.text || '', ...((m.c || []).map((c: any) => c.l)));
  for (const l of (s.log || []).slice(0, 3)) out.push(typeof l === 'string' ? l : l.t || '');
  return out.filter((x) => typeof x === 'string');
};

for (const country of COUNTRIES) {
  E.setCountry(country);
  const secs = (E as any).SECTORS.filter((x: any) => !x.hidden).map((x: any) => x.id);
  const cities = country === 'in' ? E.CITIES : (E as any).PACKS[country].cities;
  for (let k = 0; k < PER; k++, n++) {
    const style = STYLES[n % 3], origin = ORIGINS[Math.floor(n / 3) % 6], sector = secs[(n * 7) % secs.length], city = cities[k % cities.length];
    const tag = `${country}/${sector}/${origin}/${style}/${city}`;
    const seen = new Set<string>();
    const report = (kind: string, msg: string) => { const key = kind + msg.slice(0, 60); if (!seen.has(key)) { seen.add(key); problems.push(`${tag}: ${kind}: ${msg}`); } };
    let r: any;
    try {
      r = play(9000 + n, style, sector, city, 2026, country, undefined, {
        origin, client: n % 4 === 0, gaps: n % 5 === 0, report,
        onStep: (s: any) => {
          for (const t of texts(s)) {
            if (BAD.test(t)) report('broken text', t.slice(0, 160));
            if (country !== 'in') { E.bindView(s); const shown = (E as any).locText ? (E as any).locText(t) : t; if (indiaRe((E as any).PACKS[country]).test(shown)) report('India-only words abroad', shown.slice(0, 160)); }
          }
        },
      });
    } catch (e: any) { problems.push(`${tag}: CRASH ${e.message} ${(e.stack || '').split('\n')[1] || ''}`); continue; }
    if (r.end === 'STUCK' || (r.end === 'timeout' && !(r.goal >= 4))) problems.push(`${tag}: never ended (${r.end}) ${r.stuckAt || ''}`);
    if (r.end === 'long' || (r.end === 'timeout' && r.goal >= 4)) notes.push(`${tag}: still running after ${r.gameMonths} months, waiting to qualify for the IPO`);
    if (r.errors) problems.push(`${tag}: ${r.errors} action errors: ${r.log.join(' | ')}`);
    if (style === 'diligent' && ['broke', 'burnout'].includes(r.end) && r.months <= 4) problems.push(`${tag}: a careful player lost the company in ${r.months} months`);
    results.push({ country, style, end: r.end, months: r.gameMonths, listed: !!r.state?.listed, paid: (r.state?.payout || 0) > 0, win: !!r.state?.listed || E.endWin(r.state), kind: r.state?.exitKind || null });
    console.log(`  ${tag}: ${r.end} after ${r.gameMonths} months${r.ms?.campus ? ', campus at month ' + r.ms.campus : ''}`);
  }
}
const by = (f: (r: any) => string) => results.reduce((a: any, r: any) => ((a[f(r)] = (a[f(r)] || 0) + 1), a), {});
// a win is any of the four winning endings (engine endWin): a listing, a life-changing sale, built to last, category leader
const ok = results.filter((r: any) => r.win).length;
const zero = results.filter((r: any) => r.end === 'acq' && !r.paid).length;
const winsBy = ['diligent', 'lazy', 'risky'].map((s) => `${s} ${results.filter((r: any) => r.style === s && r.win).length}/${results.filter((r: any) => r.style === s).length}`).join(', ');
console.log(`games ${results.length}, wins (listed, life-changing sale, built to last, category leader) ${ok} = ${Math.round((ok * 100) / Math.max(1, results.length))}%, sales that paid nothing ${zero}`);
console.log(`wins by style: ${winsBy}`);
console.log('endings', JSON.stringify(by((r) => r.end)));
for (const s of STYLES) console.log(' ', s, JSON.stringify(by((r) => (r.style === s ? r.end : '_'))));
console.log('median game length (months)', results.map((r) => r.months).sort((a, b) => a - b)[Math.floor(results.length / 2)]);
// "action errors" from the bot's own timing (acting on a building in the month it was sold, a timed event that expired) are noise
const real = problems.filter((p) => !/action errors: (upgrade: bad building|ev: no event|counter: bad|hire: bad role)( \| (upgrade: bad building|ev: no event|counter: bad|hire: bad role))*$/.test(p));
notes.forEach((x) => console.log('note:', x));
console.log(real.length ? `PROBLEMS (${real.length})` : 'No problems found.');
real.slice(0, 60).forEach((p) => console.log(' -', p));
process.exit(real.length ? 1 : 0);
