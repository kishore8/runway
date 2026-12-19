// A request can fail without the investor walking away. Display unconditional
// probabilities from the same distribution the engine samples.
type Position = {
  months:number, growth:number, confidence:number, promise:number,
  alternatives:number, arrears:boolean, filings:number, stressed:boolean,
  relationship:number, profitable:boolean, ownership:number
}
export function negotiation(x:Position){
  const limit=(n:number,low:number,high:number)=>Math.min(high,Math.max(low,n))
  const options=x.alternatives>0
  const urgent=x.months<3
  const momentum=x.growth>.08?6:x.growth<-.04?-6:0
  const trust=limit(x.confidence/3,-9,9)+(x.promise-.5)*12
  const trouble=(x.arrears?10:0)+Math.min(12,x.filings*4)+(x.stressed?4:0)
  const relationship=limit(x.relationship/3,-6,6)
  const accept=limit(Math.round(45+(options?25:0)+(urgent?-10:x.profitable?4:0)+momentum+trust+relationship-trouble/2),12,88)
  const walk=Math.round((100-accept)*limit(.30+trouble/100-relationship/100,.12,.65))
  const failure=limit(Math.round(10+trouble-trust/2-relationship/2),3,42)
  const board=limit(Math.round(30+trust+momentum+(urgent?-10:0)+limit((x.ownership-50)/5,-8,8)-trouble/2),5,78)
  const issues=[x.arrears&&'overdue bills',x.filings>0&&'outstanding filings',x.stressed&&'operational strain'].filter(Boolean)
  const backing=trust>=3?'board support':trust<=-3?'low board trust':momentum>0?'sales growth':momentum<0?'falling sales':''
  const reason=issues[0]||backing||''
  return {accept,walk,failure,board,reason,
    leverage:[options&&'competing offer',urgent&&'short runway',reason,Math.abs(relationship)>=3&&'investor history'].filter(Boolean).join(' · '),
    checks:issues.join(' · ')}
}
