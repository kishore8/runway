import test from 'node:test'
import assert from 'node:assert/strict'
import * as E from '../lib/engine/core.ts'
import { startingMarket } from '../lib/engine/countries/meta.ts'
import { onAir, recordAir, challenge, airReadiness, settleAir } from '../lib/engine/on-air.ts'

function company(sector='qcom'):any {
  return {sector,city:'Hyderabad',country:'in',phase:'hq',clim:{},users:1000,mi:6,
    staff:{ops:1},b:[],morale:65,ppl:[{n:'Asha',id:'p1',role:'ops',trust:55}],rival:{n:'Dash',str:.3}}
}

test('a saved country preference cannot move a new company abroad, but old saves still load',()=>{
  assert.equal(startingMarket('us'),'in')
  E.bindView({country:'us',name:'A',co:'B',city:'Austin'} as any)
  assert.ok(E.CITIES.includes('Austin'))
  E.setCountry(startingMarket(null))
  assert.ok(E.CITIES.includes('Bengaluru'))
})

test('five sector campaigns reward their own facilities, completed upgrades and supervised agents',()=>{
  for(const sector of ['qcom','food','upi','saas','edtech']){
    const s=company(sector)
    recordAir(s,onAir(s,2400).c[1],2400)
    const before=airReadiness(s,2400)!.served
    s.b.push({t:s.broadcast.facility,lvl:0})
    assert.equal(airReadiness(s,2400)!.served,before)
    s.b[0].lvl=1
    assert.ok(airReadiness(s,2400)!.served>before)
    s.staff[s.broadcast.role]=1
    const staffed=airReadiness(s,2400)!.served
    s.aiTools={[s.broadcast.role]:true}
    assert.ok(airReadiness(s,2400)!.served>staffed)
    assert.equal(airReadiness(s,1005)!.served,5)
  }
})

test('the host quotes both numbers and the company settles once, after reload',()=>{
  const s=company()
  recordAir(s,onAir(s,3000).c[0],3000)
  s.mi++
  assert.equal(onAir(s,3000),undefined)
  s.mi++
  const offer=onAir(s,3000).c[1]
  assert.ok(offer.airChallenge)
  const q=challenge(s,offer.target,3000)
  assert.match(q.text,/40.*120/)
  assert.equal(airReadiness({...s,users:2994.5},3000)!.free,5)
  recordAir(s,q.c[2],3000)
  assert.equal(settleAir(s,3000),undefined)
  s.mi++
  const loaded=JSON.parse(JSON.stringify(s))
  const result=settleAir(loaded,3000)!
  assert.equal(result.served,40)
  assert.ok(loaded.ppl[0].trust<55 && loaded.rival.str>.3)
  assert.equal(settleAir(loaded,3000),undefined)
  s.b.push({t:'farm',lvl:4})
  assert.equal(settleAir(s,3000)!.served,120)
})

test('building and recruitment quotes follow annual prices',()=>{
  const s=company()
  E.bindView(s)
  const first=[E.cost('farm',1),E.cost('farm',2),E.hireCost('ops')]
  s.infl=1.1
  assert.deepEqual([E.cost('farm',1),E.cost('farm',2),E.hireCost('ops')],first.map(x=>Math.round(x*1.1)))
})

/* A playtest on 1 January 2027: the card said 12,075 free slots, 129 were promised and 27 were delivered. */
test('the card gives both limits, and the promise is settled on the numbers it gave',()=>{
  const s=company('saas')
  Object.assign(s,{users:1075,staff:{},ppl:[]})
  const card=onAir(s,13150)
  assert.match(card.text,/room for 12,075 more customers/)
  assert.doesNotMatch(card.text,/free slots/)
  const said=Number(/take on ([\d,]+) migrations/.exec(card.text)![1].replace(/,/g,''))
  recordAir(s,card.c[1],13150)
  assert.equal(s.broadcast.promise,129)
  s.mi+=2
  const back=onAir(s,13150)
  assert.match(back.text,new RegExp('take on '+said+' migrations'))
  recordAir(s,back.c[0],13150)
  s.mi++
  assert.equal(settleAir(s,13150)!.served,said)
  assert.equal(said,27)
})
