import test from 'node:test'
import assert from 'node:assert/strict'
import * as E from '../lib/engine/core.ts'
import * as T from '../lib/engine/track-record.ts'

const base={revenue:1000,burn:500,cities:1,finance:0}
const money=(v:number)=>String(v)

test('one last-minute city opening cannot erase the previous month',()=>{
 const s:any={mi:5}
 T.commit(s,T.proposal(s,'expand',base))
 s.mi=16
 T.check(s,base,money)
 const reloaded=JSON.parse(JSON.stringify(s))
 reloaded.mi++
 assert.equal(T.check(reloaded,{...base,cities:2},money)?.met,false)
 assert.equal(T.check(reloaded,{...base,cities:2},money),undefined)
 assert.equal(T.record(reloaded).score,-3)
 assert.equal(T.record(s).score,0)
})

test('defending the cash plan requires protecting revenue as well as lowering burn',()=>{
 const s:any={mi:8}
 const plan=T.proposal(s,'alternative',base)
 assert.equal(T.evidence(plan,{...base,burn:300,revenue:999},money).met,false)
 assert.equal(T.evidence(plan,{...base,burn:450},money).met,true)
 assert.equal(T.evidence(plan,{...base,burn:451},money).met,false)
})

test('decisions fade over three years and a single source cannot overwhelm the record',()=>{
 const s:any={mi:7}
 T.remember(s,'investor','delivered',true)
 assert.equal(T.record(s).score,3)
 s.mi+=12
 assert.equal(T.record(s).score,2)
 s.mi+=12
 assert.equal(T.record(s).score,1)
 s.mi+=12
 assert.equal(T.record(s).score,0)
 for(let i=0;i<40;i++)T.remember(s,'team','missed',false)
 assert.equal(s.proof.length,24)
 assert.equal(T.record(s).score,-4)
 T.remember(s,'board','missed',false)
 T.remember(s,'customers','missed',false)
 assert.equal(T.record(s).score,-8)
})

test('growth targets respond to the last board results and remain fixed after acceptance',()=>{
 const s:any={mi:1}
 assert.equal(T.proposal(s,'growth',base).goal,1150)
 T.remember(s,'board','miss',false)
 T.commit(s,T.proposal(s,'growth',base))
 assert.equal(s.review.goal,1100)
 T.remember(s,'board','hit',true)
 T.remember(s,'board','hit',true)
 assert.equal(T.proposal(s,'growth',base).goal,1200)
 assert.equal(s.review.goal,1100)
 assert.equal(T.evidence(T.proposal(s,'cfo',base),{...base,finance:1},money).met,true)
 assert.equal(T.evidence(T.proposal(s,'profit',base),{...base,burn:401},money).met,false)
})

test('real inbox choices create a review, decline without one, and settle once after a reload',()=>{
 let now=1800000000000
 let s:any=E.newGame({name:'A',co:'K',city:'Pune',sector:'qcom',year:2026,seed:21,now,demo:true} as any).state
 Object.assign(s,{pending:null,cash:5e9,boardSeats:1,nextEvent:1e9,agendaAt:0})
 const advance=()=>{now+=60000;s=E.advance(s,now).state}
 advance();advance()
 const msg=s.inbox.find((m:any)=>m.agenda)
 assert.ok(msg?.c[0].commitment)
 const reply=(i:number)=>E.act(s,{type:'msg',id:msg.id,i},now).state
 assert.equal(reply(2).review,undefined)
 assert.equal(reply(0).review.metric,msg.agenda)
 s=JSON.parse(JSON.stringify(reply(1)))
 assert.equal(s.review.metric,'alternative')
 const due=s.review.due
 for(let i=0;i<16&&s.mi<due;i++)advance()
 assert.equal(s.review,undefined)
 assert.equal(s.proof.filter((r:any)=>r.source==='board').length,1)
 assert.ok(s.inbox.some((m:any)=>m.from==='Board review'))
})

test('a customer recovery supersedes the earlier objection but keeps both results visible',()=>{
 const s:any={mi:15}
 T.remember(s,'customers','Missed orders',false)
 assert.match(T.question(s,'expand'),/handle more demand/)
 assert.equal(T.question(s,'cfo'),'')
 s.mi++
 T.remember(s,'customers','Caught up',true)
 assert.equal(T.question(s,'expand'),'')
 assert.equal(T.record(s).rows.length,2)
})
