// "Because you…": big choices come back months later as new decisions that quote them.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
import { cbFor, quoteOf, CALLBACKS } from '../lib/engine/callbacks.ts';
const T0 = 1_800_000_000_000;

test('which choices leave something behind', () => {
  assert.equal(cbFor({ k: 'ev', t: 'x', du: 80, dm: 0 }, 50), 'fan');
  assert.equal(cbFor({ k: 'msg', t: 'x', du: -60, dm: 0 }, 50), 'lost');
  assert.equal(cbFor({ k: 'scene', t: 'x', du: 0, dm: 9 }, 50), 'proud');
  assert.equal(cbFor({ k: 'msg', t: 'A customer you won is back, with a bigger company: Take the meeting yourself', du: 90, dm: 0 }, 50), null, 'no echo of an echo');
  assert.equal(quoteOf('Cash: about 1 month of cash left: Raise prices by 15%'), 'Raise prices by 15%');
  assert.equal(cbFor({ k: 'choose', t: 'x', du: 0, dm: -12 }, 50), 'hurt');
  assert.equal(cbFor({ k: 'fire', t: 'x', du: 0, dm: -6 }, 50), 'gone');
  assert.equal(cbFor({ k: 'build', t: 'x', du: 500, dm: 0 }, 50), null, 'building is not a story choice');
  assert.equal(cbFor({ k: 'ev', t: 'x', du: 10, dm: 2 }, 50), null, 'small swings are forgotten');
  assert.equal(quoteOf('A process keeps breaking: Fix it properly'), 'Fix it properly');
});

test('a quote keeps the whole choice, and the team never talks about your private life', () => {
  // before: "People still mention the day you chose “sleep, exercise, real meals”"
  assert.equal(quoteOf("A giant just added your product as a free feature: Go deeper: serve one industry better", 'Go deeper: serve one industry better'), 'Go deeper: serve one industry better');
  assert.equal(cbFor({ k: 'ev', t: "Your doctor doesn't like your numbers: Follow the plan: sleep, exercise, real meals", du: 0, dm: 12 }, 50), null);
  assert.equal(cbFor({ k: 'choose', t: 'The loan payment bounces: Pay it off early from company cash', du: 0, dm: 8 }, 50), null);
  assert.equal(cbFor({ k: 'choose', t: 'The offer comes through: They take it; you do long distance', du: 0, dm: -8 }, 50), null);
});

test('every callback names the original choice and offers a real decision', () => {
  for (const [k, d] of Object.entries(CALLBACKS)) {
    const e = d.make({ quote: 'Fix it properly', when: 'Mar 2027', co: 'K', rival: 'Lapaak', offer: 200000, money: (n) => '₹' + n, U: 'customers' });
    assert.ok(e.text.includes('Mar 2027'), `${k} says when`);
    if (k !== 'gone') assert.ok(e.text.includes('Fix it properly'), `${k} quotes the choice`);
    assert.ok(e.c.length >= 2, `${k} is a decision`);
  }
});

test('the returning customer is a different one each time', () => {
  const t = [0, 1, 2].map((nth) => CALLBACKS.fan.make({ quote: 'Fix it', when: 'Mar 2027', co: 'K', rival: '', offer: 1, money: String, U: 'users', nth }).text);
  assert.equal(new Set(t).size, 3);
  for (const x of t) assert.ok(x.includes('“Fix it”') && x.includes('Mar 2027'), x);
});

test('a remembered choice arrives in the inbox months later, quoting it', () => {
  let s: any = E.newGame({ name: 'A', co: 'K', city: 'Pune', sector: 'saas', year: 2026, seed: 9, now: T0, demo: true } as any).state;
  s.wev = Math.floor((Math.floor((T0 + 19800000) / 864e5) + 3) / 7);
  s.cash = 5e8; s.cb = [{ k: 'fan', mi: (s.mi || 0) - 5, q: 'Give them a free month', at: s.mi || 0 }];
  let now = T0, m: any = null;
  for (let k = 0; k < 1500 && !m; k++) {
    now += 30_000; s = E.advance(s, now).state;
    m = (s.inbox || []).find((x: any) => x.cb);
    if (s.pending) s = E.act(s, s.pending.k === 'event' ? { type: 'ev', i: 0 } : s.pending.k === 'scene' && s.pending.choices ? { type: 'scene', i: 0 } : { type: 'dismiss' }, now).state;
    s.cash = Math.max(s.cash, 5e8);
  }
  assert.ok(m, 'the callback arrived');
  assert.match(m.text, /Because you chose “Give them a free month”/);
  assert.equal(m.from, 'Because you…');
  const u0 = s.users;
  s = E.act(s, { type: 'msg', id: m.id, i: 1 } as any, now).state;
  assert.ok(s.users >= u0, 'sending the sales team still wins a little');
});
