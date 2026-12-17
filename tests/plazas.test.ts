import {test} from 'node:test'
import assert from 'node:assert/strict'
import {commonSpaces,districtStyle} from '../lib/client/plazas.ts'
test('plazas vacate new construction sites, and are stable between renders',()=>{
 const lots=Array.from({length:16},(_,k)=>({k,x:k%4,z:k>>2}))
 const before=commonSpaces(lots,new Set(),'Bengaluru')
 assert.deepEqual(before,commonSpaces(lots,new Set(),'Bengaluru'))
 const used=new Set([before.stall!.k,before.gardens[0].k])
 const after=commonSpaces(lots,used,'Bengaluru')
 assert.ok(!used.has(after.stall!.k)&&after.gardens.every(g=>!used.has(g.k)))
 assert.equal(commonSpaces(lots,new Set(lots.map(p=>p.k)),'Mumbai').stall,null)
 assert.notEqual(districtStyle('Bengaluru').shop,districtStyle('Hyderabad').shop)
})
