import test from 'node:test'
import assert from 'node:assert/strict'
import {brandInfo} from '../lib/engine/core.ts'
test('Willow HQ has a valid logo when the high bit of the hash is set',()=>{
 const b=brandInfo({name:'Sai',co:'Willow'})
 assert.ok(b.marks.includes(b.mark))
 assert.equal(b.sign,b.mark+' Willow')
})
test('saved marks and colours survive and invalid indices fall back',()=>{
 const co='Willow Foods Kochi'
 for(const brand of [{c:-1,e:-2},{c:500,e:900},{c:0,e:0},{c:1,e:4}]){
  const b=brandInfo({name:'A',co,brand})
  assert.ok(b.marks.includes(b.mark)&&b.colors.includes(b.color))
  assert.equal(b.sign,b.mark+' '+co)
  if(brand.e===4||brand.e===0){assert.equal(b.c,brand.c);assert.equal(b.e,brand.e)}
 }
})
