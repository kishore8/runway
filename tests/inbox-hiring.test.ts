import test from 'node:test';
import assert from 'node:assert/strict';
import {proposal} from '../lib/engine/track-record.ts';
import * as E from '../lib/engine/core.ts';
const now=1800000000000;
const accept={type:'msg',id:'m101',i:0};
const seat={hire:'eng',fee:10000,fx:{cash:-10000}};
function offer(choice:any=seat,fields:any={}){
 const s=E.newGame({name:'Asha',co:'Daybreak',city:'Bengaluru',sector:'saas',year:2026,seed:13,now,country:'in',demo:true} as any).state;
 s.pending=null;
 s.inbox=[{id:'m101',title:'Hire',mi:s.mi,exp:s.mi+2,c:[{l:'Hire',t:'Joining soon',...choice},{l:'Wait',t:'Maybe later'}],...fields}];
 return s;
}
test('seat recommendations charge once, reserve a desk, then count on payroll and update the message',()=>{
 const s=offer();
 const before=E.payrollInfo(s)!;
 const a=E.act(s,accept,now);
 assert.ok(!a.error);
 const p=JSON.parse(JSON.stringify(a.state));
 assert.equal(p.cash,s.cash-seat.fee);
 assert.equal(p.inbox.find((x:any)=>x.id===accept.id).hiring,'pending');
 assert.equal(p.pend.length,1);
 assert.equal(E.seatInfo(p)!.used,1);
 assert.equal(E.payrollInfo(p)!.heads,before.heads);
 assert.equal(E.act(p,accept,now).error,'bad message');
 const joined=E.advance(p,now+31000).state;
 assert.equal(joined.pend.length,0);
 assert.equal(joined.inbox.find((x:any)=>x.id===accept.id).hiring,'joined');
 assert.equal(E.payrollInfo(joined)!.heads,before.heads+1);
 assert.ok(E.payrollInfo(joined)!.total>before.total);
 assert.equal(E.advance(joined,now+32000).state.staff.eng,1);
});
test('no desk, no money and role limits never report a successful hire or charge a fee',()=>{
 for(const reason of ['full','poor','limit']){
  const s=offer(reason==='limit'?{...seat,hire:'cfo'}:seat);
  if(reason==='full')s.staff.eng=E.seatInfo(s)!.total;
  if(reason==='poor'){s.cash=1;s.led.bal=1}
  if(reason==='limit')s.staff.cfo=1;
  const r=E.act(s,accept,now).state;
  assert.equal(r.inbox.find((x:any)=>x.id===accept.id).hiring,'blocked');
  assert.match(r.inbox.find((x:any)=>x.id===accept.id).res,/No offer/);
  assert.equal(r.cash,s.cash);
  assert.equal(r.pend.length,0);
 }
});
test('a referral uses an available branch desk and joins the right team',()=>{
 const s=offer({refer:true},{pid:'p1'});
 s.ppl=[{id:'p1',n:'Ananya',role:'rep',tr:'loyal',trust:70,mi:1}];
 s.staff.rep=E.seatInfo(s)!.total;
 s.cities.push('Pune');
 s.b.push({t:'hq',i:E.PLOT+s.b[0].i,lvl:1,s:0,up:0});
 const r=E.act(s,accept,now).state;
 assert.equal(r.pend[0].c,'Pune');
 assert.equal(r.cash,s.cash);
 const joined=E.advance(r,now+31000).state;
 assert.equal(joined.place.Pune.rep,1);
 assert.equal(joined.staff.rep,s.staff.rep+1);
});
test('permanent ops hires charge the quoted fee and alumni keep their identity',()=>{
 const s=offer({hireOps:true,fee:22000,ops:8},{ops:'stretch'});
 const a=E.act(s,accept,now).state;
 assert.equal(a.cash,s.cash-22000);
 assert.equal(a.pend[0].r,'ops');
 const alumni=offer({alumHire:{n:'Ananya',role:'eng',tr:'loyal',xp:4,co:'Prev'}});
 const b=E.act(alumni,accept,now).state;
 assert.equal(b.cash,alumni.cash);
 assert.equal(E.advance(b,now+31000).state.ppl[0].n,'Ananya');
});

test('a board target is not an offer and either finance role qualifies only on joining',()=>{
 for(const role of ['fin','cfo']){
  const s=offer({l:'Set a finance target'},{agenda:'cfo'});
  s.inbox[0].c[0].commitment=proposal(s,'cfo',{finance:0,revenue:1,burn:1,cities:1});
  const plan=E.act(s,accept,now).state;
  assert.equal(plan.pend.length,0);
  E.bindView(plan);
  assert.equal(E.trackInfo()?.plan?.now.met,false);
  plan.inbox.push({id:'m102',title:'Finance',mi:plan.mi,exp:plan.mi+2,c:[{l:'Hire',hire:role,fee:1000,fx:{cash:-1000}},{l:'Wait'}]});
  const pending=E.act(plan,{...accept,id:'m102'},now).state;
  E.bindView(pending);
  assert.equal(E.trackInfo()?.plan?.now.met,false);
  E.bindView(E.advance(pending,now+31000).state);
  assert.equal(E.trackInfo()?.plan?.now.met,true);
 }
});
