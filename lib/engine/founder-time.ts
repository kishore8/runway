// Optional, founder-initiated scenes. Only simulated months advance a commitment.
type Decision = {label:string, note:string, energy:number, buzz:number, bond:number, trust?:number}
type Moment = {title:string, text:string, choices:Decision[]}
type Entry = {month:number, pick:number, note:string}
type Life = {bond:number, entries:Entry[], due:number, payoff?:string,partnerId?:string,partnerName?:string,closing?:string,coveredBy?:string,reader?:string,readerName?:string,legacy?:string}
const choice=(label:string,note:string,energy:number,buzz:number,bond:number,trust=0):Decision=>
 ({label,note,energy,buzz,bond,trust})

export function calendar(s:any){
 if(!s?.clim||!(s.phase==='hq'||s.phase==='garage'&&s.firstOrder))return null
 const life:Life=s.personalTime||{bond:0,entries:[],due:0}
 const n=life.entries.length,wait=Math.max(0,life.due-s.mi)
 const colleague=(s.ppl||[]).find((p:any)=>p.id===s.firstHireId&&!p.gone)
 const friend=colleague?.n||'a friend'
 const buyer=s.firstOrder?.buyer||'a customer'
 const stressed=s.morale<40
 const grew=(s.cities?.length||0)>1
 const backed=!!s.listed||s.own<100
 const partner=life.partnerId&&(s.ppl||[]).find((p:any)=>p.id===life.partnerId&&!p.gone)
 const agreed=life.entries[4]?.pick===0
 const trusted=!!colleague&&colleague.trust>=60
 const touring=life.entries[5]?.pick===1
 const opening=({student:'A classmate sends a photo of the desk where you started.',serial:'You find an old calendar from your last company. Every Sunday is full.',heir:'Someone has left the family shop keys on your desk.',returnee:'A friend from abroad asks if the move was worth it.',quit:'An old colleague asks if you miss having weekends.',sidehustle:'Your old alarm goes off at 9 pm. It used to mean the second job was starting.',laidoff:'You find your old office pass at the bottom of a drawer.'} as Record<string,string>)[s.origin]||'You find the first receipt from '+s.co+'.'
 const reader=n===8?colleague:(s.ppl||[]).find((p:any)=>p.id===life.reader&&!p.gone)
 const firstNight=life.entries[0]?.pick===0
 const invite=life.entries[8]?.pick===0
 const delegated=life.entries[9]?.pick===0
 const scenes:Moment[]=[
  {title:'One chair left',text:'Dinner is on the table. '+buyer+' has offered to introduce you to a buyer tonight. Someone at home asks whether to keep your plate warm.',
   choices:[choice('Put the phone away','I ate with everyone. The buyer had already left.',6,-2,2),
    choice('Take the introduction','The call went well. I ate alone in the kitchen.',-4,5,-1)]},
  {title:'The spare key',text:(life.entries[0]?.pick===0?'They remember the night you put the phone down.':'Your cold dinner has become a running joke.')+' Now someone needs a hand moving house in '+s.city+' on the day of your product demo.',
   choices:[choice('Help with the move','We carried the last box up together. I missed the demo.',2,-2,3),
    choice('Keep the demo','The room was full. The move was over by the time I called.',-3,5,-1)]},
  {title:'A Sunday without the laptop',text:friend+' wants to take a walk. '+(life.bond>0?'There is already a flask of tea by the door.':'It has been a while since anyone asked.'),
   choices:[choice('Take the long way home','For once, nobody asked about revenue.',7,-2,2,colleague?5:0),
    choice('Rehearse the next pitch','We stayed in and rewrote the pitch together.',-2,4,0,colleague?2:0)]},
  {title:'A seat in the front row',text:'It is time to celebrate '+s.co+'. '+(life.bond>=3?'Everyone who helped you start has confirmed.':'A few invitations still say “maybe”.'),
   choices:[choice('Keep it small','We passed around the story of our first customer.',5,0,2,colleague?4:0),
    choice('Invite the press','The photo made the morning news.',-3,6,-1)]},
  {title:'Sunday, in ink',text:opening+' '+(stressed?'The team is running on empty. ':'')+(trusted?friend+' offers to take Sunday calls if you cover Fridays.':'You could put a real closing time on the team calendar.'),
   choices:[choice(trusted?'Agree to the swap':'Protect Sundays',trusted?'We wrote down the handover. Friday is mine.':'I gave everybody the same day off.',stressed?10:5,-2,2,trusted?5:0),
    choice('Keep the phone on','I left my number on the weekend rota.',-4,backed?6:3,-2)]},
  {title:'A ticket for two',text:(grew?'The branch in '+s.cities[1]+' wants you there this weekend.':'A trade fair outside '+s.city+' has a last-minute opening.')+' '+(agreed?'You promised a quiet Sunday.':'There is already a suitcase by the door.'),
   choices:[choice('Send a recorded greeting','We took the early train home and made it for breakfast.',6,-2,2,partner?4:0),
    choice('Go in person',agreed?'I crossed out Sunday in ink. The room went quiet when I called.':'I stayed late talking to potential customers.',-3,grew?7:4,agreed?-4:-1,partner?-8:0)]},
  {title:'Who gets the byline?',text:(touring?'A reporter from the trip':'A reporter who saw the recording')+' wants the story of '+s.co+'. '+(partner?partner.n+' is still answering calls after hours.':life.partnerName?life.partnerName+' has since left. You still have the rota.':'Your first customer remembers the early days.'),
   choices:[choice(partner?'Share the interview with '+partner.n:'Tell the story of the first order','The article opened with the people who made the first delivery possible.',3,2,1,partner?8:0),
    choice('Take the interview alone','Only my name was in the headline.',-2,backed?8:5,-1,partner?-6:0)]},
  {title:'The spare set of keys',text:(agreed&&touring?'Someone has circled the Sunday you missed. ':life.bond>=4?'Your place at the table is set. ':'Nobody expects you before midnight. ')+(partner?partner.n+' asks whether the rota still means anything.':'The team is waiting for your decision about weekend hours.'),
   choices:[choice(agreed&&touring?'Apologise and cover the next shift':'Keep the weekend free','I locked the door and put the keys away.',stressed?9:4,-3,3,partner?6:0),
    choice('Open for one more weekend','I turned the sign back to open.',-5,6,-2,partner?-5:0)]},
  {title:'The photo in the family chat',text:opening+' '+(firstNight?'There is a second photo of you at dinner, phone face down.':'Someone zooms in on your empty chair at that first dinner.')+' Everyone wants to meet there again. '+(reader?reader.n+' offers to hold the phone for the evening.':'The booking and your last customer call overlap.'),
   choices:[choice(reader?'Leave the phone with '+reader.n:'Move the last call to tomorrow','We took the photo again. This time I was in it.',6,-3,3,reader?4:0),
    choice('Keep the call and join by video','Someone propped a screen against the water jug so I could see everyone.',-2,5,-1)]},
  {title:'A name under mine',text:(invite?'The photo is pinned above my desk. ':'I still have the screenshot of dinner. ')+(reader?reader.n+' asks to run the next customer meeting.':life.readerName?life.readerName+' has left. The team asks for a handover.':'Every customer question still lands on my phone.'),
   choices:[choice(reader?'Let '+reader.n+' chair the meeting':'Write the handover together','I left the room before the first question. Nobody called me back in.',3,-2,2,reader?6:0),
    choice('Keep every decision with me','The buyer got an answer in minutes. My phone rang through dinner.',-4,6,-2,reader?-4:0)]},
  {title:'The last train home',text:(delegated?'The handover has had a few months to settle. ':'My number is still the first one people call. ')+(s.handover?.stage==='lost'?'A customer who left wants to talk. ':buyer+' wants to talk about next year. ')+(life.bond>=4?'Someone is waiting at the station.':'Nobody knows what time I am coming home.'),
   choices:[choice('Take the train and call tomorrow','For the length of the journey my phone stayed in my bag.',5,-2,2),
    choice('Stay for the conversation','We drew the next year on a paper napkin. I missed the last train.',-3,6,-1)]}
 ]
 const scene=n===8&&(!life.closing||wait)?null:scenes[n]||null
 if(scene)for(const c of scene.choices){
  c.buzz=Math.max(-Math.floor(s.hype),Math.min(100-s.hype,c.buzz))
  c.energy=Math.min(100-s.morale,c.energy)
 }
 const person=n>=8?reader:n>=5?partner||undefined:colleague
 return {life,n,wait,friend,person,scene:n===4&&!life.payoff?null:scene,total:scenes.length}
}

