// The business chain: every kind of company has its own, partners hide what they are really like, and choices last.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { play } from './sim.ts';
import * as E from '../lib/engine/core.ts';
import { CHAINS, chainFor, chainKey, truth, answer, QUESTIONS, ASK_MAX, STORIES, DEALS } from '../lib/engine/chain.ts';

const T0 = 1_900_000_000_000;
const act = (s: any, a: any) => { const r: any = E.act(s, a, T0 + 1000); return r.state || s; };
function hq(sector = 'coffee', min = 0) {
  let st: any = null;
  for (const seed of [21, 22, 23, 24, 25, 26]) {
    play(seed, 'diligent', sector, 'Bengaluru', 2026, 'in', undefined, { maxMi: 40, onStep: (s: any) => { if (!st && s.phase === 'hq' && !s.pending && s.mi >= 8 && (s.staff?.sup || 0) + (s.staff?.rep || 0) + (s.staff?.eng || 0) >= min) st = JSON.parse(JSON.stringify(s)); } });
    if (st) break;
  }
  assert.ok(st, 'a company on the campus');
  return st;
}

test('every chain is well formed, and no partner is simply the best at everything', () => {
  for (const [k, L] of Object.entries(CHAINS)) {
    assert.equal(L.length, 4, `${k} has four stages`);
    assert.equal(new Set(L.map((s) => s.id)).size, 4, `${k} stage ids are unique`);
    for (const s of L) {
      assert.ok(s.id.length <= 10 && /^[a-z]+$/.test(s.id), `${k}/${s.id} id fits an action`);
      assert.ok(s.t && s.q.endsWith('?') && s.bad.length > 10, `${k}/${s.id} has a question and a failure`);
      for (const o of s.o) {
        assert.ok(o[0].length > 3 && o[1].length > 20, `${k}/${s.id}/${o[0]} has a name and a pitch`);
        assert.ok(Math.abs(o[2]) <= .06 && o[3] >= -.1 && o[3] <= .2 && o[4] >= .5 && o[4] <= .97 && o[5] >= 0 && o[5] <= 24 && o[6] >= 0 && o[6] <= 1.5, `${k}/${s.id}/${o[0]} is in range`);
      }
      for (const a of s.o) assert.ok(!s.o.every((b) => a[2] >= b[2] && a[3] >= b[3] && a[4] >= b[4] && a[5] <= b[5] && a[6] <= b[6]), `${k}/${s.id}: "${a[0]}" beats everything, so there is no choice`);
    }
  }
});

test('a payments company and a razor company have different chains, and every kind of business has one of its own or a close relative\'s', () => {
  assert.notDeepEqual(CHAINS.upi.map((s) => s.t), CHAINS.razor.map((s) => s.t));
  assert.ok(CHAINS.upi.some((s) => /bank/i.test(s.t)) && CHAINS.razor.some((s) => /blade/i.test(s.t)));
  for (const c of ['in', 'us', 'uk', 'sg', 'ae', 'ng']) {
    E.setCountry(c);
    for (const s of (E as any).SECTORS as any[]) { assert.ok(chainFor(s.id, s.base), `${c}: ${s.id} has a chain`); if (s.base && s.base !== s.id && !['health', 'ev', 'solar', 'logistics', 'agri', 'prop'].includes(s.id)) assert.notEqual(chainKey(s.id, s.base), s.base, `${c}: ${s.id} (${s.name}) should not borrow the ${s.base} chain`); }
  }
  E.setCountry('in');
});

