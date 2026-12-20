import test from 'node:test'
import assert from 'node:assert/strict'
import * as E from '../lib/engine/core.ts'
import {LINEUP_IN} from '../lib/engine/countries/lineup-in.ts'
import {campusPitch} from '../lib/engine/origins.ts'
import {launchCost} from '../lib/engine/launch-cost.ts'

const now=1800000000000
function move(s:any,a:any){
 const result=E.act(s,a,now)
 assert.ok(!result.error,result.error)
 return result.state
}
function coffee(seed:number){
 let s=E.newGame({name:'Meera',co:'Kaapi Kaadu',city:'Bengaluru',sector:'coffee',
  year:2026,seed,now,country:'in',origin:'student',daily:true} as any).state
 for(const a of [{type:'dismiss'},{type:'workplace',i:2},{type:'doors'}])s=move(s,a)
 E.bindView(s)
 s=move(s,{type:'firstOrder',i:0,t:String(E.firstOrderInfo()!.price)})
 E.bindView(E.publicState(s))
 const pay=E.hiringPreview()!.monthly
 s=move(s,{type:'choose',i:0})
 assert.equal(s.own,60)
 assert.ok(pay>0)
 assert.ok(!s.out.luck.includes('revenue is falling'))
 assert.equal(s.led.bal,s.cash)
 assert.deepEqual(s.out.rep.pen,[])
 return s
}
test('student gets time to file after the first order, including across saves',()=>{
 for(let seed=1;seed<=32;seed++){
  const s=coffee(seed)
  E.bindView(JSON.parse(JSON.stringify(E.publicState(s))))
  const food=E.garageInspections().find(r=>r.id==='fssai')
  assert.equal(food?.active,false)
  assert.equal(food?.amount,100000)
 }
})
test('pending applications are protected and skipped paperwork eventually carries risk',()=>{
 const s=coffee(13)
 function risk(){E.bindView(s);return E.garageInspections().find(r=>r.id==='fssai')?.active}
 s.month=3
 assert.equal(risk(),false)
 s.reg.incorp={ok:1,at:3}
 assert.equal(risk(),true)
 s.reg.fssai={ok:0,at:4}
 assert.equal(risk(),undefined)
 s.reg.fssai.ok=1
 assert.equal(risk(),undefined)
 s.reg={}
 s.month=4
 assert.equal(risk(),true)
})
test('all Indian businesses have distinct campus pitches and concrete contract expenses',()=>{
 const ids=LINEUP_IN.map(i=>typeof i==='string'?i:i.id)
 assert.ok(ids.every(id=>campusPitch[id]&&launchCost(id)!=='onboarding'))
 assert.equal(new Set(ids.map(id=>campusPitch[id])).size,ids.length)
})
