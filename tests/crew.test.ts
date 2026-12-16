// People you collect: people level up with you, use their abilities, and the best follow you to the next company.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
import { lvlOf, crewFrom, mergeCrew, alumniFor, cooldown, monthXP } from '../lib/engine/crew.ts';
const T0 = 1_800_000_000_000;
const game = (o: any = {}) => { const s: any = E.newGame({ name: 'A', co: 'K', city: 'Pune', sector: 'saas', year: 2026, seed: 5, now: T0, demo: true, ...o } as any).state; s.wev = Math.floor((Math.floor((T0 + 19800000) / 864e5) + 3) / 7); return s; };

test('levels come from experience; trust speeds it up; abilities recharge faster at higher levels', () => {
  assert.equal(lvlOf(0), 1); assert.equal(lvlOf(6), 2); assert.equal(lvlOf(42), 5);
  assert.equal(monthXP(80), 2); assert.equal(monthXP(50), 1); assert.equal(monthXP(20), 0);
  assert.ok(cooldown('eng', 5) < cooldown('eng', 1));
});

test('who joins the crew, and who offers to come back', () => {
  const ppl = [{ n: 'Asha', role: 'eng', tr: 'calm', trust: 80, xp: 3 }, { n: 'Ravi', role: 'rep', tr: 'lone', trust: 30, xp: 2 }, { n: 'Meera', role: 'sup', tr: 'mentor', trust: 40, xp: 20 }, { n: 'Priya', role: 'cofounder', tr: 'cofounder', trust: 90, xp: 50 }];
  const c = crewFrom(ppl, 'K', '2026-12-08');
  assert.deepEqual(c.map((x) => x.n).sort(), ['Asha', 'Meera'], 'trusted you, or reached level 3; never the co-founder');
  const m = mergeCrew([{ ...c[0], xp: 1 }], c);
  assert.equal(m.length, 2, 'one entry per person');
  assert.equal(alumniFor(m)[0].n, 'Meera', 'the most experienced first');
});

test('using an ability: it works, then recharges', () => {
  let s: any = game(); E.bindView(s);
  s.ppl = [{ id: 'p1', n: 'Asha', role: 'mkt', tr: 'calm', trust: 70, mi: 0, xp: 14 }];
  const h0 = s.hype;
  let r = E.act(s, { type: 'pplUse', id: 'p1' } as any, T0 + 1000); assert.ok(!r.error, String(r.error)); s = r.state;
  assert.ok(s.hype > h0, 'a viral post adds buzz');
  const p: any = E.peopleInfo(s)[0];
  assert.equal(p.lvl, 3); assert.ok(p.ab.wait > 0, 'recharging');
  assert.ok(E.act(s, { type: 'pplUse', id: 'p1' } as any, T0 + 2000).error, 'not again so soon');
});

test('people from your last company offer to join again, keeping their level', () => {
  let s: any = game({ alumni: [{ n: 'Meera', role: 'sup', tr: 'mentor', xp: 20, co: 'OldCo' }] }); s.cash = 5e8;
  let now = T0, m: any = null;
  for (let k = 0; k < 900 && !m; k++) {
    now += 30_000; s = E.advance(s, now).state;
    m = (s.inbox || []).find((x: any) => x.alum && !x.res);
    if (s.pending) s = E.act(s, s.pending.k === 'event' ? { type: 'ev', i: 0 } : s.pending.k === 'scene' && s.pending.choices ? { type: 'scene', i: 0 } : { type: 'dismiss' }, now).state;
  }
  assert.ok(m, 'Meera wrote'); assert.match(m.title, /Meera wants to work with you again/);
  s = E.act(s, { type: 'msg', id: m.id, i: 0 } as any, now).state;
  assert.ok((s.pend || []).some((p: any) => p.alum && p.alum.n === 'Meera'), 'she is on her way');
  for (let k = 0; k < 900 && !(s.ppl || []).some((p: any) => p.n === 'Meera'); k++) {
    now += 30_000; s = E.advance(s, now).state;
    if (s.pending) s = E.act(s, s.pending.k === 'event' ? { type: 'ev', i: 0 } : s.pending.k === 'scene' && s.pending.choices ? { type: 'scene', i: 0 } : { type: 'dismiss' }, now).state;
  }
  const meera: any = (E.peopleInfo(s) as any[]).find((p) => p.n === 'Meera');
  assert.ok(meera && meera.lvl >= 3, 'she kept her level');
});

