// The big thing (lib/engine/big-thing.ts, systems/big-thing.ts, lib/client/big-here.ts): two people ask for the year, one gets it, it stops
// to ask twice, it can fail, and it comes back a year later.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
import '../lib/engine/content.ts';
import { Action } from '../lib/game/action-schema.ts';
import * as B from '../lib/engine/big-thing.ts';
import { bigHere, bigLine } from '../lib/client/big-here.ts';
const X = E as any, T0 = 1_800_000_000_000;
const good: B.Facts = { support: 1, quality: 1, health: 1, morale: 0.9, cash: 1, name: 1, care: 1, cities: 1 }, poor: B.Facts = { support: 0.3, quality: 0.3, health: 0.3, morale: 0.3, cash: 0.2, name: 0.2, care: 0.3, cities: 0.3 };
const w: B.Words = { co: 'Works', people: 'customers', rival: 'Zap', who: 'Meera', month: 1e7, money: (n) => '₹' + n }, shape = { cities: 2, listed: false, accounts: 2, heads: 40 };
const run = (k: B.Kind, f: B.Facts, trust = 50, push = 0) => { let b = B.begin(k, 30, { id: 'p1', n: 'Meera' }, 1e7); const asks: number[] = []; for (let i = 0; i < 20; i++) { const r = B.month(b, f, trust); b = r.big; if (r.ask) { asks.push(r.ask); b = { ...b, done: b.done + push }; } if (r.over) break; } return { b, asks, how: B.ended(b) }; };

test('a company good at what it rests on finishes, a weak one does not, and what is decided on the way can change it', () => {
  for (const k of B.KINDS) { const a = run(k, good, 65), z = run(k, poor); assert.equal(a.how, 'landed', k); assert.equal(z.how, 'failed', k); assert.deepEqual(a.asks, [1, 2]); assert.equal(a.b.gone, B.BIG[k].months); }
  const mid = { ...good, support: 0.8, quality: 0.8, health: 0.8, morale: 0.8, cash: 0.8, name: 0.8 };
  assert.ok(B.KINDS.some((k) => run(k, mid, 50, -0.5).how !== run(k, mid, 50, 1).how)); assert.ok(run('night', mid, 30).b.done < run('night', mid, 70).b.done, 'who runs it counts');
});
test('each leaves one small thing for good when it is done, less when it is half done, nothing when it fails', () => {
  for (const k of B.KINDS) { const d = B.BIG[k], of = (how: B.Past['how']) => Math.abs(B.lasting(d.lasts, [{ k, end: 1, how, who: '' }]) - 1); assert.ok(of('landed') > of('half') && of('half') > 0 && of('landed') <= 0.0601, k); assert.equal(of('failed'), 0); assert.equal(of('stopped'), 0); }
});
test('two different ones are offered, and one that has been tried is not offered again', () => {
  const past: B.Past[] = []; for (let i = 0; i < 20; i++) { const p = B.pair(past, shape, [], i * 7919); if (p.length < 2) break; assert.notEqual(p[0], p[1]); assert.ok(!past.some((x) => p.includes(x.k))); past.push({ k: p[0], end: i, how: 'landed', who: '' }); }
  assert.equal(past.length, B.KINDS.length - 1); assert.ok(!B.pair([], { ...shape, listed: true }, [], 3).includes('open'));
});
test('every question is a trade-off: no answer beats another in everything, and nothing says which is right', () => {
  const KEYS = ['cash', 'usersPct', 'hype', 'morale', 'acct', 'push'], all = [...B.KINDS.flatMap((k) => ([1, 2, 3] as const).map((n) => B.card(k, n, w))), B.regretCard('night', 'failed', w), B.regretCard('night', 'stopped', w)];
  for (const c of all) { assert.equal(c.c.length, 3, c.title); const v = c.c.map((o: any) => KEYS.map((k) => (k === 'acct' ? o.acctAll || 0 : k === 'push' ? o.push || 0 : o.fx[k] || 0)));
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) if (i !== j) assert.ok(!v[i].every((n, x) => n >= v[j][x]), `${c.title}: "${c.c[i].l}" beats "${c.c[j].l}"`);
    for (const [i, o] of v.entries()) assert.ok(o.some((n) => n > 0) && (o.some((n) => n < 0) || v.some((p, j) => j !== i && p.some((n, x) => n > o[x]))), `${c.title}: ${c.c[i].l}`);
    assert.doesNotMatch(JSON.stringify(c), /\bundefined\b|\bNaN\b|\b(best choice|wisely|properly|smart|the right thing)\b/i); }
  assert.equal(new Set(all.slice(0, 30).map((c) => c.title)).size, 30);
});

