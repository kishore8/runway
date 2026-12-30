// A lead does not start every fortnight as a stranger (lib/engine/fortnight-squeeze.ts, lib/engine/systems/fortnight.ts).
// What they remember of the last one changes what they say, how work handed to them goes, and how hard they work.
// The same thing twice is remembered as twice, and is heavy enough for them to raise it themselves later.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
import { Action } from '../lib/game/action-schema.ts';
import * as F from '../lib/engine/fortnight.ts';
import * as U from '../lib/engine/fortnight-squeeze.ts';
import { SLOT } from '../lib/engine/systems/fortnight.ts';

const facts = (minds: F.Facts['minds'], sector = 'upi'): F.Facts => ({
  sector, units: 20000, cash: 5e7, burn: 2e6, costs: 4e6, health: 60, city: 'Hyderabad', staff: { eng: 4, sup: 3, rep: 3, ops: 1 },
  people: { ops: 'Ananya Rao', tech: 'Kabir Shah' }, standing: { ops: true, tech: true }, minds, investor: { id: 'i', n: 'the fund' }, before: { owed: { what: 'fix', who: 'the fund', id: 'i' } },
});
const read = (minds: F.Facts['minds'], sector?: string) => U.read(facts(minds, sector))!;
type Step = [string, number, boolean?];
function play(sit: F.Situation, steps: Step[]) {
  const f = F.open(U.ID, sit);
  for (const [a, s, by] of steps) assert.deepEqual(F.schedule(f, U.actions(f), { a, s, rev: f.rev, by }, sit.cash), { ok: true }, a);
  for (let i = 0; !f.done && i < 9; i++) { F.advance(f, U.actions(f), F.SLOTS, sit.cash); if (f.hold) F.resume(f, f.rev); }
  return f;
}
const def = (sit: F.Situation, id: string) => U.actions({ sit, known: [] }).find((a) => a.id === id)!;

test('a lead who trusts the founder covers their own queue while away, and runs handed work as fast as with the founder', () => {
  const plain = read({ ops: { trust: 55 }, tech: { trust: 55 } }), trusted = read({ ops: { trust: 72 }, tech: { trust: 72 } });
  assert.ok(Math.abs(trusted.n.handCloses * 2 - plain.n.handCloses) <= 1 && trusted.n.handCloses < plain.n.handCloses, 'half the complaints are left open while she is on the calls');
  assert.deepEqual([def(plain, 'full-fix').hand!.slower, def(trusted, 'full-fix').hand!.slower], [1, 0]);
  // so the fix she is owed can be handed to a trusted lead and still be there on Wednesday
  assert.equal(play(plain, [['full-fix', 0, true]]).meet!.kept, false);
  assert.equal(play(trusted, [['full-fix', 0, true]]).meet!.kept, true);
  // and the calls cost the queue less
  assert.ok(play(trusted, [['call-customers', 0, true]]).open < play(plain, [['call-customers', 0, true]]).open);
});

test('a lead who has stopped believing the founder does the job and no more', () => {
  const plain = read({ ops: { trust: 55 }, tech: { trust: 55 } }), doubted = read({ ops: { trust: 38 }, tech: { trust: 38 } });
  assert.equal(doubted.cases.close, Math.round(plain.cases.close * 0.9), 'support closes a tenth fewer');
  assert.ok(F.untouched(U.SCENARIO, doubted).open > F.untouched(U.SCENARIO, plain).open);
  // the team takes a day longer over the fix, with the founder in the room: late for a Wednesday review
  assert.equal(play(plain, [['full-fix', 0]]).meet!.kept, true);
  assert.equal(play(doubted, [['full-fix', 0]]).meet!.kept, false);
  assert.ok(play(doubted, [['full-fix', 0]]).evid.some((e) => e.id === 'fix'), 'it is still built');
  // and it is said, as a fact about the person
  assert.deepEqual(U.opening(doubted).notes.slice(0, 2), ['Ananya does what the job asks, and no more.', 'Kabir does what the job asks, and no more.']);
  assert.doesNotMatch(U.opening(plain).notes.join(' '), /no more/);
});

test('nobody named, or nothing known about them, is neither trusted nor doubted', () => {
  const none = read(undefined), plain = read({ ops: { trust: 55 }, tech: { trust: 55 } });
  assert.deepEqual([none.n.handCloses, none.n.handSlower, none.n.slowTeam, none.cases.close], [plain.n.handCloses, 1, 0, plain.cases.close]);
  // the brief's fixture has no minds in it and plays as it always did
  const fix = U.fixture();
  assert.equal(def(fix, 'full-fix').hand!.slower, 1);
  assert.equal(def(fix, 'full-fix').takes, 7);
});

