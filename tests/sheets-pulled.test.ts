// An investor who pulls out takes their term sheet with them: it is not shown and cannot be signed,
// even when the game was saved and loaded in between (the sheet is then a copy, not the same object).
import test from 'node:test';
import assert from 'node:assert/strict';
import { play } from './sim.ts';
import * as E from '../lib/engine/core.ts';

test('a term sheet goes when its investor pulls out, even after a save', () => {
  let found: any = null;
  // play until a fundraise has a term sheet, then take a copy of the state as a saved game would be
  for (const seed of [11, 12, 13, 14, 15]) {
    play(seed, 'diligent', 'saas', 'Bengaluru', 2026, 'in', undefined, { maxMi: 60, onStep: (s: any) => { if (!found && s.fr?.sheets?.length && !s.fr.dd) found = JSON.parse(JSON.stringify(s)); } });
    if (found) break;
  }
  assert.ok(found, 'a fundraise with a term sheet');
  const id = found.fr.sheets[0].id;
  const inv = found.fr.inv.find((x: any) => x.id === id); inv.st = 'pass'; inv.why = 'Pulled out during due diligence';
  E.bindView(found);
  // the next tick of the game clock clears it; signing it is refused either way
  const t0 = 1_900_000_000_000, ticked: any = E.advance(found, t0).state;
  const r: any = E.act(ticked, { type: 'sign', k: 0 } as any, t0 + 1000);
  const s = r.state || ticked;
  assert.ok(!(s.fr?.sheets || []).some((x: any) => x.id === id), 'the pulled-out investor\'s sheet is gone');
  assert.ok(!(s.fr?.dd && s.fr.dd.sheet.id === id), 'and was not signed');
});
