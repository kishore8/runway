type Event={t:string,k?:string,title?:string,sub?:string}
// Only combine thresholds from the same server response. Receipts and personal stories stand alone.
export function awardBatch(events:Event[]){
 const growth=(e:Event)=>e.t==='celebrate'&&(e.k==='arr'||e.k==='team'||
    (e.k==='users'&&e.sub?.endsWith(' is growing')&&!e.title?.startsWith('First payment')))
 const wins=events.filter(growth)
 if(wins.length<2)return events
 const largest=new Map(wins.map(e=>[e.k,e]))
 const [headline,...others]=[...largest.values()]
 const summary=others.length?{...headline,sub:others.map(e=>e.title).join(' · ')}:headline
 return events.flatMap(e=>e===wins[0]?[summary]:growth(e)?[]:[e])
}
export function chapters(s:{co:string,city:string,mi:number,firstOrder?:{buyer?:string},firstHireId?:string,ppl?:{id:string,n:string}[]}){
 const first=s.firstHireId&&s.ppl?.find(p=>p.id===s.firstHireId)
 return [s.firstOrder?.buyer?'First sale · '+s.firstOrder.buyer:s.city,
  first?'First hire · '+first.n:null,s.co+' · Month '+(s.mi+1)].filter((t):t is string=>!!t)
}
