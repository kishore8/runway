// Every business type has its own words for a fortnight (lib/engine/fortnight-trades.ts), and the same plan plays
// the same way in all of them: only the words change.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
import { Action } from '../lib/game/action-schema.ts';
import * as F from '../lib/engine/fortnight.ts';
import * as U from '../lib/engine/fortnight-squeeze.ts';
import { LATER, TRADES, causesIn, tradeAt } from '../lib/engine/fortnight-trades.ts';
import { NEXT_CAUSE, SLOT } from '../lib/engine/systems/fortnight.ts';
import { kindOf } from '../lib/engine/fortnight-kinds.ts';

const SECTORS: string[] = (E.SECTORS as any[]).map((s) => s.id);
const T0 = 1800000000000;

test('every sector in the game has its own words, and no words are left for a sector that does not exist', () => {
  assert.deepEqual(Object.keys(TRADES).sort(), [...SECTORS].sort());
});

test('each business speaks of its own customers, problem and fix: no two problems anywhere share a cause, a fix or a narrow fix', () => {
  const all = SECTORS.flatMap((id) => Array.from({ length: causesIn(id) }, (_, i) => tradeAt(id, i)!));
  assert.deepEqual(Object.keys(LATER).sort(), [...SECTORS].sort(), 'every business has a second problem, and no words are left over');
  for (const id of SECTORS) assert.ok(causesIn(id) >= 2, id);
  for (const key of ['found', 'symptom'] as const) assert.equal(new Set(all.map((t) => t[key])).size, all.length, key);
  for (const key of ['fix', 'narrow'] as const) assert.equal(new Set(all.map((t) => t[key].n)).size, all.length, key);
  for (const id of SECTORS) for (const c of LATER[id]) assert.ok(!/merchant|settlement|cashback|UPI/i.test(JSON.stringify(c)) || id === 'upi', `${id}'s later problem borrows the payments company's words`);
  for (const [id, t] of Object.entries(TRADES)) {
    if (id === 'upi') continue;
    const all = JSON.stringify(t) + t.account.n('X') + t.account.live(5);
    assert.ok(!/merchant|settlement|cashback|UPI/i.test(all), `${id} borrows the payments company's words`);
  }
});

