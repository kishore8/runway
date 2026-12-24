// Effects on a choice are said as where you stand and where it leaves you, and no arrow reaches the screen.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import '../lib/engine/content.ts';
import * as E from '../lib/engine/core.ts';
import { band, meter, move, plain, said, warmth } from '../lib/engine/effect-words.ts';
import { play } from './sim.ts';

test('the same gain reads differently for a tired team and a happy one', () => {
  assert.equal(meter('morale', 50, 8).words, 'tired → steady');
  assert.equal(meter('morale', 92, 3).words, 'high, a little better');
  assert.equal(meter('morale', 92, 20).words, 'as good as it gets');
  assert.equal(meter('morale', 41, 9).words, 'still tired, but better');
  assert.equal(meter('morale', 42, -6).words, 'tired → worn out');
  assert.equal(meter('hype', 10, 9).words, 'unknown → barely known');
  assert.deepEqual([meter('morale', 97, 9).to, meter('morale', 3, -9).to], [100, 0]);
  for (let v = 0; v <= 100; v++) assert.ok(band('morale', v) && band('hype', v));
});

test('everything else is said in words', () => {
  assert.deepEqual(move('customers ↑↑'), ['customers', 2]);
  assert.equal(move('the board trusts you more'), null);
  assert.equal(said('customers', 1), 'a few more customers');
  assert.equal(said('customers', -3), 'a lot of customers leave');
  assert.equal(said('running costs', 1), 'running costs go up');
  assert.equal(said('revenue', -2), 'revenue down');
  assert.equal(plain('you avoid morale ↓↓, hype ↓'), 'you avoid a drop in morale, a dip in hype');
  assert.equal(plain('you pass up customers ↑↑↑'), 'you pass up many more customers');
  assert.equal(warmth(15), 'you win them over');
});

test('played for real: no arrow is left in anything a choice can say', () => {
  const left = new Set<string>(); let n = 0;
  for (const [i, sec] of ['saas', 'coffee', 'agri'].entries()) play(7300 + i, 'risky', sec, 'Pune', 2026, 'in', undefined, { hold: true, maxMi: 36, onStep: (s: any) => {
    const m = s.pending; if (m?.k !== 'event') return;
    for (const c of m.e.c) {
      const p: any = (E as any).choicePreview(c, m), side = (E as any).choiceSides(c, m.e.c, m);
      for (const t of [...(p?.ups || []), ...(p?.downs || []), ...(p?.either || []), side.pro, side.con].filter(Boolean)) {
        n++; const mv = move(t), out = mv ? said(mv[0], mv[1]) : plain(t);
        if (/[↑↓]/.test(out)) left.add(t + ' => ' + out);
      }
    }
  } } as any);
  assert.ok(n > 200); assert.deepEqual([...left], []);
  const ui = fs.readFileSync(new URL('../lib/client/game-ui.ts', import.meta.url), 'utf8');
  assert.ok(!/confidence \$\{ar\(/.test(ui));
});

test('the meter drawn in levels: a move fills the right blocks', async () => {
  const { steps } = await import('../lib/engine/effect-words.ts');
  const up = steps('morale', 17, 6); // 17 → 23: the end of the first level and the start of the second
  assert.equal(up.up, true); assert.equal(up.segs.length, 6);
  assert.ok(up.segs[0].fill > 0.8 && up.segs[0].move > 0 && up.segs[1].move > 0 && up.segs[2].move === 0);
  const down = steps('hype', 38, -12); // 38 → 26
  assert.equal(down.up, false); assert.equal(down.segs.length, 5);
  assert.ok(down.segs[1].move > 0 && down.segs[2].move > 0 && down.segs[3].move === 0);
  const total = (s: any) => s.segs.reduce((a: number, g: any) => a + g.fill + g.move, 0);
  assert.ok(Math.abs(total(steps('morale', 100, 5)) - 6) < 1e-9, 'full stays full');
});
