import test from 'node:test';
import assert from 'node:assert/strict';
import { DILEMMAS, dilemmaFor, istDay } from '../lib/game/dilemmas.ts';

test('every dilemma is well formed and ids are unique', () => {
  const ids = new Set<string>();
  for (const d of DILEMMAS) {
    assert.ok(!ids.has(d.id), d.id); ids.add(d.id);
    assert.ok(d.title && d.text.length > 30 && d.note.length > 40, d.id);
    assert.ok(d.c.length >= 2 && d.c.length <= 5, d.id);
  }
  assert.ok(DILEMMAS.length >= 20);
  for (const st of ["start", "grow", "scale", "public"]) assert.ok(DILEMMAS.filter((d) => d.st.includes(st as any)).length >= 5, st);
});

test('everyone gets the same dilemma on the same India-time day, and a new one the next day', () => {
  const t = Date.UTC(2026, 11, 1, 18, 29); // 23:59 IST on 1 Dec
  assert.equal(istDay(t), istDay(Date.UTC(2026, 11, 0, 18, 31))); // 00:01 IST on 1 Dec
  assert.notEqual(istDay(t), istDay(t + 2 * 60_000)); // 00:01 IST on 2 Dec
  assert.equal(dilemmaFor(istDay(t)).id, dilemmaFor(istDay(t)).id);
  assert.notEqual(dilemmaFor(istDay(t)).id, dilemmaFor(istDay(t) + 1).id);
});

test('the dilemma matches the stage: a listed founder never gets a first-hire question', () => {
  for (let day = 20000; day < 20060; day++) {
    assert.ok(dilemmaFor(day, 'public').st.includes('public'));
    assert.ok(dilemmaFor(day, 'start').st.includes('start'));
  }
});
