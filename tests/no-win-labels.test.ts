// No option says whether it wins or loses the game before it is chosen (docs/hard-choices.md; found by Codex's review
// on 30 December 2026: "Winning sale", "(a win: a company built to last)", "(not a win: …)", "Retiring now counts as a
// win"). A card gives the record: the profit, the queue, what the founder's stake is worth. The founder judges.
// And the simulator's founders judge the same way: from the company's figures, never from a label or the engine's verdict.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as E from '../lib/engine/core.ts';
import * as State from '../lib/engine/state.ts';

const src = (p: string) => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const VERDICT = /Winning sale|\(a win\b|\(not a win\b|not a win:|a win:|win target|counts as a win|without a win|rule out a win|Step back anyway/;

test('no screen or card in the source carries a win or loss verdict', () => {
  const dirs = ['lib/engine/', 'lib/engine/systems/', 'lib/engine/mind/', 'lib/client/'];
  const found: string[] = [];
  for (const d of dirs)
    for (const f of fs.readdirSync(new URL('../' + d, import.meta.url)).filter((x) => x.endsWith('.ts')))
      src(d + f).split('\n').forEach((line, i) => {
        // comments may explain the rule; text a player reads may not break it
        if (VERDICT.test(line) && !/^\s*(\/\/|\/\*|\*)/.test(line)) found.push(`${d}${f}:${i + 1} ${line.trim().slice(0, 100)}`);
      });
  assert.deepEqual(found, []);
});

const T0 = 1800000000000;
function company(months: { rev: number; net: number }[]) {
  const s: any = E.newGame({ name: 'K', co: 'Roast', sector: 'coffee', city: 'Hyderabad', year: 2026, seed: 7, now: T0, country: 'in', demo: true, lvl: 3 } as any).state;
  s.pending = null;
  s.mi = 150;
  s.longAt = 150;
  s.fin = { ...(s.fin || {}), months };
  // the card the game raises every two years once a company is twelve years old
  E.bindView(s);
  (E as any)._test.longStep();
  // the card is held beside the state until the action that raised it returns
  return { s, card: State.M as any };
}
const good = Array.from({ length: 12 }, () => ({ rev: 1000000, net: 200000 })), poor = Array.from({ length: 12 }, (_, i) => ({ rev: 1000000, net: i % 2 ? 50000 : -80000 }));

test('the card that offers a handover reads the same whether or not it would win, apart from the record itself', () => {
  const a = company(good).card, b = company(poor).card;
  assert.ok(a?.e && b?.e, 'the card came up for both companies');
  for (const m of [a, b]) {
    assert.deepEqual(m.e.c.map((c: any) => c.l), ['Hand it to a CEO and step back', 'Keep building']);
    assert.doesNotMatch(m.e.text + ' ' + m.e.c.map((c: any) => c.l).join(' '), /\bwin\b|winning|clean handover|built to last|not yet|short of/i);
  }
  // what differs is the record, stated as figures
  assert.match(a.e.text, /12 of the last twelve months made a profit, and the year’s profit was 20% of revenue\.|12 of the last twelve months made a profit, and the year's profit was 20% of revenue\./);
  assert.match(b.e.text, /6 of the last twelve months made a profit/);
  assert.match(a.e.text, /your own stake is worth/);
});

test('a profitable handover is still a win, and one without the record is still not', () => {
  // the rule itself is unchanged: only the label that announced it is gone (tests/built-to-last.test.ts has the rule)
  const { s } = company(good);
  s.pending = null;
  E.bindView(s);
  const facts = (E as any).handoverFacts() as string;
  assert.match(facts, /made a profit/);
  assert.doesNotMatch(facts, /\bwin\b/i);
  assert.equal(typeof (E as any).retirementPreview().win, 'boolean', 'the engine still knows; it no longer says so before the choice');
});

test('the simulator’s founders read the company, not the answer', () => {
  const sim = src('tests/sim.ts'), rates = src('tests/win-rates.ts');
  assert.doesNotMatch(sim, /retirementPreview\(\)|oddsNow\(|oddsWord\(/, 'the engine is not asked how a gamble or a retirement would go');
  assert.match(sim, /function FUNDAMENTALS/);
  // the skilled player's handover rule reads the accounts and never an option's label
  const rule = rates.slice(rates.indexOf('const builtToLast'), rates.indexOf('const seen ='));
  assert.match(rule, /listingRecord/);
  assert.doesNotMatch(rule, /\.l\b|test\(String/);
});
