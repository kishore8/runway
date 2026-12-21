import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
import { LATER, RARE } from '../lib/engine/consequences.ts';

const T0 = 1_800_000_000_000;

function campus(seed = 5) {
  let s: any = E.newGame({ name: 'T', co: 'T' + seed, city: 'Bengaluru', sector: 'saas', year: 2026, seed, now: T0, demo: true } as any).state;
  for (let k = 0; k < 6 && s.pending; k++) s = E.act(s, s.pending.k === 'scene' && s.pending.choices ? { type: 'scene', i: 0 } : { type: 'dismiss' }, T0).state;
  s.nextEvent = 1e9; s.nextRaid = 1e9;
  return s;
}

function run(s: any, months: number) {
  let t = T0;
  const seen: string[] = [];
  const target = s.mi + months;
  for (let i = 0; i < months * 20 && s.mi < target; i++) {
    t += 10_000;
    s = E.advance(s, t).state;
    const p = s.pending;
    if (p) {
      if (p.k === 'evout' && p.e) seen.push(p.e.title);
      if (p.k === 'event') seen.push(p.e.title);
      s = E.act(s, p.k === 'event' ? { type: 'ev', i: 0 } : p.k === 'scene' && p.choices ? { type: 'scene', i: 0 } : { type: 'dismiss' }, t).state;
    }
  }
  for (const m of s.inbox || []) seen.push(m.title);
  return { s, seen };
}

test('every delayed consequence and rare event is well formed', () => {
  for (const [label, L] of Object.entries(LATER) as any) {
    for (const p of typeof L.p === 'function' ? [L.p({ morale: 20 }), L.p({ morale: 90 })] : [L.p])
      assert.ok(p > 0 && p <= 1 && L.in[0] >= 1 && L.in[1] >= L.in[0], label);
    assert.ok(L.title && L.text.length > 40, label);
    const fx = L.fx(1e8);
    for (const v of Object.values(fx)) assert.ok(Number.isFinite(v as number), label);
  }
  for (const R of RARE) {
    const e = R.make(1e8);
    assert.ok(e.title && e.text && e.c.length >= 2, R.k);
    for (const c of e.c) assert.ok(c.l && (c.fx || (c.odds && c.win && c.lose)), R.k);
  }
});

test('a scheduled shortcut comes back as a notice and its money goes through the ledger', () => {
  let s: any = campus();
  s.later = [{ k: 'Ignore it for now', at: s.mi + 1 }];
  const cash0 = s.cash;
  const r = run(s, 2);
  assert.ok(r.seen.some((t) => /GST notice became a demand order/.test(t)), 'the notice was shown');
  assert.equal((r.s.later || []).length, 0);
  assert.equal(r.s.led.u || 0, 0, 'no unrecorded money');
  assert.ok(r.s.led.e.some((e: any) => /GST notice/.test(e.t)), 'ledger names it');
  assert.ok(r.s.cash < cash0 + 1e9);
});

test('a big moment only comes when the company is in the position for it, and only once', () => {
  let s: any = campus();
  let r0 = run(s, 3);
  assert.ok(!r0.seen.some((t) => /biggest rival shuts down/.test(t)), 'not while the rival is healthy');
  s = r0.s;
  // your rival is collapsing: two months of that and it shuts down
  s.rival = { ...(s.rival || { n: 'R', price: 1, q: 0.9 }), str: 0.1 };
  const r = run(s, 4);
  assert.equal(r.seen.filter((t) => /biggest rival shuts down/.test(t)).length, 1);
  const m = r.s.inbox.find((x: any) => /rival shuts down/.test(x.title));
  assert.ok(m.c.length >= 2 && m.exp > m.mi, 'answer it from the inbox before it expires');
  assert.equal(r.s.rareSt.rivaldown, 'done');
  assert.ok(/losing to you/.test(m.text), 'says why it happened');
});

test('old saves without a market get no consequences', () => {
  let s: any = campus();
  delete s.clim;
  s.later = [{ k: 'Ignore it for now', at: s.mi + 1 }];
  const r = run(s, 2);
  assert.ok(!r.seen.some((t) => /GST notice/.test(t)));
});

