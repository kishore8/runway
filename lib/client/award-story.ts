type Event={t:string,k?:string,title?:string,sub?:string}
const size=(e:Event)=>e.k==='arr'||e.k==='team'||(e.k==='users'&&!e.title?.startsWith('First payment'))
/** Growth steps arrive in several answers from the server when months are closed quickly. One that is still waiting its turn,
 *  or on screen, takes the newer step, so 100, 1,000 and 10,000 customers never stop the game three times.
 *  Changes the queue, or the one on screen; true when the one on screen changed and has to be drawn again. */
export function addAward<T extends Omit<Event,'t'>>(queue:T[],active:T|null,e:T):boolean{
 const grows=size(e as any)
 if(grows&&active&&active.k===e.k&&size(active as any)){active.title=e.title;return true}
 const waiting=grows?queue.find(m=>size(m as any)):undefined
 if(!waiting){queue.push({...e});return false}
 if(waiting.k===e.k)waiting.title=e.title
 else{
  const more=(waiting.sub||'').split(' · ').filter(Boolean)
  if(more.length<3&&!more.includes(e.title||''))waiting.sub=[...more,e.title].join(' · ')
 }
 return false
}
// Thresholds in one server response become one win. Receipts and personal stories stand alone.
export function awardBatch(events:Event[]){
 const growth=(e:Event)=>e.t==='celebrate'&&size(e)&&(e.k!=='users'||!!e.sub?.endsWith(' is growing'))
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
