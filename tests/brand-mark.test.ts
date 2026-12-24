// One logo everywhere: the two slanted bars in lib/brand-mark.ts.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { MARK_PATH, MARK_COLOR, MARK_VIEW, markSVG } from '../lib/brand-mark.ts';

const read = (p: string) => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8');

test('the mark is two slanted bars of the same shape', () => {
  const bars = MARK_PATH.split('M').filter(Boolean);
  assert.equal(bars.length, 2);
  const nums = bars.map((b) => b.match(/-?\d+(\.\d+)?/g)!.map(Number));
  // each bar: bottom-left x,y, width, top-right x,y, top-left x; the second is the first moved sideways
  const shift = nums[1][0] - nums[0][0];
  assert.ok(shift > 0);
  assert.deepEqual(nums[1].map((v, i) => (i === 0 || i === 3 || i === 5 ? v - shift : v)), nums[0]);
  assert.ok(nums[0][3] > nums[0][0], 'the bars lean to the right');
  assert.match(markSVG(), new RegExp(`viewBox="${MARK_VIEW}"`));
});

test('the app icon is the same drawing', () => {
  const icon = read('app/icon.svg');
  assert.ok(icon.includes(`d="${MARK_PATH}"`), 'app/icon.svg carries MARK_PATH');
  assert.ok(icon.includes(MARK_COLOR));
});

test('every place that shows the brand uses the mark, and nothing draws its own', () => {
  for (const f of ['app/site-header.tsx', 'app/play/page.tsx', 'app/error.tsx', 'app/login/page.tsx']) assert.match(read(f), /<BrandMark \/>/, f);
  const ui = read('lib/client/game-ui.ts');
  assert.match(ui, /<span class="logo">\$\{markSVG\(\)\}Runway<\/span>/, 'the top bar in the game');
  assert.match(ui, /<div class="in-brand"><h1>\$\{markSVG\(\)\}Runway<\/h1>/, 'the start screen');
  assert.equal((ui.match(/<b>\$\{markSVG\(\)\}Runway<\/b>/g) || []).length, 2, 'both loading covers');
  assert.ok(!/<b>Runway<\/b>|<h1>Runway<\/h1>|class="logo">Runway/.test(ui), 'no bare wordmark is left in the game');
  for (const css of ['app/globals.css', 'app/monsoon.css', 'app/theme-v4.css'])
    assert.ok(!/(site-logo|\.bar \.logo|in-brand h1)::before/.test(read(css)), css + ' no longer fakes the mark with a box');
});
