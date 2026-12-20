// One customer handover per company. No new clock, random draws or pending choices.
type Employee = {
 id:string; n:string; trust:number; gone?:boolean
 career?:{stage:string; kept:boolean}
}
type Company = {
 mi:number; users:number; staff?:Record<string,number>; ppl?:Employee[]
 rival?:{n:string;fr?:unknown}; frRival?:unknown
}
export type Handover = {
 name:string; rival:string; role:string; job:string; target:number; at:number
 stage:'open'|'lost'|'held'|'recovered'|'closed'|'cancelled'
 line?:string; lost?:number; lead?:string
}
export function coverage(s:Company,h:Handover){
 const lead=s.ppl?.find(p=>!p.gone&&p.career?.stage==='lead'&&p.career.kept&&p.trust>=70)
 return {lead,filled:(s.staff?.[h.role]||0)>=h.target}
}
export function handoverNote(s:Company,h:Handover){
 if(h.stage!=='open'&&h.stage!=='lost')return h.line||''
 const {lead,filled}=coverage(s,h)
 const left=Math.max(0,h.at-s.mi)
 const reason=lead?lead.n+' can cover the handover.':filled?'The team has filled the vacancy.':
  'Restore '+h.job+' staffing to '+h.target+' or retain a lead with a kept promise and 70+ trust.'
 return (h.stage==='open'?h.name+' is pitching your customers for '+h.rival+'.':'You can still win back some of the '+h.lost+' customers who left.')+
  ' '+reason+' Review in '+left+' month'+(left===1?'':'s')+'.'
}
// The caller applies the returned effect once. Terminal stages remain in the save for the ending.
export function reviewHandover(s:Company,h:Handover){
 if(h.stage!=='open'&&h.stage!=='lost')return
 if(s.rival?.n!==h.rival||s.rival.fr||s.frRival){
  h.stage='cancelled'
  h.line='The contest with '+h.rival+' ended when the competition changed.'
  return
 }
 if(s.mi<h.at)return
 const {lead,filled}=coverage(s,h)
 const recovery=h.stage==='lost'
 if(lead||filled){
  h.stage=recovery?'recovered':'held'
  h.lead=lead?.id
  const why=lead?'You kept your promise to '+lead.n+'. They called the customers personally.':'You filled the gap in the team before the review.'
  const gained=recovery?Math.ceil((h.lost||0)/2):0
  h.line=why+' '+(recovery?gained+' customers came back.':h.name+' could not win the group away.')
  return {users:gained,morale:2,lead}
 }
 const lost=Math.max(0,Math.min(Math.floor(s.users*.02),500))
 if(recovery||!lost){
  h.stage='closed'
  h.line=recovery?'The customers signed a longer contract with '+h.rival+'. The vacancy was still open.':'The offer expired without a switch.'
  return {users:0,morale:0,lead:undefined}
 }
 h.stage='lost'
 h.lost=lost
 h.at=s.mi+3
 h.line=lost+' customers moved to '+h.rival+' while the vacancy was open.'
 return {users:-lost,morale:0,lead:undefined}
}
