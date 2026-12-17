import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
import { Action, Batch } from '../lib/game/action-schema.ts';

test('branch plots survive single and batched action validation', () => {
  const i = 2 * E.PLOT + E.HQI + 1;
  const actions = [
    { type: 'build', i, t: 'wh' },
    { type: 'upgrade', i },
    { type: 'collect', i },
    { type: 'land', k: 10, id: 'p1' },
  ];
  for (const a of actions) assert.deepEqual(Action.parse(a), a);
  assert.deepEqual(Batch.parse({ batch: actions }).batch, actions);
  for (const bad of [{ type: 'choose', i }, { type: 'attack', k: 10 },
    { type: 'land', k: 100 }, { type: 'upgrade', i: 100 * E.PLOT },
    { type: 'collect', i: -1 }, { type: 'build', i: 1.5 }]) {
    assert.equal(Action.safeParse(bad).success, false);
    assert.equal(Batch.safeParse({ batch: [actions[0], bad] }).success, false);
  }
});

test('a warehouse starts on the selected third-city plot and cannot be placed outside owned cities', () => {
  const now = 1_800_000_000_000;
  const s = E.newGame({name:'A',co:'B',city:'Bengaluru',sector:'qcom',year:2026,seed:5,now,demo:true,lvl:3}).state;
  s.pending = null;
  s.cash = 1e8;
  for (const city of ['Mumbai', 'Chennai']) {
    s.b.push({i:s.cities.length * E.PLOT + E.HQI, t:'hq', lvl:1, s:0, up:0});
    s.cities.push(city);
    s.land[city] = [];
  }
  const i = 2 * E.PLOT + E.HQI + 1;
  const a = Action.parse({type:'build', t:'wh', i});
  assert.equal(E.act(s, {...a, i:i+E.PLOT}, now).error, 'bad plot');
  const result = E.act(s, a, now);
  assert.ok(!result.error);
  assert.ok(result.state.b.some((b:any) => b.i === i && b.t === 'wh' && b.up > 0));
});
