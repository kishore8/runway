import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
import { answerRival, challenger, originalRival, styles } from '../lib/engine/systems/first-rival.ts';
import { RIVP, rivalBrain__ } from '../lib/engine/systems/rivals.ts';
import { campusKeys } from '../lib/client/campus-keys.ts';

const now = 1_800_000_000_000;
const start = { name: 'Uma', co: 'Rain', city: 'Pune', sector: 'saas', year: 2026, seed: 22, country: 'in', now };
const move = { k: 'reply', text: 'They called your customers.', c: [{ l: 'Call back' }, { l: 'Wait' }] };

function setup() {
  let s: any = E.newGame({ ...start, demo: true } as any).state;
  for (let step = 0; step < 6 && s.pending; step++) s = E.act(s, { type: 'dismiss' }, now).state;
  s.rival = { n: 'Kite', str: 0.5, price: 1, q: 1 };
  s.rival.opening = challenger(s, E.climH);
  s.hype = 50;
  s.flags = { crisisMet: 'hands', backlogHelper: 'Mira', rivalMet: 'service' };
  s.firstHireId = 'first';
  s.ppl = [{ id: 'first', n: 'Mira', trust: 62, role: 'eng' }];
  return s;
}

test('the garage rival survives a save and matches the campus personality without drawing dice', () => {
  assert.deepEqual(styles, Object.keys(RIVP));
  let s: any = E.newGame(start as any).state;
  Object.assign(s, { mi: 3, out: {}, card: null, pending: null });
  s.flags = { priya: 'declined' };
  s = E.act(s, { type: 'next' }, now).state;
  assert.equal(s.arcCard?.beat, 'rival');
  const dice = structuredClone(s.dice);
  const person = originalRival(JSON.parse(JSON.stringify(E.publicState(s))));
  assert.ok(person?.name && person.quote);
  assert.equal(person.style, styles[E.climH('rp') % 4]);
  assert.deepEqual(s.dice, dice);
  assert.equal(new Set(Array.from({ length: 8 }, (_, i) => challenger(s, () => i)?.name)).size, 8);
  s.rival.n = 'Other';
  assert.equal(originalRival(s), undefined);
});

test('the first hire can turn trust into one answer without changing the default or timeout', () => {
  const s = setup();
  const note = answerRival(s, move)!;
  assert.match(note.text, /phone/);
  assert.equal(note.c.length, 3);
  assert.equal(note.c[0], move.c[0]);
  assert.equal(note.c.at(-1), move.c.at(-1));
  assert.match(note.c[1].l, /Mira/);
  s.inbox = [{ ...note, id: 'msg1', title: 'A challenge', mi: s.mi, exp: s.mi + 2 }];
  assert.equal(answerRival(s, move)?.c.length, 2);
  const result = E.act(s, { type: 'msg', id: 'msg1', i: 1 }, now);
  assert.ok(!result.error, result.error);
  const changed: any = result.state;
  assert.equal(changed.flags.rivalPlaybook, true);
  assert.equal(changed.rival.str, 0.48);
  assert.equal(changed.hype, 47);
  assert.equal(answerRival(changed, move)?.c.length, 2);
  assert.match(changed.storyPages.find((p: any) => p.id === 'rival-playbook').line, /Mira.*Kite/);
});

test('no free answer from a broken promise, departed hire, league friend or unrelated successor', () => {
  const s = setup();
  s.flags.crisisMet = 'limit';
  assert.equal(answerRival(s, move)?.c.length, 2);
  s.ppl[0].career = { kept: true };
  assert.equal(answerRival(s, move)?.c.length, 3);
  s.ppl[0].career.kept = false;
  assert.equal(answerRival(s, move)?.c.length, 2);
  s.ppl[0].career.kept = true;
  s.ppl[0].gone = true;
  assert.equal(answerRival(s, move)?.c.length, 2);
  s.rival.fr = 'A friend';
  assert.equal(answerRival(s, move), undefined);
  delete s.rival.fr;
  s.rival.n = 'Another';
  assert.equal(answerRival(s, move), undefined);
});

test('the campus illustration uses the actual first sale and escapes the buyer', () => {
  assert.equal(campusKeys({}, E.esc, String), '');
  const html = campusKeys({ city: 'Pune', firstOrder: { buyer: '<Shop>', paid: 740, city: 'Mumbai' } }, E.esc, String);
  assert.match(html, /Mumbai/);
  assert.match(html, /740 from &lt;Shop&gt;/);
  assert.ok(!html.includes('<Shop>'));
});

test('a learned habit delivers the counter in the normal inbox and cannot target a new rival', () => {
  const s = setup();
  Object.assign(s, { mi: 15, hbN: { reply: 4 }, hb: { reply: 0.1 }, pendingEv: null, inbox: [] });
  E.bindView(s);
  for (let i = 0; i < 40 && !s.rival.knows?.length; i++) rivalBrain__();
  const note = s.inbox.find((m: any) => m.c?.some((choice: any) => choice.playbook));
  assert.ok(note);
  assert.match(note.from, /Kite/);
  assert.equal(s.rival.p, s.rival.opening.style);
  s.rival.n = 'New company';
  const unchanged = s.rival.str;
  const result = E.act(s, { type: 'msg', id: note.id, i: 1 }, now);
  assert.equal(result.error, 'rival changed');
  assert.equal(result.state.rival.str, unchanged);
});
