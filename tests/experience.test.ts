import test from 'node:test'
import assert from 'node:assert/strict'
import * as E from '../lib/engine/core.ts'
import {commonSpaces,projects} from '../lib/client/plazas.ts'
const now=Date.UTC(2026,5,1)
function start(demo=true):any{
 const s=E.newGame({name:'Meera',co:'Kestrel',city:'Bengaluru',sector:'saas',year:2026,seed:34,now,demo}).state
 s.pending=null
 return s
}
test('pursuing the buyer opens real terms immediately and a split comes back at renewal',()=>{
 let s=start(false),t=now
 const act=(type:string,i=0,pilot=false)=>{
  const r=E.act(s,{type,i,pilot},t+=1000)
  assert.ok(!r.error,String(r.error))
  s=JSON.parse(JSON.stringify(r.state))
 }
 act('choose',1)
 act('next',0,true)
 assert.equal(s.arcCard.pilotStep,1)
 const c=s.arcCard.c
 assert.equal(c[2].fx.cash,Math.round(c[0].fx.cash/2))
 act('choose',2)
 assert.equal(s.flags.pilot,'split')
 for(let i=0;i<8;i++){
  act('next')
  if(s.card==='arc'&&s.arcCard?.pilotStep===2){
   assert.match(s.arcCard.text,/split the bill/)
   act('choose',1)
   assert.equal(s.flags.pilotClosed,'protect')
   return
  }
  act('choose')
 }
 assert.fail('missing renewal')
})
test('HQ-only roles show one warning, remain blocked, then can be hired after space opens',()=>{
 let s=start()
 s.staff.eng=E.seatInfo(s)!.cities[0].desks
 s.staff.hr=0;s.cash=1e9
 const hire={type:'hire',r:'hr'}
 s=E.act(s,hire,now).state
 assert.equal(s.pending?.k,'need')
 s=E.act(s,{type:'dismiss',t:'need'},now).state
 const cash=s.cash
 s=E.act(s,hire,now).state
 assert.notEqual(s.pending?.k,'need')
 assert.equal(s.cash,cash)
 assert.equal(s.pend.length,0)
 s.staff.eng=0
 s=E.act(s,hire,now).state
 assert.equal(s.pend[0].r,'hr')
})
test('ambitious rivals reconcile when both trust the founder, without repeating the reward',()=>{
 let s=start()
 s.ts=now;s.staff.eng=2;s.mi=13;s.miU=13;s.clock=119;s.nextEvent=1e8
 s.ppl=['Uma','Asha'].map((n,i)=>({n,id:'p'+(i+1),role:'eng',tr:'ambitious',trust:80,xp:0,mi:1}))
 s=E.advance(s,now+10000).state
 assert.equal(s.ppl.find((p:any)=>p.id==='p1').peer.kind,'rivals')
 assert.equal(s.ppl.find((p:any)=>p.id==='p2').peer.id,'p1')
 s=JSON.parse(JSON.stringify(s))
 // the test jumps three months: a pay talk left unanswered would time out, and how that ends is the dice's call, not this test's
 s.inbox=(s.inbox||[]).filter((m:any)=>!m.pid)
 s.clock=479;s.mi=16;s.pending=null
 for(const p of s.ppl)if(p.peer)p.trust=95
 s=E.advance(s,now+20000).state
 assert.equal(s.ppl.find((p:any)=>p.id==='p1').peer.kind,'allies')
 assert.equal(s.ppl.find((p:any)=>p.id==='p2').peer.kind,'allies')
 s=E.advance(s,now+30000).state
 assert.equal(s.storyPages.filter((p:any)=>p.id.startsWith('pair-')).length,2)
})
test('local investments transform vacant lots without taking away build sites',()=>{
 const lots=Array.from({length:12},(_,k)=>({k,x:k,z:0}))
 assert.deepEqual(projects([{t:'farm',lvl:1}],0),[])
 const choices=projects([{t:'farm',lvl:2},{t:'gym',lvl:1}],500)
 assert.deepEqual(choices,['market','dispatch','club'])
 const a=commonSpaces(lots,new Set(),'Hyderabad',choices)
 const used=new Set(a.sites.map(s=>s.lot.k))
 assert.equal(used.size,3)
 const b=commonSpaces(lots,used,'Hyderabad',choices)
 assert.ok(b.sites.every(s=>!used.has(s.lot.k)&&s.lot!==b.stall&&!b.gardens.includes(s.lot)))
})

test('campaigns reserve overdue salaries and invoices, including when a menu was opened earlier',()=>{
 for(const type of ['expand','attack']){
  const s=start()
  s.cash=1500000;s.ap=900000;s.cd=0
  s.pending={k:type==='expand'?'city':'attack',rv:[{n:'Mumbai',p:1,diff:1,gain:10,cost:600001}]}
  assert.equal(E.campaignCash(s),600000)
  const blocked=E.act(s,{type,k:0},now).state
  assert.equal(blocked.cash,s.cash)
  assert.equal(blocked.ap,s.ap)
  assert.equal(blocked.pending?.k,s.pending.k)
  s.pending.rv[0].cost=600000
  const allowed=E.act(s,{type,k:0},now).state
  assert.equal(allowed.cash,900000)
  assert.equal(allowed.pending?.k,'evout')
 }
})
test('a creditor bridge pays arrears immediately and clears the ultimatum',()=>{
 const s=start()
 s.cash=0;s.ap=1000000;s.apM=3;s.ultAt=10;s.ultOpen=1
 s.pending={k:'event',e:{title:'Creditors want their money',c:[{l:'Bridge',fx:{fund:1300000,own:-15,morale:5},set:'ultDone',t:'Paid'}]}}
 const result=E.act(s,{type:'ev',i:0},now)
 assert.ok(!result.error,String(result.error))
 const a=result.state
 assert.equal(a.ap,0)
 assert.equal(a.ultAt,0)
 assert.equal(a.apM,0)
 assert.equal(a.cash,300000)
 assert.ok(a.own<s.own)
})
test('raids on other founders respect the same reserve',()=>{
 const s=start()
 s.cash=200000;s.ap=100000;s.cd=0
 const r=E.attackPlayer(s,{co:'Aster',name:'Anu',defense:5,cash:500000},now)
 assert.match(String(r.error),/overdue bills/)
 assert.equal(r.state.cash,s.cash)
 assert.equal(r.state.ap,s.ap)
})

test('large balances reconcile floating point noise and still flag missing cash',()=>{
 const s=start()
 s.cash=36784603785.87
 s.led.bal=s.cash+.00003
 s.led.acc={rev:0,sal:0,ops:0,un:0}
 const a=E.advance(s,now).state
 assert.equal(a.led.bal,a.cash)
 assert.equal(a.led.u||0,0)
 a.cash-=.02
 const b=E.advance(a,now).state
 assert.equal(b.led.u,1)
})
