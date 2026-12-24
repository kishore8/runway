// Desks: every city's office and every work building has desks, and the brain decides when to suggest filling them.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
const T0 = 1_800_000_000_000;

function fresh(seed = 21) {
  const s: any = E.newGame({ name: 'A', co: 'K', city: 'Pune', sector: 'saas', year: 2026, seed, now: T0, demo: true } as any).state;
  s.wev = Math.floor((Math.floor((T0 + 19800000) / 864e5) + 3) / 7);
  return s;
}
const freeTile = (s: any) => { const used = new Set(s.b.map((b: any) => b.i)); for (let i = 0; i < E.PLOT; i++) if (!used.has(i)) return i; return 0; };

test('a work building adds a desk for its own role, and the desk view shows it as empty', () => {
  const s = fresh(); E.bindView(s); const before = E.seats();
  s.b.push({ t: 'lab', lvl: 1, i: freeTile(s), s: 0, up: 0 }); E.bindView(s);
  assert.equal(E.seats(), before + 1);
  const d: any = E.seatInfo(s);
  assert.equal(d.total, before + 1);
  assert.ok(d.gaps.some((g: any) => g.role === 'eng' && g.n === 1 && /Engineering/.test(g.building)), JSON.stringify(d.gaps));
});

test('extra desks from other cities and work buildings are capped at the HQ office\'s own desks', () => {
  const s = fresh(); E.bindView(s); const hq = E.seats();
  for (let k = 0; k < 40; k++) s.b.push({ t: 'shield', lvl: 3, i: 1000 + k, s: 0, up: 0 });
  s.b.forEach((b: any) => { if (b.i >= 1000) b.i = freeTile(s); });
  E.bindView(s);
  assert.ok(E.seats() <= hq * 2, `${E.seats()} desks with an HQ of ${hq}`);
});

test('with cash to spare, the brain suggests hiring for the empty desk, and saying yes starts the hire', () => {
  let s: any = fresh(); s.cash = 5e8; s.staff = { ...(s.staff || {}), rep: 0 }; // the starting campus has a Sales Office and no rep
  let now = T0, m: any = null;
  for (let k = 0; k < 900 && !m; k++) {
    now += 30_000; s = E.advance(s, now).state;
    m = (s.inbox || []).find((x: any) => x.seat && x.c && !x.res);
    if (s.pending) s = E.act(s, s.pending.k === 'event' ? { type: 'ev', i: 0 } : s.pending.k === 'scene' && s.pending.choices ? { type: 'scene', i: 0 } : { type: 'dismiss' }, now).state;
    s.cash = Math.max(s.cash, 5e8);
  }
  assert.ok(m, 'an empty-desk message arrived');
  assert.match(m.title, /Sales Office has 1 empty desk/); // a team is named by its place (place-names.ts)
  assert.match(m.text, /months of cash|profitable/);
  const pend0 = (s.pend || []).length;
  s = E.act(s, { type: 'msg', id: m.id, i: 0 } as any, now).state;
  assert.ok((s.pend || []).length === pend0 + 1 && s.pend[s.pend.length - 1].r === 'rep', 'a sales rep is on their way');
});

test('when a hire would leave too little cash, the brain says to hold off instead of offering the hire', () => {
  let s: any = fresh(5); s.b.push({ t: 'mkt', lvl: 1, i: freeTile(s), s: 0, up: 0 }); s.staff = { ...(s.staff || {}), mkt: 0, rep: 1 };
  let now = T0, m: any = null;
  for (let k = 0; k < 900 && !m; k++) {
    now += 30_000; s.users = 0; E.bindView(s); s.cash = E.hireCost('mkt') + 2 * Math.max(100000, E.netBurn() + E.roleSal('mkt')); s = E.advance(s, now).state; // no revenue: about two months of cash after a hire
    m = (s.inbox || []).find((x: any) => x.seat);
    if (s.pending) s = E.act(s, s.pending.k === 'event' ? { type: 'ev', i: 0 } : s.pending.k === 'scene' && s.pending.choices ? { type: 'scene', i: 0 } : { type: 'dismiss' }, now).state;
    if (s.phase !== 'hq') break;
  }
  assert.ok(m, 'a desk message arrived');
  assert.ok(!m.c, 'no hire button when it would sink the company');
  assert.match(m.title, /hold off on hiring/);
  assert.match(m.text, /only about \d+ months of cash/);
});

test('the brain\'s hiring rule: hire when it leaves six months, wait when it does not, quiet when there is nothing to fill', async () => {
  const B: any = await import('../lib/engine2/brain/index.ts');
  const f = (o: any) => B.featuresOf({ hq: true, tension: 20, ...o });
  assert.equal(B.hireAdvice(f({ roleGap: 0, hireRw: 30 })), null);
  assert.equal(B.hireAdvice(f({ roleGap: 1, hireRw: 30 })).go, 'hire');
  assert.equal(B.hireAdvice(f({ roleGap: 1, hireRw: 3 })).go, 'wait');
  assert.equal(B.hireAdvice(f({ roleGap: 1, hireRw: 30, tension: 90 })), null, 'no spending suggestions while the story is tense');
  assert.equal(B.hireAdvice(f({ roleGap: 1, hireRw: 3, tension: 90 })).go, 'wait', 'a warning still comes through');
});

test('a hire suggestion says how many the money allows', () => {
  const s = fresh(); E.bindView(s);
  s.cash = 5e8; let p: any = E.hirePlan('eng');
  assert.ok(p.n >= 1 && p.n <= 5 && p.n <= p.free, JSON.stringify(p));
  s.cash = 1000; s.users = 0; E.bindView(s); p = E.hirePlan('eng');
  assert.equal(p.n, 0); assert.match(p.why, /six months|desk/);
});
