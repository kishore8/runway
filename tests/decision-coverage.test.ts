import test from 'node:test'
import assert from 'node:assert/strict'
import * as E from '../lib/engine/core.ts'
import {reply} from '../lib/engine/answers.ts'
import {negotiation} from '../lib/engine/negotiation.ts'
import {LINEUP_IN} from '../lib/engine/countries/lineup-in.ts'
const now=1800000000000
function start(overrides:any={}){
 const s:any=E.newGame({name:'Uma',co:'Glow',sector:'saas',city:'Pune',year:2026,country:'in',origin:'quit',seed:77,now,demo:true} as any).state
 Object.assign(s,{pending:null,users:120,hype:30,morale:65,phase:'hq',nextEvent:99999,nextRaid:99999},overrides)
 E.bindView(s)
 return s
}
function move(s:any,a:any){
 const r=E.act(s,a,now)
 assert.ok(!r.error,r.error)
 return r.state as any
}
test('marketing, campaign and finance quotes stay finite across Indian sectors without creating follow-ups',()=>{
 assert.equal(LINEUP_IN.length,20)
 for(const entry of LINEUP_IN){
  const sector=typeof entry==='string'?entry:entry.id
  const s=start({sector})
  const seed=s.seed
  const plan=E.marketingPlan(500000)
  assert.ok(plan.factor>=.6&&plan.factor<=1.45)
  assert.ok(plan.months==null||Number.isFinite(plan.months))
  for(const city of [true,false]){
   const r=E.campaignOutlook({cost:500000,p:40,diff:40,gain:200},city)
   assert.ok(r.odds>=0&&r.odds<=1&&r.gain>=0)
  }
  assert.ok(Number.isFinite(E.dealOutlook().failure))
  assert.equal(s.seed,seed)
  assert.equal(s.cx,undefined)
 }
})
test('ads respond to a trusted marketer, rival timing, customer sentiment, inflation and debt',()=>{
 const s=start({staff:{mkt:1},ppl:[{role:'mkt',xp:8,trust:45}],rival:{n:'Orange',str:.4,price:1,q:1}})
 const quote=()=>E.marketingPlan(500000)
 const a=quote()
 s.ppl[0].trust=80
 const b=quote()
 assert.ok(b.factor>a.factor)
 s.rivalCopy={at:s.mi+1}
 assert.ok(quote().notes.some((x:string)=>x.includes('rival copies')))
 s.infl=1.4;s.accts=[{sat:20}];s.loans=[{k:'debt',emi:500000,left:3000000}];s.ap=100000
 assert.ok(quote().factor<b.factor)
 assert.ok(quote().months!<a.months!)
})
test('paid acquisition uses one budget and once-only month attribution even after disabling ads',()=>{
 const s=start()
 s.clock=117;s.miU=s.mi
 const a=move(s,{type:'levers',budget:500000})
 const b:any=E.advance(a,now+2000).state
 assert.ok(b.adMonth.customers>0)
 assert.ok(Math.abs(b.adMonth.spent-500000/60)<1)
 const stopped=E.act(b,{type:'levers',budget:0},now+2000).state
 const c:any=E.advance(stopped,now+3500).state
 assert.equal(c.lastAds.spent,8333)
 assert.equal(c.adMonth,undefined)
 assert.equal(c.cx.h.filter((x:any)=>x.k==='push').length,1)
 const again:any=E.advance(JSON.parse(JSON.stringify(c)),now+3500).state
 assert.deepEqual(again.cx,c.cx)
})
test('a weak launch incurs a bounded cash refund once and recovery prevents the charge',()=>{
 for(const repaired of [false,true]){
  const s=start({users:60000,staff:{},morale:10})
  assert.ok(E.contextNow().quality<.78)
  for(let i=0;i<25&&!s.cx?.q.some((q:any)=>q.id==='refunds');i++)E.contextApply({cash:-500000,users:100},{l:'Buy ads'},'Campaign')
  const q=s.cx.q.find((q:any)=>q.id==='refunds')
  assert.ok(q)
  s.cx.q=[q];s.mi=q.at
  if(repaired){s.staff={eng:20,sup:20,pm:10};s.users=20;s.morale=95;assert.ok(E.contextNow().quality>=.9)}
  const cash=s.cash
  E.contextStep()
  assert.equal(cash-s.cash,repaired?0:15000)
  E.contextStep()
  assert.equal(cash-s.cash,repaired?0:15000)
 }
})
test('a city or rival offer cannot spend reserved cash and does not claim nonexistent customers',()=>{
 for(const city of [true,false]){
  const r={n:'Mumbai',cost:500000,p:1,diff:1,gain:1200}
  const s=start({users:1e9,ap:3000000,pending:{k:city?'city':'attack',rv:[r]}})
  assert.equal(E.campaignOutlook(r,city).gain,0)
  const after=move(s,{type:city?'expand':'attack',k:0})
  assert.equal(s.cash,after.cash)
  assert.equal(after.cx,undefined)
 }
})
test('counter, diligence and board outcomes favour a credible company, bounded at both ends',()=>{
 const base={months:6,growth:.1,confidence:20,promise:.8,alternatives:1,arrears:false,filings:0,stressed:false,relationship:15,profitable:true,ownership:60}
 const a=negotiation(base),b=negotiation({...base,months:1,confidence:-25,filings:3,arrears:true,alternatives:0,stressed:true})
 assert.ok(a.accept>b.accept&&a.walk<b.walk&&a.failure<b.failure&&a.board>b.board)
 for(const p of [a,b])assert.ok(p.accept+p.walk<=100&&p.walk>0&&p.failure>0&&p.board<100)
})
test('scenes and timeouts share the same decision history as inbox and event cards',()=>{
 const c={l:'Buy ads',fx:{cash:-50000,hype:4},t:'We ran the campaign.'}
 const scene=start({pending:{k:'scene',title:'A new audience',choices:[c]}})
 const a=move(scene,{type:'scene',i:0})
 assert.equal(a.cx.h[0].k,'push')
 const e=start({pending:{k:'event',dl:1,e:{title:'An offer',to:c,c:[c]}},clock:0})
 const b:any=E.advance(e,now+1100).state
 assert.equal(b.cx.h[0].k,'push')
})
test('hiring depends on the team before the decision, independent of the draw',()=>{
 for (const morale of [5,100]) for (const seed of [1,8,43]) {
  const c={l:'Hire an engineer',odds:.5,win:{t:'won',fx:{}},lose:{t:'lost',fx:{}}}
  const s=start({seed,morale,pending:{k:'event',e:{title:'Interview',c:[c]}}})
  assert.equal(E.oddsNow(c)!.p>=.5,morale===100)
  const r=move(s,{type:'ev',i:0})
  assert.equal(r.pending.r.t,morale===100?'won':'lost')
  assert.equal(r.rec.people,morale===100 ? 0.12 : -0.12)
 }
})
test('leverage changes a counter, a refusal preserves price and cannot be retried',()=>{
 for(const scenario of ['accept','walk','hold']) for(const seed of [1,8,43]){
  const sh={id:'fern',pre:5000000,amt:500000,esop:10}
  const sheets=scenario==='accept'?[sh,{...sh,id:'second'}]:[sh]
  const s=start({seed,boardConf:scenario==='accept'?30:scenario==='walk'?-30:0,
   ap:scenario==='walk'?1e9:0,imem:{fern:scenario==='accept'?18:scenario==='walk'?-18:9},
   fr:{sheets,inv:[{id:sh.id,st:'sheet'}]}})
  const d=E.dealOutlook(sh.id)
  const r=move(s,{type:'counter',k:0,v:0})
  const answer=r.fr.sheets.find((x:any)=>x.id==='fern')
  assert.equal(answer?.pre,scenario==='accept'?5600000:scenario==='walk'?undefined:5000000,scenario+JSON.stringify(d))
  if(answer)assert.ok(E.act(r,{type:'counter',k:0,v:0},now).error)
 }
})
test('a rival campaign pays exactly the quote and applies only the quoted gain',()=>{
 const offer={n:'Orange',p:1,cost:20000}
 const s=start({seed:7,pending:{k:'attack',rv:[offer]}})
 const plan=E.campaignOutlook(offer,false)
 assert.ok(plan.gain>0)
 const after=move(s,{type:'attack',k:0})
 assert.equal(after.users-s.users,plan.gain)
 assert.ok(after.pending.r.t.includes(plan.report))
 assert.equal(after.cx.h.at(-1).k,'push')
 assert.equal(after.led.e.filter((e:any)=>JSON.stringify(e).includes('Marketing campaign against Orange')).length,1)
})

