import test from 'node:test';
import assert from 'node:assert/strict';
import { twistArcs } from '../lib/engine/twists.ts';
import { storyArcs } from '../lib/engine/stories.ts';
import { storyHeart } from '../lib/engine/heart.ts';

// Arc cards drop every line spoken by the family (amma, dad): family scenes are off. A card whose only
// words came from them used to open blank, e.g. "Your uncle needs the room back" for founders who
// inherited the family business.
test('no story card is left with nothing to read once family lines are dropped', () => {
  const G: any = new Proxy({}, { get: () => () => ({}) });
  const all = [...twistArcs(G), ...storyArcs(G), ...storyHeart(G)];
  const blank = all.filter((e: any) => {
    if (e.build || e.text) return false;
    if (e.arc && ['Family', 'Home'].includes(e.arc[0])) return false;
    if (/^\(\)\s*=>\s*false/.test(String(e.when))) return false;
    const lines = Array.isArray(e.lines) ? e.lines.filter((l: any) => !['amma', 'dad'].includes(l[0])) : e.lines;
    return !(typeof lines === 'function' || (lines && lines.length));
  }).map((e: any) => e.id);
  assert.deepEqual(blank, []);
});
