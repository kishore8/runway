import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
import * as P from '../lib/engine/partners.ts';
import { backlog, buyerMultiple, closeService } from '../lib/engine/service-recovery.ts';

const now = 1_800_000_000_000;
function company(seed = 21) {
  const s: any = E.newGame({
    name: 'Tara',
    co: 'Relay',
    city: 'Pune',
    sector: 'saas',
    year: 2026,
    country: 'in',
    demo: true,
    seed,
    now,
  }).state;
  s.pending = null;
  return s;
}
function deck(s: any) {
  s.pending = { k: 'deck', g: s.goal };
  const r: any = E.act(s, { type: 'deck', i: 0 }, now);
  assert.ifError(r.error);
  return r.state;
}
const ids = (s: any): string[] => s.fr.inv.map((x: any) => x.id);
test('real deck actions rotate private investors, survive reload, and keep the same offer types', () => {
  const sets = new Set<string>();
  for (let seed = 1; seed <= 12; seed++) {
    const s = company(seed);
    s.goal = 0;
    const first = deck(structuredClone(s));
    const a = ids(first);
    assert.deepEqual(ids(deck(JSON.parse(JSON.stringify(s)))), a);
    assert.equal(new Set(a).size, a.length);
    assert.deepEqual(
      a
        .filter((id) => id !== 'sisfs')
        .map((id) => E.INVD(id).t)
        .sort(),
      ['angel', 'vc', 'vc'],
    );
    sets.add(a.slice().sort().join(','));
    first.fr = null;
    const b = ids(deck(first));
    assert.ok(b.every((id) => id === 'sisfs' || !a.includes(id)));
  }
  assert.ok(sets.size >= 4);
});
test('a returning backer carries the right memory, other contacts rotate', () => {
  const s: any = {
    seed: 66,
    goal: 2,
    lastShortlist: ['daybreak', 'plains', 'harbor'],
    partnerResults: { daybreak: { hit: false } },
  };
  const ids = P.shortlist(s, ['neel', 'banyan', 'harbor'], () => 1);
  assert.equal(ids[0], 'daybreak');
  assert.equal(ids[1], 'banyan');
  assert.ok(!ids.includes('harbor'));
  assert.match(P.brief(s, 'daybreak')!.memory, /missed/);
  assert.equal(P.brief(s, 'banyan')!.memory, '');
  assert.equal(P.brief(s, 'sisfs'), null);
  assert.equal(E.INVD('granite').foreign, 1);
  assert.equal(E.INVD('dharini').t, 'aif');
  assert.equal(E.invN('kaveri'), 'Kaveri Angels');
});
test('partners read different evidence and prefer different questions without changing the input', () => {
  const s: any = {
    mi: 20,
    morale: 80,
    fin: { months: [{ rev: 100 }, { rev: 112, net: -10 }] },
    service: { misses: 4 },
  };
  const q = [{ k: 'layoffs' }, { k: 'burn' }, { k: 'churn_hi' }];
  assert.equal(P.prioritise(q, 'margin')[0].k, 'burn');
  assert.equal(P.prioritise(q, 'customers')[0].k, 'churn_hi');
  assert.equal(q[0].k, 'layoffs');
  assert.ok(P.brief(s, 'courtyard')!.points > 0);
  assert.ok(P.brief(s, 'daybreak')!.points < 0);
  assert.ok(P.brief(s, 'pebble')!.points < 0);
  assert.ok(P.brief(s, 'plains')!.points > 0);
});
test('a partner meeting carries its evidence through a save and the first answer', () => {
  const s = company();
  s.goal = 0;
  const a = deck(s);
  const x = a.fr.inv.find((x: any) => x.id !== 'sisfs');
  x.st = 'partner';
  const b: any = E.advance(a, now + 11000).state;
  assert.equal(b.pending?.k, 'pitch');
  assert.equal(b.pending.partner.name, P.partner(x.id)?.name);
  assert.equal(b.pending.qs.length, 3);
  const c: any = E.act(JSON.parse(JSON.stringify(b)), { type: 'pa', i: 0 }, now + 11001).state;
  assert.equal(c.pending.step, 1);
  assert.deepEqual(c.pending.partner, b.pending.partner);
});
test('a small board listing earns the winning grade only when both conditions hold', () => {
  for (const [qn, px, win] of [
    [3, 110, false],
    [4, 99, false],
    [4, 100, true],
  ] as const) {
    const s = Object.assign(company(), { listed: 1, sme: 'NSE Emerge', qn, px, ipoPx: 100 });
    E.bindView(s);
    assert.equal(E.retirementPreview().win, win);
    const over = { ...s, phase: 'over', end: 'ipo' };
    E.bindView(over);
    assert.equal(E.endGrade()?.g === 'S', win);
    assert.equal(E.endWin(over), win);
    assert.equal(E.endWin({ ...over, sme: 0, end: 'ousted' }), false);
  }
});
test('a healthy close restores the bid and a financially sound handover', () => {
  const s = company();
  Object.assign(s, { mi: 72, own: 60, val: 4e9, service: { misses: 4 } });
  delete s.cap;
  s.fin.months = Array.from({ length: 12 }, () => ({ rev: 5e7, net: 1e7 }));
  E.bindView(s);
  assert.equal(E.retirementPreview().win, false);
  assert.match(E.retirementPreview().reason, /backlog/);
  assert.equal(buyerMultiple(true, s.service), 0.6);
  assert.equal(buyerMultiple(false, { misses: 3 }), 0.2);
  const r: any = E.act(structuredClone(s), { type: 'retire' }, now);
  assert.equal(E.endWin(r.state), false);
  E.bindView(r.state);
  assert.equal(E.endGrade()?.n, 'Unfinished handover');
  closeService(s, 60);
  assert.equal(backlog(s.service), false);
  assert.equal(buyerMultiple(true, s.service), 1.75);
  E.bindView(s);
  assert.equal(E.retirementPreview().win, true);
  assert.equal(E.endWin(E.act(s, { type: 'retire' }, now).state), true);
});

import { officeDirection, partnerLook } from '../lib/client/partner-room.ts';
import { boardStep__ } from '../lib/engine/systems/investor-memory.ts';

test('each visitor walks to HQ on the grid, then stops', () => {
  for (let x = -6; x <= 6; x++)
    for (let z = -6; z <= 6; z++) {
      let i = x,
        j = z;
      for (let n = 0; n < Math.abs(x) + Math.abs(z); n++) {
        const [a, b] = officeDirection(i, j);
        assert.equal(Math.abs(a) + Math.abs(b), 1);
        i += a;
        j += b;
      }
      assert.deepEqual([i, j], [0, 0]);
    }
  assert.deepEqual(officeDirection(0, 0), [0, 0]);
  assert.notEqual(partnerLook('kiln', 1, '#111').back, partnerLook('switchyard', 1, '#111').back);
});
test('the board stores a missed target against the investor who set it', () => {
  const s = company();
  s.mi = 25;
  s.promise = { inv: 'daybreak', n: 'Daybreak Ventures', at: 25, need: 1e14, from: 1e6 };
  E.bindView(s);
  boardStep__();
  assert.equal(s.partnerResults.daybreak.hit, false);
  assert.equal(s.promise, null);
  assert.match(P.brief(JSON.parse(JSON.stringify(s)), 'daybreak')!.memory, /missed/);
  assert.equal(P.brief(s, 'kiln')!.memory, '');
});
