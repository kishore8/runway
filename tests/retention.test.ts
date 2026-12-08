import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
import { CASES } from '../lib/engine/cases.ts';

const T0 = Date.UTC(2026, 11, 6, 4, 30);
const DAY = 864e5;

test('every founder case is well formed: three questions, three options, a valid answer and a reason', () => {
  const ids = new Set();
  for (const c of CASES) {
    assert.ok(!ids.has(c.id), 'unique id ' + c.id); ids.add(c.id);
    assert.ok(c.story.length > 60 && c.title && c.topic);
    assert.equal(c.qs.length, 3);
    for (const q of c.qs) { assert.equal(q.a.length, 3); assert.ok([0, 1, 2].includes(q.c)); assert.ok(q.why.length > 20, c.id); }
  }
  assert.ok(CASES.length >= 14);
});

test('the founder case: same for everyone today, once a day, a bonus month for 2 of 3, a forgiving streak', () => {
  let s: any = E.newGame({ name: 'A', co: 'X', country: 'in', city: 'Pune', sector: 'saas', year: 2026, seed: 3, now: T0, daily: true } as any).state;
  const other: any = E.newGame({ name: 'B', co: 'Y', country: 'us', city: 'Austin', sector: 'saas', year: 2026, seed: 9, now: T0, daily: true } as any).state;
  const c = E.caseInfo(s, T0);
  assert.equal(E.caseInfo(other, T0).id, c.id, 'everyone gets the same case on the same day');
  assert.equal((c.qs[0] as any).c, undefined, 'answers stay hidden until you have played');
  const right = CASES.find((x) => x.id === c.id)!.qs.map((q) => q.c);
  s.al.b = 0;
  let r = E.act(s, { type: 'fcase', ans: right }, T0 + 1000);
  assert.equal(r.error, undefined);
  assert.equal(r.state.al.b, 1, 'a bonus month');
  assert.equal(E.act(r.state, { type: 'fcase', ans: right }, T0 + 2000).error?.startsWith('You have done'), true, 'once a day');
  const done = E.caseInfo(r.state, T0 + 2000);
  assert.equal(done.score, 3);
  assert.equal(typeof (done.qs[0] as any).c, 'number', 'answers shown after playing');
  // tomorrow +1, skip one day: still a streak (one miss a week is forgiven), skip again that week: reset
  r = E.act(r.state, { type: 'fcase', ans: [0, 0, 0] }, T0 + DAY);
  assert.equal(r.state.fc.streak, 2);
  r = E.act(r.state, { type: 'fcase', ans: [0, 0, 0] }, T0 + 3 * DAY);
  assert.equal(r.state.fc.streak, 3);
});

const clear = (s: any, t: number) => {
  for (let k = 0; k < 4 && s.pending; k++) s = E.act(s, s.pending.k === 'event' ? { type: 'ev', i: 0 } : s.pending.k === 'scene' && s.pending.choices ? { type: 'scene', i: 0 } : { type: 'dismiss' }, t).state;
  return s;
};

test('when the months run out the brain sets up next month, and it comes true', () => {
  let s: any = E.newGame({ name: 'T', co: 'T', city: 'Bengaluru', sector: 'saas', year: 2026, seed: 5, now: T0, demo: true } as any).state;
  for (let k = 0; k < 6 && s.pending; k++) s = E.act(s, s.pending.k === 'scene' && s.pending.choices ? { type: 'scene', i: 0 } : { type: 'dismiss' }, T0).state;
  s.cash = 5e8; s.mi = 10; s.miU = 10; s.clock = 0;
  s.al = { b: 1, d: Math.floor((T0 + 19800000) / DAY), t: T0 };
  let t = T0;
  for (let i = 0; i < 12 && !s.hook; i++) { t += 30_000; s = E.advance(s, t).state; s = clear(s, t); }
  assert.ok(s.hook && /^Coming up/.test(s.hook.t), 'a teaser for next month');
  const kind = s.hook.kind;
  t += 3 * 36e5 + 1000; // a month comes back
  for (let i = 0; i < 12 && s.hook; i++) { t += 30_000; s = E.advance(s, t).state; s = clear(s, t); }
  assert.ok(!s.hook, 'the teaser was used');
  assert.equal(s.br.last, kind, 'next month follows through on it');
});

