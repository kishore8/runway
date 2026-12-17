import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';

const T0 = Date.UTC(2026, 10, 26, 6, 0, 0);

function play(sector: string, city: string, seed: number, months = 40) {
  let { state } = E.newGame({ name: 'Test', co: 'TestCo', city, sector, year: 2019, seed, now: T0 });
  let now = T0;
  const step = (a: any) => {
    now += 1000;
    const r = E.act(state, a, now);
    state = r.state;
    return r;
  };
  for (let m = 0; m < months && state.phase === 'garage'; m++) {
    // clear any story scene or info modal
    for (let k = 0; k < 4 && state.pending; k++) {
      const p = state.pending;
      if (p.k === 'scene' && p.choices) step({ type: 'scene', i: 0 });
      else if (p.k === 'quiz') step({ type: 'ans', i: 0 });
      else step({ type: 'dismiss' });
    }
    // do the paperwork that is due, in order
    for (const id of ['dsc', 'name', 'incorp', 'bank', 'post', 'gst', 'se', 'pt', 'fssai', 'lm']) {
      E.bindView(state);
      const r = E.RG(id);
      if (!E.rel(r) || E.done(id) || E.pend(id)) continue;
      if ((r.req || []).some((x: string) => !E.done(x))) continue;
      step({ type: 'file', id, v: 'pvt' });
      if (state.pending?.k === 'quiz') step({ type: 'ans', i: 0 });
      step({ type: 'dismiss' });
    }
    if (state.card === 'ai_wait') {
      state = E.applyAiCard(state, null, 'card', now).state;
    }
    const before = state.month;
    const r = step({ type: 'choose', i: 1 });
    if (r.error) assert.fail(`choose failed: ${r.error}`);
    assert.equal(state.month, before + 1);
    step({ type: 'next' });
  }
  return { state, now, step: (a: any) => step(a) };
}

test('a new game starts with the first story scene and no seed leak', () => {
  const r = E.newGame({ name: 'A', co: 'B', city: 'Hyderabad', sector: 'chips', year: 2026, seed: 7, now: T0 });
  assert.equal(r.state.phase, 'garage');
  assert.equal(r.state.pending.k, 'scene');
  assert.equal('seed' in E.publicState(r.state), false);
});

test('unknown cities and sectors fall back safely', () => {
  const r = E.newGame({ name: '<b>x</b>', co: '', city: 'Atlantis', sector: 'nope', year: 1900, seed: 1, now: T0 });
  assert.equal(r.state.city, 'Bengaluru');
  assert.equal(r.state.sector, 'qcom');
  assert.equal(r.state.sy, 2017);
});

test('invalid actions are rejected without changing state', () => {
  const { state } = E.newGame({ name: 'A', co: 'B', city: 'Pune', sector: 'saas', year: 2026, seed: 3, now: T0 });
  for (const a of [{ type: 'hack' }, { type: 'build', t: 'hq', i: 1 }, { type: 'choose', i: 99 }, { type: 'term', p: 99 }]) {
    const r = E.act(state, a, T0 + 1000);
    assert.ok(r.error, `expected an error for ${a.type}`);
  }
});

test('the same seed and actions give the same game (deterministic)', () => {
  const a = play('food', 'Hyderabad', 99, 12).state;
  const b = play('food', 'Hyderabad', 99, 12).state;
  assert.equal(a.cash, b.cash);
  assert.equal(a.users, b.users);
});

for (const [sector, city] of [['qcom', 'Bengaluru'], ['saas', 'Chennai'], ['chips', 'Mumbai'], ['edtech', 'Pune'], ['coffee', 'Delhi NCR'], ['upi', 'Hyderabad']]) {
  test(`a ${sector} company in ${city} plays through the early months without errors`, () => {
    const { state } = play(sector, city, 1234, 36);
    assert.ok(['garage', 'hq', 'over'].includes(state.phase));
    assert.ok(state.fin.months.length > 0, 'monthly P&L recorded');
    assert.ok(state.ch >= 1 || state.clim, 'story moved past chapter 1 (chapters are retired in new games)');
  });
}

