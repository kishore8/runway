import {YARDS,emptyDesk,yard,type Yard} from './trade-ground.ts'
import {front,type Busy} from './busy-campus.ts'
// Temporary common space. Plot ownership, hit testing and construction stay in the game.
const districts:Record<string,[string,number,number]>={
 Bengaluru:['FILTER COFFEE',0xf2a553,0xe888a3], Hyderabad:['IRANI CHAI',0x42b7c7,0xc994ed],
 Mumbai:['VADA PAV',0xf17851,0xf4b34c], Chennai:['KAAPI',0xc76841,0xffc96c],
 Pune:['MISAL',0xcf573b,0xc18acc],Kolkata:['CHA',0xbc3749,0xeb9e61],
 'Delhi NCR':['CHAAT',0x9f5162,0xffc868],Kochi:['TEA',0x409fb7,0xe87c76],
 Ahmedabad:['DHOKLA',0xf3ac35,0xd8777f],Jaipur:['KACHORI',0xe46a72,0xffc078],
 Lucknow:['KULFI',0x9c79d1,0xf0bd6b],Indore:['POHA',0xdb8339,0xf494a8],
 Chandigarh:['LASSI',0x497dbb,0xfac66c],Coimbatore:['KAALAN',0xc9784d,0xe999b4],
 Bhubaneswar:['DAHI BARA',0xc4523b,0xf5b077],Nagpur:['ORANGE JUICE',0xf09237,0xf5ca71],
 London:['BAKERY',0xd34e51,0xaca268],'New York':['BAGELS',0xf5b638,0xd09555],
 Dubai:['KARAK',0x4aa6bc,0xe1b05c],Lagos:['SUYA',0xd86249,0xefa05c],
 'Marina Bay':['KOPI',0x55b5b3,0xd5766c]
}
export function districtStyle(city:string){
 const [shop,awning,bloom]=districts[city]||['CAFE',0x5c90c1,0xd98793]
 return {shop,awning,bloom}
}
export type Lot={x:number,z:number,k:number}
type Project='showcase'|'market'|'dispatch'|'club'
export function projects(buildings:{t:string,lvl:number}[],budget:number,showcase=false){
 const active=(type:string,min=1)=>buildings.some(b=>b.t===type&&b.lvl>=min)
 const out:Project[]=[]
 if(showcase)out.push('showcase')
 else if(active('mkt')||budget>0)out.push('market')
 if(active('wh')||active('farm',2))out.push('dispatch')
 if(active('cafe')||active('gym')||active('acad'))out.push('club')
 return out
}
/** `sector`: the industry, whose own ground is nearest headquarters (trade-ground.ts). `desks`: where somebody left and nobody came. */
export function commonSpaces(lots:Lot[],occupied:Set<number>,city:string,active:Project[]=[],sector='',desks:{x:number,z:number}[]=[]){
 const style=districtStyle(city)
 const free=lots.filter(p=>!occupied.has(p.k))
 const outer=free.slice().sort((a,b)=>b.x+b.z-a.x-a.z||a.k-b.k)
 const stall=free.length>=5?outer[1]:null
 const spaces=outer.filter(p=>p!==stall)
 const sites=active.slice(0,Math.min(active.length,Math.max(0,spaces.length-1))).map((type,i)=>({
  type,lot:spaces[Math.floor(i*spaces.length/active.length)]
 }))
 // Assign a layout before removing occupied lots. Construction must not reshuffle nearby parks.
 const seed=Array.from(city).reduce((a,c)=>(31*a+c.charCodeAt(0))>>>0,17)
 const own:Yard[]=YARDS[sector]||[]
 const styles=['pool','pergola','court','orchard','stage','chess','sculpture','cafe','beds','reading']
 const layout=new Map(lots.filter(p=>(p.k*37+city.length*5)%11<4)
  .sort((a,b)=>Math.hypot(a.x,a.z)-Math.hypot(b.x,b.z)||a.k-b.k)
  .map((p,i)=>[p.k,i<styles.length?styles[(i+seed%styles.length)%styles.length]:'grove-'+p.k]))
 // Each yard of the trade has plots of its own to choose from, nearest headquarters first, and takes the first one still
 // open. Building on one moves that yard and no other.
 const near=lots.slice().sort((a,b)=>Math.hypot(a.x,a.z)-Math.hypot(b.x,b.z)||a.k-b.k)
 own.forEach((kind,i)=>{
  const at=near.find((p,n)=>n%own.length===i&&!occupied.has(p.k)&&p!==stall&&!sites.some(s=>s.lot===p))
  if(at)layout.set(at.k,'yard-'+kind)
 })
 const gardens=free.filter(p=>p!==stall&&!sites.some(s=>s.lot===p)&&layout.has(p.k))
 return {style,stall,gardens,sites,layout,desks}
}

