import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
import { play } from './sim.ts';

/* The other full-game checks start at the co-founder decision. Every new player first picks a workplace,
   serves a first buyer and can hire a first employee, so these games go through that opening and then
   play on: the company must keep moving, keep its books straight and carry the first employee along. */
const SECT = E.SECTORS.filter((s: any) => !s.hidden).map((s: any) => s.id);
const styles = ['diligent', 'lazy', 'risky'] as const;
const finite = (o: any, path = ''): string | null => {
  if (typeof o === 'number' && !Number.isFinite(o)) return path;
  if (o && typeof o === 'object') for (const k of Object.keys(o)) { const r = finite(o[k], path + '.' + k); if (r) return r; }
  return null;
};

test('full games that start with the first workplace, first order and first hire play through', () => {
  let campus = 0, hired = 0;
  const N = 9;
  for (let n = 0; n < N; n++) {
    const problems: string[] = [];
    let firstHire: any = null, moved = false;
    const r: any = play(4100 + n, styles[n % 3], SECT[(n * 5) % SECT.length], E.CITIES[n % 6], 2026, 'in', undefined, {
      site: n % 3, hire: n % 2, client: n % 3 === 0, maxMi: 30, report: (kind, msg) => problems.push(kind + ': ' + msg),
      onStep: (s: any) => {
        if (s.firstHireId && !firstHire) firstHire = s.firstHireId;
        const p = firstHire && (s.ppl || []).find((x: any) => x.id === firstHire);
        // once on the campus, the first employee holds a desk in the role they were hired for
        if (p && s.phase === 'hq') { moved = true; assert.ok((s.staff[p.role] || 0) >= 1, `seed ${4100 + n}: ${p.n} has no ${p.role} desk on the campus`); }
        if (s.cap) assert.ok(Math.abs(s.cap.reduce((a: number, x: any) => a + x.p, 0) - 100) < 0.05, `seed ${4100 + n}: shares do not add up to 100%`);
      },
    });
    const tag = `seed ${r.seed} ${r.sector} ${r.style}`;
    assert.equal(r.stuckAt, '', `${tag}: stuck at ${r.stuckAt}`);
    assert.equal(r.errors, 0, `${tag}: ${r.log.join(' | ')}`);
    assert.deepEqual(problems, [], tag);
    assert.equal(finite(r.state), null, `${tag}: a broken number`);
    assert.ok(r.state.firstOrder, `${tag}: no first order`);
    assert.ok(r.state.flags.rivalMet && r.state.flags.angelMet || r.end !== 'long', `${tag}: the opening never finished`);
    if (r.ms.hired) hired++;
    if (r.ms.campus) { campus++; if (firstHire && (r.state.ppl || []).some((x: any) => x.id === firstHire)) assert.ok(moved, `${tag}: the first employee never reached the campus roster`); }
  }
  assert.ok(hired >= N - 2, `only ${hired} of ${N} games could hire a first employee`);
  assert.ok(campus >= N - 3, `only ${campus} of ${N} games reached the campus`);
});
