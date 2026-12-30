import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
import { play } from './sim.ts';
import * as A from '../lib/engine/accounts.ts';
const T0 = Date.UTC(2026, 0, 5);

test('key customers appear with names that fit the business, and launches come from the business type', () => {
  let accts = 0, launches = 0, msgs = 0;
  for (const [seed, sector] of [[11, 'saas'], [12, 'skincare'], [13, 'health']] as const) {
    play(seed, 'diligent', sector, 'Bengaluru', 2026, 'in', undefined, {
      onStep: (s: any) => {
        accts = Math.max(accts, (s.accts || []).length);
        launches = Math.max(launches, (s.launched || []).length);
        msgs = Math.max(msgs, (s.inbox || []).filter((m: any) => m.acct).length);
        for (const a of s.accts || []) { assert.ok(a.sat >= 0 && a.sat <= 100); assert.ok(!/undefined|NaN/.test(a.n)); }
      },
    });
  }
  assert.ok(accts >= 2, 'companies gather key customers as they grow');
  assert.ok(launches >= 1, 'careful founders ship launches');
  assert.ok(msgs >= 1, 'key customers write to the founder');
});

test('launch lists differ by business type', () => {
  const ids = (sector: string) => {
    const g = E.newGame({ name: 'A', co: 'B', city: 'Bengaluru', sector, year: 2026, seed: 3, now: 1.8e12, country: 'in' } as any).state;
    g.phase = 'hq'; E.bindView(g);
    return ((E as any).launchInfo()?.list || []).map((x: any) => x.id).join(',');
  };
  assert.notEqual(ids('saas'), ids('skincare'));
  assert.notEqual(ids('health'), ids('food'));
});

test('the founder report card grades six areas and lists real first steps', () => {
  const r = play(51, 'lazy', 'skincare', 'Pune', 2026, 'in');
  E.bindView(r.state);
  const rc: any = (E as any).reportInfo();
  assert.ok(rc, 'a report card exists after a game');
  assert.equal(rc.areas.length, 6);
  for (const a of rc.areas) { assert.match(a.g, /^[ABCD]$/); assert.ok(a.did && a.pro); assert.ok(!/undefined|NaN/.test(a.did + a.pro)); }
  assert.ok(rc.steps.length >= 3 && rc.steps.every((x: any) => x.n), 'real registration steps');
});

test('the team does not contradict a season plan: no cut while it runs unless cash is nearly gone', () => {
  let st: any = null;
  play(61, 'diligent', 'saas', 'Pune', 2026, 'in', undefined, { onStep: (s: any) => { if (!st && s.phase === 'hq' && (s.mi || 0) > 24) st = JSON.parse(JSON.stringify(s)); } });
  assert.ok(st, 'reached campus');
  E.bindView(st);
  st.lev.budget = 200000;
  const burn = Math.max(1, (E as any).payroll() + (E as any)._test.opsCost() + 200000 - E.mrr());
  st.budgetPlan = { budget: 100000, at: (st.mi || 0) + 2 };
  st.cash = burn * 3; E.bindView(st);
  const a1 = (E as any).adviceInfo();
  assert.ok(!a1.some((a: any) => /Cut marketing/.test(a.al)), 'no cut while the season push runs with 3 months left');
  st.cash = burn * 1.2; E.bindView(st);
  const a2 = (E as any).adviceInfo();
  const cut = a2.find((a: any) => /Cut marketing/.test(a.al));
  if (E.runwayM() < 2) assert.ok(cut && /season push has to end early/.test(cut.d), 'an emergency still says so, and why');
  assert.ok(a2.filter((a: any) => a.act && a.act.type === 'levers').length <= 1, 'one money suggestion at a time');
});

