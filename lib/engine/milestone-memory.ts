// These figures belong to the event month. Later share issues must not rewrite them.
export type Moment = {kind:'angel'|'round'|'ipo'|'acq'|'broke'|'burnout'|'ousted'|'retire'|'leader'; amount?:number; stake?:number; payout?:number}
export function snapshot(s:any,id:string):Moment|undefined {
 if(id==='opening-angel'){
  const a=s.cap?.find((x:any)=>x.round==='Angel')
  if(a?.amt>0)return {kind:'angel',amount:a.amt,stake:a.p}
 }
 if(id==='ipo')return {kind:'ipo',amount:s.mcap}
 if(id!=='end')return
 if(s.end==='acq')return {kind:'acq',amount:s.sold,payout:s.payout}
 if(s.end==='ipo')return {kind:'ipo',amount:s.mcap}
 if(['broke','burnout','ousted','retire','leader'].includes(s.end))return {kind:s.end}
}

// The most recent public promise can affect the opening bid for six game months.
// A new booking cannot erase a missed promise. A resolved retry can replace it.
export function podcastEvidence(p:any,mi:number){
 if(!p||!Number.isFinite(p.closed)||mi<p.closed||mi-p.closed>=6||
    !['closed','reviewed'].includes(p.stage)||!(p.target>0)||!Number.isFinite(p.served))return
 const met=p.served===p.target && p.answer!=='air:dodge'
 const pct=met?(p.retry?1:3):-3
 const reason=p.answer==='air:dodge'?'Contradictory promises on air':p.retry?'Recovery bookings':'Podcast bookings'
 return {pct,note:`${reason} · ${p.served}/${p.target} fulfilled · ${pct>0?'+':''}${pct}% on the initial valuation.`}
}
