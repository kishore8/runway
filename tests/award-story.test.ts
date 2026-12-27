import test from 'node:test'
import assert from 'node:assert/strict'
import {addAward,awardBatch,chapters} from '../lib/client/award-story.ts'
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
test('growth steps from several months take the screen once, and a first payment is never overwritten',()=>{
 const c=(title:string,k='users',sub='Demo is growing')=>({k,title,sub})
 const q:any[]=[]
 assert.equal(addAward(q,null,c('100 customers!')),false)
 addAward(q,null,c('1,000 customers!'));addAward(q,null,c('₹1Cr a year','arr'))
 assert.deepEqual(q,[c('1,000 customers!','users','Demo is growing · ₹1Cr a year')])
 const on:any=c('100 customers!')
 assert.equal(addAward([],on,c('1,000 customers!')),true)
 assert.equal(on.title,'1,000 customers!')
 const paid:any=c('First payment · ₹99','users','Arun paid Demo'),next:any[]=[]
 assert.equal(addAward(next,paid,c('100 customers!')),false)
 assert.equal(next.length,1)
 assert.equal(paid.title,'First payment · ₹99')
 addAward(next,paid,c('Seed round closed','round','₹2Cr'))
 assert.equal(next.length,2)
})
