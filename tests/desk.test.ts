import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
const T0 = 1_800_000_000_000, DAY = 864e5;

test("the founder's desk: three jobs a day from the company's state, no months used, new jobs tomorrow", () => {
  for (const demo of [false, true]) {
    let s: any = E.newGame({ name: 'A', co: 'K', city: 'Pune', sector: 'saas', year: 2026, seed: 9, now: T0, demo } as any).state;
    E.bindView(s);
    const d = (E as any).deskInfo(T0);
    assert.ok(d && d.list.length === 3, 'three jobs');
    const mi = s.mi, month = s.month, al = JSON.stringify(s.al);
    for (const j of d.list) { const r = E.act(s, { type: 'desk', id: j.id, i: 0 }, T0 + 1000); assert.ok(!r.error, r.error); s = r.state; }
    E.bindView(s);
    const after = (E as any).deskInfo(T0 + 2000);
    assert.ok(after.list.every((x: any) => x.done && x.done.r), 'each shows what happened');
    assert.equal(E.act(s, { type: 'desk', id: d.list[0].id, i: 1 }, T0 + 3000).error, 'done already');
    assert.equal(s.mi, mi); assert.equal(s.month, month); assert.equal(JSON.stringify(s.al), al, 'no months used');
    assert.equal(s.led?.u || 0, 0, 'books still add up');
    E.bindView(s);
    const tomorrow = (E as any).deskInfo(T0 + DAY + 1000);
    assert.ok(tomorrow.list.every((x: any) => !x.done), 'fresh jobs tomorrow');
  }
});