export function spendTime(s:any,a:any){
 const info=calendar(s)
 if(!info||!info.scene||info.wait||a.i!==info.n||!Number.isInteger(a.k))return 'moment unavailable'
 const pick=info.scene.choices[a.k]
 if(!pick||s.morale+pick.energy<=0||s.hype+pick.buzz<0)return 'insufficient energy or hype'
 const clamp=(v:number)=>Math.max(0,Math.min(100,v))
 s.morale=clamp(s.morale+pick.energy)
 s.hype=clamp(s.hype+pick.buzz)
 if(info.person&&pick.trust)info.person.trust=clamp((info.person.trust??50)+pick.trust)
 const life=info.life
 if(info.n===4&&info.person&&pick.trust&&a.k===0){life.partnerId=info.person.id;life.partnerName=info.person.n}
 if(info.n===8&&info.person){life.reader=info.person.id;life.readerName=info.person.n}
 life.entries.push({month:s.mi,pick:a.k,note:pick.note})
 life.bond+=pick.bond
 life.due=s.mi+(info.n===10?12:info.n===3||info.n===7?6:3)
 s.personalTime=life
 return null
}

export function homecoming(s:any){
 const life:Life|undefined=s.personalTime
 if(!life||s.mi<life.due)return
 if(life.entries.length===8&&!life.closing){
  const partner=life.partnerId&&(s.ppl||[]).find((p:any)=>p.id===life.partnerId&&!p.gone)
  const backed=partner&&partner.trust>=65&&life.entries[7].pick===0
  const rest=life.bond>=4?8:2
  const before=s.morale
  s.morale=Math.min(100,s.morale+rest+(backed?6:0))
  if(backed){partner.xp=(partner.xp||0)+2;life.coveredBy=partner.id}
  const line=backed?partner.n+' ran the shift without calling me. They gained 2 XP.':life.partnerName&&!partner?'I took '+life.partnerName+' off the old rota. I wish we had talked sooner.':life.bond>=4?'This time nobody asked whether I was staying for dinner.':'I came home to a covered plate. Tomorrow I will try again.'
  life.closing=line+' Morale +'+Math.round(s.morale-before)+'.'
  life.due=s.mi+3
  return life.closing
 }
 if(life.entries.length===11&&!life.legacy){
  const reader=life.reader&&(s.ppl||[]).find((p:any)=>p.id===life.reader&&!p.gone)
  const shared=life.entries[9].pick===0
  const home=life.entries[10].pick===0
  const trusted=shared&&reader&&reader.trust>=65
  if(trusted){reader.xp=(reader.xp||0)+4;reader.trust=Math.min(100,reader.trust+4)}
  const before=s.morale,buzz=s.hype
  s.morale=Math.min(100,before+(home&&life.bond>=4?8:home?4:0)+(trusted?4:0))
  s.hype=Math.min(100,buzz+(home?0:6))
  const line=trusted?reader.n+' ran the annual meeting. I took a seat in the audience. +4 XP.':
   shared?'The handover survived a year. Customers now ask for the team by name.':'A year later, I am still the only person who can sign off a deal.'
  life.legacy=line+(home?' There is a place for me in the new family photo.':' I kept the napkin. The figures are fading.')+
   (s.morale>before?' Morale +'+Math.round(s.morale-before)+'.':'')+(s.hype>buzz?' Hype +'+Math.round(s.hype-buzz)+'.':'')
  return life.legacy
 }
 if(life.entries.length!==4||life.payoff)return
 if(life.bond>=4){
  s.morale=Math.min(100,s.morale+12)
  life.payoff='When I came home, the table was full. Nobody needed me to explain the bad week. Up to 12 morale restored.'
 }else{
  s.hype=Math.min(100,s.hype+5)
  life.payoff='A buyer remembered my pitch and called back. I still owe someone a Sunday. Up to 5 hype gained.'
 }
 return life.payoff
}

