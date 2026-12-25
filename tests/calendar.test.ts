// Live events: real calendar moments, per country, once per company.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
import { liveOn, LIVE } from '../lib/engine/calendar.ts';

const D = (y: number, m: number, d: number) => new Date(Date.UTC(y, m - 1, d));

test('the right event on the right day, in the right country', () => {
  assert.equal(liveOn(D(2027, 2, 1), 'in')?.ev.id, 'budget_in');
  assert.equal(liveOn(D(2027, 4, 10), 'in')?.ev.id, 'ipl');
  assert.equal(liveOn(D(2026, 11, 5), 'in')?.ev.id, 'diwali', 'the week before Diwali 2026 (8 Nov)');
  assert.equal(liveOn(D(2026, 11, 28), 'us')?.ev.id, 'bf', 'Black Friday 2026 is 27 Nov');
  assert.equal(liveOn(D(2027, 2, 20), 'ae')?.ev.id, 'ramadan');
  assert.equal(liveOn(D(2027, 7, 1), 'ae')?.ev.id, 'heat');
  assert.equal(liveOn(D(2027, 7, 1), 'in'), null, 'nothing on');
  assert.equal(liveOn(D(2027, 4, 10), 'us'), null, 'the IPL is India only');
});

test('a window that crosses New Year still counts the days left', () => {
  const l = liveOn(D(2026, 12, 20), 'ae'); assert.equal(l?.ev.id, 'dsf'); assert.ok(l!.left >= 10);
});

test('every event makes a real decision with at least two choices', () => {
  for (const ev of LIVE) { const e = ev.make({ co: 'K', rival: 'Lapaak', mrr: 500000, money: (n) => '₹' + n }); assert.ok(e.title && e.text && e.c.length >= 2, ev.id); }
});

test('a company gets the live event in its inbox once', () => {
  const now = Date.UTC(2027, 3, 10, 6); // 10 Apr 2027: IPL season
  let s: any = E.newGame({ name: 'A', co: 'K', city: 'Pune', sector: 'saas', year: 2026, seed: 3, now, demo: true } as any).state;
  s.mi = Math.max(3, s.mi || 0);
  s = E.advance(s, now + 1000).state; s = E.advance(s, now + 2000).state;
  const msgs = (s.inbox || []).filter((m: any) => m.cal);
  assert.equal(msgs.length, 1); assert.match(msgs[0].title, /IPL/);
  E.bindView(s); assert.equal((E.calInfo(now + 3000) as any).id, 'ipl');
});
