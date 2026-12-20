import test from 'node:test'
import assert from 'node:assert/strict'
import * as E from '../lib/engine/core.ts'
import {priceResponse,rememberPrice} from '../lib/engine2/brain/price-response.ts'

const now=1800000000000
const prompt={title:'Rival price cut',text:'Prices fell.',c:[
 {l:'Lower prices',lev:{price:.9},t:'Lowered.'},
 {l:'Keep prices',t:'Held.'}
]}
const reload=(s:any)=>JSON.parse(JSON.stringify(s))
test('two explicit replies across inbox and events change the next tactic, even after reload',()=>{
 for(const i of [0,1]){
  let s=E.newGame({name:'Asha',co:'Sun',sector:'saas',city:'Bengaluru',country:'in',year:2026,now,seed:13,demo:true} as any).state
  s.pending=null
  s.rival={...s.rival,n:'Orbit'}
  s.mi=10
  s.inbox=[{...priceResponse(s.rival,10,1,prompt),id:'m101',mi:10,exp:12}]
  const reply={type:'msg',id:'m101',i}
  const first=E.act(s,reply,now)
  assert.ok(!first.error)
  assert.equal(E.act(first.state,reply,now).error,'bad message')
  s=reload(first.state)
  s.mi=20
  const second=priceResponse(s.rival,20,.9,{...prompt,c:[{...prompt.c[0],lev:{price:.8}},prompt.c[1]]})
  assert.equal(second.text,prompt.text)
  s.pending={k:'event',e:second}
  const answer=E.act(s,{type:'ev',i},now)
  assert.ok(!answer.error)
  const r=answer.state.rival
  assert.equal(r.priceReplies.length,2)
  const next=priceResponse(r,30,1,prompt)
  assert.deepEqual(priceResponse(reload(r),30,1,prompt),next)
  assert.match(next.text,i?/held prices/:/lowered prices/)
  assert.equal(next.c.length,3)
  assert.equal(next.c[2].fx?.morale,-3)
  assert.equal(priceResponse(r,41,1,prompt).text,prompt.text)
  rememberPrice(r,30,next,next.c[1-i])
  assert.equal(priceResponse(r,36,1,prompt).text,prompt.text)
  assert.equal(r.priceReplies.length,2)
 }
})
test('no invented history for friends, a replacement rival, forced holds or same-month replies',()=>{
 const r:any={n:'Orbit'}
 const offer=priceResponse(r,5,1,prompt)
 const other={n:'Other'}
 rememberPrice(other,5,offer,offer.c[0])
 assert.deepEqual(other,{n:'Other'})
 const friend={n:'Orbit',fr:'Ravi'}
 rememberPrice(friend,5,offer,offer.c[0])
 assert.equal(priceResponse(friend,6,1,prompt).priceRival,undefined)
 const floor=priceResponse(r,5,.7,prompt)
 assert.ok(floor.c.length>=2&&floor.c.every(c=>!c.lev))
 rememberPrice(r,5,floor,floor.c[0])
 assert.equal(r.priceReplies,undefined)
 for(let n=0;n<2;n++)rememberPrice(r,5,offer,offer.c[0])
 assert.equal(r.priceReplies.length,1)
 assert.equal(prompt.c.length,2)
})