test('the words stay short enough for the screen and never carry a size, a chance or a recommendation', () => {
  for (const id of SECTORS) for (let cause = 0; cause < causesIn(id); cause++) {
    const sit = U.fixture('strained', id, cause);
    for (const a of U.actions({ sit, known: ['cause'] })) {
      const w = U.WORDS[a.id](sit.w), text = [w.n, w.t].join(' ');
      assert.ok(w.n.length <= 64, `${id} ${a.id}: "${w.n}" is ${w.n.length} long`);
      assert.ok(w.s.length <= 13, `${id} ${a.id}: "${w.s}" does not fit a calendar square`);
      assert.deepEqual(Object.keys(w).sort(), ['n', 's', 't'], `${id} ${a.id} says what it is and nothing for or against it`);
      assert.ok(!/\d+ ?%|recommended|best|likely|chance|odds/i.test(text), `${id} ${a.id}`);
      assert.ok(!/undefined|\[object|\bnull\b/.test(text), `${id} ${a.id}: ${text}`);
    }
    const o = U.opening(sit);
    assert.equal(o.lines.length, 2);
    assert.ok(!/undefined|\[object/.test(JSON.stringify(o)), id);
    assert.ok(tradeAt(id, cause)!.found.length <= 150, `${id} ${cause}: what the customer says is ${tradeAt(id, cause)!.found.length} long`);
    assert.equal(o.lines[0].text, tradeAt(id, cause)!.symptom);
  }
});

test('the same plan ends the same way in every business: 20, 170 and 35 open, said in that business’s words', () => {
  const play = (id: string, steps: [string, number][], after: [string, number][] = []) => {
    const f = F.open(U.ID, U.fixture('strained', id));
    let cash = f.sit.cash;
    for (const [a, s] of steps) assert.equal(F.schedule(f, U.actions(f), { a, s, rev: f.rev }, cash).ok, true);
    for (let i = 0; !f.done && i < 9; i++) {
      cash -= F.advance(f, U.actions(f), F.SLOTS, cash);
      if (f.hold) {
        F.resume(f, f.rev);
        for (const [a, s] of after) F.schedule(f, U.actions(f), { a, s, rev: f.rev }, cash);
      }
    }
    return f;
  };
  const lines = new Set<string>();
  for (const id of SECTORS) {
    assert.equal(play(id, [['full-fix', 0], ['lend-support', 2], ['prepare-review', 4]]).open, 20, id);
    const growth = play(id, [['big-account', 0], ['promotion', 2], ['prepare-review', 4]]);
    assert.equal(growth.open, 170, id);
    assert.equal(play(id, [['call-customers', 0], ['lend-support', 2], ['prepare-review', 4]], [['narrow-fix', 1]]).open, 35, id);
    const line = U.receiptLine(growth), t = TRADES[id];
    assert.ok(line.includes(`We closed 100 ${t.cases} and received 150, leaving 170 open.`), line);
    assert.ok(line.startsWith(t.account.live(80)), line);
    assert.ok(!/undefined/.test(line + U.carryLines(growth).join(' ')), id);
    lines.add(line);
  }
  assert.equal(lines.size, new Set(SECTORS.map((id) => TRADES[id].account.live(80) + TRADES[id].cases + (TRADES[id].short || TRADES[id].owed))).size);
});

test('a company of every type is offered a fortnight on its campus, names its own people, and can play it to a receipt', () => {
  for (const sector of SECTORS) {
    let s: any = E.newGame({ name: 'K', co: 'Co', sector, city: 'Hyderabad', year: 2026, seed: 7, now: T0, country: 'in', demo: true, lvl: 3 } as any).state;
    let now = T0;
    s.pending = null;
    s.staff = { eng: 3, sup: 2, rep: 3, ops: 1 };
    const wait = (seconds: number) => {
      for (let left = seconds; left > 0; left -= 3) {
        now += 3000;
        s = E.advance(s, now, 'live').state;
        if (s.pending) s.pending = null;
      }
    };
    wait(121);
    assert.equal(s.fn?.cur?.st, 'plan', sector);
    E.bindView(s);
    const v: any = E.fortnightInfo(), t = TRADES[sector];
    assert.equal(v.cur.cases, t.cases, sector);
    assert.deepEqual(v.cur.actions.map((a: any) => a.n).slice(0, 2), [t.call, t.fix.n], sector);
    assert.equal(v.cur.opening.lines[0].text, t.symptom, sector);
    assert.ok(!/undefined/.test(JSON.stringify(v)), sector);
    const act = (a: any) => {
      const r = E.act(s, Action.parse({ type: 'fortnight', ...a, rev: s.fn.cur.rev }), now);
      s = r.state;
      if (s.pending) s.pending = null;
      return r.error;
    };
    assert.equal(act({ do: 'add', a: 'call-customers', s: 0 }), undefined, sector);
    assert.equal(act({ do: 'begin' }), undefined, sector);
    wait(6);
    E.bindView(s);
    assert.equal((E.fortnightInfo() as any).cur.hold.text, t.found, sector);
    assert.equal(act({ do: 'go' }), undefined, sector);
    // where the whole fix takes the team a week, there is no narrow one: the whole fix follows the calls
    const narrow = kindOf(sector).narrowNow > 0;
    assert.equal(act({ do: 'add', a: narrow ? 'narrow-fix' : 'full-fix', s: 1 }), undefined, sector);
    wait(F.SLOTS * SLOT + 3);
    E.bindView(s);
    const last = (E.fortnightInfo() as any).last;
    assert.match(last.line, new RegExp(`We closed \\d+ ${t.cases} and received \\d+, leaving \\d+ open\\.`), sector);
    assert.ok(last.carry.includes(narrow ? t.narrow.done : t.fix.done), sector);
  }
});

test('a save holding a fortnight from a scenario that no longer exists drops it and carries on', () => {
  let s: any = E.newGame({ name: 'K', co: 'Co', sector: 'upi', city: 'Hyderabad', year: 2026, seed: 7, now: T0, country: 'in', demo: true, lvl: 3 } as any).state;
  s.pending = null;
  s.fn = { n: 1, at: 0, cur: { ...F.open('upi-settlement', U.fixture()), st: 'run', t: 0, mi: 0, applied: 0 }, last: { mi: 0, f: F.open('upi-settlement', U.fixture()), units: 0 } };
  E.bindView(s);
  assert.equal(E.fortnightInfo(), null);
  s = E.advance(s, T0 + 9000, 'live').state;
  assert.equal(s.fn.cur, undefined);
});

test('a year after the first problem is fixed the business meets its second one, and after that one there is nothing left to find', () => {
  for (const sector of ['upi', 'coffee', 'deeptech']) {
    let s: any = E.newGame({ name: 'K', co: 'Co', sector, city: 'Hyderabad', year: 2026, seed: 7, now: T0, country: 'in', demo: true, lvl: 3 } as any).state;
    let now = T0;
    s.pending = null;
    s.staff = { eng: 3, sup: 2, rep: 3, ops: 1 };
    const wait = (seconds: number) => {
      for (let left = seconds; left > 0; left -= 3) {
        now += 3000;
        s = E.advance(s, now, 'live').state;
        if (s.pending) s.pending = null;
      }
    };
    const act = (a: any) => {
      const r = E.act(s, Action.parse({ type: 'fortnight', ...a, rev: s.fn.cur.rev }), now);
      s = r.state;
      if (s.pending) s.pending = null;
      return r.error;
    };
    const info = (): any => (E.bindView(s), E.fortnightInfo());
    // this company has money and no large accounts, so it lives through the test and only a problem can bring a fortnight
    const offered = (months: number) => {
      for (let i = 0; i < months * 40 && !s.fn?.cur; i++) {
        s.accts = [];
        s.cash = Math.max(s.cash, 5e7);
        wait(3);
      }
      assert.equal(s.phase, 'hq', sector);
      return !!s.fn?.cur;
    };
    const fix = () => {
      assert.equal(act({ do: 'add', a: 'full-fix', s: 0 }), undefined, sector);
      assert.equal(act({ do: 'begin' }), undefined, sector);
      wait(F.SLOTS * SLOT + 3);
    };
    wait(121);
    const first = tradeAt(sector, 0)!, second = tradeAt(sector, 1)!;
    assert.equal(info().cur.opening.lines[0].text, first.symptom);
    // left alone, it is said again as something that has not gone away
    assert.equal(act({ do: 'add', a: 'promotion', s: 0 }), undefined);
    assert.equal(act({ do: 'begin' }), undefined);
    wait(F.SLOTS * SLOT + 3);
    assert.ok(offered(8));
    assert.equal(info().cur.opening.lines[0].text, 'It has not gone away. ' + first.symptom);
    fix();
    assert.ok(info().last.carry.includes(first.fix.done), sector);
    const fixedAt = s.mi;
    // nothing to plan for a year, then the next thing goes wrong
    assert.equal(offered(NEXT_CAUSE - 1), false, sector + ' is left alone once the problem is fixed');
    assert.ok(offered(4), sector);
    assert.ok(s.mi >= fixedAt + NEXT_CAUSE);
    const v = info().cur;
    assert.equal(v.opening.lines[0].text, second.symptom, sector);
    assert.deepEqual(v.actions.map((a: any) => a.n).slice(0, 2), [first.call, second.fix.n], sector);
    assert.ok(!v.actions.some((a: any) => a.id === 'narrow-fix'), 'what was learnt about the old problem says nothing about the new one');
    fix();
    assert.ok(info().last.carry.includes(second.fix.done), sector);
    assert.equal(offered(NEXT_CAUSE + 8), false, sector + ' has no third problem yet');
  }
});