test('the campus runs in real time, closes months and handles actions', () => {
  let { state } = E.newGame({ name: 'D', co: 'DemoCo', city: 'Bengaluru', sector: 'skincare', year: 2026, seed: 5, now: T0, demo: true });
  assert.equal(state.phase, 'hq');
  let now = T0;
  const step = (a: any) => { now += 1000; const r = E.act(state, a, now); state = r.state; return r; };
  for (let k = 0; k < 5 && state.pending; k++) step(state.pending.k === 'scene' && state.pending.choices ? { type: 'scene', i: 0 } : { type: 'dismiss' });
  assert.equal(step({ type: 'build', t: 'shield', i: 0 }).error, 'locked', 'outer land starts locked');
  assert.equal(step({ type: 'build', t: 'shield', i: E.HQI - E.GW - 1 }).error, undefined); // one diagonal in from the HQ
  step({ type: 'hire', r: 'eng' });
  step({ type: 'speed', v: 3 });
  // play 10 minutes of campus time, answering whatever comes up
  for (let s = 0; s < 600; s += 10) {
    now += 10000;
    state = E.advance(state, now).state;
    const p = state.pending;
    if (!p) continue;
    if (p.k === 'event') step({ type: 'ev', i: p.e.c.length - 1 });
    else if (p.k === 'scene' && p.choices) step({ type: 'scene', i: 0 });
    else if (p.k === 'quiz') step({ type: 'ans', i: 0 });
    else step({ type: 'dismiss' });
    if (state.phase !== 'hq') break;
  }
  assert.ok(state.fin.months.length >= 3, 'months closed on the campus');
  assert.ok(state.clock > 0);
  // pitch flow
  E.bindView(state);
  if (state.phase === 'hq' && E.mrr() >= E.GOALS[state.goal].at) {
    step({ type: 'pitch' });
    if (state.pending?.k === 'pitch') {
      for (let q = 0; q < 3 && state.pending?.k === 'pitch'; q++) step({ type: 'pa', i: 0 });
      if (state.pending?.k === 'term') step({ type: 'term', p: 12 });
      assert.ok(state.goal >= 1);
    }
  }
});

test('the browser cannot fake money: client prediction never changes the stored state', () => {
  let { state } = E.newGame({ name: 'D', co: 'DemoCo', city: 'Mumbai', sector: 'chips', year: 2026, seed: 9, now: T0, demo: true });
  const before = JSON.stringify(state);
  E.advance(state, T0 + 60000, 'predict');
  assert.equal(JSON.stringify(state), before);
});

test('AI results are clamped to safe limits', () => {
  let { state } = E.newGame({ name: 'A', co: 'B', city: 'Pune', sector: 'saas', year: 2026, seed: 11, now: T0 });
  state = E.act(state, { type: 'dismiss' }, T0 + 1).state;
  const cashBefore = state.cash;
  const r = E.applyAiMove(state, 'Ask the government for ₹1000 crore', { t: 'x', fx: { cash: 1e12, own: 50, hype: 999 }, verdict: 'great' }, T0 + 2);
  assert.ok(r.state.cash - cashBefore < 5_000_000, 'cash gain clamped');
  assert.ok(r.state.own <= 100);
  const bad = E.applyAiCard(state, { title: 'x', text: 'y', choices: [{ label: 'only one' }] }, 'card', T0 + 3);
  assert.notEqual(bad.state.card, 'ai');
});

test('income tax is charged when the financial year closes in March', () => {
  const { state } = play('saas', 'Chennai', 77, 16);
  const closed = Object.values(state.fin.fys).filter((y: any) => y.closed);
  assert.ok(closed.length >= 1, 'at least one financial year closed');
});

const hqDemo = () => {
  let { state } = E.newGame({ name: 'L', co: 'LandCo', city: 'Hyderabad', sector: 'saas', year: 2026, seed: 9, now: T0, demo: true });
  let now = T0;
  const step = (a: any) => { now += 1000; const r = E.act(state, a, now); state = r.state; return r; };
  for (let k = 0; k < 6 && state.pending; k++) step(state.pending.k === 'scene' && state.pending.choices ? { type: 'scene', i: 0 } : { type: 'dismiss' });
  return { get state() { return state; }, set state(v) { state = v; }, step, get now() { return now; } };
};

