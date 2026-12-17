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
