import {play} from './sim.ts'
import * as E from '../lib/engine/core.ts'
// Diagnostic only. A pending state is not proof that a human saw a popup.
const styles=['diligent','lazy','risky'] as const
for(const [i,sector] of E.SECTORS.filter((s:any)=>!s.hidden).entries()){
 let last='',prompts=0,repeat=0,results=0,choices=0,hireBeforeRival=false
 const titles=new Set()
 const r:any=play(5100+i,styles[i%3],sector.id,E.CITIES[i%6],2026,'in',undefined,{site:i%3,hire:i%2,maxMi:20,onStep:(s:any)=>{
  const m=s.pending,k=m?.k||''
  if(s.firstHireId&&!s.flags?.rivalMet)hireBeforeRival=true
  const title=m?.e?.title||m?.title||''
  const id=k+'|'+title
  if(last!==id&&k){
    prompts++
    if(k==='evout')results++
    if(k==='event'){choices++;if(titles.has(title))repeat++;titles.add(title)}
  }
  last=id
 }})
 console.log(JSON.stringify({sector:sector.id,style:r.style,months:r.gameMonths,order:!!r.state.firstOrder,hireBeforeRival,rival:!!r.state.flags.rivalMet,offer:!!r.state.flags.angelMet,campus:!!r.ms.campus,prompts,results,choices,repeat,errors:r.errors,stuck:r.stuckAt}))
}
