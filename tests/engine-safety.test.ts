import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import * as E from '../lib/engine/core.ts';

/* The engine keeps the game it is working on in module variables (S, M, ...) while it runs.
   That is only safe because it never pauses: one server can handle many players at once, and a
   pause (await, a timer, a promise) in the middle of an action would let another player's request
   swap the game underneath it. These checks keep it that way. */
test('the engine never pauses mid-calculation (no async code in engine files)', () => {
  const files = ['lib/engine/core.ts', 'lib/engine/business.ts', 'lib/engine/stories.ts', 'lib/engine/heart.ts', ...readdirSync('lib/engine/countries').map((f) => 'lib/engine/countries/' + f)];
  for (const f of files) {
    const src = readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
    for (const bad of [/\bawait\b/, /\basync\b/, /\.then\(/, /\bsetTimeout\b/, /\bsetInterval\b/, /\bqueueMicrotask\b/]) assert.doesNotMatch(src, bad, `${f} must stay synchronous (${bad})`);
  }
});

test('two games handled one after another never leak into each other', () => {
  const a: any = E.newGame({ name: 'A', co: 'Alpha', city: 'Pune', sector: 'saas', year: 2026, seed: 1, now: 1, demo: true } as any).state;
  const b: any = E.newGame({ name: 'B', co: 'Beta', city: 'London', sector: 'food', year: 2026, seed: 2, now: 1, country: 'uk', demo: true } as any).state;
  const a0 = JSON.stringify(a), b0 = JSON.stringify(b);
  let ra: any = a, rb: any = b;
  for (let k = 1; k < 200; k++) {
    ra = E.advance(ra, 1 + k * 5000).state;
    rb = E.advance(rb, 1 + k * 5000).state;
    if (ra.pending) ra = E.act(ra, { type: 'dismiss' }, 1 + k * 5000).state;
    if (rb.pending) rb = E.act(rb, { type: 'dismiss' }, 1 + k * 5000).state;
  }
  assert.equal(ra.co, 'Alpha');
  assert.equal(rb.co, 'Beta');
  assert.equal(ra.country || 'in', 'in');
  assert.equal(rb.country, 'uk');
  assert.equal(JSON.stringify(a), a0, 'inputs are never changed');
  assert.equal(JSON.stringify(b), b0, 'inputs are never changed');
});

test('an action that arrives as the game ends gets the ending, not an error', async () => {
  const { play } = await import('./sim.ts');
  // a risky EV founder once went broke while the bot's "upgrade" tap was on its way ("upgrade: bad building"). Which seed goes
  // broke on the campus changes with the balance, so play risky founders until one does, and allow no action errors in any.
  let broke = 0;
  for (let seed = 1080; seed < 1100 && !broke; seed++) {
    const r: any = play(seed, 'risky', 'ev', 'Delhi NCR', 2026);
    assert.deepEqual(r.log, [], `no action errors (seed ${seed})`);
    if (r.state.end === 'broke' && r.ms.campus) broke++;
  }
  assert.ok(broke, 'a campus company ran out of cash');
});

test('a deep down round with anti-dilution never pushes anyone below zero ownership', async () => {
  const { play } = await import('./sim.ts');
  const SECT = (E as any).SECTORS.map((x: any) => x.id), C6 = E.CITIES.slice(0, 6), n = 80;
  // sim seed 1080 (risky) took a down round at month 37 that used to leave the founder at -12%
  const r: any = play(1000 + n, 'risky', SECT[n % SECT.length], C6[n % 6], 2019);
  const cap = r.state.cap || [];
  assert.ok(r.state.own >= 0, `founder owns ${r.state.own}%`);
  for (const x of cap) assert.ok(x.p >= 0, `${x.n} owns ${x.p}%`);
  assert.ok(Math.abs(cap.reduce((a: number, x: any) => a + x.p, 0) - 100) < 0.5, 'the cap table still adds up to 100%');
});
