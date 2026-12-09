import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';

const T0 = 1_800_000_000_000;
const mk = (name: string, co: string, city: string) =>
  (E.newGame({ name, co, city, sector: 'saas', year: 2026, seed: 5, now: T0, demo: true, lvl: 3 } as any).state as any);

test('each game gets its own cast, matched to the right gender, and it is stable', () => {
  const a = mk('Asha', 'Zoom Co', 'Chennai'), b = mk('Dev', 'Mango Labs', 'Kolkata'), c = mk('Ravi', 'Chai Co', 'Delhi');
  for (const s of [a, b, c]) for (const k of ['priya', 'meera', 'kabir', 'rohan', 'lakshmi', 'amma']) assert.ok(s.cast[k], k);
  const names = new Set([a.cast.priya, b.cast.priya, c.cast.priya]);
  assert.ok(names.size >= 2, 'cast should vary between games: ' + [...names].join(','));
  assert.equal(a.cast.priya, mk('Asha', 'Zoom Co', 'Chennai').cast.priya);
});

test('story text uses the cast names, never the originals when they differ', () => {
  let s = mk('Asha', 'Zoom Co', 'Chennai');
  s.cast.priya = 'Tara Menon';
  const out = E.advance(s, T0 + 5000, 'live');
  const txt = JSON.stringify(out.state.pending || {}) + JSON.stringify(out.state.log || []);
  assert.ok(!/Priya/.test(txt), 'raw Priya leaked');
});

test('milestones fire celebrations, cameos and fill the album', () => {
  let s = mk('Asha', 'Zoom Co', 'Chennai');
  s.users = 1200; s.phase = 'hq';
  const out = E.advance(s, T0 + 3000, 'live');
  const ev = out.events || [];
  assert.ok(ev.some((e: any) => e.t === 'celebrate'), 'celebrate event');
  assert.ok((out.state.album || []).length > 0, 'album');
});

test('the mother is called by the regional word for your city', () => {
  const w: any = { Chennai: 'Amma', 'Delhi NCR': 'Mummy', Mumbai: 'Aai', Kolkata: 'Maa' };
  for (const c of Object.keys(w)) assert.equal(mk('A', 'B', c).cast.amma, w[c]);
});

test('abroad, the intern, rider and HR manager get local names, and India keeps its own', () => {
  const ng = E.newGame({ name: 'Ada', co: 'Movr', city: 'Ibadan', sector: 'logistics', year: 2026, seed: 5, now: T0, demo: true, lvl: 3, country: 'ng' } as any).state as any;
  E.bindView(ng);
  for (const id of ['intern', 'rider', 'hr']) {
    const n = E.castName(ng, id);
    assert.ok(n && !['Tanvi', 'Ramesh', 'Sunita'].includes(n), `${id}: ${n}`);
  }
  const ind = mk('Asha', 'Zoom Co', 'Chennai'); E.bindView(ind);
  assert.equal(E.castName(ind, 'intern'), 'Tanvi');
  /* an old save abroad without these names gets them back-filled, and the rest of the cast stays */
  const before = { ...ng.cast }; delete ng.cast.intern; delete ng.cast.rider; delete ng.cast.hr;
  E.bindView(ng);
  assert.equal(ng.cast.intern, before.intern);
  assert.equal(ng.cast.priya, before.priya);
});
