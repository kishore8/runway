import test from 'node:test'
import assert from 'node:assert/strict'
import {cashHorizon,paymentDue} from '../lib/engine/cash-horizon.ts'
import * as E from '../lib/engine/core.ts'

test('fixed and revenue payments taper off, including a partial last payment',()=>{
 const loans=[{k:'debt',left:250,emi:100},{k:'rbf',left:80,share:.1}]
 const before=JSON.stringify(loans)
 // Monthly cash costs 240, 240, 150, then 100.
 assert.deepEqual(cashHorizon(680,100,400,loans),{months:3.5,debt:140})
 assert.equal(paymentDue({...loans[0],left:8},400),8)
 assert.equal(JSON.stringify(loans),before)
})
test('a temporary debt burden can exhaust cash even with operating profit',()=>{
 const loans=[{k:'debt',left:200,emi:100}]
 assert.equal(cashHorizon(75,-50,500,loans).months,1.5)
 assert.equal(cashHorizon(100,-50,500,loans).months,null)
 assert.equal(cashHorizon(30,10,0,[{k:'rbf',left:100,share:.2}]).months,3)
})
test('offer and hiring estimates account for debt without changing the company',()=>{
 const {state:s}=E.newGame({name:'A',co:'B',city:'Pune',sector:'saas',year:2026,seed:11,now:1800000000000,demo:true})
 E.bindView(s)
 s.loans=[{k:'debt',left:100,emi:200}] as any
 const before=JSON.stringify(s)
 const plan=E.fundingPreview(2000,500)
 assert.equal(plan.afterBills,s.cash+2000-E.netBurn()-500-100)
 assert.equal(plan.debt,100)
 assert.equal(E.runwayInfo().debt,100)
 assert.equal(JSON.stringify(s),before)
})