test('a campaign pays the same rewards across seeds and remembers the opposition',()=>{
 const result = (seed:number,p:number)=>{
  const s=start({seed,pending:{k:'attack',rv:[{n:'Orange',p,cost:20000}]}})
  const a=move(s,{type:'attack',k:0})
  return {gain:a.users-s.users,trophies:a.trophies,report:a.pending.r.t}
 }
 const easy=result(13,1)
 assert.deepEqual(easy,result(405,1))
 assert.ok(easy.gain>0)
 assert.equal(result(13,1000).gain,0)
 assert.match(result(405,1000).report,/against 1000/)
})

test('a rival responds to the decision even when another opening scores higher',()=>{
 const mine={price:71,service:10,product:35,name:40}
 const them={at:()=>.5}
 const price={price:5,service:0,product:0,name:0}
 const service={price:0,service:-6,product:0,name:-3}
 for(const draw of [0,.74,.75,.97]){
  assert.deepEqual(reply(mine,price,them,null,draw),{how:'meet',f:'price'})
  assert.deepEqual(reply(mine,service,them,null,draw),{how:'gap',f:'service'})
  assert.equal(reply(mine,price,them,null,draw,['product'])?.f,'product')
  assert.equal(reply(mine,price,them,'price',draw)?.f,'service')
 }
})
