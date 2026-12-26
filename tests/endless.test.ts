import test from 'node:test';
import assert from 'node:assert/strict';
import { turfTap } from './turf-tap.ts';
import * as E from '../lib/engine/core.ts';
import { ABROAD_EXPANSION } from '../lib/engine/countries/meta.ts';

const T0 = 1_800_000_000_000;
const MONTH = 120; // campus seconds per game month
function game(o: any = {}) {
  let s: any = E.newGame({ name: 'Asha Rao', co: 'PalBhar', city: o.city || 'Mumbai', sector: 'qcom', year: o.year || 2026, seed: 5, now: T0, demo: true, lvl: 3, country: o.country } as any).state;
  let now = T0;
  let hold = false;
  const settle = (pick = 0) => { for (let k = 0; k < 8 && s.pending && !(hold && s.pending.k === 'succ' && !s.pending.forced); k++) s = E.act(s, s.pending.k === 'turf' ? turfTap(s) : s.pending.k === 'scene' && s.pending.choices ? { type: 'scene', i: 0 } : s.pending.k === 'event' ? { type: 'ev', i: s.pending.e.c[pick] && !s.pending.e.c[pick].sell ? pick : s.pending.e.c.findIndex((c: any) => !c.sell) } : s.pending.k === 'qtr' ? { type: 'guide', i: 1 } : s.pending.k === 'succ' && s.pending.forced ? { type: 'succeed', k: 1 } : { type: 'dismiss' }, now).state; };
  const api = {
    get s() { return s; }, set s(v) { s = v; },
    act(a: any) { now += 1000; settle(); s = E.advance(s, now).state; settle(); const r = E.act(s, a, now); s = r.state; return r; },
    months(n: number, pick = 0) { for (let t = 0; t < n * MONTH; t += 5) { now += 5000; settle(pick); if (s.morale < 40) s.morale = 60; /* these tests are about expansion, not a burnt-out team */ s = E.advance(s, now).state; if (s.phase !== 'hq') return; } settle(pick); },
    edit(f: (x: any) => void) { f(s); },
    hold(v: boolean) { hold = v; },
  };
  s.cash = 5e9;
  return api;
}
function list(g: any, px = 100) {
  g.edit((s: any) => { s.listed = 1; s.shares = 1e8; s.ipoPx = px; s.px = px; s.pxHist = [px]; s.qtrAt = s.clock + 360; s.qtrBase = 1; s.guide = .06; s.nextMkt = s.clock + 45; s.mood = 0; s.beats = 0; s.weak = 0; s.mcap = px * 1e8; s.own = 40; s.goal = 5; });
}

test('expanding abroad: locked early, then each filing takes time, then the country trades', { skip: !ABROAD_EXPANSION && 'Expansion abroad is switched off' }, () => {
  const g = game();
  g.edit(s => { s.goal = 1; });
  assert.notEqual(g.act({ type: 'abroad', id: 'uk' }).error, undefined);
  g.edit(s => { s.goal = 3; });
  const c0 = g.s.cash;
  assert.equal(g.act({ type: 'abroad', id: 'uk' }).error, undefined);
  assert.ok(g.s.cash < c0, 'entry fee paid');
  assert.equal(g.act({ type: 'abroad', id: 'in' }).error, 'bad country', 'home country is not abroad');
  let info = E.empireInfo(g.s).abroad.find((x: any) => x.id === 'uk')!;
    assert.notEqual(info.steps[0].name, 'Incorporate the company');
  for (let i = 0; i < 4; i++) { assert.equal(g.act({ type: 'abFile', id: 'uk' }).error, undefined); g.months(5); }
  info = E.empireInfo(g.s).abroad.find((x: any) => x.id === 'uk')!;
  assert.ok(info.live, 'live after four filings');
  const u = info.users; g.months(3);
  info = E.empireInfo(g.s).abroad.find((x: any) => x.id === 'uk')!;
  assert.ok(info.users > u && info.rev > 0, 'grows and earns');
  assert.ok(E.empireInfo(g.s).value > E.empireInfo(g.s).coValue, 'adds to empire value');
});