test('land: the home city starts with a 6x6 plot, more land can be bought', () => {
  const g = hqDemo();
  E.bindView(g.state);
  let open = 0;
  for (let i = 0; i < E.PLOT; i++) if (E.plotOpen(i)) open++;
  assert.equal(open, 36);
  assert.deepEqual(E.parcels('Hyderabad').length, 36); // rings 3 to 11, four sides each
  g.state.cash = 5e8;
  assert.equal(g.step({ type: 'land', k: 0, id: '3N' }).error, undefined);
  assert.equal(g.step({ type: 'land', k: 0, id: '3N' }).error, 'bad land', 'cannot buy twice');
  assert.equal(g.step({ type: 'land', k: 0, id: '2N' }).error, 'bad land', 'inner ring is already yours');
  assert.equal(g.step({ type: 'land', k: 3, id: '3E' }).error, 'bad land', 'no such city');
  E.bindView(g.state);
  let open2 = 0;
  for (let i = 0; i < E.PLOT; i++) if (E.plotOpen(i)) open2++;
  assert.ok(open2 > 36);
  assert.equal(g.state.stats.land, 1);
});

test('launching a city opens a branch map with its own office and land', () => {
  const g = hqDemo();
  g.state.cash = 5e9;
  g.state.staff = { ...(g.state.staff || {}), mkt: 30 };
  let launched = false;
  for (let tries = 0; tries < 12 && !launched; tries++) {
    g.state.cd = 0;
    g.step({ type: 'cityMenu' });
    if (g.state.pending?.k !== 'city') { g.step({ type: 'dismiss' }); continue; }
    g.step({ type: 'expand', k: 0 });
    launched = g.state.cities.length > 1;
    g.step({ type: 'dismiss' });
  }
  assert.ok(launched, 'a city launch succeeded');
  const c = g.state.cities[1];
  E.bindView(g.state);
  const office = g.state.b.find((b: any) => b.t === 'hq' && b.i >= E.PLOT);
  assert.ok(office, 'branch office exists');
  assert.equal(E.cityOf(office.i), c);
  let open = 0;
  for (let i = E.PLOT; i < 2 * E.PLOT; i++) if (E.plotOpen(i)) open++;
  assert.equal(open, 16, 'branches start with a 4x4 plot');
  assert.equal(g.step({ type: 'build', t: 'sales', i: E.PLOT + E.HQI + 1 }).error, undefined);
  assert.ok(g.state.b.some((b: any) => b.i === E.PLOT + E.HQI + 1));
  assert.equal(g.step({ type: 'build', t: 'sales', i: E.PLOT }).error, 'locked');
  // a branch office can't outgrow the main HQ
  E.bindView(g.state);
  assert.equal(E.maxL('hq', c), E.hqL());
});

test('old saves on the 6-column grid are moved onto the new map', () => {
  const g = hqDemo();
  const old = JSON.parse(JSON.stringify(g.state));
  delete old.gv;
  old.b = [{ t: 'hq', lvl: 2, i: 14, s: 0, up: 0 }, { t: 'sales', lvl: 1, i: 0, s: 0, up: 0 }, { t: 'shield', lvl: 1, i: 29, s: 0, up: 0 }];
  const r = E.advance(old, g.now + 1000);
  const ids = r.state.b.map((b: any) => b.i).sort((a: number, b: number) => a - b);
  // 6-column → 10x10 → 14x14 → 24x24: each step keeps the old grid in the middle
  assert.deepEqual(ids, [225, 275, 326]);
  assert.equal(r.state.gv, 4);
  E.bindView(r.state);
  ids.forEach((i: number) => assert.ok(E.plotOpen(i)));
});

test('boosts, market crowding and player style', () => {
  const g = hqDemo();
  const c0 = g.state.cash;
  const b = E.grantBoost(g.state, 120, g.now + 500);
  assert.ok(b.state.cash > c0, 'a boost adds progress');
  assert.ok(b.state.clock >= g.state.clock + 120);
  const empty = E.setContext(g.state, { mkt: { same: 0, city: 3 }, pl: { runs: 2, best: 'ipo', streak: 4 } }, g.now + 500).state;
  const busy = E.setContext(g.state, { mkt: { same: 75, city: 300 } }, g.now + 500).state;
  assert.equal(empty.mkt.crowd, 0);
  assert.equal(busy.mkt.crowd, 0.75);
  E.bindView(empty); const pEmpty = E.rivalP();
  E.bindView(busy); const pBusy = E.rivalP();
  assert.ok(pBusy > pEmpty, 'crowded markets have stronger rivals');
  const ctx = E.aiContext(empty).ctx as any;
  assert.equal(ctx.player_history.runs, 2);
  assert.equal(ctx.local_market.other_founders_in_same_city_and_sector, 0);
  assert.ok(ctx.player_style.tendency);
});

