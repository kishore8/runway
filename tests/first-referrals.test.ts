import test from 'node:test'
import assert from 'node:assert/strict'
import * as E from '../lib/engine/core.ts'
import {assign,plan,settle,handover} from '../lib/engine/first-referrals.ts'

function setup():any{
 return {phase:'hq',clim:{},mi:7,cities:['Pune'],users:100,morale:60,firstOrder:{buyer:'Meera'},
  firstHireId:'p1',ppl:[{id:'p1',n:'Dev',role:'ops',trust:60,xp:0}]}
}

test('service, space and one close per month determine introductions',()=>{
 const s=setup()
 assert.ok(assign(s,plan(s,70,500),'p1'))
 settle(s,80,500)
 settle(s,80,500)
 assert.equal(s.referrals.good,1)
 s.mi++
 settle(s,59,500)
 s.mi++
 settle(s,85,101)
 assert.equal(s.users,100)
 assert.equal(s.referrals.good,1)
 s.mi++
 assert.equal(settle(s,60,102)?.users,2)
 assert.equal(s.users,102)
 assert.equal(s.ppl[0].xp,2)
 assert.equal(s.ppl[0].trust,65)
 assert.ok(!assign(s,plan(s,90,500),'founder'))
})

test('a departing lead costs a month and the next contact inherits the original target',()=>{
 const s=setup()
 s.referrals={stage:1,total:2,good:0}
 s.cities.push('Delhi')
 assign(s,plan(s,80,500),'p1')
 settle(s,80,500)
 s.mi++
 settle(s,80,500)
 assert.match(handover(s,s.ppl.pop())!,/Dev left/)
 assert.equal(s.referrals.good,1)
 s.users=300
 assert.equal(s.referrals.target,3)
 s.mi++
 assert.equal(settle(s,95,500),undefined)
 assert.ok(assign(s,plan(s,95,500),'founder'))
 assert.equal(s.morale,55)
 assert.equal(s.referrals.target,3)
 assert.ok(!assign(s,plan(s,95,500),'founder'))
 assert.equal(s.morale,55)
})
test('each city stage pays once and the final nameplate stays earned',()=>{
 const s=setup()
 for(let i=0;i<3;i++){
  s.cities.length=i+1
  assert.ok(assign(s,plan(s,99,1000),'founder'))
  for(let n=0;n<i+2;n++){s.mi++;settle(s,99,1000)}
  assert.equal(s.referrals.stage,i+1)
 }
 assert.ok(plan(s,99,1000)?.done)
 assert.equal(s.users,100+s.referrals.total)
 assert.ok(!assign(s,plan(s,99,1000),'founder'))
})
test('weak trust, low morale and saves without receipt #001 have safe fallbacks',()=>{
 const s=setup()
 s.ppl[0].trust=54
 s.morale=5
 assert.ok(!assign(s,plan(s,80,500),'p1'))
 assert.ok(!assign(s,plan(s,80,500),'founder'))
 delete s.firstOrder
 assert.equal(plan(s,90,500),null)
})
test('a real HQ action survives reload and settles through endMonth',()=>{
 const now=1800000000000
 let s:any=E.newGame({name:'Asha',co:'Clinic',sector:'health',city:'Pune',seed:13,year:2026,now,demo:true}).state
 Object.assign(s,{firstOrder:{buyer:'Meera',paid:100,city:'Pune'},pending:null,hold:1,cash:1e8,nextEvent:1e9,users:100,opsBoost:{v:100,until:999}})
 E.bindView(s)
 const q=E.referralInfo()
 if(!q||q.done)throw Error('missing plan')
 const a={type:'startReferral',id:'founder',k:q.stage,t:String(s.mi),budget:q.target}
 assert.ok(E.act(s,{...a,budget:0},now).error)
 const active=E.act(s,a,now)
 assert.ok(!active.error,active.error)
 s=JSON.parse(JSON.stringify(active.state))
 assert.ok(E.act(s,a,now).error)
 for(let i=1;i<=2;i++){
  s=E.act(s,{type:'endMonth'},now+i).state
 }
 assert.equal(s.referrals.stage,1)
 assert.equal(s.storyPages.filter((x:any)=>x.id==='referral-1').length,1)
})

test('the last closed customer count fixes the quote during a live month',()=>{
 const s=setup()
 s.fin={months:[{users:500}]}
 const q=plan(s,70,5000)
 if(!q||q.done)throw Error('expected offer')
 assert.equal(q.target,10)
 s.users=1500
 const refreshed=plan(s,70,5000)
 if(!refreshed||refreshed.done)throw Error('expected refreshed offer')
 assert.equal(refreshed.target,q.target)
})
