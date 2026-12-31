import { marketFor } from './markets.ts'
import { rainyMonth } from './district-weather.ts'
import * as Live from './live-store.ts'
// Monthly operating decisions. Lock the commercial terms on confirmation, then
// resolve against the people and facilities actually in place at the close.
type Choice={id:string,label:string,detail:string,rate:number}
const option=(id:string,label:string,detail:string,rate:number):Choice=>({id,label,detail,rate})
const sectors={
 health:{title:'Clinic calendar',metric:'Follow-ups due',unit:'patients',
  help:'Every new consultation creates follow-up work. Care coordinators and your doctor network clear the waiting list.',
  choices:[option('walkin','Open walk-in slots','See more new patients today and add follow-ups.',.012),option('rounds','Reserve follow-up slots','Clear waiting patients before opening new slots.',.006),option('care','Build care teams','Train coordinators for future months.',.009)]},
 ev:{title:'Assembly and warranty',metric:'Warranty queue',unit:'scooters',
  help:'Assembly plants increase output. Engineers and service centres keep warranty costs down.',
  choices:[option('rush','Take a fleet order','Build more scooters with a higher defect risk.',.019),option('inspect','Inspect each battery','Slow the line and improve future yield.',.013),option('repair','Run a service camp','Clear warranty claims and win back riders.',.006)]},
 skincare:{title:'Product launch',metric:'Customers awaiting restock',unit:'buyers',
  help:'Samples build a waitlist. Formulation quality determines how many buyers return.',
  choices:[option('sample','Send samples','Build interest before the launch.',.007),option('batch','Release a batch','Convert the waitlist and sell to walk-ins.',.014),option('refine','Refine the formula','Improve conversion on future releases.',.009)]},
 chips:{title:'Kirana distribution',metric:'Stock on shelves',unit:'packs',
  help:'Distributors add shelf space. Unsold packs expire after the next selling season.',
  choices:[option('fill','Fill the shelves','Supply a large batch to retailers.',.016),option('taste','Run tastings','Use existing stock and grow repeat demand.',.008),option('rotate','Rotate stock','Reclaim slower sellers at a discount.',.003)]},
 coffee:{title:'Roast calendar',metric:'Green coffee reserve',unit:'kg',
  help:'Source beans from estates, then choose between wholesale volume and a slower premium roast.',
  choices:[option('source','Buy green beans','Secure two batches for later roasting.',.012),option('micro','Roast small lots','Use less coffee and build a quality premium.',.006),option('hotel','Supply hotels','Roast a large batch for immediate sales.',.009)]},
 shoes:{title:'Sizing and returns',metric:'Pairs awaiting exchange',unit:'pairs',
  help:'A broad size range raises orders and exchanges. Fit work reduces future returns.',
  choices:[option('range','Expand the size range','Ship extra pairs and accept more returns.',.016),option('fit','Run fitting sessions','Improve size accuracy before the next run.',.01),option('swap','Exchange returned pairs','Recover buyers and reduce refunds.',.004)]},
 razor:{title:'Blade subscription',metric:'Active refills',unit:'members',
  help:'Starter kits create recurring refill demand. Skipping fulfilment costs subscribers.',
  choices:[option('starter','Subsidise starter kits','Grow membership with low upfront revenue.',.01),option('refill','Ship refill packs','Collect renewals before members cancel.',.007),option('bundle','Sell annual bundles','Take cash now and remove prepaid buyers from monthly refills.',.009)]},
 logistics:{title:'Dispatch routes',metric:'Parcels awaiting delivery',unit:'parcels',
  help:'Sorting hubs and dispatch staff set throughput. Overflow routes clear a backlog at a cost.',
  choices:[option('pickup','Accept bulk pickups','Add merchant volume to the sorting queue.',.012),option('route','Consolidate routes','Improve future route density and serve regular pickups.',.008),option('express','Charter extra vans','Clear more parcels with rented capacity.',.017)]},
 agri:{title:'Harvest allocation',metric:'Chilled produce',unit:'crates',
  help:'Cold storage protects harvests. Buyers pay more for consistent supply.',
  choices:[option('harvest','Collect the harvest','Sell part now and chill the surplus.',.014),option('market','Supply the mandi','Clear inventory at the current seasonal price.',.004),option('contract','Supply grocers','Build repeat contracts if you fulfil the full order.',.006)]},
 prop:{title:'Property pipeline',metric:'Verified listings',unit:'homes',
  help:'Field teams verify stock. Advisors convert listings through tours or exclusive mandates.',
  choices:[option('verify','Verify new listings','Prepare properties for future visits.',.008),option('tour','Arrange site visits','Show several homes and close a share of tours.',.008),option('mandate','Sign exclusive mandates','Trade fewer closings for higher fees and referrals.',.011)]},
 solar:{title:'Rooftop installations',metric:'Signed installations',unit:'roofs',
  help:'Survey rooftops before installation. Skilled crews reduce repeat visits.',
  choices:[option('survey','Survey rooftops','Build a pipeline of approved roofs.',.006),option('install','Install panels','Complete booked projects and collect balances.',.011),option('train','Train installation crews','Improve throughput and reduce rework.',.008)]},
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
 // newer sectors run on an older sector's mechanics (KIND below): same choice ids, their own words
 aiglobal:{title:'Global pipeline',metric:'Stores on trial',unit:'stores',
  help:'Account executives in US hours bring stores onto trials. Engineers and cloud capacity keep the agent up when they switch it on.',
  choices:[
   option('trials','Run free trials for US stores','Add stores on trial. Trials bring in little money until they convert.',.009),
   option('migrate','Switch trial stores to paid','Convert trials into dollar subscriptions. Downtime loses them.',.013),
   option('harden','Harden the agent','Cut wrong answers and outages before the next wave of stores.',.012)]},
 insure:{title:'Policy approvals',metric:'Applications awaiting checks',unit:'applications',
  help:'Underwriters and compliance staff check every application. Policies sold without checks come back as rejected claims.',
  choices:[
   option('fast','Approve applications instantly','Sell more policies today. Unchecked applications pile up.',.01),
   option('verify','Check before issuing','Verify income and health first. Fewer policies go out this month.',.012),
   option('audit','Pause sales for a claims audit','Review older policies, cut bad claims and rebuild trust.',.006)]},
 gaming:{title:'Release calendar',metric:'Player reports to fix',unit:'reports',
  help:'Writers and producers make new episodes. Community staff answer players, and answered players keep paying.',
  choices:[
   option('cohort','Launch a new season','Bring in a wave of players. Each one needs answers when something breaks.',.012),
   option('mentor','Run community events','Answer players, fix reports and win back lapsed players.',.009),
   option('course','Build a new title','Make the next hit. The team has less time for players this month.',.015)]},
 deeptech:{title:'Production and trials',metric:'Drones awaiting repair',unit:'drones',
  help:'The assembly line builds drones for orders. Engineers and field technicians keep delivered drones flying.',
  choices:[
   option('rush','Rush an order for the tender','Build more drones fast, with a higher defect risk.',.019),
   option('inspect','Flight-test every drone','Slow the line and raise reliability for future orders.',.013),
   option('repair','Run a field repair camp','Fix drones in service and win back the units that use them.',.006)]},
 edtech:{title:'Teaching schedule',metric:'Assignments awaiting review',unit:'assignments',
  help:'Learning designers and content studios improve lessons. Student success staff give feedback that earns renewals.',
  choices:[
   option('cohort','Open a large cohort','Increase admissions. Each student needs feedback before the next renewal.',.012),
   option('mentor','Run teacher office hours','Give individual feedback, reduce backlog and improve renewals.',.009),
   option('course','Develop a new course','Build lasting course quality. The teaching team has less time for feedback this month.',.015)]}
}
type Sector=keyof typeof sectors
export type Inputs={sector:string,mi:number,users:number,revenue:number,season:number,health:number,free:number,
 city?:string,calendarMonth?:number,district?:number,lastDistrict?:number,staff:Record<string,number>,sites:Record<string,number>}
