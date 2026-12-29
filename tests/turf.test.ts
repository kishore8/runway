// The fight for the city after HQ level 7 (lib/engine/turf.ts and lib/engine/systems/turf-war.ts).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
import * as Turf from '../lib/engine/turf.ts';
import { play } from './sim.ts';

const C = 'Bengaluru';
const all = (v: number): Turf.Strength => ({ price: v, service: v, product: v, name: v });
const dice = (seed: number) => () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };

/** ten years of showdowns: how often each way of playing wins */
function decade(pick: (t: Turf.Turf, s: Turf.Strength, r: () => number) => Turf.Play, v = 55, stance: Turf.Stance = 'line') {
  let w = 0, l = 0, crowns = 0;
  for (let k = 0; k < 40; k++) {
    const r = dice(k * 7919 + 3), s = all(v), t = Turf.open(C, s, 0.4, 0, r);
    for (let m = 1; m <= 120; m++) {
      Turf.month(t, C, s, 0.4);
      if (m >= t.at) {
        t.b = Turf.start(t, C, r); t.b.st = stance;
        for (;;) { const p = pick(t, s, r); if (Turf.round(t, p, Turf.matchup(t, C, s, 0.4, p).won, r)) break; }
        Turf.settle(t, C, m, s, r); t.b = null;
      }
      Turf.crown(t, C, r);
    }
    w += t.wins; l += t.losses; crowns += t.crowns;
  }
  return { rate: w / (w + l), crowns: crowns / 40 };
}
const best = (t: Turf.Turf, s: Turf.Strength) => t.b!.hand.slice().sort((a, b) => Turf.matchup(t, C, s, 0.4, b).points - Turf.matchup(t, C, s, 0.4, a).points)[0];

