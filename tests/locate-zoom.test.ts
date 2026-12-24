// "Show in city" brings the camera down to the building; it never pushes a closer camera back out.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { locateDist, LOCATE_ZOOM } from '../lib/client/locate-zoom.ts';

test('from the whole-campus view the camera comes down close to the building', () => {
  assert.equal(locateDist(77, 77), 77 * LOCATE_ZOOM);
  assert.ok(locateDist(93, 77) < 40);
});
test('a camera that is already closer stays where the player put it', () => {
  assert.equal(locateDist(12, 77), 12);
});
test('nothing to go on leaves the camera alone', () => {
  assert.equal(locateDist(50, 0), 50);
  assert.equal(locateDist(0, 80), 80 * LOCATE_ZOOM);
});
test('the Buildings list uses it', () => {
  const ui = readFileSync(new URL('../lib/client/game-ui.ts', import.meta.url), 'utf8');
  const at = ui.indexOf('  locate: (v: any) => {');
  assert.ok(at > 0 && ui.slice(at, at + 500).includes('locateDist('), 'locate should set the camera distance with locateDist');
});
