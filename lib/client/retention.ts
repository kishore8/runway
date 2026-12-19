// Wilson score interval for a binomial proportion. Targets are percentages.
export function readout(count:number,total:number,target:number){
 if(!Number.isSafeInteger(count)||!Number.isSafeInteger(total)||count<0||count>total)
  return 'Check cohort counts'
 if(!total)return 'Waiting for players'
 const p=count/total,z=1.96,k=z*z/total
 const center=(p+k/2)/(1+k)
 const half=z*Math.sqrt((p*(1-p)+k/4)/total)/(1+k)
 const low=Math.max(0,center-half)*100,high=Math.min(1,center+half)*100
 const verdict=total<50?'Early sample':low>target?'Above target':high<target?'Below target':'Inconclusive'
 return verdict+' · 95% interval '+low.toFixed(1)+'–'+high.toFixed(1)+'%'
}
