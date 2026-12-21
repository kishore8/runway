/* ARCHITECTURE.md is the map every contributor reads first. It only helps while it is true, so every file and folder
   it names must exist, and the finder it points to must work on the real code. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { find, sections, BIG } from '../scripts/find.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const doc = fs.readFileSync(path.join(ROOT, 'ARCHITECTURE.md'), 'utf8');
const short: Record<string, string> = { 'core.ts': 'lib/engine/core.ts', 'game-ui.ts': 'lib/client/game-ui.ts', 'state.ts': 'lib/engine/state.ts' };

test('every file and folder the architecture page names exists', () => {
  const named = [...doc.matchAll(/`([^`\s]+)`/g)].map(m => m[1])
    .filter(t => /^(app|lib|tests|scripts|supabase|docs)\//.test(t) || /^[\w.-]+\.(ts|tsx|md|css|json)$/.test(t));
  assert.ok(named.length > 40, 'the page should name the real files');
  const missing = [...new Set(named)].filter(t => !fs.existsSync(path.join(ROOT, short[t] || t)));
  assert.deepEqual(missing, []);
});

test('every section of the big files the page sends a reader to is a real section', () => {
  const titles = BIG.flatMap(f => sections(fs.readFileSync(path.join(ROOT, f), 'utf8')).map(s => s.title));
  const asked = [...doc.matchAll(/sections? ((?:"[^"]+"(?:,? and | to |, )?)+)/g)].flatMap(m => [...m[1].matchAll(/"([^"]+)"/g)].map(q => q[1]));
  assert.ok(asked.length >= 8, 'the page should name sections');
  const missing = asked.filter(a => !titles.some(t => t.startsWith(a)));
  assert.deepEqual(missing, []);
});

test('the names the page uses as landmarks are still defined', () => {
  for (const [name, file] of [['act', 'lib/engine/core.ts'], ['advance', 'lib/engine/core.ts'], ['tick', 'lib/engine/core.ts'], ['ACTIONS', 'lib/engine/core.ts'],
    ['render', 'lib/client/game-ui.ts'], ['renderModal', 'lib/client/game-ui.ts'], ['setHTML', 'lib/client/game-ui.ts'], ['send', 'lib/client/game-ui.ts'],
    ['QOK', 'lib/client/game-ui.ts'], ['init3D', 'lib/client/game-ui.ts'], ['sync3D', 'lib/client/game-ui.ts'],
    ['loadActive', 'lib/game/store.ts'], ['saveGame', 'lib/game/store.ts'], ['resolveAi', 'lib/game/store.ts'], ['SCALE_DRAG', 'lib/engine/state.ts'], ['SHOCK_P', 'lib/engine/state.ts'], ['S', 'lib/engine/state.ts'], ['setScaleDrag', 'lib/engine/core.ts']]) {
    const defs = find(name, { def: true }).filter((h: any) => h.file === file);
    assert.ok(defs.length >= 1, `${name} should be defined in ${file}`);
  }
});

test('the finder reads the long lines: a use deep inside one comes back as a short excerpt with its function', () => {
  const hits = find('hireCost');
  assert.ok(hits[0].def && hits[0].file === 'lib/engine/core.ts', 'definitions come first');
  assert.ok(hits.every((h: any) => h.text.length < 260), 'excerpts stay short');
  assert.ok(hits.some((h: any) => h.file === 'lib/client/game-ui.ts' && h.fn && h.section));
  assert.deepEqual(find('noSuchName' + 'Anywhere_zz'), []);
});
