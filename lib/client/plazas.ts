// Temporary common space. Plot ownership, hit testing and construction stay in the game.
const districts:Record<string,[string,number,number]>={
 Bengaluru:['FILTER COFFEE',0xf2a553,0xe888a3], Hyderabad:['IRANI CHAI',0x42b7c7,0xc994ed],
 Mumbai:['VADA PAV',0xf17851,0xf4b34c], Chennai:['KAAPI',0xc76841,0xffc96c],
 Pune:['MISAL',0xcf573b,0xc18acc],Kolkata:['CHA',0xbc3749,0xeb9e61],
 'Delhi NCR':['CHAAT',0x9f5162,0xffc868],Kochi:['TEA',0x409fb7,0xe87c76],
 London:['BAKERY',0xd34e51,0xaca268],'New York':['BAGELS',0xf5b638,0xd09555],
 Dubai:['KARAK',0x4aa6bc,0xe1b05c],Lagos:['SUYA',0xd86249,0xefa05c],
 'Marina Bay':['KOPI',0x55b5b3,0xd5766c]
}
export function districtStyle(city:string){
 const [shop,awning,bloom]=districts[city]||['CAFE',0x5c90c1,0xd98793]
 return {shop,awning,bloom}
}
export type Lot={x:number,z:number,k:number}
type Project='market'|'dispatch'|'club'
export function projects(buildings:{t:string,lvl:number}[],budget:number){
 const active=(type:string,min=1)=>buildings.some(b=>b.t===type&&b.lvl>=min)
 const out:Project[]=[]
 if(active('mkt')||budget>0)out.push('market')
 if(active('wh')||active('farm',2))out.push('dispatch')
 if(active('cafe')||active('gym')||active('acad'))out.push('club')
 return out
}
export function commonSpaces(lots:Lot[],occupied:Set<number>,city:string,active:Project[]=[]){
 const style=districtStyle(city)
 const free=lots.filter(p=>!occupied.has(p.k))
 const outer=free.slice().sort((a,b)=>b.x+b.z-a.x-a.z||a.k-b.k)
 const stall=free.length>=5?outer[1]:null
 const spaces=outer.filter(p=>p!==stall)
 const sites=active.slice(0,Math.min(active.length,Math.max(0,spaces.length-1))).map((type,i)=>({
  type,lot:spaces[Math.floor(i*spaces.length/active.length)]
 }))
 const gardens=free.filter(p=>p!==stall&&!sites.some(s=>s.lot===p)&&((p.k*37+city.length*5)%11<4))
 return {style,stall,gardens,sites}
}

export function planting(T:any,plan:ReturnType<typeof commonSpaces>){
 const g=new T.Group(),blocks:number[][]=[],leaves:number[][]=[]
 const pool=plan.gardens.find(lot=>lot.k%3===1)?.k
 for(const {x,z,k} of plan.gardens){
  // Alternate tree squares with a stepped reflecting pool and flower beds.
  if(k===pool){
   blocks.push([x,.255,z,2.18,.06,2.18,0xd3bc9c],[x,.32,z,1.55,.12,1.55,0x52687b],
    [x,.39,z,1.35,.04,1.35,0x4db5c6],[x,.5,z,.45,.24,.45,0xe7d7bf],
    [x,.65,z,.72,.08,.72,0x8dd7e2],[x,.81,z,.18,.27,.18,0xc2f3fd])
   for(const dx of [-.84,.84])for(const dz of [-.84,.84])
    leaves.push([x+dx,.42,z+dz,.24,.25,.24,plan.style.bloom])
   continue
  }
  const side=k%2?1:-1,tx=x+.49*side,tz=z-.36
  blocks.push([x,.245,z,2.18,.04,2.18,0xa8aca3],[x,.276,z,1.95,.04,1.95,0x8fada0],
   [x,.308,z,.36,.026,2.12,0xe7d2b9],[x,.31,z+.42,2.15,.026,.3,0xe7d2b9],
   [tx,.61,tz,.1,.66,.1,0x694839],[x-side*.57,.41,z-.28,.58,.15,.21,0x975838],
   [x-side*.57,.52,z-.38,.58,.19,.05,0xce8953])
  const shade=k%3===0?plan.style.bloom:0x397c73
  leaves.push([tx,1,tz,.51,.55,.5,shade],[tx-.19,1.18,tz+.06,.38,.44,.38,shade],
   [tx+.17,.98,tz+.14,.33,.32,.31,shade],[x-side*.68,.41,z+.77,.24,.19,.18,plan.style.bloom])
 }
 // Temporary street scenes share the same two mesh batches as the gardens.
 for(const {lot:{x,z},type} of plan.sites){
  const b=(dx:number,y:number,dz:number,w:number,h:number,d:number,c:number)=>blocks.push([x+dx,y,z+dz,w,h,d,c])
  const paint=plan.style.awning,cream=0xffedcb,ink=0x30445e
  b(0,.27,0,2.18,.07,2.18,type==='dispatch'?0x738795:0xd5c5b0)
  if(type==='market'){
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
