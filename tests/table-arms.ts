// The leadership table, measured: the same companies with nobody at the table and with different people at it.
// Run: node --experimental-strip-types --import ./tests/setup.ts --no-warnings tests/table-arms.ts [seeds] [only these arms]
// People are brought in from outside the way a player does it (the `seat` move), so their fees and pay are paid.
import * as E from '../lib/engine/core.ts';
import { play } from './sim.ts';
const X = E as any, N = Number(process.argv[2]) || 3, ONLY = process.argv[3]?.split(',');
type Arm = { want?: Record<string, string>; tend?: boolean; /** let them book the month's plan for the works too, which the simulator's founder never does by hand */ plan?: boolean };
const ARMS: Record<string, Arm> = {
  nobody: {},
  'cfo profit': { want: { cfo: 'profit' } },
  'cpo growth': { want: { cpo: 'growth' } },
  'cfo+cpo agree': { want: { cfo: 'growth', cpo: 'growth' } },
  'cfo+cpo quarrel, left': { want: { cfo: 'profit', cpo: 'growth' } },
  'cfo+cpo quarrel, tended': { want: { cfo: 'profit', cpo: 'growth' }, tend: true },
  'all six, mixed, tended': { want: { cfo: 'profit', cto: 'quality', coo: 'profit', cpo: 'growth', cro: 'growth', chro: 'people' }, tend: true },
  'all six, mixed, left': { want: { cfo: 'profit', cto: 'quality', coo: 'profit', cpo: 'growth', cro: 'growth', chro: 'people' } },
  'plan: cfo+cpo, tended': { want: { cfo: 'profit', cpo: 'growth' }, tend: true, plan: true },
  'all six growth': { want: { cfo: 'growth', cto: 'growth', coo: 'growth', cpo: 'growth', cro: 'growth', chro: 'growth' } },
  'all six profit': { want: { cfo: 'profit', cto: 'profit', coo: 'profit', cpo: 'profit', cro: 'profit', chro: 'profit' } },
};
const SECTORS = ['saas', 'qcom', 'coffee', 'insure', 'logistics', 'edtech', 'skincare', 'health'];
const mid = (l: number[]) => { const s = l.slice().sort((a, b) => a - b); return s.length ? s[Math.floor(s.length / 2)] : 0; };
for (const [name, arm] of Object.entries(ARMS)) {
  if (ONLY && !ONLY.some((o) => name.startsWith(o.replace(/_/g, ' ').replace('.', ',')))) continue;
  const out: any[] = [];
  let hired = 0, odds = 0, months = 0;
  for (const sector of SECTORS) for (let k = 0; k < N; k++) {
    let at = -1, seen: any = null;
    const r: any = play(5200 + k * 17, 'diligent', sector, 'Hyderabad', 2026, 'in', undefined, { maxMi: Number(process.env.MONTHS) || 110, onStep: (s: any) => {
      if (s.phase !== 'hq' || s.mi === at) return;
      at = s.mi; seen = { cash: s.cash, users: s.users, own: s.own };
      const now = s.ts + 1;
      for (const [key, want] of Object.entries(arm.want || {})) {
        if (s.mandates?.[key] && (s.ppl || []).some((p: any) => p.id === s.mandates[key].pid)) continue;
        X.bindView(s);
        const x = X.tableInfo()?.seats.find((q: any) => q.key === key);
        if (!x?.open || !x.outside[0]?.ok || X.mrr() < 12 * x.outside[0].pay) continue;
        const a = X.act(s, { type: 'seat', t: key, i: 0, k: x.outside[0].q % 100, ...(arm.plan ? {} : { budget: 1 }) }, now);
        if (a.error) continue;
        for (const f of Object.keys(s)) if (!(f in a.state)) delete s[f];
        Object.assign(s, a.state); hired++;
        s.ppl.at(-1).want = want;
      }
      if (arm.want) {
        X.bindView(s); const v = X.tableInfo(); months++;
        if (v?.rows.some((q: any) => q.odds)) odds++;
        const q = v?.rows[0];
        if (arm.tend && q && q.v >= 35) { const a = X.act(s, { type: 'seat', t: q.a, r: q.b, on: true }, now); if (!a.error) Object.assign(s, a.state); }
      }
    } } as any);
    out.push({ end: r.end, win: X.endWin(r.state), mi: r.gameMonths, worth: r.val ?? 0, ...seen });
  }
  const n = out.length, c = (f: (x: any) => boolean) => out.filter(f).length;
  console.log(name.padEnd(26), `games ${n} | won ${c((x) => x.win)} | broke ${c((x) => x.end === 'broke')} | burnout ${c((x) => x.end === 'burnout')} | ousted ${c((x) => x.end === 'ousted')} | months ${mid(out.map((x) => x.mi))} | customers ${mid(out.map((x) => Math.round(x.users || 0)))} | cash ${Math.round(mid(out.map((x) => x.cash || 0)) / 1e5)}L | hired ${hired} | months at odds ${odds}/${months}`);
}
