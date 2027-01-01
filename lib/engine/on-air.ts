// All choices and deadlines live on the company. No browser clock or random roll.
const shows = {
  qcom: ['The Kirana Hour', 'deliver groceries in ten minutes', 'ops', 'dispatchers', 'orders'],
  food: ['Tiffin Diaries', 'get hot lunches to desks by one', 'ops', 'delivery coordinators', 'lunch orders'],
  saas: ['The GST Desk', 'move a company’s books overnight', 'eng', 'engineers', 'migrations'],
  upi: ['Chai with Merchants', 'resolve failed payments in a day', 'sup', 'support agents', 'merchant cases'],
  edtech: ['After Tuition', 'give every student individual feedback', 'sup', 'support agents', 'students']
} as const

const slots=(s:any,capacity:number)=>Math.max(0,Math.floor(capacity-s.users))
/* Two different limits: room for more customers, and how many the team can take on. The card used to give only the
   first ("12,075 free slots"), and the promise was then settled on the second (27 of 129). */
const limits=(s:any,capacity:number,p:any,unit:string)=>{
  const r=airReadiness({...s,broadcast:{...p,stage:'booked'}},capacity)!
  return `There is room for ${r.free.toLocaleString('en-IN')} more customers, and the team as it stands can take on ${r.team.toLocaleString('en-IN')} ${unit} from the show`
}
const facilities:Record<string,string>={qcom:'farm',food:'wh',upi:'shield',saas:'lab',edtech:'hub'}
const leadFor=(s:any,role:string)=>s.ppl?.find((v:any)=>v.role===role)||s.ppl?.[0]
export function canBook(s:any){
  return (s.country||'in')==='in' && Object.prototype.hasOwnProperty.call(shows,s.sector) && !s.listed && s.users>=100 &&
    s.mi>=4 && s.morale>=35 && (!s.broadcast || ['passed','reviewed'].includes(s.broadcast.stage) ||
      s.broadcast.stage==='closed'&&s.broadcast.served===s.broadcast.target) &&
    (!s.broadcast || s.mi>=(s.broadcast.closed??s.broadcast.at??0)+6)
}

export function onAir(s:any, capacity:number, name=(t:string)=>t):any {
  const show=shows[s.sector as keyof typeof shows]
  if(!show || (s.country||'in')!=='in' || !s.clim || s.phase!=='hq' || s.listed) return
  const [host,pitch,role,team,unit]=show
  const p=s.broadcast, mi=s.mi||0
  const rival=s.rival?.n||'A competitor'
  if(p?.stage==='closed'&&p.served<p.target&&mi>=p.closed+3){
    const lost=p.target-p.served
    const cover=airReadiness({...s,broadcast:{...p,stage:'live',target:lost}},capacity)!.served
    const rider=s.sector==='qcom'||s.sector==='food'
    const speaker=s.cap?.some((x:any)=>x.kind==='inv')?'Your investor':'Your team lead'
    return {title:speaker+' kept the recording',fix:true,
      text:`${rider?'Riders reported missed deliveries. ':''}“I’m still hearing about ${p.city}. You promised ${p.target} and covered ${p.served}. ${rival} wants those customers. What’s changed?” You can serve ${cover} of the missing ${lost} today.`,
      c:[{l:'Reopen bookings for one month',x:'air:retry',target:lost,fx:{morale:-2},t:'One month to win them back. Expand capacity, add staff or deploy a supervised agent.'},
        {l:'Withdraw the promise publicly',x:'air:withdraw',fx:{hype:-3,morale:4,boardConf:1},t:'The team takes down the offer. You trade reach for a more credible plan.'}]}
  }
  if(!p){
    if(mi<4 || s.users<100 || s.morale<35) return
    const pilot=Math.ceil(s.users*.04)
    const now=limits(s,capacity,{promise:pilot,pilot,pid:leadFor(s,role)?.id,role,facility:facilities[s.sector]},unit)
    return {title:host+' • On the record',fix:true,
      text:`“You say you can ${pitch}. How many ${unit} can you take in ${s.city}?” A stronger ${name(facilities[s.sector])} can take more bookings. The recording overlaps with a family dinner. ${now}.`,
      c:[
        {l:`Promise a pilot of ${pilot}`,x:'air:pilot',target:pilot,fx:{hype:2},t:'You record a short segment and make dinner. The host will check back in two months.'},
        {l:`Go live for ${pilot*3}`,x:'air:live',target:pilot*3,fx:{hype:6,morale:-3},t:'You miss dinner. The team stays late to plan for triple the volume. In two months the host will ask for proof.'},
        {l:'Skip the show and go home',x:'air:pass',fx:{morale:2},t:`${rival} takes the slot. Your team gets the evening off.`}
      ]}
  }
  if(p.stage!=='booked'||mi<p.at+2)return
  const big=p.promise===p.pilot*3
  const lead=s.ppl?.find((v:any)=>v.id===p.pid)
  return {title:host+' • The follow-up',fix:true,
    text:`“You promised ${p.promise} ${unit}. ${rival} is taking names today. What can listeners book?” ${lead?.n||'Your team'} has checked. ${limits(s,capacity,p,unit)}. You have one month to deliver. Extra ${team}, supervised AI or a ${name(p.facility)} upgrade can help.`,
    c:[{l:`Keep my word • ${p.promise}`,x:'air:keep',target:p.promise,fx:{},t:'The booking link is live. Check the results next month.'},
      {l:big?`Cut back to ${p.pilot}`:`Open all ${p.pilot*3} slots`,airChallenge:true,fx:{},t:"The host asks about the change.",target:big?p.pilot:p.pilot*3}]}
}

