// Each building holds the work that is done there (lib/client/rooms.ts): the fortnight at headquarters, the key
// customers in the sales office, the product roadmap in the lab.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ROOMS, roomOf, fortnightRoom } from '../lib/client/rooms.ts';
import * as E from '../lib/engine/core.ts';

test('headquarters holds the fortnight, the sales office the customers, the lab the roadmap', () => {
  assert.equal(roomOf({ t: 'hq', lvl: 1 }), 'fortnight');
  assert.equal(roomOf({ t: 'sales', lvl: 2 }), 'customers');
  assert.equal(roomOf({ t: 'lab', lvl: 1 }), 'roadmap');
  assert.equal(roomOf({ t: 'cafe', lvl: 3 }), null);
});

test('a building still going up holds nothing', () => {
  for (const t of Object.keys(ROOMS)) assert.equal(roomOf({ t, lvl: 0 }), null);
});

test('every room is in a kind of building the game has', () => {
  const kinds = Object.keys((E as any).B);
  for (const t of Object.keys(ROOMS)) assert.ok(kinds.includes(t), t);
});

test('headquarters shows the fortnight’s own strip when there is one, and says what happens there when there is not', () => {
  const open = fortnightRoom('<button data-act="fortnightOpen">Plan</button>');
  assert.match(open, /The founder’s fortnight/);
  assert.match(open, /data-act="fortnightOpen"/);
  assert.doesNotMatch(open, /No fortnight is open/);
  const quiet = fortnightRoom('');
  assert.match(quiet, /No fortnight is open/);
  assert.doesNotMatch(quiet, /data-act/);
});

test('the room says what it is and never what to pick', () => {
  const words = fortnightRoom('') + fortnightRoom('x');
  assert.doesNotMatch(words, /\b(best|recommended|should|safest|smart|wise|right choice|good for|bad for)\b/i);
});

test('the building sheet shows the room, using the screens the game already has', () => {
  const ui = readFileSync(new URL('../lib/client/game-ui.ts', import.meta.url), 'utf8');
  assert.match(ui, /from '\.\/rooms'/);
  /* the room comes after the works panel; other panels of the building (who works here, and so on) may sit between */
  assert.match(ui, /\$\{worksPanel\(b\)\}(?:\$\{\w+\(b\)\})*\$\{roomPanel\(b\)\}/);
  const panel = ui.slice(ui.indexOf('function roomPanel('), ui.indexOf('function servicePanel('));
  assert.match(panel, /fortnightRoom\(fortnightStrip\(fortnightSeen\(\), turfKit\)\)/);
  assert.match(panel, /accountsHTML\(\)/);
  assert.match(panel, /launchHTML\(\)/);
  assert.ok(!/export const ROOMS/.test(ui), 'the table of rooms is not in game-ui.ts');
});