test('when the months run out, a real-time decision arrives; if nobody answers, the default happens at the deadline', () => {
  let s: any = E.newGame({ name: 'T', co: 'T', city: 'Bengaluru', sector: 'saas', year: 2026, seed: 5, now: T0, demo: true } as any).state;
  for (let k = 0; k < 6 && s.pending; k++) s = E.act(s, s.pending.k === 'scene' && s.pending.choices ? { type: 'scene', i: 0 } : { type: 'dismiss' }, T0).state;
  s.cash = 5e8; s.mi = 10; s.miU = 10; s.clock = 0;
  s.al = { b: 1, d: Math.floor((T0 + 19800000) / DAY), t: T0 };
  let t = T0;
  for (let i = 0; i < 12; i++) { t += 30_000; s = E.advance(s, t).state; s = clear(s, t); }
  const m = (s.inbox || []).find((x: any) => x.rt && !x.res);
  assert.ok(m, 'a live decision');
  assert.ok(m.rt - t >= 1.5 * 36e5 && m.rt - t <= 6.5 * 36e5, 'its deadline is hours away');
  s = E.advance(s, m.rt + 1000).state;
  const done = s.inbox.find((x: any) => x.id === m.id);
  assert.ok(done.res && /did not reply in time/.test(done.res), 'the default happened');
});

test('answering a real-time decision: the reply comes later, before their deadline', () => {
  let s: any = E.newGame({ name: 'T', co: 'T', city: 'Bengaluru', sector: 'saas', year: 2026, seed: 5, now: T0, demo: true } as any).state;
  for (let k = 0; k < 6 && s.pending; k++) s = E.act(s, s.pending.k === 'scene' && s.pending.choices ? { type: 'scene', i: 0 } : { type: 'dismiss' }, T0).state;
  s.cash = 5e8; s.mi = 10; s.miU = 10; s.clock = 0;
  s.al = { b: 1, d: Math.floor((T0 + 19800000) / DAY), t: T0 };
  let t = T0;
  for (let i = 0; i < 12; i++) { t += 30_000; s = E.advance(s, t).state; s = clear(s, t); }
  const m = (s.inbox || []).find((x: any) => x.rt && !x.res);
  assert.ok(m, 'a live decision');
  s = E.act(s, { type: 'msg', id: m.id, i: 0 }, t + 1000).state;
  let x = s.inbox.find((y: any) => y.id === m.id);
  assert.equal(x.ans, 0, 'your answer is sent');
  assert.ok(!x.res && x.wait > t + 25 * 6e4 && x.wait <= m.rt, 'no reply yet; it comes within their deadline');
  assert.ok(E.act(s, { type: 'msg', id: m.id, i: 1 }, t + 2000).error, 'you cannot change your answer');
  s = E.advance(s, x.wait + 1000).state;
  x = s.inbox.find((y: any) => y.id === m.id);
  assert.ok(x.res && !/did not reply in time/.test(x.res), 'their reply arrives');
});

test('founder DNA reads how you played, and a pledge carries into the next company and can be broken', () => {
  let s: any = E.newGame({ name: 'D', co: 'D', city: 'Bengaluru', sector: 'saas', year: 2026, seed: 8, now: T0, demo: true, pledge: 'equity' } as any).state;
  assert.equal(s.pledge.k, 'equity', 'the pledge starts with the company');
  const d = E.founderDNA(s);
  assert.equal(d.axes.length, 4);
  assert.ok(d.type.n && d.pledges.length === 3 && d.pledges.every((p: any) => p.n && p.d));
  for (const a of d.axes) assert.ok(a.v >= 0 && a.v <= 100, a.k);
  // gambles push risk up; a broken promise pushes people down
  const g = E.founderDNA({ ...s, dna: { bet: 9, safe: 1, broke: 2 } });
  assert.ok(g.axes.find((a: any) => a.k === 'risk').v >= 80);
  assert.ok(g.axes.find((a: any) => a.k === 'people').v < d.axes.find((a: any) => a.k === 'people').v);
  assert.ok(g.pledges.some((p: any) => p.k === 'bets') && g.pledges.some((p: any) => p.k === 'promise'), 'pledges fit your weak spots');
  // selling more than half the company before a Series A breaks the equity pledge
  s = clear(s, T0);
  s.own = 40; s.goal = 0; s.cash = 5e8;
  let t = T0;
  for (let i = 0; i < 40 && s.pledge.broke == null; i++) { t += 30_000; s = clear(E.advance(s, t).state, t); }
  assert.ok(s.pledge.broke != null && /40%/.test(s.pledge.why), 'the pledge breaks, with the reason');
  assert.equal(E.founderDNA(s).pledge.kept, false);
});

