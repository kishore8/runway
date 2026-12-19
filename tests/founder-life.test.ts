import test from 'node:test'
import assert from 'node:assert/strict'
import * as E from '../lib/engine/core.ts'
import { Action } from '../lib/game/action-schema.ts'
import { homecoming } from '../lib/engine/founder-time.ts'
import { readout } from '../lib/client/retention.ts'
import { siteName,facility } from '../lib/client/facilities.ts'
import * as T from 'three'

const now=1800000000000
function start(){
 const s:any=E.newGame({name:'Mira',co:'Noon',sector:'saas',city:'Bengaluru',year:2026,seed:13,now,country:'in',origin:'student',demo:true} as any).state
 s.pending=null
 s.hype=s.morale=50
 return s
}
function move(s:any,a:any){
 const result=E.act(s,Action.parse(a),now)
 assert.ok(!result.error,result.error)
 return result.state as any
}
test('optional invitations remember choices, affect the first hire and pay off once',()=>{
 for(const k of [0,1]){
  let s=start()
  s.firstHireId='p1'
  s.ppl=[{id:'p1',n:'Ananya',tr:'loyal',role:'eng',trust:50,mi:s.mi}]
  for(let i=0;i<4;i++){
   const a={type:'founderTime',i,k}
   s=move(s,a)
   assert.ok(E.act(s,a,now).error)
   assert.equal(s.personalTime.entries.length,i+1)
   if(i<3){
    assert.ok(E.act(s,{...a,i:i+1},now).error)
    s.mi+=3
   }
  }
  assert.equal(s.ppl[0].trust,k?52:59)
  s.mi+=5
  assert.equal(homecoming(s),undefined)
  s.mi++
  assert.match(homecoming(s)!,k?/buyer/:/table/)
  assert.equal(homecoming(s),undefined)
 }
})
test('a reservation earns customers, protects existing users and releases on closure',()=>{
 let s=start()
 s.users=60
 s.divs=[{id:'d1',name:'Fleet',users:60,sector:'logistics',lvl:0,own:100,fit:1}]
 const a={type:'shareCapacity',id:'d1',p:20}
 assert.ok(E.act(s,{...a,p:80},now).error)
 s=move(s,a)
 E.bindView(s)
 const plan=E.capacityPlan()
 assert.equal(plan.held,Math.floor(plan.gross*.2))
 const after:any=E.advance(s,now+10000).state
 assert.ok(after.divs[0].sharedWins>0)
 const full={...s,users:plan.gross-3}
 E.bindView(full)
 assert.equal(E.capacityPlan().held,3)
 assert.ok(E.act(full,a,now).error)
 assert.equal(move(s,{type:'closeDiv',id:'d1'}).sharedUnit,undefined)
 assert.equal(move(s,{...a,p:0}).sharedUnit,undefined)
})
test('dashboard flags uncertain, empty, and invalid cohorts',()=>{
 assert.match(readout(0,0,30),/Waiting/)
 assert.match(readout(3,2,30),/Check/)
 assert.match(readout(10,10,30),/Early/)
 assert.match(readout(15,50,30),/Inconclusive/)
 assert.match(readout(0,100,7),/Below/)
 assert.match(readout(85,100,70),/Above/)
})
test('each sector facility builds five distinct models with named levels',()=>{
 const mesh=(a:number,b:number,c:number,color:number,x:number,y:number,z:number)=>{
  const m=new T.Mesh(new T.BoxGeometry(a,b,c),new T.MeshBasicMaterial({color}))
  m.position.set(x,y,z)
  return m
 }
 const kit={T,box:mesh,cyl:mesh,signBoard:()=>new T.Group(),scooter:(g:T.Group)=>g.add(new T.Group())}
 for(const sector of 'saas food chips upi edtech health ev skincare coffee shoes razor logistics agri prop solar'.split(' ')){
  const names=new Set(),models=new Set()
  for(let level=1;level<=5;level++){
   const g=new T.Group()
   assert.ok(facility(g,sector,level,kit))
   assert.ok(siteName(sector,level))
   names.add(siteName(sector,level))
   models.add(g.children.map(m=>m.position.toArray().join(',')).join('|'))
  }
  assert.equal(names.size,5,sector)
  assert.equal(models.size,5,sector)
 }
})
