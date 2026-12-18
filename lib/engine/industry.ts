// Monthly operating decisions. Lock the commercial terms on confirmation, then
// resolve against the people and facilities actually in place at the close.
type Choice={id:string,label:string,detail:string,rate:number}
const option=(id:string,label:string,detail:string,rate:number):Choice=>({id,label,detail,rate})
const sectors={
 qcom:{title:'Dark store replenishment',metric:'Stock carried forward',unit:'baskets',
  help:'Dark stores and dispatch staff raise throughput. A warehouse keeps more unsold stock fresh.',
  choices:[
   option('lean','Buy a small batch','Order 65% of forecast demand. Sell what is left from the previous month first.',.011),
   option('bulk','Buy in bulk','Order 125% at a lower unit cost. Excess stock can spoil.',.018),
   option('clear','Clear existing stock','Skip purchasing and use the remaining stock. Unfilled orders cost repeat business.',0)]},
 food:{title:'Restaurant contracts',metric:'Restaurant loyalty',unit:'points',
  help:'Restaurant partners bring orders. Rider hubs and city operations managers get meals to customers on time.',
  choices:[
   option('local','Offer 12% commission','Keep partners and attract new restaurants, with less income on each order.',.009),
   option('premium','Charge 24% commission','Earn more today. Smaller restaurants may leave the network.',.009),
   option('riders','Fund peak shifts at 18%','Add riders for this rush. Delays hurt partner loyalty.',.016)]},
 saas:{title:'Enterprise pipeline',metric:'Qualified accounts',unit:'accounts',
  help:'Account executives source leads. Engineers and server capacity protect uptime during migrations.',
  choices:[
   option('trials','Run paid pilots','Add qualified accounts for a later rollout. Pilots bring in little cash upfront.',.009),
   option('migrate','Migrate enterprise clients','Convert qualified accounts into recurring subscriptions. Outages lose subscribers.',.013),
   option('harden','Harden infrastructure','Reduce incident risk for future rollouts and retain existing subscribers.',.012)]},
 upi:{title:'Merchant onboarding',metric:'Unresolved fraud alerts',unit:'alerts',
  help:'Risk analysts and compliance offices review alerts. Unchecked applications can create later losses.',
  choices:[
   option('fast','Approve low-friction signups','Reach more merchants quickly. Unreviewed cases accumulate.',.01),
   option('verify','Verify before activation','Screen applicants and work through outstanding alerts. Fewer merchants activate today.',.012),
   option('audit','Pause signups for an audit','Investigate older cases, reduce losses and rebuild merchant trust.',.006)]},
 edtech:{title:'Teaching schedule',metric:'Assignments awaiting review',unit:'assignments',
  help:'Learning designers and content studios improve lessons. Student success staff give feedback that earns renewals.',
  choices:[
   option('cohort','Open a large cohort','Increase admissions. Each student needs feedback before the next renewal.',.012),
   option('mentor','Run teacher office hours','Give individual feedback, reduce backlog and improve renewals.',.009),
   option('course','Develop a new course','Build lasting course quality. The teaching team has less time for feedback this month.',.015)]}
}
type Sector=keyof typeof sectors
export type Inputs={sector:string,mi:number,users:number,revenue:number,season:number,health:number,free:number,
 staff:Record<string,number>,sites:Record<string,number>}
