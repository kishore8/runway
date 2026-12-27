import test from 'node:test';
import assert from 'node:assert/strict';
import { facility, siteName } from '../lib/client/facilities.ts';
import { buildingIcon } from '../lib/client/building-icon.ts';

for(const sector of ['gaming','insure','deeptech','aiglobal']){
 test(sector+' has five distinct stages with props inside the plot',()=>{
  const names=new Set<string>(),icons=new Set<string>();
  for(let level=1;level<=5;level++){
   names.add(siteName(sector,level));
   const icon=buildingIcon({t:'farm',sector,lvl:level,a:0x123456,dk:0x112233});
   assert.doesNotMatch(icon,/NaN|undefined/);
   icons.add(icon);
   const group={add(){},userData:{roof:0}};
   const part=()=>({userData:{},position:{set(){}},rotateY(){return this;}});
   function box(w:number,h:number,d:number,color:number,x:number,y:number,z:number){
    assert.ok(Math.abs(x)+w/2<=1.075 && Math.abs(z)+d/2<=1.075 && y-h/2>=0.09);
    return part();
   }
   const cyl=(a:number,b:number,h:number,c:number,x:number,y:number,z:number)=>box(2*Math.max(a,b),h,2*Math.max(a,b),c,x,y,z);
   assert.ok(facility(group,sector,level,{box,cyl,signBoard:part}));
   assert.ok(group.userData.roof>0);
  }
  assert.equal(names.size,5);
  assert.equal(icons.size,5);
 });
}
test('custom quick commerce dispatch hub still takes precedence',()=>{
 assert.equal(facility({},'qcom',2,{}),false);
 assert.equal(siteName('qcom',2),'');
});
