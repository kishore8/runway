// A co-founder carries more or less of the company with how things stand between the two founders, and one who has
// left carries none. When the story says she leaves, she leaves.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
import * as Bond from '../lib/engine/cofounder-bond.ts';
import { CRISES, WANTS_OUT } from '../lib/engine/crises.ts';

const T0 = 1_800_000_000_000;
function co(trust: number | null, seed = 4) {
  const s: any = E.newGame({ name: 'A', co: 'K', city: 'Pune', sector: 'saas', year: 2026, seed, now: T0, demo: true } as any).state;
  s.wev = Math.floor((Math.floor((T0 + 19800000) / 864e5) + 3) / 7);
  s.nextEvent = 1e8; s.users = 9000; s.aiSup = 0; s.goal = 1;
  s.flags = { ...(s.flags || {}), priya: trust == null ? 'no' : 'cofounder' };
  s.ppl = (s.ppl || []).filter((p: any) => p.role !== 'cofounder');
  if (trust != null) s.ppl.unshift({ id: 'p0', n: E.castName(s, 'priya'), role: 'cofounder', tr: 'cofounder', trust, mi: 0, cities: (s.cities || []).length });
  return s;
}
const cover = (s: any) => { E.bindView(s); return (E as any).supCov(); };
const month = (s: any, now: number) => { s.pending = null; s.clock = 119; s.miU = s.mi; s.ts = now; return E.advance(s, now + 2000).state; };
const CARD: any = CRISES.find((c: any) => c.title === 'Your co-founder wants out');

test('trust decides how much a co-founder carries, on the same two lines as a lead in the fortnight', () => {
  assert.equal(Bond.stance(70), 'carries'); assert.equal(Bond.stance(69), 'even');
  assert.equal(Bond.stance(40), 'even'); assert.equal(Bond.stance(39), 'back');
  assert.ok(Bond.weight(80) > Bond.weight(55) && Bond.weight(55) > Bond.weight(20));
  assert.equal(Bond.weight(55), 1, 'an ordinary partnership is what it always was');
  assert.equal(Bond.LINE.even, '', 'nothing is said when nothing is unusual');
});

test('it is said once, when it changes, and never the same thing twice', () => {
  assert.equal(Bond.turn('Priya', undefined, 'even'), null, 'not on the first month');
  assert.equal(Bond.turn('Priya', 'even', 'even'), null);
  assert.match(Bond.turn('Priya', 'even', 'back')!, /stopped staying late/);
  assert.match(Bond.turn('Priya', 'even', 'carries')!, /picking up what you miss/);
  assert.match(Bond.turn('Priya', 'back', 'even')!, /staying late again/);
  assert.match(Bond.turn('Priya', 'carries', 'even')!, /half, not more/);
});

test('in the company: a trusted co-founder answers more customers than a doubted one, and both more than none', () => {
  const none = cover(co(null)), back = cover(co(20)), even = cover(co(55)), carries = cover(co(85));
  assert.ok(none < back && back < even && even < carries, JSON.stringify({ none, back, even, carries }));
});

test('a co-founder who has left answers nobody', () => {
  const gone = co(85); gone.cofLeft = 1; gone.ppl = gone.ppl.filter((p: any) => p.role !== 'cofounder');
  assert.equal(cover(gone), cover(co(null)), 'the flag that she once joined is not her being here');
});

test('the people page says so under her name, and only when it is unusual', () => {
  const line = (t: number) => (E as any).peopleInfo(co(t)).find((p: any) => p.role === 'cofounder').bond;
  assert.equal(line(85), Bond.LINE.carries); assert.equal(line(55), ''); assert.equal(line(20), Bond.LINE.back);
});

test('through a real month: the log says when she stops staying late, once', () => {
  let s: any = co(55);
  s = month(s, T0 + 4000);
  const p = () => s.ppl.find((x: any) => x.role === 'cofounder');
  assert.equal(p().bond, 'even');
  p().trust = 30;
  s = month(s, T0 + 8000);
  assert.equal(p().bond, 'back');
  const said = () => s.log.filter((l: any) => /stopped staying late/.test(l.m)).length;
  assert.equal(said(), 1);
  s = month(s, T0 + 12000);
  assert.equal(said(), 1, 'not again next month');
});

test('she asks to leave when things have gone wrong between you, not out of a clear sky', () => {
  assert.equal(!!CARD.when(co(60)), false, 'where every partnership starts');
  assert.equal(!!CARD.when(co(WANTS_OUT - 5)), true, 'after you overruled her, or broke what you agreed');
  const left = co(30); left.cofLeft = 1;
  assert.equal(!!CARD.when(left), false, 'she cannot ask twice');
});

test('when the card says she leaves, she leaves: off the people page, with a goodbye, and doing none of the work', () => {
  for (const i of [0, 2]) {
    let s: any = co(40);
    const before = cover(s), name = s.ppl[0].n;
    s.cash = 5e8; s.pending = { k: 'event', e: structuredClone({ ...CARD, when: undefined, dyn: undefined }) };
    const r = E.act(s, { type: 'ev', i }, T0 + 100);
    assert.ok(!r.error, String(r.error)); s = r.state;
    assert.equal(s.cofLeft, 1, CARD.c[i].l);
    assert.ok(!s.ppl.some((p: any) => p.role === 'cofounder' && !p.gone), 'not on the people page');
    assert.ok(s.log.some((l: any) => l.m === `${name} has left K.`), 'the company log says so');
    assert.ok(cover(s) < before, 'and nobody answers her customers');
  }
});

test('every way that card has of her leaving is marked, and the one where she stays is not', () => {
  assert.equal(CARD.c[0].cofGoes, 1, 'a buy-back');
  assert.equal(CARD.c[1].lose.cofGoes, 1, 'vesting sprung on her, and refused');
  assert.equal(CARD.c[1].win.cofGoes, undefined, 'vesting agreed: she stays');
  assert.equal(CARD.c[2].cofGoes, 1, 'she keeps her shares and goes');
  assert.equal(CARD.to.cofGoes, 1, 'the talk you avoided');
});

test('an old save with a co-founder and nothing recorded about the bond plays on as an ordinary partnership', () => {
  const s: any = co(60); delete s.ppl[0].bond;
  const a = month(JSON.parse(JSON.stringify(s)), T0 + 4000);
  assert.equal(a.ppl.find((p: any) => p.role === 'cofounder').bond, 'even');
  assert.ok(!a.log.some((l: any) => /staying late|picking up|half, not more/.test(l.m)), 'nothing announced');
});
