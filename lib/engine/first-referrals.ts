// A referral is earned by serving customers over several closes, not by waiting out a timer.
const chapters=[
 {title:'The first introduction',cities:1,months:2,health:60,pct:2},
 {title:'Across city lines',cities:2,months:3,health:70,pct:3},
 {title:'Word travels',cities:3,months:4,health:80,pct:4},
]
type Project={
 stage:number; good:number; owner?:string; name?:string; last?:number
 target?:number; total:number; note?:string
}
export function plan(s:any,health:number,capacity:number){
 if(!s.clim||s.phase!=='hq'||!s.firstOrder?.buyer)return null
 const r:Project=s.referrals||{stage:0,good:0,total:0}
 const chapter=chapters[r.stage]
 const buyer=s.firstOrder.buyer
 if(!chapter)return {done:true as const,buyer,total:r.total,note:r.note,stage:r.stage}
 const team=(s.ppl||[]).filter((p:any)=>!p.gone&&p.role!=='cofounder')
 const first=team.find((p:any)=>p.id===s.firstHireId)
 const lead=first?.trust>=55?first:team.find((p:any)=>p.career?.stage==='lead'&&p.trust>=55)||first
 const cities=s.cities.length
 // The same quote survives live sales between opening the sheet and committing.
 const baseline=s.fin?.months?.at(-1)?.users??s.users
 const target=r.target??Math.min(1e9,Math.max(1,Math.round(baseline*chapter.pct/100)))
 const free=Math.max(0,Math.floor(capacity-s.users))
 const active=!!r.owner
 const ready=cities>=chapter.cities
 const reason=!ready?'Open another city':health<chapter.health?'Improve service':free<target?'Make room for referrals':''
 return {done:false as const,...chapter,minHealth:chapter.health,buyer,stage:r.stage,good:r.good,total:r.total,
  owner:r.owner,name:r.name,active,ready,reason,free,target,health,note:r.note,
  lead:lead?{id:lead.id,name:lead.n,trust:lead.trust??50}:undefined}
}
export function assign(s:any,q:ReturnType<typeof plan>,owner:string){
 if(!q||q.done||q.active||!q.ready)return false
 if(owner==='founder'){
  if(s.morale<=5)return false
  s.morale-=5
 }else if(!q.lead||owner!==q.lead.id||q.lead.trust<55)return false
 const r:Project=s.referrals||(s.referrals={stage:0,total:0,good:0})
 r.target=q.target
 r.owner=owner
 r.name=owner==='founder'?s.name:q.lead!.name
 r.note=undefined
 return true
}
export function handover(s:any,p:any){
 const r:Project=s.referrals
 if(!r?.owner||r.owner!==p.id)return
 delete r.owner
 delete r.name
 r.good=Math.max(0,r.good-1)
 r.note=`${p.n} left. ${s.firstOrder.buyer} needs a new contact. ${r.good} good ${r.good===1?'month carries':'months carry'} over.`
 return r.note
}
export function settle(s:any,health:number,capacity:number){
 const r:Project=s.referrals
 if(!r?.owner||r.last===s.mi)return
 const q=plan(s,health,capacity)
 if(!q||q.done)return
 r.last=s.mi
 const lead=r.owner==='founder'?null:(s.ppl||[]).find((p:any)=>p.id===r.owner&&!p.gone)
 if(!lead&&r.owner!=='founder'){
  handover(s,{id:r.owner,n:r.name})
  return
 }
 if(q.reason){
  r.note=q.reason+'. '+q.buyer+' is waiting. Your progress is safe.'
  return
 }
 r.good++
 if(r.good<q.months){
  r.note=`${q.buyer} checked in. ${q.months-r.good} more good ${q.months-r.good===1?'month':'months'} to go.`
  return
 }
 const name=r.name
 const line=lead?
  `I got a call from ${q.buyer}. They sent ${q.target} new customers and asked for me by name.`:
  `${q.buyer} sent us ${q.target} new customers. I still have that first receipt.`
 s.users+=q.target
 r.total+=q.target
 r.stage++
 r.good=0
 delete r.target
 delete r.owner
 delete r.name
 r.note=`${name} brought in ${q.target} customers through ${q.buyer}.`
 if(lead){
  lead.xp=(lead.xp||0)+2
  lead.trust=Math.min(100,(lead.trust??50)+5)
 }
 return {stage:r.stage,title:q.title,line,name,lead,users:q.target}
}
