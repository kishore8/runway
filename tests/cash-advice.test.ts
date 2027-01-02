// One story about cash (Codex's review of 2 January 2027, RW-05): at 6.6 months one screen said "enough for now", another "healthy", a third payroll trouble.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as E from '../lib/engine/core.ts';
import '../lib/engine/content.ts';
const X = E as any, T0 = 1_800_000_000_000;
/** the same company with cash for `months` at its present loss */
const at = (months: number) => {
  const s: any = E.newGame({ name: 'A', co: 'B', city: 'Bengaluru', sector: 'qcom', year: 2026, seed: 5, now: T0, demo: true, lvl: 2 } as any).state; s.pending = null; s.ap = 0; s.users = 50; s.lev = { ...s.lev, budget: 900000 }; X.bindView(s);
  s.cash = X.netBurn() * months; X.bindView(s); assert.ok(Math.abs(X.runwayM() - months) < 0.06, `${X.runwayM()} ${months}`);
  return { dept: X.deptInfo().list.find((d: any) => d.k === 'fin' || d.n === 'Finance').note as string, next: (X.brainInfo().pressures.find((p: any) => /months? of cash left/.test(p.why)) || {}).next as string | undefined };
};
test('under six months every screen says it is short', () => { const x = at(5.9); assert.match(x.dept, /runs out soon/); assert.match(x.next!, /payroll/); });
test('from six to twelve the bills are covered and the raise is the question, on every screen', () => {
  for (const m of [6.1, 6.6, 11.8]) { const x = at(m); assert.match(x.dept, /bills are covered\. A raise takes 3 to 6 months/); assert.doesNotMatch(x.dept, /Enough/); assert.match(x.next!, /when you next raise/); assert.doesNotMatch(x.next!, /payroll|supplier/); }
});
test('past twelve there is enough, and nobody warns of a cash problem', () => { const x = at(12.5); assert.match(x.dept, /Enough cash for the next year/); assert.equal(x.next, undefined); });
test('Finances does not call six to twelve months healthy', () => {
  const ui = readFileSync(new URL('../lib/client/game-ui.ts', import.meta.url), 'utf8'), i = ui.indexOf("'Less than 6 months of cash'"), j = ui.indexOf("'Your numbers look healthy'"), part = ui.slice(i, j);
  assert.match(part, /else if \(rw < 12 && !S\.listed\)\s*seen\.push/);
});
