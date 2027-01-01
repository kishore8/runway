// An option never calls itself the right answer. "Comply properly" beside "Do the minimum" is not a decision: the words
// have already chosen. The option says what it takes instead: a month of new work, two people, the orders of one evening.
// (The owner, 1 January 2027. tests/dominance.test.ts compares the numbers; this reads the words.)
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { OPS_PROBLEMS } from '../lib/engine/ops.ts';

const files = (d: string): string[] => fs.readdirSync(d, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? files(path.join(d, f.name)) : f.name.endsWith('.ts') ? [path.join(d, f.name)] : []));
const LOADED = /\b(properly|comply|the right way|do it right|by the book|root cause|do the minimum)\b/i;

test('no option is named as the right thing to do, or as the lazy one', () => {
  const bad: string[] = [];
  for (const f of files('lib/engine')) for (const m of fs.readFileSync(f, 'utf8').matchAll(/\bl:\s*(['"`])((?:\\.|(?!\1).)*)\1/gs)) if (LOADED.test(m[2])) bad.push(`${f}: ${m[2]}`);
  assert.deepEqual(bad, []);
});

test('in the small daily problems every answer gives something and takes something', () => {
  const x = { o: { thing: 'delivery', unit: 'order', units: 'orders', crew: 'riders', site: 'store' } };
  const sum = (c: any, up: boolean) => [...Object.entries(c.fx || {}).map(([, v]) => Number(v)), c.ops || 0, -(c.opsPct || 0)].some((v) => (up ? v > 0 : v < 0));
  for (const make of OPS_PROBLEMS.minor as any[]) {
    const card = make(x);
    for (const c of card.c) assert.ok(sum(c, true) && sum(c, false), `${card.title}: ${c.l}`);
  }
});