function company(mi = 30): any {
  const s: any = E.newGame({ name: 'Asha', co: 'Works', city: 'Hyderabad', sector: 'coffee', year: 2026, seed: 19, now: T0, demo: true, lvl: 3 } as any).state;
  Object.assign(s, { pending: null, inbox: [], endQ: [], pendingEv: null, nextEvent: 1e9, boardAt: 1e9, crunchAt: 1e9, cash: 5e8, hold: 1, mi, clim: s.clim || { k: 'normal', n: 0, until: 999, tw: 1 } });
  s.b.find((b: any) => b.t === 'hq').lvl = 3; s.staff = { ...s.staff, sup: 6, eng: 4, rep: 4 };
  s.ppl = [{ id: 'q1', n: 'Meera', role: 'sup', tr: 'steady', trust: 65, mi: 2, xp: 9 }, { id: 'q2', n: 'Kabir', role: 'eng', tr: 'steady', trust: 65, mi: 3, xp: 9 }, { id: 'q3', n: 'Jay', role: 'fin', tr: 'steady', trust: 65, mi: 4, xp: 9 }];
  return s;
}
const act = (s: any, a: any) => E.act(s, Action.parse(a), s.ts + 10);
const offer = (s: any) => { X.bindView(s); X._big.month(); return s.endQ.at(-1); };
test('in the game: two people ask, one gets the year, it is paid for, and it can be ended early', () => {
  const s = company(), c = offer(s); assert.equal(c.c.length, 3); assert.match(c.c[0].x, /^big:go:/); assert.match(c.text, /“/); assert.ok(offer(company(20)) === undefined, 'not in the first two years');
  const t = act({ ...s, endQ: [], pending: { k: 'event', e: c } }, { type: 'ev', i: 0 }); assert.equal(t.error, undefined); const on: any = t.state; assert.ok(on.big); assert.ok(on.cash < s.cash);
  X.bindView(on); const i = X.bigInfo(), kit = { esc: String, money: (n: number) => '₹' + n }, h = bigHere(i, kit); assert.ok(h.includes('<h3>' + i.now.n)); assert.ok(h.includes('data-act="bigStop"')); assert.doesNotMatch(h, /undefined|NaN/); assert.match(bigLine(i), /month 0 of/); assert.equal(bigHere(null, kit), '');
  const off: any = act({ ...on, pending: null }, { type: 'bigStop' }).state; assert.equal(off.big, undefined); assert.equal(off.bigs[0].how, 'stopped'); assert.ok(act({ ...off, pending: null }, { type: 'bigStop' }).error);
  const none: any = act({ ...s, endQ: [], pending: { k: 'event', e: c } }, { type: 'ev', i: 2 }).state; assert.equal(none.big, undefined); assert.ok(none.ppl.filter((p: any) => p.trust < 65).length >= 2);
});
test('in the game: from the first month to the question a year later', () => {
  const s = company(), c = offer(s); let on: any = act({ ...s, endQ: [], pending: { k: 'event', e: c } }, { type: 'ev', i: 0 }).state; let asked = 0;
  for (let m = 0; m < 14 && on.big; m++) { X.bindView(on); on.endQ = []; on.mi++; X._big.month(); const q = on.endQ[0]; if (q) { asked++; assert.match(q.c[0].x, /^big:push:/); on = act({ ...on, endQ: [], pending: { k: 'event', e: q } }, { type: 'ev', i: 0 }).state; } }
  assert.equal(asked, 2); assert.equal(on.bigs.length, 1); on.mi += B.BACK; on.endQ = []; X.bindView(on); X._big.month(); assert.match(on.endQ[0].why, /about a year/); assert.equal(on.bigs[0].back, 1); on.endQ = []; X._big.month(); assert.notEqual(on.endQ[0]?.why, undefined);
});
test('an answer that pleases or annoys the key customers reaches them from a card', () => {
  const s = company(), before = [{ id: 'a', n: 'A', share: 0.1, sat: 60 }], c = B.card('giant', 3, w); const t: any = act({ ...s, accts: before, pending: { k: 'event', e: { ...c, c: c.c } } }, { type: 'ev', i: 1 }).state; assert.equal(t.accts[0].sat, 63);
});
