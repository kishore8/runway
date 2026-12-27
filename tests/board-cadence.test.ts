import test from 'node:test'
import assert from 'node:assert/strict'
import { meeting, convene, type Last } from '../lib/engine/board.ts'
const q = {mi:0, growth:0, runway:15, overdue:false, brokePromise:false}
test('unchanged growth stops after 9, 15 and then 18 months between meetings',()=>{
 let last:Last={why:'stall',mi:0,growth:0,runway:15}
 const stops=[]
 for(let mi=3;mi<=60;mi+=3){
  if(!convene({...q,mi},last))continue
  stops.push(mi)
  last=meeting({...q,mi},last)
 }
 assert.deepEqual(stops,[9,24,42,60])
})
test('a slide, cash emergency, unpaid bills and broken promises still stop the clock',()=>{
 const last={...q,why:'stall' as const,quietStalls:2}
 for(const change of [{growth:-.06},{runway:2},{overdue:true},{brokePromise:true}]){
  const next={...q,mi:3,...change}
  assert.ok(convene(next,last))
  assert.equal(meeting(next,last)?.quietStalls,0)
 }
})
