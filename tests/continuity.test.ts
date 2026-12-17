import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as E from '../lib/engine/core.ts'

const now=Date.UTC(2026,6,1)
function employee(kept:boolean){
 let s:any=E.newGame({demo:true,seed:33,name:'Asha',co:'Paper',sector:'saas',city:'Bengaluru',year:2026,now}).state
 s.staff.eng=2;s.cash=1e8;s.mi=4;s.clock=480;s.miU=0;s.pending=null
 s.ppl=[{id:'p3',role:'eng',n:'Uma',tr:'ambitious',trust:50,mi:0,pr:{at:0,due:4,what:'a bigger role'}}]
 s.inbox=[{id:'m93',pid:'p3',prDue:1,title:'Promise',c:[{l:'Yes',trust:25,t:'Done'},{l:'No',trust:-30,t:'No'}]}]
 const r=E.act(s,{type:'msg',id:'m93',i:kept?0:1},now)
 assert.ok(!r.error)
 s=JSON.parse(JSON.stringify(r.state))
 assert.equal(s.ppl[0].career.kept,kept)
 assert.equal(s.ppl[0].career.stage,'waiting')
 let t=now
 for(let i=0;i<120;i++){
  if(s.pending)s=E.act(s,s.pending.k==='event'?{type:'ev',i:0}:{type:'dismiss'},t).state
  s=E.advance(s,t+=5000).state
  const m=s.inbox.find((m:any)=>m.career)
  if(m){assert.ok(s.mi>=7);return {s,m,t}}
 }
 throw Error('missing career decision')
}
test('keeping a promise earns a leadership opportunity after a reload',()=>{
 const {s,m,t}=employee(true)
 assert.equal(m.c.some((x:any)=>x.path==='rival'),false)
 const p=s.ppl.find((x:any)=>x.id===m.pid)
 const next=E.act(s,{type:'msg',id:m.id,i:0},t).state
 assert.equal(next.ppl.find((x:any)=>x.id===m.pid).xp,p.xp+3)
 assert.equal(next.cash,s.cash+m.c[0].fx.cash)
})
test('a broken promise can cost a team member and strengthen the rival',()=>{
 const {s,m,t}=employee(false)
 assert.equal(m.c.at(-1).path,'stay')
 s.cities.push('Mumbai');s.place={Mumbai:{eng:s.staff.eng}};s.leads={Mumbai:m.pid}
 const next=E.act(s,{type:'msg',id:m.id,i:m.c.findIndex((x:any)=>x.path==='rival')},t).state
 assert.ok(next.rival.str>s.rival.str)
 assert.equal(next.staff.eng,s.staff.eng-1)
 assert.equal(next.place.Mumbai.eng,next.staff.eng);assert.equal(next.leads.Mumbai,undefined)
 assert.equal(next.lastDefection.n,'Uma')
 assert.ok(!next.ppl.some((x:any)=>x.id===m.pid))
})

test('a real filing or decision unlocks the month, reading the inbox does not',()=>{
 const s:any=E.newGame({name:'Asha',co:'Paper',sector:'saas',city:'Bengaluru',year:2026,seed:34,now,pace:4}).state
 s.gateAt=now+45000
 s.inbox=[{id:'m99',title:'Budget',c:[{l:'Fund it',t:'Paid'},{l:'Pass',t:'Skipped'}]}]
 assert.equal(E.act(s,{type:'inboxRead'},now).state.gateAt,s.gateAt)
 assert.equal(E.act(s,{type:'msg',id:'m99',i:1},now).state.gateAt,now)
 assert.equal(E.act(s,{type:'file',id:'dsc'},now).state.gateAt,now)
 assert.equal(E.act(s,{type:'file',id:'not-a-filing'},now).state.gateAt,s.gateAt)
})

test('a departure releases the desk and leadership and closes outstanding requests',()=>{
 const s:any=E.newGame({name:'Asha',co:'Paper',sector:'saas',city:'Bengaluru',year:2026,seed:34,now,demo:true}).state
 s.pending=null;s.cities.push('Mumbai');s.staff.eng=1;s.place={Mumbai:{eng:1}}
 s.ppl=[{id:'p1',role:'eng',n:'Uma',tr:'ambitious',trust:50,mi:0}]
 s.leads={Mumbai:'p1'}
 s.inbox=[{id:'m101',pid:'p1',title:'A raise',c:[{l:'Yes',fx:{cash:-1000},t:'Paid'}]}]
 const next=E.act(s,{type:'fire',r:'eng',i:1},now).state
 assert.equal(next.staff.eng,0)
 assert.equal(next.place.Mumbai.eng,0)
 assert.equal(next.leads.Mumbai,undefined)
 assert.equal(next.ppl.length,0)
 assert.ok(next.inbox.find((m:any)=>m.id==='m101')?.res)
 assert.ok(E.act(next,{type:'msg',id:'m101',i:0},now).error)
})

test('previewing exit outcomes leaves the cap table untouched',()=>{
 const s:any=E.newGame({name:'Asha',co:'Paper',sector:'saas',city:'Bengaluru',year:2026,seed:34,now}).state
 s.cap=[{kind:'founder',p:80},{kind:'inv',p:20,amt:90,liq:1,part:1}]
 E.bindView(s)
 const before=JSON.stringify(s.cap)
 assert.equal(E.payout(80),0)
 assert.equal(E.payout(100),8)
 assert.equal(JSON.stringify(s.cap),before)
})
