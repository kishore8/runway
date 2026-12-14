// No daily month limit; the year-end card; getting ready for what is coming.
import test from 'node:test';
import assert from 'node:assert/strict';
import { play } from './sim.ts';
import * as E from '../lib/engine/core.ts';

const T0 = 1_900_000_000_000;
function hqState() {
  let st: any = null;
  for (const seed of [21, 22, 23, 24]) {
    play(seed, 'diligent', 'saas', 'Bengaluru', 2026, 'in', undefined, { maxMi: 30, onStep: (s: any) => { if (!st && s.phase === 'hq' && (s.ppl || []).length >= 2 && s.mi >= 8 && !s.pending) st = JSON.parse(JSON.stringify(s)); } });
    if (st) break;
  }
  assert.ok(st, 'a running company with a team');
  return st;
}
const act = (s: any, a: any) => { const r: any = E.act(s, a, T0 + 1000); return r.state || s; };

test('there is no daily month limit, even on a save that had used its months up', () => {
  const s = hqState();
  s.al = { d: 0, b: 0, t: T0 };
  E.bindView(s);
  const m: any = E.monthsInfo(T0);
  assert.equal(m.on, false);
  assert.equal(m.ok, true);
  let t = T0, x = s; const mi0 = x.mi;
  for (let i = 0; i < 400 && x.mi < mi0 + 2 && x.phase === 'hq'; i++) { t += 10_000; x = E.advance(x, t).state; if (x.pending) x = E.act(x, x.pending.k === 'event' ? { type: 'ev', i: 0 } : x.pending.k === 'scene' && x.pending.choices ? { type: 'scene', i: 0 } : { type: 'dismiss' }, t).state; }
  assert.ok(x.mi >= mi0 + 2 || x.phase !== 'hq', 'months keep coming');
});

test('a financial year ends with a review card and something to get ready for', () => {
  let card: any = null, st: any = null;
  for (const seed of [21, 22, 23]) {
    play(seed, 'diligent', 'saas', 'Bengaluru', 2026, 'in', undefined, { maxMi: 30, onStep: (s: any) => { if (!card && s.pending && s.pending.k === 'yearend') { card = s.pending; st = JSON.parse(JSON.stringify(s)); } } });
    if (card) break;
  }
  assert.ok(card, 'the year-end card came up');
  assert.ok(card.months >= 3 && Number.isFinite(card.rev) && Number.isFinite(card.cash));
  assert.match(card.fy, /^FY/);
  if (card.hook && card.hook.opts.length) {
    const o = card.hook.opts[0], s1 = act(st, { type: 'prep', id: o.id });
    assert.equal(s1.prep.k, o.id, 'you can prepare from the card');
    assert.equal(s1.pending.k, 'yearend', 'the card stays open');
    const s2 = act(s1, { type: 'dismiss' });
    assert.ok(!s2.pending || s2.pending.k !== 'yearend', 'and closes when you move on');
  }
});

test('getting ready: costs now, and the threat can be stopped or met better', () => {
  const s0 = hqState();
  s0.hook = { kind: 'threat', ev: 'outage', at: (s0.mi || 0) + 1, t: 'Coming up: your servers are near their limit (test).' };
  const none = act(JSON.parse(JSON.stringify(s0)), { type: 'prep', id: 'none' }), s1 = act(s0, { type: 'prep', id: 'servers' });
  assert.equal(s1.prep.k, 'servers');
  assert.ok(s1.cash < none.cash - 1000, `adding servers is paid for now (${none.cash} vs ${s1.cash})`);
  const again = act(s1, { type: 'prep', id: 'oncall' });
  assert.equal(again.prep.k, 'servers', 'one preparation per warning');
  const s2 = JSON.parse(JSON.stringify(s1)); s2.prep.dodge = 1; s2.mi = s2.hook.at; s2.br = { tension: 30, last: '', streak: 0, at: -1 };
  assert.equal(E._test.beat(s2), 'breather');
  const s3 = JSON.parse(JSON.stringify(s1)); s3.mi = s3.hook.at;
  const ev = { title: 'Your servers crash during peak hours', text: 'The site is down.', c: [{ l: 'Rebuild overnight', odds: .5, win: { t: 'ok' }, lose: { t: 'no' } }] };
  const base: any = E._test.odds(JSON.parse(JSON.stringify(s0)), ev, 0), prepped: any = E._test.odds(s3, ev, 0);
  assert.ok(prepped.p > base.p + .1, `odds go up (${base.p} -> ${prepped.p})`);
});
