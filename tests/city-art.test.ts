import { test } from 'node:test'
import assert from 'node:assert/strict'
import { cityArt } from '../lib/client/city-art.ts'

test('illustrated city remains stable across game ticks and never injects player text',()=>{
 for(const name of ['Bengaluru','London','Mumbai','Hyderabad','Dubai','Marina Bay','Lagos','New York','<script>']){
  for(const lighting of [0,1,2]){
   const svg=cityArt(name,lighting,2)
   assert.equal(svg,cityArt(name,lighting,2))
   assert.doesNotMatch(svg,/NaN|Infinity|undefined|<script>/)
   assert.match(svg,/^<svg/)
   assert.match(svg,/<\/svg>$/)
  }
 }
})

test('lighting, city, HQ upgrades and closed offices change the skyline',()=>{
 const dusk=cityArt('Bengaluru',1,2)
 assert.notEqual(dusk,cityArt('Bengaluru',2,2))
 assert.notEqual(dusk,cityArt('Hyderabad',1,2))
 assert.notEqual(dusk,cityArt('Bengaluru',1,3))
 assert.notEqual(dusk,cityArt('Bengaluru',1,2,true))
})
