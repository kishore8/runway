import test from 'node:test'
import assert from 'node:assert/strict'
import * as B from '../lib/engine2/brain/index.ts'
import * as W from '../lib/engine2/brain/weights.v1.ts'
import {trainCohort,heldOut} from '../lib/engine2/train/cohort.ts'
import {launchTime,publicRun} from '../lib/engine2/train/launch.ts'
import {growthBenchmark} from '../lib/engine2/brain/benchmark.ts'

const created_at='2027-02-01T18:30:00+05:30', launch=Date.parse(created_at)
function row(i:number,won=i%2===0){
 return {game:'g-'+i,won,country:'in',created_at,...B.sampleOf({mi:24,hq:true,habits:{craft:i%2===0?.85:.15}},'media')}
}
test('public release cutoff excludes internal play, missing dates and old saves',()=>{
 assert.equal(launchTime('2027-02-01'),null)
 assert.equal(publicRun(launch-1,created_at),false)
 assert.equal(publicRun(launch,created_at),true)
 assert.equal(publicRun(undefined,created_at),false)
 assert.equal(publicRun(launch,undefined),false)
 assert.equal(trainCohort([row(1)],launch+1).games,0)
 assert.equal(trainCohort([{...row(1),created_at:undefined}],launch).games,0)
 assert.throws(()=>trainCohort([],NaN))
})
test('reject incompatible vectors, conflicts, protected event types and duplicate months',()=>{
 const r=row(2)
 const bad=[{...r,v:r.v.slice(0,29)},{...r,wv:99},{...r,kind:'money'},{...r,country:'uk'},null,{...r,v:r.v.map(()=>Infinity)}]
 const report=trainCohort([...bad,...Array(400).fill(r),row(1),row(1,true)],launch)
 assert.equal(report.games,1)
 assert.equal(report.skipped,bad.length)
 assert.equal(report.conflicts,1)
 assert.deepEqual(report.learned,{})
})
test('a candidate must generalise across games and simulations cannot publish weights',()=>{
 const rows=Array.from({length:600},(_,i)=>row(i))
 const fit=trainCohort(rows,launch)
 assert.ok(fit.learned.media.h_craft>0)
 assert.deepEqual(trainCohort([...rows,...rows].reverse(),launch),fit)
 assert.deepEqual(trainCohort(rows,'simulation').learned,{})
 assert.deepEqual(trainCohort(rows.map(r=>heldOut(r.game)?{...r,won:!r.won}:r),launch).learned,{})
 const old=B.useWeights({...W,LEARNED:fit.learned})
 try{
  const weight=(h_craft:number)=>B.learnedWeight('media',{h_craft})
  assert.equal(weight(.5),1)
  assert.ok(weight(.85)>1&&weight(.15)<1)
  assert.equal(weight(100),1.1)
  assert.equal(weight(-100),.9)
  assert.equal(B.learnedWeight('money',{}),1)
 }finally{B.useWeights(old)}
})
test('compare 12 months of growth at the correct ARR stage, with limited pitch influence',()=>{
 const base={phase:'hq',country:'in',sector:'saas',hist:Array(13).fill(100)}
 const read=(s=base)=>growthBenchmark(s,2400)
 assert.equal(read()?.d,-2)
 assert.equal(read({...base,hist:[100,...Array(12).fill(140)]})?.d,0)
 assert.equal(read({...base,hist:[50,...Array(12).fill(100)]})?.d,2)
 for(const [size,median] of [[.5,40],[1,25],[3,20],[5,19],[10,22],[25,20]]){
  assert.equal(growthBenchmark(base,1200/size)?.median,median)
 }
 for(const change of [{sector:'coffee'},{country:'us'},{listed:true},{phase:'garage'},{hist:[100]},{hist:Array(13).fill(0)}])
  assert.equal(read({...base,...change}),null)
})