test('a profitable company can pass a funding milestone without raising, and blocked builds explain the fix', () => {
  let st: any = null;
  play(71, 'diligent', 'saas', 'Chennai', 2026, 'in', undefined, { onStep: (s: any) => { if (!st && s.phase === 'hq' && (s.mi || 0) > 6 && !s.fr && (s.goal || 0) <= 2) st = JSON.parse(JSON.stringify(s)); } });
  assert.ok(st);
  E.bindView(st);
  const g0 = st.goal, own0 = st.own, cash0 = st.cash;
  st.fin.months = [...st.fin.months.slice(0, -3), ...[1, 2, 3].map(() => ({ rev: 9e6, net: 3e6 }))];
  st.users = st.users * 50; st.cash = 5e9; E.bindView(st);
  assert.ok((E as any).bootInfo(), 'eligible to bootstrap');
  {
    const r = E.act(st, { type: 'bootstrap' } as any, T0 + 1e9);
    assert.equal(r.state.goal, g0 + 1, 'stage advanced');
    assert.equal(r.state.own, own0, 'no shares sold');
  }
  // every builder busy: the game explains and offers another builder
  let s2: any = JSON.parse(JSON.stringify(st)); s2.cash = 5e9; s2.builders = 1; s2.pending = null;
  s2.b.forEach((b: any) => (b.up = (s2.clock || 0) + 500));
  E.bindView(s2);
  const free = Array.from({ length: 60 }, (_, k) => k).find((k) => (E as any).plotOpen(k) && !s2.b.some((b: any) => b.i === k));
  if (free != null) {
    const r = E.act(s2, { type: 'build', t: 'cafe', i: free } as any, T0 + 1e9);
    const P: any = r.state.pending;
    assert.ok(P && P.k === 'need', 'a panel explains what is missing: ' + JSON.stringify(P && P.k));
    assert.ok(P.acts.length >= 1 && P.acts.every((a: any) => a.act && a.l));
  }
});

test('key customer names abroad never use the Indian word kirana', () => {
  const names = new Set<string>();
  play(343, 'diligent', 'logistics', 'Ibadan', 2026, 'ng', undefined, { origin: 'returnee', onStep: (s: any) => { for (const a of s.accts || []) names.add(a.n); } } as any);
  assert.ok(names.size >= 2, 'the Nigerian logistics company gathers key customers');
  for (const n of names) assert.doesNotMatch(n, /kirana/i, n);
});

test('a retained key customer remembers earlier notices across saves and waits three months', () => {
  let now = T0;
  let s: any = E.newGame({ name: 'Ada', co: 'Parcel', city: 'Ibadan', country: 'ng',
    sector: 'logistics', year: 2026, seed: 343, now, demo: true, origin: 'returnee' } as any).state;
  s.accts = [{ id: 'a1', n: 'Kola Foods', sat: 0, care: 'support', share: 0.08, since: 0, asked: 0, warn: 1 }];
  s.acctAddAt = s.mi;
  s.inbox = [];
  s.nextEvent = 1e8;
  const titles = ['Kola Foods is leaving', 'Kola Foods is threatening to leave again',
    'Kola Foods is threatening to leave for the third time'];
  for (let month = 0; month <= 6; month++) {
    // Keep support poor and cross one month boundary through the real campus engine.
    s.accts.find((a: any) => a.id === 'a1').sat = 0;
    s.pending = null;
    s.clock = 119;
    s.miU = s.mi;
    s.ts = now;
    s = E.advance(s, now += 2000).state;
    const messages = s.inbox.filter((m: any) => m.acct === 'a1' && !m.res);
    assert.equal(messages.length, month % 3 === 0 ? 1 : 0, 'notice cadence at month ' + month);
    if (month % 3) continue;
    const notice = messages[0];
    assert.equal(notice.title, titles[month / 3]);
    if (month === 6) break;
    // Select the successful retention outcome so the same account can give notice again.
    notice.c[0].odds = 1;
    const result = E.act(s, { type: 'msg', id: notice.id, i: 0 }, now);
    assert.ok(!result.error, String(result.error));
    s = JSON.parse(JSON.stringify(result.state));
    assert.ok(s.accts.some((a: any) => a.id === 'a1' && a.sat >= 25));
  }
});

