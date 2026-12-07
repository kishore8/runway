// Fingerprint of whole games: same seeds must give the same games after an engine refactor.
// Run: node --experimental-strip-types --import ./tests/setup.ts --no-warnings tests/_fp.ts <count>
import * as E from '../lib/engine/core.ts';
import { play } from './sim.ts';
import { createHash } from 'node:crypto';
const count = Number(process.argv[2] || 12);
const SECT = E.SECTORS.map((s: any) => s.id), C6 = E.CITIES.slice(0, 6), styles = ['diligent', 'lazy', 'risky'] as const;
for (let n = 0; n < count; n++) {
  const r = play(9000 + n, styles[n % 3] as any, SECT[n % SECT.length], C6[n % 6], 2026, 'in');
  const s = r.state;
  const h = createHash('sha1').update(JSON.stringify({ end: r.end, mi: s.mi, cash: s.cash, users: s.users, log: s.log, br: s.br, hb: s.hb })).digest('hex').slice(0, 12);
  console.log(n, r.end, s.mi, h);
}
