import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
import * as I from '../lib/engine/industry.ts';
import {LINEUP_IN} from '../lib/engine/countries/lineup-in.ts';
import {Action} from '../lib/game/action-schema.ts';

const now=1800000000000;
const x=(sector:string):I.Inputs=>({sector,mi:1,users:10000,revenue:5000000,season:1,health:90,free:10000,sites:{farm:1},staff:{}});
function play(sector:string,extra={}):any{
 return E.newGame({name:'Mira',co:'North',sector,city:'Bengaluru',year:2026,seed:13,now,country:'in',origin:'serial',daily:true,...extra}).state;
}
function move(s:any,a:any){
 const out=E.act(s,Action.parse(a),now);
 assert.ok(!out.error,a.type+' '+out.error);
 return out.state as any;
}

test('every Indian sector offers three bookable plans with persistent outcomes',()=>{
 const titles=new Set();
 for(const entry of LINEUP_IN){
  const sector=typeof entry==='string'?entry:entry.id;
  const cfg=I.config(sector)!;
  assert.ok(cfg,sector);
  titles.add(cfg.title);
  const input=x(sector);
  assert.equal(cfg.choices.length,3);
  const available=cfg.choices.filter(c=>!I.lock(input,c.id));
  assert.ok(available.length,sector);
  const history=available.map(c=>I.forecast(input,I.quote(input,c.id)!));
  for(const choice of cfg.choices){
   assert.ok(choice.id.length<=10);
   const next={...input,mi:2};
   assert.ok(history.some(h=>!I.lock(next,choice.id,h))||!I.lock(input,choice.id),sector+' '+choice.id);
   for(const h of history){
    const result=I.forecast(next,I.quote(next,choice.id)!,h);
    assert.ok(result.summary&&result.carry>=0&&Number.isFinite(result.sales)&&result.sales>=0,sector);
   }
  }
 }
 assert.equal(titles.size,20);
});

test('rain is priced at commitment and operations capacity reduces the hit',()=>{
 const rain={...x('logistics'),city:'Mumbai',calendarMonth:6};
 const order=I.quote(rain,'pickup')!;
 assert.equal(order.local?.pct,-9);
 assert.equal(I.localMarket({...rain,staff:{ops:2}})?.pct,-3);
 assert.equal(I.localMarket({...rain,calendarMonth:0})?.pct,0);
 assert.equal(I.forecast(rain,order).sales,I.forecast({...rain,calendarMonth:0},order).sales);
});

test('trusted lead rescues the delayed warranty queue only once',()=>{
 const s=play('ev',{demo:true});
 s.pending=null;
 s.ppl=[{id:'p9',tr:'loyal',n:'Dev',xp:12,mi:0,trust:85,role:'eng',career:{stage:'lead',at:1}}];
 s.staff.eng=1;
 s.clock=119;s.miU=s.mi;s.nextEvent=9999;s.nextRaid=9999;
 s.industry={order:{...I.quote({...x('ev'),mi:s.mi},'rush')!},last:{quality:0,carry:600,month:s.mi}};
 const a:any=E.advance(s,now+1500).state;
 assert.ok(a.industry.last.summary.includes('Dev prevented'),a.industry.last.summary);
 assert.ok(a.ppl.find((p:any)=>p.id==='p9')?.career?.rescue,JSON.stringify(a.ppl.map((p:any)=>p.id)));
 assert.equal(a.storyPages.filter((p:any)=>p.id==='rescue-p9').length,1);
});

test('delegation requires experience and trust and respects the founder limit',()=>{
 const s=play('saas',{demo:true});
 s.pending=null;s.staff.eng=1;
 s.ppl=[{id:'p7',tr:'loyal',n:'Dev',role:'eng',trust:50,xp:8,mi:0}];
 s.clock=119;s.miU=s.mi;s.nextEvent=9999;s.nextRaid=9999;
 const cmd={type:'delegate',id:'cto',t:'p7',budget:100000,i:s.mi};
 assert.ok(E.act(s,cmd,now).error);
 s.ppl[0].trust=70;
 const limited=move(s,{...cmd,budget:1});
 assert.ok(!(E.advance(limited,now+1500).state as any).industry?.order);
 const a=move(s,cmd);
 const next:any=E.advance(a,now+1500).state;
 assert.equal(next.industry?.order?.id,'harden',next.mandate?.note);
 assert.ok(next.industry.order.fee<=cmd.budget);
 assert.deepEqual(move(a,{type:'delegate',id:'off'}).mandates,{});
});

