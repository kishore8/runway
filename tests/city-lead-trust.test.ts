// Making someone a branch city's lead lifts their trust in the founder once. It used to lift it every time, so making
// and unmaking a lead over and over bought trust for nothing (50 to 80 in six taps).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
import '../lib/engine/content.ts';
const T0 = 1_800_000_000_000;
function company(extra: any = {}): any {
  const s: any = E.newGame({ name: 'Asha', co: 'Works', city: 'Hyderabad', sector: 'insure', year: 2026, seed: 19, now: T0, demo: true } as any).state;
  Object.assign(s, { pending: null, inbox: [], endQ: [], pendingEv: null, nextEvent: 1e9, boardAt: 1e9, crunchAt: 1e9, hold: 1 });
  s.cities = [...new Set([...(s.cities || []), 'Pune', 'Mumbai'])];
  s.ppl = [{ id: 'p9', tr: 'steady', n: 'Uma', role: 'ops', trust: 50, xp: 2, mi: 0, ...extra }, { id: 'p8', tr: 'loyal', n: 'Ravi', role: 'rep', trust: 50, xp: 2, mi: 0 }];
  return s;
}
const lead = (s: any, city: string, id?: string) => { const r = E.act(s, { type: 'cityLead', i: s.cities.indexOf(city), ...(id ? { id } : {}) } as any, s.ts + 10); assert.ok(!r.error, String(r.error)); return r.state as any; };
const trust = (s: any, id = 'p9') => s.ppl.find((p: any) => p.id === id).trust;

test('the first time someone is made a city’s lead, their trust rises by five', () => {
  const s = lead(company(), 'Pune', 'p9');
  assert.equal(s.leads.Pune, 'p9'); assert.equal(trust(s), 55); assert.equal(s.ppl[0].led, s.mi);
  assert.equal(trust(s, 'p8'), 50, 'nobody else’s moves');
});
test('taking them off and putting them back does not raise it again', () => {
  let s = lead(company(), 'Pune', 'p9');
  for (let i = 0; i < 6; i++) { s = lead(s, 'Pune'); assert.equal(s.leads.Pune, undefined); s = lead(s, 'Pune', 'p9'); assert.equal(s.leads.Pune, 'p9'); }
  assert.equal(trust(s), 55);
});
test('nor does moving them from one city to another', () => {
  let s = lead(company(), 'Pune', 'p9'); s = lead(s, 'Mumbai', 'p9');
  assert.deepEqual(s.leads, { Mumbai: 'p9' }); assert.equal(trust(s), 55);
  s = lead(s, 'Pune', 'p8'); assert.equal(trust(s, 'p8'), 55, 'a second person still gets theirs, once');
});
test('someone already leading a city in an older save has had theirs', () => {
  const old = { ...company(), leads: { Pune: 'p9' } };
  let s = lead(old, 'Mumbai', 'p9'); assert.equal(trust(s), 50);
  s = lead(lead(s, 'Mumbai'), 'Pune', 'p9'); assert.equal(trust(s), 50);
});
