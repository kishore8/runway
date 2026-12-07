import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';

/* Random and malformed actions at random moments must never crash the engine or corrupt numbers. */
const TYPES = ['choose', 'next', 'build', 'upgrade', 'venture', 'surprise', 'collect', 'collectAll', 'ev', 'attackMenu', 'attack', 'cityMenu', 'expand', 'guide', 'buyback', 'retire', 'goPriv', 'abroad', 'invest', 'succMenu', 'succeed', 'land', 'hire', 'fire', 'builder', 'pitch', 'deck', 'reach', 'counter', 'sign', 'exitOpen', 'exitCounter', 'exitAccept', 'exitClose', 'levers', 'pa', 'term', 'walk', 'file', 'ans', 'scene', 'dismiss', 'speed', 'nope'];
const VALS = [0, 1, 2, 3, -1, 99, 1e9, 0.5, NaN, null, undefined, '', 'x', 'eng', 'lab', 'hq', true, [], {}];
function rnd(seed: number) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function finite(o: any, path = ''): string | null {
  if (typeof o === 'number' && !Number.isFinite(o)) return path;
  if (o && typeof o === 'object') for (const k of Object.keys(o)) { const r = finite(o[k], path + '.' + k); if (r) return r; }
  return null;
}

test('thousands of random actions never crash or produce broken numbers', () => {
  for (const [country, demo] of [['in', true], ['us', true], ['ae', false], ['ng', true]] as const) {
    const R = rnd(country.length * 99 + (demo ? 1 : 0));
    let now = 1_800_000_000_000;
    let s: any = E.newGame({ name: 'F', co: 'F', city: 'Pune', sector: 'saas', year: 2026, seed: 3, now, country, demo } as any).state;
    for (let k = 0; k < 2500; k++) {
      const pick = () => VALS[Math.floor(R() * VALS.length)];
      const a: any = { type: TYPES[Math.floor(R() * TYPES.length)], i: pick(), k: pick(), t: pick(), r: pick(), v: pick(), p: pick(), price: pick(), budget: pick(), disc: pick() };
      now += Math.floor(R() * 5000);
      let r: any;
      try { r = E.act(s, a, now); } catch (e: any) { assert.fail(`${country}: ${a.type} crashed: ${e.message}`); }
      s = JSON.parse(JSON.stringify(r.state));
      const bad = finite(s);
      assert.equal(bad, null, `${country}: ${a.type} ${JSON.stringify(a)} left a broken number at ${bad}`);
      if (s.phase === 'over') break;
      if (k % 400 === 0) s = E.advance(s, now += 3600_000).state;
    }
  }
});
