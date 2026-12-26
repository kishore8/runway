// Two friends, the same kind of company, one city: each is the other's rival, with their real strengths and their real decisions.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
import '../lib/engine/content.ts';
import { play } from './sim.ts';
import { turfMap, turfBattle } from '../lib/client/turf-screens.ts';

const C = 'Hyderabad', X = E as any;
const grow = (seed: number, co: string) => {
  let out: any = null;
  play(seed, 'diligent', 'upi', C, 2026, 'in', undefined, { maxMi: 60, onStep: (s: any) => { if (!out && s.turf && s.mi >= 26 && !s.pending && !s.turf.b && !s.turf.due && s.turf.wins + s.turf.losses >= 1) out = structuredClone(s); } });
  assert.ok(out, co); Object.assign(out, { co, hold: 1, endQ: [], pendingEv: null, ansAt: 999 }); out.turf.at = out.mi + 9; return out;
};
const asha = grow(31, 'PaisaPulse'), ravi = grow(23, 'LedgerLeaf');
const copy = (s: any, id: string) => ({ ...X.rivalCopy(s), id });
const sees = (s: any, f: any, by: string, id: string, seen = 't1') => X.setContext(s, { fr: f ? { n: f.co, by, price: f.lev.price, users: f.users, copy: copy(f, id), seen } : null }, s.ts).state;
const clear = (s: any) => { for (let k = 0; k < 20 && s.pending; k++) { const p = s.pending; X.bindView(s); s = X.act(s, p.k === 'event' ? { type: 'ev', i: 0 } : p.k === 'qtr' ? { type: 'guide', i: 0 } : p.k === 'scene' && p.choices ? { type: 'scene', i: 0 } : p.k === 'turf' ? { type: 'turf', id: X.turfView().battle.over ? 'done' : X.turfView().battle.st ? 'hold' : 'yield' } : { type: 'dismiss' }, s.ts + 1500).state; } return s; };
const month = (s: any) => X.act(clear(s), { type: 'endMonth' }, s.ts + 1500).state;
const busy = (s: any) => { s = structuredClone(s); for (let i = 0; i < 4; i++) { s.pending = { k: 'event', e: { title: 'A choice', text: '', c: [{ l: 'Answer every call in a minute', fx: { morale: 16 }, t: 'Done.' }, { l: 'Not now', fx: { cash: -1000 }, t: 'Fine.' }] } }; s = X.act(s, { type: 'ev', i: 0 }, s.ts + 1500).state; } return s; };

test('each friend becomes the other’s rival, fights with their real strengths, and is called by name', () => {
  const a = month(sees(asha, ravi, 'Ravi', 'game-ravi')), b = month(sees(ravi, asha, 'Asha', 'game-asha'));
  assert.equal(a.rival.n, 'LedgerLeaf'); assert.equal(a.rival.fr, 'Ravi'); assert.equal(b.rival.fr, 'Asha');
  assert.deepEqual(a.rival.real.s, X.rivalCopy(ravi).s); assert.equal(a.rival.real.id, 'game-ravi');
  assert.ok(a.inbox.some((m: any) => /Ravi is your rival now/.test(m.title)));
  assert.ok(!JSON.stringify(X.publicState(a)).includes('game-ravi'), 'the browser is not given the id of the game');
});
test('what a friend decides moves your streets, once', () => {
  const a = month(sees(asha, ravi, 'Ravi', 'game-ravi')), r = busy(ravi), had = (a.moves || []).filter((m: any) => /LedgerLeaf: months/.test(m.t)).length;
  const next = month(sees(a, r, 'Ravi', 'game-ravi', 't2')), again = month(sees(next, r, 'Ravi', 'game-ravi', 't2'));
  const told = (s: any) => (s.moves || []).filter((m: any) => m.by === 'rival' && /LedgerLeaf: months of work on looking after customers/.test(m.t)).length;
  assert.equal(had, 0); assert.equal(told(next), 1); assert.ok(told(again) <= 1); assert.equal(next.rival.real.seen, 't2');
});
test('a friend who has not begun to fight yet is a rival by price and size only, as before', () => {
  const s = month(X.setContext(asha, { fr: { n: 'LedgerLeaf', by: 'Ravi', price: 0.9, users: 4000 } }, asha.ts).state);
  assert.equal(s.rival.fr, 'Ravi'); assert.equal(s.rival.real, undefined);
});
test('a friend who leaves takes their strengths with them, and one who was beaten stays away for a year', () => {
  const a = month(sees(asha, ravi, 'Ravi', 'game-ravi')), gone = month(sees(a, null, '', ''));
  assert.equal(gone.rival.fr, undefined); assert.equal(gone.rival.real, undefined);
  const out = structuredClone(a); out.frOut = { n: 'LedgerLeaf', until: out.mi + 12 }; const { fr, real, ...plain } = out.rival; out.rival = { ...plain, n: 'Somebody Else' };
  assert.equal(month(sees(out, ravi, 'Ravi', 'game-ravi')).rival.n, 'Somebody Else');
  out.frOut.until = out.mi; assert.equal(month(sees(out, ravi, 'Ravi', 'game-ravi')).rival.n, 'LedgerLeaf');
});
test('the screen says whose company it is and compares the two, and escapes what a friend typed', () => {
  const a = month(sees(asha, ravi, '<b>Ravi', 'game-ravi')); X.bindView(a);
  const k: any = { esc: (s: any) => String(s).replace(/</g, '&lt;'), money: String, face: () => '' }, h = turfMap(X.turfView(), k);
  assert.match(h, /LedgerLeaf is &lt;b>Ravi’s company/); assert.match(h, /&lt;b>Ravi \d+/); assert.ok(!h.includes('<b>Ravi')); assert.equal(typeof turfBattle, 'function');
});
