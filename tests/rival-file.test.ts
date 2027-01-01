// What a founder can find out about their rival (lib/engine/rival-file.ts, systems/rival-file.ts,
// lib/client/rival-file-here.ts): learnt by what happened, true, kept up to date, and sent only once known.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
import '../lib/engine/content.ts';
import * as F from '../lib/engine/rival-file.ts';
import { rivalFileHere } from '../lib/client/rival-file-here.ts';
import { play } from './sim.ts';
const X = E as any, T0 = 1_800_000_000_000;
const none: F.True = { month: 30, won: 0, kept: 0, called: false, read: 0, studied: 0, copying: [], cities: [], loose: [], next: null, used: [] };

test('each is learnt by one thing that happened, once, and is told again as it changes', () => {
  assert.deepEqual(F.month([], none), { known: [], news: [] });
  for (const [k, x] of [['building', { won: 1 }], ['opening', { kept: 1 }], ['calls', { called: true }], ['plans', { read: 1 }], ['spent', { studied: 2 }]] as const) { const a = F.month([], { ...none, ...x }); assert.deepEqual(a.news, [k]); const b = F.month(a.known, { ...none, ...x, month: 31 }); assert.deepEqual(b.news, []); assert.equal(b.known[0].mi, 30); assert.ok(F.HOW[k] && F.HEAD[k]); }
  const a = F.month([], { ...none, won: 1, copying: [{ n: 'dev lab', in: 3 }] }).known; assert.match(a[0].t, /your dev lab \(in about 3 months\)/); assert.match(F.month(a, { ...none, won: 1 }).known[0].t, /Nothing of yours/);
  assert.match(F.says('plans', { ...none, next: 34 }), /for 4 months/); assert.match(F.says('calls', { ...none, loose: ['Asha', 'Ravi', 'Noor'] }), /Asha, Ravi and Noor/); assert.match(F.says('spent', { ...none, used: [{ t: 'You sit on cash', in: 5 }, { t: 'Old', in: 0 }] }), /You sit on cash.*5 more months/);
  for (const k of F.FACTS) assert.doesNotMatch(F.says(k, none), /undefined|NaN|should|protect/i, 'warning, and no orders');
});
function company(edit: (s: any) => void) {
  const r = X.newGame({ sector: 'fintech', city: 'Pune', name: 'Meera Rao', co: 'Works', demo: true, lvl: 4, seed: 7 }), s: any = r.state ?? r;
  Object.assign(s, { phase: 'hq', mi: 30, hold: 1, pending: null, pendingEv: null, endQ: [], sceneQ: [], inbox: [], ts: T0, cash: 1e9, morale: 75 }); s.rival = { ...s.rival, n: 'Zap', p: 'copycat', str: 0.4, q: 1, price: 1, seen: (s.b || []).map((b: any) => b.t), cities: 9, acted: 0, watch: [{ k: 'follow', c: 'Surat', at: 36 }] }; delete s.rival.fr; delete s.rival.real; edit(s); return s;
}
const act = (s: any, a: any) => { const r = X.act(s, a, T0); return r.state ?? r; };
const info = (s: any) => { X.bindView(s); return X.fileInfo(); };
test('in a game: found out at the month’s end, told on the screen, and gone with the rival', () => {
  const s = act(company((c) => { c.between = { with: 'Zap', kept: 1, broke: 0, theirs: 0, log: [] }; }), { type: 'endMonth' }), i = info(s); assert.equal(i.known.length, 1); assert.equal(i.left.length, 4); assert.match(i.known[0].t, /Surat \(in about/); assert.match(JSON.stringify(s.log), /You found out something about Zap/);
  assert.equal(info({ ...s, rival: { ...s.rival, n: 'Other' } }).known.length, 0, 'a new rival is learnt again'); assert.equal(info(company((c) => { c.rival.fr = 1; })), null, 'a real player’s company is not spied on');
  const h = rivalFileHere(i, { esc: String }); assert.match(h, /1 of 5/); assert.match(h, /Where they open next/); assert.doesNotMatch(h, /undefined/); assert.equal(rivalFileHere(null, { esc: String }), '');
});
test('they are found in ordinary games, and looking changes nothing', () => {
  let some = 0; for (const [seed, sec] of [[3, 'saas'], [8, 'coffee'], [12, 'qcom']] as const) { let f: any = null; play(seed, 'diligent', sec, 'Pune', 2026, 'in', undefined, { maxMi: 60, onStep: (s: any) => { if (s.found) f = s.found; } } as any); some += f?.known.length || 0; } assert.ok(some >= 3, String(some));
});
