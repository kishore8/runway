import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

/* Real organisations must not be shown doing things this game made up: removing the player's app, writing to the player,
   offering a deal, charging a stated price. Each entry is a file and the phrases it carried until 25 December 2026.
   A real name is still fine as a comparison ("like: 'Zepto, Blinkit'"), as the place people talk, as a government
   programme stated as fact, and on the real payments screen. */
const src = (f: string) => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const GONE: [string, string[]][] = [
  ['lib/engine/scenarios.ts', ['Play Store', 'Google removed']],
  ['lib/engine/crises.ts', ['Play Store', 'Google Play']],
  ['lib/engine/countries/local.ts', ['Amazon', 'Y Combinator']],
  ['lib/india/data/story-pack.ts', ["from: 'GST department'", "from: 'RBI Ombudsman'"]],
  ['lib/india/data/story-pack-more.ts', ['Headstart', "from: 'GST department'", "from: 'RBI Ombudsman'"]],
];

test('cards and messages do not show a real company or body doing something invented', () => {
  for (const [file, phrases] of GONE) {
    const s = src(file);
    for (const p of phrases) assert.ok(!s.includes(p), `${file} still says "${p}"`);
  }
});

test('supplier and channel options state their terms without naming a real company', () => {
  const s = src('lib/india/data/sectors.ts');
  /* what an option is called and its note are shown with a price beside them; comments and `like:` lines are not options */
  const shown = [...s.matchAll(/\b(?:name|note): '((?:[^'\\]|\\.)*)'/g)].map((m) => m[1]);
  assert.ok(shown.length > 100, 'the options were found');
  for (const real of ['Razorpay', 'AWS', 'Axis Bank', 'Yes Bank', 'Nykaa', 'Amazon', 'Blinkit', 'Zepto', 'Zomato', 'Swiggy'])
    for (const t of shown) assert.ok(!t.includes(real), `an option still names ${real}: "${t}"`);
});

test('the options keep the ids that saved companies refer to', () => {
  const s = src('lib/india/data/sectors.ts');
  for (const id of ['razorpay', 'aws', 'axis', 'yes', 'nykaa', 'qcom', 'apps']) assert.ok(s.includes(`id: '${id}'`), `id '${id}' is still there`);
});
