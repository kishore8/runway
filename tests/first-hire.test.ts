import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
import { Action } from '../lib/game/action-schema.ts';
import { LINEUP_IN } from '../lib/engine/countries/lineup-in.ts';
const now=1800000000000;
function move(s:any,a:any){
 const r=E.act(s,Action.parse(a),now);
 assert.ok(!r.error,a.type+' '+r.error);
 return r.state;
}
function opening(sector='saas',partner=1){
 let s=E.newGame({name:'Asha',co:'Daybreak',city:'Bengaluru',sector,year:2026,seed:13,now,country:'in',origin:'student',daily:true} as any).state;
 for(const a of [{type:'dismiss'},{type:'workplace',i:0},{type:'doors'}])s=move(s,a);
 E.bindView(s);
 s=move(s,{type:'firstOrder',i:1,t:String(E.firstOrderInfo()!.price)});
 return move(s,{type:'choose',i:partner});
}
const hire={type:'firstHire',i:0,on:true,t:'1'};
test('garage employee stays distinct from the cofounder and cannot be hired twice',()=>{
 for(const item of LINEUP_IN)for(const partner of [0,1]){
  const s=opening(typeof item==='string'?item:item.id,partner);
  s.cash=5000000;s.led.bal=s.cash;
  E.bindView(E.publicState(s));
  const info=E.firstHireInfo()!;
  assert.ok(info);
  assert.notEqual(info.choices[0].n,info.choices[1].n);
  const next=JSON.parse(JSON.stringify(move(s,{...hire,i:partner,on:!partner})));
  const p=next.ppl.find((x:any)=>x.id===next.firstHireId);
  assert.equal(p.n,info.choices[partner].n);
  assert.equal(p.tr,info.choices[partner].tr);
  assert.equal(next.team,s.team+1);
  assert.equal(next.cash,s.cash);
  assert.equal(next.mi,1);
  assert.equal(!!p.pr,!partner);
  assert.equal(E.act(next,hire,now).error,'not now');
  assert.equal(E.act(s,{...hire,t:'2'},now).error,'not now');
  const poor={...s,cash:1,users:0};
  assert.equal(E.act(poor,hire,now).error,'insufficient runway');
 }
});
test('first employee moves into the HQ roster once with memory intact',()=>{
 const s=move(opening(),hire);
 const p=s.ppl[0];
 s.users=5000000;
 for(const k of ['incorp','bank','gst','fssai','lm'])s.reg[k]={ok:1};
 const h=move(s,{type:'next'});
 assert.equal(h.phase,'hq');
 assert.equal(h.staff[p.role],1);
 assert.equal(h.team,0);
 assert.deepEqual(h.ppl.find((x:any)=>x.id===p.id).pr,p.pr);
});
test('a promise returns at six months with distinct trust and career consequences',()=>{
 let s=move(opening(),hire);
 s.cash=20000000;s.led.bal=s.cash;
 for(let i=0;i<6;i++){
  s=move(s,{type:'next',pilot:i===0});
  s=move(s,{type:'choose',i:0});
 }
 const m=s.inbox.find((x:any)=>x.prDue);
 assert.ok(m);
 assert.match(m.text,/receipt #001/);
 const kept=move(s,{type:'msg',id:m.id,i:0});
 const broken=move(s,{type:'msg',id:m.id,i:2});
 const later=move(s,{type:'msg',id:m.id,i:1});
 assert.equal(kept.ppl[0].career.kept,true);
 assert.equal(broken.ppl[0].career.kept,false);
 assert.ok(kept.ppl[0].trust>broken.ppl[0].trust);
 assert.equal(kept.ppl[0].xp,broken.ppl[0].xp+3);
 assert.equal(later.ppl[0].pr.due,10);
});