test('a CTO, a COO and a CPO hold seats at once, agree on one plan and stay inside the cash reserve',()=>{
 const base=()=>{
  const s=play('saas',{demo:true});
  s.pending=null;s.staff.eng=2;s.staff.ops=1;s.staff.mkt=1;
  s.ppl=[{id:'p1',tr:'loyal',n:'Dev',role:'eng',trust:80,xp:9,mi:0},{id:'p2',tr:'loyal',n:'Uma',role:'ops',trust:80,xp:9,mi:0},
   {id:'p3',tr:'loyal',n:'Ravi',role:'mkt',trust:80,xp:9,mi:0},{id:'p4',tr:'loyal',n:'Isha',role:'eng',trust:80,xp:9,mi:0}];
  s.clock=119;s.miU=s.mi;s.nextEvent=9999;s.nextRaid=9999;
  return s;
 };
 let s=base();
 const seat=(id:string,t:string)=>({type:'delegate',id,t,budget:1e8,i:s.mi});
 s=move(s,seat('cto','p1'));s=move(s,seat('coo','p2'));s=move(s,seat('cpo','p3'));
 assert.deepEqual(Object.keys(s.mandates).sort(),['coo','cpo','cto'],'assigning one seat no longer replaces another');
 assert.equal(E.act(s,Action.parse(seat('cpo','p1')),now).error,'already leading','one person holds one seat');
 E.bindView(s);
 assert.ok(E.mandateInfo().filter((m:any)=>['cto','coo','cpo'].includes(m.key)).every((m:any)=>m.active));
 const next:any=E.advance(s,now+1500).state;
 const order=next.industry?.order;
 assert.ok(order,JSON.stringify(Object.values(next.mandates).map((d:any)=>d.note)));
 const notes=Object.values(next.mandates).map((d:any)=>d.note);
 assert.equal(new Set(notes).size,1,'every seat reports the same shared plan');
 assert.match(notes[0] as string,/booked/);
 // one seat stops, the others stay
 const two=move(s,{type:'delegate',id:'off',t:'coo'});
 assert.deepEqual(Object.keys(two.mandates).sort(),['cpo','cto']);
 // the CFO reserve: with cash only just above a month of costs, nobody books anything
 const poor=base();poor.cash=1;poor.led.bal=1;
 let p=move(poor,{type:'delegate',id:'cto',t:'p1',budget:1e8,i:poor.mi});
 p=move(p,{type:'delegate',id:'coo',t:'p2',budget:1e8,i:poor.mi});
 const after:any=E.advance(p,now+1500).state;
 assert.ok(!after.industry?.order||after.industry.order.fee===0,'no paid plan below the reserve');
});

test('a game saved with the older single acting lead keeps its seat',()=>{
 const s=play('saas',{demo:true});
 s.pending=null;s.staff.eng=1;
 s.ppl=[{id:'p7',tr:'loyal',n:'Dev',role:'eng',trust:80,xp:8,mi:0}];
 s.mandate={pid:'p7',key:'cto',budget:1e8,from:s.mi,name:'Dev'};
 E.bindView(s);
 assert.ok(E.mandateInfo().find((m:any)=>m.key==='cto')!.active);
 const t=move(s,{type:'delegate',id:'off',t:'cto'});
 assert.equal(t.mandate,undefined);
 assert.deepEqual(t.mandates,{});
});

test('prior decisions affect only the returning founder and matching path',()=>{
 for(const priorChoice of ['bootstrap','service','counter',undefined]){
  let s=play('saas',{priorChoice,prevCo:'Old Town'});
  for(const a of [{type:'dismiss'},{type:'workplace',i:0},{type:'doors'}])s=move(s,a);
  E.bindView(s);const morale=s.morale;
  s=move(s,{type:'firstOrder',i:0,t:String(E.firstOrderInfo()!.price)});
  assert.equal(s.morale,morale-(priorChoice==='bootstrap'?0:3));
  s=move(s,{type:'choose',i:1});
  s.cash=5000000;
  for(let i=0;i<3;i++){
   s=move(s,{type:'next',pilot:false});
   if(i===1)assert.equal(s.arcCard.text.includes('Old Town'),priorChoice==='service');
   if(i===2)assert.equal(s.arcCard.c[0].stake-s.arcCard.c[1].stake,priorChoice==='counter'?4:3);
   else s=move(s,{type:'choose',i:1});
  }
 }
});

test('targeting a neighbourhood trades reach for receipts and repeated exposure fades',()=>{
 const base={...x('food'),city:'Bengaluru',calendarMonth:2};
 const result=(district:number,lastDistrict?:number)=>{
  const plan=I.quote({...base,district,lastDistrict},'riders')!;
  return I.forecast(base,JSON.parse(JSON.stringify(plan)));
 };
 assert.ok(result(1).sales>result(0).sales);
 assert.ok(result(1).users<result(0).users);
 assert.ok(result(2).users>result(0).users);
 assert.ok(result(1,1).sales<result(1).sales);
 assert.ok(result(2,2).users<result(2).users);
 const s=play('food',{demo:true});
 s.pending=null;
 E.bindView(s);
 const plan=E.industryInfo(1)!.options[0];
 const action={type:'operate',id:plan.id,budget:plan.fee,i:s.mi,k:1};
 assert.ok(E.act(s,{...action,k:3},now).error);
 assert.equal(move(s,action).industry.order.district.name,'Whitefield');
});
