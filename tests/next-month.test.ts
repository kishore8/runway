// When a month closes, the founder is told what the month ahead already holds. Every line must be true of the save.
import test from 'node:test';
import assert from 'node:assert/strict';
import { coming } from '../lib/engine/next-month.ts';
import * as E from '../lib/engine/core.ts';
import { play } from './sim.ts';

const base = { now: 1000, monthEnd: 1080, mi: 8, hires: [], builds: [], decisions: [], boardAt: null, resultsAt: null };

test('only what lands before the month ends is listed, in the order a founder should care', () => {
  const got = coming({ ...base,
    hires: [{ role: 'Brand designer', at: 1030 }, { role: 'Brand designer', at: 1079 }, { role: 'Chemist', at: 1081 }, { role: 'Courier', at: 990 }],
    builds: [{ name: 'Formulation Lab', at: 1050, fresh: true }, { name: 'Warehouse', at: 1010, fresh: false }, { name: 'Studio', at: 2000, fresh: true }],
    decisions: [{ title: 'A process keeps breaking', exp: 9 }, { title: 'Later', exp: 11 }],
    boardAt: 1075 }, 9);
  assert.deepEqual(got.map((x) => x.t), [
    'Answer “A process keeps breaking” before the month ends', 'The board meets', '2 × Brand designer join', 'Warehouse upgrade finishes', 'Formulation Lab opens']);
  assert.deepEqual(got.map((x) => x.k), ['decide', 'board', 'join', 'open', 'open']);
});

test('a quiet month says nothing, and a crowded one is summed up instead of listed', () => {
  assert.deepEqual(coming(base), []);
  assert.deepEqual(coming({ ...base, boardAt: 1000 }), [], 'something happening this very second is not "coming"');
  const many = coming({ ...base,
    hires: ['A', 'B', 'C'].map((role, i) => ({ role, at: 1010 + i })),
    builds: [1, 2, 3].map((i) => ({ name: 'B' + i, at: 1010 + i, fresh: true })),
    decisions: [{ title: 'x', exp: 9 }, { title: 'y', exp: 9 }], resultsAt: 1040 });
  assert.deepEqual(many.map((x) => x.t), ['2 decisions lapse when the month ends', 'Quarterly results are due', '3 people join', '3 building projects finish']);
  assert.equal(coming({ ...base, decisions: [{ title: 'A very long title that would not fit on one line of the month panel at all', exp: 9 }] })[0].t.length < 80, true);
});

test('in a real game every line matches the save: the hire is on notice, the building is under way', () => {
  let checked = 0, withItems = 0;
  play(1003, 'diligent', 'saas', 'Pune', 2026, undefined, undefined, { hold: true, onStep: (s: any) => {
    if (s.phase !== 'hq' || checked > 400) return;
    E.bindView(s);
    const c = E.comingInfo();
    assert.ok(c && Array.isArray(c.items) && c.items.length <= 4);
    checked++;
    if (!c.items.length) return;
    withItems++;
    const end = ((s.mi || 0) - (s.miU || 0) + 1) * 120;
    for (const x of c.items) {
      assert.ok(x.t && !/undefined|NaN|null/.test(x.t), x.t);
      if (x.k === 'join') assert.ok((s.pend || []).some((p: any) => p.at > s.clock && p.at <= end), 'someone is serving notice and joins this month');
      if (x.k === 'open') assert.ok((s.b || []).some((b: any) => b.up > s.clock && b.up <= end), 'a building finishes this month');
      if (x.k === 'decide') assert.ok((s.inbox || []).some((m: any) => m.c && !m.res && m.ans == null && m.exp === (s.mi || 0) + 1));
    }
  } } as any);
  assert.ok(checked > 50 && withItems > 5, `looked ${checked} times, ${withItems} with something coming`);
});
