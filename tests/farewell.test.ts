// Someone with a name leaving is a letter written from what the save holds about them, not one line in the log.
import test from 'node:test';
import assert from 'node:assert/strict';
import { farewell, tenure } from '../lib/engine/farewell.ts';
import * as E from '../lib/engine/core.ts';
import { play } from './sim.ts';

const when = (mi: number) => 'month ' + mi;
const base = { name: 'Asha', roleName: 'Brand designer', company: 'BotCo', joinedMi: 4, nowMi: 18, trust: 50, memories: [], promise: null, rival: null, when };

test('the letter is made of what they remember, the promise, and where they went', () => {
  const f = farewell({ ...base, trust: 30, rival: 'Kwik', promise: { what: 'the lead on our next launch', kept: false },
    memories: [{ mi: 6, m: 'forgot what I asked for', d: -4 }, { mi: 9, m: 'backed me in front of the team', d: 6 }, { mi: 12, m: 'gave the launch to someone else', d: -8 }, { mi: 15, m: 'did not answer when I came to you', d: -10 }] });
  assert.equal(f.title, 'Asha, brand designer, has left after 1 year and 2 months');
  assert.equal(f.text, 'I was at BotCo for 1 year and 2 months. In month 9 you backed me in front of the team. In month 12 you gave the launch to someone else. In month 15 you did not answer when I came to you. Your promise to me was the lead on our next launch. It never came. I have joined Kwik. I waited to feel heard. It did not happen.');
  assert.deepEqual(f.gone, { n: 'Asha', role: 'Brand designer', mi: 18, months: 14, after: '1 year and 2 months', to: 'Kwik' });
});

test('a kept promise and high trust read differently, and a stranger gets an honest short note', () => {
  const kept = farewell({ ...base, trust: 80, promise: { what: 'a raise', kept: true }, memories: [{ mi: 10, m: 'gave me the raise', d: 8 }] });
  assert.match(kept.text, /Your promise to me was a raise, and you kept it\. I am glad I was here\.$/);
  assert.ok(!('to' in kept.gone));
  const stranger = farewell({ ...base, joinedMi: 18 });
  assert.equal(stranger.text, 'I was at BotCo for less than a month. We never really talked. I hope the next person gets more of your time.');
  assert.match(farewell({ ...base, roleName: 'Co-founder' }).title, /^Asha, your co-founder, has left/);
  assert.deepEqual([0, 1, 11, 12, 13, 24, 30].map(tenure), ['less than a month', '1 month', '11 months', '1 year', '1 year and 1 month', '2 years', '2 years and 6 months']);
});

test('in the game, letting a named person go leaves a letter, a story page and a line on the people page', () => {
  let hq: any = null;
  play(4242, 'diligent', 'skincare', 'Bengaluru', 2026, 'in', undefined, { maxMi: 20, onStep: (s: any) => { if (!hq && s.phase === 'hq' && (s.mi || 0) >= 6 && !s.pending && (s.ppl || []).some((p: any) => p.role !== 'cofounder')) hq = JSON.parse(JSON.stringify(s)); } } as any);
  assert.ok(hq, 'the bot reaches a campus with named people');
  const p = hq.ppl.find((x: any) => x.role !== 'cofounder');
  p.mem = [{ mi: hq.mi - 2, m: 'backed me in front of the team', d: 6 }];
  hq.inbox = [{ id: 'm9001', title: 'An offer from elsewhere', text: '', from: p.n, pid: p.id, mi: hq.mi, exp: hq.mi + 3, read: 0, c: [{ l: 'Wish them well', act: 'leave', fx: {} }, { l: 'Ask them to stay', fx: {} }] }, ...(hq.inbox || [])];
  const r: any = E.act(hq, { type: 'msg', id: 'm9001', i: 0 }, hq.ts);
  assert.equal(r.error, undefined);
  const s = r.state;
  assert.ok(!s.ppl.some((x: any) => x.id === p.id), 'they are gone from the team');
  const letter = s.inbox.find((m: any) => m.bye);
  assert.ok(letter, 'a letter is in the inbox');
  assert.equal(letter.from, p.n);
  assert.match(letter.title, new RegExp('^' + p.n + ', .+, has left after '));
  assert.match(letter.text, /you backed me in front of the team\./);
  assert.ok(!letter.c, 'it is a letter, not a decision');
  assert.equal(s.gone.length, 1);
  assert.equal(s.gone[0].n, p.n);
  assert.ok((s.storyPages || []).some((g: any) => g.id === 'bye-' + p.id), 'and a page in the company story');
});