test('this week on Runway: one shared event a week, delivered once, the same for everyone', () => {
  const mk = (seed: number, co: string) => { let s: any = E.newGame({ name: 'W', co, city: 'Pune', sector: 'saas', year: 2026, seed, now: T0, demo: true } as any).state; s = clear(s, T0); s.mi = 5; s.cash = 5e8; return s; };
  let a = mk(4, 'Alpha'), b = mk(11, 'Beta');
  a = E.advance(a, T0 + 1000).state; b = E.advance(b, T0 + 2000).state;
  const wa = a.inbox.filter((m: any) => m.world), wb = b.inbox.filter((m: any) => m.world);
  assert.equal(wa.length, 1, 'arrives once'); assert.equal(wb.length, 1);
  assert.equal(wa[0].wid, wb[0].wid, 'same event for everyone this week');
  a = E.advance(a, T0 + 5000).state;
  assert.equal(a.inbox.filter((m: any) => m.world).length, 1, 'not again this week');
  a = E.advance(a, T0 + 7 * DAY).state;
  const w2 = a.inbox.filter((m: any) => m.world);
  assert.equal(w2.length, 2, 'a new one next week');
  assert.notEqual(w2[0].wid, w2[1].wid);
  // brand: a default from the name, and you can change it
  E.bindView(a);
  const b0 = E.brandInfo(a);
  assert.ok(b0.color && b0.mark);
  const r = E.act(a, { type: 'brand', c: 2, e: 4 }, T0 + 7 * DAY + 1);
  assert.equal(r.error, undefined);
  assert.equal(E.brandInfo(r.state).c, 2); assert.equal(E.brandInfo(r.state).mark, '★');
  assert.ok(E.act(a, { type: 'brand', c: 99, e: 0 }, T0 + 7 * DAY + 2).error, 'bad colour refused');
});

test('a shown result never comes back: any next action clears it on the server', () => {
  let s: any = E.newGame({ name: 'R', co: 'R', city: 'Pune', sector: 'saas', year: 2026, seed: 5, now: T0, demo: true } as any).state;
  s = clear(s, T0);
  s.pending = { k: 'evout', r: { t: 'Three months of 2 am code reviews for other people. The company survives.' } };
  const r = E.act(s, { type: 'speed', v: 2 }, T0 + 1000);
  assert.equal(r.error, undefined);
  assert.ok(!r.state.pending || r.state.pending.k !== 'evout', 'cleared by the next action');
  s.pending = { k: 'evout', r: { t: 'x', raise: 1 } };
  assert.equal(E.act(s, { type: 'speed', v: 2 }, T0 + 2000).state.pending?.k, 'evout', 'results that need a next step stay');
});

