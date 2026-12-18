import * as E from '../lib/engine/core.ts'
import test from 'node:test'
import assert from 'node:assert/strict'
import {schedule,work,queue,projectOptions} from '../lib/engine/campus.ts'
import {onAir,recordAir,settleAir,canBook} from '../lib/engine/on-air.ts'

test('two crews keep original booking order across reloads and offline progress',()=>{
 const s:any={b:[],clock:10,builders:2}
 for(const duration of [11,3,6,8,10]){
   const b={lvl:0,up:0,i:s.b.length}
   s.b.push(b)
   schedule(s,b,duration)
 }
 assert.deepEqual(queue(s).map((b:any)=>b.i),[2,3,4])
 const restored=JSON.parse(JSON.stringify(s))
 const order:number[]=[]
 work(restored,12,b=>order.push(b.i))
 assert.deepEqual(order,[1,2,0])
 assert.equal(restored.b[3].up,15)
 assert.equal(restored.b[4].up,19)
 work(restored,100,b=>order.push(b.i))
 assert.deepEqual(order,[1,2,0,3,4])
 assert.ok(restored.b.every((b:any)=>b.lvl===1&&!b.queued&&!b.up))
})

test('hiring another crew releases the next order immediately',()=>{
 const s:any={clock:12,builders:1,b:[{lvl:0,up:24},{lvl:2,up:0}]}
 schedule(s,s.b[1],30)
 s.builders++
 work(s,0,()=>assert.fail())
 assert.equal(s.b[1].up,42)
 assert.equal(queue(s).length,0)
})

test('a research tier requires a finished upgrade and AI training needs a supervisor',()=>{
 const s:any={mi:6,b:[{t:'lab',lvl:1},{t:'ai',lvl:1}],campus:{research:1}}
 const option=(id:string)=>projectOptions(s).find(p=>p.id===id)!
 assert.equal(option('research').lock,'Upgrade first')
 s.b[0].lvl=2
 assert.equal(option('research').lock,'')
 assert.equal(option('boteng').lock,'Hire a supervisor')
 s.staff={eng:1}
 assert.equal(option('boteng').lock,'')
 s.campus.jobs=[{id:'botrep',site:'AI factory'}]
 assert.equal(option('boteng').lock,'Facility busy')
})

test('a shortfall returns for review and a successful recovery closes it permanently',()=>{
 const s:any={sector:'qcom',country:'in',city:'Hyderabad',clim:{},phase:'hq',mi:6,users:1000,morale:60,staff:{ops:1},b:[],rival:{str:.4,n:'Dash'}}
 recordAir(s,onAir(s,2000).c[1],2000)
 s.mi+=2
 recordAir(s,onAir(s,2000).c[0],2000)
 s.mi++
 assert.equal(settleAir(s,2000)!.served,40)
 s.mi+=2
 assert.equal(onAir(s,2000),undefined)
 s.mi++
 const review=onAir(s,2000)
 assert.match(review.text,/120.*40/)
 const withdrawn=structuredClone(s)
 recordAir(withdrawn,review.c[1],2000)
 assert.equal(withdrawn.broadcast.resolution,'withdraw')
 recordAir(s,review.c[0],2000)
 s.b.push({t:'farm',lvl:2})
 s.mi++
 assert.equal(settleAir(s,2000)!.served,80)
 assert.equal(s.broadcast.originalTarget,120)
 assert.equal(canBook(s),false)
 s.mi+=6
 assert.equal(onAir(s,2000),undefined)
 assert.equal(canBook(s),true)
})

test('the engine charges once, finishes training offline and bills only deployed agents',()=>{
 const now=1800000000000
 let s:any=E.newGame({name:'A',co:'K',city:'Pune',sector:'qcom',year:2026,seed:21,now,demo:true} as any).state
 s.cash=2e7
 s.pending=null
 s.staff.eng=1
 s.b.push({i:231,t:'ai',lvl:1,s:0,up:0})
 const a={type:'campus',id:'boteng'}
 s=E.act(s,a,now).state
 assert.equal(s.campus.jobs.length,1)
 const duplicate=E.act(s,a,now)
 assert.ok(duplicate.error)
 assert.equal(duplicate.state.cash,s.cash)
 const later=now+120000
 s=E.advance(JSON.parse(JSON.stringify(s)),later).state
 assert.equal(s.campus.boteng,1)
 E.bindView(s)
 const base=E.payroll()
 s=E.act(s,{...a,on:true},later).state
 E.bindView(s)
 assert.ok(E.payroll()>base)
 s=E.act(s,{...a,on:false},later).state
 E.bindView(s)
 assert.equal(E.payroll(),base)
})
