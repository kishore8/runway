// npm run parity
// Prints a fingerprint of the save each of these ends in: six whole games by the simulator's players, every archived
// save played six months, and saves with the faults the older repairs are for.
//
// For moving code without changing what it does: run it on main and keep the output, move the code, run it again and
// compare. Any line that differs names a game that no longer ends in the same save. (tests/replay.test.ts shows the
// rules are deterministic, which is what makes the comparison mean something.)
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
const root = new URL('..', import.meta.url).pathname.replace(/\/$/, '');
process.argv[1] = 'parity'; // the simulator plays its own batch only when run as the script
const E: any = await import('../lib/engine/core.ts');
const { play } = await import('./sim.ts');
const h = (s: any) => createHash('sha256').update(JSON.stringify(s)).digest('hex').slice(0, 16);
// (a) whole games by the simulator's players
for (const [seed, style, sector] of [
  [1001, 'lazy', 'upi'],
  [1005, 'risky', 'food'],
  [1006, 'diligent', 'health'],
  [1010, 'lazy', 'ev'],
  [1011, 'risky', 'coffee'],
  [1012, 'diligent', 'saas'],
] as const) {
  const r = play(seed, style as any, sector, 'Pune', 2026);
  console.log('game', seed, style, sector, 'month', r.state.mi, r.state.end, h(r.state));
}
// (b) the archived saves, played six months by a plain player
const dir = root + '/tests/fixtures/saves/';
for (const f of readdirSync(dir)
  .filter((f: string) => f.endsWith('.json'))
  .sort()) {
  let s: any = JSON.parse(readFileSync(dir + f, 'utf8')),
    now = (s.ts || 1.8e12) + 1000;
  const until = s.mi + 6;
  for (let t = 0; t < 8000 && s.phase !== 'over' && s.mi < until; t++) {
    const p = s.pending;
    if (p) {
      const tries =
        p.k === 'event'
          ? [{ type: 'ev', i: 0 }, { type: 'dismiss' }]
          : p.k === 'scene' && p.choices
            ? [{ type: 'scene', i: 0 }]
            : p.k === 'pitch'
              ? [{ type: 'pa', i: 0 }]
              : [{ type: 'dismiss' }, { type: 'ev', i: 0 }];
      for (const a of tries) {
        now += 700;
        const r = E.act(s, a, now);
        if (!r.error) {
          s = r.state;
          break;
        }
      }
    } else {
      now += 6000;
      s = E.advance(s, now, 'live').state;
    }
  }
  console.log('archived', f, 'month', s.mi, h(s));
}
// (c) saves with the faults the unnumbered repairs are for, after one tick of the clock
const base = () => {
  const s = E.newGame({
    name: 'A',
    co: 'K',
    city: 'Pune',
    sector: 'saas',
    year: 2026,
    seed: 7,
    now: 1.8e12,
    demo: true,
  }).state;
  s.pending = null;
  return JSON.parse(JSON.stringify(s));
};
const cases: Record<string, (s: any) => void> = {
  'as it is': () => {},
  'grid version 3 (14x14)': (s) => {
    s.gv = 3;
    s.b = s.b.map((b: any, k: number) => ({ ...b, i: 2 * 14 + 2 + k }));
  },
  'grid version 2 (10x10)': (s) => {
    s.gv = 2;
    s.b = s.b.map((b: any, k: number) => ({ ...b, i: 33 + k }));
  },
  'no grid version (6 wide)': (s) => {
    delete s.gv;
    s.b = s.b.map((b: any, k: number) => ({ ...b, i: k }));
    delete s.land;
    delete s.stats;
    delete s.style;
  },
  'no grid version, two cities': (s) => {
    delete s.gv;
    s.b = s.b.map((b: any, k: number) => ({ ...b, i: k }));
    s.cities = [...(s.cities || ['Pune']), 'Delhi'];
    delete s.land;
  },
  'the same alumni invitation three times': (s) => {
    s.inbox = [1, 2, 3]
      .map((k) => ({ id: 'al' + k, alum: 1, from: 'Old friend', title: 'An invitation', c: [] }))
      .concat([{ id: 'al9', alum: 1, from: 'Other', title: 'An invitation', c: [], res: 1 } as any]);
  },
  'an expansion loan under its old name': (s) => {
    s.loans = [{ k: 'Expansion loan', emi: 5000, left: 12 }];
  },
  'reach never set': (s) => {
    delete s.rs;
  },
  'a turf map that needs healing': (s) => {
    if (s.turf) {
      s.turf.junk = null;
    }
  },
};
for (const [name, spoil] of Object.entries(cases)) {
  const s = base();
  spoil(s);
  const out = E.advance(s, (s.ts || 1.8e12) + 3000, 'live').state;
  console.log(
    'repair',
    name,
    '|',
    h(out),
    '| plots',
    (out.b || [])
      .slice(0, 4)
      .map((b: any) => b.i)
      .join(','),
    '| gv',
    out.gv,
    '| inbox',
    (out.inbox || []).filter((m: any) => m.alum).length,
    '| loans',
    JSON.stringify(out.loans || []).slice(0, 60),
  );
}