test('reading the rival beats tapping at random, and beats any single habit', () => {
  const read = decade(best).rate, random = decade((t, _s, r) => t.b!.hand[Math.floor(r() * 3)]).rate;
  assert.ok(read > 0.55 && read < 0.75, `reading wins ${read}`);
  assert.ok(read > random + 0.15, `reading ${read} against random ${random}`);
  for (const p of ['match', 'serve', 'loud', 'build'] as Turf.Play[]) {
    const habit = decade((t) => (t.b!.hand.includes(p) ? p : t.b!.hand[0])).rate;
    assert.ok(read > habit + 0.1, `always ${p} wins ${habit}, reading ${read}`);
  }
});
test('a well-run company can own the city, and the next rival is stronger; a weak one cannot', () => {
  assert.ok(decade(best, 72).crowns >= 1);
  assert.equal(decade(best, 35).crowns, 0);
  const r = dice(5), t = Turf.open(C, all(70), 0.4, 0, r);
  for (const k in t.d) { t.d[k] = 90; t.held[k] = 'you'; }
  assert.equal(Turf.crown(t, C, r), false, 'not by luck: the rival has to be beaten three times first');
  t.beat = Turf.BEAT;
  assert.equal(Turf.crown(t, C, r), true);
  assert.equal(t.tier, 2);
  assert.ok(Turf.count(t, 'rival') >= 1 && Turf.count(t, 'you') < 8, 'there is something to fight for again');
});
test('districts drift to whoever deserves them: bad service loses the ones that want service', () => {
  const s = { ...all(65), service: 5 }, t = Turf.open(C, all(65), 0.4, 0, dice(9));
  for (let m = 0; m < 18; m++) Turf.month(t, C, s, 0.4);
  for (const d of Turf.CITIES[C]) if (d.f === 'service') assert.equal(t.held[d.id], 'rival', d.n);
  assert.ok(Turf.CITIES[C].some((d) => d.f !== 'service' && t.held[d.id] !== 'rival'));
});
test('a held district does not flicker on the line: it slips a good way before it is lost', () => {
  const t = Turf.open(C, all(55), 0.4, 0, dice(4)), id = Turf.CITIES[C][0].id;
  t.d[id] = 60.2; t.held[id] = 'you';
  Turf.month(t, C, all(50), 0.4);
  assert.ok(t.d[id] < Turf.HOLD && t.held[id] === 'you');
  for (let m = 0; m < 24; m++) Turf.month(t, C, all(20), 0.4);
  assert.equal(t.held[id], 'rival');
});
test('going all in always offers a district you do not hold', () => {
  for (let k = 1; k < 60; k++) {
    const r = dice(k), t = Turf.open(C, all(75), 0.3, 0, r), b = Turf.start(t, C, r);
    if (b.d2) assert.notEqual(t.held[b.d2], 'you');
    assert.notEqual(b.d2, b.d);
  }
  const r = dice(3), t = Turf.open(C, all(75), 0.3, 0, r);
  for (const id in t.held) t.held[id] = 'you';
  assert.equal(Turf.start(t, C, r).d2, undefined);
});
test('holding back is worth something in every round, the last one included', () => {
  const r = dice(6), t = Turf.open(C, all(55), 0.4, 0, r);
  t.b = Turf.start(t, C, r);
  t.b.st = 'line';
  assert.equal(Turf.round(t, 'hold', false, r), false);
  assert.ok(t.b.charge > 0 && !t.ready, 'the next round is stronger');
  assert.ok(Turf.lastStand(t.b));
  assert.equal(Turf.round(t, 'hold', false, r), true);
  Turf.settle(t, C, 1, all(55), r);
  assert.equal(t.ready, 1, 'the next showdown is stronger');
  assert.ok(Turf.start(t, C, r).edge > 0);
});
test('the eight slices of the map go round once, and each district has one', () => {
  for (const list of Object.values(Turf.CITIES)) {
    assert.equal(list.length, 8);
    assert.equal(new Set(list.map((d) => d.id)).size, 8);
    for (const f of ['price', 'service', 'product', 'name']) assert.equal(list.filter((d) => d.f === f).length, 2);
  }
  for (let i = 0; i < 8; i++) assert.equal(Turf.slice(Math.cos((i * Math.PI) / 4), Math.sin((i * Math.PI) / 4)), i);
});
test('neglect gets worse every month, clears with good months, and ends in a vote', () => {
  const t = Turf.open(C, all(50), 0.4, 0, dice(2)), seen: any[] = [];
  for (let k = 0; k < Turf.VOTE; k++) seen.push(Turf.neglect(t, 10));
  assert.ok(seen[4].users < seen[0].users && seen[4].px < seen[0].px);
  assert.equal(seen.filter((x) => x.warn).length, 1);
  assert.ok(seen[Turf.VOTE - 1].vote);
  assert.ok(Turf.sting(t) < 0);
  for (let k = 0; k < 3; k++) assert.equal(Turf.neglect(t, 80), null);
  assert.equal(Turf.sting(t), 0);
});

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

