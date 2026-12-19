import test from 'node:test'
import assert from 'node:assert/strict'
import * as E from '../lib/engine/core.ts'
import { Action } from '../lib/game/action-schema.ts'
import { homecoming } from '../lib/engine/founder-time.ts'
const now=1800000000000
function start(){
 const s:any=E.newGame({name:'Mira',co:'Noon',sector:'saas',city:'Bengaluru',year:2026,seed:13,now,country:'in',origin:'student',demo:true} as any).state
 s.pending=null
 s.hype=s.morale=50
 return s
}
function move(s:any,a:any){
 const result=E.act(s,Action.parse(a),now)
 assert.ok(!result.error,result.error)
 return result.state as any
}
import {calendar,finishTime} from '../lib/engine/founder-time.ts'
function chapterTwo(){
 let s=start()
 s.firstHireId='p1'
 s.ppl=[{id:'p1',n:'Mira',role:'eng',tr:'loyal',trust:70,xp:3,mi:s.mi}]
 for(let i=0;i<4;i++){
  s=move(s,{type:'founderTime',i,k:0})
  s.mi+=i===3?6:3
 }
 assert.equal(calendar(s)?.scene,null)
 homecoming(s)
 return s
}
test('a promise follows the same person through a saved game and a six month callback',()=>{
 let s=chapterTwo()
 for(let i=4;i<8;i++){
  s=move(JSON.parse(JSON.stringify(s)),{type:'founderTime',i,k:0})
  s.mi+=3
 }
 assert.equal(homecoming(s),undefined)
 s.mi+=3
 const gone=JSON.parse(JSON.stringify(s))
 gone.ppl=[{id:'p2',n:'Mira',trust:99,xp:1}]
 assert.match(homecoming(gone)!,/old rota/)
 assert.equal(gone.ppl[0].xp,1)
 assert.match(homecoming(s)!,/Mira ran the shift/)
 assert.equal(s.ppl[0].xp,5)
 assert.equal(homecoming(s),undefined)
 assert.equal(calendar(s)?.scene,null)
})
test('low morale and a broken weekend promise change later scenes',()=>{
 let s=chapterTwo()
 s.morale=20
 assert.match(calendar(s)!.scene!.text,/empty/)
 s=move(s,{type:'founderTime',i:4,k:0})
 s.mi+=3
 const before=s.ppl[0].trust
 s=move(s,{type:'founderTime',i:5,k:1})
 assert.equal(s.ppl[0].trust,before-8)
 assert.match(s.ppl[0].mem.at(-1).m,/broke our weekend agreement/)
})
test('real time mentoring finishes once without payroll, expiry or duplicate starts',()=>{
 let s=start()
 s.ppl=[{id:'p1',n:'Devi',role:'eng',xp:2,trust:60,mi:s.mi,tr:'steady'}]
 const cmd={type:'planTime',id:'mentor',i:s.mi,t:'p1'}
 assert.ok(E.act(s,{...cmd,t:'p2'},now).error)
 s=move(s,cmd)
 assert.ok(E.act(s,cmd,now).error)
 const saved=JSON.parse(JSON.stringify(s))
 saved.ppl=[]
 assert.match(finishTime(saved,now+3600000)!,/cancelled/)
 assert.equal(finishTime(s,now+44*60000),undefined)
 const after:any=E.advance(s,now+10*3600000).state
 assert.equal(after.mi,s.mi)
 assert.equal(after.cash,s.cash)
 assert.equal(after.ppl[0].xp,4)
 assert.equal(after.ppl[0].trust,65)
 assert.ok(after.returnReport.items.some((x:string)=>x.includes('Devi')))
 assert.equal(finishTime(after,now+12*3600000),undefined)
})
import {deliver,gaps} from '../lib/client/funnel.ts'
test('step retries preserve visible time and stop after an uncertain response',async()=>{
 const payload={f:'runway001',k:'opening_15' as const,t:899,el:1260}
 const bodies:string[]=[]
 const wait=async()=>{}
 assert.equal(await deliver(payload,async body=>{
  bodies.push(body)
  return {status:bodies.length===1?503:200}
 },wait),true)
 assert.deepEqual(bodies,[JSON.stringify(payload),JSON.stringify(payload)])
 let calls=0
 assert.equal(await deliver(payload,async()=>{calls++;return {status:502}},wait),false)
 assert.equal(calls,1)
 assert.deepEqual(gaps({opening_v2:{n:20},site_prompt:{n:12},site_chosen:{n:13}}),['site_chosen'])
})
test('rest completes only once and respects maximum morale',()=>{
 let s=start()
 s.morale=97
 s=move(s,{type:'planTime',id:'rest',i:s.mi})
 assert.match(finishTime(s,now+1800000)!,/\+3/)
 assert.equal(s.morale,100)
 assert.equal(finishTime(s,now+3600000),undefined)
})


test('interviews need a customer and the reward survives reload without replay',()=>{
 let s=start()
 const cmd={type:'planTime',id:'listen',i:s.mi}
 s.users=0
 assert.ok(E.act(s,cmd,now).error)
 s.users=10;s.hype=42
 s=move(s,cmd)
 const after:any=E.advance(JSON.parse(JSON.stringify(s)),now+3600000).state
 const control=JSON.parse(JSON.stringify(s))
 delete control.timePlan
 const without:any=E.advance(control,now+3600000).state
 assert.equal(after.hype-without.hype,4)
 assert.match(after.lastTimePlan.note,/Hype \+4/)
 assert.equal(after.timePlan,undefined)
 const later:any=E.advance(after,now+7200000).state
 assert.equal(later.lastTimePlan.at,now+3600000)
 assert.equal(later.hype,after.hype)
})

test('a full hype meter reports no gain and a different employee cannot collect mentoring',()=>{
 let s=start()
 s.users=10;s.hype=45
 s=move(s,{type:'planTime',id:'listen',i:s.mi})
 s.hype=100
 assert.match(finishTime(s,now+3600000)!,/already full/)
 assert.equal(s.hype,100)
 assert.equal(finishTime(s,now+3600001),undefined)
 s.timePlan={id:'mentor',pid:'former',until:now+123}
 s.ppl=[{id:'replacement',n:'Mira',xp:3,trust:45}]
 assert.match(finishTime(s,now+3600000)!,/cancelled/)
 assert.equal(s.ppl[0].xp,3)
})
