import test from 'node:test';
import assert from 'node:assert/strict';
import { marketFor, marketStrength, rivalMove, tactic } from '../lib/engine/markets.ts';
import { MOVES, PLAYS, scorePlay, HQ_WEIGHTS } from '../lib/engine/turf.ts';
import { marketFocus, quote, forecast } from '../lib/engine/industry.ts';

const x = {sector:'upi',city:'Hyderabad',mi:10,users:2500,health:95,free:2000,season:1,revenue:3e6,staff:{},sites:{}};
test('UPI competes for QR usage. Local share matters less than for delivery and more than for global software',()=>{
  assert.match(marketFor('upi').audience,/QR/);
  assert.match(rivalMove('upi','poach',MOVES.poach).t,/QR/);
  assert.match(tactic('upi','serve',PLAYS.serve).n,/settlement/);
  assert.ok(marketFor('upi').exposure < marketFor('food').exposure);
  assert.ok(marketFor('upi').exposure > marketFor('aiglobal').exposure);
  assert.equal(marketFocus(x,1).name,'High-volume merchants');
  assert.equal(marketFocus({...x,sector:'food'},1).name,'HITEC City');
  assert.match(marketFocus({...x,sector:'saas'},1).name,/Enterprise/);
});
test('the same settlement helpline loses after rushed activation and wins after clearing alerts',()=>{
  const last = forecast(x,quote(x,'fast')!);
  const next = {...x,mi:11};
  const audited = forecast(next,quote(next,'audit')!,last);
  const base = {price:50,service:60,product:50,name:50};
  const play = (h:typeof last)=>{
    const s = marketStrength({...x,industry:{last:h}},base);
    return scorePlay('serve','poach',s.service,'price',0,38,[],HQ_WEIGHTS);
  };
  assert.ok(last.carry>0);
  assert.equal(audited.carry,0);
  assert.equal(play(last).won,false);
  assert.equal(play(audited).won,true);
  assert.equal(base.service,60);
});
