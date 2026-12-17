import { test } from 'node:test'
import assert from 'node:assert/strict'
import { listingRecord } from '../lib/engine/core.ts'

const year = Array.from({length:12},(_,i)=>({rev:100,net:i<3?0:16}))

test('IPO checks require a full year, nine profitable months and 12% margin',()=>{
  assert.equal(listingRecord().margin,null)
  assert.equal(listingRecord(year.slice(1)).ready,false)
  assert.equal(listingRecord(year).ready,true)
  assert.equal(listingRecord(year.map(x=>({...x,rev:0}))).ready,false)
  assert.equal(listingRecord(year.map(x=>({...x,rev:100.01}))).ready,false)
  assert.equal(listingRecord(year.map((x,i)=>({...x,net:i<4?0:30}))).ready,false)
})

test('the latest three months must all be profitable, ignoring one-off charges',()=>{
  const hit=[...year.slice(0,-1),{net:-84,oneoff:-100,rev:100}]
  assert.equal(listingRecord(hit).ready,true)
  const recentLoss=[...year.slice(1),year[0]]
  assert.equal(listingRecord(recentLoss).profitable,9)
  assert.equal(listingRecord(recentLoss).ready,false)
  assert.deepEqual(listingRecord([{rev:100,net:-100},...year]),listingRecord(year))
})
