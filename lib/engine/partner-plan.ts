// Track an actual co-founder disagreement without another interrupt or random draw.
type Choice='focus'|'grow'
type Partner={id:string;n:string;trust:number;gone?:boolean;role:string}
type Agreement={
 choice:Choice; review:number; startRevenue:number; target:number
 stage:'active'|'broken'|'missed'|'earned'|'covered'|'expired'
 brokenAt?:number; line?:string; until?:number
}
type Founder=Partner & {plan?:Agreement}
export function agree(p:Founder,choice:Choice,mi:number,revenue:number){
 if(p.role!=='cofounder'||p.gone||p.plan?.stage==='active'||p.plan?.stage==='earned')return
 p.plan={choice,review:mi+6,startRevenue:revenue,target:Math.max(1,Math.ceil(revenue*11/10)),stage:'active'}
}
export function expansionConflict(p?:Founder){
 return p?.plan?.stage==='active'&&p.plan.choice==='focus'&&!p.gone
}
export function breakFocus(p:Founder,city:string,month?:number){
 if(!expansionConflict(p))return
 const a=p.plan!
 a.stage='broken'
 a.brokenAt=month
 a.line='We agreed to pause launches. I found out about '+city+' when I saw the campaign bill.'
 p.trust=Math.max(0,p.trust-20)
 return a.line
}
export function reviewPlan(p:Founder,mi:number,revenue:number,morale:number){
 const a=p.plan
 if(!a||p.gone||p.role!=='cofounder')return
 if(a.stage==='earned'){
  if(mi>a.until!){a.stage='expired';return}
  if(morale>25||p.trust<55)return
  a.stage='covered'
  a.line='Give me the phone. I’ve moved the morning meetings and I’ll handle the customer calls tonight.'
  return {line:a.line,morale:10,kind:'covered'}
 }
 if(a.stage!=='active'||mi<a.review)return
 const focus=a.choice==='focus'
 const success=focus||(revenue>=a.target&&morale>=50)
 a.stage=success?'earned':'missed'
 if(success){
  p.trust=Math.min(100,p.trust+(focus?8:15))
  a.until=mi+12
 }
 a.line=focus?'Six months, no new launches. You gave us the time you promised.':
  success?'I wanted to slow down. You grew sales and kept the team together. I was wrong.':
  morale<50?'We said growth had to work for the team too. Look at the night shift.':
  'We missed our sales target. Let’s look at which customers stopped coming back.'
 return {line:a.line,morale:0,kind:a.stage}
}