const atLevel = (lvl: number) => { const s = finished(); s.b.find((b: any) => b.t === 'hq').lvl = lvl; return s; };
test('it starts with two districts the month the campus opens, and every level brings more until the whole city is in play', () => {
  assert.ok(grown, 'a grown company');
  let s = atLevel(1); delete s.home;
  for (const [lvl, n] of Object.entries(Turf.OPENS)) {
    s = structuredClone(s); s.b.find((b: any) => b.t === 'hq').lvl = +lvl; const was = s.turf ? structuredClone(s.turf.held) : {};
    if (s.turf) { s.turf.at = s.mi + 9; delete s.turf.due; }
    s = settle(act(settle(s), { type: 'endMonth' }).state); s.pending = null;
    assert.equal(Object.keys(s.turf.d).length, n, 'level ' + lvl); for (const id of Object.keys(was)) assert.ok(s.turf.held[id], 'a district in play stays in play');
    E.bindView(s); const v = (E as any).turfView(); assert.equal(v.n, n); assert.equal(v.list.length, 8); assert.equal(v.list.filter((d: any) => d.locked).length, 8 - n); assert.ok(!v.list.find((d: any) => d.next)?.locked);
    assert.equal(v.moves.length > 0, +n >= 4);
  }
});
test('while part of the city is in play nobody is driven out, the board stays away, and the whole thing weighs less', () => {
  const t = Turf.open(C, all(90), 0.2, 0, dice(3), [], 3);
  for (const id of Object.keys(t.d)) { t.d[id] = 95; t.held[id] = 'you'; } t.beat = 9;
  assert.equal(Turf.crown(t, C, dice(4)), false);
  for (let i = 0; i < 40; i++) { Turf.month(t, C, all(50), 0.4); Turf.aim(t, C, all(50), dice(i + 1)); assert.ok(t.next in t.d); t.b = Turf.start(t, C, dice(i + 2)); assert.ok(t.b.d in t.d && (!t.b.d2 || t.b.d2 in t.d)); }
  assert.equal(Object.keys(t.d).length, 3);
  const s = atLevel(3); let a = act(settle(s), { type: 'endMonth' }).state; a.turf.low = 0; a = structuredClone(a); a.opsDebt = 99; for (let i = 0; i < 6; i++) { a = structuredClone(a); a.pending = null; a = act(a, { type: 'endMonth' }).state; if (a.phase !== 'hq') break; } assert.equal(a.turf.low, 0);
});
test('a showdown: the choice is played once, costs what it said, and the city remembers', () => {
  let s = until(finished(), 'turf');
  assert.equal(s.pending?.k, 'turf');
  assert.equal(act(s, { type: 'turf', id: 'serve', i: 0 }).error, 'bad choice', 'the stakes come first');
  s = act(s, { type: 'turf', id: 'line' }).state;
  let guard = 0;
  while (!s.turf.b.over && guard++ < 5) {
    E.bindView(s);
    const v = (E as any).turfView().battle;
    assert.equal(v.hand.length, 3);
    for (const h of v.hand) assert.ok(h.pro.length && h.con.length, `${h.id} shows both sides`);
    const h = v.hand.find((x: any) => x.ok), no = v.no;
    const r = act(s, { type: 'turf', id: h.id, i: no });
    assert.ok(!r.error, String(r.error));
    /* the books, not the bank balance: salaries and bills also run while the founder is choosing */
    const paid = (s.led.cur.turf || 0) - (r.state.led.cur.turf || 0);
    /* the price follows revenue, which moves while the founder chooses: one step of a thousand at most */
    assert.ok(Math.abs(paid - h.cost) <= 1000, `${h.id} is charged once, at the price it showed: ${paid} against ${h.cost}`);
    assert.equal(act(r.state, { type: 'turf', id: h.id, i: no }).error, 'not now', 'a second tap does nothing');
    s = r.state;
  }
  const o = s.turf.b.over, d = s.turf.b.d;
  assert.equal(s.turf.held[d], o.won ? 'you' : 'rival');
  assert.notEqual(s.turf.next, d, 'they do not come to the same place twice running');
  s = act(s, { type: 'turf', id: 'done' }).state;
  assert.notEqual(s.pending?.k, 'turf');
  assert.equal(s.turf.b, null);
});
test('the browser never learns the hidden move, or the plan for next time', () => {
  const s = until(finished(), 'turf'), p = (E as any).publicState(s);
  assert.equal(s.turf.b.mv.length, 3);
  assert.equal(p.turf.b.mv.length, 2);
  assert.equal(p.turf.plan.length, 1);
  assert.ok(!p.dice, 'nor the dice');
  /* and it can still draw the screen from what it has */
  E.bindView(p);
  assert.ok((E as any).turfView().battle.now.n);
});
test('the board vote: each answer does what it says', () => {
  const base = finished();
  let s = act(settle(base), { type: 'endMonth' }).state;
  s = settle(s);
  s.turf.low = 5; s.turf.vote = 1;
  now += 2000; s = settle((E as any).advance(s, now).state);
  for (let k = 0; k < 5 && s.pending?.k !== 'turfvote'; k++) { now += 2000; s = settle((E as any).advance(s, now).state); }
  assert.equal(s.pending?.k, 'turfvote');
  const share = act(s, { type: 'turf', id: 'share' }).state;
  assert.equal((share.boardSeats || 0) - (s.boardSeats || 0), 1);
  assert.ok(share.turf.low < 5 && share.opsBoost.v > 0);
  for (const own of [10,80]) for (const seed of [23,99991]) {
    const copy = structuredClone(s);
    copy.own = own; copy.beats = 0;
    copy.turf.wins = copy.turf.losses = 0;
    copy.dice = {...copy.dice,turf:seed};
    const result = act(copy,{type:'turf',id:'face'}).state;
    assert.equal(result.phase === 'over' ? result.end : 'stayed', own === 80 ? 'stayed' : 'ousted');
  }
});
test('every city a company can start in has its own fight, with districts people there would name', () => {
  for (const c of E.CITIES) assert.ok(Turf.has(c), c);
  const names = Object.values(Turf.CITIES).flat().map((d) => d.n), lines = Object.values(Turf.CITIES).flat().map((d) => d.why);
  assert.equal(new Set(lines).size, lines.length, 'no line is used twice');
  assert.equal(new Set(names).size, names.length);
});
test('a branch and home each get a market review without interrupting the founder', () => {
  let s = finished();
  s = act(settle(s), { type: 'endMonth' }).state; s = settle(s);
  assert.ok(s.turf);
  const PLOT = 24 * 24, other = 'Hyderabad';
  s.cities = [C, other]; s.b = s.b.filter((b: any) => b.i < PLOT); s.b.push({ t: 'hq', i: PLOT + 300, lvl: 4, up: 0, s: 0 });
  s.turf.wins = 2; s.cash = Math.max(s.cash, 5e9);
  s = act(s, { type: 'endMonth' }).state;
  const t = s.fronts?.[other];
  assert.ok(t, 'the second fight began');
  assert.notEqual(t.foe.n, s.rival.n);
  for (let i=0;i<12;i++) {
    s=settle(s);
    assert.notEqual(s.pending?.k,'turf');
    if (s.pending?.k==='turfvote') s=act(s,{type:'turf',id:'share'}).state;
    if (s.turf.review && s.fronts[other]?.review) break;
    s=act(s,{type:'endMonth'}).state;
  }
  assert.ok(s.turf.review && s.fronts[other].review);
  assert.ok(!s.turf.b && !s.fronts[other].b);
  const p = (E as any).publicState(s);
  assert.equal(p.fronts[other].plan.length, 1, 'the browser does not learn a branch rival’s plan either');
});
test('a company saved with the first version of the district ids keeps every district and its open showdown', () => {
  const back: Record<string, string> = { koramangal: 'koramang', electronic: 'ecity', rajajinaga: 'rajajinag', malleshwar: 'mallesh', indiranaga: 'indira' };
  const now1 = until(finished(), 'turf'), old = structuredClone(now1), was = (id: string) => back[id] || id;
  const keys = (o: any) => Object.fromEntries(Object.entries(o).map(([k, v]) => [was(k), v]));
  Object.assign(old.turf, { d: keys(old.turf.d), held: keys(old.turf.held), next: was(old.turf.next) });
  old.turf.b.d = was(old.turf.b.d); if (old.turf.b.d2) old.turf.b.d2 = was(old.turf.b.d2);
  const r = (E as any).act(old, { type: 'turf', id: 'line' }, now1.ts + 10); assert.ok(!r.error, r.error);
  assert.deepEqual(Object.keys(r.state.turf.d).sort(), Turf.CITIES[C].map((d) => d.id).sort());
  assert.deepEqual(r.state.turf.held, now1.turf.held);
  const seen = structuredClone(old); E.bindView(seen); assert.equal((E as any).turfView().list.length, 8);
});

