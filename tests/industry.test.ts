import test from 'node:test'
import assert from 'node:assert/strict'
import * as E from '../lib/engine/core.ts'
import * as I from '../lib/engine/industry.ts'
import {Action} from '../lib/game/action-schema.ts'

function company(sector:string):I.Inputs{
 return {sector,mi:6,revenue:1200000,users:10000,free:5000,health:100,season:1,staff:{},sites:{farm:1}}
}
function run(x:I.Inputs,id:string,history?:I.History){
 return I.forecast(x,I.quote(x,id)!,history)
}
test('a warehouse prevents spoilage, dispatch staff improve delivery and old stock expires',()=>{
 const x=company('qcom'),first=run(x,'bulk')
 const warehouse=run({...x,sites:{farm:1,wh:3}},'bulk')
 assert.ok(warehouse.carry>first.carry)
 assert.ok(run({...x,staff:{ops:2}},'bulk').sales>first.sales)
 assert.ok(run({...x,mi:7},'clear',first).sales>0)
 assert.ok(I.lock({...x,mi:8},'clear',first))
})
test('restaurant commissions trade current cash against future orders',()=>{
 const x=company('food'),low=run(x,'local'),high=run(x,'premium')
 assert.ok(high.sales>low.sales)
 assert.ok(low.carry>high.carry)
 const next={...x,mi:7,staff:{ops:8}}
 assert.ok(run(next,'premium',low).sales>run(next,'premium',high).sales)
 assert.ok(run(x,'riders').users>low.users)
})
test('SaaS pilots feed a finite pipeline and engineers prevent losses during migration',()=>{
 const x=company('saas'),trials=run(x,'trials')
 assert.ok(trials.carry>3)
 const next={...x,mi:7}
 const risk=run(next,'migrate',trials)
 const safe=run({...next,staff:{eng:4}},'migrate',trials)
 assert.ok(safe.carry<trials.carry)
 assert.ok(safe.users>risk.users)
 assert.ok(run(next,'harden').quality>0)
})
test('merchant verification and analysts control unresolved fraud alerts',()=>{
 const x=company('upi'),fast=run(x,'fast')
 assert.ok(fast.carry>run(x,'verify').carry)
 assert.ok(run({...x,staff:{sec:2}},'fast').carry<fast.carry)
 assert.equal(run({...x,mi:7},'audit',fast).carry,0)
})
test('ungraded work reduces student renewals until teachers catch up',()=>{
 const x=company('edtech'),cohort=run(x,'cohort')
 const next={...x,mi:7}
 assert.ok(run(next,'mentor',cohort).carry<cohort.carry)
 assert.ok(run(next,'cohort',cohort).users<cohort.users)
 assert.ok(run({...x,staff:{des:2}},'course').quality>run(x,'course').quality)
})

for(const sector of ['qcom','food','upi','edtech','saas']){
 test(sector+' books only once through the public action and settles on the next close',()=>{
  const now=1800000000000
  let s:any=E.newGame({name:'A',co:'Co',sector,country:'in',city:'Pune',year:2026,now,seed:19,demo:true} as any).state
  Object.assign(s,{pending:null,cash:3e7,nextEvent:1e8})
  E.bindView(s)
  const opts=E.industryInfo()!.options
  assert.equal(opts.length,3)
  const p=opts[0]
  const a=Action.parse({type:'operate',id:p.id,i:p.month,budget:p.fee})
  for(const bad of [{i:s.mi-1},{budget:0},{id:'bogus'}]){
   const r=E.act(s,{...a,...bad},now)
   assert.ok(r.error)
   assert.equal(r.state.cash,s.cash)
  }
  const result=E.act(s,a,now)
  assert.equal(result.error,undefined)
  assert.equal(result.state.cash,s.cash-p.fee)
  assert.equal(result.state.fin.cur.ops,s.fin.cur.ops+p.fee)
  s=JSON.parse(JSON.stringify(result.state))
  const dup=E.act(s,a,now)
  assert.ok(dup.error)
  assert.equal(dup.state.cash,s.cash)
  s=E.advance(s,now+60000).state
  assert.ok(s.industry.order)
  s=E.advance(s,now+120000).state
  assert.equal(s.industry.order,undefined)
  assert.equal(s.industry.last.month,p.month+1)
  assert.equal(s.industry.last.label,p.label)
  assert.ok(s.users<=E.cap() && s.users>=0)
  assert.ok(Number.isFinite(s.cash))
  assert.equal(E.advance(s,now+120000).state.cash,s.cash)
 })
}

test('capacity and staffing change the operating recommendation after a plan is booked',()=>{
 const x=company('qcom')
 const o=I.quote(x,'bulk')!
 assert.match(I.forecast(x,o).lesson,/Dispatch/)
 const staffed={...x,staff:{ops:3}}
 assert.match(I.forecast(staffed,o).lesson,/spoilage/)
 const full=I.forecast({...staffed,free:0},o)
 assert.equal(full.users,0)
 assert.match(full.lesson,/Capacity/)
 // every Indian business now has a monthly plan; an unknown business still has none
 assert.ok(I.config('coffee'))
 assert.equal(I.config('spaceships'),undefined)
 assert.equal(I.quote(company('food'),'audit'),undefined)
})
