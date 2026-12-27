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
export function challenge(s:any){
 const target=team(s).sort((a:any,b:any)=>score(b,s)-score(a,s))[0]
 const {bar,streak}=pressure(s)
 const ready=target&&score(target,s)>=bar
 return {target,title:brief(s)[0]+' against '+s.rival.n,
 detail:(streak?'They know your pitch. ':'')+(ready?'You have the edge. ':'They have the edge. ')+
 'Win customers up to capacity and 5 trust. A loss costs 3 trust but earns 4 XP. Experience, trust and morale count.'}
}
export function settleField(s:any,j:any,capacity:number){
 if(j.id==='rest'){
  s.morale=Math.min(100,s.morale+15)
  return 'The team took time off. Morale rose by 15, up to 100.'
 }
 const p=team(s).find((p:any)=>p.id===j.pid)
 if(!p)return 'The lead left before the pitch. The booking fee was spent.'
 if(!s.rival?.n||opponent(s)!==j.opponent)return 'The rival moved on. The booking fee was spent.'
 const {bar,streak}=pressure(s)
 const win=score(p,s)>=bar
 const won=win?Math.max(0,Math.min(Math.floor(capacity-s.users),Math.round(40+s.users*.015))):0
 s.users+=won
 s.campus.contest={opponent:j.opponent,month:s.mi,wins:win?Math.min(3,streak+1):0}
 const d=win?5:-3
 p.trust=Math.min(100,Math.max(0,(p.trust??50)+d))
 p.xp=(p.xp||0)+(win?2:4)
 const comeback=win&&p.lastPitchLoss===j.opponent
 if(win)delete p.lastPitchLoss
 else p.lastPitchLoss=j.opponent
 const m=(comeback?'backed me again after losing to ':win?'trusted me to beat ':'sent me into a tough pitch against ')+s.rival.n
 p.mem=[...(p.mem||[]),{mi:s.mi,m,d}].slice(-6)
 return p.n+(win?(comeback?' “This time we did it.” ':' “They chose us.” ')+(won?won+' new customers.':'No spare capacity.')+' +5 trust, +2 XP.':' “I know what to change next time.” −3 trust, +4 XP.')
}
