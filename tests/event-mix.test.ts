import test from 'node:test'
import assert from 'node:assert/strict'
import {eventMix,eventWeight} from '../lib/engine2/brain/event-mix.ts'
import * as E from '../lib/engine/core.ts'
test('an industry callback receives both bonuses',()=>{
 assert.equal(eventWeight(2,{follow:true,sec:'coffee'},'coffee'),20)
 assert.equal(eventWeight(2,{sec:'coffee'},'upi'),2)
})
test('timed events also appear in the general draw',()=>{
 const rows=[{kind:'support',weight:1,timed:true},{kind:'money',weight:3,timed:false}]
 assert.ok(Math.abs(eventMix(rows,false).support-.5875)<1e-10)
 assert.ok(Math.abs(eventMix(rows,true).support-.775)<1e-10)
 assert.equal(eventMix(rows.map(r=>({...r,timed:false})),true).support,.25)
 assert.equal(eventMix(rows.map(r=>({...r,kind:'money'})),true).money,1)
})
test('reading the outlook leaves state, dice and event history untouched',()=>{
 let forecasts=0
 for(const sector of ['coffee','saas','qcom','chips']){
  const s=E.newGame({name:'Mira',co:'Sun',sector,origin:'student',demo:true,year:2026,city:'Bengaluru',country:'in',seed:13,now:1800000000000} as any).state
  s.mi=16
  E.bindView(s)
  const before=JSON.stringify(s)
  const a=E.forecastInfo()
  if(a)forecasts++
  assert.deepEqual(E.forecastInfo(),a)
  assert.equal(JSON.stringify(s)===before,true)
 }
 assert.ok(forecasts>0)
})
