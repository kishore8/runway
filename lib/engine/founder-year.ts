type Request={line:string,move:string,need:number,kept:string,missed:string}
const requests:Record<string,Request>={
 ambitious:{line:'Let me lead the next demo. Can we rehearse twice?',move:'coach',need:2,kept:'took the stage alone and handled every question.',missed:'watched you give the demo and stopped asking for the mic.'},
 restless:{line:'I need a launch I can own. Will you spend a weekend shipping it with me?',move:'rush',need:1,kept:'shipped the prototype and sent the first customer a personal thank-you.',missed:'took the prototype to a weekend hackathon instead.'},
 perfectionist:{line:'The last release went out untested. Can we sit down for two reviews?',move:'coach',need:2,kept:'caught a billing error before the release.',missed:'spent the night fixing a billing error alone.'},
 loyal:{line:'Everyone watches when you leave. Could you go home on time twice?',move:'home',need:2,kept:'started a team dinner where nobody brings a laptop.',missed:'cancelled another dinner to cover the late shift.'},
 steady:{line:'Can we do a handover together? I want to take Friday off.',move:'coach',need:1,kept:'took Friday off. The handover worked.',missed:'spent Friday answering calls from the train.'}
}
function request(p:any){return requests[p.tr]||requests.steady}
function record(y:any,mi:number,line:string){
 y.last=line
 y.journal=[...(y.journal||[]),{month:mi-y.start+1,line}].slice(-16)
}
function resolvePromise(s:any,y:any){
 const deal=y.deal
 if(!deal||deal.result)return
 const p=s.ppl?.find((x:any)=>x.id===deal.pid)
 if(!p){
  deal.result='left'
  return deal.name+' left before the agreement came due.'
 }
 const kept=deal.count>=deal.need
 deal.result=kept?'kept':'broken'
 p.trust=cap((p.trust??50)+(kept?10:-12))
 if(kept)p.xp=(p.xp||0)+8
 const text=deal.name+' '+(kept?deal.kept:deal.missed)
 return text+(kept?' +10 trust, +8 XP.':' −12 trust.')
}
export const tracks=[
 {id:'home',name:'Back for dinner',goal:'Keep four evenings free and finish with 60 morale.'},
 {id:'crew',name:'Build a leader',goal:'Coach a teammate four times and finish with 70 trust in your lead.'},
 {id:'local',name:'Own the neighbourhood',goal:'Win a local partnership and grow monthly revenue by 50%.'}
]
const districts:Record<string,string>={
 Kochi:'Fort Kochi ferry stop',Bengaluru:'Church Street',Hyderabad:'HITEC City',
 Mumbai:'Bandra promenade',Chennai:'Marina Beach',Pune:'FC Road',Kolkata:'Park Street',
 'Delhi NCR':'Connaught Place',Ahmedabad:'Sabarmati riverfront',Jaipur:'Johari Bazaar',
 Lucknow:'Hazratganj',Indore:'Sarafa Bazaar',Chandigarh:'Sector 17 Plaza',
 Coimbatore:'Race Course Road',Bhubaneswar:'Ekamra Haat',Nagpur:'Sitabuldi'
}
function lead(s:any){
 const people=s.ppl||[]
 return people.find((p:any)=>p.id===s.founderYear?.lead)??people[0]
}
const cap=(n:number)=>Math.max(0,Math.min(100,n))
export function view(s:any,revenue:number){
 const y=s.founderYear,p=lead(s),age=y?s.mi-y.start:0
 const place=districts[s.city]||s.city+' town centre'
 const target=y?.target??Math.max(1,Math.ceil(revenue*1.5))
 const trust=p?.trust??50
 const pitch=(age===3||age===8)&&!y?.won&&!y?.closed
 const floor=trust>=70?1:trust>=50?2:3
 const unit=y?.unit??Math.min(1e8,Math.max(5000,Math.round(revenue*.04)))
 const coaching=y?.lead===p?.id?(y?.coach||0):0
 const goals=y?.id==='home'?[['Evenings home',y.home,4],['Morale',Math.floor(s.morale),60]]:
  y?.id==='crew'?[['Coaching sessions',coaching,4],['Lead trust',p?trust:0,70]]:
  [['Local partner',y?.won?1:0,1],['Revenue',Math.floor(revenue),target]]
 const actions=[
  {id:'home',label:'Keep dinner plans',effect:'good for morale, hard on hype'},
  ...(p?[{id:'coach',label:'Coach '+p.n,effect:'good for their trust and skill, hard on hype'}]:[]),
  ...(y?.lastRush!==s.mi-1?[{id:'rush',label:'Work the weekend',effect:'good for hype, hard on morale, one month to recover'}]:[])
 ]
 const invitation=p&&age>=1&&age<=3&&!y?.deal&&y?.used!==s.mi?
  {...request(p),pid:p.id,name:p.n,trait:p.tr||'steady'}:null
 return {invitation,trust,tracks,age,place,goals,pitch,floor,unit,actions,lead:p?.n,rival:s.rival?.n||'A rival',
   complete:goals.every(([,n,t])=>Number(n)>=Number(t))}
}
export function choose(s:any,a:any,revenue:number,pay:(v:number)=>boolean){
 if(a.i!==s.mi)return 'The month changed. Review the new choices.'
 const y=s.founderYear,q=view(s,revenue),p=lead(s)
 if(!y||y.done){
  if(a.t&&a.t!=='start')return 'Review the next challenge.'
  const track=tracks.find(t=>t.id===a.id)
  if(!track||track.id===y?.id&&y.success)return 'Choose another challenge.'
  s.founderYear={start:s.mi,id:a.id,name:track.name,home:0,coach:0,lead:p?.id,unit:q.unit,
    target:Math.max(1,Math.ceil(revenue*1.5)),last:'You have twelve months. Choose your first move.'}
  return
 }
 if(a.t==='start')return 'Challenge already started.'
 if(y.used===s.mi||q.age>=12)return 'You have already made your move.'
 if(a.id==='promise'){
  if(!q.invitation||a.r!==p.id)return 'That conversation is no longer available.'
  y.deal={...q.invitation,count:0}
  record(y,s.mi,'You gave '+p.n+' your word. The deadline is the end of month 6.')
  return
 }
 if(a.id==='bid'&&q.pitch){
  if(![1,2,3].includes(a.v)||a.budget!==a.v*q.unit||a.v<= (y.offer||0))return 'Check the bid before submitting.'
  if(a.v<q.floor){
   if(y.offer){
    y.closed=true
    y.last='The organisers declined your final bid. You still have time for a team or family decision.'
    return
   }
   y.offer=a.v
   y.last='The organisers want a bigger guarantee. Raise your bid or spend the month elsewhere.'
   return
  }
  if(!pay(a.budget))return 'Keep one month of expenses in reserve.'
  y.won=true
  y.open=s.mi
  s.hype=cap(s.hype+15)
  y.last='Your team won the showcase at '+q.place+'. Extra visitors arrive for three months.'
 }else if(a.id==='home'){
  y.home++
  s.morale=cap(s.morale+7)
  s.hype=cap(s.hype-3)
  y.last=y.lastRush===s.mi-1?'“I thought you’d cancel again.” You leave the phone in your bag.':'You make it home before dinner. The team follows your example.'
 }else if(a.id==='coach'&&p){
  y.coach=y.lead===p.id?y.coach+1:1
  y.lead=p.id
  p.xp=(p.xp||0)+5
  p.trust=cap((p.trust??50)+6)
  s.hype=cap(s.hype-2)
  y.last=p.n+(p.trust>=70?' volunteers to run the next partner meeting.':' rehearses the pitch with you after lunch.')
 }else if(a.id==='rush'&&q.actions.some(x=>x.id==='rush')){
  y.lastRush=s.mi
  s.hype=cap(s.hype+9)
  s.morale=cap(s.morale-7)
  y.last='The demo ships. A message from home reads “Should we stop saving you a seat?”'
 }else return 'That move is unavailable.'
 if(y.deal&&!y.deal.result&&a.id===y.deal.move&&y.deal.pid===p?.id)y.deal.count++
 record(y,s.mi,y.last)
 y.used=s.mi
}
export function step(s:any,revenue:number){
 const y=s.founderYear
 if(!y||y.done||y.checked===s.mi)return
 y.checked=s.mi
 y.offer=0
 y.closed=false
 const q=view(s,revenue)
 if((q.age===4||q.age===9)&&!y.won){
  s.hype=cap(s.hype-4)
  record(y,s.mi,q.rival+' booked the showcase at '+q.place+'. You lost 4 hype.')
  return y.last
 }
 if(q.age===6){
  const outcome=resolvePromise(s,y)
  const p=lead(s)
  if(outcome)record(y,s.mi,outcome)
  if(!p||y.deal?.result==='left')return outcome
  const stays=(p.trust??50)>=(p.tr==='restless'?70:p.tr==='loyal'?50:60)
  p.trust=cap((p.trust??50)+(stays?4:-4))
  y.last=p.n+(stays?' turned down an interview with '+q.rival+' and gained 4 trust.':' took a call from '+q.rival+'. Trust fell by 4.')
  record(y,s.mi,y.last)
  return outcome?outcome+' '+y.last:y.last
 }
 if(q.age<12)return
 y.done=true
 y.success=q.complete
 y.results=q.goals
 y.last=q.complete?'Year complete. Your team earned 8 morale.':'Year ended short of the goal. Try another approach.'
 const history=s.founderHistory||{years:0,wins:0,records:[]}
 history.years++
 if(q.complete)history.wins++
 history.records=[{name:y.name,success:y.success,city:s.city,partner:!!y.won,promise:y.deal?.result},...history.records].slice(0,5)
 s.founderHistory=history
 if(q.complete)s.morale=cap(s.morale+8)
 return y.last
}
