import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
import { ORIGINS, ORIGIN_KEYS, originFor } from '../lib/engine/origins.ts';

const T0 = Date.UTC(2026, 11, 4, 5, 0);
const start = (origin: string, country = 'in', extra: any = {}) =>
  E.newGame({ name: 'A', co: 'Kite', city: country === 'in' ? 'Pune' : undefined, sector: 'saas', year: 2026, seed: 7, now: T0, country, origin, ...extra } as any).state as any;
const allText = (s: any) => JSON.stringify(s.pending || {}) + JSON.stringify(s.sceneQ || []);

test('every background is complete', () => {
  assert.equal(ORIGIN_KEYS.length, 6);
  for (const k of ORIGIN_KEYS) {
    const o: any = (ORIGINS as any)[k];
    for (const f of ['n', 'd', 'ch1', 'story', 'pitch', 'year1', 'winter', 'mom']) assert.ok(o[f] && String(o[f]).length > 3, `${k}.${f}`);
    const lines = o.scene({ co: 'Kite', city: 'Pune', prevCo: 'Old Co' });
    assert.ok(lines.length >= 4 && lines.some((l: any) => l[0] === 'priya'), `${k}: the co-founder is introduced`);
  }
});

test('the opening chapter follows the background: only the laid-off founder gets the pink slip', () => {
  for (const k of ORIGIN_KEYS) {
    const s = start(k);
    const t = allText(s);
    assert.equal(s.origin, k);
    assert.ok(t.includes((ORIGINS as any)[k].ch1), `${k}: chapter 1 is "${(ORIGINS as any)[k].ch1}"`);
    if (k !== 'laidoff') assert.ok(!/restructuring|pink slip|Pink Slip/i.test(t), `${k}: no layoff scene`);
  }
});

test('backgrounds change the starting position', () => {
  const laid = start('laidoff'), heir = start('heir'), student = start('student');
  assert.ok(heir.cash > laid.cash && student.cash < laid.cash, 'family money vs a student budget');
  assert.equal(heir.led.u || 0, 0, 'starting money is in the books');
});

test('a second-time founder\'s story names their first company; outside India "coming home" becomes "moved here"', () => {
  const s = start('serial', 'in', { prevCo: 'Chaiwala Labs' });
  assert.ok(allText(s).includes('Chaiwala Labs'));
  assert.notEqual(originFor('returnee', 'us').ch1, originFor('returnee', 'in').ch1);
});

test('a bad background falls back safely', () => {
  assert.equal(start('astronaut').origin, 'laidoff');
});