test('with expansion switched off, no new country can be opened, a subsidiary already open keeps trading', { skip: ABROAD_EXPANSION }, () => {
  const g = game(); g.edit(s => { s.goal = 3; });
  assert.equal(E.empireInfo(g.s).abroad.length, 0, 'no country is offered');
  for (const c of ['us', 'uk', 'sg', 'ae', 'ng']) assert.equal(g.act({ type: 'abroad', id: c }).error, 'not available');
  assert.ok(E.empireInfo(g.s).deals.every((d: any) => !d.c || d.c === 'in'), 'startups to back are Indian');
  g.edit(s => { s.abroad = [{ c: 'uk', at: s.mi, step: 0, due: 0, users: 0, rev: 0, live: 0, push: 0 }]; });
  assert.deepEqual(E.empireInfo(g.s).abroad.map((x: any) => x.id), ['uk'], 'an existing subsidiary is still shown');
  for (let i = 0; i < 4; i++) { assert.equal(g.act({ type: 'abFile', id: 'uk' }).error, undefined); g.months(5); }
  assert.ok(E.empireInfo(g.s).abroad[0].live, 'and still finishes its filings');
});

test('a company in every market', { skip: !ABROAD_EXPANSION && 'Expansion abroad is switched off' }, () => {
  const g = game(); g.edit(s => { s.goal = 3; });
  for (const c of ['us', 'uk', 'sg', 'ae', 'ng']) assert.equal(g.act({ type: 'abroad', id: c }).error, undefined);
  for (let i = 0; i < 4; i++) { for (const c of ['us', 'uk', 'sg', 'ae', 'ng']) g.act({ type: 'abFile', id: c }); g.months(5); }
  assert.equal(g.s.global, 1);
});

test('angel investing: needs your own money, stakes grow or die, exits pay you', () => {
  const g = game(); g.edit(s => { s.goal = 3; s.own = 60; });
  const d = E.empireInfo(g.s).deals;
  assert.equal(d.length, 3);
  assert.equal(d[0].q, undefined, 'hidden quality is not shown');
  assert.notEqual(g.act({ type: 'invest', k: 0 }).error === undefined && g.s.port?.length, 1, 'no money yet');
  for (let i = 0; i < 5; i++) g.act({ type: 'cashOut' });
  assert.ok(g.s.pcash > 0 && g.s.own <= 55.5, 'selling stock funds you');
  g.edit(s => { s.pcash = 1e10; });
  for (let k = 0; k < 3; k++) assert.equal(g.act({ type: 'invest', k }).error, undefined);
  assert.equal(g.act({ type: 'invest', k: 0 }).error, 'bad deal', 'a deal can only be taken once');
  assert.equal(g.s.port.length, 3);
  assert.equal(g.act({ type: 'advise', i: 0 }).error, undefined);
  g.act({ type: 'advise', i: 0 });
  assert.equal(g.s.port[0].adv, g.s.mi, 'advising has a cooldown');
  for (let y = 0; y < 8; y++) { g.months(12); for (let k = 0; k < 3; k++) g.act({ type: 'invest', k }); }
  const st = g.s.port.map((p: any) => p.st);
  assert.ok(st.some((x: string) => x !== 'live'), 'some companies exit or die: ' + st.join(','));
  assert.ok(g.s.port.length > 3);
});

test('public company: activists after a bad quarter, take private, list again', () => {
  const g = game(); list(g);
  g.edit(s => { s.px = 60; s.qn = 3; s.qtrBase = 1e12; });
  g.edit(s => { s.qtrAt = s.clock + 1; });
  let seen = false;
  for (let t = 0; t < 30; t++) { g.months(.05); if ((g.s.endQ || []).some((e: any) => /activist/i.test(e.title)) || g.s.actAt) { seen = true; break; } }
  assert.ok(seen, 'an activist shows up');
  const info = E.empireInfo(g.s).market;
  assert.ok(['Buy', 'Hold', 'Sell'].includes(info.rating));
  assert.ok(info.privCost > 0);
  const own0 = g.s.own;
  const rp = g.act({ type: 'goPriv' });
  assert.equal(rp.error, undefined);
  assert.equal(g.s.listed, 0);
  assert.ok(g.s.own > own0, 'you own more after the buyout');
  g.act({ type: 'relist' });
  assert.equal(g.s.listed, 0, 'too soon to list again');
  g.months(13);
  if (g.s.phase !== 'hq') return;
  assert.equal(g.act({ type: 'relist' }).error, undefined);
  g.act({ type: 'dismiss' });
  assert.equal(g.s.listed, 1);
});

