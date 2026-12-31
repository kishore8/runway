// Run by tests/real-year.test.ts in a process of its own: plays set games and prints what each ended in.
import { createHash } from 'node:crypto';
process.argv[1] = 'real-year'; // the simulator plays its own batch only when run as the script
const { play } = await import('./sim.ts');
const h = (s: any) => createHash('sha256').update(JSON.stringify(s)).digest('hex').slice(0, 16);
console.log('clock', new Date().getFullYear());
for (const [seed, style, sector] of [
  [23, 'diligent', 'upi'],
  [1011, 'risky', 'coffee'],
] as const) {
  const r = play(seed, style as any, sector, 'Hyderabad', 2026, 'in', undefined, { maxMi: 40 });
  console.log('game', seed, 'month', r.state.mi, 'news', (r.state.futK || []).join(',') || 'none', h(r.state));
}
