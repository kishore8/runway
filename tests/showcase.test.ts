import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {commonSpaces,projects,planting,districtStyle} from '../lib/client/plazas.ts'
test('all 16 Indian city stalls have a local identity',()=>{
 const cities=['Bengaluru','Mumbai','Delhi NCR','Hyderabad','Pune','Chennai','Kolkata','Ahmedabad','Jaipur','Lucknow','Kochi','Indore','Chandigarh','Coimbatore','Bhubaneswar','Nagpur']
 assert.equal(new Set(cities.map(c=>districtStyle(c).shop)).size,cities.length)
})
test('showcase yields to construction, leaves a spare plot and batches geometry',()=>{
 const lots=Array.from({length:25},(_,k)=>({x:k%5*2.6,z:Math.floor(k/5)*2.6,k}))
 const buildings=[{t:'mkt',lvl:1},{t:'farm',lvl:2}]
 assert.deepEqual(projects(buildings,0),['market','dispatch'])
 for(let n=0;n<=25;n++){
  const occupied=new Set(lots.slice(0,n).map(p=>p.k))
  const plan=commonSpaces(lots,occupied,'Kochi',projects(buildings,0,true))
  assert.equal(plan.sites.some(s=>s.type==='showcase'),n<=23)
  assert.ok(plan.sites.every(s=>!occupied.has(s.lot.k)))
  const group=planting(T,plan)
  assert.ok(group.children.length<=2)
  if(group.children.length)assert.ok(Number.isFinite(new T.Box3().setFromObject(group).max.y))
 }
})

import {crowd,traffic,frameCost} from '../lib/client/crowds.ts'
test('phone crowd and traffic budgets preserve different roles and the desktop scene',()=>{
 const roles=['founder',...Array(26).fill('eng'),'support','ops','visitor','visitor']
 assert.equal(crowd(roles,false,false),roles)
 for(const slow of [false,true]){
  const roster=crowd(roles,true,slow)
  assert.equal(roster.length,slow?8:14)
  assert.deepEqual(new Set(roster),new Set(roles))
  assert.equal(traffic(27,true,slow),slow?7:12)
  assert.equal(traffic(5,true,slow),5)
 }
 assert.equal(traffic(27,false,true),27)
})
test('a tab switch does not downgrade quality, sustained slow frames do',()=>{
 assert.equal(frameCost(305,1,false),0)
 assert.equal(frameCost(305,3,true),0)
 assert.ok(frameCost(305,3,false)>21)
 assert.equal(frameCost(16,0,false),16)
})
