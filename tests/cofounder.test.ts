// The co-founder can be a woman (default) or a man, chosen at setup. A man gets a man's name and he/him/his in his lines;
// other women in the story keep their own pronouns.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
import { maleLines, theyLines } from '../lib/engine/cofounder.ts';
const start = (cofG: string) => (E as any).newGame({ name: 'Arjun', co: 'PalBhar', city: 'Bengaluru', sector: 'qcom', year: 2026, seed: 7, now: 1e12, cofG }).state;
test('a woman co-founder is the default and reads as she/her', () => {
  const s = start('f'); E.bindView(s); const c: any = E.cardById(s.card);
  const t = E.nm(c.text + ' ' + c.c.map((x: any) => x.l).join(' '));
  assert.equal(s.cofG, 'f'); assert.match(t, /She wants in/); assert.match(t, /Bring her on/);
});
test('a man co-founder gets a different name and he/him in his lines', () => {
  const f = start('f'), m = start('m');
  assert.equal(m.cofG, 'm');
  assert.notEqual(E.castName(m, 'priya'), E.castName(f, 'priya'));
  E.bindView(m); const c: any = E.cardById(m.card);
  const t = E.nm(c.text + ' ' + c.c.map((x: any) => x.l).join(' '));
  assert.match(t, /He wants in/); assert.match(t, /Bring him on/); assert.doesNotMatch(t, /\b(She|her)\b/);
});
test('the swap is phrase by phrase: "her" becomes "him" or "his" as the sentence needs, and unrelated lines are untouched', () => {
  assert.equal(maleLines('Give her 3% more, fully vested'), 'Give him 3% more, fully vested');
  assert.equal(maleLines('She jokes that she finally got her month off.'), 'He jokes that he finally got his month off.');
  assert.equal(maleLines('Meera says her fund is closing.'), 'Meera says her fund is closing.');
});
test('"rather not say" uses they/them with agreeing verbs, and never states a gender', () => {

  assert.equal(theyLines('Priya, your old tech lead, got the same email. She wants in, for 40% of the company.'), 'Priya, your old tech lead, got the same email. They want in, for 40% of the company.');
  assert.equal(theyLines('Priya, your old tech lead, heard you resigned. She says she wants in, for 40% of the company.'), 'Priya, your old tech lead, heard you resigned. They say they want in, for 40% of the company.');
  assert.equal(theyLines('She has been carrying engineering on her back. If she breaks, so does the product.'), 'They have been carrying engineering on their back. If they break, so does the product.');
  const s = start('n'); assert.equal(s.cofG, 'n'); E.bindView(s); const c: any = E.cardById(s.card);
  const t = E.nm(c.text + ' ' + c.c.map((x: any) => x.l).join(' '));
  assert.match(t, /They want in/); assert.match(t, /Bring them on/); assert.doesNotMatch(t, /\b(She|He|her|him)\b/);
});

test('returning founders use the correct co-founder pronouns', () => {
  for (const [g, expected] of [['m','says he wants in'], ['f','says she wants in'], ['n','says they want in']]) {
    const s = start(g); s.origin = 'serial'; E.bindView(s);
    const card: any = E.cardById(s.card);
    assert.ok(E.nm(card.text).includes(expected), E.nm(card.text));
  }
});
