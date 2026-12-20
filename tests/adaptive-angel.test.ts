import test from 'node:test'
import assert from 'node:assert/strict'
import * as E from '../lib/engine/core.ts'
import {angelResponse} from '../lib/engine2/brain/angel.ts'

const now=1800000000000
function move(s:any,a:any){
 const result=E.act(s,a,now)
 assert.ok(!result.error,result.error)
 return result.state
}
function run(partner:boolean,rival:number,crisis:number){
 let s=E.newGame({name:'Meera',co:'Kaapi Kaadu',city:'Bengaluru',sector:'coffee',country:'in',origin:'student',year:2026,seed:13,now,daily:true} as any).state
 for(const a of [{type:'dismiss'},{type:'workplace',i:2},{type:'doors'}])s=move(s,a)
 E.bindView(s)
 s=move(s,{type:'firstOrder',i:0,t:String(E.firstOrderInfo()!.price)})
 s=move(s,{type:'choose',i:partner?0:1})
 for(const [beat,i] of [['rival',rival],['crisis',crisis]] as const){
  s=move(s,{type:'next',pilot:false})
  if(s.pending?.e?.title.startsWith('Runway check'))s=move(s,{type:'ev',i:s.pending.e.c.findIndex((c:any)=>c.loan)})
  assert.equal(s.arcCard.beat,beat)
  s=move(s,{type:'choose',i})
 }
 return s
}
const reload=(s:any)=>JSON.parse(JSON.stringify(s))
const offer=(s:any)=>move(s,{type:'next'})
test('one observation, custom actions and legacy saves without staffing evidence stay neutral',()=>{
 assert.equal(angelResponse({crisisMet:'rescue'}),null)
 assert.equal(angelResponse({rivalMet:'price',crisisMet:'custom'}),null)
 assert.equal(angelResponse({rivalMet:'service',crisisMet:'hands'}),null)
 assert.equal(angelResponse({pilot:'paid',crisisMet:'rescue'})?.points,-5)
 assert.equal(angelResponse({pilot:'small',crisisMet:'hands'},'Asha')?.points,5)
})
test('same seed and finances, only the repeated approach changes the counter cheque',()=>{
 for(const [partner,rival,crisis,sign,reason] of [
  [false,1,1,-1,/backlog alone/],[true,1,1,1,/backlog together/],[true,0,0,-1,/discount/]
 ] as const){
  const s=run(partner,rival,crisis)
  const neutral=reload(s)
  neutral.flags.rivalMet='ignore'
  const a=offer(s),b=offer(neutral)
  assert.equal(a.arcCard.beat,'angel')
  assert.match(a.arcCard.text,reason)
  assert.match(a.arcCard.evidence[0],reason)
  if(sign===1)assert.ok(a.arcCard.text.includes(s.flags.backlogHelper))
  assert.deepEqual(offer(reload(s)),a)
  const [base,counter,decline]=a.arcCard.c
  assert.deepEqual(base,b.arcCard.c[0])
  assert.deepEqual(decline,b.arcCard.c[2])
  assert.equal(counter.stake,b.arcCard.c[1].stake)
  assert.equal(counter.fx.fund-b.arcCard.c[1].fx.fund,sign*base.fx.fund*.05)
  assert.ok(counter.fx.fund>0&&counter.fx.fund<base.fx.fund)
  const taken=move(reload(a),{type:'choose',i:1})
  assert.equal(taken.fin.months.at(-1).fund,counter.fx.fund)
  assert.equal(taken.cap.find((c:any)=>c.round==='Angel').p,counter.stake)
  assert.equal(E.act(taken,{type:'choose',i:1},now).error,'not now')
 }
})
