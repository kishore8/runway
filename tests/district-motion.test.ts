import {test} from 'node:test'
import assert from 'node:assert/strict'
import {districtRain,workProgress,deliveryPace} from '../lib/client/district-motion.ts'
import {expression,expressionArt} from '../lib/client/cast-motion.ts'

test('seasonal art follows local simulation months and respects selected skins',()=>{
 assert.equal(districtRain('Bengaluru',18,'classic'),true)
 assert.equal(districtRain('Chennai',6,'classic'),false)
 assert.equal(districtRain('Bengaluru',6,'neon'),false)
 assert.equal(districtRain('Dubai',0,'monsoon'),true)
})
test('site progress stays bounded when timers are shortened or finish offline',()=>{
 assert.deepEqual([0,50,75,100,110].map(n=>workProgress(n,100,50)),[0,0,.5,1,1])
})
test('delivery riders stop without sales and speed up within a cap',()=>{
 assert.equal(deliveryPace(0),0)
 assert.ok(deliveryPace(500)>deliveryPace(50))
 assert.equal(deliveryPace(1e12),1.55)
})
test('character reactions never embed story text or ids as markup',()=>{
 assert.equal(expression('rohan','Are you worried?'),'concern')
 assert.equal(expression('meera','How much?'),'ask')
 assert.equal(expression('kabir','Congratulations!'),'smile')
 assert.ok(!expressionArt('<script>','<script>').includes('script'))
})