test('a tactic uses the locked target, territory, preparation and fatigue, including ties', () => {
  const s = all(57), t = Turf.open(C, s, .5, 0, dice(31));
  t.next = 'whitefield'; t.d[t.next] = 50; t.b = Turf.start(t, C, dice(9));
  t.b.mv[0] = 'cut';
  const score = (p: Turf.Play) => Turf.matchup(t, C, s, .5, p);
  assert.equal(score('match').points, score('match').target);
  assert.equal(score('match').won, true);
  assert.equal(score('build').points - score('match').points, 14);
  t.used.push('match');
  assert.equal(score('match').won, false);
  assert.match(score('match').parts, /−6 repeat/);
  assert.ok(Turf.canRally(50));
  assert.ok(!Turf.winsRound({...score('match'),points:0},true));
  assert.ok(!Turf.canRally(8));
  assert.ok(!Turf.canRally(50, true));
  assert.equal(score('hold').won, false);
  t.b.charge = Turf.PREP / 100;
  assert.equal(score('match').won, true);
  const baseline = score('match').target;
  t.row = 4;
  assert.equal(score('match').target, baseline + 4);
  t.row = 10;
  assert.equal(score('match').target, baseline + 12);
  t.row = -1;
  assert.equal(score('match').target, baseline);
});

