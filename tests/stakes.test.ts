// The cards show what a choice costs and what is at stake, and never give the answer away.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import '../lib/engine/content.ts';
import * as E from '../lib/engine/core.ts';
import { ODDS } from '../lib/engine2/brain/weights.v1.ts';
import { MOVES, PLAYS, lesson, type Move, type Play } from '../lib/engine/turf.ts';
import { RESTS, bare, gamble, move, names, outcome, side } from '../lib/client/stakes.ts';
import { racePick, raceRoad } from '../lib/client/race-screen.ts';
import { play } from './sim.ts';

const SIZE = /[↑↓]|\b(a (little|lot) (more|less|better|worse)|likely|long shot|either way|chance)\b/i;
test('an effect is named, and its size is not', () => {
  assert.deepEqual(move('customers ↑↑'), ['customers', 2]);
  assert.equal(move('the board trusts you more'), null);
  assert.equal(side(['₹5L comes in', 'morale ↑↑↑', 'customers ↑']), 'morale, customers, ₹5L comes in', 'the terms of a deal stay exact');
  assert.equal(side(['morale ↑']), side(['morale ↑↑↑']));
  assert.equal(bare('you avoid morale ↓↓, hype ↓'), 'it spares your morale and hype');
  assert.equal(bare('you pass up morale ↑, hype ↑'), 'nothing for morale and hype');
  assert.equal(bare('it keeps ₹50k in the bank, you avoid morale ↓, hype ↓'), 'it keeps ₹50k in the bank, it spares your morale and hype');
  assert.equal(outcome(['hype ↓'], true), 'only hype suffers');
  assert.equal(outcome(['customers ↑', 'hype ↓'], true), 'good for customers, still hard on hype');
  assert.equal(bare('Aditi Deshmukh trusts you much more'), 'Aditi Deshmukh trusts you more');
  assert.equal(bare('running costs ↑ for three months'), 'higher running costs for three months');
  assert.equal(outcome(['customers ↑↑', 'hype ↓']), 'good for customers, hard on hype');
  assert.equal(outcome(['running costs ↓', 'running costs ↑']), 'good for running costs, hard on running costs');
});
test('a gamble says what it rests on, for every subject the engine reads, and not how it stands', () => {
  for (const d of Object.keys(ODDS.domains)) { assert.ok(RESTS[d], d); assert.doesNotMatch(gamble(d), SIZE); }
  assert.equal(gamble(undefined), 'A gamble');
});
test('played for real: both sides are always there, and no size or chance is', () => {
  let n = 0; const bad = new Set<string>(), one = new Set<string>();
  for (const [i, sec] of ['saas', 'coffee', 'agri'].entries()) play(7300 + i, 'risky', sec, 'Pune', 2026, 'in', undefined, { hold: true, maxMi: 36, onStep: (s: any) => {
    const m = s.pending; if (m?.k !== 'event') return;
    for (const c of m.e.c) {
      const p: any = (E as any).choicePreview(c), x: any = (E as any).choiceSides(c, m.e.c), say = p?.bet ? outcome : side; if (!p) continue;
      const up = [say(p.ups), x.pro && bare(x.pro)].filter(Boolean).join(', '), dn = [say(p.downs), x.con && bare(x.con), p.price, p.later && 'later', p.spend > 0 && 'money'].filter(Boolean).join(', ');
      n++; if (SIZE.test(`${up} ${say(p.downs)}`)) bad.add(`${c.l}: ${up} / ${dn}`); if (!up || !dn) one.add(`${m.e.title}: ${c.l}`);
    }
  } } as any);
  assert.ok(n > 100); assert.deepEqual([...bad], []); assert.ok(one.size <= 3, [...one].join('\n'));
});
test('the screens say no chance, no "what matters most now" and no "needed now" before a choice', () => {
  const ui = fs.readFileSync(new URL('../lib/client/game-ui.ts', import.meta.url), 'utf8');
  for (const t of ['oddsWord(', 'What matters most now', 'Needed now', 'Needs you now', 'most founders hire']) assert.ok(!ui.includes(t), t);
  const turf = fs.readFileSync(new URL('../lib/client/turf-screens.ts', import.meta.url), 'utf8');
  assert.ok(!/\.odds/.test(turf));
});
test('an answer to the rival: the card gives cost and stakes, the month after gives the reason', () => {
  const kit = { esc: String, money: String, face: () => '' };
  const hand = [{ id: 'match', n: 'Match their price', t: 'You ring every customer.', cost: 500, ok: true, pro: ['nobody leaves you over money'], con: ['costs money'] }];
  const html = racePick({ rival: 'R', now: MOVES.doubt, then: 'Poaching', hand }, kit);
  assert.doesNotMatch(html, /made for|weak against|they have seen|likely|shot/i); assert.match(html, /500/); assert.match(html, /For<\/b>/); assert.match(html, /Against<\/b>/);
  assert.match(raceRoad({ rival: 'R', you: 20, them: 20, row: 0, roll: 3, last: { won: false, users: -2, why: 'It is a poor answer to whispers.' } }, 'A', kit), /poor answer to whispers/);
});
test('the reason is true, and after a loss it names what would have worked', () => {
  const name = (p: Play) => PLAYS[p].n;
  for (const mv of Object.keys(MOVES) as Move[]) for (const p of Object.keys(PLAYS) as Play[]) {
    if (p === 'hold') { assert.equal(lesson(p, mv, false, 0, '', name), ''); continue; }
    const right = PLAYS[p].beats.includes(mv), lost = lesson(p, mv, false, 0, '', name), won = lesson(p, mv, true, 0, '', name);
    assert.equal(/the right answer/.test(lost), right); assert.equal(/It was the right answer/.test(won), right);
    if (!right) for (const x of Object.keys(PLAYS) as Play[]) assert.equal(lost.includes(PLAYS[x].n.slice(1)), PLAYS[x].beats.includes(mv), `${p} against ${mv}`);
    assert.match(lesson(p, mv, false, 2, '', name), right ? /seen it coming/ : /What stops/);
  }
  assert.match(lesson('serve', 'doubt', false, 0, 'service', name), /your service is not strong enough yet/);
});

test('the first site, the first order and the first contract name both sides too, without a number', () => {
  assert.deepEqual(names({ users: 8, morale: 4 }, 'customers'), { up: 'customers, morale', dn: '' });
  assert.deepEqual(names({ usersPct: 3, morale: -6, cash: -500 }, 'customers'), { up: 'customers', dn: 'morale' }, 'money is shown exactly beside it, never here');
  const ui = fs.readFileSync(new URL('../lib/client/game-ui.ts', import.meta.url), 'utf8');
  for (const t of ['−3 morale', '−5 morale', '+15 hype', "sg(g.morale)", 'Bars compare', 'strongest plan', 'has suggestions', "'s advice"]) assert.ok(!ui.includes(t), t);
});