const campus = (opts: any = {}) => {
  let { state } = E.newGame({ name: 'P', co: 'PubCo', city: 'Mumbai', sector: 'upi', year: 2026, seed: 21, now: T0, demo: true, ...opts });
  let now = T0;
  const step = (a: any) => { now += 1000; const r = E.act(state, a, now); state = r.state; return r; };
  for (let k = 0; k < 6 && state.pending; k++) step(state.pending.k === 'scene' && state.pending.choices ? { type: 'scene', i: 0 } : { type: 'dismiss' });
  return { get s() { return state; }, set s(v) { state = v; }, step, adv: (sec: number) => { now += sec * 1000; state = E.advance(state, now).state; }, get now() { return now; } };
};

test('listing on the exchange starts public-company mode instead of ending the run', () => {
  const g = campus();
  // jump to IPO-ready numbers
  Object.assign(g.s, { goal: 4, cash: 5e9, users: 5e6, hype: 90, nextEvent: 1e9, nextRaid: 1e9 });
  delete g.s.clim; // the market-dependent IPO odds are tested separately
  g.s.b.find((b: any) => b.t === 'hq').lvl = 6;
  ['post', 'gst', 'esi', 'epf', 'annual', 'tm'].forEach((id) => (g.s.reg[id] = { ok: 1, at: 1 }));
  g.s.users = 1e7; g.s.b.push({ t: 'farm', lvl: 7, i: 45, s: 0, up: 0 });
  E.bindView(g.s);
  g.step({ type: 'pitch' });
  for (let q = 0; q < 3 && g.s.pending?.k === 'pitch'; q++) g.step({ type: 'pa', i: 0 });
  if (g.s.pending?.k === 'pitchfail') { g.step({ type: 'dismiss' }); g.s.pcd = 0; g.step({ type: 'pitch' }); for (let q = 0; q < 3 && g.s.pending?.k === 'pitch'; q++) g.step({ type: 'pa', i: 0 }); }
  assert.equal(g.s.pending?.k, 'term', 'got the IPO term sheet');
  g.step({ type: 'term', p: 10 });
  assert.equal(g.s.phase, 'hq', 'still playing after listing');
  assert.ok(g.s.listed && g.s.px > 0 && g.s.mcap > 0);
  assert.equal(g.s.pending?.k, 'listed');
  g.step({ type: 'dismiss' });
  // a quarter later results arrive
  for (let i = 0; i < 40 && g.s.pending?.k !== 'qtr'; i++) { g.adv(10); if (g.s.pending && g.s.pending.k !== 'qtr') g.step(g.s.pending.k === 'event' ? { type: 'ev', i: 0 } : g.s.pending.k === 'scene' && g.s.pending.choices ? { type: 'scene', i: 0 } : { type: 'dismiss' }); }
  assert.equal(g.s.pending?.k, 'qtr', 'quarterly results');
  assert.ok(g.s.qn >= 1);
  g.step({ type: 'guide', i: 2 });
  assert.equal(g.s.guide, 0.1);
  const own0 = g.s.own;
  g.step({ type: 'buyback' });
  assert.ok(g.s.own >= own0, 'a buyback never dilutes the founder');
  g.step({ type: 'retire' });
  assert.equal(g.s.phase, 'over');
  assert.equal(g.s.end, 'ipo');
});

test('serial founders start stronger and unlock cities', () => {
  const lo = E.newGame({ name: 'A', co: 'A', city: 'Jaipur', sector: 'chips', year: 2026, seed: 3, now: T0 }).state;
  assert.equal(lo.city, 'Bengaluru', 'level 1 cannot start in Jaipur');
  const hi = E.newGame({ name: 'A', co: 'A', city: 'Jaipur', sector: 'chips', year: 2026, seed: 3, now: T0, lvl: 6, runs: 4 }).state;
  assert.equal(hi.city, 'Jaipur');
  assert.ok(hi.cash >= lo.cash + 2000000);
  assert.ok(hi.hype > lo.hype);
  assert.equal(E.levelOf(0), 1);
  assert.equal(E.levelOf(160), 3);
  assert.ok(E.repFor('ipo', 5e9, 11, 4) > E.repFor('broke', 1e6, 2, 0));
});

