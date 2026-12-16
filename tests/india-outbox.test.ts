// Quick taps in the India game go out one at a time, so the version check never refuses the player's own moves.
// Uses "rest", which is still instant: since the real-time loop, build and sell occupy a builder instead of hours.
import test from 'node:test';
import assert from 'node:assert/strict';
import { db, post, json } from './stubs/routes.ts';
import { createOutbox } from '../lib/india/outbox.ts';
const { POST } = await import('../app/api/india/route.ts');

const start = { name: 'Asha', company: 'Kite', sector: 'saas', city: 'Pune', origin: 'quit' };
const saved = () => db.rows('india_games').find((r) => r.status === 'active');
const fresh = async () => { db.reset(); return (await json(await POST(post({ start })))).body; };

test('five quick taps are all saved, in order', async () => {
  const tap = async (queued: boolean) => {
    let version = (await fresh()).version, refused = 0;
    const box = createOutbox(), lasts: boolean[] = [];
    const send = async () => { const r = await json(await POST(post({ action: { t: 'rest', hours: 4 }, version }))); version = r.body.version; if (r.status !== 200) refused++; };
    await Promise.all([1, 2, 3, 4, 5].map(() => (queued ? box.push(send).then((x) => lasts.push(x.last)) : send())));
    return { refused, hours: saved()!.state.hours, lasts };
  };
  const side = await tap(false), one = await tap(true);
  assert.equal(side.refused, 4, 'sent side by side, four of five are refused');
  assert.equal(one.refused, 0);
  assert.equal(one.hours, 60 - 5 * 4); // rest stays instant; selling and building now run on real-time builders
  assert.deepEqual(one.lasts, [false, false, false, false, true], 'only the last answer replaces the screen');
});
