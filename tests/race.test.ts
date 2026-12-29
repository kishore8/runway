import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../lib/engine/race.ts';
import { PLAYS, type Play } from '../lib/engine/turf.ts';
import * as E from '../lib/engine/core.ts';
import { play } from './sim.ts';
import { raceRoad } from '../lib/client/race-screen.ts';

const dice = (n: number) => () => ((n = (n * 48271) % 2147483647) / 2147483647);
const run = (seed: number, pick: (r: R.Race) => Play) => { const d = dice(seed); const r = R.begin(3, 20, d); for (let i = 0; i < 12; i++) { const p = pick(r); R.answer(r, p, R.matchup(r, p, 55).won, d); } return r; };
test('reading the rival beats one habit, and beats picking at random', () => {
  const score = (pick: (r: R.Race) => Play) => { let w = 0; for (let k = 1; k <= 300; k++) w += run(k * 7919, pick).won; return w / 300; };
  const read = score((r) => r.hand.filter((p) => p !== 'hold').sort((a, b) => R.matchup(r, b, 55).points - R.matchup(r, a, 55).points)[0]);
  const first = score((r) => r.hand[0]), habit = score((r) => (r.hand.includes('serve') ? 'serve' : r.hand[0]));
  assert.ok(read > first * 1.25 && read > habit * 1.2, [read, first, habit].map((x) => x.toFixed(1)).join(' '));
});
test('there is always an answer to what is coming, and always a rest', () => {
  const d = dice(5), r = R.begin(3, 20, d);
  for (let i = 0; i < 60; i++) { assert.equal(r.hand.length, 3); assert.equal(new Set(r.hand).size, 3); assert.ok(r.hand.some((p) => PLAYS[p].beats.includes(r.mv[0]))); assert.equal(r.hand[2], 'hold'); assert.notEqual(r.mv[0], r.mv[1]); const next = r.mv[1]; R.answer(r, r.hand[i % 3], i % 2 === 0, d); assert.equal(r.mv[0], next, 'what it said would come next does'); }
});
test('three in a row is worth more, a rest or a loss ends the run, and nothing leaves the road', () => {
  const d = dice(9), r = R.begin(3, 20, d); let o: any;
  for (let i = 0; i < 3; i++) o = R.answer(r, r.hand[0], true, d);
  assert.ok(o.roll && o.users > 4); R.answer(r, 'hold', false, d); assert.equal(r.row, 0);
  for (let i = 0; i < 80; i++) R.answer(r, r.hand[0], i % 2 === 0, d); assert.ok(r.them >= 0 && r.them <= 100); assert.ok(r.used.length <= 6);
});
test('every way to spend a month, and every answer at the finish, costs something', () => {
  for (const g of Object.values(R.GARAGE)) assert.ok(g.con.length > 8);
  const w = { co: 'A', rival: 'R', founder: 'F', city: 'Pune', users: 'users', money: String, pay: 1000 };
  for (const card of [R.wonCard(w), R.lostCard(w)]) { assert.equal(card.c.length, 3); for (const c of card.c) assert.ok(c.con?.length || JSON.stringify([c.fx, c.lose?.fx]).includes('-'), c.l); }
});

