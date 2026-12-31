// Every promise made to an investor is kept until it is judged (lib/engine/promises.ts).
// A second round closed before the first promise fell due used to replace it, and the first investor's promise was
// never judged. In sixty simulated games that happened at 18 of 81 rounds.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as E from '../lib/engine/core.ts';
import * as Promises from '../lib/engine/promises.ts';
import { boardStep__ } from '../lib/engine/systems/investor-memory.ts';

const T0 = 1_800_000_000_000;
const P = (inv: string, at: number, need = 1e6) => ({ inv, n: inv + ' Fund', from: need / 2, need, at });

test('the rule: a promise about to be replaced is kept waiting, and each falls due on its own month, oldest first', () => {
  assert.deepEqual(Promises.carry(undefined, null), []);
  assert.deepEqual(Promises.carry(undefined, P('a', 20)), [P('a', 20)]);
  const two = Promises.carry([P('a', 20)], P('b', 26));
  assert.deepEqual(
    two.map((p) => p.inv),
    ['a', 'b'],
  );
  assert.deepEqual(Promises.due(two, 19), { now: [], later: two });
  assert.deepEqual(
    Promises.due(two, 20).now.map((p) => p.inv),
    ['a'],
  );
  assert.deepEqual(
    Promises.due(two, 20).later.map((p) => p.inv),
    ['b'],
  );
  assert.deepEqual(
    Promises.due([P('b', 26), P('a', 20)], 30).now.map((p) => p.inv),
    ['a', 'b'],
  );
  const before = JSON.stringify(two);
  Promises.due(two, 30);
  assert.equal(JSON.stringify(two), before, 'reading what is due changes nothing');
});

/* A company taken through real funding rounds: deck, pipeline, meetings, term sheet, due diligence. */
function founder(seed: number) {
  let { state } = E.newGame({
    name: 'F',
    co: 'FundCo',
    city: 'Bengaluru',
    sector: 'saas',
    year: 2026,
    seed,
    now: T0,
    demo: true,
  } as any);
  let now = T0;
  const step = (a: any) => {
    now += 1000;
    const r = E.act(state, a, now);
    state = r.state;
    return r;
  };
  const quiet = () => {
    state.nextEvent = 1e9;
    state.nextRaid = 1e9;
    state.boardAt = 1e9;
    state.crunchAt = 1e9;
  };
  for (let k = 0; k < 6 && state.pending; k++)
    step(state.pending.k === 'scene' && state.pending.choices ? { type: 'scene', i: 0 } : { type: 'dismiss' });
  const clear = () => {
    const p = state.pending;
    if (!p) return false;
    step(p.k === 'pitch' ? { type: 'pa', i: 0 } : p.k === 'event' ? { type: 'ev', i: 0 } : { type: 'dismiss' });
    return true;
  };
  const tick = () => {
    now += 5000;
    state = E.advance(state, now).state;
    quiet();
  };
  return {
    get s() {
      return state;
    },
    set s(v: any) {
      state = v;
    },
    /** try to raise the next round now; true when it closed */
    raise() {
      const goal = state.goal;
      quiet();
      state.hype = 70;
      state.cash = Math.max(state.cash, 5e7);
      state.pcd = 0;
      step({ type: 'pitch' });
      if (state.pending?.k === 'deck') step({ type: 'deck', i: 0 });
      if (!state.fr) return false;
      state.fr.inv.forEach((_: any, k: number) => step({ type: 'reach', k, on: k < 2 }));
      for (let t = 0; t < 500 && state.fr; t++) {
        tick();
        if (clear()) continue;
        if (state.fr && state.fr.sheets.length && !state.fr.dd) step({ type: 'sign', k: 0 });
      }
      return state.goal > goal;
    },
    /** let months pass, answering whatever comes up with its first option */
    months(n: number) {
      const until = state.mi + n;
      for (let t = 0; t < n * 40 && state.mi < until; t++) {
        tick();
        clear();
      }
    },
    reload() {
      state = JSON.parse(JSON.stringify(state));
    },
  };
}

