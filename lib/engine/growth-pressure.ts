// Short, bounded memories. Reading a preview never changes the next outcome.
type Tactic='launch'|'attack'
type Attempt={month:number;tactic:Tactic}
export function recent(history:Attempt[]=[],mi:number){
 return history.filter(x=>x.month<=mi&&mi-x.month<3).slice(-2)
}
export function campaign(history:Attempt[]|undefined,mi:number,tactic:Tactic,thin:number){
 const repeats=recent(history,mi).filter(x=>x.tactic===tactic).length
 const counter=8*repeats
 const stretch=tactic==='launch'?Math.min(16,Math.max(0,thin)*8):0
 return {counter,stretch,penalty:counter+stretch}
}
export function mark(s:any,tactic:Tactic){
 if(s.clim)s.campaignHistory=[...recent(s.campaignHistory,s.mi),{month:s.mi,tactic}].slice(-2)
}
export function commitment(s:any){
 const pledge=s.pledge?.broke
 const partner=s.partnerBreach
 const latest=Math.max(pledge??-100,partner??-100)
 const age=s.mi-latest
 if(!Number.isFinite(age)||age<0||age>=6)return null
 const cut=age<3?6:3
 const reason=latest===partner?'Broken co-founder agreement':'Broken founder pledge'
 return {cut,note:`${reason} · −${cut}% pre-money valuation. Clears in ${6-age} ${age===5?'month':'months'}.`}
}
