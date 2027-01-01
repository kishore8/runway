// Letters that come round for as long as the company lasts (lib/engine/letters-again.ts, systems/letters-again.ts): other
// words each time, the last answer quoted, and nothing about what they ask or do changed.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
import '../lib/engine/content.ts';
import * as L from '../lib/engine/letters-again.ts';
import { written } from '../lib/engine/systems/letters-again.ts';
const X = E as any, T0 = 1_800_000_000_000;
const TITLES = ['Diwali season is coming: demand up to 35% over 2 months', 'Zap is planning something', 'Zap has studied you', 'Zap copied your dev lab', 'Zap cut prices to win back customers', 'Your lead investor wants faster growth', 'Asha Iyer is running on empty'];
const w: L.W = { co: 'Works', rival: 'Zap', said: 'Hold your price', ago: 'last year', reads: { n: 3, ok: 1 } };

test('the first is untouched, and after it no two in a row read the same', () => {
  for (const title of TITLES) {
    assert.ok(L.which(title), title); assert.equal(L.reword({ title, text: 'T.' }, undefined, w), null);
    const seen = [1, 2, 3, 4].map((n) => L.reword({ title, text: 'T.' }, { n }, w)!); for (let i = 0; i < 4; i++) { assert.notEqual(seen[i].title, title); assert.ok(seen[i].text.includes('T.'), 'what it says this time is all still there'); assert.doesNotMatch(seen[i].title + seen[i].text, /undefined|NaN|\$\{/); if (i) assert.notEqual(seen[i].title, seen[i - 1].title); }
    assert.doesNotMatch(L.reword({ title, text: 'T.' }, { n: 1 }, { ...w, said: '', reads: undefined })!.text, /“”/, 'nothing is quoted when nobody answered');
  }
  assert.match(L.reword({ title: TITLES[0], text: '' }, { n: 1 }, w)!.text, /35% over 2 months/, 'the figure in the heading is not lost'); assert.equal(L.which('A supplier let you down'), null);
});
test('two festivals are two letters, and two tired people are two people', () => { assert.notEqual(L.which('Diwali is coming: demand up to 30% next month')!.key, L.which('Eid is coming: demand up to 30% next month')!.key); assert.notEqual(L.which('A B is running on empty')!.key, L.which('C D is running on empty')!.key); });
test('an answer is quoted without its amounts', () => { assert.equal(L.gist('Raise marketing to ₹2L for Diwali, then back to ₹50,000'), 'Raise marketing for it'); assert.equal(L.gist('Run a season offer: 20% off'), 'Run a season offer'); assert.equal(L.gist('Prepare a cheaper plan (₹3.2L)'), 'Prepare a cheaper plan'); assert.equal(L.gist('Hold your price'), 'Hold your price'); });
test('in a game: the answers and what they do are the same, only the words are not, and the list stays short', () => {
  const r = X.newGame({ sector: 'saas', city: 'Pune', name: 'Meera', co: 'Works', demo: true, lvl: 4, seed: 7 }), s: any = r.state ?? r; Object.assign(s, { phase: 'hq', mi: 40, hold: 1, inbox: [], letters: undefined, ts: T0, cash: 1e9 }); X.bindView(s);
  const send = () => X.inboxAdd({ title: 'Zap has studied you', text: 'They doubled their budget.', from: 'Market news', c: [{ l: 'Stay disciplined', fx: { hype: -1 }, t: 'Done.' }, { l: 'Answer them', fx: { hype: 2 }, t: 'Done.' }] });
  const a = send(); assert.equal(a.title, 'Zap has studied you'); const n = X.act(s, { type: 'msg', id: a.id, i: 0 }, T0), t = n.state ?? n; assert.equal(n.error, undefined); assert.equal(t.letters.studied.l, 'Stay disciplined');
  X.bindView(t); const b = X.inboxAdd({ title: 'Zap has studied you', text: 'They doubled their budget.', c: a.c }); assert.notEqual(b.title, a.title); assert.match(b.text, /Stay disciplined/); assert.deepEqual(written(b), { title: 'Zap has studied you', text: 'They doubled their budget.' }, 'the rules go on reading what was written'); assert.deepEqual(b.c.map((c: any) => [c.l, c.fx]), a.c.map((c: any) => [c.l, c.fx]));
  for (let i = 0; i < 40; i++) X.inboxAdd({ title: `P${i} Q is running on empty`, text: 'x' }); assert.ok(Object.keys(t.letters).length <= 24);
});
