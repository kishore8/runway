// A loss has its moment on screen: a co-founder leaving, or somebody who had been here a year. The same stage as a
// win, with the lights down. (mourn in lib/engine/systems/cast.ts, showMilestone in lib/client/game-ui.ts)
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as E from '../lib/engine/core.ts';
import { MOURN_AFTER } from '../lib/engine/systems/cast.ts';
import { CRISES } from '../lib/engine/crises.ts';
import { addAward, awardBatch } from '../lib/client/award-story.ts';

const T0 = 1_800_000_000_000;
function co() {
  const s: any = E.newGame({ name: 'A', co: 'K', city: 'Pune', sector: 'saas', year: 2026, seed: 4, now: T0, demo: true } as any).state;
  s.wev = Math.floor((Math.floor((T0 + 19800000) / 864e5) + 3) / 7);
  s.nextEvent = 1e8; s.cash = 5e8; s.mi = Math.max(s.mi || 0, 30); s.miU = s.mi; s.clock = 0;
  s.flags = { ...(s.flags || {}), priya: 'cofounder' };
  s.ppl = [{ id: 'p0', n: E.castName(s, 'priya'), role: 'cofounder', tr: 'cofounder', trust: 40, mi: 0 }, { id: 'p1', n: 'Old Hand', role: 'eng', tr: 'loyal', trust: 60, mi: s.mi - MOURN_AFTER - 2 }, { id: 'p2', n: 'New Face', role: 'eng', tr: 'loyal', trust: 60, mi: s.mi - 3 }];
  s.staff = { ...(s.staff || {}), eng: 3 };
  return s;
}
// the demo company passes customer milestones in the same step; those are wins and not what is under test
const moments = (evs: any[]) => evs.filter((e) => e.t === 'celebrate' && e.loss);

test('a co-founder leaving stops the room: a moment marked as a loss, in her name', () => {
  const s: any = co(), name = s.ppl[0].n;
  const card: any = CRISES.find((c: any) => c.title === 'Your co-founder wants out');
  s.pending = { k: 'event', e: structuredClone({ ...card, when: undefined, dyn: undefined }) };
  const r: any = E.act(s, { type: 'ev', i: 2 }, T0 + 100);
  assert.ok(!r.error, String(r.error));
  const m = moments(r.events);
  assert.deepEqual(m, [{ t: 'celebrate', k: 'left', title: `${name} has left`, sub: 'You run K alone now.', loss: 1 }]);
  assert.ok(r.events.some((e: any) => e.t === 'snd' && e.k === 'bad'), 'and not the sound of a win');
  assert.ok(!r.events.some((e: any) => e.t === 'confetti'));
});

test('somebody who had been here a year gets one too, with how long; somebody three months in does not', () => {
  const run = (id: string) => {
    const s: any = co();
    const person = s.ppl.find((p: any) => p.id === id);
    // a person's own message, answered with the option on which they go
    s.inbox = [{ id: 'leaving-test', pid: id, from: person.n, title: 'I am leaving', text: '.', mi: s.mi, c: [{ l: 'Let them go', fx: {}, act: 'leave', t: 'They go.' }, { l: 'Stay', fx: {}, t: '.' }] }];
    const r: any = E.act(s, { type: 'msg', id: 'leaving-test', i: 0 }, T0 + 100);
    assert.ok(!r.error, String(r.error));
    assert.ok(!r.state.ppl.some((p: any) => p.id === id && !p.gone), id + ' has gone');
    return moments(r.events);
  };
  assert.deepEqual(run('p1'), [{ t: 'celebrate', k: 'left', title: 'Old Hand has left', sub: `${MOURN_AFTER + 2} months at K.`, loss: 1 }]);
  assert.deepEqual(run('p2'), [], 'a line in the log and a goodbye, but the room is not stopped');
});

test('on screen: a loss is its own banner, never folded into a win, with the lights down and nothing in the sky', () => {
  const loss: any = { k: 'left', title: 'Priya has left', sub: 'You run K alone now.', loss: 1 };
  const queue: any[] = [], active: any = { k: 'users', title: '1,000 customers!', sub: 'K is growing' };
  assert.equal(addAward(queue, active, loss), false);
  assert.deepEqual(queue, [loss]);
  assert.equal(active.title, '1,000 customers!');
  const batch: any[] = [{ t: 'celebrate', k: 'users', title: '1,000 customers!', sub: 'K is growing' }, { t: 'celebrate', ...loss }, { t: 'celebrate', k: 'arr', title: '₹1 crore ARR!', sub: 'x' }];
  assert.ok(awardBatch(batch).some((e: any) => e.loss && e.title === 'Priya has left'), 'it survives being batched with wins');
  const ui = readFileSync(new URL('../lib/client/game-ui.ts', import.meta.url), 'utf8'), css = readFileSync(new URL('../app/globals.css', import.meta.url), 'utf8');
  assert.match(ui, /classList\.toggle\('rw-loss', !!e\.loss\)/);
  assert.match(css, /#celeb\.rw-loss\{background:/);
  // the sky show is for a list of wins, and a loss's kind is not on it
  assert.doesNotMatch(ui, /\[[^\]]*'left'[^\]]*\]\.includes\(e\.k\)\) skyShow/);
});
