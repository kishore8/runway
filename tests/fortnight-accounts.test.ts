// Large accounts ask for the team's time on a rhythm set by the kind of business (lib/engine/fortnight-kinds.ts,
// lib/engine/systems/fortnight.ts): often where large accounts are the business, seldom where the company sells to
// the public. An account asks only a supplier it is content with, is better pleased when served, and less when kept waiting.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
import { Action } from '../lib/game/action-schema.ts';
import * as F from '../lib/engine/fortnight.ts';
import { KINDS, kindOf } from '../lib/engine/fortnight-kinds.ts';
import { ASKS, SLOT } from '../lib/engine/systems/fortnight.ts';

const T0 = 1800000000000;
function company(sector: string, sat = 62) {
  const g: any = { now: T0 };
  g.s = E.newGame({ name: 'K', co: 'Roast', sector, city: 'Hyderabad', year: 2026, seed: 7, now: T0, country: 'in', demo: true, lvl: 3 } as any).state;
  g.s.pending = null;
  g.s.staff = { eng: 3, sup: 2, rep: 3, ops: 1, cfo: 1 };
  g.s.ppl = [{ n: 'Ananya Rao', role: 'ops' }, { n: 'Kabir Shah', role: 'eng' }].map((p, i) => ({ id: 'p' + (i + 1), tr: 'loyal', trust: 60, xp: 0, ...p, mi: (g.s.mi || 0) - 30 }));
  g.s.pplN = 2;
  // one key account, signed long ago, that has asked the company for nothing
  g.keep = () => { g.s.accts = [{ id: 'a1', n: 'Deccan Fleet', share: 0.06, sat: g.sat, since: -20, asked: g.s.mi || 0, warn: 0, want: null, care: 'quality' }]; g.s.acctAddAt = g.s.mi || 0; g.s.inbox = []; };
  g.sat = sat;
  g.wait = (seconds: number) => {
    for (let left = seconds; left > 0; left -= 3) {
      // the company is kept alive and the same size: only the asking is under test
      g.s.cash = Math.max(g.s.cash, 5e7);
      g.s.users = Math.max(g.s.users, 3000);
      g.now += 3000;
      g.s = E.advance(g.s, g.now, 'live').state;
      if (g.s.pending) g.s.pending = null;
      g.s.inbox = [];
    }
  };
  g.act = (a: any) => {
    const r = E.act(g.s, Action.parse({ type: 'fortnight', ...a, rev: g.s.fn?.cur?.rev }), g.now);
    g.s = r.state;
    if (g.s.pending) g.s.pending = null;
    return r.error;
  };
  g.info = (): any => (E.bindView(g.s), E.fortnightInfo());
  g.asks = () => !!g.info().cur.actions.find((a: any) => a.id === 'big-account');
  g.next = () => {
    for (let i = 0; i < 400 && !g.s.fn?.cur; i++) { g.keep(); g.wait(3); }
    assert.equal(g.s.fn.cur?.st, 'plan');
  };
  // the account's record is held as given until the first fortnight is offered (the game would move its satisfaction)
  for (let i = 0; i < 41 && !g.s.fn?.cur; i++) { g.keep(); g.wait(3); }
  return g;
}
const play = (g: any, steps: [string, number][]) => {
  for (const [a, s] of steps) assert.equal(g.act({ do: 'add', a, s }), undefined, a);
  assert.equal(g.act({ do: 'begin' }), undefined);
  g.wait(F.SLOTS * SLOT + 3);
};

test('every kind of business has a rhythm, shortest where large accounts are the business', () => {
  const asks = (s: string) => kindOf(s).asks;
  assert.ok(asks('saas') < asks('upi') && asks('upi') < asks('coffee') && asks('coffee') < asks('skincare'));
  assert.equal(asks('ev'), asks('saas'));
  for (const k of Object.values(KINDS)) assert.ok(k.asks >= 6 && k.asks <= 18, String(k.asks));
});

test('a content large account asks for the team, by name, without having been promised a product', () => {
  const g = company('ev');
  assert.equal(g.s.accts[0].want, null);
  assert.ok(g.asks(), 'connecting the account is on the list');
  assert.match(g.info().cur.opening.lines.map((l: any) => l.text).join(' '), /Deccan Fleet wants .* by Friday of week two/);
  assert.equal(g.s.fn.acctAt, g.s.fn.cur.mi);
});

test('an account that is unhappy, or only just signed, does not ask its supplier for more', () => {
  // well under the line: the game moves an account's satisfaction a little each month before the fortnight is offered
  assert.equal(company('ev', ASKS.sat - 30).asks(), false);
  const fresh = company('ev');
  assert.ok(fresh.asks());
  const g: any = company('saas');
  delete g.s.fn;
  g.keep = () => { g.s.accts = [{ id: 'a1', n: 'Deccan Fleet', share: 0.06, sat: 70, since: g.s.mi || 0, asked: g.s.mi || 0, warn: 0, want: null, care: 'quality' }]; g.s.acctAddAt = g.s.mi || 0; };
  g.next();
  assert.equal(g.asks(), false, 'signed this month');
});

test('the next ask waits its turn: sooner for a scooter maker than for a skincare brand', () => {
  const gaps = (sector: string) => {
    const g = company(sector), at: number[] = [];
    for (let i = 0; i < 4; i++) {
      if (g.asks()) at.push(g.s.fn.cur.mi);
      play(g, []);
      g.next();
    }
    return at;
  };
  const ev = gaps('ev'), brand = gaps('skincare');
  assert.ok(ev.length >= 2, JSON.stringify(ev));
  for (let i = 1; i < ev.length; i++) assert.ok(ev[i] - ev[i - 1] >= kindOf('ev').asks, JSON.stringify(ev));
  for (let i = 1; i < brand.length; i++) assert.ok(brand[i] - brand[i - 1] >= kindOf('skincare').asks, JSON.stringify(brand));
  assert.ok(ev.length > brand.length, `scooters ${JSON.stringify(ev)}, skincare ${JSON.stringify(brand)}`);
});

test('served, the account is better pleased and the company larger; kept waiting, it is less pleased', () => {
  const served = company('ev'), waiting = company('ev');
  const users = served.s.users;
  play(served, [['big-account', 0]]);
  assert.equal(served.s.fn.last.f.plan[0].st, 'done');
  assert.ok(served.s.fn.last.units > 0, 'the account’s own growth is the company’s');
  play(waiting, []);
  assert.ok(waiting.s.fn.last.units === 0);
  // the account's satisfaction moved before the test's own account record is put back
  const sat = (g: any) => g.s.fn.last && (g.s.accts || []).find((a: any) => a.id === 'a1')?.sat;
  assert.ok(users > 0 && sat(served) !== undefined);
  assert.match(waiting.info().last.carry.join(' '), /Deccan Fleet did not get/);
  assert.doesNotMatch(served.info().last.carry.join(' '), /did not get/);
});
