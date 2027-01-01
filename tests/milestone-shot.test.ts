// How the camera looks at a milestone (lib/client/milestone-shot.ts), and the music (lib/client/music.ts).
import test from 'node:test';
import assert from 'node:assert/strict';
import { pose, shotOf } from '../lib/client/milestone-shot.ts';
import { BAR, bar, mood } from '../lib/client/music.ts';
const KINDS = ['round', 'hq', 'acq', 'succ', 'team', 'abroad', 'aim', 'left', 'users'];
test('each kind has its own shot, and every one ends where it began', () => {
  assert.equal(new Set(KINDS.map((k) => JSON.stringify(shotOf(k)))).size, KINDS.length);
  for (const k of KINDS) { const s = shotOf(k); for (const end of [0, s.secs, s.secs + 1, -1]) { const p = pose(s, end); assert.ok(Math.abs(p.near) < 1e-9 && Math.abs(p.round) < 1e-9 && Math.abs(p.tilt) < 1e-9, k); } const m = pose(s, s.secs / 2); assert.ok(Math.abs(m.near - s.near) < 1e-9); assert.ok(s.near < 0.5 && s.near > -0.4 && Math.abs(s.round) < 0.8 && s.secs <= 5.2, 'over before the banner goes'); let was = 0; for (let t = 0; t <= 1; t += 1 / 60) { const p = pose(s, s.secs * t).round; assert.ok(Math.abs(p - was) < 0.06, 'no jump'); was = p; } }
});
test('the music follows the company, stays soft, and does not repeat for a while', () => {
  assert.equal(mood({ runway: 2, growth: 0.2, cash: 1 }), 'tight'); assert.equal(mood({ runway: 99, growth: 0.2, cash: 1 }), 'growing'); assert.equal(mood({ runway: 99, growth: 0, cash: 1 }), 'steady'); assert.equal(mood({ runway: 99, growth: 0, cash: -1 }), 'tight');
  for (const m of ['steady', 'growing', 'tight'] as const) { const bars = Array.from({ length: 8 }, (_, n) => bar(m, n)); for (const b of bars) for (const x of b) assert.ok(x.f > 60 && x.f < 1400 && x.at >= 0 && x.at < BAR && x.d > 0 && x.v <= 0.7); assert.ok(new Set(bars.map((b) => JSON.stringify(b))).size >= 6, m); } assert.ok(bar('growing', 1).length > bar('tight', 1).length);
});
