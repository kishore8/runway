import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as VO from '../lib/engine/voices.ts';

const base = { from: 'Your sales team', text: 'You have passed on 3 fair bets in a row.' };

test('the co-founder tells the founder when the cash will end; without one the adviser does, then the accountant', () => {
  assert.deepEqual(VO.accountant({ cofounder: 'Harleen Kapoor', adviser: 'Neha' }), { from: 'Harleen Kapoor', opens: 'Harleen ran the last six months forward.' });
  assert.equal(VO.accountant({ adviser: 'Neha' }).from, 'Neha');
  assert.equal(VO.accountant({}).from, 'Your accountant');
});

test('the first customer, the first hire and the lead investor bring the news when they are still around', () => {
  const c = { buyer: 'Kavya', firstHire: 'Tanya Verma', investor: 'Rahul Khanna' };
  const r = VO.caution('rival', c, base);
  assert.equal(r.from, 'Kavya, your first customer'); assert.match(r.text, /^Kavya forwarded you the offer they were sent\. You have passed/);
  const t = VO.caution('talent', c, base);
  assert.equal(t.from, 'Tanya Verma'); assert.match(t.text, /^Tanya, your first hire, told you/);
  assert.equal(VO.caution('board', c, base).from, 'Rahul Khanna');
});

test('nobody speaks who has left: the message falls back to the role', () => {
  assert.deepEqual(VO.caution('rival', {}, base), base);
  assert.deepEqual(VO.caution('talent', { buyer: 'Kavya' }, base), base);
  assert.deepEqual(VO.caution('board', { firstHire: 'Tanya Verma' }, base), base);
});

/* ---- through the engine ---- */
const E: any = await import('../lib/engine/core.ts');
const T0 = 1_800_000_000_000;
function campus(o: any = {}) {
  const s: any = E.newGame({ name: 'A', co: 'K', city: 'Pune', sector: 'saas', year: 2026, seed: 9, now: T0, demo: true } as any).state;
  s.phase = 'hq'; s.pending = null; Object.assign(s, o); E.bindView(s); return s;
}

test('the engine only names people who are still in the company', () => {
  const s = campus({ firstHireId: 'p1', firstOrder: { buyer: 'Kavya' }, ppl: [{ id: 'p0', n: 'Harleen Kapoor', role: 'cofounder' }, { id: 'p1', n: 'Tanya Verma', role: 'eng' }] });
  let c = E.castNow();
  assert.equal(c.cofounder, 'Harleen Kapoor'); assert.equal(c.firstHire, 'Tanya Verma'); assert.equal(c.buyer, 'Kavya'); assert.equal(c.investor, null, 'no investor yet');
  s.ppl[1].gone = 1; s.ppl[0].gone = 1; E.bindView(s); c = E.castNow();
  assert.equal(c.firstHire, null); assert.equal(c.cofounder, null);
});

test('the cash warning comes from the co-founder by name', () => {
  const s = campus({ mi: 30, cash: 10_000_000, ppl: [{ id: 'p0', n: 'Harleen Kapoor', role: 'cofounder' }] });
  s.fin.months = Array.from({ length: 6 }, (_, i) => ({ m: i, rev: 2e6, net: -1e6, ebitda: -1e6, pbt: -1e6, oneoff: 0 }));
  E.bindView(s); E.outlookNow();
  const m = s.inbox.find((x: any) => /cash lasts about/.test(x.title));
  assert.equal(m.from, 'Harleen Kapoor'); assert.match(m.text, /^Harleen ran the last six months forward\./);
});
