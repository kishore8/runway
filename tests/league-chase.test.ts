import test from 'node:test'
import assert from 'node:assert/strict'
import {chase} from '../lib/client/league-chase.ts'
const me={me:true,name:'A',week:.05,seasonGrowth:.3}
const b={name:'B',key:'b',week:.12,seasonGrowth:.19}
const c={name:'C',key:'c',week:.05,seasonGrowth:.01}
test('week and season use different metrics and respect a chosen rival',()=>{
 assert.equal(chase([b,me,c],false)?.label,'Behind by 7 percentage points')
 assert.equal(chase([me,b,c],true)?.label,'Ahead by 11 percentage points')
 assert.equal(chase([b,me,c],false,'c')?.label,'Tied on growth')
 assert.equal(chase([me,c,b],true,'b')?.key,'b')
})
test('unranked and solo founders have no invented scores',()=>{
 assert.equal(chase([me],false),null)
 assert.equal(chase([b,c],false),null)
 assert.equal(chase([me,{...b,week:null}],false),null)
 assert.equal(chase([b,me],false,'elsewhere')?.pinned,false)
})
