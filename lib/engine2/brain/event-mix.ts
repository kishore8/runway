// A timed crisis can be selected either from the timed pool or from all events.
export const timedChance=(pressure:boolean)=>pressure?.7:.45
export function eventWeight(base:number,event:{follow?:unknown;sec?:string},sector:string){
 return Math.max(.1,base)*(event.follow?5:1)*(event.sec&&event.sec===sector?2:1)
}
export function eventMix(rows:{kind:string;weight:number;timed:boolean}[],pressure:boolean){
 const total=rows.reduce((n,r)=>n+r.weight,0)
 const timed=rows.reduce((n,r)=>n+(r.timed?r.weight:0),0)
 const chance=timed?timedChance(pressure):0
 const odds:Record<string,number>=Object.create(null)
 for(const r of rows){
  const share=(1-chance)*r.weight/total+(r.timed&&timed?chance*r.weight/timed:0)
  odds[r.kind]=(odds[r.kind]||0)+share
 }
 return odds
}
