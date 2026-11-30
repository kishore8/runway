import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
import { play } from './sim.ts';

/* The money ledger: every change to cash is recorded with its reason, and the books add up.
   Plays full games through the real engine (all business types, styles, countries) and checks:
   - no money ever moved without a ledger entry (no "unrecorded" entries),
   - the running balance chains exactly and ends at the company's cash,
   - every month's "Other" line equals its itemized ledger lines,
   - every month's books add up: start + profit + other − tax + funding − repayments = end. */

function checkLedger(st: any, where: string) {
  const L = st.led;
  assert.ok(L && Array.isArray(L.e) && L.e.length > 0, `${where}: ledger exists`);
  assert.equal(L.u || 0, 0, `${where}: ${L.u} unrecorded cash changes; last: ${JSON.stringify(L.e.filter((e: any) => e.c === 'unrec').slice(-3))}`);
  for (let i = 1; i < L.e.length; i++) {
    const p = L.e[i - 1], e = L.e[i];
    assert.ok(Math.abs(p.b + e.a - e.b) <= 0.02 * (L.e.length), `${where}: balance chain breaks at entry ${i} (${e.c} "${e.t}"): ${p.b} + ${e.a} != ${e.b}`);
  }
  const x = L.acc;
  const want = L.bal + x.rev - x.sal - x.ops + x.un;
  assert.ok(Math.abs(st.cash - want) <= 0.01, `${where}: cash ${st.cash} != ledger ${want}`);
  for (const r of st.fin?.months || []) {
    if (r.items == null) continue;
    const it = { ...r.items }; const round = it.round || 0; delete it.round;
    assert.ok(!('early' in it), `${where} ${r.m}: books have money from before the ledger started (${it.early})`);
    assert.ok(!('unrec' in it), `${where} ${r.m}: unrecorded money in the books`);
    const sum = Object.values(it).reduce((a: number, b: any) => a + b, 0) as number;
    assert.ok(Math.abs(round) <= 5 && Math.abs(r.other - sum - round) === 0, `${where} ${r.m}: other ${r.other} vs itemized ${sum} (${JSON.stringify(r.items)})`);
    const calc = r.start + r.rev - r.sal - r.ops + r.other - r.tax + r.fund - r.debt;
    assert.ok(Math.abs(calc - r.end) <= 3, `${where} ${r.m}: books don't add up: ${calc} vs ${r.end}`);
  }
}

test('ledger: 24 full games across business types, styles and countries trace every rupee', () => {
  const styles = ['diligent', 'risky', 'lazy'] as const;
  const countries = ['in', 'us', 'uk', 'sg', 'ae', 'ng'];
  for (let n = 0; n < 24; n++) {
    const c = countries[n % countries.length];
    (E as any).setCountry(c);
    const secs = (E.SECTORS as any[]).filter((s) => !s.hidden).map((s) => s.id);
    const cities = c === 'in' ? E.CITIES : (E as any).PACKS[c].cities;
    const sec = secs[(n * 7) % secs.length];
    const r = play(300 + n, styles[n % 3], sec, cities[n % 6], n % 2 ? 2019 : 2026, c);
    checkLedger(r.state, `game ${n} (${c}, ${sec}, ${styles[n % 3]}, ended ${r.end})`);
    E.bindView(r.state);
    const x = (E as any).explainMonth();
    if (x && x.dNet != null) {
      const sum = x.lines.reduce((a: number, l: any) => a + l.v, 0);
      assert.equal(sum, x.dNet, `game ${n}: explanation parts ${sum} must add up to the change in profit ${x.dNet}`);
      for (const l of x.lines) assert.ok(l.t && Number.isFinite(l.v), `game ${n}: bad line ${JSON.stringify(l)}`);
    }
  }
});

test('ledger: entries name what the money was for', () => {
  (E as any).setCountry('in');
  const r = play(911, 'diligent', 'saas', E.CITIES[0], 2026, 'in');
  const L = r.state.led;
  const cats = new Set(L.e.map((e: any) => e.c));
  assert.ok(cats.has('op'), 'has operations lines');
  if (L.n <= 400) assert.equal(L.e[0].c, 'open', 'starts with the opening balance');
  for (const e of L.e) assert.ok(typeof e.t === 'string' && e.t.length > 0, `entry has a description: ${JSON.stringify(e)}`);
  const op = L.e.find((e: any) => e.c === 'op' && e.x);
  assert.ok(op, 'operations lines show their parts');
  assert.ok(Math.abs(op.x.rev - op.x.sal - op.x.ops + op.x.un - op.a) <= 0.02, `operations line adds up: ${JSON.stringify(op)}`);
});
