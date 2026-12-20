import test from 'node:test'
import assert from 'node:assert/strict'
import {reviewHandover,coverage,handoverNote,type Handover} from '../lib/engine/customer-loyalty.ts'
import * as E from '../lib/engine/core.ts'

const sale=():Handover=>({name:'Meera',role:'eng',job:'engineer',target:3,at:12,rival:'Sunrise',stage:'open'})
const team=()=>({mi:12,users:5000,rival:{n:'Sunrise'},staff:{eng:2},ppl:[
 {id:'p1',n:'Dev',trust:70,career:{stage:'lead',kept:true}}
]})

test('keeping a promise counts only if the lead still trusts you at renewal',()=>{
 const h=sale(),s=team()
 assert.equal(reviewHandover({...s,mi:11},h),undefined)
 assert.equal(h.stage,'open')
 assert.match(handoverNote(s,h),/Dev/)
 s.ppl[0].trust=69
 assert.equal(coverage(s,h).lead,undefined)
 s.ppl[0].trust=80
 s.ppl[0].career.kept=false
 assert.equal(coverage(s,h).lead,undefined)
 s.ppl[0].career.kept=true
 assert.equal(reviewHandover(s,h)?.lead?.id,'p1')
 assert.equal(h.stage,'held')
 assert.equal(reviewHandover(s,h),undefined)
})
test('a vacancy costs customers once and a later hire can win half back',()=>{
 const h=sale(),s=team()
 s.ppl=[]
 assert.equal(reviewHandover(s,h)?.users,-100)
 assert.equal(h.at,15)
 assert.match(handoverNote(s,h),/100/)
 const saved=JSON.parse(JSON.stringify(h))
 s.staff.eng++
 assert.equal(reviewHandover(s,saved),undefined)
 s.mi=15
 assert.equal(reviewHandover(s,saved)?.users,50)
 assert.equal(saved.stage,'recovered')
 assert.equal(reviewHandover(s,saved),undefined)
 assert.equal(reviewHandover({...s,staff:{}},h)?.users,0)
 assert.equal(h.stage,'closed')
})
test('loss is capped, and changes of rival end the contest',()=>{
 const s={...team(),users:2e7,ppl:[]}
 const h=sale()
 assert.equal(reviewHandover(s,h)?.users,-500)
 s.rival.n='Another company'
 assert.equal(reviewHandover(s,h),undefined)
 assert.equal(h.stage,'cancelled')
 assert.equal(reviewHandover({...team(),frRival:{}},sale()),undefined)
 assert.equal(reviewHandover({...team(),staff:{eng:3},ppl:[]},sale())?.users,0)
})
const now=1800000000000
function departure(){
 const s:any=E.newGame({name:'Asha',co:'Noon',sector:'saas',city:'Bengaluru',country:'in',origin:'student',year:2026,seed:13,now,demo:true} as any).state
 s.pending=null
 s.rival={n:'Sunrise',price:1,str:.3,q:1}
 s.users=1000
 s.staff.eng=3
 s.ppl=[{id:'p1',role:'eng',n:'Meera',trust:20,mi:0,tr:'loyal',career:{stage:'asked',kept:false,what:'a promotion'}}]
 s.inbox=[{id:'m1',pid:'p1',career:true,rival:s.rival.n,mi:s.mi,title:'Meera has an offer',c:[
  {l:'Let them go',act:'leave',path:'rival',fx:{morale:-4},t:'Meera left.'}
 ]}]
 s.inN=1
 const result=E.act(s,{type:'msg',id:'m1',i:0},now)
 assert.ok(!result.error,result.error)
 return JSON.parse(JSON.stringify(result.state))
}
test('a real inbox departure starts the clock, survives reload and resolves via monthly payroll',()=>{
 const s=departure()
 assert.equal(s.staff.eng,2)
 assert.equal(s.handover.target,3)
 assert.equal(s.handover.at,s.mi+3)
 const notes=s.inbox.filter((m:any)=>m.title==='Meera has a list of customers to call')
 assert.equal(notes.length,1)
 assert.equal(notes[0].c,undefined)
 assert.ok(s.inbox.find((m:any)=>m.id==='m1').res)
 assert.equal(E.publicState(s).handover.name,'Meera')
 s.staff.eng=3
 s.mi=s.handover.at-1
 s.clock=(s.handover.at-(s.miU||0))*120-1
 s.nextEvent=s.clock+300
 const a=E.advance(s,now+5000).state
 assert.equal(a.handover.stage,'held')
 assert.equal(a.storyPages.filter((p:any)=>p.id==='handover-held').length,1)
 const b=E.advance(a,now+6000).state
 assert.equal(b.storyPages.filter((p:any)=>p.id==='handover-held').length,1)
})
