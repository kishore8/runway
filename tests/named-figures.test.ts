// The figures on the campus are the company's people (lib/client/named-figures.ts): each named person is one of the
// figures of their own job, wears a name tag, and those with standing work come first and walk to where it is.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cast, castKey, look, tagName, TAGS, TAGS_LOW } from '../lib/client/named-figures.ts';

const PPL = [
  { id: 'p1', n: 'Uma Reddy', role: 'ops' },
  { id: 'p2', n: 'Ravi Menon', role: 'eng' },
  { id: 'p3', n: 'Meena Iyer', role: 'ops' },
  { id: 'p4', n: 'Kiran Rao', role: 'rep' },
  { id: 'p5', n: 'Gone Person', role: 'eng', gone: 1 },
];
const ROLES = ['founder', 'eng', 'eng', 'eng', 'ops', 'ops', 'rep', 'visitor', 'visitor'];

test('each named person is one figure of their own job, and the rest of the crowd stays a crowd', () => {
  const c = cast(PPL, ROLES);
  assert.equal(c.length, ROLES.length);
  assert.deepEqual(c.map((f) => f && f.id), [null, 'p2', null, null, 'p1', 'p3', 'p4', null, null]);
  assert.deepEqual(c[1], { id: 'p2', name: 'Ravi', standing: false, plot: null });
  assert.equal(c.filter(Boolean).length, 4, 'someone who has left is not on the street');
  for (const [i, f] of c.entries()) if (f) assert.equal(ROLES[i], PPL.find((p) => p.id === f.id)!.role);
});
test('nobody is two figures, and two people of one job are two figures', () => {
  const ids = cast(PPL, ROLES).filter(Boolean).map((f) => f!.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.deepEqual(cast([PPL[0], PPL[2]], ['ops']).map((f) => f && f.id), ['p1'], 'with one figure of the job, one of them is shown');
});
test('someone with standing work is placed first, has an amber tag, and is sent to where the work is', () => {
  const c = cast(PPL, ['founder', 'ops', 'eng'], { p3: { plot: 299 } });
  assert.deepEqual(c[1], { id: 'p3', name: 'Meena', standing: true, plot: 299 }, 'Meena, in charge of the works, takes the one operations figure ahead of Uma');
  assert.deepEqual(c[2], { id: 'p2', name: 'Ravi', standing: false, plot: null });
  assert.deepEqual(cast(PPL, ROLES, { p4: {} })[6], { id: 'p4', name: 'Kiran', standing: true, plot: null }, 'standing work with no building of its own');
});
test('there is a limit to the tags, lower on a phone, and standing work is kept within it', () => {
  const many = Array.from({ length: 12 }, (_, i) => ({ id: 'q' + i, n: 'Person' + i + ' X', role: 'eng' })), roles = Array(14).fill('eng');
  assert.equal(cast(many, roles).filter(Boolean).length, TAGS);
  assert.equal(cast(many, roles, {}, TAGS_LOW).filter(Boolean).length, TAGS_LOW);
  const c = cast(many, roles, { q11: { plot: 3 } }, TAGS_LOW);
  assert.ok(c.some((f) => f && f.id === 'q11'), 'the last in the list, but with standing work');
});
test('a company with no named people, or a crowd with none of their jobs, shows no tags', () => {
  assert.deepEqual(cast(undefined, ROLES).filter(Boolean), []); assert.deepEqual(cast([], ROLES).filter(Boolean), []);
  assert.deepEqual(cast(PPL, ['founder', 'visitor']).filter(Boolean), []);
  assert.deepEqual(cast([{ id: 'c', n: 'Dev', role: 'cofounder' }], ROLES).filter(Boolean), [], 'the co-founder has no figure among the staff');
});
test('the tag is the first name, cut if very long; the look and the key are the same every time', () => {
  assert.equal(tagName('Uma Reddy'), 'Uma'); assert.equal(tagName('  Venkataramanan  Iyer'), 'Venkatara…'); assert.equal(tagName(''), '');
  assert.equal(look('Uma Reddy'), look('Uma Reddy')); assert.notEqual(look('Uma Reddy'), look('Ravi Menon')); assert.ok(Number.isInteger(look('x')) && look('x') >= 0);
  const a = cast(PPL, ROLES), b = cast(PPL, ROLES, { p1: { plot: 299 } });
  assert.equal(castKey(a), castKey(cast(PPL, ROLES))); assert.notEqual(castKey(a), castKey(b), 'putting someone in charge redraws the figures');
  assert.notEqual(castKey(b), castKey(cast(PPL, ROLES, { p1: { plot: 275 } })), 'and so does the work moving to another building');
});
test('the campus uses it: tags on the named figures, and standing work decides where they walk', () => {
  const ui = readFileSync(new URL('../lib/client/game-ui.ts', import.meta.url), 'utf8');
  assert.match(ui, /import \{ cast as castFigures, castKey, look, TAGS, TAGS_LOW \} from '\.\/named-figures';/);
  assert.match(ui, /const who = castFigures\(namedIn\(S, vcity\(\)\), ro, standingNow\(\), LOWQ \? TAGS_LOW : TAGS\)/);
  assert.match(ui, /ro\.join\(','\) \+ '\|' \+ castKey\(who\)/);
  assert.match(ui, /const goal = plotGoal\(u\.plot\) \|\| workplace\(u\.role\);/);
});