test('inbox: answering a message applies it once; ignoring it picks the last choice when it expires', () => {
  let s: any = campus();
  s.rival = { ...(s.rival || { n: 'R', price: 1, q: 0.9 }), str: 0.1 };
  // play on until the message arrives, and answer it while it is still open
  let m: any = null, t = T0;
  for (let i = 0; i < 4 * 20 && !m; i++) {
    t += 10_000;
    s = E.advance(s, t).state;
    for (let k = 0; k < 8 && s.pending; k++) { const p = s.pending; s = E.act(s, p.k === 'event' ? { type: 'ev', i: 0 } : p.k === 'scene' && p.choices ? { type: 'scene', i: 0 } : { type: 'dismiss' }, t).state; }
    m = s.inbox.find((x: any) => /rival shuts down/.test(x.title) && !x.res);
  }
  assert.ok(m, 'the message arrives');
  // the first choice, not the last one that expiry would pick
  const a = E.act(s, { type: 'msg', id: m.id, i: 0 }, t);
  assert.equal(a.error, undefined);
  s = a.state;
  const m2 = s.inbox.find((x: any) => x.id === m.id);
  assert.ok(m2.res && !/did not reply in time/.test(m2.res), 'answered, not expired');
  assert.equal(m2.pick, m.c[0].l, 'the chosen option was applied');
  assert.ok(E.act(s, { type: 'msg', id: m.id, i: 1 }, t + 1).error, 'cannot answer twice');
  // a second big moment, left alone: a large team, lots of cash and no finance lead
  s.staff = { ...(s.staff || {}), eng: 22, fin: 0 }; s.rareAt = -99;
  const r = run(s, 6);
  const b = r.s.inbox.find((x: any) => /Money is missing/.test(x.title));
  assert.ok(b.res && /did not reply in time/.test(b.res), 'expired into the default');
  // tapping it after it expired says so, instead of failing
  const late = E.act(r.s, { type: 'msg', id: b.id, i: 0 }, r.s.ts + 1);
  assert.equal(late.error, undefined);
  assert.ok((late.events || []).some((e: any) => e.t === 'toast' && /^Too late/.test(e.m)), 'a "too late" note');
});

test('people: hires get names and traits, and ask for things through the inbox', () => {
  let s: any = campus(7);
  s.cash = s.cash; // keep ledger clean
  for (let k = 0; k < 4; k++) { const r = E.act(s, { type: 'hire', r: 'eng' }, T0 + k); if (!r.error) s = r.state; }
  const r = run(s, 14);
  s = r.s;
  assert.ok((s.ppl || []).length >= 1, 'named people');
  for (const p of s.ppl) assert.ok(p.n && E.TRAITS[p.tr] || p.tr === 'cofounder', 'trait');
  const asks = (s.inbox || []).filter((m: any) => m.pid);
  assert.ok(asks.length >= 1, 'someone came to you');
  assert.equal(s.led.u || 0, 0, 'money through the ledger');
});

test('coming back after a break brings one time-limited message, not one per refresh', () => {
  let s: any = campus(9);
  let t = T0 + 60_000;
  s = E.advance(s, t).state;
  const n0 = (s.inbox || []).filter((m: any) => m.away).length;
  t += 8 * 3600e3;
  s = E.advance(s, t).state;
  s = E.advance(s, t + 5000).state;
  const away = (s.inbox || []).filter((m: any) => m.away);
  assert.equal(away.length, n0 + 1, 'exactly one');
  assert.ok(away[0].c.length >= 2 && away[0].exp === away[0].mi + 1);
});

test('the demo client only comes back for features if the demo won the deal', () => {
  // the losing outcome says the client "never did" sign, so the follow-up must not say they signed
  assert.equal(LATER['Promise it'].win, true);
  assert.match(LATER['Promise it'].text, /signed/);
});

test('a delayed consequence comes from someone who would send it', () => {
  // money and filings come from the accountant (the default); the rest name their own sender
  for (const k of ['Promise it', 'Fix it quietly and pay the researcher to stay quiet', 'Founders skip salary, delay vendors', 'Chase volume and worry later', 'Upgrade your security now'])
    assert.ok((LATER as any)[k].from, k);
  assert.equal((LATER as any)['File it later'].from, undefined);
});

test('a consequence keyed by id comes back and names the choice that caused it', () => {
  let s: any = campus();
  s.later = [{ k: 'nightsBurnout', l: 'Move the team onto nights', at: s.mi + 1 }];
  const r = run(s, 2);
  const m = (r.s.inbox || []).find((x: any) => /night shifts catch up/.test(x.title));
  assert.ok(m, 'the consequence came back');
  assert.match(m.text, /^Because you chose "Move the team onto nights": /);
});

test('a tired team is likelier to break after night shifts than a rested one', () => {
  const L: any = (LATER as any).nightsBurnout;
  assert.ok(L.p({ morale: 40 }) > L.p({ morale: 85 }));
});