export type History={carry:number,quality:number,month:number}
export type Order={sector:string,id:string,label:string,fee:number,month:number,volume:number,value:number,season:number}
export function config(sector:string){
 return Object.prototype.hasOwnProperty.call(sectors,sector)?sectors[sector as Sector]:undefined
}
const limit=(n:number,min=0,max=100)=>Math.max(min,Math.min(max,n))
export function quote(x:Inputs,id:string):Order|undefined{
 const choice=config(x.sector)?.choices.find(c=>c.id===id)
 if(!choice)return
 return {sector:x.sector,id,label:choice.label,month:x.mi,season:x.season,fee:Math.round(limit(x.revenue,30000,40e9)*choice.rate),
   volume:Math.max(10,Math.round(x.users*.04)),value:Math.max(0,Math.round(Math.min(x.revenue,40e9)*.025))}
}
export function opening(x:Inputs,h?:History){
 if(!h)return {carry:x.sector==='food'?65:x.sector==='saas'?3:0,quality:0}
 // Food spoils even if the player skips the next order.
 return {carry:x.sector==='qcom'&&x.mi>h.month?0:h.carry,quality:h.quality}
}
export function forecast(x:Inputs,o:Order,h?:History){
 const {id,volume:n,value}=o
 const staff=(r:string)=>x.staff[r]||0,site=(t:string)=>x.sites[t]||0
 let {carry,quality}=opening({...x,mi:o.month},h)
 let users=0,sales=0,debt=0,summary='',lesson=''
 switch(o.sector){
 case 'qcom':{
  const demand=Math.round(n*limit(o.season,.75,1.5))
  const stock=carry+Math.round(n*(id==='bulk'?1.25:id==='lean'? .65:0))
  const throughput=Math.floor(n*(.55+.22*site('farm')+.18*staff('ops')+.1*site('hub')))
  const served=Math.min(demand,stock,throughput),excess=stock-served
  carry=Math.floor(excess*Math.min(.9,.35+.18*site('wh')))
  const missed=demand-served
  sales=value*served/n
  users=.48*served-.22*missed
  debt=missed>demand*.3?3:-1
  if(missed)lesson=throughput<Math.min(stock,demand)?'Dispatch is the bottleneck. Add operations staff or upgrade a dark store before ordering more.':'Stock ran out. Order more to cover the rush.'
  else if(excess>carry)lesson='Demand was covered. A smaller batch or more warehouse space would reduce spoilage.'
  summary=`${served}/${demand} delivered on time · ${excess-carry} spoiled · ${carry} left`
  break
 }
 case 'food':{
  const commission=id==='premium'?24:id==='local'?12:18
  const orders=Math.round(n*(.5+carry/100)*limit(o.season,.8,1.4))
  const riders=Math.floor(n*(.62+.22*site('hub')+.15*staff('ops')+(id==='riders'? .6:0)))
  const served=Math.min(orders,riders),late=orders-served
  carry=limit(carry+(18-commission)*2+Math.min(4,staff('rep'))-Math.round(25*late/orders))
  sales=value*(commission/18)*served/n
  users=.42*served-.38*late
  debt=late>orders*.2?3:-1
  if(late)lesson='Late meals cost restaurant loyalty. Fund peak shifts or build a rider hub.'
  else if(carry<50)lesson='Partner loyalty is low. A lower commission can bring orders back next month.'
  summary=`${served}/${orders} on time · ${commission}% commission · loyalty ${carry}/100`
  break
 }
 case 'saas':{
  const load=id==='migrate'?Math.min(carry,4+staff('rep')):0
  const short=Math.max(0,load-1-staff('eng')-site('farm')-quality)
  const uptime=limit(100-(100-x.health)*.025-short*.65,90,99.99)
  const won=Math.max(0,load-Math.ceil(short*.5))
  if(id==='trials')carry=Math.min(24,carry+3+staff('rep'))
  if(id==='harden')quality=Math.min(5,quality+1)
  carry-=load
  sales=value*(id==='trials'? .35:won*.19)
  users=n*(won*.22-Math.max(0,99-uptime)*.18)
  debt=id==='harden'?-6:short*2
  if(short)lesson='The rollout exceeded engineering capacity. Harden infrastructure or hire engineers before the next migration.'
  else if(!carry)lesson='The pipeline is empty. Run pilots to qualify new customers.'
  summary=`${uptime.toFixed(2)}% uptime · ${won} accounts won · ${carry} qualified · reliability ${quality}/5`
  break
 }
 case 'upi':{
  const signups=Math.round(n*(id==='fast'?1.3:id==='verify'? .72:0))
  const alerts=carry+Math.ceil(signups*(id==='fast'? .16:.04))
  const reviewed=Math.floor(n*(.025+staff('sec')*.045+site('shield')*.04+(id==='audit'? .4:id==='verify'? .12:0)))
  carry=Math.max(0,alerts-reviewed)
  const failed=Math.min(signups,Math.round(signups*(100-x.health)/250))
  const lost=Math.ceil(carry*.28)
  sales=value*Math.max(0,(signups-failed-lost*4)/n)
  users=signups-failed-lost
  debt=carry>n*.1?4:-3
  if(carry)lesson='Unresolved cases drive merchant losses. Add fraud analysts or audit the backlog.'
  else if(failed)lesson='Verification is keeping up. Improve operations health to prevent failed activations.'
  summary=`${signups-failed} activated · ${failed} failed · ${carry} alerts · ${lost} merchants lost`
  break
 }
 case 'edtech':{
  if(id==='course')quality=limit(quality+1+Math.min(2,staff('des')),0,8)
  const seats=Math.round(n*(id==='cohort'?1.25:.25))
  const feedback=Math.floor(n*(.18+staff('sup')*.16+site('hub')*.18+(id==='mentor'?1:id==='course'?-.12:0)))
  carry=Math.max(0,carry+seats-feedback)
  const mastery=limit(Math.round(70+quality*3+site('lab')*3-25*carry/n),15,98)
  const renew=Math.round(n*mastery/100)
  sales=value*(seats*.5+renew*.6)/n
  users=seats+renew-n
  debt=carry>n?3:-2
  if(carry>n*.5)lesson='The grading queue is hurting renewals. Run office hours or hire student success staff before expanding.'
  else if(mastery<85)lesson='Feedback is under control. Improve course quality to raise pass rates.'
  summary=`${mastery}% passed · ${renew}/${n} renewals · ${carry} to grade · course quality ${quality}/8`
  break
 }
 }
 const overflow=Math.max(0,Math.round(users)-Math.floor(x.free))
 if(overflow)lesson=`Capacity blocked ${overflow} potential customers. Expand before the next push.`
 return {summary,lesson,carry,quality,month:o.month+1,sales:Math.round(sales),debt,
   users:limit(Math.round(users),-Math.floor(x.users*.03),Math.max(0,Math.floor(x.free)))}
}

export function lock(x:Inputs,id:string,h?:History){
 const {carry,quality}=opening(x,h)
 if(id==='clear'&&!carry)return 'No stock left'
 if(id==='audit'&&!carry)return 'No outstanding alerts'
 if(id==='trials'&&carry>=24)return 'Pipeline full'
 if(id==='migrate'&&!carry)return 'Run pilots first'
 if(id==='harden'&&quality>=5)return 'Reliability maxed'
 if(id==='course'&&quality>=8)return 'Course quality maxed'
 return ''
}
