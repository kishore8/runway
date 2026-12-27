import test from 'node:test'
import assert from 'node:assert/strict'
import * as I from '../lib/engine/industry.ts'
const base=(sector:string):I.Inputs=>({sector,mi:6,revenue:1200000,users:10000,free:5000,health:100,season:1,staff:{},sites:{farm:1}})
function run(x:I.Inputs,id:string,h?:I.History){
 const input={...x,mi:h?.month??x.mi}
 return I.forecast(input,I.quote(input,id)!,h)
}
test('unverified policies create disputes and audits clear outstanding checks',()=>{
 const x=base('insure'),fast=run(x,'fast'),safe=run(x,'verify')
 assert.ok(fast.sales>safe.sales && fast.carry>safe.carry)
 assert.ok(run(x,'audit',fast).carry<run(x,'fast',fast).carry)
 assert.ok(run(x,'fast',fast).sales<fast.sales)
})
test('support saves overloaded AI contracts at lower margin than engineering capacity',()=>{
 const x=base('aiglobal'),h={carry:5,quality:0,month:6}
 const plain=run(x,'migrate',h),backed=run({...x,staff:{sup:3}},'migrate',h),ready=run({...x,staff:{eng:3}},'migrate',h)
 assert.ok(plain.sales<backed.sales && backed.sales<ready.sales)
 assert.equal(ready.carry,0)
})
test('catalogue investment improves releases and events resolve player reports',()=>{
 const x=base('gaming'),launch=run(x,'cohort')
 assert.ok(run(x,'cohort',run(x,'course')).sales>launch.sales)
 assert.ok(run(x,'mentor',launch).carry<launch.carry)
 assert.ok(run({...x,staff:{sup:3}},'cohort').carry<launch.carry)
})
test('tender volume brings repairs, inspections increase reliability',()=>{
 const x=base('deeptech'),rush=run(x,'rush'),check=run(x,'inspect')
 assert.ok(rush.sales>check.sales && rush.carry>check.carry && rush.quality<check.quality)
 assert.ok(run(x,'repair',rush).carry<rush.carry)
 assert.ok(run({...x,staff:{eng:3}},'rush').sales>rush.sales)
})
