import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as Foes from '../lib/engine/foes.ts';
import * as Tricks from '../lib/engine/rival-tricks.ts';
import * as FMV from '../lib/engine/founder-moves.ts';
import * as Turf from '../lib/engine/turf.ts';
import * as E from '../lib/engine/core.ts';
import { play } from './sim.ts';

const s50 = { price: 50, service: 50, product: 50, name: 50 };
const copy = (o: any = {}) => ({ id: 'g-' + (o.co || 'x'), co: 'Bindaas Pay', city: 'Pune', s: s50, str: 0.45, plays: ['match'], ...o });

test('a company name written by a stranger is made safe, and an empty one is not used', () => {
  assert.equal(Foes.cleanName('<img src=x onerror=alert(1)>Pay'), 'img srcx onerroralert1');
  assert.equal(Foes.cleanName('  चाय\n Point  '), 'चाय Point');
  assert.equal(Foes.clean(copy({ co: '<>' })), null);
  assert.equal(Foes.clean({ co: 'No id' }), null);
  const c = Foes.clean(copy({ s: { price: 9999, service: -4, product: 'x' }, str: 99, plays: ['match', 'hack'] }))!;
  assert.deepEqual(c.s, { price: 100, service: 0, product: 0, name: 0 });
  assert.ok(c.str <= 0.8); assert.deepEqual(c.plays, ['match']);
});
test('the fairest match: whoever beat you first, then the same city, then the closest strength', () => {
  const list = [copy({ co: 'Far', str: 0.8 }), copy({ co: 'Near', str: 0.42 }), copy({ co: 'Here', city: 'Bengaluru', str: 0.7 }), copy({ co: 'Beat me', str: 0.8, revenge: 1 })];
  assert.equal(Foes.pick(list, 'Bengaluru', 0.4, [])!.co, 'Beat me');
  assert.equal(Foes.pick(list, 'Bengaluru', 0.4, ['Beat me'])!.co, 'Here');
  assert.equal(Foes.pick(list, 'Bengaluru', 0.4, ['Beat me', 'Here'])!.co, 'Near');
  assert.equal(Foes.pick([], 'Bengaluru', 0.4, []), null);
});
test('a copy opens the way its founder plays more often than chance, and never always', () => {
  let n = 0, seed = 7; const roll = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 600; i++) if (Turf.open('Bengaluru', s50, 0.4, 0, roll, ['cut']).plan[0] === 'cut') n++;
  assert.ok(n > 300 && n < 450, String(n));
});
test('every founder move and every trick says what it costs you', () => {
  for (const m of Object.values(FMV.FM)) { assert.ok(m.pro.length > 10 && m.con.length > 10); }
  for (const id of ['offer', 'story', 'client'] as const) {
    const c = FMV.trick(id, { rival: 'R', person: 'P', users: 'users', money: String, pay: 1000 }).c;
    assert.equal(c.length, 3);
    for (const x of c) assert.ok(x.con?.length || JSON.stringify([x.fx, x.turf]).includes('-'), x.l);
  }
  for (const id of Tricks.MORE) for (const person of ['P', '']) {
    const e = Tricks.moreTrick(id, { rival: 'R', person, users: 'users', money: String, pay: 1000 });
    assert.equal(e.c.length, 3);
    assert.doesNotMatch(JSON.stringify(e), /undefined|null/);
    for (const x of e.c) {
      assert.ok(x.con?.length || JSON.stringify([x.fx, x.turf]).includes('-'), x.l);
      if (x.odds) assert.ok(x.pro?.length && x.con?.length && x.win.t && x.lose.t, x.l);
    }
  }
});
test('the rival tries what it has not tried yet, then the trick seen longest ago', () => {
  const all = ['a', 'b', 'c'];
  assert.equal(Tricks.nextTrick(all, ['a', 'c'], 0.9), 'b');
  assert.equal(Tricks.nextTrick(all, ['b', 'a', 'c', 'b'], 0.1), 'a');
});

