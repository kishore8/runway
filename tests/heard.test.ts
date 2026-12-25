import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
import { unheard } from '../lib/client/heard.ts';

const T0 = 1_800_000_000_000;
const snd = (k: string) => ({ t: 'snd', k });

test('a sound already played at the tap is taken out of the answer once, and nothing else is touched', () => {
  const answer = [{ t: 'toast', m: 'Offer accepted' }, snd('ok'), snd('build'), snd('ok'), { t: 'confetti', n: 60 }];
  assert.deepEqual(unheard(answer, ['ok']), [
    { t: 'toast', m: 'Offer accepted' },
    snd('build'),
    snd('ok'),
    { t: 'confetti', n: 60 },
  ]);
  assert.deepEqual(unheard(answer, ['ok', 'ok', 'coin']), [
    { t: 'toast', m: 'Offer accepted' },
    snd('build'),
    { t: 'confetti', n: 60 },
  ]);
  assert.deepEqual(unheard(answer, []), answer);
  assert.deepEqual(unheard(null, ['ok']), []);
});

function campus() {
  let s: any = E.newGame({
    name: 'T',
    co: 'T',
    city: 'Bengaluru',
    sector: 'saas',
    year: 2026,
    seed: 5,
    now: T0,
    demo: true,
  } as any).state;
  s.cash = 5e8;
  for (let k = 0; k < 6 && s.pending; k++)
    s = E.act(
      s,
      s.pending.k === 'scene' && s.pending.choices ? { type: 'scene', i: 0 } : { type: 'dismiss' },
      T0,
    ).state;
  for (const b of s.b) if (b.t === 'hq' && b.i < E.PLOT) b.lvl = 6;
  s.builders = 3;
  return s;
}
const sounds = (events: any[]) => events.filter((e) => e.t === 'snd').map((e) => e.k);

test('starting a building, starting an upgrade and a hire each ask for a sound, and the guess reports the same one', () => {
  const s0 = campus();
  E.bindView(s0);
  const free = [...Array(E.PLOT).keys()].filter((i) => !s0.b.some((b: any) => b.i === i) && E.plotOpen(i));
  const now = T0 + 1000;
  const cases: [any, (before: any, after: any) => string][] = [
    [{ type: 'build', i: free[0], t: 'lab' }, () => 'start'],
    [{ type: 'upgrade', i: s0.b.find((b: any) => b.t !== 'hq' && b.lvl > 0 && !b.up).i }, () => 'start'],
    /* a candidate can say no: then the sound is the bad one and nobody is waiting to join */
    [{ type: 'hire', r: 'eng' }, (b, a) => (a.pend.length > b.pend.length ? 'ok' : 'bad')],
  ];
  for (const [action, want] of cases) {
    const server = E.act(s0, action, now);
    const expected = want(s0, server.state);
    assert.ok(sounds(server.events).includes(expected), `${action.type}: the server asks for "${expected}"`);
    const guess = (E as any).predictAct((E as any).publicState(s0), action, now);
    assert.deepEqual(guess.sounds, sounds(server.events), `${action.type}: the guess reports the same sounds`);
    assert.deepEqual(sounds(unheard(server.events, guess.sounds)), [], `${action.type}: so it is heard once`);
  }
});

test('an action that is refused asks for no start sound', () => {
  const s0 = campus();
  s0.cash = 10;
  const free = [...Array(E.PLOT).keys()].filter((i) => !s0.b.some((b: any) => b.i === i) && E.plotOpen(i));
  const r = E.act(s0, { type: 'build', i: free[0], t: 'lab' }, T0 + 1000);
  assert.ok(!sounds(r.events).includes('start'));
  const h = E.act(s0, { type: 'hire', r: 'eng' }, T0 + 1000);
  assert.deepEqual(
    sounds(h.events).filter((k: string) => k === 'ok'),
    [],
  );
});
