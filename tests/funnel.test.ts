// The first-session funnel counts each step once, only for brand-new players, and only on their first day.
import test from 'node:test';
import assert from 'node:assert/strict';
import { STEPS, fresh, load, opened, firstLoad, observe, tick, mark, payload, istDay } from '../lib/client/funnel.ts';

const T0 = Date.UTC(2026, 11, 18, 6, 0, 0); // 11:30 in India
const snap = (o: Partial<{ phase: string; mi: number; mrr: number; team: number }> = {}) => ({ phase: 'garage', mi: 0, mrr: 0, team: 0, ...o });

test('a new player: open, start, then the steps they reach, each once', () => {
  const r = fresh(T0, () => 0.123456);
  assert.match(r.id, /^[a-z0-9]{8,24}$/);
  assert.deepEqual(opened(r, T0), ['open']);
  firstLoad(r, 'intro', 0);
  assert.equal(r.on, true);
  assert.deepEqual(observe(r, snap({ phase: 'intro' }), T0), []);
  assert.deepEqual(observe(r, snap(), T0 + 60e3), ['started']);
  assert.deepEqual(observe(r, snap(), T0 + 61e3), []);
  assert.deepEqual(observe(r, snap({ mi: 1, mrr: 4000, team: 1 }), T0 + 120e3), ['month1', 'hire']);
  assert.deepEqual(observe(r, snap({ phase: 'hq', mi: 4, mrr: 9000, team: 3 }), T0 + 400e3), ['month3', 'campus']);
  assert.equal(mark(r, 'move1', T0 + 401e3), true);
  assert.equal(mark(r, 'move1', T0 + 402e3), false);
});

test('play time counts only while visible, caps long gaps, and passes 5 and 15 minutes once', () => {
  const r = fresh(T0);
  opened(r, T0);
  let got: string[] = [];
  for (let i = 0; i < 299; i++) got.push(...tick(r, 1, T0 + i * 1000));
  assert.deepEqual(got, []);
  got.push(...tick(r, 600, T0 + 300e3)); // a laptop asleep for 10 minutes adds at most 5 seconds
  assert.deepEqual(got, ['min5']);
  assert.ok(r.act < 310);
  for (let i = 0; i < 700; i++) got.push(...tick(r, 1, T0 + 400e3 + i * 1000));
  assert.deepEqual(got, ['min5', 'min10', 'min15']);
});

test('an existing company or a founder with past runs is not a new player', () => {
  const a = fresh(T0);
  opened(a, T0);
  firstLoad(a, 'hq', 0);
  assert.equal(a.on, false);
  assert.deepEqual(observe(a, snap({ phase: 'hq', mi: 20, mrr: 1e6 }), T0), []);
  assert.deepEqual(tick(a, 5, T0), []);
  const b = fresh(T0);
  firstLoad(b, 'intro', 2);
  assert.equal(b.on, false);
});

test('only the first day counts; coming back on a later India day is "back", once', () => {
  const r = fresh(T0);
  opened(r, T0);
  firstLoad(r, 'intro', 0);
  observe(r, snap(), T0 + 1000);
  assert.deepEqual(opened(r, T0 + 3600e3), []); // same day
  const next = T0 + 26 * 3600e3;
  assert.notEqual(istDay(next), r.day);
  assert.deepEqual(observe(r, snap({ mi: 12 }), next), []); // month 12 on day two is not a first-session step
  assert.deepEqual(opened(r, next), ['back']);
  assert.deepEqual(opened(r, next + 1000), []);
  assert.equal(mark(r, 'back', T0 + 9 * 864e5), false);
});

test('a player who never started is not "back"', () => {
  const r = fresh(T0);
  opened(r, T0);
  assert.deepEqual(opened(r, T0 + 30 * 3600e3), []);
});

test('the saved record survives a reload and bad saves are ignored', () => {
  const r = fresh(T0);
  opened(r, T0);
  const again = load(JSON.stringify(r))!;
  assert.deepEqual(again, r);
  assert.equal(load('{"id":"x"}'), null);
  assert.equal(load('not json'), null);
  assert.equal(load(null), null);
  const p = payload(r, 'open', T0 + 5000);
  assert.deepEqual(Object.keys(p).sort(), ['el', 'f', 'k', 't']);
  assert.equal(p.el, 5);
});

test('every step has a label on the health page and the server accepts it', async () => {
  const fs = await import('node:fs');
  const page = fs.readFileSync(new URL('../app/admin/health/page.tsx', import.meta.url), 'utf8');
  const route = fs.readFileSync(new URL('../app/api/ops/step/route.ts', import.meta.url), 'utf8');
  for (const k of STEPS) assert.match(page, new RegExp(`\\b${k}: '`), `no label for step ${k}`);
  assert.match(route, /z\.enum\(STEPS\)/);
});

test('the different sheets a new player opens in their first ten minutes are counted once each and sent with the ten-minute step', async () => {
  const F = await import('../lib/client/funnel.ts');
  const r = F.fresh(T0); F.opened(r, T0);
  assert.equal(F.sheet(r, 'build'), false, 'nothing counts before a company exists');
  F.observe(r, { phase: 'garage', mi: 0, mrr: 0, team: 0 }, T0);
  assert.equal(F.sheet(r, 'build'), true); assert.equal(F.sheet(r, 'build'), false, 'the same sheet twice is one sheet');
  assert.equal(F.sheet(r, 'event'), true); assert.equal(F.sheet(r, ''), false);
  for (let i = 0; i < 600; i++) F.tick(r, 1, T0 + i * 1000);
  assert.equal(F.sheet(r, 'team'), false, 'after ten minutes of play the count is closed');
  assert.equal(F.payload(r, 'min10', T0 + 700e3).n, 2);
  assert.equal('n' in F.payload(r, 'min5', T0 + 700e3), false, 'only the ten-minute step carries it');
  const back = F.load(JSON.stringify(r))!; assert.deepEqual(back.sheets, ['build', 'event'], 'it survives a reload');
});