const C = 'Bengaluru';
/* a real company, grown by the bot, whose headquarters has just been finished */
let grown: any = null;
play(9001, 'diligent', 'upi', C, 2026, 'in', undefined, { maxMi: 40, onStep: (s: any) => { if (!grown && s.phase === 'hq' && s.mi >= 32 && !s.pending) grown = structuredClone(s); } });
const finished = () => { const s = structuredClone(grown); Object.assign(s.b.find((b: any) => b.t === 'hq'), { lvl: 7, up: 0 }); s.hold = 1; delete s.turf; delete s.fronts; return s; };
let now = 0;
const act = (s: any, a: any) => { now = Math.max(now, s.ts || 0) + 1500; assert.ok(String(a.id ?? '').length <= 10, 'the action schema allows ids of ten letters'); return (E as any).act(s, a, now); };
const settle = (s: any) => { for (let k = 0; k < 12 && s.pending && !/^turf/.test(s.pending.k); k++) { const p = s.pending; s = act(s, p.k === 'event' ? { type: 'ev', i: 0 } : p.k === 'qtr' ? { type: 'guide', i: 0 } : p.k === 'scene' && p.choices ? { type: 'scene', i: 0 } : { type: 'dismiss' }).state; } return s; };
// Only saves with an existing battle should ever reopen the old three-round screen.
const until = (s: any, k: string) => {
  if (k==='turf') {
    if (!s.turf) s=act(settle(s),{type:'endMonth'}).state;
    s=structuredClone(settle(s)); s.pending=null;
    s.turf.b=Turf.start(s.turf,C,()=>.4);
  }
  for (let i = 0; i < 40 && s.pending?.k !== k; i++) { s = settle(s); if (s.pending) break; now += 2000; s = (E as any).advance(s, now).state; if (!s.pending) s = act(s, { type: 'endMonth' }).state; } return s; };


/* with a real company waiting on the server */
const met = (x: any) => { let s = finished(); const hq = s.b.find((b: any) => b.t === 'hq'); hq.lvl = 6; s = act(settle(s), { type: 'endMonth' }).state; s = structuredClone(settle(s)); s.pending = null; s.turf.at = s.mi + 2; s.b.find((b: any) => b.t === 'hq').lvl = 7; s.foes = [Foes.clean(copy(x))]; return s; };
const begun = (s: any) => { s = act(settle(s), { type: 'endMonth' }).state; assert.ok(s.turf, 'the fight began'); return settle(s); };

