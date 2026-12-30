// The inbox never piles up: every decision has a deadline (3 months by default), notes are filed after two months, and
// when the waiting list would pass INBOX_OPEN the oldest unread note is filed. So a founder who ignores it for years
// still sees a short list. (The last part was not a rule until two unrelated changes together pushed one game to 9.)
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
const T0 = 1_800_000_000_000;
const game = (o: any = {}) => { const s: any = E.newGame({ name: 'A', co: 'K', city: 'Pune', sector: 'saas', year: 2026, seed: 5, now: T0, demo: true, ...o } as any).state; s.wev = Math.floor((Math.floor((T0 + 19800000) / 864e5) + 3) / 7); return s; };

test('ignoring the inbox for years leaves only a handful of open items', () => {
  let s: any = game(); s.cash = 5e8; let now = T0, worst = 0;
  for (let k = 0; k < 3600; k++) {
    now += 30_000; s = E.advance(s, now).state;
    if (s.phase === 'over') break;
    if (s.pending) s = E.act(s, s.pending.k === 'event' ? { type: 'ev', i: 0 } : s.pending.k === 'scene' && s.pending.choices ? { type: 'scene', i: 0 } : { type: 'dismiss' }, now).state;
    const open = (s.inbox || []).filter((m: any) => (m.c && m.c.length && !m.res) || (!(m.c && m.c.length) && !m.read)).length;
    worst = Math.max(worst, open);
    for (const m of s.inbox || []) if (m.c && m.c.length && !m.res) assert.ok(m.exp != null, 'every open decision has a deadline: ' + m.title);
  }
  assert.ok(worst <= 8, 'at most 8 open items at once, saw ' + worst);
});

test('a ninth waiting message files the oldest unread note, and never a decision', () => {
  const s: any = game(); s.inbox = []; E.bindView(s);
  const note = (i: number) => (E as any).inboxAdd({ from: 'Test', title: 'Note ' + i, text: '.' });
  const ask = (i: number) => (E as any).inboxAdd({ from: 'Test', title: 'Decision ' + i, text: '.', c: [{ l: 'Yes', fx: {}, t: '.' }, { l: 'No', fx: {}, t: '.' }] });
  ask(1); note(1); note(2);
  for (let i = 3; i <= 8; i++) note(i);
  const open = () => s.inbox.filter((m: any) => (m.c && m.c.length ? !m.res : !m.read));
  assert.equal(open().length, (E as any).INBOX_OPEN);
  assert.equal(s.inbox.find((m: any) => m.title === 'Note 1').read, 1, 'the oldest note is filed');
  assert.ok(open().some((m: any) => m.title === 'Decision 1'), 'the decision, older still, is not touched');
  assert.equal(s.inbox.length, 9, 'filed, not deleted');
  // nine decisions and no notes: nothing is answered for the founder
  s.inbox = []; for (let i = 1; i <= 9; i++) ask(i);
  assert.equal(open().length, 9);
});
