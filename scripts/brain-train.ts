// Train the brain's learned layer from brain_samples rows (or from simulated games).
// Fits, per event kind, a small logistic model: does a game that saw this kind in this state go on to win?
// Output is a candidate LEARNED block for a new weights file. It is never applied automatically:
// a new weights version ships only after the sim stats (tests/_stats.ts) stay near the 10% success target.
//
// Run on exported rows:   node --experimental-strip-types scripts/brain-train.ts rows.json
// Run on simulated games: node --experimental-strip-types --import ./tests/setup.ts scripts/brain-train.ts --sim 60
import { readFileSync } from 'node:fs';
import { VECTOR_KEYS } from '../lib/engine2/brain/features.ts';

type Row = { v: number[]; kind: string; won: boolean };

async function simRows(n: number): Promise<Row[]> {
  const E: any = await import('../lib/engine/core.ts');
  const { play } = await import('../tests/sim.ts');
  const SECT = E.SECTORS.map((s: any) => s.id), styles = ['diligent', 'lazy', 'risky'];
  const out: Row[] = [];
  for (let i = 0; i < n; i++) {
    const r = play(7000 + i, styles[i % 3] as any, SECT[i % SECT.length], E.CITIES[i % 6], 2026, 'in');
    const s = r.state, won = s.end === 'ipo' || (s.end === 'acq' && (s.payout || 0) > 0);
    for (const x of s.bsm || []) out.push({ v: x.v, kind: x.kind, won });
  }
  return out;
}

/** Logistic regression on standardised features, plain gradient descent with L2. Returns weights per raw feature. */
export function fit(rows: Row[], iters = 400, lr = 0.1, l2 = 0.05) {
  const d = VECTOR_KEYS.length, mu = new Array(d).fill(0), sd = new Array(d).fill(0);
  for (const r of rows) r.v.forEach((x, i) => (mu[i] += x / rows.length));
  for (const r of rows) r.v.forEach((x, i) => (sd[i] += (x - mu[i]) ** 2 / rows.length));
  for (let i = 0; i < d; i++) sd[i] = Math.sqrt(sd[i]) || 1;
  const w = new Array(d).fill(0); let b = 0;
  for (let it = 0; it < iters; it++) {
    const gw = new Array(d).fill(0); let gb = 0;
    for (const r of rows) {
      let z = b; for (let i = 0; i < d; i++) z += w[i] * (r.v[i] - mu[i]) / sd[i];
      const e = 1 / (1 + Math.exp(-z)) - (r.won ? 1 : 0);
      gb += e / rows.length; for (let i = 0; i < d; i++) gw[i] += e * (r.v[i] - mu[i]) / sd[i] / rows.length;
    }
    b -= lr * gb; for (let i = 0; i < d; i++) w[i] -= lr * (gw[i] + l2 * w[i]);
  }
  // back to raw feature units, keeping only clear effects, capped so one feature cannot swing a kind more than ~2x
  const raw: Record<string, number> = {};
  VECTOR_KEYS.forEach((k, i) => { if (Math.abs(w[i]) > 0.15) raw[k] = Math.max(-0.7, Math.min(0.7, w[i])) / sd[i]; });
  return raw;
}

async function main() {
  const a = process.argv.slice(2);
  const rows: Row[] = a[0] === '--sim' ? await simRows(Number(a[1] || 30)) : JSON.parse(readFileSync(a[0], 'utf8'));
  const byKind: Record<string, Row[]> = {};
  for (const r of rows) (byKind[r.kind] ||= []).push(r);
  const learned: Record<string, Record<string, number>> = {};
  for (const [k, rs] of Object.entries(byKind)) {
    const wins = rs.filter((r) => r.won).length;
    console.error(`${k}: ${rs.length} samples, ${wins} from winning games`);
    if (rs.length < 200 || wins < 10) continue; // too little to learn from
    learned[k] = fit(rs);
  }
  console.log(JSON.stringify({ samples: rows.length, learned }, null, 1));
}
if (process.argv[1] && process.argv[1].endsWith('brain-train.ts')) main();
