// Keep the founder and a mix of roles visible when a phone is under load.
export function crowd(roles:string[],mobile:boolean,slow:boolean){
 const limit=slow?8:14
 if(!mobile||roles.length<=limit)return roles
 const selected=Array.from(new Set(roles)).slice(0,limit)
 const seen=new Set<string>()
 for(const role of roles){
  if(selected.length===limit)break
  if(seen.has(role))selected.push(role)
  seen.add(role)
 }
 if(roles.includes('visitor')&&!selected.includes('visitor'))selected[limit-1]='visitor'
 return selected
}
export function traffic(n:number,mobile:boolean,slow:boolean){
 return mobile?Math.min(n,slow?7:12):n
}

// Ignore isolated tab switches. Sustained very slow frames must still lower quality.
export function frameCost(ms:number,consecutive:number,hidden:boolean){
 if(hidden||ms<=0)return 0
 if(ms<=250)return ms
 return consecutive>=3?100:0
}
