// What a milestone looks and sounds like (lib/client/milestone-score.ts).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { facts, scene, tune } from '../lib/client/milestone-score.ts';
const esc = (s: any) => String(s).replace(/</g, '&lt;'), read = (p: string) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const engine = ['lib/engine/core.ts', ...readdirSync(new URL('../lib/engine/systems', import.meta.url)).map((f) => 'lib/engine/systems/' + f)].map(read).join('\n');
const kinds = [...new Set([...engine.matchAll(/(?:celebrate|mourn)\(\s*'([a-z]+)'/g)].map((m) => m[1]))];

test('every milestone the game can reach has a tune, and money, a handover, a long aim and a goodbye do not sound alike', () => {
  assert.ok(kinds.length >= 18, kinds.join()); for (const k of kinds) { const t = tune(k); assert.ok(t.length >= 3); for (const [p, d] of t) { assert.ok(p.length && p.every((f) => f > 100 && f < 2200)); assert.ok(d > 0 && d < 1); } assert.ok(t.reduce((n, x) => n + x[1], 0) < 2, k + ' is short'); }
  const four = ['round', 'succ', 'aim', 'left'].map((k) => JSON.stringify(tune(k))); assert.equal(new Set(four).size, 4); assert.ok(new Set(kinds.map((k) => JSON.stringify(tune(k)))).size >= 8);
});
test('the scenes are drawn from the company, and names in them are safe', () => {
  const s = { name: '<b>Asha', gens: [{ name: 'Meera' }], staff: { eng: 3, rep: 1 }, team: 0, mi: 77, b: [{ t: 'hq', lvl: 4 }], abroad: [{ live: 1 }, { live: 0 }] }, f = facts(s);
  assert.deepEqual(f, { people: 4, floors: 4, years: 6, from: 'Meera', to: '<b>Asha', countries: 2 });
  for (const k of ['succ', 'hq', 'tower', 'team', 'abroad', 'global', 'aim', 'pact', 'left']) { const h = scene(k, f, esc); assert.match(h, /<svg/); assert.doesNotMatch(h, /undefined|NaN|<b>/, k); }
  assert.match(scene('succ', f, esc), /Meera, then &lt;b>Asha/); assert.equal((scene('team', f, esc).match(/<circle/g) || []).length, 4); assert.match(scene('abroad', f, esc), /2 countries/); assert.match(scene('aim', f, esc), /6 years/); assert.equal(scene('arr', f, esc), '');
  assert.ok((scene('hq', f, esc).match(/ms-lamp/g) || []).length > (scene('hq', { ...f, floors: 1 }, esc).match(/ms-lamp/g) || []).length, 'a taller company has more windows');
  assert.doesNotThrow(() => facts({})); assert.doesNotMatch(scene('aim', facts({}), esc), /NaN|undefined/);
});
test('the tune plays with the banner, and everything stands still for somebody who asked for that', () => {
  const ui = read('lib/client/game-ui.ts'), css = read('app/monsoon.css'); assert.match(ui, /el\.classList\.add\('on'\);\n  playNotes\(tune\(e\.k\)\)/); assert.match(ui, /e\.t === 'snd' && scored/);
  const at = css.indexOf('/* the scene over a milestone'), part = css.slice(at), open = part.indexOf('@media(prefers-reduced-motion:no-preference)'); assert.ok(part.indexOf('animation:') > open, 'motion only for those who have not turned it off');
});
