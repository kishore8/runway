type Row={me?:boolean,key?:string,name:string,week?:number|null,seasonGrowth?:number|null}
// Rank order comes from the server. A pinned rival takes priority over the nearest ranked neighbour.
export function chase(rows:Row[],season:boolean,key?:string){
 const field=season?'seasonGrowth':'week'
 const index=rows.findIndex(r=>r.me)
 if(index<0||!Number.isFinite(rows[index][field]))return null
 const other=(r:Row)=>!r.me&&!!r.key&&Number.isFinite(r[field])
 const pinned=key&&rows.find(r=>r.key===key&&other(r))
 const rival=pinned||rows.slice(0,index).reverse().find(other)||rows.slice(index+1).find(other)
 if(!rival)return null
 const delta=rows[index][field]!-rival[field]!
 const points=Math.abs(delta)*100
 const gap=points<.05?'under 0.05':String(+points.toFixed(2))
 return {key:rival.key!,name:rival.name,pinned:!!pinned,
  label:delta===0?'Tied on growth':(delta>0?'Ahead by ':'Behind by ')+gap+' percentage point'+(gap==='1'?'':'s')}
}
