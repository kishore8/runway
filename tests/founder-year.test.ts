import test from 'node:test'
import assert from 'node:assert/strict'
import * as E from '../lib/engine/core.ts'
import {Action} from '../lib/game/action-schema.ts'
import {view,choose,step} from '../lib/engine/founder-year.ts'
const company=():any=>({mi:0,city:'Kochi',hype:35,morale:55,ppl:[{n:'Maya',id:'one',trust:42}]})
test('a counteroffer never charges cash and double taps do not pay twice',()=>{
 const s=company()
 let paid=0
 const pick=(id:string,v=0,budget=v*5000)=>choose(s,{id,i:s.mi,v,budget},100000,x=>{paid+=x;return true})
 pick('local')
 s.mi=3
 step(s,100000)
 assert.match(view(s,100000).place,/Fort Kochi/)
 assert.equal(pick('bid',1),undefined)
 assert.ok(pick('bid',1))
 assert.ok(pick('bid',3,0))
 assert.equal(paid,0)
 assert.equal(pick('bid',3),undefined)
 assert.ok(pick('bid',3))
 assert.equal(paid,15000)
 s.mi=12
 step(s,160000)
 assert.ok(s.founderYear.success)
 assert.equal(s.morale,63)
 step(s,160000)
 assert.equal(s.morale,63)
})
test('a missed showcase costs hype once and coaching changes the rival outcome',()=>{
 const s=company()
 const act=(id:string)=>choose(s,{id,i:s.mi},100000,()=>false)
 act('crew')
 for(let i=0;i<5;i++){s.mi=i;step(s,100000);act('coach')}
 step(s,100000)
 assert.equal(s.hype,21)
 s.mi=6
 assert.match(step(s,100000)!,/turned down/)
 s.mi=12
 step(s,100000)
 assert.ok(s.founderYear.success)
})
test('a full founder year survives saves, stale moves and the monthly engine',()=>{
 let now=1800000000000
 let s:any=E.newGame({name:'A',co:'Willow',sector:'chips',country:'in',lvl:3,city:'Kochi',year:2026,now,seed:19,demo:true} as any).state
 Object.assign(s,{pending:null,cash:3e8,nextEvent:1e8})
 const move=(id:string,i=s.mi)=>E.act(s,Action.parse({type:'founderYear',id,i,v:0,budget:0}),now)
 const start=move('home')
 assert.equal(start.error,undefined)
 s=start.state
 const first=s.mi
 for(let k=0;k<36&&!s.founderYear.done;k++){
  s.pending=null
  if(s.founderYear.used!==s.mi){
   const r=move('home')
   assert.equal(r.error,undefined)
   s=JSON.parse(JSON.stringify(r.state))
   assert.ok(move('home').error)
  }
  s=E.advance(s,now+=60000).state
 }
 assert.ok(move('home',first).error)
 assert.ok(s.founderYear.done)
 assert.equal(s.founderYear.home,12)
})
