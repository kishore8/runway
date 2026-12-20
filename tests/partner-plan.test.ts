import test from 'node:test'
import assert from 'node:assert/strict'
import * as E from '../lib/engine/core.ts'
import {ASKS} from '../lib/engine/people.ts'
import {agree,breakFocus,expansionConflict,reviewPlan} from '../lib/engine/partner-plan.ts'

const now=1800000000000
function founder():any{return {id:'p0',n:'Tara',role:'cofounder',tr:'cofounder',mi:0,trust:60,xp:0}}
function move(s:any,a:any){
 const r=E.act(s,a,now)
 assert.ok(!r.error,r.error)
 return r.state
}
function company(i:number){
 const s=E.newGame({name:'Tia',co:'Sunrise',city:'Bengaluru',year:2026,country:'in',origin:'student',sector:'coffee',seed:42,demo:true,now} as any).state
 const p=founder()
 s.flags.priya='cofounder'
 s.pending=null
 s.ppl=[p]
 s.inbox=[{id:'m1',mi:s.mi,pid:p.id,from:p.n,...ASKS.cofounder(p)}]
 s.inN=1
 return move(s,{type:'msg',id:'m1',i})
}
function campaign(s:any,cash:number){
 s.cash=cash;s.cd=0;s.pending=null
 const menu=move(s,{type:'cityMenu'})
 return move(menu,{type:'expand',k:0})
}
test('a rejected campaign leaves the agreement intact, a paid launch breaks it only once',()=>{
 const s=company(0)
 const p=s.ppl[0]
 assert.ok(expansionConflict(p))
 assert.equal(p.plan.review,s.mi+6)
 const refused=campaign(JSON.parse(JSON.stringify(s)),0)
 assert.equal(refused.ppl[0].trust,p.trust)
 assert.ok(expansionConflict(refused.ppl[0]))
 const launched=campaign(JSON.parse(JSON.stringify(s)),5e8)
 const partner=launched.ppl[0]
 assert.equal(partner.plan.stage,'broken')
 assert.equal(partner.trust,p.trust-20)
 assert.equal(breakFocus(partner,'Delhi'),undefined)
 assert.equal(reviewPlan(partner,p.plan.review,200,5),undefined)
 assert.ok(launched.storyPages.some((x:any)=>x.id.endsWith('-broken')))
})
test('the compromise still uses the existing review promise',()=>{
 const p=company(2).ppl[0]
 assert.ok(p.pr)
 assert.ok(!p.plan)
})
test('hitting the exact sales target only earns trust with a healthy team',()=>{
 for(const [revenue,morale,stage] of [[110,50,'earned'],[109,65,'missed'],[200,49,'missed']] as const){
  const p=founder()
  agree(p,'grow',7,100)
  assert.equal(p.plan.target,110)
  assert.equal(reviewPlan(p,12,500,90),undefined)
  assert.equal(reviewPlan(p,13,revenue,morale)?.kind,stage)
  assert.equal(p.trust,stage==='earned'?75:60)
 }
})
test('a trusted partner covers one low-morale shift, never after departure or expiry',()=>{
 const p=founder()
 agree(p,'focus',1,100)
 reviewPlan(p,7,5,20)
 assert.equal(p.plan.stage,'earned')
 assert.equal(reviewPlan({...p,gone:true},8,5,20),undefined)
 assert.equal(reviewPlan({...p,trust:54},8,5,20),undefined)
 assert.equal(reviewPlan(p,8,5,26),undefined)
 const old=JSON.parse(JSON.stringify(p))
 assert.equal(reviewPlan(old,20,5,20),undefined)
 assert.equal(old.plan.stage,'expired')
 assert.equal(reviewPlan(p,19,5,25)?.morale,10)
 assert.equal(reviewPlan(p,19,5,25),undefined)
})
