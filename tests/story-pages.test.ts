import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as E from '../lib/engine/core.ts'

const now=Date.UTC(2026,6,1)
const start=(demo=false):any=>E.newGame({name:'Meera',co:'Kestrel',city:'Bengaluru',origin:'serial',sector:'saas',year:2026,seed:34,now,demo}).state

test('the opening records the actual founder, co-founder decision and ownership after a reload',()=>{
 for(const i of [0,1]){
  let s=start()
  assert.equal(s.storyPages[0].name,'Meera')
  assert.match(s.storyPages[0].line,/notebook/)
  s.pending=null
  s=JSON.parse(JSON.stringify(E.act(s,{type:'choose',i},now).state))
  const a=s.storyPages.find((p:any)=>p.id==='partner')
  assert.equal(a.name,i?'Meera':s.cast.priya)
  assert.equal(a.own,i?100:60)
  assert.equal(s.storyPages[0].own,100)
 }
})

test('a promoted teammate teaches only the next hire and remembers the original promise',()=>{
 for(const kept of [true,false]){
  let s=start(true)
  s.pending=null;s.nextEvent=1e7;s.pplN=2
  s.staff.eng=1
  s.ppl=[{n:'Uma',id:'p2',role:'eng',mi:0,tr:'loyal',xp:5,trust:98,career:{at:4,stage:'lead',what:'a bigger role',kept}}]
  s.pend=[{r:'eng',at:1},{r:'eng',at:5}]
  s=JSON.parse(JSON.stringify(E.advance(s,now+2500).state))
  assert.equal(s.ppl[0].trust,100)
  assert.equal(s.ppl[0].xp,7)
  assert.equal(s.ppl[1].xp,1)
  s=E.advance(s,now+8000).state
  assert.equal(s.ppl[2].xp,0)
  const pages=s.storyPages.filter((p:any)=>p.id==='mentor-p2')
  assert.equal(pages.length,1)
  assert.match(pages[0].line,kept?/a bigger role/:/nearly left/)
 }
})

test('older companies start recording from the next real milestone',()=>{
 const s=start(true)
 delete s.storyPages
 s.pending={k:'event',e:{title:'Sale',c:[{l:'Take it',sell:1000}]}}
 s.cap=[{kind:'founder',p:60},{kind:'inv',amt:5000,liq:1,p:40}]
 const result=E.act(s,{type:'ev',i:0},now).state
 assert.equal(result.payout,0)
 assert.deepEqual(result.storyPages.map((p:any)=>p.id),['end'])
 assert.match(result.storyPages[0].line,/Zero/)
})

test('the quiet window delays routine events without blocking a pending urgent decision',()=>{
 let s=start(true)
 s.miU=0;s.mi=13;s.clock=1560;s.nextEvent=s.clock+1
 s.pending={k:'event',e:{title:'Marketing',c:[{l:'Hold',fx:{},t:'Done'}]}}
 s=E.act(s,{type:'ev',i:0},now).state
 assert.ok(s.nextEvent>=s.clock+240)
 s.pending=null
 s.pendingEv={title:'Creditors want their money',c:[{l:'Pay now',fx:{},t:'Done'}]}
 s=E.advance(s,now+2000).state
 assert.equal(s.pending?.e?.title,'Creditors want their money')
})
