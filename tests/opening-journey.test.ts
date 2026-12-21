import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
import {LINEUP_IN} from '../lib/engine/countries/lineup-in.ts';
import {Action} from '../lib/game/action-schema.ts';

const now=1800000000000;
function move(s:any,a:any){
 const result=E.act(s,Action.parse(a),now);
 assert.ok(!result.error,a.type+' '+result.error);
 return result.state;
}
const choose=(s:any,i:number)=>move(s,{type:'choose',i});
const next=(s:any,pilot=false)=>move(s,{type:'next',pilot});
function opening(sector='saas',partner=false,hire=-1,rich=true){
 let s=E.newGame({name:'Asha',co:'Daybreak',city:'Bengaluru',sector,year:2026,seed:13,now,country:'in',origin:'laidoff',daily:true} as any).state;
 for(const a of [{type:'dismiss'},{type:'workplace',i:0},{type:'doors'}])s=move(s,a);
 E.bindView(s);
 s=move(s,{type:'firstOrder',i:0,t:String(E.firstOrderInfo()!.price)});
 s=choose(s,partner?0:1);
 if(rich){s.cash=5000000;s.led.bal=s.cash;s.fin.cur.start=s.cash}
 return hire===-1?s:move(s,{type:'firstHire',i:hire,t:'1',on:true});
}

function path(s:any,pilot:number,rival:number,crisis:number){
 s=next(s,pilot>=0);
 if(pilot>=0){
  assert.equal(s.arcCard.pilotStep,1);
  s=next(choose(s,pilot));
 }
 assert.equal(s.arcCard.beat,'rival');
 assert.ok(s.arcCard.text.includes(s.firstOrder.buyer));
 s=next(choose(s,rival));
 assert.equal(s.arcCard.beat,'crisis');
 assert.ok(s.arcCard.title.includes(s.firstOrder.buyer));
 assert.match(s.arcCard.text,[/discount/,/queue/,/free setup/][rival]);
 if(pilot>=0)assert.match(s.arcCard.text,[/covered setup/,/by Friday/,/split the bill/][pilot]);
 s=next(choose(s,crisis));
 assert.equal(s.arcCard.beat,'angel');
 assert.equal(s.flags.crisisMet,['rescue','hands','limit'][crisis]);
 assert.equal(s.flags.pilotClosed,pilot<0?undefined:crisis===0?'expand':'protect');
 return s;
}

test('pilot, skip, different rival responses and crisis choices lead to a single offer',()=>{
 for(const pilot of [-1,0,1,2])for(const rival of [0,1,2])for(const crisis of [0,1,2]){
  const s=path(opening('saas',false,rival-1),pilot,rival,crisis);
  assert.ok(s.storyPages.some((p:any)=>p.id==='opening-crisis'));
  const done=choose(s,2);
  assert.equal(done.flags.angelMet,'declined');
  assert.equal(done.own,s.own);
  assert.equal(done.fin.months.at(-1).fund,0);
  const later=next(done);
  assert.ok(later.card!=='arc'||(!later.arcCard.beat&&!later.arcCard.pilotStep));
 }
});

test('terms survive a reload and issue the exact stake once across every Indian sector',()=>{
 for(const entry of LINEUP_IN){
  const sector=typeof entry==='string'?entry:entry.id;
  const offer=path(opening(sector,true,1),1,1,1);
  assert.equal(offer.ppl[0].trust,65);
  const [base,counter]=offer.arcCard.c;
  assert.ok(counter.stake<base.stake&&counter.fx.fund<base.fx.fund);
  assert.ok(counter.odds>=0.25&&counter.odds<=0.85,'the counteroffer can fail');
  for(const i of [0,1]){
   const term=offer.arcCard.c[i];
   const s=choose(JSON.parse(JSON.stringify(offer)),i);
   if(s.flags.angelMet==='walked'){assert.equal(i,1);assert.ok(!s.cap||!s.cap.some((x:any)=>x.round==='Angel'));continue}
   assert.equal(s.flags.angelMet,i?'negotiated':'took');
   assert.equal(s.fin.months.at(-1).fund,term.fx.fund);
   assert.equal(s.led.e.filter((e:any)=>e.c==='fund'&&e.a===term.fx.fund).length,1);
   assert.ok(Math.abs(s.cap.reduce((a:number,x:any)=>a+x.p,0)-100)<1e-6);
   assert.equal(s.cap.find((x:any)=>x.round==='Angel').p,term.stake);
   assert.equal(s.own,Math.round(offer.own*(100-term.stake)/10)/10);
   assert.equal(s.goal,0);
   assert.equal(E.act(s,{type:'choose',i},now).error,'not now');
  }
 }
});

