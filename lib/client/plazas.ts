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
export function commonSpaces(lots:Lot[],occupied:Set<number>,city:string){
 const style=districtStyle(city)
 const free=lots.filter(p=>!occupied.has(p.k))
 const outer=free.slice().sort((a,b)=>b.x+b.z-a.x-a.z||a.k-b.k)
 const stall=free.length>=5?outer[1]:null
 const gardens=free.filter(p=>p!==stall&&((p.k*37+city.length*5)%11<4))
 return {style,stall,gardens}
}

export function planting(T:any,plan:ReturnType<typeof commonSpaces>){
 const g=new T.Group(),blocks:number[][]=[],leaves:number[][]=[]
 for(const {x,z,k} of plan.gardens){
  const side=k%2?1:-1,tx=x+.49*side,tz=z-.36
  blocks.push([x,.245,z,2.18,.04,2.18,0xa8aca3],[x,.276,z,1.95,.04,1.95,0x8fada0],
   [x,.308,z,.36,.026,2.12,0xe7d2b9],[x,.31,z+.42,2.15,.026,.3,0xe7d2b9],
   [tx,.61,tz,.1,.66,.1,0x694839],[x-side*.57,.41,z-.28,.58,.15,.21,0x975838],
   [x-side*.57,.52,z-.38,.58,.19,.05,0xce8953])
  const shade=k%3===0?plan.style.bloom:0x397c73
  leaves.push([tx,1,tz,.51,.55,.5,shade],[tx-.19,1.18,tz+.06,.38,.44,.38,shade],
   [tx+.17,.98,tz+.14,.33,.32,.31,shade],[x-side*.68,.41,z+.77,.24,.19,.18,plan.style.bloom])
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
