// In charge here (lib/client/in-charge-here.ts): inside the works, who holds the job, what each named person would
// give and cost there, and the buttons that put someone in or take them off.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as E from '../lib/engine/core.ts';
import '../lib/engine/content.ts';
import { Action } from '../lib/game/action-schema.ts';
import { chargeHere, heartWords } from '../lib/client/in-charge-here.ts';
import { STYLE, SEASONED } from '../lib/engine/in-charge.ts';
const X = E as any;
const T0 = 1_800_000_000_000;
const kit = { esc: (s: any) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!) };
const PEOPLE = [
  { id: 'p2', tr: 'ambitious', n: 'Uma', role: 'ops', trust: 80, xp: 9, mi: 0 },
  { id: 'p3', tr: 'perfectionist', n: 'Ravi', role: 'eng', trust: 45, xp: 9, mi: 0 },
  { id: 'p4', tr: 'loyal', n: 'Meena <b>', role: 'ops', trust: 20, xp: 2, mi: 0 },
  { id: 'p5', tr: 'steady', n: 'Kiran', role: 'rep', trust: 90, xp: 9, mi: 0 },
  { id: 'p6', tr: 'cofounder', n: 'Dev', role: 'cofounder', trust: 70, xp: 9, mi: 0 },
];
function shop(): any {
  const s: any = E.newGame({ name: 'Asha', co: 'Works', city: 'Hyderabad', sector: 'insure', year: 2026, seed: 19, now: T0, demo: true } as any).state;
  Object.assign(s, { pending: null, inbox: [], endQ: [], pendingEv: null, nextEvent: 1e9, boardAt: 1e9, crunchAt: 1e9, cash: 5e8, hold: 1 });
  s.staff = { ...s.staff, ops: 2, eng: 1, rep: 1 };
  s.ppl = PEOPLE.map((p) => ({ ...p }));
  return s;
}
const send = (s: any, a: any) => E.act(s, Action.parse(a), s.ts + 10);
function act(s: any, a: any): any { const r = send(s, a); assert.equal(r.error, undefined, JSON.stringify(a)); return r.state; }
const html = (s: any) => { X.bindView(s); return chargeHere(X.chargeInfo(), s.mi, kit); };
const buttons = (h: string) => [...h.matchAll(/data-act="inCharge" data-v="([^"]*)">([^<]*)</g)].map((m) => ({ v: m[1], label: m[2] }));

test('with nobody in charge, it says so and lays out what each person would give and cost', () => {
  const s = act(shop(), { type: 'delegate', id: 'coo', t: 'p5', budget: 1e6, i: shop().mi }), h = html(s);
  assert.match(h, /^<section class="incharge" aria-label="In charge here"><small>In charge here<\/small><p>Nobody\. Each month’s result is the plan’s alone\.<\/p>/);
  assert.match(h, /stays until you take them off, from this month\./);
  for (const [name, tr, how] of [['Uma', 'ambitious', 'gives it in full'], ['Ravi', 'perfectionist', 'gives half of it while they are unsure of you'], ['Meena &lt;b&gt;', 'loyal', 'gives none of it while they are losing faith in you']] as const) {
    const st = STYLE[tr];
    assert.ok(h.includes(`<li><b>${name}</b><span>${st.n}</span><p><i>Gives:</i> ${st.give} <span class="incharge-how">(${how})</span></p><p><i>Costs:</i> ${st.take}</p>`), name);
  }
  assert.deepEqual(buttons(h), [{ v: 'p2', label: 'Put Uma in charge' }, { v: 'p3', label: 'Put Ravi in charge' }, { v: 'p4', label: 'Put Meena &lt;b&gt; in charge' }]);
  assert.ok(h.includes('<p class="muted">Kiran: acting as an executive · Dev: has their own part in the company</p>'), 'those who cannot are named with the reason, and have no button');
  assert.ok(!h.includes('<b>Meena <b>'), 'names are escaped');
  assert.doesNotMatch(h, /good for|best for|suits|recommended|should/i, 'it says what each person changes, never which company they suit');
});
test('every button sends a move the game accepts, and the screen then shows who is in charge', () => {
  const s = shop();
  for (const b of buttons(html(s))) {
    const after = act(s, { type: 'inCharge', id: b.v }), h = html(after), name = b.label.replace(/^Put | in charge$/g, '');
    assert.ok(h.includes(`<div class="incharge-on"><b>${name}</b>`), b.label);
    assert.ok(h.includes(`data-act="inCharge" data-v="">Take ${name} off this</button>`));
    assert.ok(h.includes('New in the job. Better at it after ' + SEASONED + ' months.'));
    assert.match(h, /<details><summary>Put someone else in charge<\/summary>/);
    assert.ok(!buttons(h).some((x) => x.v === b.v), 'the holder is not offered again');
    assert.equal(html(act(after, { type: 'inCharge' })), html(s), 'taking them off puts the panel back');
  }
});
test('after the month’s plan is booked it says they start next month', () => {
  let s = shop(); X.bindView(s);
  const o = X.industryInfo().options.find((o: any) => !o.lock);
  s = act(s, { type: 'operate', id: o.id, i: o.month, budget: o.fee });
  assert.match(html(s), /from next month, since this month’s plan is already booked\./);
  const h = html(act(s, { type: 'inCharge', id: 'p2' }));
  assert.ok(h.includes('<p class="muted">Starts next month: this month’s plan was already booked.</p>'));
});
test('how much they give is said in words, with their time in the job', () => {
  assert.equal(heartWords(0), 'gives none of it while they are losing faith in you');
  assert.equal(heartWords(0.5), 'gives half of it while they are unsure of you');
  assert.equal(heartWords(1), 'gives it in full');
  assert.equal(heartWords(0.625), 'gives half of it while they are unsure of you, and a quarter more for their time in the job');
  assert.equal(heartWords(1.25), 'gives it in full, and a quarter more for their time in the job');
  let s = act(shop(), { type: 'inCharge', id: 'p2' }); s.industry.charge.from = s.mi - SEASONED;
  const h = html(s);
  assert.ok(h.includes('(gives it in full, and a quarter more for their time in the job)')); assert.ok(h.includes(`${SEASONED} months in the job.</p>`));
  s = act(shop(), { type: 'inCharge', id: 'p2' }); s.industry.charge.from = s.mi - 1;
  assert.ok(html(s).includes('1 month in the job. Better at it after ' + SEASONED + '.'));
});
test('a company with no works shows nothing', () => {
  const garage: any = E.newGame({ name: 'Asha', co: 'Works', city: 'Hyderabad', sector: 'insure', year: 2026, seed: 19, now: T0 } as any).state;
  assert.equal(html(garage), ''); assert.equal(chargeHere(null, 0, kit), '');
});
test('the panel sits in the works building, after the list of who works there, and its button sends the move', () => {
  const ui = readFileSync(new URL('../lib/client/game-ui.ts', import.meta.url), 'utf8');
  assert.ok(ui.includes('${whoHere(b)}${chargeAt(b)}'));
  assert.match(ui, /return works && works\.i === b\.i \? chargeHere\(\(E as any\)\.chargeInfo\(\), S\.mi, \{ esc \}\) : '';/);
  assert.match(ui, /inCharge: \(v: string\) => send\(\{ type: 'inCharge', \.\.\.\(v \? \{ id: v \} : \{\}\) \}\),/);
  assert.match(ui, /what: minder \? 'Minding the shelves' : chief \? 'At its head' : 'In charge here'/);
});
