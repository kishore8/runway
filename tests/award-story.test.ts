import test from 'node:test'
import assert from 'node:assert/strict'
import {awardBatch,chapters} from '../lib/client/award-story.ts'
const a={t:'celebrate',k:'users',title:'100',sub:'Demo is growing'}
test('group the biggest thresholds without losing receipts, deals or other events',()=>{
 const sale={...a,title:'First payment',sub:'Asha paid'},deal={...a,k:'acq'},sound={t:'snd'}
 const got=awardBatch([sale,a,sound,{...a,title:'1000'},deal,{...a,k:'arr',title:'1 crore'}])
 assert.deepEqual(got,[sale,{...a,title:'1000',sub:'1 crore'},sound,deal])
 assert.deepEqual(awardBatch([a]),[a])
})
test('only name the actual first employee, with a fallback for older companies',()=>{
 const s={co:'Demo',city:'Pune',mi:2}
 assert.deepEqual(chapters(s),['Pune','Demo · Month 3'])
 assert.deepEqual(chapters({...s,firstOrder:{buyer:'Ravi'},firstHireId:'a',ppl:[{id:'a',n:'Tara'}]}),['First sale · Ravi','First hire · Tara','Demo · Month 3'])
})
