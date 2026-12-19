// Optional, founder-initiated scenes. Only simulated months advance a commitment.
type Decision = {label:string, note:string, energy:number, buzz:number, bond:number, trust?:number}
type Moment = {title:string, text:string, choices:Decision[]}
type Entry = {month:number, pick:number, note:string}
type Life = {bond:number, entries:Entry[], due:number, payoff?:string}
const choice=(label:string,note:string,energy:number,buzz:number,bond:number,trust=0):Decision=>
 ({label,note,energy,buzz,bond,trust})

export function calendar(s:any){
 if(!s?.clim||!(s.phase==='hq'||s.phase==='garage'&&s.firstOrder))return null
 const life:Life=s.personalTime||{bond:0,entries:[],due:0}
 const n=life.entries.length,wait=Math.max(0,life.due-s.mi)
 const colleague=(s.ppl||[]).find((p:any)=>p.id===s.firstHireId&&!p.gone)
 const friend=colleague?.n||'a friend'
 const buyer=s.firstOrder?.buyer||'a customer'
 const scenes:Moment[]=[
  {title:'One chair left',text:'Dinner is on the table. '+buyer+' has offered to introduce you to a buyer tonight. Someone at home asks whether to keep your plate warm.',
   choices:[choice('Put the phone away','I ate with everyone. The buyer had already left.',6,-2,2),
    choice('Take the introduction','The call went well. I ate alone in the kitchen.',-4,5,-1)]},
  {title:'The spare key',text:(life.entries[0]?.pick===0?'They remember the night you put the phone down.':'Your cold dinner has become a running joke.')+' Now someone needs a hand moving house in '+s.city+' on the day of your product demo.',
   choices:[choice('Help with the move','We carried the last box up together. I missed the demo.',-2,-2,3),
    choice('Keep the demo','The room was full. The move was over by the time I called.',-3,5,-1)]},
  {title:'A Sunday without the laptop',text:friend+' wants to take a walk. '+(life.bond>0?'There is already a flask of tea by the door.':'It has been a while since anyone asked.'),
   choices:[choice('Take the long way home','For once, nobody asked about revenue.',7,-2,2,colleague?5:0),
    choice('Rehearse the next pitch','We stayed in and rewrote the pitch together.',-2,4,0,colleague?2:0)]},
  {title:'A seat in the front row',text:'It is time to celebrate '+s.co+'. '+(life.bond>=3?'Everyone who helped you start has confirmed.':'A few invitations still say “maybe”.'),
   choices:[choice('Keep it small','We passed around the story of our first customer.',5,0,2,colleague?4:0),
    choice('Invite the press','The photo made the morning news.',-3,6,-1)]}
 ]
 return {life,n,wait,friend,person:colleague,scene:scenes[n]||null}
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
 life.entries.push({month:s.mi,pick:a.k,note:pick.note})
 life.bond+=pick.bond
 life.due=s.mi+(info.n===3?6:3)
 s.personalTime=life
 return null
}

export function homecoming(s:any){
 const life:Life|undefined=s.personalTime
 if(!life||life.entries.length!==4||life.payoff||s.mi<life.due)return
 if(life.bond>=4){
  s.morale=Math.min(100,s.morale+12)
  life.payoff='When I came home, the table was full. Nobody needed me to explain the bad week. Up to 12 morale restored.'
 }else{
  s.hype=Math.min(100,s.hype+5)
  life.payoff='A buyer remembered my pitch and called back. I still owe someone a Sunday. Up to 5 hype gained.'
 }
 return life.payoff
}