// Optional real-time commitments. One at a time, no deadlines and no catch-up farming.
export function downtime(s:any){
 if(!s?.clim||s.phase!=='hq')return null
 const people=(s.ppl||[]).filter((p:any)=>p.id&&p.role!=='cofounder'&&!p.gone)
 const mentor=people.find((p:any)=>p.id===s.firstHireId)||people[0]
 const options=[
  {id:'rest',label:'Dinner with phones off',minutes:30,detail:'Restore up to 8 morale',lock:s.morale>=100?'Morale full':''},
  {id:'mentor',label:mentor?'Work alongside '+mentor.n:'Mentor a teammate',minutes:45,detail:'+2 XP and up to 5 trust',lock:mentor?'':'Hire a teammate first'},
  {id:'listen',label:'Interview customers',minutes:60,detail:'Earn up to 4 hype from word of mouth',lock:!s.users?'Find your first customer':s.hype>=100?'Hype full':''}
 ]
 return {options,mentor,current:s.timePlan,last:s.lastTimePlan}
}
export function bookTime(s:any,a:any,now:number){
 const info=downtime(s)
 if(!info||info.current||s.mi!==a.i||!Number.isFinite(now)||now<=0)return 'time unavailable'
 const option=info.options.find(o=>o.id===a.id)
 if(!option||option.lock)return 'activity unavailable'
 if(a.id==='mentor'&&info.mentor?.id!==a.t)return 'teammate changed'
 s.timePlan={id:option.id,label:option.label,until:now+option.minutes*60000,pid:option.id==='mentor'?a.t:undefined}
}
export function finishTime(s:any,now:number){
 const job=s.timePlan
 if(!job||s.phase!=='hq'||!Number.isFinite(now)||!Number.isFinite(job.until)||now<job.until)return
 let note=''
 if(job.id==='listen'){
  const before=s.hype
  s.hype=Math.min(100,s.hype+4)
  note=before>=100?'Customers shared your interview. Hype was already full.':'Customers shared your interview. Hype +'+Math.round(s.hype-before)+'.'
 }else if(job.id==='mentor'){
  const p=(s.ppl||[]).find((x:any)=>x.id===job.pid&&!x.gone)
  if(p){
   const trust=p.trust??50
   p.trust=Math.min(100,trust+5)
   p.mem=(p.mem||[]).concat({mi:s.mi,m:'made time to mentor me',d:p.trust-trust}).slice(-6)
   p.xp=(p.xp||0)+2
   note=p.n+' finished mentoring. +2 XP, +'+Math.round(p.trust-trust)+' trust.'
  }else note='Your teammate left. The session was cancelled.'
 }else if(job.id==='rest'){
  const before=s.morale
  s.morale=Math.min(100,before+8)
  note=before>=100?'Dinner finished. Morale was already full.':'You put the phone away for dinner. Morale +'+Math.round(s.morale-before)+'.'
 }else return
 s.lastTimePlan={note,at:now}
 delete s.timePlan
 return note
}
