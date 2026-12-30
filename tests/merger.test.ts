// Buying a rival: its customers come over across six months, and the company they arrive at decides how many stay.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as E from '../lib/engine/core.ts';
import * as MG from '../lib/engine/merger.ts';

const T0 = 1_800_000_000_000;
const run = (m: MG.Move, c: MG.Company) => {
  for (let i = 0; i < MG.MERGE.months; i++) m = MG.after(m, MG.month(m, c));
  return m;
};
const WELL: MG.Company = { support: 1, service: 1, room: 1e9 };

test('customers who already buy from you are not new, and how many depends on the kind of business', () => {
  const tool = MG.plan('Zingo', 10000, 'saas', 0), delivery = MG.plan('Zingo', 10000, 'qcom', 0);
  assert.equal(tool.pool, 9000);
  assert.equal(delivery.pool, 6000);
  assert.ok(delivery.shared > tool.shared);
});

test('all of them come across six months, in equal parts, and a well-run company keeps them all', () => {
  let m = MG.plan('Zingo', 10000, 'saas', 0);
  const first = MG.month(m, WELL);
  assert.deepEqual(first, { come: 1500, stay: 1500, limit: null });
  m = run(m, WELL);
  assert.equal(m.came, 9000);
  assert.equal(m.stayed, 9000);
  assert.ok(MG.over(m));
  assert.deepEqual(MG.month(m, WELL), { come: 0, stay: 0, limit: null }, 'nothing arrives after the sixth month');
});

test('the share that stays is the weaker of support and service, and the screen is told which', () => {
  const m = MG.plan('Zingo', 10000, 'saas', 0);
  assert.deepEqual(MG.month(m, { support: 0.5, service: 0.9, room: 1e9 }), { come: 1500, stay: 750, limit: 'support' });
  assert.deepEqual(MG.month(m, { support: 0.9, service: 0.4, room: 1e9 }), { come: 1500, stay: 600, limit: 'service' });
  // strong support does not make up for a failing service, or the other way round
  assert.equal(MG.month(m, { support: 1, service: 0.4, room: 1e9 }).stay, 600);
  // some customers have nowhere else to go
  assert.equal(MG.month(m, { support: 0, service: 0, room: 1e9 }).stay, 1500 * MG.MERGE.floor);
});

test('nobody stays where there is no room', () => {
  const m = MG.plan('Zingo', 10000, 'saas', 0);
  assert.deepEqual(MG.month(m, { support: 1, service: 1, room: 400 }), { come: 1500, stay: 400, limit: 'room' });
  assert.equal(MG.month(m, { support: 1, service: 1, room: -50 }).stay, 0);
});

test('the same company in the same month keeps the same customers: no dice', () => {
  const m = MG.plan('Zingo', 12345, 'coffee', 7), c = { support: 0.63, service: 0.71, room: 5000 };
  assert.deepEqual(run(m, c), run(m, c));
  for (const f of ['../lib/engine/merger.ts', '../lib/engine/systems/merger.ts'])
    assert.doesNotMatch(readFileSync(new URL(f, import.meta.url), 'utf8'), /\brng\(|\brnd\(|\bdice\(|Math\.random|\bhh\(/, f);
});

function co(seed: number, sector = 'saas') {
  const s: any = E.newGame({ name: 'A', co: 'K', city: 'Pune', sector, year: 2026, seed, now: T0, demo: true } as any).state;
  s.wev = Math.floor((Math.floor((T0 + 19800000) / 864e5) + 3) / 7);
  s.rival = { n: 'Zingo', price: 1, str: 0.25, q: 0.9 };
  s.goal = 1; s.cash = 5e10; s.hype = 80; s.nextEvent = 1e8;
  return s;
}
const month = (s: any, now: number) => {
  s.pending = null; s.clock = 119; s.miU = s.mi; s.ts = now;
  return E.advance(s, now + 2000).state;
};

test('the day the board says yes, nobody has moved; the offer says how many would and over how long', () => {
  let s: any = co(4);
  s.users = 3000;
  E.bindView(s);
  const b: any = (E as any).buyRivalInfo();
  assert.equal(b.months, 6);
  assert.ok(b.brings > 0 && b.shared === 10, JSON.stringify(b));
  const before = s.users;
  const r = E.act(s, { type: 'buyRival' }, T0);
  assert.ok(!r.error, r.error);
  s = r.state;
  assert.notEqual(s.rival.n, 'Zingo', 'the board said yes');
  assert.equal(s.users, before, 'no customer moved on the day');
  assert.equal(s.merge.n, 'Zingo');
  assert.equal(s.merge.pool, b.brings);
  assert.equal(s.merge.done, 0);
});

test('through the real months: a company with support and room keeps far more of them than one with neither', () => {
  const play = (support: boolean) => {
    let s: any = co(4);
    s.users = 3000;
    s = E.act(s, { type: 'buyRival' }, T0).state;
    let now = T0;
    for (let i = 0; i < 7; i++) {
      // a large AI helpdesk and room to spare, or a company far past what it can serve or answer
      s.aiSup = support ? 1e9 : 0;
      if (!support) s.users = Math.max(s.users, 200000);
      s = month(s, (now += 4000));
      if (s.phase !== 'hq') break;
    }
    return s;
  };
  const well = play(true), badly = play(false);
  assert.ok(well.merge.done === 6 && badly.merge.done === 6, `${well.merge.done} ${badly.merge.done}`);
  assert.ok(well.merge.stayed > badly.merge.stayed * 1.5, `${well.merge.stayed} against ${badly.merge.stayed}`);
  assert.ok(well.inbox.some((m: any) => /have moved over/.test(m.title)), 'the founder is told when it is over');
  assert.ok(well.log.some((l: any) => /moved over this month/.test(l.m || l.t || JSON.stringify(l))));
});

test('a save in the middle of a move carries on, and a save from before this has nothing moving', () => {
  let s: any = co(5);
  s.users = 3000; s.aiSup = 1e9;
  s = E.act(s, { type: 'buyRival' }, T0).state;
  s = month(s, T0 + 4000);
  assert.equal(s.merge.done, 1);
  const again = JSON.parse(JSON.stringify(s));
  const a = month(s, T0 + 8000), b = month(again, T0 + 8000);
  assert.deepEqual(a.merge, b.merge);
  assert.equal(a.merge.done, 2);
  const old: any = co(6);
  assert.equal(old.merge, undefined);
  E.bindView(old);
  assert.equal((E as any).mergerInfo(), null);
  assert.equal(month(old, T0 + 4000).merge, undefined);
});
