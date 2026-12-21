import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
import { runwayLabel } from '../lib/engine/runway-label.ts';
import { why } from '../lib/engine2/brain/explain.ts';
import { milestoneSeal, witness } from '../lib/client/milestone-seal.ts';
import { db, post } from './stubs/routes.ts';

test('first month finance, company and investor estimates agree even just below a warning boundary', () => {
  const s: any = E.newGame({
    name: 'K',
    co: 'Arc',
    sector: 'qcom',
    city: 'Bengaluru',
    year: 2026,
    country: 'in',
    seed: 22,
    now: 1800000000000,
  }).state;
  E.bindView(s);
  s.cash = E.netBurn() * 5.99;
  const m = E.runwayInfo().m;
  assert.equal(runwayLabel(m, true), '5.9 mo');
  assert.equal(E.deptInfo().list.find((d: any) => d.k === 'fin').value, '5.9 months');
  assert.match(why('cash_low', { runway: m } as any), /5\.9 months/);
  assert.equal(runwayLabel(1), '1 month');
  assert.equal(runwayLabel(0.09), 'under 0.1 months');
  assert.equal(runwayLabel(100), '99+ months');
});

test('a returning solo founder sees new investors without inheriting any equity or old commitments', async () => {
  const game = await import('../app/api/game/route.ts');
  db.reset();
  db.tables.games = [
    {
      id: 'old',
      user_id: 'u1',
      status: 'ended',
      ended_at: '2026-12-20',
      state: { co: 'Old', firstAngelId: 'pebble', firstShortlist: ['neel', 'kaveri'], promise: { inv: 'pebble' } },
    },
  ];
  const res = await game.POST(
    post({ name: 'Uma', co: 'New', city: 'Pune', sector: 'saas', year: 2026, origin: 'serial' }),
  );
  assert.equal(res.status, 200);
  const state = db.tables.games.find((g) => g.state.co === 'New')!.state;
  assert.equal(state.priorAngel, 'pebble');
  assert.deepEqual(state.lastShortlist, ['neel', 'kaveri']);
  assert.ok(!state.promise && !state.firstAngelId);
  assert.equal(state.own, 100);
});

test('the bell scene credits a first hire only while they are present', () => {
  const s = { firstHireId: '1', ppl: [{ id: '1', n: 'Mira', gone: false }] };
  assert.match(witness(s, 'listing'), /Mira/);
  s.ppl[0].gone = true;
  assert.equal(witness(s, 'listing'), '');
  assert.equal(new Set([milestoneSeal('funding'), milestoneSeal('listing'), milestoneSeal('acquisition')]).size, 3);
});
