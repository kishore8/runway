import test from 'node:test'
import assert from 'node:assert/strict'
import * as E from '../lib/engine/core.ts'
import {coverage,closeService,pressure,lift} from '../lib/engine/service-recovery.ts'

const now=1_800_000_000_000
function campus(){
 const s:any=E.newGame({name:'Asha',co:'Tapri',city:'Bengaluru',sector:'health',year:2026,seed:13,now,demo:true}).state
 s.pending=null
 s.opsDebt=50
 s.cash=1e8
 s.ppl=[{id:'p1',n:'Dev',role:'ops',tr:'loyal',trust:65,mi:0,xp:1}]
 E.bindView(s)
 return s
}

test('service drag starts after two bad closes, caps, and heals with good service',()=>{
 const s:any={mi:0}
 closeService(s,59)
 closeService(s,59)
 assert.deepEqual(pressure(s.service),{extraChurn:0,bookDiscount:0})
 s.mi++
 closeService(s,59)
 assert.deepEqual(pressure(s.service),{extraChurn:6,bookDiscount:5})
 for(let mi=2;mi<9;mi++){s.mi=mi;closeService(s,30)}
 assert.deepEqual(pressure(s.service),{extraChurn:18,bookDiscount:15})
 for(let mi=9;mi<11;mi++){s.mi=mi;closeService(s,60)}
 assert.equal(pressure(s.service).extraChurn,0)
})

test('only an operating facility hosts the shift, with HQ as fallback',()=>{
 const s=campus()
 s.b=[{i:1,t:'hq',lvl:1},{i:2,t:'hub',lvl:0},{i:105,t:'hub',lvl:2}]
 assert.equal(coverage(s,40,100,1000)?.plot,1)
 s.b[1].lvl++
 assert.equal(coverage(s,40,100,1000)?.plot,2)
 assert.equal(coverage(s,60,100,1000),null)
})

test('funding backup and assigning overtime leave different books and employee memories',()=>{
 for(const paid of [true,false]){
  const s=campus()
  const q=E.serviceInfo()!.offer!
  assert.ok(q.canAsk)
  const action={type:'coverService',i:q.plot,t:String(q.month),budget:paid?q.fee:0,on:paid,name:q.who}
  const result=E.act(s,action,now)
  assert.ok(!result.error,result.error)
  const next:any=JSON.parse(JSON.stringify(result.state))
  assert.equal(next.cash,s.cash-action.budget)
  assert.equal(next.fin.cur.ops,s.fin.cur.ops+action.budget)
  assert.equal(next.ppl[0].trust,paid?68:59)
  assert.match(next.ppl[0].mem.at(-1).m,paid?/backup/:/late shift/)
  assert.equal(lift(next.service,s.mi),18)
  assert.equal(lift(next.service,s.mi+1),0)
  assert.ok(E.act(next,action,now).error)
  const outcome=closeService(next,65)!
  assert.equal(outcome.name,'Dev')
  assert.equal(outcome.recovered,true)
  assert.equal(closeService(next,65),undefined)
  next.mi++
  assert.equal(coverage(next,40,E.PLOT,1)?.canAsk,paid)
 }
})
test('stale or unaffordable offers cannot spend cash or trust',()=>{
 const s=campus(),q=E.serviceInfo()!.offer!
 const a={type:'coverService',i:q.plot,t:String(q.month),budget:q.fee,on:true,name:q.who}
 for(const patch of [{i:q.plot+1},{budget:0},{t:'0'},{name:'someone'}]){
  const r=E.act(s,{...a,...patch},now)
  assert.ok(r.error)
  assert.equal(r.state.cash,s.cash)
  assert.equal(r.state.service?.shift,undefined)
 }
 s.cash=100
 assert.ok(E.act(s,a,now).error)
})

test('a real month end settles the shift once and writes the teammate into the company story',()=>{
 const s=campus()
 s.hold=1
 s.nextEvent=1e9
 const q=E.serviceInfo()!.offer!
 const assigned=E.act(s,{type:'coverService',i:q.plot,t:String(q.month),budget:q.fee,on:true,name:q.who},now)
 assert.ok(!assigned.error)
 const next:any=E.act(assigned.state,{type:'endMonth'},now+1).state
 assert.equal(next.mi,s.mi+1)
 assert.equal(next.service.outcome.month,s.mi)
 assert.equal(next.storyPages.filter((x:any)=>x.id==='shift-'+s.mi).length,1)
 assert.equal(lift(next.service,next.mi),0)
})
