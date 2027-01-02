// One name for a building (Codex's review of 2 January 2027, RW-02): advice says "Dark Store", so the list does too, with the stage beside it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as E from '../lib/engine/core.ts';
import '../lib/engine/content.ts';
const X = E as any, T0 = 1_800_000_000_000, ui = readFileSync(new URL('../lib/client/game-ui.ts', import.meta.url), 'utf8');
test('the name of a building does not change with its level; the stage is said beside it', () => {
  const bn = ui.match(/const bn = [\s\S]*?;\n/)![0]; assert.doesNotMatch(bn, /stageName/); assert.match(bn, /bname\(b\.t\)/);
  assert.ok((ui.match(/grownInto\((top|b)\)/g) || []).length >= 4, 'the list and the building itself');
});
test('the department that needs room opens the list on the building it needs', () => {
  assert.match(ui, /data-act="bldList" data-v="\$\{f\[1\]\}"/);
  const s: any = E.newGame({ name: 'A', co: 'B', city: 'Bengaluru', sector: 'qcom', year: 2026, seed: 5, now: T0, demo: true, lvl: 2 } as any).state; X.bindView(s);
  assert.equal(X.bname('farm'), 'Dark Store');
});
test('where the founder began is told on the first building at home, and is not one of its levels', () => {
  const s: any = E.newGame({ name: 'A', co: 'B', city: 'Bengaluru', sector: 'qcom', year: 2026, seed: 5, now: T0, demo: true, lvl: 2 } as any).state, i = s.b.find((b: any) => b.t === 'farm').i;
  s.workplace = { unit: 1, site: 2, opened: true }; X.bindView(s); assert.equal(X.beganIn(i), 'a small dark store on the main road'); assert.equal(X.beganIn(i + 1), ''); assert.equal(X.beganIn(i + E.PLOT), '');
  delete s.workplace; assert.equal(X.beganIn(i), '');
});