export type History={carry:number,quality:number,month:number}
export type Order={sector:string,id:string,label:string,fee:number,month:number,volume:number,value:number,season:number,live?:Live.Move[],district?:ReturnType<typeof marketFocus>,local?:ReturnType<typeof localMarket>}
export function config(sector:string){
 return Object.prototype.hasOwnProperty.call(sectors,sector)?sectors[sector as Sector]:undefined
}
const limit=(n:number,min=0,max=100)=>Math.max(min,Math.min(max,n))
const areas:Record<string,[string,string]>={
 Bengaluru:['Whitefield','Jayanagar'],Hyderabad:['HITEC City','Kukatpally'],Mumbai:['BKC','Chembur'],
 Chennai:['Guindy','Anna Nagar'],Pune:['Hinjawadi','Kothrud'],'Delhi NCR':['Cyber City','Dwarka'],
 Kolkata:['Sector V','Ballygunge'],Kochi:['Infopark','Kakkanad']
}
// These are fictional customer segments. Forecasts and settlement share the booked terms.
export function marketFocus(x:Inputs,k=x.district||0){
 const names=areas[x.city||'']||['Business district','Residential district']
 const market=marketFor(x.sector), repeated=k>0&&k===x.lastDistrict
 // Digital campaigns buy access to cohorts instead of targeting a physical sales route.
 const digital=market.exposure<=.5
 const label=(i:number)=>digital?market.segments[i]:names[i]
 if(k===1)return {k,name:label(0),receipts:repeated?3:12,reach:-20,repeated}
 if(k===2)return {k,name:label(1),receipts:-10,reach:repeated?6:25,repeated}
 return {k:0,name:digital?'All segments':'Citywide',receipts:0,reach:0,repeated:false}
}
// Weather follows the city calendar, independent of cosmetic skins.
export function localMarket(x:Inputs){
 if(!x.city||x.calendarMonth==null)return undefined
 const wet=rainyMonth(x.city,x.calendarMonth)
 const delivery=['food','qcom','logistics'].includes(x.sector)
 const field=['prop','solar','agri','deeptech'].includes(x.sector)
 const cover=Math.min(3,(x.staff.ops||0)+(x.sites.hub||0)+(x.sites.wh||0))
 if(wet&&(delivery||field)){
  const drag=Math.max(0,(field?12:9)-cover*3)
  return {city:x.city,title:field?'Rain delays field work':'Monsoon traffic',pct:-drag,
    note:'Each operations hire, hub or warehouse level offsets 3 points, up to 9.'}
 }
 if(wet&&['coffee','chips','edtech'].includes(x.sector))
  return {city:x.city,title:'Rainy days indoors',pct:6,note:'Local demand lifts this month’s receipts.'}
 return {city:x.city,title:wet?'Rainy season':'Clear routes',pct:0,note:'No change to plan receipts.'}
}
export function quote(x:Inputs,id:string):Order|undefined{
 const choice=config(x.sector)?.choices.find(c=>c.id===id)
 if(!choice)return
 return {sector:x.sector,id,label:choice.label,month:x.mi,season:x.season,...(x.city?{local:localMarket(x),district:marketFocus(x)}:{}),fee:Math.round(limit(x.revenue,30000,40e9)*choice.rate),
   volume:Math.max(10,Math.round(x.users*.04)),value:Math.max(0,Math.round(Math.min(x.revenue,40e9)*.025))}
}
export function opening(x:Inputs,h?:History){
 if(!h)return {carry:x.sector==='food'?65:['saas','aiglobal'].includes(x.sector)?3:0,quality:0}
 // Food spoils even if the player skips the next order.
 return {carry:['qcom','agri','chips'].includes(x.sector)&&x.mi>h.month?0:h.carry,quality:h.quality}
}
/** The dark store's month as booked: a normal month's orders, the orders that will come, the shelves, and what the riders can carry. */
export function storeBase(x:Inputs,o:Order,h?:History):Live.Base{
 const n=o.volume,{carry}=opening({...x,mi:o.month},h)
 return {n,demand:Math.round(n*limit(o.season,.75,1.5)),
  stock:carry+Math.round(n*(o.id==='bulk'?1.25:o.id==='lean'? .65:0)),
  through:Math.floor(n*(.55+.22*(x.sites.farm||0)+.18*(x.staff.ops||0)+.1*(x.sites.hub||0)))}
}
export function forecast(x:Inputs,o:Order,h?:History){
 const {id,volume:n,value}=o
 const staff=(r:string)=>x.staff[r]||0,site=(t:string)=>x.sites[t]||0
 let {carry,quality}=opening({...x,mi:o.month},h)
 let users=0,sales=0,debt=0,summary='',lesson=''
 switch(o.sector){
 case 'insure':{
  // Unchecked policies can become disputes after the selling month.
  const newPolicies=Math.round(n*(id==='fast'?1.35:id==='verify'?.78:0))
  const reviews=Math.floor(n*(.04+.055*staff('law')+.04*site('shield')+(id==='audit'?1:id==='verify'?.18:0)))
  const resolved=Math.min(carry,reviews)
  const disputed=Math.min(carry-resolved,Math.ceil((carry-resolved)*.12))
  const unchecked=Math.max(0,Math.ceil(newPolicies*(id==='fast'?.25:.035))-(reviews-resolved))
  carry=carry-resolved-disputed+unchecked
  users=newPolicies-disputed*2
  sales=value*Math.max(0,newPolicies+.3*Math.min(n,resolved)-disputed*6)/n
  debt=disputed?4:carry>n*.18?2:-2
  summary=`${newPolicies} policies · ${resolved} old checks closed · ${disputed} disputed · ${carry} checks pending`
  if(carry)lesson='Outstanding checks can become disputes next month. Underwriters and compliance capacity reduce that risk.'
  break
 }
 case 'aiglobal':{
  // A ticket handed to a human costs time, but it can still save a contract.
  if(id==='harden')quality=Math.min(5,quality+1)
  if(id==='trials')carry=Math.min(24,carry+4+staff('rep'))
  const launch=id==='migrate'?Math.min(carry,5+staff('rep')):0
  const capacity=1+site('farm')+staff('eng')+Math.floor(quality/2)
  const reliable=Math.floor(capacity*limit(x.health/100,.25,1))
  const handoffs=Math.max(0,launch-reliable)
  const saved=Math.min(handoffs,staff('sup'))
  const paid=launch-handoffs+saved
  carry-=launch
  sales=value*(.21*paid-.09*saved+(id==='trials'?.12:0))
  users=n*(.19*paid-.1*(handoffs-saved))
  debt=id==='harden'?-5:Math.min(6,2*(handoffs-saved))
  summary=`${paid} stores subscribed · ${saved} with human backup · ${carry} trials · reliability ${quality}/5`
  if(handoffs)lesson='Support staff can save an overloaded launch, but human handoffs cut the margin.'
  break
 }
 case 'gaming':{
  const launch=id==='cohort',event=id==='mentor'
  if(id==='course')quality=Math.min(8,quality+1+Math.min(2,staff('des')))
  const audience=Math.round(n*(launch?1.2+.09*quality:event?.35:.12))
  const reports=Math.ceil(audience*(launch?.38:.14))
  const closed=Math.min(carry+reports,Math.floor(n*((event?.85:.06)+.13*staff('sup')+.06*site('hub'))))
  carry+=reports-closed
  const returning=Math.round(n*limit(.22+.065*quality+.04*site('lab')-carry/n*.55,0,.92))
  users=audience+returning+.3*closed-.5*n
  sales=value*(.5*audience+.8*returning)/n
  debt=carry>n*.5?3:-2
  summary=`${audience} new players · ${returning} returned · ${carry} open reports · catalogue ${quality}/8`
  if(carry>n*.3)lesson='Unanswered reports are costing you returning players. Community events give the team time to catch up.'
  break
 }
 case 'deeptech':{
  // The buyer accepts batches. A failed trial delays payment on that batch.
  if(id==='inspect')quality=Math.min(6,quality+1)
  const batch=Math.max(1,Math.round(n/8))
  const lots=id==='repair'?0:Math.min(12,(id==='rush'?8:2)+site('farm')+staff('ops'))
  const passed=Math.min(lots,Math.max(0,4+quality+staff('eng')+site('lab')-Math.floor(carry/n*4)))
  const repaired=Math.min(carry,Math.floor(n*((id==='repair'?1:.04)+.1*site('hub')+.06*staff('eng'))))
  carry+=(lots-passed)*batch-repaired
  sales=value*(passed*batch+.35*repaired)/n
  users=.7*passed*batch+.45*repaired-.35*carry
  debt=carry>n*.35?4:-2
  summary=`${passed}/${lots} lots accepted · ${repaired} repaired · ${carry} drones waiting · reliability ${quality}/6`
  if(carry)lesson='The buyer pays only for accepted batches. Unfinished repairs tie up the next trial crew.'
  break
 }
 case 'health':{
  const patients=Math.round(n*(id==='walkin'?1.35:id==='care'?.4:.25))
  if(id==='care')quality=Math.min(5,quality+1)
  const slots=Math.round(n*(.15+.12*staff('sup')+.1*site('farm')+.1*quality+(id==='rounds'?1:0)))
  const seen=Math.min(slots,carry)
  carry+=Math.ceil(patients*.45)-seen
  users=patients*.52+seen*.3-carry*.22
  sales=value*(patients*.75+seen*.6)/n
  debt=carry>n*.5?3:-2
  summary=`${patients} new visits · ${seen} follow-ups completed · ${carry} due`
  if(debt>0)lesson='Reserve slots before the waiting list grows further.'
  break
 }
 case 'ev':{
  if(id==='inspect')quality=Math.min(6,quality+1)
  const made=Math.round(n*Math.min(1.6,.7+.25*site('farm')+.14*staff('ops'))*(id==='rush'?1.3:id==='repair'?.2:.85))
  const defects=Math.ceil(made*Math.max(.01,(id==='rush'?.18:.055)-.015*quality-.012*staff('eng')))
  const fixed=Math.min(carry,Math.floor(n*(.03+.09*site('hub')+(id==='repair'?.9:0))))
  carry+=defects-fixed
  sales=value*Math.max(0,made-defects-.45*carry)/n
  users=made*.42+fixed*.65-carry*.7
  debt=carry>n*.15?4:-2
  summary=`${made} assembled · ${defects} new claims · ${fixed} repaired · ${carry} open`
  if(debt>0)lesson='Warranty work is eating the margin. Book a service camp or expand servicing.'
  break
 }
 case 'skincare':{
  if(id==='refine')quality=Math.min(6,quality+1)
  const buyers=id==='batch'?Math.min(carry,Math.round(n*(.6+.2*site('farm')))):0
  const converted=Math.round(buyers*limit(.45+.07*quality+.05*site('lab'),0,.95))
  carry=Math.round((carry-buyers)*.9)+(id==='sample'?Math.round(n*(1+.1*staff('mkt'))):0)
  sales=value*(id==='batch'?.55+converted/n:.12)
  users=converted+(id==='sample'?.2:.08)*n
  summary=`${converted} sample conversions · ${carry} waiting · formula ${quality}/6`
  break
 }
 case 'chips':{
  const supplied=Math.round(n*(id==='fill'?1.6:id==='taste'?.6:.2))
  const demand=Math.round(n*(id==='rotate'?1.6:.7+.07*quality+.1*staff('rep'))*limit(o.season,.7,1.4))
  if(id==='taste')quality=Math.min(6,quality+1)
  const sold=Math.min(demand,supplied+carry),expired=Math.max(0,carry-sold)
  carry+=supplied-sold-expired
  sales=value* sold/n*(id==='rotate'?.58:1)
  users=.45*sold-.3*expired
  summary=`${sold} sold · ${expired} expired · ${carry} on shelves`
  break
 }
 case 'coffee':{
  if(id==='source')carry+=2*n
  const kg=Math.min(carry,Math.round(n*(id==='source'?0:id==='micro'?.7:1.45)*(.9+.1*site('farm'))))
  if(id==='micro')quality=Math.min(5,quality+1)
  carry-=kg
  sales=value*kg/n*(id==='micro'?1.2+.09*quality:1)
  users=kg*(id==='micro'?.65:.29)
  summary=`${kg} kg roasted · ${carry} kg in reserve · premium grade ${quality}/5`
  break
 }
 case 'shoes':{
  if(id==='fit')quality=Math.min(6,quality+1)
  const shipped=Math.round(n*(id==='range'?1.3:id==='swap'?.3:.74))
  const returns=Math.round(shipped*Math.max(.025,(id==='range'?.24:.12)-quality*.025-.015*site('lab')))
  const swapped=Math.min(carry,Math.round(n*((id==='swap'?.95:.02)+.07*staff('sup'))))
  carry+=returns-swapped
  sales=value*Math.max(0,shipped+swapped*.45-returns-.35*carry)/n
  users=shipped*.46+swapped*.6-carry*.5
  summary=`${shipped} shipped · ${returns} new returns · ${swapped} exchanged · ${carry} waiting`
  debt=carry>n*.25?3:-1
  break
 }
 case 'razor':{
  const joined=id==='starter'?Math.round(n*(1+.08*staff('rep'))):0
  const packed=Math.min(carry,id==='starter'?0:Math.round(n*(.8+.2*site('farm'))))
  const cancelled=Math.round((carry-packed)*.3)
  carry+=joined-cancelled-(id==='bundle'?packed:Math.round(packed*.08))
  sales=value*(joined*.25+packed*(id==='bundle'?1.65:1))/n
  users=joined*.6-cancelled
  summary=`${joined} new members · ${packed} supplied · ${cancelled} cancelled · ${carry} active`
  break
 }
 case 'logistics':{
  if(id==='route')quality=Math.min(6,quality+1)
  const arriving=Math.round(n*(id==='pickup'?1.6:.65))
  const served=Math.min(carry+arriving,Math.floor(n*(.55+.12*staff('ops')+.18*site('farm')+.08*quality+(id==='express'?1:0))))
  carry+=arriving-served
  sales=value*served/n
  users=served*.46-carry*.28
  debt=carry>n*.4?3:-2
  summary=`${served} delivered · ${carry} delayed · route density ${quality}/6`
  if(debt>0)lesson='Hire operations staff or rent vans before the next pickup.'
  break
 }
 case 'agri':{
  const crates=carry+(id==='harvest'?2*n:0)
  const sold=Math.min(crates,Math.round(n*(id==='market'?2:id==='contract'?1:.75)))
  if(id==='contract')quality=limit(quality+(sold>=n?1:-1),0,5)
  carry=Math.floor((crates-sold)*Math.min(.98,.48+.2*site('wh')))
  sales=value* sold/n*(id==='contract'?1.2+quality*.1:id==='market'?limit(o.season,.7,1.4):.85)
  users=sold*.44
  summary=`${sold} sold · ${crates-sold-carry} spoiled · ${carry} chilled · contracts ${quality}/5`
  break
 }
 case 'prop':{
  if(id==='verify')carry+=Math.round(n*(1.2+.18*site('wh')))
  const visits=Math.min(carry,id==='verify'?0:Math.round(n*((id==='tour'?1:.5)+.1*staff('rep'))))
  const deals=Math.round(visits*(.28+.025*quality+.02*Math.min(5,site('lab'))))
  if(id==='mandate'&&deals)quality=Math.min(6,quality+1)
  carry-=deals
  sales=value*deals/n*(id==='mandate'?5:3)
  users=deals*1.5
  summary=`${visits} visits · ${deals} deals · ${carry} listings · referrals ${quality}/6`
  break
 }
 case 'solar':{
  if(id==='survey')carry+=Math.round(n*(1.4+.12*staff('rep')))
  if(id==='train')quality=Math.min(5,quality+1)
  const assigned=id==='install'?Math.min(carry,Math.round(n*(.6+.2*site('farm')+.1*quality))):0
  const revisit=Math.round(assigned*Math.max(.02,.19-.03*quality-.02*staff('eng')))
  carry-=assigned-revisit
  sales=value*1.45*(assigned-revisit)/n
  users=(assigned-revisit)*.7
  debt=revisit>n*.1?2:-1
  summary=`${assigned-revisit} roofs completed · ${revisit} revisits · ${carry} pending · skill ${quality}/5`
  break
 }
 case 'qcom':{
  // the month as booked, then as it went: with no move made in the store (live-store.ts) these are the same thing
  const {stock,through:throughput}=storeBase(x,o,h)
  const {demand,served,missed,excess}=Live.settle(storeBase(x,o,h),o.live)
  carry=Math.floor(excess*Math.min(.9,.35+.18*site('wh')))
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
 if(o.local?.pct)sales*=1+o.local.pct/100
 if(o.district){
  sales*=1+o.district.receipts/100
  if(users>0)users*=1+o.district.reach/100
 }
 const overflow=Math.max(0,Math.round(users)-Math.floor(x.free))
 if(overflow)lesson=`Capacity blocked ${overflow} potential customers. Expand before the next push.`
 return {summary,lesson,carry,quality,month:o.month+1,sales:Math.round(sales),debt,
   users:limit(Math.round(users),-Math.floor(x.users*.03),Math.max(0,Math.floor(x.free)))}
}

export function lock(x:Inputs,id:string,h?:History){
 const {carry,quality}=opening(x,h)
 if(!carry&&['micro','hotel','refill','bundle','market','contract','tour','mandate','install'].includes(id))return 'Build up '+config(x.sector)?.unit+' first'
 if(!carry&&['rounds','repair','swap'].includes(id))return 'No backlog'
 if(quality>=5&&['care','train'].includes(id)||quality>=6&&['refine','fit','route'].includes(id))return 'Fully upgraded'
 if(id==='clear'&&!carry)return 'No stock left'
 if(x.sector==='insure'&&id==='audit'&&!carry)return 'No outstanding checks'
 if(x.sector==='gaming'&&id==='course'&&quality>=8)return 'Catalogue maxed'
 if(id==='audit'&&!carry)return 'No outstanding alerts'
 if(id==='trials'&&carry>=24)return 'Pipeline full'
 if(id==='migrate'&&!carry)return x.sector==='aiglobal'?'Run trials first':'Run pilots first'
 if(id==='harden'&&quality>=5)return 'Reliability maxed'
 if(id==='course'&&quality>=8)return 'Course quality maxed'
 return ''
}
