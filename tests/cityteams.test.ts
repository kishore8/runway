// HQ and city teams: city offices seat their own sales, support, operations and marketing people; a city with no
// team brings in half the growth; a city lead counts as one of the team.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
const T0 = 1_800_000_000_000;

function twoCities() {
  const s: any = E.newGame({ name: 'A', co: 'K', city: 'Pune', sector: 'saas', year: 2026, seed: 21, now: T0, demo: true } as any).state;
  s.wev = Math.floor((Math.floor((T0 + 19800000) / 864e5) + 3) / 7);
  s.cities = ['Pune', 'Mumbai']; s.b.push({ t: 'hq', lvl: 2, i: E.PLOT + E.HQI, s: 0, up: 0 }); s.cash = 5e8; s.hype = 90; s.morale = 90;
  return s;
}
const join = (s: any) => { for (const p of s.pend) p.at = 0; return E.advance(s, T0 + 60_000).state; };

test('a city office seats its own team (2 desks, +2 a level), outside the HQ limit', () => {
  const s = twoCities(); E.bindView(s);
  const t: any = (E as any).cityTeams(s);
  const mum = t.find((x: any) => x.city === 'Mumbai');
  assert.equal(mum.desks, 6); assert.equal(mum.used, 0); assert.equal(mum.health, 0);
  assert.ok(E.seats() >= 6 + 6);
});

test('hiring for a city puts the person there; central roles stay at HQ', () => {
  let s: any = twoCities();
  let r = E.act(s, { type: 'hire', r: 'rep', i: 1 } as any, T0); assert.ok(!r.error, r.error); s = r.state;
  assert.equal(s.pend.at(-1).c, 'Mumbai');
  s = join(s); assert.equal(s.place.Mumbai.rep, 1);
  const t: any = (E as any).cityTeams(s); assert.ok(t.find((x: any) => x.city === 'Mumbai').health > 0);
  r = E.act(s, { type: 'hire', r: 'eng', i: 1 } as any, T0 + 70_000); assert.equal(r.error, 'central role');
});

test('a city lead counts as one of the team, and letting someone go from a city frees its desk', () => {
  let s: any = twoCities(); s.ppl = [{ id: 'p1', n: 'Tarun Singh', role: 'rep', tr: 'steady', trust: 60, mi: 0, xp: 0 }];
  let r = E.act(s, { type: 'cityLead', i: 1, id: 'p1' } as any, T0); assert.ok(!r.error, r.error); s = r.state;
  assert.equal(s.leads.Mumbai, 'p1');
  E.bindView(s); assert.ok((E as any).cityTeams(s).find((x: any) => x.city === 'Mumbai').health > 0);
  s = E.act(s, { type: 'hire', r: 'sup', i: 1 } as any, T0 + 1000).state; s = join(s);
  assert.equal(s.place.Mumbai.sup, 1);
  s = E.act(s, { type: 'fire', r: 'sup', i: 1 } as any, T0 + 70_000).state;
  assert.equal(s.place.Mumbai.sup, 0);
});

test('when HQ is full, a plain hire for a city role goes to a city with a free desk', () => {
  let s: any = twoCities(); E.bindView(s);
  const hd = (E as any).seatInfo(s).cities.find((x: any) => x.city === 'Pune').desks;
  s.staff = { ...s.staff, eng: hd - (E.heads() - (s.staff.eng || 0)) }; E.bindView(s);
  const r = E.act(s, { type: 'hire', r: 'rep' } as any, T0); assert.ok(!r.error, r.error);
  assert.equal(r.state.pend.at(-1).c, 'Mumbai');
});

test('an HQ with more people than desks moves city roles to a city with room, and an engineer cannot join a full HQ', () => {
  let s: any = twoCities(); E.bindView(s);
  const hd = (E as any).seatInfo(s).cities.find((x: any) => x.city === 'Pune').desks;
  s.staff = { ...s.staff, rep: 3, eng: hd - 1 }; s.place = {}; E.bindView(s);   // HQ two over its desks
  s = E.advance(s, T0 + 1000).state;
  assert.equal(s.place.Mumbai.rep, 2, 'two sales reps moved to Mumbai');
  const t: any = (E as any).cityTeams(s); const pune = t.find((x: any) => x.city === 'Pune');
  assert.ok(pune.used <= pune.desks, `${pune.used} of ${pune.desks}`);
  const r = E.act(s, { type: 'hire', r: 'eng' } as any, T0 + 2000); assert.equal((r.state || s).pend.filter((p: any) => p.r === 'eng').length, 0, 'no engineer joins a full HQ');
});

test('a story that hires a finance lead does not seat them in a full HQ', () => {
  let s: any = twoCities(); E.bindView(s);
  const hd = (E as any).seatInfo(s).cities.find((x: any) => x.city === 'Pune').desks;
  s.staff = { ...s.staff, eng: hd - (E.heads() - (s.staff.eng || 0)) }; E.bindView(s);
  s.inbox = [{ id: 'b1', from: 'Board', title: 'wants a finance lead', text: 't', mi: s.mi || 0, exp: 99, c: [{ l: 'Hire a finance lead', hire: 'fin', fx: {}, t: 'ok' }] }];
  const before = s.pend.length; const r = E.act(s, { type: 'msg', id: 'b1', i: 0 } as any, T0);
  const after = (r.state || s); E.bindView(after); E.advance(after, T0 + 1);
  assert.equal(after.pend.filter((p: any) => p.r === 'fin' && !p.c).length, 0, 'no finance lead squeezed into HQ');
});
