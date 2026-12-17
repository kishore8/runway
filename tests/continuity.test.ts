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
 const next=E.act(s,{type:'msg',id:m.id,i:m.c.findIndex((x:any)=>x.path==='rival')},t).state
 assert.ok(next.rival.str>s.rival.str)
 assert.equal(next.staff.eng,s.staff.eng-1)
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