/** `outside`: what stands in front of each building (busy-campus.ts), with the middle of its plot. */
export function planting(T:any,plan:ReturnType<typeof commonSpaces>,outside:(Busy&{x:number,z:number})[]=[]){
 const g=new T.Group(),blocks:number[][]=[],leaves:number[][]=[]
 const {awning,bloom}=plan.style,wood=0xb6784c,ink=0x334962,stone=0xe6ceb1
 for(const {x,z,k} of plan.gardens){
  const kind=plan.layout.get(k)
  const b=(dx:number,y:number,dz:number,w:number,h:number,d:number,c:number)=>blocks.push([x+dx,y,z+dz,w,h,d,c])
  const tree=(u:number,v:number,h:number,c:number)=>{
   b(u,.3+h*.34,v,.09,h*.68,.09,wood)
   leaves.push([x+u,.29+h*.78,z+v,h*.38,h*.42,h*.38,c],
    [x+u-.12,.29+h*.98,z+v+.08,h*.23,h*.29,h*.22,c])
  }
  if(kind?.startsWith('yard-')){
   yard(kind.slice(5) as Yard,b,(u,y,v,w,h,d,c)=>leaves.push([x+u,y,z+v,w,h,d,c]),awning,bloom)
   continue
  }
  // Beyond the ten feature plots, vary the canopy, path, colour and seating by parcel.
  if(kind?.startsWith('grove-')){
   let seed=Math.imul(k+7,bloom)|0
   const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
   const paint=[0x8dab95,0xb4bea1,0x8ca69d,0x9fb4a0][Math.floor(random()*4)]
   const n=1+Math.floor(random()*3),a=random()*Math.PI*2
   b(0,.26,0,2.08,.055,2.08,paint)
   for(let i=0;i<n;i++){
    const angle=a+i*2*Math.PI/n,r=.31+.32*random()
    tree(Math.sin(angle)*r,Math.cos(angle)*r,.55+random()*.73,[bloom,0x387872,0x47615a,0x62886f][Math.floor(random()*4)])
   }
   if(n===1){
    for(let i=-2;i<=2;i++)b(i*.4,.31,.7-.14*Math.cos(i),.32,.035,.26,stone)
   }else if(n===2){
    b(.74,.42,0,.23,.24,.84,wood)
    b(.85,.58,0,.06,.23,.84,wood)
   }
   continue
  }
  if(kind==='pool'){
   blocks.push([x,.255,z,2.18,.06,2.18,0xd3bc9c],[x,.32,z,1.55,.12,1.55,0x52687b],
    [x,.39,z,1.35,.04,1.35,0x4db5c6],[x,.5,z,.45,.24,.45,0xe7d7bf],
    [x,.65,z,.72,.08,.72,0x8dd7e2],[x,.81,z,.18,.27,.18,0xc2f3fd])
   for(const dx of [-.84,.84])for(const dz of [-.84,.84])
    leaves.push([x+dx,.42,z+dz,.24,.25,.24,plan.style.bloom])
   continue
  }
  b(0,.26,0,2.14,.06,2.14,kind==='orchard'||kind==='beds'?0x85a999:0xd1bfa9)
  if(kind==='pergola'){
   for(const u of [-.76,.76])for(const v of [-.56,.56])b(u,.85,v,.09,1.14,.09,wood)
   for(let i=-3;i<=3;i++)b(i*.28,1.45,0,.18,.09,1.51,wood)
   b(0,.51,.29,1.27,.28,.38,ink)
   tree(.72,.72,.62,bloom)
  }else if(kind==='court'){
   b(0,.31,0,1.9,.035,1.96,0xbb674c)
   b(0,.34,-.52,.86,.025,.85,0x557493)
   b(0,.86,-.9,.065,1.12,.065,ink)
   b(0,1.42,-.88,.76,.48,.07,0xf7ecdb)
   b(0,1.29,-.67,.32,.05,.37,0xe46733)
   for(const u of [-.45,.45])b(u,.355,-.5,.03,.018,.9,stone)
   leaves.push([x+.54,.45,z+.45,.14,.14,.14,0xee843e])
  }else if(kind==='orchard'){
   for(let i=0;i<5;i++)tree(Math.sin(i*2.4)*.62,Math.cos(i*2.4)*.62,.58+.14*i,[bloom,0x25635d,0x56837a,0x364e50,bloom][i])
  }else if(kind==='stage'){
   for(let i=0;i<3;i++)b(0,.37+i*.09,-.08-i*.34,1.36+i*.28,.15+i*.18,.31,wood)
   b(0,.37,.65,1.22,.15,.52,ink)
   for(const u of [-.75,.75])b(u,.48,.65,.22,.38,.26,ink)
  }else if(kind==='chess'){
   for(let u=0;u<4;u++)for(let v=0;v<4;v++)b((u-1.5)*.42,.32,(v-1.5)*.42,.42,.05,.42,(u+v)%2?ink:0xffedd2)
   for(const [u,v,c] of [[.21,.63,ink],[-.63,-.21,stone],[.21,-.63,stone]]){
    b(u,.52,v,.14,.37,.14,c)
    leaves.push([x+u,.73,z+v,.14,.14,.14,c])
   }
  }else if(kind==='sculpture'){
   b(0,.43,0,.98,.28,.98,ink)
   for(let i=0;i<6;i++)b(Math.sin(i*1.3)*.22,.64+i*.16,Math.cos(i*1.3)*.22,.48,.16,.48,i%2?awning:0xf6c27c)
   tree(-.73,.71,.56,0x447971)
  }else if(kind==='cafe'){
   for(const u of [-.5,.5]){
    b(u,.74,0,.05,.9,.05,ink)
    b(u,.62,0,.57,.08,.48,wood)
    leaves.push([x+u,1.21,z,.54,.2,.54,u<0?awning:0xf8d999])
    for(const v of [-.46,.46])b(u,.43,v,.27,.28,.27,ink)
   }
  }else if(kind==='beds'){
   for(let i=-1;i<=1;i++){
    b(.62*i,.38,0,.46,.16,1.68,wood)
    for(let j=-2;j<=2;j++)leaves.push([x+.62*i,.54,z+j*.32,.21,.18,.19,i===0?bloom:0x3e785c])
   }
  }else{
   tree(-.52,-.44,1.27,bloom)
   b(.36,.53,.4,1.1,.17,.38,wood)
   b(.36,.67,.57,1.1,.32,.06,wood)
   b(.62,.76,-.53,.48,.92,.27,ink)
   for(let i=-1;i<=1;i++)b(.62+i*.11,.94,-.37,.08,.29,.055,i===0?awning:stone)
  }
 }
 // Temporary street scenes share the same two mesh batches as the gardens.
 for(const {lot:{x,z},type} of plan.sites){
  const b=(dx:number,y:number,dz:number,w:number,h:number,d:number,c:number)=>blocks.push([x+dx,y,z+dz,w,h,d,c])
  const paint=plan.style.awning,cream=0xffedcb,ink=0x30445e
  b(0,.27,0,2.18,.07,2.18,type==='dispatch'?0x738795:0xd5c5b0)
  if(type==='showcase'){
   // A temporary stage, built into the existing instanced batch.
   b(0,.41,-.22,2,.22,1.3,ink)
   b(0,.38,.55,1.24,.12,.27,paint)
   b(0,1.12,-.81,1.87,1.2,.08,ink)
   for(const side of [-1,1]){
    b(side*.95,1.08,.32,.08,1.45,.08,paint)
    b(side*.8,.72,.15,.24,.4,.25,ink)
    b(side*.8,.72,.29,.14,.14,.04,cream)
   }
   for(let i=-5;i<=5;i++){
    b(.18*i,1.82,-.23,.18,.09,1.34,i%2?paint:cream)
    b(.18*i,1.69,.4,.08,.1,.08,0xffba36)
    b(.145*i,.85,-.72,.085,.3+Math.sin(i*1.45)*.24,.04,paint)
   }
  }else if(type==='market'){
   for(const side of [-1,1]){
    b(.8*side,.91,-.25,.075,1.25,.075,ink)
    b(.8*side,1.76,-.25,.06,.58,.06,ink)
    b(.8*side-.17,1.88,-.25,.32,.22,.04,paint)
   }
   b(0,1.52,-.2,1.97,.14,1.08,ink)
   b(0,1.61,-.2,1.76,.05,.88,paint)
   b(0,1.67,-.2,1.22,.07,.58,ink)
   for(let i=-1;i<=1;i++)b(i*.29,1.73,-.2,.15,.05,.2+i*.1,cream)
   b(0,.58,.09,1.55,.53,.42,ink)
   for(let i=-2;i<=2;i++)b(i*.25,.94,.09,.18,.21,.22,i%2?cream:paint)
  }else if(type==='dispatch'){
   b(-.34,.72,-.06,.87,.68,1.05,cream)
   b(-.34,.66,.67,.88,.54,.46,paint)
   b(-.34,.84,.91,.76,.18,.04,ink)
   for(const dx of [-.78,.1])for(const dz of [-.38,.64])b(dx,.45,dz,.13,.28,.3,ink)
   for(let i=0;i<3;i++){
    b(.64,.5,-.6+i*.43,.54,.38,.38,0xd89454)
    b(.64,.695,-.6+i*.43,.08,.022,.39,cream)
   }
   b(.64,.88,-.6,.46,.37,.37,0xf3bd74)
  }else{
   b(0,.33,0,1.93,.08,1.95,0x547591)
   for(const dx of [-.58,.58]){
    b(dx,.66,0,.09,.62,.1,ink)
    b(dx,.94,0,.97,.08,1.17,0x4097a5)
    b(dx,.987,0,.98,.025,.033,cream)
   }
   b(0,1.04,0,.04,.2,1.2,cream)
   for(const dz of [-.85,.85])b(0,.5,dz,1.45,.29,.18,paint)
  }
 }
 for(const o of outside)front((u,y,v,w,h,d,c)=>blocks.push([o.x+u,y,o.z+v,w,h,d,c]),o)
 for(const {x,z} of plan.desks)emptyDesk((u,y,v,w,h,d,c)=>blocks.push([x+u,y,z+v,w,h,d,c]),(u,y,v,w,h,d,c)=>leaves.push([x+u,y,z+v,w,h,d,c]))
 for(const parts of [blocks,leaves]){
  if(!parts.length)continue
  const geo=parts===blocks?new T.BoxGeometry():new T.IcosahedronGeometry(1,0)
  const batch=new T.InstancedMesh(geo,new T.MeshStandardMaterial({roughness:.9}),parts.length)
  const matrix=new T.Matrix4()
  parts.forEach(([x,y,z,w,h,d,color],i)=>{
   batch.setMatrixAt(i,matrix.makeScale(w,h,d).setPosition(x,y,z))
   batch.setColorAt(i,new T.Color(color))
  })
  batch.castShadow=true;batch.receiveShadow=true;g.add(batch)
 }
 return g
}
