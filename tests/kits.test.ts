// Business kits: each kind of company builds only its own offices, hires only its own people, and the brain
// says when something it cannot run without is missing.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
import { KITS } from '../lib/engine/kits.ts';
const T0 = 1_800_000_000_000;
const game = (sector: string, country = 'in', seed = 3) => {
  const s: any = E.newGame({ name: 'A', co: 'K', city: country === 'in' ? 'Pune' : undefined, sector, year: 2026, seed, now: T0, demo: true, country } as any).state;
  s.wev = Math.floor((Math.floor((T0 + 19800000) / 864e5) + 3) / 7); E.bindView(s); return s;
};

test('every kit names real buildings and roles, and never removes what the game needs to run', () => {
  for (const [id, k] of Object.entries(KITS)) {
    for (const part of [k, ...Object.values(k.c || {})]) {
      for (const t of part.no || []) assert.ok(!['hq', 'farm', 'lab', 'cafe'].includes(t), `${id} cannot drop ${t}`);
      for (const m of part.must || []) assert.ok(!(k.no || []).includes(m.t), `${id} must have ${m.t} but cannot build it`);
    }
  }
});

test('a quick commerce company in India runs dark stores, licenced by FSSAI, and cannot build a brand studio', () => {
  const s = game('qcom');
  assert.equal(E.bname('farm'), 'Dark Store');
  assert.match(E.bname('shield'), /FSSAI/);
  assert.match(E.bdesc('farm'), /pickers/);
  assert.equal(E.bOK('studio'), false);
  assert.equal(E.maxN('studio', s.city), 0);
  assert.equal(E.rn('ops'), 'Dark store manager');
});

test('the same business differs by country: remittances in Nigeria need the CBN IMTO licence', () => {
  game('remit', 'ng');
  assert.match(E.bname('shield'), /IMTO/);
  const k: any = E.kitInfo();
  assert.ok(k.gaps.some((g: any) => g.t === 'shield'), 'the licence is missing at the start');
});

test('software companies have no warehouse; razor brands have a contract manufacturer', () => {
  game('saas'); assert.equal(E.bOK('wh'), false);
  game('razor'); assert.equal(E.bname('farm'), 'Contract Manufacturer'); assert.equal(E.bOK('wh'), true);
});

test('the brain raises a missing essential in the inbox, naming what to build', () => {
  let s: any = game('remit', 'ng', 7); s.cash = 5e8;
  let now = T0, m: any = null;
  for (let k = 0; k < 900 && !m; k++) {
    now += 30_000; s = E.advance(s, now).state;
    m = (s.inbox || []).find((x: any) => x.need);
    if (s.pending) s = E.act(s, s.pending.k === 'event' ? { type: 'ev', i: 0 } : s.pending.k === 'scene' && s.pending.choices ? { type: 'scene', i: 0 } : { type: 'dismiss' }, now).state;
    s.cash = Math.max(s.cash, 5e8);
  }
  assert.ok(m, 'a message about the missing licence arrived');
  assert.match(m.title, /no IMTO Licence/);
  assert.match(m.text, /cannot move money across borders/);
});
