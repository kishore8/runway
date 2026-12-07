import test from 'node:test';
import assert from 'node:assert/strict';
import { storyArcs, storyEpilogue } from '../lib/engine/stories.ts';
import { storyHeart } from '../lib/engine/heart.ts';
import { INDIA_RE } from '../lib/engine/countries/base.ts';
import * as E from '../lib/engine/core.ts';

const FX = new Set(['cash', 'cashPct', 'users', 'usersPct', 'hype', 'morale', 'own', 'layoff', 'budgetPct', 'salPct', 'opsPct', 'sale', 'fund']);
const ARCH = new Set(['software', 'fintech', 'marketplace', 'brand', 'food', 'hardware', 'health', 'edu', 'property']);
const S: any = { mi: 30, goal: 3, morale: 20, hype: 50, phase: 'hq', flags: {}, cash: 1 };
const GS: any = { S: () => S, fl: (k: string) => S.flags[k], ago: () => 99, mom: () => 0, runwayM: () => 1.5, netBurn: () => 500000, cname: (id: string) => id, fmt: (v: number) => String(v), money: (v: number) => 'M' + v, prod: () => ({ u: 'scooter', us: 'scooters', price: 120000 }), price: () => 120000, units: () => 300, mrr: () => 36000000, heads: () => 12, staffN: () => 20, payroll: () => 4000000, arch: () => 'hardware' };
const arcs = [...storyArcs(GS), ...storyHeart(GS)].map((e: any) => (e.build ? { ...e, ...e.build() } : e));

const texts = (e: any) => {
  const o: string[] = [String(typeof e.title === 'function' ? e.title({}) : e.title), e.text || '', e.learn || ''];
  for (const [, t] of e.lines || []) o.push(t);
  for (const c of e.c) { o.push(c.l); for (const r of [c, c.win, c.lose]) if (r && r.t) o.push(r.t); }
  return o;
};

test('story arcs are well formed', () => {
  const ids = new Set();
  assert.ok(arcs.length >= 50);
  for (const e of arcs) {
    assert.ok(!ids.has(e.id), 'duplicate id ' + e.id); ids.add(e.id);
    assert.ok(e.c.length >= 1 && e.c.length <= 4, e.id);
    assert.equal(typeof e.when, 'function', e.id);
    if (e.arch) assert.ok(ARCH.has(e.arch), e.id + ' arch');
    for (const [who] of e.lines || []) assert.ok(E.cast[who], `${e.id}: unknown speaker ${who}`);
    for (const c of e.c) for (const r of [c, c.win, c.lose]) if (r && r.fx) for (const k of Object.keys(r.fx)) assert.ok(FX.has(k), `${e.id}: fx ${k}`);
    for (const c of e.c) if (c.odds) assert.ok(c.win && c.lose, e.id + ' risky choice needs win and lose');
  }
});

test('story text reads right in every country (no India-only words)', () => {
  for (const e of arcs) for (const t of texts(e)) assert.doesNotMatch(t, INDIA_RE, `${e.id}: ${t}`);
});

test('the story branches on earlier choices', () => {
  const by = (id: string) => arcs.find((a: any) => a.id === id);
  S.flags = { priya: 'cofounder' }; assert.ok(by('cf1').when());
  S.flags = { priya: 'declined' }; assert.ok(!by('cf1').when());
  S.flags = { priya: 'cofounder', cfRole: 'you' }; assert.ok(by('cf2b').when()); assert.ok(!by('cf2a').when());
  S.flags = { rel: 'drift' }; assert.ok(by('lf3').when());
  assert.ok(storyEpilogue({ rel: 'ended' }, 'ipo').length === 1);
});

test('every country gets a family cast for the life track', () => {
  for (const country of ['in', 'us', 'uk', 'sg', 'ae', 'ng']) {
    const { state } = E.newGame({ name: 'Asha Rao', co: 'X', city: country === 'in' ? 'Pune' : (E as any).ALL_CITIES[0], sector: 'saas', year: 2026, seed: 2, now: 1, country } as any);
    const s: any = state; E.bindView(s);
    for (const id of ['partner', 'friend', 'doc', 'dad']) assert.ok(E.castName(s, id) && E.castName(s, id) !== id, `${country} ${id}`);
  }
});
