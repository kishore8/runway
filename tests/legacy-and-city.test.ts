import test from 'node:test'
import assert from 'node:assert/strict'
import {calendar,homecoming,spendTime} from '../lib/engine/founder-time.ts'
import {arrangeLane,driveLane} from '../lib/client/street-traffic.ts'
import {highlights} from '../lib/client/founder-film.ts'
import {Action} from '../lib/game/action-schema.ts'
import * as E from '../lib/engine/core.ts'

function sample(){
 const now=1800000000000
 const s=E.newGame({name:'Meera',co:'Dawn',sector:'coffee',city:'Bengaluru',year:2026,seed:17,now,country:'in',origin:'student',demo:true} as any).state
 s.pending=null
 s.mi=40;s.morale=50;s.hype=45
 s.firstHireId='p1'
 s.ppl=[{id:'p1',n:'Tara',role:'eng',mi:0,xp:1,trust:68,tr:'loyal'}]
 s.personalTime={entries:Array.from({length:8},(_,i)=>({pick:0,note:'An evening',month:i*3})),due:40,bond:6,payoff:'The dinner'}
 homecoming(s)
 return s
}
test('the third chapter waits for the earlier payoff and respects server choices and reloads',()=>{
 let s=sample()
 assert.equal(calendar(s)?.scene,null)
 for(let i=8;i<=10;i++){
  s.mi+=3
  const a=Action.parse({type:'founderTime',i,k:0})
  const next=E.act(s,a,1800000000000)
  assert.ok(!next.error,next.error)
  s=JSON.parse(JSON.stringify(next.state))
  assert.ok(E.act(s,a,1800000000000).error)
 }
 const xp=s.ppl[0].xp
 s.mi+=11
 assert.equal(homecoming(s),undefined)
 s.mi++
 assert.match(homecoming(s)!,/Tara ran/)
 assert.equal(s.ppl[0].xp,xp+4)
 assert.equal(homecoming(s),undefined)
 assert.equal(calendar(s)?.scene,null)
})
test('the same name cannot inherit the first employee’s reward',()=>{
 const s=sample()
 s.personalTime.entries[0].pick=1
 s.mi+=3
 assert.match(calendar(s)!.scene!.text,/empty chair/)
 for(let i=8;i<=10;i++){
  assert.equal(spendTime(s,{i,k:0}),null)
  s.mi+=3
 }
 s.ppl=[{id:'p2',n:'Tara',xp:1,trust:80}]
 s.mi+=12
 assert.doesNotMatch(homecoming(s)!,/Tara/)
 assert.equal(s.ppl[0].xp,1)
})
test('family and sales decisions produce different endings without an employee',()=>{
 const s=sample()
 s.ppl=[]
 for(let i=8;i<=10;i++){
  s.mi+=3
  assert.equal(spendTime(s,{i,k:1}),null)
 }
 const buzz=s.hype
 s.mi+=12
 assert.match(homecoming(s)!,/napkin/)
 assert.equal(s.hype,buzz+6)
})
test('memories include the first and last moments, preserve order, and do not change the journal',()=>{
 const pages=['receipt001','partner','campus','left-x','handover-held','home-legacy','ipo','end'].map((id,mi)=>({id,mi,title:id,name:'Tara',line:'Hi',who:'you',cash:1,own:90,users:2}))
 const old=JSON.stringify(pages)
 assert.deepEqual(highlights(pages).map(x=>x.id),['receipt001','campus','handover-held','home-legacy','ipo','end'])
 assert.equal(JSON.stringify(pages),old)
 assert.deepEqual(highlights([]),[])
 assert.deepEqual(highlights(pages.slice(0,1)),[])
})
for(const fps of [24,60,120])test('vehicles queue, stop and move again at '+fps+' fps',()=>{
 const cars=Array.from({length:16},(_,i)=>({p:0,v:.014,bus:i===0,delivery:i%3===2,pause:0}))
 arrangeLane(cars)
 let stops=0,paused=false
 for(let frame=0;frame<100*fps;frame++){
  driveLane(cars,9,1/fps,frame>50*fps,1.25)
  if(cars[0].pause>0&&!paused)stops++
  paused=cars[0].pause>0
  for(let i=0;i<cars.length;i++){
   const p=cars[i].p,next=cars[(i+1)%cars.length].p
   assert.ok(p>=0&&p<1)
   assert.ok((1+next-p)%1>.018)
  }
 }
 assert.ok(stops>=2,'bus failed to return to service')
})
