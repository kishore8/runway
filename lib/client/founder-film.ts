// A short chronological cut of the player's own company journal.
export type Page={id:string;mi:number;title:string;name:string;line:string;who:string;own:number;users:number;cash:number}
export function highlights(pages:Page[]){
 const valid=pages.filter(p=>p&&typeof p.id==='string'&&p.title&&p.line&&Number.isFinite(p.mi))
 if(valid.length<2)return []
 const chosen=new Set<Page>([valid[0],valid[valid.length-1]])
 const latest=[...valid].reverse()
 for(const pattern of [/^home-/,/^(handover-|partner-|rescue-|left-|mentor-|first-launch)/,/^(ipo|stage-)/,/^(campus|branch|five)/]){
  const page=latest.find(p=>pattern.test(p.id))
  if(page)chosen.add(page)
 }
 return valid.filter(p=>chosen.has(p)).sort((a,b)=>a.mi-b.mi)
}