test('tight cash changes the terms and the emergency prompt never offers a competing angel',()=>{
 const rival=next(opening('qcom'));
 const after=choose(next(choose(rival,0)),1);
 const high=next(after);
 const low=next({...after,cash:10000,led:{...after.led,bal:10000}});
 assert.equal(low.arcCard.c[0].stake,high.arcCard.c[0].stake+2);
 assert.equal(low.pending?.e?.title?.startsWith('Runway check'),undefined);
 const tight=opening('qcom',true,1,false);
 const first=next({...tight,cash:10000,led:{...tight.led,bal:10000}},true);
 assert.match(first.pending.e.title,/Runway check/);
 assert.ok(!first.pending.e.c.some((c:any)=>/angel/i.test(c.l)));
});

test('custom founder responses advance each beat and never mint angel shares',()=>{
 let s=next(opening());
 for(const beat of ['rival','crisis','angel']){
  assert.equal(s.arcCard.beat,beat);
  s=E.applyAiMove(s,'Talk to the buyer',{t:'They listen.',fx:{},verdict:'mixed'},now).state;
  s=next(s);
 }
 assert.equal(s.flags.angelMet,'custom');
 assert.equal(s.own,100);
 assert.ok(s.card!=='arc'||!s.arcCard.beat);
});

test('student referral can reach funding on starting cash with the quoted loan payment',()=>{
 for(const partner of [true,false])for(const seed of [13,19,24]){
  let s=E.newGame({name:'Meera',co:'Kaapi Kaadu',city:'Bengaluru',sector:'coffee',
   year:2026,seed,now,country:'in',origin:'student',daily:true} as any).state;
  for(const a of [{type:'dismiss'},{type:'workplace',i:2},{type:'doors'}])s=move(s,a);
  E.bindView(s);
  s=move(s,{type:'firstOrder',i:0,t:String(E.firstOrderInfo()!.price)});
  s=next(choose(s,partner?0:1),true);
  let borrowed=false;
  for(const beat of ['pilot','rival','crisis','angel']){
   assert.equal(s.arcCard.pilotStep?'pilot':s.arcCard.beat,beat);
   let payment=0;
   if(s.pending?.e?.title.startsWith('Runway check')){
    const e=s.pending.e;
    assert.doesNotMatch(e.text,/bridge/);
    const i=e.c.findIndex((c:any)=>c.loan);
    const {loan,l}=e.c[i];
    assert.match(l,/\/mo from next month/);
    const before=s.cash;
    s=move(JSON.parse(JSON.stringify(s)),{type:'ev',i});
    borrowed=true;
    assert.equal(s.cash,before+loan.amt);
    payment=s.loans.at(-1).emi;
    assert.equal(payment,Math.round(loan.emi*({boom:.9,normal:1,winter:1.25} as any)[s.clim.k]));
   }
   s=choose(s,beat==='angel'?0:1);
   assert.equal(s.cash,s.led.bal);
   if(payment)assert.equal(s.led.e.filter((e:any)=>e.c==='debt').at(-1).a,-payment);
   if(beat!=='angel')s=next(s);
  }
  if(partner)assert.ok(borrowed);
  assert.equal(s.flags.angelMet,'took');
  assert.equal(s.cap.filter((c:any)=>c.round==='Angel').length,1);
 }
});