test('each lead says what they remember of the last fortnight, as something that happened', () => {
  const sit = read({ ops: { trust: 46, said: 'Last time the queue was left to us.' }, tech: { trust: 60, said: 'Last time we got the two weeks.' } });
  const lines = U.opening(sit).lines;
  assert.match(lines[0].text, /cannot reconcile\. Last time the queue was left to us\.$/);
  assert.match(lines[1].text, /free for the next fortnight\. Last time we got the two weeks\.$/);
  // it never says what to do about it
  assert.doesNotMatch(lines.map((l) => l.text).join(' '), /should|ought|need to|must|better|recommend/i);
});

const T0 = 1800000000000;
function company() {
  const g: any = { now: T0 };
  g.s = E.newGame({ name: 'K', co: 'Roast', sector: 'upi', city: 'Hyderabad', year: 2026, seed: 7, now: T0, country: 'in', demo: true, lvl: 3 } as any).state;
  g.s.pending = null;
  g.s.staff = { eng: 3, sup: 2, rep: 3, ops: 1, cfo: 1 };
  g.s.ppl = [{ n: 'Ananya Rao', role: 'ops' }, { n: 'Kabir Shah', role: 'eng' }, { n: 'Meera Iyer', role: 'cfo' }].map((p, i) => ({ id: 'p' + (i + 1), tr: 'loyal', trust: 60, xp: 0, ...p, mi: (g.s.mi || 0) - 30 }));
  g.s.pplN = 3;
  g.wait = (seconds: number) => {
    for (let left = seconds; left > 0; left -= 3) {
      g.s.cash = Math.max(g.s.cash, 5e7);
      g.now += 3000;
      g.s = E.advance(g.s, g.now, 'live').state;
      if (g.s.pending) g.s.pending = null;
      // nothing else in the game is answered or ignored here: only the fortnights touch these people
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
  g.who = (role: string) => g.s.ppl.find((p: any) => p.role === role);
  g.next = () => {
    for (let i = 0; i < 400 && !g.s.fn?.cur; i++) g.wait(3);
    assert.equal(g.s.fn.cur?.st, 'plan');
  };
  g.wait(121);
  return g;
}
/** Run an offer into the queue and fix nothing: the operations lead is left with it. */
function neglect(g: any) {
  assert.equal(g.act({ do: 'add', a: 'promotion', s: 0 }), undefined);
  assert.equal(g.act({ do: 'begin' }), undefined);
  g.wait(F.SLOTS * SLOT + 3);
}

test('in a real company: neglected once she says so; neglected twice it is remembered as twice, and weighs enough to come back', () => {
  const g = company();
  neglect(g);
  const ops = g.who('ops');
  assert.deepEqual(ops.mem.map((e: any) => [e.m, e.d]), [['was left with the queue while you chased growth', -4]]);
  assert.equal(ops.trust, 56);
  g.next();
  assert.match(g.info().cur.opening.lines[0].text, /It has not gone away\. .* Last time the queue was left to us\.$/);
  neglect(g);
  assert.deepEqual(g.who('ops').mem.map((e: any) => [e.m, e.d]), [['was left with the queue while you chased growth', -4], ['was left with the queue while you chased growth, again', -10]]);
  assert.equal(g.who('ops').trust, 46);
  assert.ok(Math.abs(g.who('ops').mem[1].d) >= 10, 'heavy enough for the game to let her bring it up herself (the "Because you…" messages)');
  g.next();
  assert.match(g.info().cur.opening.lines[0].text, /Twice now the queue has been left to us\.$/);
  // a third time takes her under the line: she can no longer be handed work, she closes less, and the page says so
  neglect(g);
  assert.ok(g.who('ops').trust < 40);
  g.next();
  const v = g.info().cur;
  assert.match(v.opening.notes.join(' '), /Ananya does what the job asks, and no more\./);
  const hand = v.actions.find((a: any) => a.id === 'call-customers').hand;
  assert.deepEqual([hand.slots, hand.why], [[], 'Nobody here has the standing to take this from you yet.'], 'and the calls cannot be handed to her');
});

test('in a real company: a lead trusted with the calls twice runs them better the third time', () => {
  const g = company();
  const before = g.info().cur.actions.find((a: any) => a.id === 'call-customers').hand.takes;
  for (let i = 0; i < 2; i++) {
    assert.equal(g.act({ do: 'add', a: 'call-customers', s: 0, by: 1 }), undefined);
    assert.equal(g.act({ do: 'begin' }), undefined);
    g.wait(SLOT * 2);
    if (g.s.fn.cur?.hold) assert.equal(g.act({ do: 'go' }), undefined);
    g.wait(F.SLOTS * SLOT + 3);
    g.next();
  }
  assert.deepEqual(g.who('ops').mem.map((e: any) => e.d), [4, 10]);
  assert.equal(g.who('ops').trust, 74);
  assert.match(g.info().cur.opening.lines[0].text, /I have made the calls myself twice now\.$/);
  assert.deepEqual(before, ['Ananya Rao away from complaints']);
  const sit = g.s.fn.cur.sit;
  assert.ok(sit.n.handCloses < Math.round(sit.cases.close * U.READ.handCloses), 'her queue is covered while she is away');
});
