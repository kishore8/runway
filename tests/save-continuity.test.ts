// A saved company is the same company when it comes back. The game is stored as JSON after every action
// (lib/game/store.ts), so anything that does not survive JSON, or that is kept outside the state, would make a
// reloaded game drift from one that was never interrupted. These tests save and reload at every point they can and
// compare the result with an uninterrupted run. They also load saves made before the newer fields existed.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
import { Action } from '../lib/game/action-schema.ts';
import * as F from '../lib/engine/fortnight.ts';
import * as U from '../lib/engine/fortnight-squeeze.ts';
import { SLOT } from '../lib/engine/systems/fortnight.ts';
import { play } from './sim.ts';
import { growthBot, randomBot, readerBot } from './fortnight-bots.ts';

const save = <T>(x: T): T => JSON.parse(JSON.stringify(x));
function rnd(seed: number) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const read = () => (E as any).fortnightInfo();
/** What a finished game is, for comparing two of them. */
const sig = (r: any) => ({ end: r.end, months: r.gameMonths, mi: r.state.mi, cash: Math.round(r.state.cash), users: Math.round(r.state.users), morale: r.state.morale, hype: r.state.hype, fn: r.state.fn && { n: r.state.fn.n, at: r.state.fn.at, before: r.state.fn.before, acctAt: r.state.fn.acctAt, nameOwed: r.state.fn.nameOwed }, ppl: (r.state.ppl || []).map((p: any) => [p.id, p.trust, (p.mem || []).length]), rival: r.state.rival?.str, errors: r.errors });

test('a whole game saved and reloaded after every action ends exactly like one that was never interrupted', () => {
  const bots = { alone: () => undefined, random: () => randomBot(rnd(9), read), growth: () => growthBot(read), reader: () => readerBot(read) };
  for (const [sector, style] of [['upi', 'diligent'], ['ev', 'diligent'], ['coffee', 'risky'], ['saas', 'lazy']] as const)
    for (const [way, bot] of Object.entries(bots)) {
      const run = (stored: boolean) => {
        let state: any = null;
        // `from` starts a game from a stored state; here the whole game is replayed with every state passed through JSON
        const r: any = play(4100, style, sector, 'Hyderabad', 2026, 'in', undefined, { fortnight: bot(), maxMi: 34, ...(stored ? { client: true } : {}), onStep: (s: any) => { state = s; } } as any);
        assert.ok(state);
        return r;
      };
      assert.deepEqual(sig(run(true)), sig(run(false)), `${sector} ${style} ${way}`);
    }
});

test('a state that has been through JSON is byte for byte what it was', () => {
  // nothing in a saved company is a Date, a Map, a function, NaN, Infinity or undefined inside an array
  for (const sector of ['upi', 'skincare']) {
    const r: any = play(4101, 'diligent', sector, 'Hyderabad', 2026, 'in', undefined, { fortnight: readerBot(read), maxMi: 30 } as any);
    const once = JSON.stringify(r.state), twice = JSON.stringify(save(r.state));
    assert.equal(twice, once, sector);
    const bad: string[] = [];
    const walk = (x: any, path: string) => {
      if (typeof x === 'number' && !Number.isFinite(x)) bad.push(path + ' = ' + x);
      else if (typeof x === 'function' || x instanceof Date || x instanceof Map || x instanceof Set) bad.push(path + ' is not plain data');
      else if (Array.isArray(x)) x.forEach((y, i) => (y === undefined ? bad.push(`${path}[${i}] is undefined`) : walk(y, `${path}[${i}]`)));
      else if (x && typeof x === 'object') for (const [k, v] of Object.entries(x)) walk(v, path + '.' + k);
    };
    walk(r.state, 'state');
    assert.deepEqual(bad.slice(0, 5), [], sector);
  }
});

const T0 = 1800000000000;
function company(sector = 'upi') {
  const g: any = { now: T0 };
  g.s = E.newGame({ name: 'K', co: 'Roast', sector, city: 'Hyderabad', year: 2026, seed: 7, now: T0, country: 'in', demo: true, lvl: 3 } as any).state;
  g.s.pending = null;
  g.s.staff = { eng: 3, sup: 2, rep: 3, ops: 1, cfo: 1 };
  g.s.ppl = [{ n: 'Ananya Rao', role: 'ops' }, { n: 'Kabir Shah', role: 'eng' }, { n: 'Meera Iyer', role: 'cfo' }].map((p, i) => ({ id: 'p' + (i + 1), tr: 'loyal', trust: 60, xp: 0, ...p, mi: (g.s.mi || 0) - 30 }));
  g.s.pplN = 3;
  g.step = (stored: boolean) => {
    g.now += 3000;
    g.s = E.advance(g.s, g.now, 'live').state;
    if (g.s.pending) g.s.pending = null;
    if (stored) g.s = save(g.s);
  };
  g.wait = (seconds: number, stored = false) => { for (let left = seconds; left > 0; left -= 3) g.step(stored); };
  g.act = (a: any) => {
    const r = E.act(g.s, Action.parse({ type: 'fortnight', ...a, rev: g.s.fn?.cur?.rev }), g.now);
    g.s = r.state;
    if (g.s.pending) g.s.pending = null;
    return r.error;
  };
  g.wait(121);
  return g;
}
const after = (g: any) => ({ cash: Math.round(g.s.cash), users: Math.round(g.s.users), hype: g.s.hype, morale: g.s.morale, mi: g.s.mi, last: g.s.fn.last && { units: g.s.fn.last.units, hype: g.s.fn.last.hype, open: g.s.fn.last.f.open, plan: g.s.fn.last.f.plan, ev: g.s.fn.last.f.ev.length, meet: g.s.fn.last.f.meet }, before: g.s.fn.before, trust: g.s.ppl.map((p: any) => p.trust), rival: g.s.rival?.str });

