import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {facility,siteName} from '../lib/client/facilities.ts'

function box(w:number,h:number,d:number,c:number,x=0,y=0,z=0){
 const m=new T.Mesh(new T.BoxGeometry(w,h,d))
 m.position.set(x,y,z)
 return m
}
function cyl(a:number,b:number,h:number,c:number,x:number,y:number,z:number){
 const m=new T.Mesh(new T.CylinderGeometry(a,b,h))
 m.position.set(x,y,z)
 return m
}
const kit={T,box,cyl,signBoard:()=>new T.Group(),scooter:()=>new T.Group()}
for(const sector of ['chips','food','upi','edtech','saas'])test(sector+' has five distinct facilities that fit the plot',()=>{
 const names=new Set(),layouts=new Set()
 for(let l=1;l<=5;l++){
  const g=new T.Group()
  assert.equal(facility(g,sector,l,kit),true)
  const {min,max}=new T.Box3().setFromObject(g)
  assert.ok(Math.max(-min.x,-min.z,max.x,max.z)<=1.15,JSON.stringify({l,min,max}))
  names.add(siteName(sector,l))
  layouts.add(JSON.stringify(g.children.map(x=>x.position)))
 }
 assert.equal(names.size,5)
 assert.equal(layouts.size,5)
})
