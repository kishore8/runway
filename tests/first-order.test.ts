import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
import { Action } from '../lib/game/action-schema.ts';
import { LINEUP_IN } from '../lib/engine/countries/lineup-in.ts';

const now=1800000000000;
function start(sector:string,site:number) {
  let s=E.newGame({name:'Asha',co:'Daybreak',city:'Bengaluru',sector,year:2026,
    seed:13,now,country:'in',origin:'student',daily:true} as any).state;
  for(const a of [{type:'dismiss'},{type:'workplace',i:site},{type:'doors'}]){
    const result=E.act(s,a,now);
    assert.ok(!result.error,result.error);
    s=result.state;
  }
  return s;
}
for (const item of LINEUP_IN) {
  const sector=typeof item==='string'?item:item.id;
  test('first order in '+sector+' pays once, survives reload and reaches the books',()=>{
    for(const i of [0,1]){
      const state=start(sector,i);
      assert.ok(!state.msd?.u1);
      E.bindView(E.publicState(state));
      const offer=E.firstOrderInfo()!;
      assert.notEqual(offer.request,'Can you help me get started today?');
      assert.ok(offer.price>0 && offer.buyer && offer.unit);
      const action=Action.parse({type:'firstOrder',i,t:String(offer.price)});
      assert.equal(E.act(state,{...action,t:'0'},now).error,'price changed');
      const result=E.act(state,action,now);
      assert.ok(!result.error,result.error);
      const s=JSON.parse(JSON.stringify(result.state));
      assert.equal(s.cash,state.cash+offer.price);
      assert.equal(s.led.bal,s.cash);
      assert.equal(s.fin.cur.sale,offer.price);
      assert.equal(s.users,state.users);
      assert.equal(s.firstOrder.personal,i===0);
      assert.equal(s.morale,state.morale-(i===0?3:0));
      assert.equal(s.msd.u1,1);
      assert.equal(s.mi,0);
      assert.ok(s.storyPages.some((p:any)=>p.id==='receipt001'&&p.line.includes(offer.buyer)));
      assert.ok(result.events.some((e:any)=>e.t==='celebrate'&&e.title.includes('First payment')));
      const repeat=E.act(s,action,now);
      assert.equal(repeat.error,'not now');
      assert.equal(repeat.state.cash,s.cash);
      const next=E.act(s,{type:'choose',i:1},now).state;
      assert.equal(next.fin.months[0].orders,offer.price);
      assert.equal(next.fin.months[0].rev,next.out.rep.rev);
      assert.equal(next.fin.cur.sale,0);
      const pilot=E.act(next,{type:'next',pilot:true},now).state.arcCard;
      assert.equal(pilot.pilotStep,1);
      assert.equal(pilot.c[0].fx.users,Math.max(6,Math.round(next.users*.18))+(i===0?3:0));
      if(i===0) assert.ok(pilot.text.includes(offer.buyer));
    }
  });
}
test('a first payment needs an open workplace and a valid choice',()=>{
 const s=start('saas',2);
 const a={type:'firstOrder',i:2,t:'0'};
 assert.equal(E.act(s,a,now).error,'not now');
 assert.equal(E.act({...s,workplace:undefined},{...a,i:0},now).error,'not now');
 assert.equal(E.act({...s,phase:'hq'},{...a,i:0},now).error,'not now');
});
