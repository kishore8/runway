// What was agreed is what the game says was agreed, the next time it comes up.
// The audit of every commitment the game stores (RUNWAY-ROADMAP.md 0.8, docs/decision-audit.md): each is either
// tested here, or named with the test that covers it.
//
//   a contract's price at renewal ............ tests/owed.test.ts (three renewals, a save and reload between each)
//   a promise to an investor at a round ...... tests/every-investor-promise.test.ts (a second round no longer replaces it)
//   a promise at a fortnight's review ........ tests/fortnight-buyer.test.ts (a buyer's visit no longer erases it)
//   a large account's signed price ........... tests/accounts.test.ts ("goes by that price until the term ends")
//   a large account's last renewal ........... here
//   public guidance .......................... here (judged before the next is given)
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (f: string) => readFileSync(new URL('../' + f, import.meta.url), 'utf8');

test('a key customer’s renewal: every outcome where they stay records how they stayed, so the next renewal can say so', () => {
  const src = read('lib/engine/accounts.ts');
  const from = src.indexOf("  if (kind === 'renew') {");
  assert.ok(from > 0);
  const rest = src.slice(from);
  const block = rest.slice(0, rest.indexOf("\n  if (kind === 'want') {"));
  const outcomes = [...block.matchAll(/acct: \{([^}]*)\}/g)].map((m) => m[1]);
  assert.ok(outcomes.length >= 14, 'found the renewal outcomes: ' + outcomes.length);
  for (const o of outcomes)
    assert.ok(
      /\bhow:/.test(o) || /\bleave:/.test(o),
      'an outcome keeps the customer and does not say how: {' + o + ' }',
    );
  // every way of staying has its own sentence at the next renewal
  const ways = new Set(outcomes.flatMap((o) => [...o.matchAll(/'(up|flat|cut|held)'/g)].map((m) => m[1])));
  assert.deepEqual([...ways].sort(), ['cut', 'flat', 'held', 'up']);
  const then = block.slice(block.indexOf('const then ='), block.indexOf('if (good && before)'));
  for (const w of ways)
    assert.match(then, new RegExp('\\b' + w + ": '"), 'no sentence for a customer who stayed by ' + w);
});

test('a key customer’s renewal: what is recorded is what the outcome’s own words say', () => {
  const src = read('lib/engine/accounts.ts');
  const rest = src.slice(src.indexOf("  if (kind === 'renew') {"));
  const block = rest.slice(0, rest.indexOf("\n  if (kind === 'want') {"));
  // each outcome: its record, then the words shown
  const pairs = [...block.matchAll(/acct: \{([^}]*)\}[^\n]*?t: (?:'|`)([^'`]*)/g)].map((m) => ({
    rec: m[1],
    words: m[2],
  }));
  assert.ok(pairs.length >= 12, 'found outcomes with their words: ' + pairs.length);
  for (const { rec, words } of pairs) {
    const how = /how: (?:rise \? )?'(\w+)'/.exec(rec)?.[1];
    if (/old price/.test(words)) assert.equal(how, 'held', words);
    if (/higher price|at your price/.test(words)) assert.equal(how, 'up', words);
    if (/paying less/.test(words)) assert.equal(how, 'cut', words);
    if (/move to the rival/.test(words)) assert.match(rec, /leave: 1/, words);
  }
});

test('public guidance is judged against the figure that was given, before the next figure replaces it', () => {
  const core = read('lib/engine/core.ts');
  const judged = core.indexOf('beat = g >= S.guide'),
    next = core.indexOf('S.guide = Guide.PROMISES[i]');
  assert.ok(judged > 0 && next > judged, 'results read the guidance before new guidance is written');
  assert.equal(
    core.split('S.guide = ').length - 1,
    2,
    'guidance is written in two places only: the listing, and the answer to a quarter’s results',
  );
});
