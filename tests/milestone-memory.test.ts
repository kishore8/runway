import test from 'node:test'
import assert from 'node:assert/strict'
import * as E from '../lib/engine/core.ts'
import {snapshot,podcastEvidence} from '../lib/engine/milestone-memory.ts'
import {highlights,memoryFacts,cue,streetScene,type Page} from '../lib/client/founder-film.ts'

const now=1800000000000
const clone=(x:any)=>JSON.parse(JSON.stringify(x))
const base={name:'Tara',co:'Daybreak',city:'Bengaluru',year:2026,sector:'saas',country:'in',seed:13,now}
const episode={stage:'closed',target:20,served:20,closed:10}
function sheet(air:any,inv='deccan'){
 const s=E.newGame({...base,demo:true} as any).state
 s.mi=15
 s.latestEpisode=air
 s.fr={g:0,inv:[{id:inv,st:'partner'}],sheets:[]}
 s.pending={k:'pitch',inv,step:0,conf:72,notes:[],qs:[{k:'traction',a:[['Show the numbers',2]]}]}
 const r=E.act(clone(s),{type:'pa',i:0},now)
 assert.ok(!r.error,r.error)
 return r.state.fr.sheets[0]
}
test('podcast changes the initial private valuation for six months only',()=>{
 const standard=sheet(null)
 assert.ok(standard.pre>0)
 for(const [p,pct] of [[episode,3],[{...episode,retry:true,stage:'reviewed'},1],[{...episode,served:6},-3],[{...episode,answer:'air:dodge'},-3]] as const){
  const sh=sheet(p)
  assert.ok(Math.abs(sh.pre-standard.pre*(1+pct/100))<=1)
  assert.ok(sh.episode.includes(pct+'%'))
  assert.deepEqual(sh,sheet(clone(p)))
 }
 assert.deepEqual(sheet({...episode,closed:9}),standard)
 assert.deepEqual(sheet(episode,'sisfs'),sheet(null,'sisfs'))
 assert.equal(podcastEvidence({...episode,stage:'live'},10),undefined)
 assert.equal(podcastEvidence(episode,9),undefined)
})
test('zero payout stays zero and a later IPO price cannot rewrite listing day',()=>{
 const s={end:'acq',sold:123456,payout:0,mcap:4000}
 const p={id:'end',scene:snapshot(s,'end')} as Page
 assert.deepEqual(memoryFacts(p,String),['Sale price 123456','Your payout 0'])
 assert.equal(cue(p),'lightsOut')
 const listing=snapshot(s,'ipo')
 s.mcap=1
 assert.equal(listing?.amount,4000)
 assert.deepEqual(memoryFacts({id:'stage-2'} as Page,String),[])
 const broke={cash:-18,scene:snapshot({end:'broke'},'end')} as Page
 assert.deepEqual(memoryFacts(broke,String),['Shortfall 18'])
})
test('actual accepted angel terms survive dilution, reload and repeated replay',()=>{
 let s=E.newGame({...base,origin:'student',daily:true} as any).state
 function act(a:any){const r=E.act(s,a,now);assert.ok(!r.error,r.error);s=r.state}
 act({type:'dismiss'});act({type:'workplace',i:0});act({type:'doors'})
 E.bindView(s)
 act({type:'firstOrder',i:0,t:String(E.firstOrderInfo()!.price)})
 act({type:'choose',i:1})
 s.cash=5000000;s.led.bal=s.cash;s.fin.cur.start=s.cash
 for(const i of [1,1,0]){act({type:'next',pilot:false});act({type:'choose',i})}
 const a=s.cap.find((x:any)=>x.round==='Angel')
 const stake=a.p
 a.p/=2
 s.city='Mumbai'
 const before=JSON.stringify(s)
 const pages=highlights(clone(s.storyPages))
 const angel=pages.find(p=>p.id==='opening-angel')!
 assert.equal(angel.city,'Bengaluru')
 assert.equal(angel.scene?.stake,stake)
 assert.equal(angel.scene?.amount,a.amt)
 assert.deepEqual(highlights(s.storyPages),pages)
 assert.equal(JSON.stringify(s),before)
})
test('funding, broadcast, listing and sale survive the same chronological replay',()=>{
 const ids=['receipt001','broadcast-4','stage-1','ipo','end']
 const pages=ids.map((id,mi)=>({id,mi,title:id,line:'Here',scene:id==='stage-1'?{kind:'round',amount:50}:undefined})) as Page[]
 assert.deepEqual(highlights(pages).map(p=>p.id),ids)
 assert.match(streetScene(true,false),/rw-city-bus/)
 assert.doesNotMatch(streetScene(true,false),/rw-salute/)
 assert.match(streetScene(false,true),/rw-salute/)
})

import {driveLane,platformStep} from '../lib/client/street-traffic.ts'
test('commuter boards only while stopped, then the next rider arrives after departure',()=>{
 for(const rain of [false,true]){
  const lane=[{p:0,bus:true,v:.012,pause:0}]
  const s={boarding:0,wait:0,walk:1}
  let stopped=0,boarded=false,back=false
  for(let frame=0;frame<1500;frame++){
   driveLane(lane,10,1/60,rain,1)
   const here=lane[0].pause>0
   platformStep(s,here,1/60)
   if(here){stopped++;if(s.boarding===1)boarded=true}
   if(!stopped)assert.equal(s.boarding,0)
   if(boarded&&!here&&s.walk===1){back=true;break}
  }
  assert.ok(boarded&&back)
  assert.ok(Math.abs(stopped/60-(rain?2.8:2))<.05)
 }
})
