// First-hire and first-building stories match the business, not just its mechanical type.
import test from 'node:test';
import assert from 'node:assert/strict';
import { play } from './sim.ts';
import { FIRSTS, FIRSTS_BY_SECTOR, buildIt } from '../lib/engine/business.ts';

test('food delivery tells delivery stories when it first hires and builds, not packaged-food ones', () => {
  const texts = new Set<string>();
  play(347, 'diligent', 'food', 'Lagos', 2026, 'ng', undefined, { origin: 'laidoff', onStep: (s: any) => {
    for (const m of s.inbox || []) if (m.from === 'Your team') texts.add(String(m.text));
  } } as any);
  const packaged = [...Object.values(FIRSTS.food.r), ...Object.values(FIRSTS.food.b)];
  const own = [...Object.values(FIRSTS_BY_SECTOR.food.r), ...Object.values(FIRSTS_BY_SECTOR.food.b)];
  assert.ok([...texts].some((t) => own.includes(t)), 'a delivery first-story was told');
  for (const t of packaged) assert.ok(!texts.has(t as string), `packaged-food story leaked: ${t}`);
  for (const t of own) assert.ok(!/shelf life|corner shop|label/i.test(t as string), t as string);
});

test('a first-building story names the building as the sector calls it', () => {
  const seen: { title: string; text: string }[] = [];
  play(348, 'diligent', 'skincare', 'one-north', 2026, 'sg', undefined, { origin: 'returnee', onStep: (s: any) => {
    for (const m of s.inbox || []) if (m.from === 'Your team' && / opens$/.test(m.title || '')) seen.push({ title: m.title, text: String(m.text) });
  } } as any);
  const lab = seen.find((m) => m.title === 'Formulation Lab opens');
  assert.ok(lab, 'the Formulation Lab opened');
  assert.match(lab!.text, /^The Formulation Lab opens\./);
  for (const m of seen) assert.ok(!/Design Studio|Your own Factory/.test(m.text), `${m.title}: ${m.text}`);
});

test('an agritech company reads like a farm business, not a restaurant', () => {
  // it borrows the food mechanics; before, it ran a "kitchen", hired a "food technologist", lost its "head chef" and launched "a new menu"
  const texts: string[] = [];
  const add = (...xs: any[]) => { for (const x of xs) if (x) texts.push(String(x)); };
  play(349, 'diligent', 'agri', 'Ibadan', 2026, 'ng', undefined, { origin: 'heir', onStep: (s: any) => {
    for (const m of (s.inbox || []).slice(0, 4)) add(m.title, m.text, ...(m.c || []).map((c: any) => c.l));
    const p = s.pending; if (p?.k === 'event') add(p.e.title, p.e.text, ...(p.e.lines || []).map((l: any) => l[1]), ...p.e.c.map((c: any) => c.l));
  } } as any);
  assert.ok(texts.length > 100, `read ${texts.length} texts`);
  const bad = [...new Set(texts.filter((t) => /kitchen|\bchef\b|\bmenu\b|\bmeals?\b|recipe|food technologist|production manager|corner shops/i.test(t)))];
  assert.deepEqual(bad, []);
});

test('building names read right inside a sentence', () => {
  assert.equal(buildIt('Dev Lab'), 'Build a Dev Lab');
  assert.equal(buildIt('Agronomy Lab'), 'Build an Agronomy Lab');
  assert.equal(buildIt('Standards and Import'), 'Set up Standards and Import');
  assert.equal(buildIt('Standards and Import Office'), 'Build a Standards and Import Office');
  const texts: string[] = [];
  const read = (s: any) => { for (const m of (s.inbox || []).slice(0, 4)) texts.push(`${m.title}. ${m.text}`); };
  play(3501, 'diligent', 'regtech', 'Jurong', 2026, 'sg', undefined, { origin: 'returnee', onStep: read } as any);
  play(350, 'diligent', 'solar', 'Ibadan', 2026, 'ng', undefined, { origin: 'serial', onStep: read } as any);
  // before: "The Engineering opens.", "The Cloud Infrastructure goes live.", "Build a Standards and Import"
  // since buildings are named as places (place-names.ts), "The Engineering Lab opens." and "Build a Standards and Import Office" are right
  const bad = texts.filter((t) => /\bThe (Engineering|Cloud Infrastructure|Standards and Import|Design and Engineering) (opens|goes|is)\b|\b(Build|build) an? [A-Z][\w ]* and (?![\w ]*\b(Office|Centre|Lab)\b)|drop test|Retailers can finally stock/.test(t));
  assert.deepEqual([...new Set(bad)], []);
  assert.ok(texts.some((t) => Object.values(FIRSTS_BY_SECTOR.solar.r).some((x) => t.includes(x as string))), 'solar tells its own stories');
});
