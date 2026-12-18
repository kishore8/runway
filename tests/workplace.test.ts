import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
import { Action } from '../lib/game/action-schema.ts';

const now = 1800000000000;
function start(opts = {}) {
  return E.newGame({ name: 'Asha', co: 'Daybreak', city: 'Bengaluru', sector: 'saas', year: 2026,
    seed: 13, now, country: 'in', origin: 'student', daily: true, ...opts } as any).state;
}

for (const i of [0, 1, 2]) test('first workplace ' + i + ' survives reload and charges once without spending a month', () => {
  const state = start();
  const s = E.act(state, {type:'dismiss'}, now).state;
  const site = E.workplaceInfo(s)!.sites[i];
  const action = Action.parse({type:'workplace', i});
  const result = E.act(s, action, now);
  assert.ok(!result.error, result.error);
  const saved = JSON.parse(JSON.stringify(result.state));
  assert.equal(saved.cash, s.cash-site.cost);
  assert.equal(saved.led.bal, saved.cash);
  assert.equal(saved.morale, Math.min(100,s.morale+site.morale));
  assert.equal(saved.hype, Math.min(100,s.hype+site.hype));
  assert.equal(saved.mi, 0);
  assert.equal(saved.workplace.site, i);
  assert.equal(saved.storyPages.filter((p:any)=>p.id==='workplace').length,1);
  assert.equal(E.act(saved,action,now).error,'not now');
  const opened = E.act(saved,Action.parse({type:'doors'}),now).state;
  assert.equal(opened.workplace.opened,true);
  assert.equal(opened.card,'cofounder');
  const next = E.act(opened,{type:'choose',i:1},now);
  assert.ok(!next.error);
  assert.equal(next.state.mi,1);
  assert.equal(E.workplaceInfo(next.state),null);
});

test('invalid, unaffordable and legacy starts cannot spend on a new site', () => {
  const s=start();
  assert.equal(E.act(s,{type:'doors'},now).error,'not now');
  assert.equal(E.act(s,{type:'workplace',i:3},now).error,'not now');
  const low = {...s,cash:1};
  assert.equal(E.act(low,{type:'workplace',i:2},now).error,'insufficient runway');
  assert.equal(E.act(low,{type:'workplace',i:0},now).state.cash,1);
  for(const save of [start({demo:true}),start({team:true}),{...s,workplace:undefined}]){
    assert.equal(E.workplaceInfo(save),null);
    assert.equal(E.act(save,{type:'workplace',i:1},now).error,'not now');
  }
});
