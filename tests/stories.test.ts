// Stories you care about: read time per kind of story tilts what comes next, gently.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
import { storyWeight } from '../lib/engine2/brain/index.ts';
const T0 = 1_800_000_000_000;

test('kinds you read closely come more often, kinds you skim less, within limits', () => {
  const eng = { people: { v: 1.2, n: 5 }, money: { v: 0.2, n: 5 }, rival: { v: 0.7, n: 5 } };
  assert.ok(storyWeight('people', eng) > 1);
  assert.ok(storyWeight('money', eng) < 1 && storyWeight('money', eng) >= 0.85, 'trouble you skim still comes');
  assert.equal(storyWeight('media', eng), 1, 'not enough seen yet');
});

test('answering an event records how closely you read it', () => {
  let s: any = E.newGame({ name: 'A', co: 'K', city: 'Pune', sector: 'saas', year: 2026, seed: 3, now: T0, demo: true } as any).state;
  s.wev = Math.floor((Math.floor((T0 + 19800000) / 864e5) + 3) / 7);
  let now = T0, n = 0;
  for (let k = 0; k < 2000 && n < 3; k++) {
    now += 30_000; s = E.advance(s, now).state;
    if (s.pending?.k === 'event') { s = E.act(s, { type: 'ev', i: 0, rt: 60000 } as any, now).state; n++; }
    else if (s.pending) s = E.act(s, s.pending.k === 'scene' && s.pending.choices ? { type: 'scene', i: 0 } : { type: 'dismiss' }, now).state;
  }
  assert.ok(n >= 1, 'an event came');
  const tot = Object.values(s.eng || {}).reduce((a: number, g: any) => a + g.n, 0);
  assert.equal(tot, n, 'every answered event was recorded');
});

test('answering a story records an anonymous choice for "what other founders did"', () => {
  let s: any = E.newGame({ name: 'A', co: 'K', city: 'Pune', sector: 'saas', year: 2026, seed: 4, now: T0, demo: true } as any).state;
  s.wev = Math.floor((Math.floor((T0 + 19800000) / 864e5) + 3) / 7);
  let now = T0, ev: any = null;
  for (let k = 0; k < 2000 && !ev; k++) {
    now += 30_000; s = E.advance(s, now).state;
    if (s.pending?.k === 'event') { const r = E.act(s, { type: 'ev', i: 0 } as any, now); s = r.state; ev = (r.events || []).find((e: any) => e.t === 'choice'); }
    else if (s.pending) s = E.act(s, s.pending.k === 'scene' && s.pending.choices ? { type: 'scene', i: 0 } : { type: 'dismiss' }, now).state;
  }
  assert.ok(ev, 'a choice event was emitted');
  assert.ok(ev.ev && ev.c && (ev.good === 0 || ev.good === 1));
  assert.equal(Object.keys(ev).sort().join(','), 'c,ev,good,t', 'nothing about the player');
});

test('parents offer their savings only while the company is small', async () => {
  const { storyArcs } = await import('../lib/engine/stories.ts');
  let st: any = { goal: 1, mi: 20, phase: 'hq', flags: { dad: 'went', dadAt: 8 } };
  const G = { S: () => st, fl: (k: string) => st.flags[k], ago: (k: string) => st.mi - (st.flags[k + 'At'] ?? -999) };
  const fa2 = (storyArcs(G) as any[]).find((e) => e.id === 'fa2');
  assert.equal(fa2.when(), true);
  st = { ...st, goal: 4 };
  assert.equal(fa2.when(), false, 'a company past Series B does not need its parents\' savings');
});

test('without a co-founder, Priya never talks about "we" or the standups', async () => {
  const { MOMENTS } = await import('../lib/engine/moments.ts') as any;
  const solo = { flags: {}, fin: { months: [{ rev: 1 }] }, origin: 'student', country: 'in' };
  for (const m of MOMENTS) for (const [who, line] of m.lines(solo)) if (who === 'priya') assert.ok(!/\bwe\b|standups/i.test(line), `${m.id}: ${line}`);
  const co = { ...solo, flags: { priya: 'cofounder' } };
  assert.ok(MOMENTS.find((m: any) => m.id === 'firstprofit').lines(co)[0][1].includes('We made money'));
});

test('the intern-poaching card needs someone on the team to poach', async () => {
  const { G_MORE } = await import('../lib/engine/scenarios.ts');
  const c = (G_MORE as any[]).find((x) => x.id === 'x_poach');
  assert.equal(c.when({ team: 0 }), false, 'a founder with no hires has no intern');
  assert.equal(c.when({}), false);
  assert.equal(c.when({ team: 1 }), false, 'a co-founder alone is not an intern');
  assert.equal(c.when({ team: 2 }), true);
  const notice = (G_MORE as any[]).find((x) => x.id === 'x_notice');
  assert.ok(!/alone/.test(JSON.stringify(notice)), 'the founder may have a co-founder');
});

test('the notice-period buyout card is not dealt in the US, where jobs are at will', async () => {
  const { G_MORE } = await import('../lib/engine/scenarios.ts');
  const c = (G_MORE as any[]).find((x) => x.id === 'x_notice');
  assert.ok(Array.isArray(c.cty) && !c.cty.includes('us'), 'no 90-day notice period to buy out in the US');
  for (const k of ['in', 'uk', 'sg', 'ae', 'ng']) assert.ok(c.cty.includes(k), k);
});

test('the cash-on-delivery returns card is dealt only where cash on delivery is common', async () => {
  const { readFileSync, readdirSync } = await import('node:fs');
  // the card lives in the engine: core.ts or one of the files split out of it (lib/engine/systems)
  const dir = new URL('../lib/engine/systems/', import.meta.url);
  const files = [new URL('../lib/engine/core.ts', import.meta.url), ...readdirSync(dir).filter((f) => f.endsWith('.ts')).map((f) => new URL(f, dir))];
  // read with the spaces taken out, so the check does not depend on how the files are laid out; the card ends where the next one starts
  const src = files.map((f) => readFileSync(f, 'utf8')).join('\n').replace(/\s+/g, '');
  const at = src.indexOf("{id:'p_returns'"), next = src.indexOf("{id:'", at + 5);
  const m = at < 0 ? null : src.slice(at, next < 0 ? at + 6000 : next).match(/cty:\[([^\]]*)\]/);
  assert.ok(m, 'p_returns carries a country list');
  const list = m![1].replace(/'/g, '').split(',');
  for (const k of ['us', 'uk', 'sg']) assert.ok(!list.includes(k), `no COD returns card in ${k}`);
  assert.ok(list.includes('in'));
});
