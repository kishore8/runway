import { test } from 'node:test'
import assert from 'node:assert/strict'
import { founderMood, pose, portraitFrame } from '../lib/client/character.ts'

test('the result pose remains readable without any animation', () => {
  for (const [flag, yes, no] of [['team',0,0],['cofounder',1,0],['declined',0,1]] as const) {
    const f = pose(1,founderMood(flag))
    assert.deepEqual([f.joined.opacity,f.solo.opacity,f.blink.opacity],[yes,no,0])
  }
  assert.equal(pose(1.41,'waiting').blink.opacity,1)
})
test('Priya stays visible across desktop and phone crops', () => {
  for (const [w,h] of [[320,640],[390,844],[740,360],[800,1000],[1440,800],[1920,600]]) {
    const f = portraitFrame(w,h,w<=760)
    for (const [x,y] of [[1058,272],[1232,406]]) {
      const px = f.left + x*f.width/1672, py = f.top+y*f.height/941
      assert.ok(px>w*.45 && px<w && py>0 && py<h*.56)
    }
  }
})