test('another player’s company takes the old rival’s place, and the browser never learns whose it is', () => {
  const s = begun(met({}));
  assert.equal(s.rival.n, 'Bindaas Pay');
  assert.equal(s.rival.real.id, 'g-x');
  const pub = JSON.stringify((E as any).publicState(s));
  assert.ok(!pub.includes('g-x')); assert.equal((E as any).publicState(s).foes, undefined);
  E.bindView(s); assert.equal((E as any).turfView().real, true);
});
test('when nobody is there to meet, the rival is the one you had', () => {
  const s = finished(), old = s.rival.n, r = begun(s);
  assert.equal(r.rival.n, old); assert.equal(r.rival.real, undefined);
});
test('the result of a showdown is reported for the other founder, with the winner the right way round', () => {
  for (const lose of [true, false]) {
    let s = until(begun(met({})), 'turf'); s.cash = Math.max(s.cash, 5e9);
    s = act(s, { type: 'turf', id: 'line' }).state;
    let ev: any = null;
    for (let i = 0; i < 4 && !s.turf.b?.over; i++) { E.bindView(s); const v = (E as any).turfView().battle, h = lose ? v.hand.find((x: any) => x.id === 'hold') : v.hand.find((x: any) => x.ok && x.id !== 'hold'); const r = act(s, { type: 'turf', id: h.id, i: v.no }); s = r.state; ev = r.events.find((e: any) => e.t === 'foe') || ev; }
    assert.ok(ev); assert.equal(ev.to, 'g-x'); assert.equal(ev.c, C); assert.equal(ev.won, !s.turf.b.over.won);
  }
});
test('while you were away: one district slips, never straight to the rival, nothing else is lost, and they may be next', () => {
  const s = begun(finished()), held = Object.keys(s.turf.d); s.pending = null;
  for (const id of held) { s.turf.d[id] = 80; s.turf.held[id] = 'you'; }
  const by = copy({ co: 'Marigold Pay' });
  const r = (E as any).meetFoes(s, { reports: [{ co: 'Marigold Pay', city: C, id: held[0], won: false, by }, { co: 'Other', city: C, id: held[1], won: false, by: copy({ co: 'Other' }) }, { co: 'Third', city: C, id: held[2], won: true }] }, now).state;
  assert.equal(Object.values(r.turf.held).filter((x) => x !== 'you').length, 1);
  assert.equal(r.turf.held[held[0]], 'open'); assert.equal(r.turf.next, held[0]);
  assert.equal(r.users, s.users); assert.equal(r.cash, s.cash);
  assert.equal(r.inbox.filter((m: any) => ['Marigold Pay', 'Other', 'Third'].includes(m.from)).length, 3);
  assert.equal(r.foes[0].revenge, 1);
});
test('one founder move for every showdown, each does what it says', () => {
  const base = begun(finished()); base.cash = 5e10; base.pending = null; base.users = Math.round(base.users * 0.6); /* room for more */ base.turf.at = base.mi + 3; base.turf.wins = 1; base.turf.beat = 1;
  // Exercise the actions between showdowns, with enough founder equity for the war chest.
  base.own = 60;
  base.cap = [{ kind: 'founder', n: 'Founder', p: 60 }, { kind: 'common', n: 'Team', p: 40 }];
  base.turf.b = null;
  delete base.turf.due;
  const go = (id: string, x = base) => (E as any).act(structuredClone(x), { type: 'founderMove', id }, base.ts);
  assert.equal(go('buy').error != null, Turf.count(base.turf, 'you') < FMV.BUY_AT);
  const raised = go('chest');
  assert.equal(raised.error, undefined);
  const chest = raised.state; assert.equal(chest.own, 58.2); assert.equal(chest.turf.chest, 1);
  assert.ok(go('client', chest).error, 'one each');
  const pea = go('peace').state; assert.equal(pea.turf.at, base.turf.at + FMV.PEACE); assert.equal(pea.turf.beat, 0); assert.ok(pea.rival.str >= base.rival.str);
  assert.ok(go('client').state.users > base.users);
  for (const id of ['hire', 'leak']) {
    const strong = structuredClone(base);
    strong.morale = 100; strong.hype = 100;
    const weak = structuredClone(base);
    weak.morale = 1; weak.hype = 1;
    for (const x of [strong, weak]) {
      E.bindView(x);
      const preview = E.turfView()!.moves.find(m => m.id === id)!;
      for (const seed of [17, 99991, 200003]) {
        const r = go(id, { ...x, dice: { ...x.dice, turf: seed } });
        if (preview.bar) {
          assert.ok(r.error);
          assert.equal(r.state.turf.fm, x.turf.fm);
        } else {
          assert.ok(!r.error, r.error);
          assert.ok(r.state.rival.str <= x.rival.str);
          assert.equal(r.state.turf.fm, x.turf.at);
        }
      }
    }
  }
  for (const id of ['hire', 'leak'] as const) {
    assert.equal(FMV.leverage(id, { product: 25, name: 25 }, 25, .6)?.ready, false);
    assert.equal(FMV.leverage(id, { product: 50, name: 50 }, 50, .6)?.ready, true);
  }
  const strong = structuredClone(base); for (const id of Object.keys(strong.turf.d)) { strong.turf.d[id] = 80; strong.turf.held[id] = 'you'; } strong.turf.held[Object.keys(strong.turf.d)[0]] = 'rival'; strong.turf.d[Object.keys(strong.turf.d)[0]] = 20;
  const b = go('buy', strong); assert.ok(!b.error, b.error); assert.equal(b.state.turf.crowns, 1); assert.notEqual(b.state.rival.n, strong.rival.n);
  E.bindView(chest); const v = (E as any).turfView(); assert.ok(v.moves.every((m: any) => m.bar));
});
