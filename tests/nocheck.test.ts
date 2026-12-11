// Most of the engine still skips the type checker (`// @ts-nocheck`). The count may only go down:
// new files are typed, and old ones lose the comment one at a time. Lower MAX when you remove one.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const MAX = 21;

test(`no more than ${MAX} source files skip the type checker`, () => {
  const root = new URL('..', import.meta.url).pathname;
  const found: string[] = [];
  const walk = (d: string) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) { if (!['node_modules', '.next', '.git'].includes(e.name)) walk(p); }
      else if (/\.tsx?$/.test(e.name) && /^\s*\/\/\s*@ts-nocheck/.test(fs.readFileSync(p, 'utf8').slice(0, 200))) found.push(path.relative(root, p));
    }
  };
  for (const d of ['lib', 'app']) walk(path.join(root, d));
  assert.ok(found.length <= MAX, `${found.length} files use @ts-nocheck (limit ${MAX}). New code must be typed:\n${found.join('\n')}`);
});
