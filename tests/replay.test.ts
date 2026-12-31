// A game can be played again from its tape (lib/engine/replay.ts), a save and reload in the middle changes nothing,
// and the always-true rules hold after every step (lib/engine/invariants.ts).
import test from 'node:test';
import assert from 'node:assert/strict';
import { replay, step, firstDifference, type Step } from '../lib/engine/replay.ts';
import { broken, brokenBetween, unreal } from '../lib/engine/invariants.ts';

/* three whole games by the simulator's players, recorded: a lazy one that burns out early, a risky one that goes
   broke, a careful one that runs for years */
process.argv[1] = 'replay-test'; // the simulator plays its own batch only when run as the script
const { play } = await import('./sim.ts');
const GAMES = [
  [1001, 'lazy', 'upi'],
  [1005, 'risky', 'food'],
  [1006, 'diligent', 'health'],
] as const;
const taped = GAMES.map(([seed, style, sector]) => {
  const tape: Step[] = [];
  const r = play(seed, style as any, sector, 'Pune', 2026, 'in', undefined, { tape: (s: any) => tape.push(s) });
  return { name: `${style} ${sector} ${seed}`, tape, played: JSON.stringify(r.state), months: r.state.mi };
});

test('the games are real ones: hundreds of steps, years of play, each to an ending', () => {
  for (const g of taped) {
    assert.ok(g.tape.length > 300, `${g.name}: ${g.tape.length} steps`);
    assert.equal(g.tape[0].k, 'new');
    assert.equal(JSON.parse(g.played).phase, 'over');
  }
  assert.ok(Math.max(...taped.map((g) => g.months)) >= 36, 'one of them runs three years or more');
});

test('replaying the tape gives the same game, to the last byte', () => {
  for (const g of taped) assert.equal(JSON.stringify(replay(g.tape)), g.played, g.name);
});

test('replaying it twice gives the same game twice: nothing is carried from one game to the next', () => {
  const [a, b] = [taped[1], taped[0]];
  const first = JSON.stringify(replay(a.tape));
  replay(b.tape); // another company played in between
  assert.equal(JSON.stringify(replay(a.tape)), first);
});

test('a save and reload in the middle changes nothing, wherever it falls', () => {
  for (const g of taped)
    for (const every of [1, 7, 40]) {
      if (every === 1 && g.tape.length > 600) continue; // every single step, on the short game only
      const reloaded = replay(g.tape, g.tape.length, (s, i) =>
        i % every === every - 1 ? JSON.parse(JSON.stringify(s)) : undefined,
      );
      assert.equal(JSON.stringify(reloaded), g.played, `${g.name}, saved and reloaded every ${every} step(s)`);
    }
});

test('the always-true rules hold after every step of every game', () => {
  let checks = 0;
  for (const g of taped) {
    let prev: any = null;
    replay(g.tape, g.tape.length, (s, i, st) => {
      const bad = [...broken(s), ...brokenBetween(prev, s)];
      assert.deepEqual(bad, [], `${g.name}, step ${i} (${JSON.stringify(st).slice(0, 80)}), month ${s.mi}`);
      prev = { mi: s.mi, ts: s.ts, phase: s.phase };
      checks++;
    });
  }
  assert.ok(checks > 3000, 'checks made: ' + checks);
});

test('a tape can be played part of the way, and one step at a time', () => {
  const g = taped[0];
  const half = replay(g.tape, 200);
  let s: any = null;
  for (let i = 0; i < 200; i++) s = step(s, g.tape[i]);
  assert.equal(JSON.stringify(s), JSON.stringify(half));
  assert.notEqual(JSON.stringify(half), g.played);
  assert.throws(() => replay(g.tape.slice(1)), /begins with how the company was started/);
  assert.throws(() => replay([]), /begins with/);
});

