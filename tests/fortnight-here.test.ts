// The fortnight's work, in the building it is done in (lib/client/fortnight-here.ts): where each piece belongs, what
// the building shows, and that starting it from the building is a move the fortnight's own rules accept.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
import '../lib/engine/content.ts';
import { play } from './sim.ts';
import { Action } from '../lib/game/action-schema.ts';
import { HOME, didAt, fortnightDone, fortnightHere, homeOf, waiting, whenOf, workAt } from '../lib/client/fortnight-here.ts';
const X = E as any;

const here = [{ i: 0, t: 'hq', lvl: 2 }, { i: 1, t: 'sales', lvl: 1 }, { i: 2, t: 'farm', lvl: 1 }, { i: 3, t: 'lab', lvl: 1 }, { i: 4, t: 'hub', lvl: 0 }];
const kit = { esc: (s: any) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'), money: (n: number) => '₹' + n };

test('each kind of fortnight work has a building, and falls back to headquarters where that building is not built', () => {
  assert.equal(homeOf('full-fix', here, 2)!.i, 3); assert.equal(homeOf('narrow-fix', here, 2)!.i, 3);
  assert.equal(homeOf('call-customers', here, 2)!.i, 1, 'the hub is not finished: the sales office');
  assert.equal(homeOf('call-customers', [...here.slice(0, 4), { i: 4, t: 'hub', lvl: 1 }], 2)!.i, 4);
  assert.equal(homeOf('promotion', here, 2)!.i, 1); assert.equal(homeOf('big-account', here, 2)!.i, 1);
  assert.equal(homeOf('prepare-review', here, 2)!.i, 0); assert.equal(homeOf('work-weekend', here, 2)!.i, 0); assert.equal(homeOf('overtime', here, 2)!.i, homeOf('lend-support', here, 2)!.i, 'overtime is worked where customers are looked after');
  const noLab = here.filter((b) => b.t !== 'lab');
  assert.equal(homeOf('full-fix', noLab, 2)!.i, 2, 'no lab: the fix is built at the works');
  assert.equal(homeOf('full-fix', noLab, null)!.i, 0, 'and with no works of its own, at headquarters');
  assert.equal(homeOf('something new', here, 2)!.i, 0, 'work this file has not heard of is not lost');
  assert.equal(homeOf('full-fix', [], 2), null);
});
test('half-days are named as days of the fortnight', () => {
  assert.equal(whenOf(0), 'Monday'); assert.equal(whenOf(1), 'Monday afternoon'); assert.equal(whenOf(8), 'Friday');
  assert.equal(whenOf(10), 'Monday of week two'); assert.equal(whenOf(19), 'Friday afternoon of week two');
});

/* a real fortnight, from a company the simulator played until one was offered */
let real: any = null;
play(6001, 'diligent', 'qcom', 'Hyderabad', 2026, 'in', undefined, { maxMi: 60, onStep: (s: any) => { if (!real && s.fn?.cur?.st === 'plan' && !s.pending) real = structuredClone(s); } } as any);
const info = (s: any) => (X.bindView(s), X.fortnightInfo());
const built = (s: any) => s.b.filter((b: any) => b.lvl > 0).map((b: any) => ({ i: b.i, t: b.t, lvl: b.lvl }));

test('every piece of a real fortnight is shown in exactly one building, and every kind the game has is given a home', () => {
  assert.ok(real, 'the simulator reached a fortnight');
  const f = info(real), b = built(real), works = (X.worksInfo() || {}).i;
  const seen = b.flatMap((x: any) => workAt(f, b, works, x.i).map((a: any) => a.id)).sort();
  assert.deepEqual(seen, f.cur.actions.map((a: any) => a.id).sort());
  for (const a of f.cur.actions) assert.ok(HOME[a.id], `${a.id} has no home building in fortnight-here.ts`);
  assert.deepEqual(workAt({ st: 'none', cur: null }, b, works, b[0].i), []);
  assert.deepEqual(workAt(null, b, works, b[0].i), []);
});
test('starting work from its building is a move the fortnight accepts: the founder’s own, or handed to the lead', () => {
  const f = info(real);
  let own = 0, handed = 0;
  for (const a of f.cur.actions) {
    if (a.slots.length) {
      const r = E.act(real, Action.parse({ type: 'fortnight', do: 'add', a: a.id, s: a.slots[0], rev: f.cur.rev }), real.ts + 10);
      assert.equal(r.error, undefined, a.id);
      const item = info(r.state).cur.actions.find((x: any) => x.id === a.id).item;
      assert.equal(item.s, a.slots[0]); assert.ok(!item.by); own++;
    }
    if (a.hand?.slots.length) {
      const r = E.act(real, Action.parse({ type: 'fortnight', do: 'add', a: a.id, s: a.hand.slots[0], rev: f.cur.rev, by: 1 }), real.ts + 10);
      assert.equal(r.error, undefined, a.id + ' handed');
      assert.equal(info(r.state).cur.actions.find((x: any) => x.id === a.id).item.by, a.hand.to); handed++;
    }
  }
  assert.ok(own >= 3 && handed >= 1, `${own} of the founder's own and ${handed} handed over were tried`);
});
test('the building shows each piece with what it takes, and a button for each way the rules allow', () => {
  const f = info(real), b = built(real), works = (X.worksInfo() || {}).i;
  const fix = f.cur.actions.find((a: any) => a.id === 'full-fix'), lab = homeOf('full-fix', b, works)!;
  const h = fortnightHere(f, workAt(f, b, works, lab.i), kit);
  assert.match(h, /This fortnight, here · not begun yet/);
  assert.ok(h.includes(`<b>${kit.esc(fix.n)}</b>`));
  assert.ok(h.includes(`data-act="fnHere" data-v="full-fix|${fix.slots[0]}">Do it from ${whenOf(fix.slots[0])}</button>`));
  assert.ok(h.includes(`data-act="fnHere" data-v="full-fix|${fix.hand.slots[0]}|1">Hand it to ${kit.esc(fix.hand.to)} from ${whenOf(fix.hand.slots[0])}</button>`));
  assert.match(h, /Handed over, it takes a day longer\./);
  assert.match(h, /data-act="fortnightOpen">The whole fortnight<\/button>/);
  const hq = fortnightHere(f, workAt(f, b, works, homeOf('work-weekend', b, works)!.i), kit);
  assert.match(hq, /data-v="work-weekend\|\d+">Plan it<\/button>/, 'work that takes none of the founder’s half-days is not given a start day');
  assert.equal(fortnightHere(f, [], kit), '');
});
test('work already placed says so and offers nothing; work the rules refuse says why', () => {
  const f = info(real), fix = f.cur.actions.find((a: any) => a.id === 'full-fix');
  const placed = info(E.act(real, Action.parse({ type: 'fortnight', do: 'add', a: 'full-fix', s: fix.hand.slots[0], rev: f.cur.rev, by: 1 }), real.ts + 10).state);
  const h = fortnightHere(placed, placed.cur.actions.filter((a: any) => a.id === 'full-fix'), kit);
  assert.ok(h.includes(`<em>Planned · from ${whenOf(fix.hand.slots[0])} · ${kit.esc(fix.hand.to)} has it</em>`), h);
  assert.ok(!h.includes('data-act="fnHere"'));
  const refused = fortnightHere({ st: 'plan', cur: { actions: [{ id: 'promotion', n: 'Run an offer', halfDays: 1, cash: 500, with: [], slots: [], hand: null, why: 'There is not enough money in the bank for it.' }] } }, [{ id: 'promotion', n: 'Run an offer', halfDays: 1, cash: 500, with: [], slots: [], hand: null, why: 'There is not enough money in the bank for it.' }], kit);
  assert.match(refused, /There is not enough money in the bank for it\./); assert.ok(!refused.includes('fnHere'));
  const held = fortnightHere({ st: 'run', cur: { hold: 'x', actions: [] } }, [{ id: 'full-fix', n: '<b>Fix', halfDays: 2, with: [], slots: [2], hand: null }], kit);
  assert.match(held, /Read what you found on the calls first\./); assert.ok(!held.includes('<b>Fix') && !held.includes('fnHere'));
});

/* ---- from outside ---- */
test('a building wears a sign while fortnight work that could still be placed there waits, and takes it off when it is placed', () => {
  const f = info(real), b = built(real), works = (X.worksInfo() || {}).i;
  const w = waiting(f, b, works);
  assert.deepEqual(w.map((x) => x.i).sort(), [...new Set(f.cur.actions.map((a: any) => homeOf(a.id, b, works)!.i))].sort(), 'every building with work on offer, once');
  assert.equal(w.reduce((n, x) => n + x.n, 0), f.cur.actions.length);
  const lab = homeOf('full-fix', b, works)!, fix = f.cur.actions.find((a: any) => a.id === 'full-fix');
  const sign = w.find((x) => x.i === lab.i)!;
  assert.equal(sign.n, 1); assert.equal(sign.label, `Fortnight · ${fix.n}`, 'a name that fits is shown in full'); assert.equal(sign.why, fix.n);
  assert.equal(waiting({ st: 'plan', cur: { actions: [{ id: 'call-customers', n: 'Call five customers who complained', s: 'Calls', slots: [0], hand: null }] } }, b, works)[0].label, 'Fortnight · Calls', 'a long one by its short name');
  const hq = w.find((x) => x.i === homeOf('prepare-review', b, works)!.i)!;
  assert.equal(hq.label, 'Fortnight · 2 things to plan');
  /* place the fix: the lab's sign comes off, the others stay */
  const placed = info(E.act(real, Action.parse({ type: 'fortnight', do: 'add', a: 'full-fix', s: fix.slots[0], rev: f.cur.rev }), real.ts + 10).state);
  const after = waiting(placed, b, works);
  assert.ok(!after.some((x) => x.i === lab.i)); assert.ok(after.length >= 1);
});
test('no sign with no fortnight on, while there is something to read first, or for work the rules refuse', () => {
  const b = built(real);
  assert.deepEqual(waiting(null, b, null), []); assert.deepEqual(waiting({ st: 'none', cur: null }, b, null), []);
  const one = (over: any) => ({ id: 'promotion', n: 'Run an offer', s: 'Offer', slots: [2], hand: null, ...over });
  assert.equal(waiting({ st: 'plan', cur: { actions: [one({})] } }, b, null).length, 1);
  assert.deepEqual(waiting({ st: 'plan', cur: { hold: 'found', actions: [one({})] } }, b, null), [], 'read what was found first');
  assert.deepEqual(waiting({ st: 'plan', cur: { actions: [one({ slots: [], why: 'no money' })] } }, b, null), [], 'refused: nothing to start');
  assert.deepEqual(waiting({ st: 'plan', cur: { actions: [one({ item: { s: 2, st: 'set' } })] } }, b, null), [], 'already placed');
  assert.deepEqual(waiting({ st: 'done', cur: { actions: [one({})] } }, b, null), []);
  assert.equal(waiting({ st: 'run', cur: { actions: [one({ slots: [], hand: { to: 'Kabir', slots: [4] } })] } }, b, null).length, 1, 'work only the lead could still take counts');
});

/* ---- beginning it from a building, and reading what it did there afterwards ---- */
const fsend = (s: any, a: any) => E.act(s, Action.parse({ type: 'fortnight', rev: info(s).cur.rev, ...a }), s.ts + 10);
const panels = (s: any) => { const f = info(s), b = built(s), works = (X.worksInfo() || {}).i; return b.map((x: any) => fortnightHere(f, workAt(f, b, works, x.i), kit)).filter(Boolean); };

test('with nothing on the plan there is nothing to begin; once something is placed, every building with its work offers to begin it', () => {
  const before = panels(real);
  assert.ok(before.length, 'buildings with fortnight work'); for (const h of before) assert.ok(!h.includes('data-act="fnBegin"'));
  const f = info(real), a = f.cur.actions.find((x: any) => x.slots?.length);
  const r = fsend(real, { do: 'add', a: a.id, s: a.slots[0] }); assert.equal(r.error, undefined);
  const after = panels(r.state);
  assert.ok(after.length);
  for (const h of after) assert.ok(h.includes('<button type="button" class="btn sm" data-act="fnBegin">Begin the fortnight</button><span class="muted">1 thing is on the plan across the company. Once it begins the days run.</span>'), h.slice(0, 200));
});
test('the begin button sends the move the calendar page sends, the fortnight runs, and the button is gone', () => {
  const f = info(real), a = f.cur.actions.find((x: any) => x.slots?.length);
  let s = fsend(real, { do: 'add', a: a.id, s: a.slots[0] }).state;
  const r = fsend(s, { do: 'begin' }); assert.equal(r.error, undefined); s = r.state;
  assert.equal(info(s).st, 'run');
  for (const h of panels(s)) { assert.ok(!h.includes('fnBegin')); assert.ok(h.includes('<small>This fortnight, here</small>')); }
});
test('in the month it ends, each building says what was done there and who had it, with the receipt’s line', () => {
  const f = info(real), a = f.cur.actions.find((x: any) => x.slots?.length);
  let s = fsend(fsend(real, { do: 'add', a: a.id, s: a.slots[0] }).state, { do: 'begin' }).state;
  for (let k = 0; k < 600 && info(s).st === 'run'; k++) {
    s = (E as any).advance({ ...s, pending: null, pendingEv: null }, s.ts + 3000, 'live').state;
    if (info(s).st === 'run' && info(s).cur.hold) s = fsend(s, { do: 'go' }).state; // read what was found, and carry on
  }
  const after = info(s);
  assert.notEqual(after.st, 'run', 'the fortnight ran to its end'); assert.ok(after.last && after.fresh, 'and ended this month');
  assert.ok(after.last.did.some((d: any) => d.id === a.id), 'the piece that was planned is in what it did');
  for (const d of after.last.did) { assert.equal(typeof d.n, 'string'); assert.equal(typeof d.done, 'boolean'); assert.ok(HOME[d.id]); }
  const b = built(s), works = (X.worksInfo() || {}).i;
  const shown = b.flatMap((x: any) => didAt(after, b, works, x.i).map((d: any) => d.id)).sort();
  assert.deepEqual(shown, after.last.did.map((d: any) => d.id).sort(), 'each piece in exactly one building');
  const home = homeOf(a.id, b, works)!, h = fortnightDone(after, didAt(after, b, works, home.i), kit);
  assert.match(h, /^<section class="fh" aria-label="The fortnight that just ended, here"><small>The fortnight that just ended, here<\/small><ul><li><b>/);
  assert.ok(h.includes(`<b>${kit.esc(a.n)}</b><em>`)); assert.match(h, /<em>(Done|Not finished)( · .+ had it)?<\/em>/);
  assert.ok(h.includes(`<p>${kit.esc(after.last.line)}</p>`)); assert.ok(h.includes('data-act="fortnightOpen">What it came to</button>'));
  assert.equal(fortnightDone(after, [], kit), '', 'a building with none of it shows nothing');
});
test('the list of what it did is for the month it ended only, and never beside a new fortnight', () => {
  const did = [{ id: 'full-fix', n: 'Fix it', done: true, by: 'Sreya' }], last = { line: 'x', did };
  assert.equal(didAt({ st: 'none', cur: null, last, fresh: true }, here, 2, 3).length, 1);
  assert.deepEqual(didAt({ st: 'none', cur: null, last, fresh: false }, here, 2, 3), []);
  assert.deepEqual(didAt({ st: 'plan', cur: { actions: [] }, last, fresh: true }, here, 2, 3), []);
  assert.deepEqual(didAt({ st: 'none', cur: null, last: null, fresh: true }, here, 2, 3), []);
  assert.ok(fortnightDone({ st: 'none', cur: null, last, fresh: true }, did, kit).includes('<b>Fix it</b><em>Done · Sreya had it</em>'));
  assert.ok(fortnightDone({ st: 'none', cur: null, last, fresh: true }, [{ id: 'x', n: 'A <b>', done: false }], kit).includes('<b>A &lt;b></b><em>Not finished</em>'));
});
