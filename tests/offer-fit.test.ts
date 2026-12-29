import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
import { objection } from '../lib/engine/offer-fit.ts';
const now=1800000000000;
function start(o={}){
 const s:any=E.newGame({name:'Uma',co:'Glow',sector:'saas',city:'Pune',year:2026,country:'in',origin:'quit',seed:77,now,demo:true} as any).state
 Object.assign(s,{pending:null,users:120,hype:30,morale:65,phase:'hq',nextEvent:99999,nextRaid:99999,cash:10000000,mi:12,...o})
 for(const b of s.b)if(b.t==='hq')b.lvl=4
 E.bindView(s)
 return s
}
const act=(s:any,a:any)=>{const d=E.act(s,a,now);assert.ok(!d.error,d.error);return d.state as any}
test('the same offer is independent of attempt count and seed',()=>{
 for (const hireN of [0,1,2,5,9]) for(const morale of [30,85]) {
   const s=start({hireN,seed:200+hireN,hype:5,morale,goal:0,infl:1.4});
   const quote=E.hiringPreview('eng')!;
   const a=act(s,{type:'hire',r:'eng'});
   assert.equal(a.pend.length,morale===85?1:0);
   if (morale===85) {
    assert.equal(a.pend[0].fee,quote.fee);
    assert.ok(a.log.some((x:any)=>x.m.includes((E as any).money(quote.salary)+'/month')));
   } else assert.equal(a.cash,s.cash);
 }
});
test('payroll and competition matter at the margin',()=>{
 const x={role:'eng',after:4,morale:50,reach:25,stage:0,overdue:0,boom:false,pending:0};
 assert.equal(objection(x),'');
 assert.match(objection({...x,after:.7}),/salary/);
 assert.match(objection({...x,after:2,overdue:5000}),/bills/);
 assert.match(objection({...x,boom:true,poacher:'Glow'}),/Glow/);
});
test('costs and demand change by sector and backlogs follow a new launch',()=>{
 const menu=(sector:string,carry=0)=>{
  const s=start({sector,industry:{last:{carry,quality:0,month:12}}});
  const a=act(s,{type:'cityMenu'});
  E.bindView(a);
  return a.pending.rv.map((city:any)=>({...city,...E.campaignOutlook(city,true)}));
 };
 const upi=menu('upi'),food=menu('food'),software=menu('saas'),backlog=menu('upi',10);
 assert.ok(upi.length>1);
 assert.notDeepEqual(upi.map((x:any)=>x.cost),food.map((x:any)=>x.cost));
 assert.notDeepEqual(upi.map((x:any)=>x.gain),software.map((x:any)=>x.gain));
 assert.ok(upi.some((x:any,i:number)=>x.odds>backlog[i].odds));
 assert.ok(upi.every((x:any,i:number)=>x.cost===backlog[i].cost));
 assert.match(upi[0].audience,/QR/);
});
