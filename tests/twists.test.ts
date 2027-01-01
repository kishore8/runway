import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
import { TWISTS, TWIST_KEYS, pickTwists, twistArcs } from '../lib/engine/twists.ts';

const T0 = Date.UTC(2026, 11, 4, 5, 0);
const start = (seed: number, origin = 'laidoff') =>
  E.newGame({ name: 'A', co: 'Kite', city: 'Pune', sector: 'saas', year: 2026, seed, now: T0, country: 'in', origin } as any).state as any;

test('every run gets two different twists that fit the background', () => {
  for (let seed = 1; seed < 200; seed++) for (const o of ['laidoff', 'student', 'heir']) {
    const [a, b] = pickTwists(seed, o);
    assert.ok(a && b && a !== b);
    assert.ok(!((TWISTS as any)[a].not || []).includes(o) && !((TWISTS as any)[b].not || []).includes(o));
  }
});

test('players with the same choices still get different stories', () => {
  const seen = new Set<string>();
  for (let seed = 1; seed <= 30; seed++) seen.add(start(seed).twists.join('+'));
  assert.ok(seen.size >= 12, `only ${seen.size} different combinations in 30 runs`);
  for (const k of TWIST_KEYS) assert.ok([...Array(300)].some((_, i) => pickTwists(i + 1, 'laidoff').includes(k)) || (TWISTS as any)[k].not?.includes('laidoff') || (TWISTS as any)[k].off, `${k} can come up`); // family twists are switched off
});

test('the twists show up in the opening chapter', () => {
  const s = start(11);
  const t = JSON.stringify(s.pending || {}) + JSON.stringify(s.sceneQ || []);
  for (const k of s.twists) {
    const line = (TWISTS as any)[k].line()[0][1];
    assert.ok(t.includes(line.slice(0, 30)), `${k} line is in chapter 1`);
  }
});

test('no "Out of the spare room?" after the founder already rented an office, and the reverse', () => {
  const cw = E.cardById('cowork') as any;
  assert.equal(cw.when({ flags: {} }), true);
  assert.equal(cw.when({ flags: { office: 'rented' } }), false);
  assert.deepEqual(cw.c[0].flag, { office: 'cowork' });
  let st: any = { clim: {}, twists: ['officespace'], mi: 10, flags: {} };
  const [ev] = twistArcs({ S: () => st, fl: (k: string) => st.flags[k] } as any).filter((e: any) => e.id === 'tw_office1');
  assert.equal(ev.when(), true);
  st = { ...st, flags: { office: 'cowork' } };
  assert.equal(ev.when(), false);
  assert.deepEqual(ev.c[0].flag, { office: 'rented' });
});

test('the first-customer favour fits any business, not only software', async () => {
  const { twistArcs } = await import('../lib/engine/twists.ts');
  const S = { clim: true, twists: ['firstclient'], mi: 4, flags: {} };
  const arcs = twistArcs({ S: () => S, fl: () => false, ago: () => 0 } as any);
  const c = JSON.stringify(arcs.find((a: any) => a.id === 'tw_client1'));
  assert.ok(!/custom feature|cheaper tool/.test(c), 'software words in a story that also reaches food and goods businesses');
});

/* A playtest on 1 January 2027: the founder paid for a desk in a co-working space, and months later the uncle took back a room they had never used. */
test('a founder who paid for a first address is never told a free room is going, or asked to leave a spare one', () => {
  const at = (site: any) => ({ clim: {}, twists: ['officespace'], mi: 10, flags: {}, workplace: { unit: 1000, site, opened: true } });
  let st: any = at(0);
  const [ev] = twistArcs({ S: () => st, fl: (k: string) => st.flags[k] } as any).filter((e: any) => e.id === 'tw_office1');
  const cw = E.cardById('cowork') as any;
  assert.equal(ev.when(), true, 'the free room can still be taken back');
  assert.equal(cw.when(st), true);
  for (const site of [1, 2]) {
    st = at(site);
    assert.equal(ev.when(), false);
    assert.equal(cw.when(st), false);
  }
});
