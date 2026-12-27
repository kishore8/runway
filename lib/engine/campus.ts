import { challenge, fee } from './field-work.ts'
import { canBook } from './on-air.ts'
// Paid orders reserve their plot. Only active jobs own a crew. Process finish
// times in order so a long offline interval can complete multiple jobs per crew.
export const queueLimit=3
export function queue(s:any){
  return s.b.filter((b:any)=>b.queued).sort((a:any,b:any)=>a.queued-b.queued)
}
// Let a completed capacity or service change run for one game month before repeating it.
export function responding(s:any,type:string){
  return s.b.some((b:any)=>b.t===type&&(b.up||b.queued||
    (typeof b.completedAt==='number'&&s.clock-b.completedAt<120)))
}
export function schedule(s:any,b:any,duration:number){
  if(s.b.filter((x:any)=>x.up).length<s.builders){b.up=s.clock+duration;return}
  s.orderSeq=(s.orderSeq||0)+1
  b.queued=s.orderSeq
  b.duration=duration
}
export function work(s:any,credit:number,finish:(b:any)=>void){
  const end=s.clock+credit
  let start=s.clock
  for(;;){
    const active=s.b.filter((b:any)=>b.up)
    if(active.length<s.builders){
      const next=queue(s)[0]
      if(next){
        next.up=start+next.duration
        delete next.queued
        delete next.duration
        continue
      }
    }
    const first=active.reduce((a:any,b:any)=>!a||b.up<a.up?b:a,null)
    if(!first||first.up>end)break
    start=first.up
    first.up=0
    first.lvl++
    first.completedAt=s.clock
    finish(first)
  }
  if(credit)for(const b of s.b)if(b.up)b.up-=credit
}

export const stages=['Neighbourhood shop','Dark store','Automated dark store','Regional fulfilment centre','Robotic warehouse','Robotic warehouse II','Robotic warehouse III']
export const projects=[
  {id:'field',site:['hq'],name:'Founder’s office',title:'Challenge a rival',detail:'',cost:28000,seconds:40},
  {id:'rest',site:['hq'],name:'Founder’s office',title:'Cancel a promotion for time off',detail:'For morale, once they are back. Against hype: the promotion was already announced. Not again for three months.',cost:0,seconds:30},
  {id:'research',site:['lab'],name:'Research centre',title:'Prototype a better product',detail:'Add 4 percentage points to launch odds per tier, up to the launch cap.',cost:80000,seconds:45},
  {id:'academy',site:['acad'],name:'Employee academy',title:'Mentor a teammate',detail:'Your least experienced teammate earns 6 XP and 3 trust.',cost:32000,seconds:30},
  {id:'podcast',site:['mkt','studio'],name:'Marketing studio',title:'Book a founder podcast',detail:'Return to the microphone with a fresh offer. Available six months after your last appearance.',cost:60000,seconds:25},
  {id:'campaign',site:['mkt','studio'],name:'Marketing studio',title:'Run a local campaign',detail:'Win new customers within available capacity. Higher hype and better studios draw a larger crowd.',cost:42000,seconds:35},
  {id:'break',site:['cafe','gym'],name:'Campus amenities',title:'Host a team afternoon',detail:'Restore 6 morale and 2 trust for each teammate.',cost:25000,seconds:25},
  {id:'supply',site:['wh','hub'],name:'Supplier network',title:'Audit your suppliers',detail:'Cut direct costs by 0.5% of revenue per tier while a supplier is signed.',cost:90000,seconds:50},
  ...['eng','rep','sup'].map((r,i)=>({id:'bot'+r,site:['ai'],name:'AI factory',title:['Engineering agent','Sales agent','Support agent'][i],detail:['Improve product strength.','Help the sales team close deals.','Handle more customer requests.'][i],cost:115000,seconds:60}))
]
export const signed=(s:any)=>Object.values(s.chain||{}).some((x:any)=>x?.o!=null)
export const trainee=(s:any)=>(s.ppl||[]).filter((p:any)=>p.role!=='cofounder'&&(p.xp||0)<42).sort((a:any,b:any)=>(a.xp||0)-(b.xp||0))[0]
/** `revenue` is a month of sales: what a public challenge costs to book follows it. */
export function projectOptions(s:any,revenue=0){
  const c=s.campus||{}, jobs:any[]=c.jobs||[]
  return projects.filter(p=>p.id==='field'?s.rival?.n:p.id==='rest'?s.morale<=25:true).filter(p=>p.id!=='podcast'||(s.broadcast && canBook(s))).map(p=>{
    const role=p.id.startsWith('bot')?p.id.slice(3):''
    const level=s.b.reduce((n:number,b:any)=>p.site.includes(b.t)&&!b.up&&!b.queued?Math.max(n,b.lvl):n,0)
    const rank=c[p.id]||0
    const active=jobs.find(j=>j.id===p.id)
    const blocked=jobs.some(j=>j.site===p.name)
    const duel=p.id==='field'?challenge(s):null
    const repeat=!!duel||p.id==='rest'||p.id==='break'||p.id==='campaign'||p.id==='academy'
    const max=role?1:Math.min(3,level)
    const target=duel?duel.target:p.id==='academy'?trainee(s):null
    const lock=active?'In progress':blocked?'Facility busy':!level?'Build first':
      duel&&!target?'Hire a teammate':
      p.id==='rest'&&!(s.hype>=5)?'Need 5 hype':
      !repeat&&rank>=max?(role||rank>=3?'Complete':'Upgrade first'):
      role&&!s.staff?.[role]?'Hire a supervisor':
      p.id==='supply'&&!signed(s)?'Sign a supplier':
      p.id==='academy'&&!target?'No trainees':
      repeat&&(c.cool?.[p.id]||0)>s.mi?c.cool[p.id]-s.mi===1?'Next month':'Ready in '+(c.cool[p.id]-s.mi)+' mo':''
    return {...p,...duel,role,rank,level,active,lock,target,
      seconds:Math.ceil(p.seconds/(1+.15*Math.max(0,level-1))),
      price:duel?fee(revenue):Math.round(p.cost*(s.infl||1)*(repeat?1:1+rank*.5))}
  })
}