test('"Say the budget is not there" costs 8 trust if they stay, 15 if they leave', async () => {
  const { ASKS } = await import('../lib/engine/people.ts') as any;
  const seen = new Set<string>();
  for (let seed = 1; seed <= 40 && seen.size < 2; seed++) {
    const s: any = game({ seed });
    if (!s.clim) continue;
    const p = { id: 'p1', n: 'Asha', role: 'eng', tr: 'ambitious', trust: 60, mi: 0, lvl: 1, xp: 0 };
    s.ppl = [p];
    const ask = ASKS.ambitious(p, { sal: 50000 });
    s.inbox = [{ ...ask, id: 'test-ask', pid: 'p1', from: 'Asha', mi: s.mi || 0, read: 0 }];
    const r = E.act(s, { type: 'msg', id: 'test-ask', i: 3 }, T0 + 1000);
    const after = (r.state.ppl || []).find((x: any) => x.id === 'p1');
    if (after) { assert.equal(after.trust, 52, 'stayed: -8'); seen.add('stay'); }
    else seen.add('leave');
  }
  assert.ok(seen.has('stay'), 'the stay outcome happened in 40 tries');
});

test('former team members only rejoin a company in their own country', () => {
  const ng = crewFrom([{ n: 'Tunde', role: 'eng', tr: 'calm', trust: 90, xp: 30 }], 'LagosCo', '2026-12-01', 'ng');
  const ind = crewFrom([{ n: 'Asha', role: 'rep', tr: 'calm', trust: 90, xp: 10 }], 'PuneCo', '2026-12-02', 'in');
  const crew = mergeCrew(ng, ind);
  assert.deepEqual(alumniFor(crew, 'in').map((r) => r.n), ['Asha']);
  assert.deepEqual(alumniFor(crew, 'ng').map((r) => r.n), ['Tunde']);
  assert.equal(alumniFor([{ n: 'Old', role: 'eng', tr: 'x', lvl: 2, xp: 9, co: 'A', at: 'x' }], 'in').length, 0, 'rows with no country are not guessed');
});

test('a returning colleague is not invited again and again (no desk used to loop the invitation)', () => {
  let s: any = game({ alumni: [{ n: 'Meera', role: 'sup', tr: 'mentor', xp: 20, co: 'OldCo' }] }); s.cash = 5e8;
  let now = T0; const seen = new Set<string>();
  for (let k = 0; k < 2400; k++) {
    now += 30_000; s = E.advance(s, now).state;
    for (const x of (s.inbox || [])) if (x.alum) seen.add(String(x.id));
    const m = (s.inbox || []).find((x: any) => x.alum && !x.res);
    /* every desk is taken when she says yes: placeholder hires that never arrive */
    if (m) { s.pend = [...(s.pend || []), ...Array.from({ length: 80 }, () => ({ r: 'sup', at: 9e15 }))]; s = E.act(s, { type: 'msg', id: m.id, i: 0 } as any, now).state; }
    if (s.pending) s = E.act(s, s.pending.k === 'event' ? { type: 'ev', i: 0 } : s.pending.k === 'scene' && s.pending.choices ? { type: 'scene', i: 0 } : { type: 'dismiss' }, now).state;
  }
  assert.ok(seen.size >= 1 && seen.size <= 2, `Meera was invited ${seen.size} times`);
  // and while she waits for a desk she is not re-invited
  let w: any = game({ alumni: [] }); w.alumni = [{ n: 'Ravi', role: 'sup', tr: 'mentor', xp: 5, co: 'OldCo', after: 999 }]; w.cash = 5e8;
  let t = T0; for (let k = 0; k < 600; k++) { t += 30_000; w = E.advance(w, t).state; if (w.pending) w = E.act(w, w.pending.k === 'event' ? { type: 'ev', i: 0 } : w.pending.k === 'scene' && w.pending.choices ? { type: 'scene', i: 0 } : { type: 'dismiss' }, t).state; }
  assert.ok(!(w.inbox || []).some((x: any) => x.alum), 'not invited while waiting');
});
