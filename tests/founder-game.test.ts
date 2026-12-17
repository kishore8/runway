import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as E from '../lib/engine/core.ts'
const time=Date.UTC(2026,5,1)
const start=(extra={})=>E.newGame({name:'Asha',co:'Lantern',sector:'saas',city:'Bengaluru',
  year:2026,seed:34,now:time,pace:4,aiOn:false,...extra}).state

test('salary preview uses the same payroll calculation without changing the save',()=>{
 const s=start()
 E.bindView(s)
 const old=JSON.stringify(s),p=E.hiringPreview()!
 assert.equal(JSON.stringify(s),old)
 assert.equal(p.fee,0)
 const result=E.act(s,{type:'choose',i:0},time+1000).state
 assert.equal(result.fin.months[0].sal,p.monthly)
 assert.equal(result.own,60)
 assert.ok(p.monthly>0)
})

test('office estimate includes inflation, local pay, temporary salary cuts and the hiring fee',()=>{
 const s=start({demo:true})
 s.infl=1.18;s.salCut={until:99,p:.1}
 E.bindView(s)
 const before=E.payroll(),p=E.hiringPreview('eng')!
 assert.equal(p.cash,s.cash-E.hireCost('eng'))
 s.staff.eng=(s.staff.eng||0)+1
 assert.ok(Math.abs(E.payroll()-before-p.monthly)<=1)
 assert.equal(E.hiringPreview('made-up'),null)
})

for(const choice of [0,1])test('a '+(choice?'small':'subsidised')+' pilot returns on its own terms',()=>{
 let s=start({origin:choice?'student':'quit'}),now=time
 const step=(type:string,i=0)=>{
  now+=1000
  const r=E.act(s,{type,i,pilot:type==='next'&&s.mi===1},now)
  assert.ok(!r.error,String(r.error))
  s=r.state
 }
 for(let turn=0;turn<9;turn++){
  const pilot=s.card==='arc'&&s.arcCard?.arc?.name==='The first contract'
  if(pilot&&s.arcCard.arc.step===2){
   assert.match(s.arcCard.title,choice?/waiting list/:/discount/)
   step('choose',choice)
   assert.equal(s.flags.pilotClosed,choice?'protect':'expand')
   return
  }
  if(pilot)assert.match(s.arcCard.text,choice?/alumni/:/former colleague/)
  step('choose',pilot||turn===0?choice:0)
  if(pilot)assert.equal(s.flags.pilot,choice?'small':'paid')
  if(turn<4)assert.ok(!s.gateAt||s.gateAt<=now)
  now=Math.max(now,s.gateAt||0)
  step('next')
 }
 assert.fail('renewal never arrived')
})

test('passing on the contract leaves the ordinary draw available',()=>{
 const s=E.act(start(),{type:'choose',i:0},time+1).state
 const r=E.act(s,{type:'next'},time+2)
 assert.ok(!r.error)
 assert.equal(r.state.flags.pilotStart,undefined)
})

test('campus support promises survive a reload and return only after three months',()=>{
 let s=start({demo:true}),now=time
 s.flags={...s.flags,pilot:'small',pilotClosed:'protect',priya:'cofounder'}
 s.miU=0;s.mi=3;s.clock=360;s.nextEvent=361;s.cash=5e8
 const event=()=>{
  for(let i=0;i<36;i++){
   if(s.pending?.k==='event'&&s.pending.e.arc?.name==='After the pilot')return s.pending.e
   if(s.pending)s=E.act(s,s.pending.k==='event'?{type:'ev',i:0}:{type:'dismiss'},now).state
   s.nextEvent=s.clock+1
   s=E.advance(s,now+=5000).state
  }
  assert.fail('campus follow-up missing')
 }
 assert.match(event().text,/small pilot/)
 s=JSON.parse(JSON.stringify(E.act(s,{type:'ev',i:1},now).state))
 assert.equal(s.flags.contractTeam,'nights')
 const mi=s.flags.contractTeamAt
 s.clock+=360;s.mi+=3
 assert.match(event().title,/night shift/)
 assert.ok(s.mi>=mi+3)
 s=E.act(s,{type:'ev',i:0},now).state
 assert.equal(s.flags.contractEnd,'team')
})