test('live showdown quotes survive reload, cannot be rerolled and spend overtime only once', () => {
  const s = until(finished(), 'turf');
  s.morale = 80;
  s.turf.chest = 1;
  const game = act(s, { type: 'turf', id: 'line' }).state;
  const b = game.turf.b, id = b.hand[0], offer = b.offers[id];
  offer.score.points = offer.score.target - 5;
  offer.score.won = false;
  const view = (x: any) => { E.bindView(E.publicState(x)); return E.turfView()!.battle!; };
  const visible = view(JSON.parse(JSON.stringify(game))).hand.find((x: any) => x.id === id)!;
  assert.deepEqual(visible.score, offer.score);
  assert.ok(visible.rally);
  for (const seed of [1, 200, 5678]) {
    const copy = structuredClone(game);
    copy.seed = seed; copy.dice = {};
    const play = (on: boolean) => E.act(copy, { type: 'turf', id, i: 0, on }, game.ts).state as any;
    const normal = play(false), pushed = play(true);
    assert.equal(normal.turf.b.rounds[0].won, false);
    assert.equal(pushed.turf.b.rounds[0].won, true);
    assert.equal(normal.morale - pushed.morale, Turf.FATIGUE);
    assert.match(pushed.turf.b.rounds[0].why, /overtime/);
    assert.ok(view(pushed).hand.every((h: any) => !h.rally));
    assert.equal(E.act(pushed, { type: 'turf', id: pushed.turf.b.hand[0], i: 1, on: true }, pushed.ts).error, 'not now');
  }
});

test('overtime has a real tradeoff across a season of showdowns', () => {
  let natural = 0, close = 0, tooFar = 0, spent = 0, wins = 0, losses = 0;
  const strength = all(55);
  for (let seed = 1; seed <= 40; seed++) {
    const random = dice((seed - 1) * 7919 + 3);
    const t = Turf.open(C, strength, .4, 0, random);
    for (let month = 1; month <= 120; month++) {
      Turf.month(t, C, strength, .4);
      if (month < t.at) continue;
      const b = Turf.start(t, C, random);
      t.b = b; b.st = 'line';
      let morale = 60;
      for (;;) {
        const p = best(t, strength), score = Turf.matchup(t, C, strength, .4, p);
        // Rest when there is no winning move. Save overtime for an elimination round.
        const overtime = !score.won && Turf.lastStand(b) && Turf.canRally(morale + Turf.PLAYS[p].morale, b.rallied) && Turf.winsRound(score, true);
        const play = score.won || overtime ? p : 'hold';
        if (score.won) natural++;
        else if (overtime) { close++; b.rallied = true; morale -= Turf.FATIGUE; spent += Turf.FATIGUE; }
        else tooFar++;
        morale += Turf.PLAYS[play].morale;
        if (Turf.round(t, play, play !== 'hold' && Turf.winsRound(score, overtime), random)) break;
      }
      Turf.settle(t, C, month, strength, random);
      t.b = null;
      Turf.crown(t, C, random);
    }
    wins += t.wins; losses += t.losses;
  }
  assert.ok(wins / (wins + losses) < .9, 'rest and overtime should not guarantee the district');
  assert.ok(natural && close && tooFar);
  assert.equal(spent, close * Turf.FATIGUE);
  console.log('District rounds', { natural, close, tooFar, spent, wins, losses });
});