test('asking reveals what a partner is like, a few questions per stage; a poor partner dodges the reliability question', () => {
  const s0 = hq(), c0: any = E.chainInfo(s0), st = c0.stages[0];
  assert.equal(c0.stages.length, 4);
  assert.deepEqual(st.o[0].known, {});
  let s = s0;
  for (let q = 0; q < QUESTIONS.length; q++) s = act(s, { type: 'chainAsk', id: st.id, i: 0, k: q });
  s = act(s, { type: 'chainAsk', id: st.id, i: 1, k: 0 });
  s = act(s, { type: 'chainAsk', id: st.id, i: 2, k: 0 });
  const c1: any = E.chainInfo(s), st1 = c1.stages[0];
  assert.equal(Object.keys(st1.o[0].known).length, 4);
  assert.equal(st1.left, 0);
  assert.equal(Object.keys(st1.o[2].known).length, 0, `only ${ASK_MAX} questions per stage`);
  const good = answer({ ...truth(CHAINS.coffee[0], 0, 1), r: .93 }, 1), bad = answer({ ...truth(CHAINS.coffee[0], 0, 1), r: .5 }, 1);
  assert.match(good, /customers/);
  assert.match(bad, /not dwell/);
});

test('signing a partner costs what it says, moves margin and growth, and an unreliable one lets you down later', () => {
  const s0 = hq(); s0.cash = 5e8;
  const c0: any = E.chainInfo(s0), st = c0.stages[0], i = 2;
  const s1 = act(s0, { type: 'chainSign', id: st.id, i });
  assert.equal(s1.chain[st.id].o, i);
  const ctl = act(JSON.parse(JSON.stringify(s0)), { type: 'chainAsk', id: st.id, i: 0, k: 0 }), paid = act(JSON.parse(JSON.stringify(s0)), { type: 'chainSign', id: st.id, i: 0 });
  assert.ok(st.o[0].cost > 0 && ctl.cash - paid.cash >= st.o[0].cost * .9, `the set-up cost is paid (${ctl.cash - paid.cash} of ${st.o[0].cost})`);
  const t = truth(CHAINS.coffee[0], i, (E as any).supplierKey(s1));
  assert.ok(Math.abs(s1.chx.m - t.m) < .0011 && Math.abs(s1.chx.g - (1 + t.g)) < .011, 'the true terms now apply every month');
  const c1: any = E.chainInfo(s1);
  assert.deepEqual(c1.stages[0].o[i].real, { m: Math.round(t.m * 1000) / 10, g: Math.round(t.g * 100) });
  // an unreliable partner fails sooner or later. The chance each month is small and is drawn from the company's own seed,
  // so ten years was enough for nine companies in ten and not for the tenth; which company this test gets depends on how
  // the simulated founder played up to here. Thirty years leaves no company out.
  let s: any = JSON.parse(JSON.stringify(s1)), failed = false, t1 = T0;
  for (let k = 0; k < 12000 && !failed && s.phase === 'hq' && s.mi < s1.mi + 360; k++) {
    t1 += 10_000; s = E.advance(s, t1).state; s.cash = Math.max(s.cash, 3e8); s.morale = Math.max(s.morale, 60); // keep the company alive so only the partner is on trial
    if (s.pending && s.pending.k === 'event' && /let you down/.test(s.pending.e.title)) { failed = true; assert.match(s.pending.e.text, /You chose “/); const s2 = E.act(s, { type: 'ev', i: 2 }, t1).state; assert.equal(s2.chain[st.id].out, 1, 'you are free to switch'); break; }
    if (s.pending?.k === 'event') {
      // the first answer that does not end the company: this loop is a trial of the partner, and a founder who sells, is
      // voted out or loses a co-founder on the way proves nothing about it. (It always took the first answer, and passed
      // only while no first answer in this game happened to end it.)
      const n = s.pending.e.c.length; let next: any = null;
      for (let j = 0; j < n && !(next && next.phase === 'hq'); j++) next = E.act(JSON.parse(JSON.stringify(s)), { type: 'ev', i: j }, t1).state;
      s = next;
    } else if (s.pending) s = E.act(s, s.pending.k === 'scene' && s.pending.choices ? { type: 'scene', i: 0 } : { type: 'dismiss' }, t1).state;
    // when another decision is already open that month, the failure costs customers quietly, with the reason in the feed
    if ((s.log || []).some((l: any) => /let you down/.test(String(l.m || l)))) failed = true;
  }
  assert.ok(failed || t.r > .8, 'the cheap partner let the company down');
});

