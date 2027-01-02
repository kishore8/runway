// One price on an option (lib/engine/full-price.ts): the label, the line under it, what leaves the bank and the ledger are the
// same amount. Codex's review of 2 January 2027: "Cover the extra cost · ₹29k" took ₹47k.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
import '../lib/engine/content.ts';
import { inOne, withFullPrice } from '../lib/engine/full-price.ts';
import { play } from './sim.ts';
const X = E as any, copy = (v: any) => JSON.parse(JSON.stringify(v));
/** what the ledger took under this name since `from` */
const taken = (s: any, title: string, from: number) => { const l = (Array.isArray(s.led) ? s.led : s.led.rows || s.led.l || s.led.e).slice(from).filter((r: any) => r.t === title); return { n: l.length, sum: -l.reduce((a: number, r: any) => a + r.a, 0) }; };
const size = (s: any) => (s.led.rows || s.led.l || s.led.e).length;

test('a cost in money and a share of the bank are one amount', () => {
  assert.deepEqual(inOne({ cash: -29000, cashPct: -2, hype: 2 }, 927000), { cash: -46960, hype: 2 });
  assert.deepEqual(inOne({ cash: -29000, cashPct: -2 }, 1000), { cash: -29000 }, 'an overdrawn bank is never given money back');
  for (const fx of [{ cash: -5 }, { cashPct: -5 }, { cash: 5, cashPct: -5 }, { fund: 9, cash: -1 }, null]) assert.equal(inOne(fx as any, 100), fx);
});
test('only the option\'s own figure is replaced', () => {
  const m = (n: number) => `₹${Math.round(n / 1000)}k`;
  assert.equal(withFullPrice('Cover it · ₹29k', 29000, 47000, m), 'Cover it · ₹47k');
  assert.equal(withFullPrice('Cover it', 29000, 47000, m), 'Cover it');
  assert.equal(withFullPrice('They owe ₹90k', 29000, 47000, m), 'They owe ₹90k');
});
test('the first crisis: label, preview, debit and ledger agree, in every trade, and after a reload', () => {
  let seen = 0, raised = 0;
  for (const sector of ['qcom', 'coffee', 'saas', 'fintech', 'skincare']) for (let seed = 1; seed <= 3; seed++) for (const rival of [0, 1, 2]) {
    let now = 1_800_000_000_000, s: any;
    try { s = E.newGame({ name: 'A', co: 'B', city: 'Bengaluru', sector, year: 2026, seed: seed * 104729, country: 'in', now } as any).state; } catch { continue; }
    const act = (a: any) => { now += 1500; const r: any = E.act(s, a, now); if (!r.error) s = copy(r.state); return r; };
    act({ type: 'dismiss' }); act({ type: 'area', i: 0 }); act({ type: 'workplace', i: 0 }); act({ type: 'doors' });
    X.bindView(s); const o = X.firstOrderInfo(); if (o) act({ type: 'firstOrder', i: 0, t: String(o.price) });
    for (let g = 0; g < 60 && s.phase === 'garage'; g++) {
      if (s.pending) { act({ type: 'dismiss', t: String(s.pending.k).slice(0, 10) }); if (s.pending && act({ type: 'ev', i: 0 }).error) break; continue; }
      if (s.out) { act({ type: 'next' }); continue; }
      if (s.arcCard?.beat !== 'crisis') { if (act({ type: 'choose', i: s.arcCard?.beat === 'rival' ? rival : 1 }).error && act({ type: 'choose', i: 0 }).error) break; continue; }
      const page = copy(X.publicState(s)); X.bindView(page); const shown = X.choiceLabel(page.arcCard.c[0]), spend = X.choicePreview(page.arcCard.c[0]).spend, title = s.arcCard.title, from = size(s);
      assert.ok(shown.includes(E.money(spend)), `${shown} / ${spend}`);
      if (shown !== s.arcCard.c[0].l) raised++;
      assert.ok(!act({ type: 'choose', i: 0 }).error); const t = taken(s, title, from);
      assert.equal(t.n, 1, 'one line in the ledger'); assert.equal(Math.round(t.sum), spend); assert.equal(s.out.pick, shown); seen++; break;
    }
  }
  assert.ok(seen > 20, String(seen)); assert.ok(raised > 5, String(raised));
});
test('on the campus: the price on the button is what the card takes', () => {
  let seen = 0, raised = 0; const bad: string[] = [], had = new Set<string>();
  for (let k = 0; k < 10; k++) play(3000 + k, k % 2 ? 'risky' : 'diligent', ['qcom', 'd2c', 'coffee', 'saas', 'fintech', 'hardware'][k % 6], 'Bengaluru', 2026, 'in', undefined, { hold: true, site: 0, maxMi: 40, onStep: (s: any) => {
    const e = s.pending?.e, id = k + '|' + s.mi + '|' + e?.title; if (s.phase !== 'hq' || !e?.c || had.has(id)) return; had.add(id);
    for (let i = 0; i < e.c.length; i++) {
      const c = e.c[i]; if (!(c.fx?.cash < 0) || c.odds || !c.l.includes(E.money(-c.fx.cash))) continue;
      const q = copy(s); X.bindView(q); const shown = X.choiceLabel(q.pending.e.c[i]), from = size(q), r: any = E.act(q, { type: 'ev', i } as any, (q.ts || 0) + 10); if (r.error) continue;
      const t = taken(r.state, e.title, from); seen++; if (shown !== c.l) raised++;
      if (!shown.includes(E.money(t.sum))) bad.push(`${e.title}: ${shown}, took ${E.money(t.sum)} in ${t.n}`);
    }
    X.bindView(s);
  } } as any);
  assert.deepEqual(bad, []); assert.ok(seen > 15, String(seen)); assert.ok(raised > 0);
});