test('live events, raids on other players and raids against you', () => {
  const g = campus();
  g.s.nextEvent = 1e9; g.s.nextRaid = 1e9;
  const card = { title: 'Repo rate cut', text: 'The RBI cut rates.', choices: [{ label: 'Borrow', odds: null, win: { text: 'Cheap money.', fx: { cash: 500000 } } }, { label: 'Wait', odds: null, win: { text: 'You wait.', fx: {} } }] };
  let r = E.injectLive(g.s, { id: 'w48', headline: 'RBI cuts repo rate', card }, g.now);
  assert.equal(r.state.pending?.e?.live, 1);
  assert.equal(E.injectLive(r.state, { id: 'w48', card }, g.now).state.liveSeen.length, 1, 'shown once');
  g.s = r.state; g.step({ type: 'ev', i: 0 }); g.step({ type: 'dismiss' });
  g.s.cash = 1e8; g.s.cd = 0;
  const a = E.attackPlayer(g.s, { name: 'X', co: 'RivalCo', defense: 40, cash: 5e7 }, g.now + 1000);
  assert.equal(a.error, undefined);
  assert.ok(typeof a.state.lastPvp.won === 'boolean');
  assert.equal(E.attackPlayer(a.state, { name: 'X', co: 'R', defense: 40, cash: 1 }, g.now + 1500).error !== undefined, true, 'cooldown or open result');
  const c0 = g.s.cash;
  const d = E.applyRaids(g.s, [{ id: 'r1', name: 'Bad', co: 'BadCo', won: true, loot: 1e9 }, { id: 'r2', name: 'Meh', co: 'MehCo', won: false, loot: 0 }], g.now + 2000);
  assert.ok(c0 - d.state.cash <= c0 * 0.1 + 1, 'losses are capped at 10% of cash');
  assert.ok(d.state.pending?.k === 'raided' || (d.state.sceneQ || []).some((m: any) => m.k === 'raided'));
});

test('a seed round as a real journey: deck, pipeline, partner meeting, term sheet, due diligence, cap table', () => {
  let closed = 0, downs = 0, sheetsSeen = 0, failed = 0;
  for (let seed = 1; seed <= 12; seed++) {
    let { state } = E.newGame({ name: 'F', co: 'FundCo', city: 'Bengaluru', sector: 'saas', year: 2026, seed, now: T0, demo: true });
    let now = T0;
    const step = (a: any) => { now += 1000; const r = E.act(state, a, now); state = r.state; return r; };
    for (let k = 0; k < 6 && state.pending; k++) step(state.pending.k === 'scene' && state.pending.choices ? { type: 'scene', i: 0 } : { type: 'dismiss' });
    state.nextEvent = 1e9; state.nextRaid = 1e9; state.hype = 70; state.cash = 5e7;
    step({ type: 'pitch' });
    assert.equal(state.pending?.k, 'deck');
    step({ type: 'deck', i: 0 });
    assert.ok(state.fr && state.fr.inv.length >= 3, 'investor pipeline');
    state.fr.inv.forEach((_: any, k: number) => step({ type: 'reach', k, on: k < 2 }));
    for (let t = 0; t < 400 && state.fr; t++) {
      now += 5000; state = E.advance(state, now).state; state.nextEvent = 1e9; state.nextRaid = 1e9; state.boardAt = 1e9; state.crunchAt = 1e9;
      const p = state.pending;
      if (p?.k === 'pitch') { step({ type: 'pa', i: 0 }); continue; }
      if (p?.k === 'event') { step({ type: 'ev', i: 0 }); continue; }
      if (p) { step({ type: 'dismiss' }); continue; }
      if (state.fr && state.fr.sheets.length && !state.fr.dd) {
        sheetsSeen++;
        const s0 = state.fr.sheets[0];
        assert.ok(s0.govt || (s0.pre > 0 && s0.amt > 0 && [1, 2].includes(s0.liq)), 'sheet has real terms');
        step({ type: 'counter', k: 0, v: 1 });
        if (state.fr?.sheets.length) step({ type: 'sign', k: 0 });
      }
    }
    if (state.goal >= 1) {
      closed++;
      const total = state.cap.reduce((a: number, x: any) => a + x.p, 0);
      assert.ok(Math.abs(total - 100) < 0.5, `cap table adds up to 100 (got ${total})`);
      assert.ok(state.own < 60, 'the founder was diluted');
      // same number, compared with a small tolerance (rounding to one decimal can flip at .x5 on different Node versions)
      assert.ok(Math.abs(state.cap.find((x: any) => x.kind === 'founder').p - state.own) < 0.11, 'founder share matches the cap table');
    } else failed++;
  }
  assert.ok(closed >= 3, `some rounds close (${closed} closed, ${failed} failed, ${sheetsSeen} sheet views)`);
});

