// No screen says what an option is good or bad for before it is chosen (docs/hard-choices.md; the owner's decision,
// 30 December 2026). Every screen file is read for the labels and marks that used to carry it. The fortnight page is
// also drawn and read in tests/fortnight-no-hints.test.ts, and the cards' terms are checked in tests/stakes.test.ts.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const DIR = new URL('../lib/client/', import.meta.url);
// stakes.ts holds the words for both sides, for results and for the tests; no screen may put them before a choice
const SCREENS = fs.readdirSync(DIR).filter((f) => f.endsWith('.ts') && f !== 'stakes.ts');
const read = (f: string) => fs.readFileSync(new URL(f, DIR), 'utf8');

/** A label, a mark or a button that leans. Each is something that was once on a screen. */
const LEANS: [RegExp, string][] = [
  [/>\s*For\s*<|>\s*Against\s*</, 'a For or Against label'],
  [/>\s*(Pros?|Cons?|Upside|Downside)\s*</, 'a pros or cons label'],
  [/>\s*If it works\s*<|>\s*If not\s*</, 'an "If it works" label'],
  [/fn-for|fn-against|fn-sides|pv-side|pv-for|pv-against/, 'the marks that coloured the two sides'],
  [/· (hard|easy|good|bad|tough|kind) (on|for) /i, 'a button that says how the option will go'],
  [/\b(pro|con)\.map\(|\.pro\.map\(|\.con\.map\(|\.pro\.join\(|\.con\.join\(/, 'a list of pros or cons being drawn'],
];

test('there are screens to read, and the one that draws the fortnight is among them', () => {
  assert.ok(SCREENS.length >= 8, String(SCREENS.length));
  for (const f of ['game-ui.ts', 'fortnight-screen.ts', 'turf-screens.ts', 'race-screen.ts', 'choice-terms.ts']) assert.ok(SCREENS.includes(f), f);
});

test('no screen file draws For, Against, pros, cons or a leaning button', () => {
  const found: string[] = [];
  for (const f of SCREENS) {
    const lines = read(f).split('\n');
    for (const [re, what] of LEANS) lines.forEach((line, i) => re.test(line) && found.push(`${f}:${i + 1} ${what}: ${line.trim().slice(0, 90)}`));
  }
  assert.deepEqual(found, []);
});

test('no stylesheet keeps colours for the two sides', () => {
  const app = new URL('../app/', import.meta.url);
  const found = fs.readdirSync(app).filter((f) => f.endsWith('.css')).filter((f) => /\.fn-for|\.fn-against|\.pv-for|\.pv-against/.test(fs.readFileSync(new URL(f, app), 'utf8')));
  assert.deepEqual(found, []);
});

test('the three places that still leaned on 30 December 2026 say only what they are and what they cost', () => {
  const ui = read('game-ui.ts');
  for (const t of ['hard on your morale', 'learns from it', 'more customers move over and the buzz is yours', 'the merger tires the team']) assert.ok(!ui.includes(t), t);
  assert.match(ui, />Lead it yourself<\/button>/);
  assert.match(ui, /If their board says no, the bankers still charge \$\{money\(b\.fee\)\}\. One offer a year\./);
});

test('the rule is written where the next person will read it', () => {
  const agents = fs.readFileSync(new URL('../AGENTS.md', import.meta.url), 'utf8'), doc = fs.readFileSync(new URL('../docs/hard-choices.md', import.meta.url), 'utf8');
  assert.ok(!/every option shows its pros and cons/i.test(agents + doc));
  assert.match(agents, /never pros and cons/);
  assert.match(doc, /## No option shows pros and cons/);
});
