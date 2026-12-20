import test from 'node:test'
import assert from 'node:assert/strict'
import * as E from '../lib/engine/core.ts'
import {mark,campaign,commitment} from '../lib/engine/growth-pressure.ts'
const now=1800000000000
function campus(){
 const s:any=E.newGame({name:'Asha',co:'Studio',city:'Pune',sector:'saas',year:2026,demo:true,seed:13,now}).state
 s.pending=null
 E.bindView(s)
 return s
}
test('two recent attempts matter, switching tactics or waiting helps',()=>{
 const s:any={mi:5,clim:{}}
 mark(s,'attack')
 mark(s,'attack')
 assert.equal(campaign(s.campaignHistory,5,'attack',0).counter,16)
 assert.equal(campaign(s.campaignHistory,5,'launch',0).counter,0)
 assert.equal(campaign(s.campaignHistory,8,'attack',0).counter,0)
 assert.equal(campaign([],5,'launch',7).stretch,16)
 assert.equal(campaign([],5,'attack',7).stretch,0)
})
test('private investors remember the latest breach without stacking penalties',()=>{
 assert.equal(commitment({mi:3}),null)
 const s={mi:2,pledge:{broke:0},partnerBreach:1}
 assert.equal(commitment(s)?.cut,6)
 s.mi=4
 assert.equal(commitment(s)?.cut,3)
 s.mi=7
 assert.equal(commitment(s),null)
})
test('notice period hires count toward quotes and forecast payroll without early charges',()=>{
 const s=campus(),cost=E.hireCost('eng'),cash=s.cash,pay=E.payroll()
 s.pend.push({r:'eng',at:s.clock+120,len:120})
 const preview=E.hiringPreview('eng')!
 assert.ok(preview.notice>0)
 assert.ok(preview.fee>cost)
 assert.equal(preview.fee,E.hireCost('eng'))
 assert.equal(s.cash,cash)
 assert.equal(E.payroll(),pay)
 s.pend=[]
 s.staff.eng=(s.staff.eng||0)+1
 assert.equal(E.hireCost('eng'),preview.fee)
})
test('a full campus cannot farm trophies for zero customers',()=>{
 const s=campus()
 s.users=E.cap()
 s.pending={k:'attack',rv:[{n:'Test',p:10,cost:1000}]}
 const r=E.act(s,{type:'attack',k:0},now)
 assert.ok(r.error)
 assert.equal(r.state.cash,s.cash)
 assert.equal(r.state.trophies,s.trophies)
 assert.equal(r.state.campaignHistory,undefined)
})
test('a paid attack changes the next preview and previews are read-only',()=>{
 const s=campus(),r={n:'Test',p:20,cost:1000}
 s.users=100
 const first=E.campaignOutlook(r,false)
 s.pending={k:'attack',rv:[r]}
 const result=E.act(s,{type:'attack',k:0},now)
 assert.ok(!result.error,result.error)
 E.bindView(result.state)
 const history=JSON.stringify(result.state.campaignHistory)
 const next=E.campaignOutlook(r,false)
 assert.ok(next.risks.some(x=>x.includes('anticipated')))
 assert.equal(JSON.stringify(result.state.campaignHistory),history)
 assert.ok(first.gain>0)
})