test('the player model learns habits from play and shifts what happens next, with a reason', () => {
  let s: any = E.newGame({ name: 'H', co: 'H', city: 'Pune', sector: 'saas', year: 2026, seed: 12, now: T0, demo: true } as any).state;
  s = clear(s, T0); s.cash = 5e8;
  let t = T0;
  for (let i = 0; i < 300 && (s.mi || 0) < 14; i++) { t += 30_000; s = clear(E.advance(s, t).state, t); for (const m of s.inbox || []) if (m.c && !m.res && m.ans == null) { const g = m.c.findIndex((c: any) => c.odds != null); s = E.act(s, { type: 'msg', id: m.id, i: g >= 0 ? g : 0 }, t).state; } }
  E.bindView(s);
  const h = E.habitsInfo();
  assert.ok(Array.isArray(h) && h.length >= 2, 'habits learned: ' + JSON.stringify(h));
  for (const x of h) assert.ok(x.v >= 0 && x.v <= 100 && x.n);
  // a founder who runs out of cash and breaks promises gets more money and people trouble, and is told why
  E.bindView({ ...s, hb: { buffer: .1, promise: .1 }, hbN: { buffer: 5, promise: 5 } });
  const r = E.habitsInfo();
  assert.ok(r.find((x: any) => x.k === 'buffer').effect.some((f: any) => f.ev === 'money' && f.more));
  assert.ok(r.find((x: any) => x.k === 'promise').effect.some((f: any) => f.ev === 'people' && f.more));
});

test("founder work: three short jobs per window, results by how well you answer, and each brings the next month 25 minutes sooner", () => {
  let s: any = E.newGame({ name: 'W', co: 'W', city: 'Pune', sector: 'saas', year: 2026, seed: 21, now: T0, demo: true } as any).state;
  s = clear(s, T0); s.cash = 5e8; s.mi = 12; s.miU = 12;
  s.al = { b: 0, d: Math.floor((T0 + 19800000) / DAY), t: T0 };
  const d0 = E.dayInfo(s, T0 + 1000);
  assert.ok(d0 && d0.jobs.length === 3 && d0.left === 3);
  assert.equal(new Set(d0.jobs.map((j: any) => j.id)).size, 3, 'three different jobs');
  assert.ok(d0.jobs.every((j: any) => j.qs.length === 2 && j.qs.every((q: any) => q.a.length === 3 && q.b === undefined)), 'answers hidden until done');
  E.bindView(s); const before = E.monthsInfo(T0 + 1000).inMs;
  // answer the first job perfectly, using the engine's own key after a throwaway look is not possible: try all 9 combos on copies
  const j0 = d0.jobs[0];
  let best: any = null;
  for (let a = 0; a < 3 && !best; a++) for (let b = 0; b < 3 && !best; b++) { const r = E.act(s, { type: 'djob', i: 0, ans: [a, b] }, T0 + 1000); if (r.state.dj.done[j0.id].s === 4) best = r; }
  assert.ok(best, 'a perfect answer exists');
  s = best.state; E.bindView(s);
  const after = E.monthsInfo(T0 + 1000).inMs;
  assert.ok(before - after >= 24 * 6e4 && before - after <= 26 * 6e4, 'next month 25 minutes sooner');
  const d1 = E.dayInfo(s, T0 + 1000);
  assert.equal(d1.left, 2);
  assert.ok(d1.jobs[0].done && d1.jobs[0].res && d1.jobs[0].qs[0].why, 'result and explanations shown after');
  assert.ok(E.act(s, { type: 'djob', i: 0, ans: [0, 0] }, T0 + 2000).error, 'one go per job');
  const later = E.dayInfo(s, T0 + 4 * 36e5);
  assert.equal(later.left, 3, 'new founder work in the next window');
});

