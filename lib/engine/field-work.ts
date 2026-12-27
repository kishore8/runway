// The rival is a snapshot. Only this company's team and customer count can change.
const briefs:Record<string,[string,string]>={
 gaming:['Host a player tournament','sup'],insure:['Run a claims clinic','law'],
 deeptech:['Demonstrate a flight','eng'],aiglobal:['Demo a live agent','eng'],
 qcom:['Race the delivery clock','ops'],food:['Host a tasting','ops'],
 saas:['Run a migration workshop','eng'],edtech:['Teach a sample class','des'],
 upi:['Visit local merchants','rep']
}
const brief=(s:any)=>briefs[s.sector]||['Pitch a local customer','rep']
export const opponent=(s:any)=>JSON.stringify([s.rival?.n,s.rival?.fr])
function score(p:any,s:any){
 return (p.trust??50)*.4+Math.min(20,p.xp||0)+(p.role===brief(s)[1]?10:0)+s.morale*.3
}
function pressure(s:any){
 const prev=s.campus?.contest
 const streak=prev?.opponent===opponent(s)&&s.mi-prev.month<6?prev.wins:0
 return {streak,bar:26+40*(s.rival?.str??.35)+6*streak}
}
const team=(s:any)=>(s.ppl||[]).filter((p:any)=>p.id&&!p.gone&&p.role!=='cofounder')
/** How likely the pitch is to land, 0.12 to 0.88. Never shown before the choice: the founder reads the team and the rival. */
export const odds=(p:any,s:any)=>Math.min(.88,Math.max(.12,.5+(score(p,s)-pressure(s).bar)/50))
/** The booking follows the size of the company, or by the third year it would be free. */
export const fee=(revenue:number)=>Math.max(28000,Math.min(5e7,Math.round((revenue||0)*.06/1000)*1000))
export function challenge(s:any){
 const target=team(s).sort((a:any,b:any)=>score(b,s)-score(a,s))[0]
 const {streak}=pressure(s)
 return {target,title:brief(s)[0]+' against '+s.rival.n,
 detail:(streak?'They have seen your pitch before. ':'')+'A gamble. It rests on '+(target?target.n:'who')+(target?'':' leads it')+', how much they trust you, how the team feels and how strong '+s.rival.n+' is. '+
 'If it works: customers, and a prouder lead. If not: hype, and their trust in you.'}
}
/** `roll` is a number in [0,1) from the game's own dice. */
export function settleField(s:any,j:any,capacity:number,roll:number){
 if(j.id==='rest'){
  s.morale=Math.min(100,s.morale+15)
  return 'The team took time off. Morale rose by 15, up to 100.'
 }
 const p=team(s).find((p:any)=>p.id===j.pid)
 if(!p)return 'The lead left before the pitch. The booking fee was spent.'
 if(!s.rival?.n||opponent(s)!==j.opponent)return 'The rival moved on. The booking fee was spent.'
 const {streak}=pressure(s),chance=odds(p,s)
 const win=roll<chance
 const won=win?Math.max(0,Math.min(Math.floor(capacity-s.users),Math.round(40+s.users*.015))):0
 s.users+=won
 if(!win)s.hype=Math.max(0,s.hype-4)
 s.campus.contest={opponent:j.opponent,month:s.mi,wins:win?Math.min(3,streak+1):0}
 const d=win?5:-3
 p.trust=Math.min(100,Math.max(0,(p.trust??50)+d))
 p.xp=(p.xp||0)+(win?2:4)
 const comeback=win&&p.lastPitchLoss===j.opponent
 if(win)delete p.lastPitchLoss
 else p.lastPitchLoss=j.opponent
 const m=(comeback?'backed me again after losing to ':win?'trusted me to beat ':'sent me into a tough pitch against ')+s.rival.n
 p.mem=[...(p.mem||[]),{mi:s.mi,m,d}].slice(-6)
 const said=' The chance was about '+Math.round(chance*20)*5+'%.'
 return p.n+(win?(comeback?' “This time we did it.” ':' “They chose us.” ')+(won?won+' new customers.':'No spare capacity.')+' +5 trust, +2 XP.':' “I know what to change next time.” −4 hype, −3 trust, +4 XP.')+said
}
