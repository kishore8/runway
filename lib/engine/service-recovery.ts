// The service record belongs to the company. Health and staffing come from the live engine.
export type Service = {
  misses?:number
  closed?:number
  shift?:{month:number;plot:number;who?:string;name?:string;paid:boolean;fee:number}
  outcome?:{month:number;name?:string;line:string;recovered:boolean}
}
export function pressure(record?:Service){
  const months=Math.min(3,Math.max(0,(record?.misses||0)-1))
  return {extraChurn:months*6,bookDiscount:months*5}
}
export function lift(record:Service|undefined,month:number){
  return record?.shift?.month===month?18:0
}
export function coverage(s:any,health:number,plotCount:number,revenue:number){
  if(!s.clim||s.phase!=='hq'||health>=60||s.service?.shift?.month===s.mi)return null
  const sites=s.b.filter((b:any)=>b.lvl>0&&b.i<plotCount)
  const site=['hub','wh','farm','hq'].map(t=>sites.find((b:any)=>b.t===t)).find(Boolean)
  if(!site)return null
  const people=(s.ppl||[]).filter((p:any)=>!p.gone&&p.role!=='cofounder')
  const ready=(p:any)=>p.trust>=55&&(p.restUntil??0)<=s.mi
  const score=(p:any)=>(ready(p)?8:0)+(p.career?.stage==='lead'?4:0)+(['sup','ops'].includes(p.role)?2:0)+(p.id===s.firstHireId?1:0)
  const person=people.sort((a:any,b:any)=>score(b)-score(a))[0]
  const fee=Math.min(1e9,Math.max(5000,Math.round(revenue*.04/100)*100))
  return {plot:site.i,site:site.t,fee,who:person?.id,name:person?.n,canAsk:!!person&&ready(person),
    health,after:Math.min(100,health+18),month:s.mi}
}
export function closeService(s:any,health:number){
  const record:Service=s.service||{}
  if(record.closed===s.mi)return
  const recovered=health>=60
  if(recovered&&!s.service)return
  s.service=record
  record.closed=s.mi
  record.misses=recovered?Math.max(0,(record.misses||0)-2):Math.min(4,(record.misses||0)+1)
  const shift=record.shift
  if(!shift||shift.month!==s.mi)return
  const person=shift.who&&(s.ppl||[]).find((p:any)=>p.id===shift.who&&!p.gone)
  const line=person?(shift.paid?
    recovered?'The backup arrived before the queue got away from us. I got home for dinner.':'The extra hands helped. Tomorrow we still need more capacity.':
    recovered?'We caught up. I missed dinner again. Please put someone else on the next shift.':'I stayed late and we still fell behind. We need a bigger team.'):
    recovered?'Service recovered before the month closed.':'The extra shift ended with service still under pressure.'
  record.outcome={month:s.mi,name:person?.n,line,recovered}
  return record.outcome
}

// After three weak closes, a healthy close clears enough backlog for a handover.
// A buyer prices the extra work into a new bid. Signed quotes stay fixed.
export const backlog = (record?: Service) => (record?.misses || 0) >= 3
export function buyerMultiple(profitable:boolean, record?:Service){
  if(backlog(record)) return profitable ? .6 : .2
  return profitable ? 1.75 : .6
}