test('AI agents: replace half a team (people leave, costs fall, morale drops) or train everyone (nobody leaves)', () => {
  const s0 = hq('saas', 0); s0.cash = 5e8; s0.staff = { ...(s0.staff || {}), sup: 4, eng: 4 }; s0.morale = 70;
  const s1 = act(s0, { type: 'aiTeam', r: 'sup', v: 1 });
  assert.equal(s1.staff.sup, 2);
  assert.equal(s1.agents.sup, 2);
  const ctl = act(JSON.parse(JSON.stringify(s0)), { type: 'chainAsk', id: 'cloud', i: 0, k: 0 });
  assert.ok(s1.morale < ctl.morale - 4 && s1.cash < ctl.cash, 'severance is paid and the team is shaken');
  const s2 = act(s1, { type: 'aiTeam', r: 'eng', v: 2 });
  assert.equal(s2.staff.eng, 4, 'nobody leaves');
  assert.ok(s2.aiTools.eng);
  const ai: any = (E.chainInfo(s2) as any).ai;
  assert.ok(ai.find((x: any) => x.r === 'sup').agents === 2 && ai.find((x: any) => x.r === 'eng').tools);
  assert.equal(act(s2, { type: 'aiTeam', r: 'law', v: 1 }).agents.law, undefined, 'only teams where agents can do the work');
});

test('every chain has a story of its own, tied to one of its stages', () => {
  for (const k of Object.keys(CHAINS)) {
    const sy = STORIES[k];
    assert.ok(sy, `${k} has a story`);
    assert.ok(CHAINS[k].some((st) => st.id === sy[0]), `${k}: the story belongs to a real stage`);
    assert.equal(sy[3].length, 3);
    for (const c of sy[3]) for (const f of Object.keys(c[1])) assert.ok(['cashPct', 'usersPct', 'hype', 'morale'].includes(f), `${k}: ${f} is an effect the game knows`);
  }
});

test('deal terms: a longer contract buys a better price, a trial costs more and has no lock; a backup covers a failure', () => {
  const s0 = hq(); s0.cash = 5e8;
  const st = (E.chainInfo(s0) as any).stages[1];
  const std = act(JSON.parse(JSON.stringify(s0)), { type: 'chainSign', id: st.id, i: 1, k: 0 });
  const long = act(JSON.parse(JSON.stringify(s0)), { type: 'chainSign', id: st.id, i: 1, k: 1 });
  const trial = act(JSON.parse(JSON.stringify(s0)), { type: 'chainSign', id: st.id, i: 1, k: 2 });
  assert.ok(long.chx.m > std.chx.m && std.chx.m > trial.chx.m, 'price follows the terms');
  const lock = (s: any) => (E.chainInfo(s) as any).stages[1].lock;
  assert.equal(lock(long), lock(std) + 12);
  assert.equal(lock(trial), 0);
  assert.equal(DEALS.length, 3);
  const bk = act(std, { type: 'chainBackup', id: st.id });
  assert.ok(bk.chain[st.id].bk && bk.chx.m < std.chx.m, 'a backup costs a little margin');
  assert.ok((E.chainInfo(bk) as any).stages[1].bk);
});

test('the chain is there in the garage from the third month, without the AI team choices', () => {
  let g: any = null;
  play(21, 'diligent', 'razor', 'Bengaluru', 2026, 'in', undefined, { maxMi: 8, onStep: (s: any) => { if (!g && s.phase === 'garage' && s.mi >= 3) g = JSON.parse(JSON.stringify(s)); } });
  assert.ok(g, 'a garage company');
  const c: any = E.chainInfo(g);
  assert.ok(c && c.phase === 'garage' && c.stages.length === 4 && /blade/i.test(c.stages[0].t));
});

