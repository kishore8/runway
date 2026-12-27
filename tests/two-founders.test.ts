// Two people, two companies of the same trade in the same city. Each is the other's rival, the desk sends both the same event,
// and what each of them decided before changes what happens. Goes the way the live server goes: context, event, copies.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
import '../lib/engine/content.ts';
import * as Ans from '../lib/engine/answers.ts';
import * as Mk from '../lib/engine/the-market.ts';
import * as Foes from '../lib/engine/foes.ts';
import { play } from './sim.ts';

const C = 'Hyderabad', X = E as any;
const grow = (seed: number, co: string) => {
  let out: any = null;
  play(seed, 'diligent', 'upi', C, 2026, 'in', undefined, { maxMi: 60, onStep: (s: any) => { if (!out && s.turf && s.mi >= 26 && !s.pending && !s.turf.b && !s.turf.due && s.turf.wins + s.turf.losses >= 1 && !s.rival.fr) out = structuredClone(s); } });
  assert.ok(out, co); Object.assign(out, { co, hold: 1, endQ: [], pendingEv: null, ansAt: 999 }); return out;
};
const asha = grow(31, 'PaisaPulse'), ravi = grow(23, 'LedgerLeaf');
const refresh = (s: any, x: { live?: any[]; found?: any[]; rival?: any } = {}) => {
  s = X.setContext(s, { mkt: { same: 2, city: 9 }, pl: { runs: 0, best: null, streak: 1 }, fr: null }, s.ts).state;
  if (x.live) s = X.marketNews(s, { live: x.live, gone: [] }, s.ts).state;
  return x.found || x.rival ? X.meetFoes(s, x, s.ts).state : s;
};
const act = (s: any, a: any) => { const r = X.act(s, a, (s.ts || 0) + 1500); assert.ok(!r.error, r.error); return r.state; };
const clear = (s: any) => { for (let k = 0; k < 20 && s.pending; k++) { const p = s.pending; s = X.act(s, p.k === 'event' ? { type: 'ev', i: 0 } : p.k === 'qtr' ? { type: 'guide', i: 0 } : p.k === 'scene' && p.choices ? { type: 'scene', i: 0 } : p.k === 'turf' ? (X.bindView(s), X.turfView().battle.over ? { type: 'turf', id: 'done' } : X.turfView().battle.st ? { type: 'turf', id: 'hold' } : { type: 'turf', id: 'yield' }) : { type: 'dismiss' }, s.ts + 1500).state; } return s; };
const month = (s: any) => X.act(clear(s), { type: 'endMonth' }, s.ts + 1500).state;
const copy = (s: any, id: string) => ({ ...X.rivalCopy(s), id });
const choose = (s: any, l: string, o: any) => { s = structuredClone(s); s.pending = { k: 'event', e: { title: 'A choice', text: '', c: [{ l, t: 'Done.', ...o }, { l: 'Not now', fx: { cash: -1000 }, t: 'Fine.' }] } }; return clear(act(s, { type: 'ev', i: 0 })); };
const months = (s: any, l: string, o: any, n = 4) => { s = structuredClone(s); s.did = []; for (let i = 0; i < n; i++) s = choose(s, l, o); return s; };