test('while you wait: negotiate, plan a sprint, pick a team, explore; each once per window, each brings the month sooner, all feed the model', () => {
  let s: any = E.newGame({ name: 'P', co: 'P', city: 'Pune', sector: 'saas', year: 2026, seed: 4, now: T0, demo: true } as any).state;
  s = clear(s, T0); s.cash = 5e8; s.mi = 12; s.miU = 12;
  s.al = { b: 0, d: Math.floor((T0 + 19800000) / DAY), t: T0 };
  E.bindView(s);
  let p = E.playInfo(s, T0 + 1000);
  assert.ok(p && p.left === 5 && p.neg.state === 'new' && p.sprint.items.length === 6 && p.draft.cands.length === 5 && p.explore.places.length >= 5);
  assert.equal(p.neg.lim, undefined, 'their limit stays hidden');
  const m0 = E.monthsInfo(T0 + 1000).inMs;
  s = E.act(s, { type: 'negStart' }, T0 + 1000).state;
  // walk the offer down/up until a deal or a walk-out; it always ends within five rounds
  for (let k = 0; k < 6; k++) { E.bindView(s); const n = E.playInfo(s, T0 + 1000).neg; if (n.state !== 'on') break; s = n.final ? E.act(s, { type: 'negAccept' }, T0 + 1000).state : E.act(s, { type: 'negOffer', p: n.dir === 1 ? 70 - k * 15 : 30 + k * 15 }, T0 + 1000).state; }
  E.bindView(s); p = E.playInfo(s, T0 + 1000);
  assert.equal(p.neg.state, 'done', 'negotiation ends');
  assert.ok(E.act(s, { type: 'negStart' }, T0 + 2000).error, 'one negotiation per window');
  // sprint: over capacity is refused, a valid plan ships
  const items = p.sprint.items, cap = p.sprint.cap;
  assert.ok(E.act(s, { type: 'sprint', pick: [0, 1, 2, 3, 4, 5] }, T0 + 2000).error, 'over capacity refused');
  const pick: number[] = []; let used = 0; items.forEach((x: any, i: number) => { if (used + x.pts <= cap) { pick.push(i); used += x.pts; } });
  s = E.act(s, { type: 'sprint', pick }, T0 + 2000).state;
  s = E.act(s, { type: 'draft', pick: [0, 1] }, T0 + 2000).state;
  s = E.act(s, { type: 'explore', i: 0 }, T0 + 2000).state;
  s = E.act(s, { type: 'explore', i: 1 }, T0 + 2000).state;
  assert.ok(E.act(s, { type: 'explore', i: 2 }, T0 + 2000).error, 'two visits per window');
  E.bindView(s); p = E.playInfo(s, T0 + 2000);
  assert.equal(p.left, 1, 'only the skill game is left');
  assert.ok(p.sprint.done && p.sprint.done.sc >= 0 && p.draft.done && p.explore.visits.length === 2);
  const sooner = (m0 - E.monthsInfo(T0 + 2000).inMs + 1000) / 6e4;
  assert.ok(sooner >= 70 && sooner <= 80, 'five activities: about 75 minutes sooner, got ' + sooner);
  const h = E.habitsInfo().map((x: any) => x.k);
  assert.ok(h.includes('craft') && h.includes('curious'), 'the model learned from them: ' + h.join(','));
  assert.equal(E.playInfo(s, T0 + 4 * 36e5).left, 5, 'fresh work in the next window');
});

test('investors keep replying and meeting while game months are paused', () => {
  let s: any = E.newGame({ name: 'F', co: 'F', city: 'Pune', sector: 'saas', year: 2026, seed: 7, now: T0, demo: true } as any).state;
  s = clear(s, T0); s.cash = 5e8; s.mi = 12; s.miU = 0; s.clock = 12 * 120 + 119.5; s.ts = T0;
  s.al = { b: 0, d: Math.floor((T0 + 19800000) / DAY), t: T0 };
  s.fr = { g: s.goal || 0, lead: 'growth', intros: 0, inv: [{ id: 'deccan', st: 'meeting', at: s.clock + 30, warm: 0 }], sheets: [], dd: null, start: s.clock };
  const c0 = s.clock;
  let t = T0;
  for (let i = 0; i < 10; i++) { t += 10_000; s = E.advance(s, t).state; if (s.pending && s.pending.k === 'event') s = E.act(s, { type: 'ev', i: 0 }, t).state; else if (s.pending && s.pending.k !== 'pitch') s = E.act(s, { type: 'dismiss' }, t).state; if (!s.fr || s.fr.inv[0].st !== 'meeting' || (s.pending && s.pending.k === 'pitch')) break; }
  assert.ok(s.clock - c0 < 1, 'game time is paused (no months left)');
  const moved = (s.pending && s.pending.k === 'pitch') || (s.fr && s.fr.inv[0].st !== 'meeting');
  assert.ok(moved, 'the meeting still happened in real time');
});
