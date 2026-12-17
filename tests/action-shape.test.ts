// Every field the game sends with an action must be one the server's shape check allows,
// or every such action fails with "invalid action".
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

test('the client only sends action fields the server accepts', () => {
  // the shape check lives in its own module, shared by the action route
  const route = fs.readFileSync(new URL('../lib/game/action-schema.ts', import.meta.url), 'utf8');
  const body = route.slice(route.indexOf('const Action = z'), route.indexOf('.strict()'));
  const allowed = new Set([...body.matchAll(/^\s{4}([a-zA-Z]+):/gm)].map((m) => m[1]));
  const ui = fs.readFileSync(new URL('../lib/client/game-ui.ts', import.meta.url), 'utf8');
  const sent = new Set<string>();
  for (const m of ui.matchAll(/send\(\{type:'[a-zA-Z]+'([^}]*)\}/g)) {
    for (const part of m[1].split(',').map((x) => x.trim()).filter(Boolean)) {
      if (part.startsWith('...')) continue; // spreads carry fields checked where they are built
      const k = part.split(':')[0].trim();
      if (/^[a-zA-Z]+$/.test(k)) sent.add(k);
    }
  }
  const missing = [...sent].filter((k) => !allowed.has(k));
  assert.deepEqual(missing, [], `fields the server would reject: ${missing.join(', ')}`);
});