test('future eras arrive after today and change the economy', () => {
  const g = game({ year: 2026 });
  g.edit(s => { s.sy = 2031; s.goal = 2; });
  g.months(30);
  assert.ok((g.s.futN || 0) >= 1, 'at least one generated era');
  const titles = (g.s.log || []).map((l: any) => l.m || l.t || l).join(' ');
  assert.match(titles, /203\d:/);
});

test('ageing, succession and retirement', () => {
  const g = game();
  g.edit(s => { s.age0 = 44; s.genAt = s.mi; });
  assert.equal(E.empireInfo(g.s).age, 44);
  assert.notEqual(g.act({ type: 'succMenu' }).error, undefined, 'too early');
  g.edit(s => { s.age0 = 59; s.genAt = s.mi - 11; });
  g.months(2);
  // the board asked; the test harness picks the first choice, which opens the succession plan and picks the partner
  assert.ok((g.s.gen || 1) >= 2 || g.s.succAsk, 'board raised succession');
  g.edit(s => { s.age0 = 50; s.genAt = s.mi; });
  const n0 = g.s.name, gen0 = g.s.gen || 1;
  g.hold(true);
  const rs = g.act({ type: 'succMenu' });
  assert.equal(rs.error, undefined);
  assert.equal(g.s.pending.k, 'succ');
  assert.equal(g.s.pending.opts.length, 3);
  const rq = g.act({ type: 'succeed', k: 0 });
  assert.equal(rq.error, undefined);
  assert.notEqual(g.s.name, n0);
  assert.equal(g.s.gen, gen0 + 1);
  assert.match(g.s.name, /Rao$/, 'your child keeps the family name');
  assert.ok(g.s.gens.length >= 1);
  const lg = E.empireInfo(g.s).legacy;
  assert.ok(lg.score > 0 && lg.gens === g.s.gen);
  assert.equal(g.act({ type: 'retire' }).error, undefined);
  assert.equal(g.s.phase, 'over');
  assert.equal(g.s.end, 'retire');
  assert.ok(g.s.legacy.score > 0);
  assert.ok(E.repFor('retire', 0, 0, 0, g.s.legacy.score) >= 100);
});

test('rankings ladder: country first, then the world', () => {
  const g = game();
  const L = E.empireInfo(g.s).ladder;
  assert.equal(L.length, 6);
  assert.ok(L.every((r: any, i: number) => i === 0 || r.at >= L[i - 1].at));
  g.edit(s => { s.val = L[2].at * 1.01; s.goal = 3; });
  g.months(1);
  assert.ok(g.s.rankHit.length >= 3);
  const us = game({ country: 'us', city: 'Austin' });
  assert.match(E.empireInfo(us.s).ladder.map((r: any) => r.n).join('|'), /United States/);
});

test('forty years of endless play stays stable', () => {
  for (const c of ['in', 'us', 'ng']) {
    const g = game({ country: c === 'in' ? undefined : c, city: c === 'us' ? 'Austin' : c === 'ng' ? 'Lagos' : 'Mumbai', year: 2026 });
    list(g);
    g.edit(s => { s.pcash = 5e8; });
    for (let y = 0; y < 40 && g.s.phase === 'hq'; y++) {
      if (y === 2) g.act({ type: 'abroad', id: c === 'us' ? 'uk' : 'us' });
      if (y < 6) g.act({ type: 'abFile', id: c === 'us' ? 'uk' : 'us' });
      g.act({ type: 'invest', k: y % 3 });
      g.months(12, y % 2);
    }
    const s = g.s;
    assert.ok(Number.isFinite(s.cash) && Number.isFinite(s.px || 0), `${c}: numbers stay finite`);
    assert.ok(s.phase === 'hq' || ['ousted', 'broke', 'burnout'].includes(s.end), `${c}: ${s.phase} ${s.end}`);
    if (s.phase === 'hq') { assert.ok((s.gen || 1) >= 2, `${c}: a successor took over within 40 years`); assert.ok((s.futN || 0) >= 10, `${c}: future eras keep coming (${s.futN})`); }
  }
});
