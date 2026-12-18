import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
import { indiaRe } from '../lib/engine/countries/base.ts';
import { Action } from '../lib/game/action-schema.ts';

/* The first workplace, first order, first hire and the rival, crisis and investor that follow are written
   in the engine, not in the country packs. Outside India they must still read as local once the screen
   has translated them (the browser runs every string through locText). */
const now = 1_800_000_000_000;
function texts(v: any, out: string[] = []) {
  if (typeof v === 'string') out.push(v);
  else if (Array.isArray(v)) v.forEach(x => texts(x, out));
  else if (v && typeof v === 'object') for (const k of Object.keys(v)) if (!['id', 'beat', 'flag', 'fx', 'tr'].includes(k)) texts(v[k], out);
  return out;
}
function opening(country: string, sector: string, city: string, seed: number, partner: boolean) {
  const seen: any[] = [];
  let s: any = E.newGame({ name: 'Sam Reed', co: 'Daybreak', city, sector, year: 2026, seed, now, country, origin: 'laidoff' } as any).state;
  const move = (a: any) => { const r = E.act(s, Action.parse(a), now); assert.ok(!r.error, `${country} ${sector}: ${a.type} ${r.error}`); s = JSON.parse(JSON.stringify(r.state)); };
  move({ type: 'dismiss' });
  seen.push(E.workplaceInfo(s));
  move({ type: 'workplace', i: seed % 3 }); move({ type: 'doors' });
  E.bindView(s);
  const order = E.firstOrderInfo()!;
  assert.ok(order, `${country} ${sector}: no first order`);
  seen.push(order);
  move({ type: 'firstOrder', i: 0, t: String(order.price) });
  move({ type: 'choose', i: partner ? 0 : 1 });
  s.cash = 5_000_000; s.led.bal = s.cash; s.fin.cur.start = s.cash;
  E.bindView(E.publicState(s));
  const hire = E.firstHireInfo()!;
  assert.ok(hire, `${country} ${sector}: no first interview`);
  seen.push(hire);
  move({ type: 'firstHire', i: seed % 2, on: true, t: '1' });
  for (let i = 0; i < 4; i++) {
    move({ type: 'next', pilot: true });
    if (s.pending) break;
    if (s.card === 'arc') seen.push(s.arcCard);
    move({ type: 'choose', i: (seed + i) % 3 });
    seen.push(s.out && { t: s.out.t, pick: s.out.pick });
  }
  seen.push((s.storyPages || []).map((p: any) => [p.title, p.line]));
  return { s, order, hire, seen };
}

for (const id of Object.keys(E.PACKS)) {
  test(`country ${id}: the new opening reads as local in every business`, () => {
    const pack = (E.PACKS as any)[id], RE = indiaRe(pack);
    E.setCountry(id);
    const sectors = E.SECTORS.filter((x: any) => !x.hidden).map((x: any) => x.id);
    const local = new Set(Object.values(pack.pools).flatMap((p: any) => [...p.f, ...p.m]));
    sectors.forEach((sector: string, n: number) => {
      const { order, hire, seen } = opening(id, sector, pack.cities[n % pack.cities.length], 3 + n, n % 2 === 0);
      assert.ok(local.has(order.buyer), `${id} ${sector}: the first buyer "${order.buyer}" is not a local name`);
      for (const c of hire.choices) assert.ok(!(c.n + ' ').startsWith(order.buyer + ' '), `${id} ${sector}: the buyer and a candidate share the name ${order.buyer}`);
      for (const t of texts(seen)) {
        const shown = E.locText(t), m = shown.match(RE);
        assert.equal(m, null, `${id} ${sector}: "${m && m[0]}" in "${shown.slice(0, 140)}"`);
      }
    });
    E.setCountry('in');
  });
}

test('India keeps its first buyers, and none shares a first name with the co-founder or a candidate', () => {
  const names = ['Nisha', 'Arun', 'Farah', 'Dev', 'Kavya', 'Imran'];
  for (let seed = 1; seed <= 40; seed++) {
    const city = E.CITIES[seed % E.CITIES.length];
    let s: any = E.newGame({ name: 'Asha ' + seed, co: 'Daybreak' + seed, city, sector: 'saas', year: 2026, seed, now, country: 'in', origin: 'laidoff' } as any).state;
    for (const a of [{ type: 'dismiss' }, { type: 'workplace', i: 0 }, { type: 'doors' }]) s = E.act(s, Action.parse(a), now).state;
    assert.ok(names.includes(s.workplace.lead));
    assert.ok(!(s.cast.priya + ' ').startsWith(s.workplace.lead + ' '));
    E.bindView(s);
    s = E.act(s, Action.parse({ type: 'firstOrder', i: 1, t: String(E.firstOrderInfo()!.price) }), now).state;
    s = E.act(s, Action.parse({ type: 'choose', i: 1 }), now).state;
    s.cash = 5_000_000; s.led.bal = s.cash;
    E.bindView(E.publicState(s));
    for (const c of E.firstHireInfo()!.choices) assert.ok(!(c.n + ' ').startsWith(s.workplace.lead + ' '));
  }
});
