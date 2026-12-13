// How much of a game's result comes from the player's choices, and how much from luck?
// A crossed experiment: for each company, every policy (a play style plus the bot's own random picks)
// meets every world (the game's luck seed). Variance in the result is split into a policy part (choices),
// a world part (luck) and the rest (choices and luck mixing).
// Run:  node --experimental-strip-types --import ./tests/setup.ts --no-warnings tests/choice-share.ts run <shard> <shards> > part.jsonl
//       node --experimental-strip-types tests/choice-share.ts sum part*.jsonl
import { readFileSync } from 'node:fs';

const COMPANIES = [
  { sector: 'saas', city: 'Bengaluru', year: 2026 },
  { sector: 'food', city: 'Mumbai', year: 2026 },
  { sector: 'upi', city: 'Delhi NCR', year: 2019 },
  { sector: 'coffee', city: 'Pune', year: 2026 },
];
const STYLES = ['diligent', 'risky', 'lazy'] as const;
const BOTS = [11, 29];          // two players per style, making different picks
const WORLDS = (process.env.WORLDS || '1,2,3,4,5,6,7,8,9,10,11,12').split(',').map(Number);

/* a continuous result: how far the company got (0 to about 10) */
export function score(r: any) {
  const st = r.state, peak = Math.max(1, st.peak || 0);
  const win = r.listed || (r.end === 'acq' && (st.payout || 0) > 0);
  return Math.log10(peak) + (win ? 2 : 0) + (r.end === 'broke' ? -1 : 0);
}

const mode = process.argv[2];
if (mode === 'run') {
  const { play } = await import('./sim.ts');
  const shard = +process.argv[3], shards = +process.argv[4];
  let k = 0;
  for (const [ci, c] of COMPANIES.entries()) for (const style of STYLES) for (const b of BOTS) for (const w of WORLDS) {
    if (k++ % shards !== shard) continue;
    const seed = 5000 + ci * 100 + w;
    const r: any = play(seed, style as any, c.sector, c.city, c.year, 'in', undefined, { botSeed: b * 1000 + ci });
    const win = r.listed || (r.end === 'acq' && (r.state.payout || 0) > 0);
    console.log(JSON.stringify({ ci, style, bot: b, world: w, score: score(r), win: win ? 1 : 0, end: r.end, peak: r.state.peak || 0 }));
  }
} else if (mode === 'sum') {
  const rows = process.argv.slice(3).flatMap((f) => readFileSync(f, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)));
  const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);
  const out: any = {};
  for (const key of ['score', 'win'] as const) {
    let ssP = 0, ssW = 0, ssT = 0;
    for (let ci = 0; ci < COMPANIES.length; ci++) {
      const R = rows.filter((r) => r.ci === ci), g = mean(R.map((r) => r[key]));
      const pol = [...new Set(R.map((r) => r.style + r.bot))], wor = [...new Set(R.map((r) => r.world))];
      for (const p of pol) ssP += wor.length * (mean(R.filter((r) => r.style + r.bot === p).map((r) => r[key])) - g) ** 2;
      for (const w of wor) ssW += pol.length * (mean(R.filter((r) => r.world === w).map((r) => r[key])) - g) ** 2;
      for (const r of R) ssT += (r[key] - g) ** 2;
    }
    out[key] = { choices: ssP / ssT, luck: ssW / ssT, mixed: 1 - (ssP + ssW) / ssT };
  }
  const pct = (x: number) => Math.round(x * 100) + '%';
  console.log('games', rows.length);
  for (const k of ['score', 'win']) console.log(`${k === 'score' ? 'how far the company got' : 'win or not'}: choices ${pct(out[k].choices)}, luck ${pct(out[k].luck)}, both mixed ${pct(out[k].mixed)}`);
  for (const s of STYLES) { const R = rows.filter((r) => r.style === s); console.log(`${s}: wins ${R.filter((r) => r.win).length}/${R.length}, average score ${mean(R.map((r) => r.score)).toFixed(2)}`); }
  console.log('all wins', pct(mean(rows.map((r) => r.win))));
  // same policy, same company, different worlds: how often does luck alone flip a win into a loss?
  let flips = 0, groups = 0;
  for (let ci = 0; ci < COMPANIES.length; ci++) for (const s of STYLES) for (const b of BOTS) { const R = rows.filter((r) => r.ci === ci && r.style === s && r.bot === b); if (!R.length) continue; groups++; const w = R.filter((r) => r.win).length; if (w > 0 && w < R.length) flips++; }
  console.log(`players whose result depended on luck alone (won in some worlds, lost in others): ${flips} of ${groups}`);
}