test('signing a partner the company cannot pay for is refused for money, like any other spend, and changes nothing', () => {
  // The simulator reported "chainSign: no cash" once in 360 games, as a fault. Read from the code (the game itself
  // was not traced): its founder checks the price against the bank, asks three questions, and then signs; if the month
  // turns in between, salaries go out and the tap to sign can arrive with less in the bank than the price. The screen
  // disables the button by then, and the engine refuses for the same reason. What was wrong was the name of the
  // refusal: every other spend is refused as 'cash', which the simulator knows is not a fault; these two said 'no cash'.
  const s0 = hq('saas');
  const info: any = (E as any).chainInfo(s0), st = info.stages.find((x: any) => x.signed == null);
  assert.ok(st, 'a stage with nobody signed');
  const i = st.o.findIndex((o: any) => o.cost > 0), cost = st.o[i].cost;
  assert.ok(i >= 0 && cost > 0);
  // the founder could afford it when they looked
  assert.ok(s0.cash > cost);
  // then the money went: the same company with less in the bank than the price
  const poor = JSON.parse(JSON.stringify(s0));
  poor.cash = cost - 1;
  const r: any = E.act(poor, { type: 'chainSign', id: st.id, i, k: 0 }, T0 + 1000);
  assert.equal(r.error, 'cash');
  assert.equal(r.state.chain?.[st.id]?.o ?? null, null, 'nobody was signed');
  assert.ok(r.state.cash >= poor.cash - 1 && !JSON.stringify(r.state.led || []).includes(': signed '), 'and nothing was charged');
  assert.ok((r.events || []).some((e: any) => e.t === 'toast' && /You need .* to sign this/.test(e.m)), 'the founder is told what it costs');
  // with the money there it goes through
  assert.equal((E.act(JSON.parse(JSON.stringify(s0)), { type: 'chainSign', id: st.id, i, k: 0 }, T0 + 1000) as any).error, undefined);
  // and the simulator counts neither as a fault: every refusal for money in the engine has the one name
  const core = fs.readFileSync(new URL('../lib/engine/core.ts', import.meta.url), 'utf8');
  assert.ok(!core.includes("'no cash'"));
});

/* Found after Codex's review of 2 January 2027: 4,708 of 8,472 answers about reliability on the page were not the server's. */
test('what a supplier answers on the page is what the server holds, and a supplier stays who they are', () => {
  let checked = 0, later = 0; const kinds = new Set<string>();
  for (const [seed, sector] of [[701, 'qcom'], [702, 'saas'], [703, 'coffee'], [704, 'fintech']] as [number, string][]) {
    let first = '', at = -1;
    play(seed, 'diligent', sector, 'Bengaluru', 2026, 'in', undefined, { hold: true, site: 0, maxMi: 20, onStep: (s: any) => {
      if (s.mi === at || s.mi % 4) return; at = s.mi;
      const q = JSON.parse(JSON.stringify(s)), asked: any = {}; for (const i of [0, 1, 2]) for (let k = 0; k < QUESTIONS.length; k++) asked[`${i}${k}`] = 1;
      (E as any).bindView(q); const L: any = E.chainInfo(q); if (!L) return (E as any).bindView(s);
      q.chain = q.chain || {}; for (const st of L.stages) q.chain[st.id] = { ...(q.chain[st.id] || { o: null, at: 0, fails: 0 }), n: 5, asked };
      const said = (x: any) => JSON.stringify((E.chainInfo(x) as any).stages.map((st: any) => st.o.map((o: any) => [o.n, o.known, o.real])));
      const server = said(q), page = said(JSON.parse(JSON.stringify((E as any).publicState(q)))); assert.equal(page, server, `${sector} ${s.mi}`); checked++;
      const known = JSON.stringify((E.chainInfo(q) as any).stages.map((st: any) => st.o.map((o: any) => o.known))); kinds.add(known); if (first) { assert.equal(known, first, `${sector} changed by month ${s.mi}`); later++; } else first = known;
      (E as any).bindView(s);
    } } as any);
  }
  assert.ok(checked > 12 && later > 8, `${checked} ${later}`); assert.equal(kinds.size, 4, 'no two games have the same suppliers');
});