test('the first step where two versions part can be found', () => {
  const g = taped[0];
  assert.equal(firstDifference(g.tape, step, step), -1, 'the same rules never part');
  // a version that pays the company a rupee at step 120: that is the step reported
  const tampered = (s: any, st: Step) => {
    const next = step(s, st);
    return st === g.tape[120] ? { ...next, cash: next.cash + 1 } : next;
  };
  assert.equal(firstDifference(g.tape, step, tampered), 120);
});

/* ---------- the rules themselves ---------- */
const ok = () => ({
  phase: 'hq',
  cash: 1,
  users: 5,
  morale: 50,
  hype: 50,
  mi: 3,
  own: 60,
  staff: { eng: 2 },
  ppl: [{ id: 'a' }, { id: 'b' }],
  inbox: [{ id: 'm1' }],
  b: [{ i: 1, lvl: 1 }],
  cap: [
    { n: 'You', p: 60 },
    { n: 'Fund', p: 40 },
  ],
  accts: [{ id: 'k', n: 'Kola', sat: 50, share: 0.1 }],
  owed: [{ at: 9, k: 'term' }],
});

test('a sound game breaks no rule', () => {
  assert.deepEqual(broken(ok()), []);
  assert.deepEqual(broken({ phase: 'over', end: 'broke', cash: -5, users: 0, morale: 0, hype: 0, mi: 20 }), []);
});

test('each rule names what is wrong', () => {
  const cases: [string, (s: any) => void, RegExp][] = [
    ['a number that is not a number', (s) => (s.loans = [{ emi: NaN }]), /loans\.0\.emi is not a real number/],
    ['an infinity', (s) => (s.cash = Infinity), /cash is not a real number/],
    ['customers below zero', (s) => (s.users = -1), /users is below zero/],
    ['morale out of range', (s) => (s.morale = 130), /morale is outside 0 to 100/],
    ['a month that is not a whole number', (s) => (s.mi = 2.5), /the month is 2\.5/],
    ['over with no ending', (s) => (s.phase = 'over'), /over with no ending/],
    ['an ending on a live game', (s) => (s.end = 'ipo'), /an ending \(ipo\) on a game that is not over/],
    ['half a person', (s) => (s.staff.eng = 1.5), /staff\.eng is 1\.5/],
    ['the same person twice', (s) => s.ppl.push({ id: 'a' }), /the person a is on the books twice/],
    ['the same message twice', (s) => s.inbox.push({ id: 'm1' }), /the message m1 is in the inbox twice/],
    ['two buildings on a plot', (s) => s.b.push({ i: 1, lvl: 2 }), /two buildings stand on plot 1/],
    ['a cap table that does not add up', (s) => (s.cap[1].p = 55), /the cap table adds up to 115%/],
    ['a satisfaction out of range', (s) => (s.accts[0].sat = 140), /Kola: satisfaction is 140/],
    ['something owed with no month', (s) => s.owed.push({ k: 'term' }), /something owed has no month/],
  ];
  for (const [what, spoil, says] of cases) {
    const s = ok();
    spoil(s);
    const bad = broken(s);
    assert.ok(
      bad.some((b) => says.test(b)),
      `${what}: ${JSON.stringify(bad)}`,
    );
  }
});

test('between two moments: the calendar and the clock never run back, and a finished game stays finished', () => {
  assert.deepEqual(brokenBetween({ mi: 3, ts: 10, phase: 'hq' }, { mi: 3, ts: 11, phase: 'hq' }), []);
  assert.match(brokenBetween({ mi: 3 }, { mi: 2 })[0], /the month went back from 3 to 2/);
  assert.match(brokenBetween({ ts: 10 }, { ts: 9 })[0], /the clock went back/);
  assert.match(brokenBetween({ phase: 'over' }, { phase: 'hq' })[0], /a finished game started again/);
  assert.deepEqual(brokenBetween(null, { mi: 1 }), []);
});

test('reading a game for its rules changes nothing in it', () => {
  const s = replay(taped[0].tape, 150),
    before = JSON.stringify(s);
  broken(s);
  unreal(s);
  brokenBetween(s, s);
  assert.equal(JSON.stringify(s), before);
});