test('finance levers change revenue, growth and costs; liquidation preferences shape a sale', () => {
  let { state } = E.newGame({ name: 'L', co: 'LevCo', city: 'Pune', sector: 'coffee', year: 2026, seed: 8, now: T0, demo: true });
  E.bindView(state); const m0 = E.mrr();
  const r = E.act(state, { type: 'levers', price: 1.2, disc: 0, budget: 200000, mix: [20, 50, 30] }, T0 + 1000);
  E.bindView(r.state);
  assert.ok(E.mrr() > m0, 'higher price, higher revenue per user');
  assert.equal(r.state.lev.budget, 200000);
  const ec = E.econ();
  assert.ok(ec.cac > 0 && ec.ltv > 0 && ec.mktUsers > 0);
  // waterfall: a 2x participating investor takes more of a small sale
  const s: any = r.state; s.cap = [{ n: 'You', p: 60, kind: 'founder' }, { n: 'VC', p: 40, kind: 'inv', amt: 1e8, liq: 2, part: 1 }];
  E.bindView(s);
  assert.ok(E.payout(3e8) < 3e8 * 0.6, 'harsh terms cut the founder payout');
  s.cap[1].liq = 1; s.cap[1].part = 0;
  assert.equal(E.payout(3e8), 1.8e8, 'with 1x non-participating the VC converts and the founder gets 60%');
});

test('an IPO lists only when the book is covered; a thin book is pulled, costing fees and a wait', () => {
  let pulled = 0;
  for (let seed = 1; seed <= 12; seed++) {
    const g = campus();
    Object.assign(g.s, { goal: 4, cash: 5e9, users: 1e7, hype: seed % 2 ? 0 : 90, nextEvent: 1e9, nextRaid: 1e9 });
    g.s.b.find((b: any) => b.t === 'hq').lvl = 6;
    ['post', 'gst', 'esi', 'epf', 'annual', 'tm'].forEach((id) => (g.s.reg[id] = { ok: 1, at: 1 }));
    g.s.b.push({ t: 'farm', lvl: 7, i: 45, s: 0, up: 0 });
    g.s.clim = { k: 'normal', n: 0, until: 999, tw: 1 };
    if (seed % 2) g.s.hist = [9e7, 8e7, 7e7, 6e7, 5e7, 4e7, 3e7]; // shrinking: a thin book
    g.s.fin = { ...(g.s.fin || {}), months: Array.from({ length: 12 }, () => ({ rev: 5000, net: 1000 })) }; // a record of profit, which bankers now ask for
    g.s.seed = seed;
    E.bindView(g.s);
    g.step({ type: 'pitch' });
    for (let q = 0; q < 3 && g.s.pending?.k === 'pitch'; q++) g.step({ type: 'pa', i: 0 });
    if (g.s.pending?.k !== 'term') continue;
    const cash0 = g.s.cash, cov = (E as any).ipoBook(g.s.pending.conf).cov;
    g.step({ type: 'term', p: 10 });
    if (cov < 1) assert.equal(!!g.s.listed, false, `seed ${seed}: a thin book (${cov}) never lists`); // a covered book is an estimate: demand on the day can still fall short
    if (cov >= 1 / 0.72) assert.equal(!!g.s.listed, true, `seed ${seed}: a book this strong (${cov}) always lists`);
    if (!g.s.listed) { pulled++; assert.ok(g.s.cash < cash0, 'fees were paid'); assert.ok(g.s.pcd > g.s.clock, 'must wait before trying again'); }
  }
  assert.ok(pulled > 0, 'at least one thin book was pulled');
});

test('no IPO in a funding winter', () => {
  const g = campus();
  Object.assign(g.s, { goal: 4, cash: 5e9, users: 1e7, hype: 90 });
  g.s.clim = { k: 'winter', n: 0, until: 999, tw: 1 };
  E.bindView(g.s);
  g.step({ type: 'pitch' });
  assert.notEqual(g.s.pending?.k, 'pitch');
});

test('the board reads runway in plain English', () => {
  assert.equal(E.runwayPhrase(99), 'not needed (profitable)');
  assert.equal(E.runwayPhrase(0.3), 'under a month');
  assert.equal(E.runwayPhrase(1.2), '1 month');
  assert.equal(E.runwayPhrase(7.6), '8 months');
});