test('a prepared local response can beat the obvious counter without reading the score', () => {
  const s = {service:68,price:48,product:58,name:55};
  function wins(style:'first'|'counter'|'context') {
    let wins = 0;
    for (let seed=0;seed<500;seed++) {
      const random = dice(seed*7919+47), t = Turf.open(C,s,.5,0,random);
      const b = Turf.start(t,C,random);
      t.b = b; b.st = 'line';
      const focus = Turf.districtOf(C,b.d)!.f;
      for (;;) {
        const mv = b.mv[b.rounds.length];
        const value = (p:Turf.Play) => {
          const a = Turf.PLAYS[p];
          const response = a.beats.includes(mv) ? 3 : a.weak.includes(mv) ? -3 : 0;
          if (style==='first') return 0;
          if (style==='counter') return response;
          return response + (a.f===focus ? 2 : 0) + (s[a.f!]-50)/10 - Turf.habit(t,p)*1.5;
        };
        const p = b.hand.filter(x=>x!=='hold').sort((a,b)=>value(b)-value(a))[0];
        if (Turf.round(t,p,Turf.matchup(t,C,s,.5,p).won,random)) break;
      }
      if (Turf.settle(t,C,2,s,random).won) wins++;
    }
    return wins;
  }
  const read = wins('context'), direct = wins('counter'), first = wins('first');
  assert.ok(read > direct + 10 && read > first + 100 && direct < 450, JSON.stringify({read,direct,first}));
});

test('share is earned over time and the same month cannot settle twice',()=>{
  const s = all(90), t = Turf.open(C,s,.4,0,dice(7));
  Turf.introduceMarkets(t,Object.keys(t.d));
  const id=t.next, f=Turf.districtOf(C,id)!.f;
  Turf.lean(t,C,f,20);
  assert.equal(t.held[id],'open');
  Turf.closeMarkets(t,C,1,s,.4);
  assert.equal(t.held[id],'open');
  const saved = structuredClone(t);
  Turf.closeMarkets(t,C,1,s,.4);
  assert.deepEqual(t,saved);
  Turf.closeMarkets(t,C,2,s,.4);
  assert.equal(t.held[id],'you');
  assert.equal(t.b,undefined);
});
test('reach cannot carry a failing service and a recovery changes actual share',()=>{
  const strong=all(85), t=Turf.open(C,strong,.4,0,dice(32));
  Turf.introduceMarkets(t,Object.keys(t.d));
  const weak={...strong,name:100,service:10};
  for(let i=1;i<=6;i++) Turf.closeMarkets(t,C,i,weak,.4);
  assert.equal(Turf.count(t,'you'),0);
  const restored=structuredClone(t);
  for(let i=7;i<=12;i++){
    Turf.closeMarkets(t,C,i,weak,.4);
    Turf.closeMarkets(restored,C,i,strong,.4);
  }
  assert.ok(Turf.count(restored,'you')>0);
  assert.equal(Turf.count(t,'you'),0);
  assert.ok(Turf.earn(restored)>Turf.earn(t));
});
