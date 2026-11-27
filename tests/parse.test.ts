import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, readdirSync, mkdtempSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createRequire } from 'node:module';
const ts = createRequire(import.meta.url)('typescript');

/* The game files skip type checking, so a name declared twice only shows up when the production
   build parses them. This parses every file the same way, so the mistake fails here first. */
test('client and engine files parse as modules (no duplicate declarations)', () => {
  const dir = mkdtempSync(join(tmpdir(), 'parse-'));
  const files = ['lib/client', 'lib/engine', 'lib/engine/countries'].flatMap((d) => readdirSync(d).filter((f) => f.endsWith('.ts')).map((f) => join(d, f)));
  for (const f of files) {
    const out = join(dir, f.replace(/[\/]/g, '_') + '.mjs');
    writeFileSync(out, ts.transpileModule(readFileSync(f, 'utf8'), { compilerOptions: { target: 99, module: 99 } }).outputText);
    try { execFileSync(process.execPath, ['--check', out], { stdio: 'pipe' }); }
    catch (e: any) { assert.fail(`${f} does not parse: ${String(e.stderr).split('\n').slice(0, 5).join(' ')}`); }
  }
});