test('launch names read naturally inside a sentence', async () => {
  const { launchRef, launchBare, LAUNCHES } = await import('../lib/engine/accounts.ts') as any;
  assert.equal(launchRef('A new course'), 'new course');
  assert.equal(launchRef('Placement programme'), 'placement programme');
  assert.equal(launchRef('AI tutor'), 'AI tutor');
  assert.equal(launchRef('Own label products').replace(/^own /, ''), 'label products');
  assert.equal('your ' + launchBare('Your own online store'), 'your own online store');
  for (const list of Object.values(LAUNCHES || {}) as any[]) for (const x of list) assert.ok(!/^(a|an) /i.test(launchRef(x.n)), x.n);
});

test('a food-delivery key account complains about the meals, not about shoppers on a shelf', () => {
  // Built directly, not from a seeded game: whether a seed reaches an unhappy key account changes with every balance
  // tweak (this check broke on main twice, on Dec 19 and Dec 20), and the wording is what is under test here.
  const say = (sector: string, arch: string) => {
    const S: any = { clim: 1, phase: 'hq', mi: 12, acctAddAt: 12, inbox: [], accts: [{ id: 'a1', n: 'Harbour Kitchens', share: 0.1, sat: 10, since: 0, asked: -99, warn: 0, care: 'quality' }] };
    const api: any = { sector, arch, ctry: 'ng', mrr: () => 1000000, quality: () => 0.8, supCov: () => 1, opsHealth: () => 80, price: () => 1, outage: () => false,
      hh: () => 0, money: (v: number) => String(v), rival: () => '', log: () => {}, inboxAdd: (m: any) => S.inbox.push(m) };
    A.accountsStep(S, api);
    return S.inbox.map((m: any) => String(m.text)).join(' ');
  };
  const food = say('food', 'food');
  assert.match(food, /the meals are not what you promised/, 'an unhappy food-delivery key account names the meals');
  assert.doesNotMatch(food, /shoppers are not picking it up/, 'shelf language for a delivery business');
  assert.match(say('chips', 'brand'), /shoppers are not picking it up/, 'a packaged-goods business still hears about the shelf');
});

test('an account that signed a term at a held price goes by that price until the term ends', () => {
  // found by the decision audit (docs/decision-audit.md): the account was not asked to renew during its term, but its
  // satisfaction still followed the list price, as if a price rise for everybody else were its own
  let price = 1;
  const api: any = { mrr: () => 5e6, quality: () => 1, supCov: () => 0.8, opsHealth: () => 70, price: () => price, outage: () => false, hh: () => 0, inboxAdd: () => {}, log: () => {}, usersPct: () => {}, rival: () => '' };
  const make = (signed: boolean) => {
    const S: any = { clim: {}, phase: 'hq', mi: 10, acctAddAt: 10, inbox: [{ acct: 'x' }], accts: [{ id: 'a1', n: 'Deccan Fleet', sat: 70, care: 'price', share: 0.06, since: 0, asked: 9, warn: 0, want: null }] };
    if (signed) A.accountApply(S, api, { id: 'a1', term: 36, how: 'flat' });
    return S;
  };
  price = 1;
  const held = make(true), yearly = make(false);
  assert.equal(held.accts[0].px, 1, 'the price level it signed at is on its record');
  assert.equal(held.accts[0].until, 46);
  // the founder raises prices by a quarter for everybody
  price = 1.25;
  for (const S of [held, yearly]) for (let m = 0; m < 8; m++) { S.mi++; A.accountsStep(S, api); }
  assert.ok(held.accts[0].sat > yearly.accts[0].sat + 10, `held ${held.accts[0].sat}, yearly ${yearly.accts[0].sat}`);
  // once the term has run out, the list price is its price again
  held.mi = 50;
  for (let m = 0; m < 12; m++) { held.mi++; A.accountsStep(held, api); }
  assert.ok(Math.abs(held.accts[0].sat - yearly.accts[0].sat) <= 3, `after the term: ${held.accts[0].sat} against ${yearly.accts[0].sat}`);
  // a save from before this has no recorded price: the account goes by the list price, as it always did
  const old = make(false);
  old.accts[0].until = 99;
  price = 1.25;
  for (let m = 0; m < 8; m++) { old.mi++; A.accountsStep(old, api); }
  assert.equal(old.accts[0].sat, yearly.accts[0].sat);
});