test('two real rounds inside a year: the first investor’s promise is still waiting after the second round closes', () => {
  let seen = 0;
  for (let seed = 1; seed <= 4 && !seen; seed++) {
    const g = founder(seed);
    if (!g.raise()) continue;
    const first = { ...g.s.promise };
    assert.ok(first.inv && first.at === g.s.mi + 12, 'the first round made a promise for a year on');
    // grow enough for the next round, and raise again as soon as investors will meet
    let second = false;
    for (let m = 0; m < 11 && !second; m++) {
      g.months(1);
      g.s.users = Math.max(g.s.users, 4e6);
      second = g.raise();
    }
    if (!second || g.s.mi >= first.at) continue;
    seen++;
    assert.notDeepEqual({ ...g.s.promise }, first, 'the second round made its own promise');
    assert.equal(g.s.promise.at, g.s.mi + 12);
    assert.deepEqual(g.s.promiseQ, [first], 'and the first is kept, exactly as it was made');
    // it is judged on its own month, across a save and reload, and then it is gone; the second is still running
    g.reload();
    const track = () =>
      (g.s.proof || []).filter((r: any) => r.source === 'investor' && String(r.detail).startsWith(first.n + ' · '))
        .length;
    const before = track();
    g.months(first.at - g.s.mi + 1);
    assert.equal(g.s.promiseQ, undefined, 'nothing is left waiting');
    assert.equal(track(), before + 1, 'the first promise was judged, once');
    assert.ok(
      (g.s.inbox || []).some((m: any) => m.from === first.n && /: you (hit|missed) the plan$/.test(m.title || '')),
      'and the investor wrote to say so',
    );
    assert.ok(g.s.promise && g.s.promise.at > g.s.mi, 'the second promise is still running');
  }
  assert.ok(seen, 'no company in four closed two rounds inside a year');
});

test('the board judges an earlier promise and the latest one by the same rule, each against its own figure', () => {
  const g = founder(21);
  const s = g.s;
  s.mi = 30;
  s.imem = {};
  s.boardConf = 0;
  s.promiseQ = [P('kept', 30, 1), P('later', 40, 1)];
  s.promise = P('missed', 30, 1e15);
  E.bindView(s);
  boardStep__();
  assert.equal(s.imem.kept, 10, 'kept: the investor remembers it well');
  assert.equal(s.imem.missed, -15, 'missed: and that one badly');
  assert.equal(s.boardConf, 6 - 10);
  assert.deepEqual(
    s.promiseQ.map((p: any) => p.inv),
    ['later'],
    'a promise not yet due waits',
  );
  assert.equal(s.promise, null);
  const titles = (s.inbox || []).map((m: any) => m.title);
  assert.ok(titles.includes('kept Fund: you hit the plan'));
  assert.ok(titles.includes('missed Fund: you missed the plan'));
});

test('a save from before this has no waiting list and plays exactly as it did', () => {
  const g = founder(22);
  const s = g.s;
  s.mi = 30;
  s.promise = P('only', 30, 1);
  delete s.promiseQ;
  E.bindView(s);
  boardStep__();
  assert.equal(s.promise, null);
  assert.equal(s.promiseQ, undefined);
  assert.equal(s.imem.only, 10);
});

test('the round keeps the earlier promise before it writes the new one', () => {
  const core = readFileSync(new URL('../lib/engine/core.ts', import.meta.url), 'utf8');
  const i = core.indexOf('S.promiseQ = Promises.carry(S.promiseQ, S.promise)'),
    j = core.indexOf('S.promise = {');
  assert.ok(i > 0 && j > i && j - i < 200, 'carry comes immediately before the new promise is written');
  assert.equal(core.split('S.promise = {').length - 1, 1, 'and that is the only place a promise is made');
});
