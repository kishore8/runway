// Forecast at today's revenue and operating costs. Walk payment changes, not individual months.
type Loan = { k:string; left:number; emi?:number; share?:number }
function instalment(l:Loan,revenue:number){
 return Math.max(0,l.k==='debt'?l.emi||0:Math.round(revenue*(l.share||0)))
}
export function paymentDue(l:Loan,revenue:number){
 return Math.min(Math.max(0,l.left),instalment(l,revenue))
}
export function cashHorizon(cash:number,burn:number,revenue:number,loans:Loan[]=[]){
 if(!loans.length)return {months:cash<0?0:burn>0?cash/burn:null,debt:0}
 const schedule=loans.map(l=>({left:l.left,pay:instalment(l,revenue)})).filter(l=>l.left>0&&l.pay>0)
 const debt=schedule.reduce((sum,l)=>sum+Math.min(l.pay,l.left),0)
 let elapsed=0
 if(cash<0)return {months:0,debt}
 for(;;){
  let rate=burn,span=Infinity
  for(const l of schedule){
   if(l.left<=0)continue
   rate+=Math.min(l.left,l.pay)
   span=Math.min(span,Math.max(1,Math.floor(l.left/l.pay)))
  }
  // Future instalments can only fall. A surplus now covers the remaining schedule.
  if(rate<=0)return {months:null,debt}
  if(span===Infinity||cash<rate*span)return {months:elapsed+cash/rate,debt}
  cash-=rate*span
  elapsed+=span
  for(const l of schedule)l.left=Math.max(0,l.left-l.pay*span)
 }
}