test('a fortnight saved and reloaded at every half-day ends exactly like one that ran straight through', () => {
  const plan = (g: any) => {
    assert.equal(g.act({ do: 'add', a: 'call-customers', s: 0, by: 1 }), undefined);
    assert.equal(g.act({ do: 'add', a: 'promotion', s: 4 }), undefined);
    assert.equal(g.act({ do: 'begin' }), undefined);
  };
  const finish = (g: any, stored: boolean) => {
    g.wait(SLOT * 2, stored);
    if (g.s.fn.cur?.hold) {
      if (stored) g.s = save(g.s);
      assert.equal(g.act({ do: 'go' }), undefined);
      assert.equal(g.act({ do: 'add', a: 'narrow-fix', s: g.s.fn.cur.at + 1 }), undefined);
    }
    g.wait(F.SLOTS * SLOT + 6, stored);
    // and on for three months, with the problem's weight on every one of them
    g.wait(360, stored);
    return after(g);
  };
  const a = company(), b = company();
  plan(a);
  plan(b);
  const straight = finish(a, false), stored = finish(b, true);
  assert.deepEqual(straight.last.plan.map((i: any) => i.a).sort(), ['call-customers', 'narrow-fix', 'promotion']);
  assert.deepEqual(stored, straight);
});

test('a save made before any of the newer fields existed loads, plays on and closes its fortnight', () => {
  // as stored by the first version of the fortnight: no kind of business, no minds, no lasting weight, no account rhythm
  const old = company('ev');
  const cur = old.s.fn.cur;
  for (const k of Object.keys(cur.sit.n)) if (/^k[A-Z]|^customers$|^handSlower$|^slowTeam$/.test(k)) delete cur.sit.n[k];
  for (const k of ['fixReach', 'lendWeak', 'opsSaid', 'techSaid', 'opsDoubts', 'techDoubts', 'again']) delete cur.sit.w[k];
  delete cur.sit.meeting?.settles;
  delete cur.whoAt;
  delete old.s.fn.acctAt;
  delete old.s.fn.nameOwed;
  old.s.fn.before = { open: 9 }; // no seen, no built, no known
  for (const p of old.s.ppl) { delete p.mem; delete p.trust; }
  old.s = save(old.s);
  assert.equal(old.act({ do: 'add', a: 'full-fix', s: 0 }), undefined);
  assert.equal(old.act({ do: 'begin' }), undefined);
  old.wait(F.SLOTS * SLOT + 6, true);
  assert.equal(old.s.fn.cur, undefined, 'it closed');
  assert.ok(old.s.fn.last.f.plan[0].st === 'done');
  assert.ok(Number.isFinite(old.s.users) && Number.isFinite(old.s.hype) && Number.isFinite(old.s.cash));
  // and the months after it run, with a new fortnight offered in its time
  old.wait(5 * 120 + 30, true);
  assert.ok(old.s.fn.cur || old.s.fn.n >= 1);
  assert.equal(old.s.phase, 'hq');

  // a save from before the fortnight existed at all
  const older = company('coffee');
  delete older.s.fn;
  older.s = save(older.s);
  older.wait(250, true);
  assert.ok(older.s.fn?.cur || older.s.fn?.n >= 0, 'it is offered one');
  assert.equal(older.s.phase, 'hq');
});

test('the brief’s own fixture, saved at each of its twenty half-days in turn, ends as it does unsaved', () => {
  const steps: [string, number][] = [['full-fix', 0], ['lend-support', 2], ['prepare-review', 4]];
  const run = (at: number) => {
    let f = F.open(U.ID, U.fixture());
    let cash = f.sit.cash;
    for (const [a, s] of steps) F.schedule(f, U.actions(f), { a, s, rev: f.rev }, cash);
    if (at >= 0) { cash -= F.advance(f, U.actions(f), at, cash); f = save(f); }
    cash -= F.advance(f, U.actions(f), F.SLOTS, cash);
    return { open: f.open, closed: f.closed, spent: f.spent, ev: f.ev, meet: f.meet, cash, line: U.receiptLine(f) };
  };
  const straight = run(-1);
  assert.equal(straight.open, 20);
  for (let s = 0; s <= F.SLOTS; s++) assert.deepEqual(run(s), straight, 'saved at half-day ' + s);
});
