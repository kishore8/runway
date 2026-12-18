// Founder work: every kind has at least two jobs, every job is well formed, and every kind the game offers exists.
import test from 'node:test';
import assert from 'node:assert/strict';
import { DAYJOBS, DAYJOB_KINDS, dayKinds } from '../lib/engine/day.ts';

test('every kind offered in the garage and on the campus has at least two jobs', () => {
  for (const ph of ['garage', 'hq']) for (const k of dayKinds(ph)) {
    assert.ok((DAYJOB_KINDS as any)[k], `kind ${k} has a name and icon`);
    assert.ok(DAYJOBS.filter((j) => j.k === k).length >= 2, `kind ${k} has two jobs`);
  }
  assert.ok(!dayKinds('garage').includes('training'), 'no team training before there is a team');
});

test('every job has two questions with three answers, a best and an acceptable one', () => {
  const ids = new Set<string>();
  for (const j of DAYJOBS) {
    assert.ok(!ids.has(j.id), `duplicate id ${j.id}`);
    ids.add(j.id);
    assert.ok(j.setup({ co: 'TestCo', city: 'Pune', U: 'customers', you: 'Asha' }).length > 20);
    assert.equal(j.qs.length, 2, j.id);
    for (const q of j.qs) {
      assert.equal(q.a.length, 3, `${j.id}: ${q.q}`);
      assert.ok(q.b >= 0 && q.b <= 2 && q.ok >= 0 && q.ok <= 2 && q.b !== q.ok, `${j.id}: ${q.q}`);
      assert.ok(q.why.length > 20);
    }
  }
});

test('doing each new kind of founder work changes the company and is logged', async () => {
  const E: any = await import('../lib/engine/core.ts');
  const now0 = 1_800_000_000_000;
  let st = E.newGame({ name: 'Asha', co: 'TestCo', city: 'Pune', sector: 'saas', year: 2026, seed: 9, now: now0, country: 'in', origin: 'laidoff', daily: true } as any).state;
  const seen = new Set<string>();
  // walk through founder-work windows until every new garage kind has been done once
  for (let w = 0; w < 40 && seen.size < 3; w++) {
    const now = now0 + w * 3 * 3600e3;
    E.bindView(st);
    const info = E.dayInfo(st, now);
    if (!info) break;
    for (const job of info.jobs) {
      if (!['pricing', 'campaign', 'quality'].includes(job.k) || seen.has(job.k)) continue;
      const before = st.log.length;
      const r = E.act(st, { type: 'djob', i: job.i, ans: [0, 0] }, now);
      assert.ok(!r.error || r.error === 'done', `${job.k}: ${r.error}`);
      st = r.state;
      assert.ok(st.log.length > before, `${job.k} was logged`);
      seen.add(job.k);
    }
  }
  assert.deepEqual([...seen].sort(), ['campaign', 'pricing', 'quality']);
});

test('a founder job can be reviewed once saved and stale choices cannot score a different job', async () => {
  const E = await import('../lib/engine/core.ts');
  const { Action } = await import('../lib/game/action-schema.ts');
  const now = 1_800_000_000_000;
  const state = E.newGame({ name: 'Asha', co: 'TestCo', city: 'Pune', sector: 'saas', year: 2026, seed: 9, now, country: 'in', origin: 'laidoff', daily: true } as any).state;
  const d = E.dayInfo(state, now)!;
  const job = d.jobs[0];
  const action = Action.parse({ type: 'djob', i: job.i, id: job.id, t: String(d.w), ans: [0, 1] });
  assert.equal(E.act(state, { ...action, id: 'different' }, now).error, 'job changed');
  assert.equal(E.act(state, action, d.ends + 1).error, 'job changed');
  const saved = E.act(state, action, now);
  assert.ok(!saved.error);
  const after = E.dayInfo(saved.state, now)!;
  assert.equal(after.left, 2);
  assert.equal(after.jobs[0].done, true);
  assert.ok(after.jobs[0].res);
  assert.equal(E.act(saved.state, action, now).error, 'done');
});