test('two founders of the same trade become each other’s rival, and neither browser learns whose company it is', () => {
  const a = month(refresh(asha, { found: [copy(ravi, 'game-ravi')] })), b = month(refresh(ravi, { found: [copy(asha, 'game-asha')] }));
  assert.equal(a.rival.n, 'LedgerLeaf'); assert.equal(b.rival.n, 'PaisaPulse'); assert.equal(a.rival.real.id, 'game-ravi');
  assert.ok(!JSON.stringify(X.publicState(a)).includes('game-ravi'));
  assert.ok(a.inbox.some((m: any) => /LedgerLeaf has bought/.test(m.title)));
});
test('the same kind of business counts as the same trade, and the exact one comes first', () => {
  assert.equal(X.kin('upi')[0], 'upi'); assert.ok(X.kin('upi').includes('insure')); assert.ok(!X.kin('upi').includes('coffee'));
  const c = (co: string, sector: string, city: string) => Foes.clean({ id: co, co, sector, city, s: {}, str: 0.5, plays: [] })!;
  assert.equal(Foes.pick([c('Near', 'insure', C), c('Same', 'upi', 'Pune')], C, 0.5, [], 'upi')!.co, 'Same');
});
test('what one founder decides moves the other one’s city', () => {
  /* met before Ravi had decided anything, so the only thing that can have changed is what he does next */
  const a = month(refresh(asha, { found: [copy({ ...ravi, did: [] }, 'game-ravi')] })), was = structuredClone(a.turf.d);
  const busy = months(ravi, 'Answer every call in a minute', { fx: { morale: 16 } });
  const r = refresh(a, { rival: { ...copy(busy, 'game-ravi'), seen: '2026-12-26' } });
  assert.equal(r.rival.real.seen, '2026-12-26'); assert.equal(r.moves[0].by, 'rival'); assert.match(r.moves[0].t, /LedgerLeaf: months of work on looking after customers/);
  assert.ok(Object.keys(was).some((k) => r.turf.d[k] < was[k]), 'a street that wants service leans to them');
  assert.deepEqual(refresh(a, { rival: copy(busy, 'game-somebody') }).turf.d, a.turf.d, 'only the company that is the rival now');
});
const event = { id: 'e1', kind: 'boss', title: 'The great data leak', body: 'Nobody trusts an app this month, yours included.', up: ['coffee'], down: ['upi', 'insure'], pct: 18, months: 3, warn: 1, turf: 'service' };
test('the same event for both: it lands by what each of them did before, and the card says so', () => {
  const kind = refresh(months(asha, 'Answer every call in a minute', { fx: { morale: 16 } }), { live: [event] }), cold = refresh(months(asha, 'Close the phone line', { fx: { morale: -9 } }), { live: [event] });
  const k = kind.pending.e, c = cold.pending.e;
  assert.match(k.text, /Answer every call in a minute.*less than most/); assert.match(c.text, /Close the phone line.*harder than most/);
  assert.ok(Mk.landing({ ...kind.mktEv, prep: 'ride' }).costs < Mk.landing({ ...cold.mktEv, prep: 'ride' }).costs);
  assert.ok(Math.abs(Mk.landing({ ...cold.mktEv, prep: 'ride' }).users) <= Mk.CAP.users, 'and never more than an event may take');
});
test('money, customers, the team and the city all feel it', () => {
  /* the same company, the same month, the same dice; only the event is different */
  for (const co of [asha, ravi]) {
    const base = structuredClone(co); base.did = [];
    let hit = refresh(base, { live: [event] }); hit = act(hit, { type: 'ev', i: 2 }); hit.pending = null; let calm = structuredClone(hit); calm.mktEv = null;
    hit = X.act(hit, { type: 'endMonth' }, hit.ts + 1500).state; calm = X.act(calm, { type: 'endMonth' }, calm.ts + 1500).state;
    assert.ok(hit.mktEv.on); assert.ok(hit.users < calm.users, 'customers'); assert.ok(hit.morale < calm.morale, 'the team');
    X.bindView(hit); assert.ok(X.shocksNow().some((x: any) => x.n === event.title && x.pct > 0), 'running costs');
    assert.notDeepEqual(hit.turf.d, calm.turf.d, 'the city'); assert.ok(hit.moves.some((m: any) => m.by === 'market'));
  }
});
test('the rival answers what you do: two founders who decide differently meet two different rivals', () => {
/* one hard thing at a time: in a month that already has something waiting, the answer comes a month later */
  const next = (s: any) => { s = structuredClone(s); for (let n = 0; n < 4; n++) { Object.assign(s, { ansAt: 0, ansF: null, endQ: [], pendingEv: null, pending: null }); s.turf.at = s.mi + 4; s = X.act(s, { type: 'endMonth' }, s.ts + 1500).state; const card = [s.pending?.e, ...(s.endQ || [])].find((e: any) => e?.answer); if (card) return { ...s, card }; } return s; };
  const a = next(months(asha, 'Undercut everybody', { lev: { price: 0.8 } })), b = next(months(asha, 'Stop answering the phone', { fx: { morale: -9 } }));
  assert.ok(a.card && b.card); assert.notEqual(a.card.title, b.card.title);
  assert.equal(a.moves.some((m: any) => m.by === 'rival'), true, 'the first blow has landed');
});
test('every answer to the rival costs something, is worth less the second time, and quotes only what was chosen', () => {
  for (const how of ['meet', 'gap'] as const) for (const f of Ans.FS) for (const habit of [null, 'beat', 'turn', 'wait'] as const) {
    const best = Ans.FS.find((x) => x !== f)!, card = Ans.replyCard({ how, f }, { rival: 'R', users: 'users', pay: 1000, money: String, because: null, top: how === 'meet' ? f : best, best, habit });
    assert.doesNotMatch(card.title + card.text + card.why, /undefined|null|You chose/); assert.equal(card.c.length, 3);
    const v = card.c[0].turf.v; assert.equal(v, habit === 'beat' ? 5 : 9); assert.ok(card.c[0].fx.cash < 0 && card.c[1].fx.morale < 0 && card.c[2].lose.fx.usersPct < 0);
  }
  const did = [{ f: 'price' as const, v: 9, mi: 5, t: 'Payments Lab to level 3' }, { f: 'price' as const, v: 4, mi: 5, t: 'Cut the price', c: 1 as const }];
  assert.equal(Ans.proof(did, 'price')!.t, 'Cut the price'); assert.equal(Ans.said('Prepare for it properly (₹1.32Cr)'), 'Prepare for it properly');
  assert.equal(Ans.remember(did, [], 5 + Ans.KEEP).length, 0, 'it forgets'); assert.equal(Ans.reply({ price: 50, service: 50, product: 50, name: 50 }, Ans.leanOf([], 5), { at: () => 0.5 }, null, 0.1), null, 'nothing to answer');
});
test('the first decision of a rival founder is not told twice, and nonsense from a stranger’s save is made safe', () => {
  assert.deepEqual(Ans.cleanLean({ price: 1e9, service: 'x', product: NaN, hack: 3 }), { price: 40, service: 0, product: 0, name: 0 });
  assert.equal((Foes.clean({ id: 'a', co: 'Ok Co', s: {}, lean: { name: 999 }, sector: 'x'.repeat(99) }) as any).sector.length, 20);
});
