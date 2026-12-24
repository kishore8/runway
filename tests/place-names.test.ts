// A building is called by a place: "RBI Compliance" is the "RBI Compliance Office" (lib/engine/place-names.ts).
import test from 'node:test';
import assert from 'node:assert/strict';
import '../lib/engine/content.ts';
import * as E0 from '../lib/engine/core.ts';
import { place, LIMIT } from '../lib/engine/place-names.ts';
import { KITS } from '../lib/engine/kits.ts';
const E = E0 as any;

test('a name that is a department gets the word for the place', () => {
  assert.equal(place('shield', 'RBI Compliance'), 'RBI Compliance Office');
  assert.equal(place('sales', 'Merchant Onboarding'), 'Merchant Onboarding Office');
  assert.equal(place('hub', 'Customer Care'), 'Customer Care Centre');
  assert.equal(place('ai', 'Fraud and Credit AI'), 'Fraud and Credit AI Lab');
  assert.equal(place('acad', 'Rider Training'), 'Rider Training Centre');
  assert.equal(place('mkt', 'Growth Team'), 'Growth Office', 'a team works in an office');
  assert.equal(place('sales', 'Field Sales Force'), 'Field Sales Office');
  assert.equal(place('sales', 'Boutiques and Malls'), 'Boutiques and Malls Sales Office', 'a list of buyers says it sells');
  assert.equal(place('hub', 'Customer Success (US hours)'), 'Customer Success Centre (US hours)', 'a note in brackets stays last');
});

test('a name that is already a place, and a capacity building, are left alone', () => {
  for (const [t, n] of [['lab', 'Payments Lab'], ['shield', 'Compliance Desk'], ['hub', 'Rider Hub and Battery Swap'], ['sales', 'US Sales Desk'], ['lab', 'Design Studio'], ['acad', 'Barista Academy'], ['shield', 'Legal Cell'], ['mkt', 'Marketing Tower'], ['hub', 'Farmer Helpline']])
    assert.equal(place(t, n), n);
  assert.equal(place('farm', 'Payment Infrastructure'), 'Payment Infrastructure');
  assert.equal(place('wh', 'Estate Partners'), 'Estate Partners');
  assert.equal(place('hq', 'Headquarters'), 'Headquarters');
});

test('across every business kit: names stay short, keep the kit name inside them, and the game uses them', () => {
  let changed = 0, total = 0;
  const walk = (b: any) => {
    for (const t of Object.keys(b || {})) {
      const n = b[t].n, o = place(t, n);
      total++;
      assert.ok(o.length <= Math.max(LIMIT, n.length), `${o} is not longer than a label can hold`);
      if (o === n) continue;
      changed++;
      assert.ok(/ (Office|Centre|Lab)( \(.*\))?$/.test(o), `${o} ends in a place`);
      assert.ok(o.startsWith(n.replace(/\s*\(.*\)$/, '').replace(/ (Team|Force)$/, '')), `${o} still starts with "${n}"`);
      assert.ok(!/(Office|Centre|Lab) (Office|Centre|Lab)/.test(o), `${o} does not say the place twice`);
    }
  };
  for (const k of Object.values(KITS) as any[]) { walk(k.b); for (const c of Object.values(k.c || {}) as any[]) walk(c.b); }
  assert.ok(changed > 150 && changed < total, `${changed} of ${total} names changed`);
  const s = E.newGame({ name: 'A', co: 'B', city: 'Bengaluru', sector: 'upi', year: 2026, seed: 11, now: 1_800_000_000_000 }).state;
  E.bindView(s);
  assert.equal(E.bname('shield'), 'RBI Compliance Office');
  assert.equal(E.bname('sales'), 'Merchant Onboarding Office');
  assert.equal(E.bname('lab'), 'Payments Lab');
});