export function challenge(s:any,target:number,capacity:number){
  const p=s.broadcast
  const more=target>p.promise
  return {title:'“What changed?”',fix:true,
    text:`“You told our listeners ${p.promise}. Now you’re saying ${target}. Why should they trust that number?” ${limits(s,capacity,p,shows[s.sector as keyof typeof shows][4])}.`,
    c:[{l:`Share the numbers and revise to ${target}`,x:'air:revise',target,fx:{hype:-2},t:'The host pins your correction. You have one month to deliver.'},
      {l:`Stand by the original ${p.promise}`,x:'air:keep',target:p.promise,fx:{},t:'The original offer stands. Bookings close next month.'},
      {l:'Dodge the question',x:'air:dodge',target,fx:{hype:3,boardConf:-2,morale:more?-3:-1},t:'The clip spreads. Your team has a month to make the new number work.'}]}
}

export function recordAir(s:any,c:any,capacity:number){
  const mi=s.mi||0
  if(c.x==='air:pass'){s.broadcast={stage:'passed',at:mi};return}
  if(c.x==='air:withdraw'){Object.assign(s.broadcast,{stage:'reviewed',resolution:'withdraw',closed:mi});return}
  if(c.x==='air:retry'){
    const p=s.broadcast
    Object.assign(p,{originalTarget:p.target,originalServed:p.served,retry:true})
  }
  if(!s.broadcast){
    const role=shows[s.sector as keyof typeof shows][2]
    const lead=leadFor(s,role)
    s.broadcast={stage:'booked',at:mi,promise:c.target,pilot:c.x==='air:live'?c.target/3:c.target,
      pid:lead?.id,free:slots(s,capacity),city:s.city,role,facility:facilities[s.sector]}
    return
  }
  Object.assign(s.broadcast,{stage:'live',due:mi+1,target:c.target,answer:c.x})
}

export function airReadiness(s:any,capacity:number){
  const p=s.broadcast
  if(!p || !['live','booked'].includes(p.stage))return
  const lead=s.ppl?.find((v:any)=>v.id===p.pid)
  const staff=s.staff?.[p.role]||0
  const agent=p.role==='ops'?'eng':p.role
  const factory=s.campus?.['bot'+agent]&&!s.campus.off?.[agent]&&s.staff?.[agent]>0
  const ai=factory || staff>0 && (s.aiTools?.[p.role]||s.agents?.[p.role]>0)
  const levels=(s.b||[]).reduce((n:number,b:any)=>n+(b.t===p.facility?b.lvl||0:0),0)
  // A larger promise needs more infrastructure. Keep the original pilot as the unit
  // so committing to triple volume never creates free capacity.
  const coverage=Math.max(.4,.65+Math.min(2,levels*.5)+Math.min(2,staff*.35)
    +(ai ? .5 : 0)+(s.morale<40 ? -.25 : 0)+(lead && lead.trust<40 ? -.15 : 0))
  const free=slots(s,capacity)
  const target=p.target||p.promise, team=Math.floor(p.pilot*coverage+1e-8)
  return {served:Math.min(target,free,team),target,free,team}
}

export function settleAir(s:any,capacity:number){
  const p=s.broadcast
  if(p?.stage!=='live'||s.mi<p.due)return
  const lead=s.ppl?.find((v:any)=>v.id===p.pid)
  const {served,free}=airReadiness(s,capacity)!
  const missed=p.target-served, dodge=p.answer==='air:dodge'
  const trust=(missed?-5:4)-(dodge?5:0)
  if(lead)lead.trust=Math.max(0,Math.min(100,(lead.trust??50)+trust))
  if(missed && s.rival && s.rival.str<.9) s.rival.str=Math.min(.9,(s.rival.str||0)+.02*missed/p.target)
  const reason=missed?(free< p.target?'Capacity ran out.':'The team could not cover the workload.'):'Every booking was covered.'
  const text=`${p.retry?'Recovery · ':''}${p.city} • ${served} of ${p.target} fulfilled. ${reason} ${missed&&s.rival?s.rival.n+' picked up the overflow. ':''}${lead?lead.n+'’s trust '+(trust>0?'+':'')+trust+'. ':''}${dodge?'Listeners shared the two conflicting clips.':''}`.trim()
  Object.assign(p,{stage:p.retry?'reviewed':'closed',served,closed:s.mi})
  if(p.retry&& !missed && s.rival)s.rival.str=Math.max(.1,s.rival.str-.01)
  return {text,served,fx:{hype:(missed?-4:5)-(dodge?6:0),morale:missed?-2:2,boardConf:missed?-2:1}}
}
