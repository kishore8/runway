// What the game says and charges has to fit the company in front of it: hand-written campus events scale their
// amounts to the company's size (and quote the scaled amount), and scenes name the people who are actually there.
import test from 'node:test';
import assert from 'node:assert/strict';
import { play } from './sim.ts';
import * as E from '../lib/engine/core.ts';

const X = E as any;
const clone = (s: any) => JSON.parse(JSON.stringify(s));
let HQ: any = null;
function hq() {
  if (HQ) return clone(HQ);
  for (const seed of [21, 22, 23, 24]) {
    play(seed, 'diligent', 'saas', 'Bengaluru', 2026, 'in', undefined, { maxMi: 40, onStep: (s: any) => { if (!HQ && s.phase === 'hq' && !s.pending && s.mi >= 14) HQ = clone(s); } });
    if (HQ) break;
  }
  assert.ok(HQ, 'a company on the campus');
  return clone(HQ);
}
const AMT = /₹\s?([\d,]+(?:\.\d+)?)\s?(crore|Cr|lakh|L|k|K)?(?![A-Za-z])/g, U: any = { crore: 1e7, Cr: 1e7, lakh: 1e5, L: 1e5, k: 1e3, K: 1e3 };
const amounts = (t: string) => [...String(t || '').matchAll(AMT)].map((m) => +m[1].replace(/,/g, '') * (m[2] ? U[m[2]] : 1));
/* the same company at a different size: customers and capacity scaled together */
function sized(s: any, k: number) { const t = clone(s); t.users = Math.round(t.users * k); for (const b of t.b) if (b.t === 'farm') b.lvl = Math.max(b.lvl, Math.ceil(b.lvl * k)); return t; }

test('hand-written campus events cost a small company less and a big company more, and the label quotes what is charged', () => {
  const base = hq();
  for (const k of [1, 60]) {
    const st = sized(base, k); X.bindView(clone(st)); const mrr = X.mrr();
    const pool = X._test.pool(clone(st)).filter((e: any) => Array.isArray(e.c) && !e.dyn);
    let scaled = 0;
    for (const e of pool) {
      const z = X._test.sizeEv(clone(st), e); if (z === e) continue; scaled++;
      for (let i = 0; i < e.c.length; i++) {
        const a = e.c[i], b = z.c[i];
        for (const [fa, fb] of [[a.fx, b.fx], [a.win && a.win.fx, b.win && b.win.fx], [a.lose && a.lose.fx, b.lose && b.lose.fx]]) {
          if (!fa || !fa.cash || Math.abs(fa.cash) < 10000) continue;
          const r = fb.cash / fa.cash; assert.ok(r >= .24 && r <= 12.6, `${e.title}: scaled by ${r}`);
          assert.ok(k === 1 ? r < 1 : r > 1, `${e.title}: a ${k === 1 ? 'small' : 'big'} company (revenue ${Math.round(mrr)} a month) pays ${k === 1 ? 'less' : 'more'} (ratio ${r})`);
        }
        const am = amounts(b.l); // one amount in the label and a cash effect: they must agree
        if (am.length === 1 && b.fx && b.fx.cash && !/a month|a year|each|per /.test(b.l)) assert.ok(Math.abs(Math.abs(b.fx.cash) - am[0]) <= am[0] * .06, `${z.title}: "${b.l}" must cost what it says (${b.fx.cash})`);
      }
    }
    assert.ok(scaled > 20, `most events with fixed amounts were scaled (${scaled})`);
  }
});

test('events about one person or one customer keep their amounts, and so do events for listed companies', () => {
  const st = sized(hq(), 60), pool = X._test.pool(clone(st));
  const fixed = pool.filter((e: any) => e.fix); assert.ok(fixed.length >= 6, 'some events are marked as fixed');
  for (const e of fixed) assert.equal(X._test.sizeEv(clone(st), e), e, `${e.title} is left alone`);
  const pub = pool.find((e: any) => e.title === 'An activist investor'); assert.ok(pub);
  assert.equal(X._test.sizeEv(clone(st), pub), pub, 'an event written for listed companies is already sized');
});

test('a scene written with the co-founder in the room names someone who is there when you turned her down', () => {
  const st = hq(); st.flags = { ...(st.flags || {}), priya: 'declined' };
  st.pending = { k: 'event', e: { title: 'Customers ask: will it happen again?', why: 'Why now: test.', lines: [['priya', 'I want two engineers for a quarter.']], text: 'Fix the foundations or chase growth.', c: [{ l: 'Give Priya the quarter', fx: { morale: 8 }, t: 'Priya ships nothing exciting. Nothing breaks either.' }, { l: 'Ship features', fx: { hype: 2 }, t: 'Fine.' }] } };
  const r = E.advance(st, st.ts, 'live').state as any, e = r.pending.e, first = String(r.cast.priya).split(' ')[0];
  const txt = `${e.c[0].l} ${e.c[0].t}`;
  assert.ok(!new RegExp('\\b(Priya|' + first + ')\\b').test(txt), `the choice no longer names her: "${txt}"`);
  assert.ok(txt.includes(String(r.cast.opsl).split(' ')[0]), 'it names your head of operations, who speaks the line on screen');
  assert.deepEqual(e.c[0].fx, { morale: 8 }, 'effects are untouched');
  const with_ = hq(); with_.flags = { ...(with_.flags || {}), priya: 'cofounder' }; with_.pending = clone(st.pending);
  const e2 = (E.advance(with_, with_.ts, 'live').state as any).pending.e;
  assert.ok(new RegExp('\\b' + String(with_.cast.priya).split(' ')[0] + '\\b|\\bPriya\\b').test(e2.c[0].l), 'with her as co-founder the scene is unchanged');
});
