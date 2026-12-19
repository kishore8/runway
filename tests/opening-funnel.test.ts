import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
import * as F from '../lib/client/funnel.ts';
import { openingGoal } from '../lib/client/opening-hud.ts';

const now = 1800000000000;
for (const [choice, outcome, seconds] of [[0,'offer_taken',899],[1,'offer_counter',900],[2,'offer_pass',901]] as const) {
  test('opening and HUD with ' + outcome, () => {
    let record = F.fresh(now);
    F.firstLoad(record, 'intro', 0);
    F.opened(record, now);
    F.mark(record, 'opening_v2', now);
    let s: any = E.newGame({name:'Asha', co:'Daybreak', city:'Bengaluru', sector:'saas', year:2026,
      seed:13, now, country:'in', origin:'laidoff', daily:true} as any).state;
    function observe() {
      E.bindView(s);
      const snap = {...s, runKey:Number(s.climKey.split("|")[0]), mrr:0, beat:!s.out && !s.pending && !s.mv && s.card==='arc' ? s.arcCard?.beat : undefined,
        candidates:!!s.out && !!E.firstHireInfo()};
      F.observe(record, snap, now);
      record = F.load(JSON.stringify(record))!;
      assert.deepEqual(F.observe(record, snap, now), []);
    }
    function move(type:string, rest={}) {
      const out = E.act(s, {type,...rest} as any, now);
      assert.ok(!out.error, type + ' ' + out.error);
      s = out.state;
      observe();
    }
    observe();
    move('dismiss');
    assert.equal(openingGoal(s), 'Pick a site');
    move('workplace',{i:0});
    assert.equal(openingGoal(s), 'Open doors');
    move('doors');
    assert.equal(openingGoal(s), 'First sale');
    move('firstOrder',{i:0,t:String(E.firstOrderInfo()!.price)});
    move('choose',{i:1});
    if (choice !== 2) move('firstHire',{i:0,t:'1',on:true});
    for (const goal of ['Face rival','Fix crisis','Review offer']) {
      move('next',{pilot:false});
      assert.equal(openingGoal(s),goal);
      if (goal === 'Review offer') record.act = seconds;
      move('choose',{i:goal === 'Review offer' ? choice : 1});
    }
    assert.equal(openingGoal(s), null);
    assert.deepEqual(record.done.filter(k => F.OPENING.some(step=>step===k)), [...F.OPENING]);
    assert.ok(record.done.includes(outcome));
    assert.equal(record.done.includes('opening_15'), seconds<=900);
    assert.equal(record.done.includes('first_employee'), choice !== 2);
    assert.equal(F.payload(record, 'offer_answer', now).sector,'saas');
  });
}

test('old games and different runs cannot inflate opening completion',()=>{
  const r=F.fresh(now);
  F.opened(r,now);
  const s={phase:'garage',mi:0,mrr:0,team:0,runKey:42,workplace:{site:0,opened:true}};
  F.observe(r,s,now);
  assert.equal(openingGoal({phase:'garage'}),null);
  assert.ok(!r.done.includes('site_chosen'));
  F.mark(r,'opening_v2',now);
  assert.deepEqual(F.observe(r,{...s,runKey:43,firstOrder:true},now),[]);
});

test('all Indian business previews match their actual first customer, campus and hiring kit', async()=>{
  const { LINEUP_IN } = await import('../lib/engine/countries/lineup-in.ts');
  for(const item of LINEUP_IN){
    const sector=typeof item==='string'?item:item.id;
    let s:any=E.newGame({name:'Asha',co:'Daybreak',city:'Bengaluru',sector,year:2026,seed:13,now,country:'in',origin:'student',daily:true} as any).state;
    for(const a of [{type:'dismiss'},{type:'workplace',i:0},{type:'doors'}])s=E.act(s,a as any,now).state;
    E.bindView(s);
    const preview=E.sectorPreview(sector)!;
    assert.equal(preview.request,E.firstOrderInfo()!.request,sector);
    assert.ok(preview.site && preview.roles.length,sector);
    assert.ok(Object.keys(E.B).some(k=>E.bOK(k)&&E.bname(k)===preview.site),sector);
    assert.ok(preview.roles.every((name:string)=>Object.keys(E.ROLES).some(k=>E.rOK(k)&&E.rn(k)===name)),sector);
    E.sectorPreview(sector==='saas'?'qcom':'saas');
    assert.equal(E.sec().id,sector);
  }
});