/* a real garage */
let mid: any = null, won: any = null;
play(8003, 'diligent', 'coffee', 'Bengaluru', 2026, 'in', undefined, { maxMi: 24, onStep: (s: any) => { if (!mid && s.phase === 'garage' && s.out && !s.pending && s.race?.used.length === 1) mid = structuredClone(s); if (!won && s.phase === 'hq' && s.race?.first === 'you') won = structuredClone(s); } });
const next = (s: any, a: any = {}) => (E as any).act(structuredClone(s), { type: 'next', ...a }, s.ts + 5000);
const view = (s: any) => { E.bindView(s); return (E as any).raceView(); };
test('the answer ends the month once, costs what it said, and the rival’s next move is the one it announced', () => {
  assert.ok(mid, 'a garage in the race'); const v = view(mid), h = v.hand.find((x: any) => x.cost) || v.hand[0];
  const r = next(mid, { id: h.id }).state;
  assert.equal(r.race.used.length, 2); assert.equal(r.race.used[1], h.id); assert.equal(r.race.mv[0], mid.race.mv[1]);
  assert.ok(r.cash <= mid.cash - h.cost + 1); assert.equal(r.out, null);
  assert.equal(next(r, { id: r.race.hand[0] }).state.race.used.length, 2, 'a second tap does nothing');
});
test('an answer that was not offered counts as none, and a month without one still passes', () => {
  const bad = (['match', 'serve', 'loud', 'build'] as Play[]).find((p) => !mid.race.hand.includes(p))!;
  for (const a of [{ id: bad }, {}, { id: 'free-money'.slice(0, 10) }]) { const r = next(mid, a).state; assert.equal(r.race.used.length, 1); assert.equal(r.out, null); assert.ok(r.cash >= mid.cash - 1); }
});
test('a result is told once: a month that passes without an answer has none to show', () => {
  const s = structuredClone(mid); s.race.last = { mv: 'cut', play: 'serve', won: true, users: 6 };
  assert.equal(next(s).state.race.last, undefined);
});
test('level bars are not called a lead', () => {
  const kit = { esc: String, money: String, face: () => '' }, v = { rival: 'R', founder: 'F', you: 30.3, them: 30, row: 0, roll: 3 };
  assert.match(raceRoad(v, 'A', kit), /neck and neck/); assert.match(raceRoad({ ...v, you: 41 }, 'A', kit), /You are ahead of R/); assert.match(raceRoad({ ...v, you: 12 }, 'A', kit), /R is ahead of you/);
});
test('first to the campus gets a choice of prize', () => {
  assert.ok(won); assert.ok(won.pending?.e?.title?.includes('You got here') || won.endQ?.some((e: any) => e.title.includes('You got here')) || won.pending?.k === 'unlock');
});
test('losing the race is told once, and the company can still make it', () => {
  const s = structuredClone(mid); s.race.first = 'them'; s.race.tell = 1; s.race.them = 100;
  const r = next(s, { id: 'hold' }).state; assert.match(r.pending?.e?.title || '', /has a campus/); assert.equal(r.race.tell, undefined);
  const after = (E as any).act(r, { type: 'ev', i: 2 }, r.ts + 500).state; assert.equal(after.phase, 'garage'); assert.ok(after.card || after.q?.length);
});

test('the garage preview matches the actual street and customer changes for every offered tactic', () => {
  for (const h of view(E.publicState(mid)).hand) {
    if (!h.ok) continue;
    const after = next(mid, { id: h.id }).state;
    assert.equal(after.race.last.won, h.score.won);
    assert.equal(after.race.last.users, h.users);
    assert.ok(after.race.last.why.includes(h.street));
    const street = after.home.l[mid.home.at];
    assert.ok(h.street.includes('→' + street.you + '%'));
    assert.ok(h.street.endsWith('→' + street.them + '%'));
  }
});

test('normal Next settles the same rival move from the business without buying a tactic', () => {
  const s = structuredClone(mid);
  s.race.mv[0] = 'poach';
  s.morale = 95;
  s.out.rep.nu = 1000;
  s.out.rep.churn = 0;
  const strong = next(s).state;
  assert.equal(strong.race.won, s.race.won + 1);
  assert.equal(strong.race.mv[0], s.race.mv[1]);
  assert.deepEqual(strong.race.used, s.race.used);
  s.out.rep.nu = 0;
  s.out.rep.churn = 5;
  const weak = next(s).state;
  assert.equal(weak.race.lost, s.race.lost + 1);
  assert.ok(weak.home.l[s.home.at].you < strong.home.l[s.home.at].you);
});
