import * as E from '../lib/engine/core.ts'
import test from 'node:test'
import assert from 'node:assert/strict'
import { opponent, settleField } from '../lib/engine/field-work.ts'
import { projectOptions } from '../lib/engine/campus.ts'
const now=1800000000000
function demo(){
 const s:any=E.newGame({name:'A',co:'K',city:'Pune',sector:'qcom',year:2026,seed:21,now,demo:true} as any).state
 s.cash=2e7;s.pending=null;s.hype=15;s.morale=80
 s.ppl=[{id:'p1',n:'Tara',role:'ops',trust:60,xp:5}]
 s.staff.ops=1;s.rival={n:'Dash',str:.3,price:1,q:1}
 return s
}
test('field work charges once, respects time and remembers the lead after reload',()=>{
 const s=demo(),cash=s.cash,a={type:'campus',id:'field'}
 const r=E.act(s,a,now)
 assert.ok(!r.error,r.error)
 assert.ok(r.state.cash<cash)
 assert.equal(r.state.campus.jobs[0].pid,'p1')
 assert.ok(E.act(r.state,a,now).error)
 const done=E.advance(JSON.parse(JSON.stringify(r.state)),now+60000).state
 assert.equal(done.campus.jobs.length,0)
 assert.match(done.campus.last,/Tara/)
 assert.equal(done.ppl[0].trust,65)
 assert.ok(projectOptions(done).find(x=>x.id==='field')?.lock)
})
test('no credit after departure or a different opponent, even with same company name',()=>{
 const s=demo(),j={id:'field',pid:'p1',opponent:opponent(s)},before=s.users
 s.rival.fr='Other'
 assert.match(settleField(s,j,Infinity),/moved on/)
 s.ppl[0].gone=true
 assert.match(settleField(s,j,Infinity),/left/)
 assert.equal(s.users,before)
})
test('loss teaches the lead, comeback remembers it and capacity bounds rewards',()=>{
 const s=demo(),j={id:'field',pid:'p1',opponent:opponent(s)},before=s.users
 s.campus={};s.morale=5;s.rival.str=.95
 const rival=JSON.stringify(s.rival)
 settleField(s,j,Infinity)
 assert.equal(s.ppl[0].xp,9)
 s.morale=100;s.ppl[0].trust=95
 assert.match(settleField(s,j,before+3),/This time/)
 assert.equal(s.users,before+3)
 assert.equal(JSON.stringify(s.rival),rival)
 assert.equal(s.ppl[0].mem.length,2)
})
test('time off trades hype for delayed recovery, including an empty bank account',()=>{
 const s=demo(),a={type:'campus',id:'rest'}
 assert.ok(E.act(s,a,now).error)
 s.morale=8;s.cash=0;s.hype=4
 assert.ok(E.act(s,a,now).error)
 s.hype=8
 const before=E.advance(structuredClone(s),now).state
 const start=E.act(s,a,now)
 assert.ok(!start.error,start.error)
 assert.equal(start.state.hype,before.hype-5)
 assert.equal(start.state.morale,8)
 const done=E.advance(start.state,now+40000).state
 assert.ok(done.morale>16)
 assert.ok(done.campus.cool.rest>done.mi)
})
