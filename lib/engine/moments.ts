import { originFor } from './origins.ts';
/*
 * Moments: small human scenes that fire at real turning points (first customer money,
 * first payday, a cash scare...). They are the emotional heartbeat of building a company.
 * when(S, rec, run): rec = the month that just closed, run = months of cash left (or null).
 * lines(S): [[speaker, text], ...] using the story cast (you, amma, priya, lakshmi, ...).
 */
/* Priya is a friend (your ex tech lead) unless you made her your co-founder: only then does she speak from inside the company */
const cof=(S: any)=>!!(S.flags&&S.flags.priya==='cofounder');
export const MOMENTS = [
  {id:'firstrupee',title:'Your first revenue',when:(S: any,r: any)=>r.rev>0,
   lines:(S: any)=>[['you','The first payment landed. ₹'+Math.round(S.fin.months[S.fin.months.length-1].rev).toLocaleString('en-IN')+'. I screenshotted the SMS.'],['amma','Beta, send me that screenshot too. I want to show your aunt. She said startups are for rich boys.'],['you','It is not much, Amma.'],['amma','It is yours. That is what matters. Eat something.']]},
  {id:'firstpayday',title:'Payday',when:(S: any,r: any)=>r.sal>0&&r.heads>1,
   lines:(S: any)=>[['you','Today is the 1st. Someone else\'s rent depends on me for the first time.'],['priya','You know they all checked their bank apps at 9 a.m., right? That is what a salary is.'],['you','I will never be late.'],['priya','Do not promise that. Promise you will tell them early when it is going to be.']]},
  {id:'cashscare',title:'2:07 a.m.',when:(S: any,r: any,run: any)=>run!=null&&run<3&&S.cash>0,
   lines:(S: any)=>[['you','I opened the banking app again. Same number as five minutes ago.'],['lakshmi','Three months is not zero. People raise money with less. But decide this week, not next month.'],['you','What do I cut first?'],['lakshmi','Whatever does not bring a customer or keep one. Start there. And sleep.']]},
  {id:'onelakh',title:'₹1 lakh a month',when:(S: any,r: any)=>r.rev>=100000,
   lines:(S: any)=>[['amma','Your father showed the numbers to the neighbours. He pretended he was not proud.'],['you','He said that?'],['amma','He said "it is a good start". From him, that is a speech.']]},
  {id:'firstprofit',title:'The first profitable month',when:(S: any,r: any)=>r.rev-r.sal-r.ops+(r.other||0)>0&&S.fin.months.length>3,
   lines:(S: any)=>cof(S)?[['priya','Did you see the sheet? We made money this month. Actual money.'],['you','After salaries, rent, servers, all of it.'],['priya','I am not going to cry in the office. I will do it at home.']]
     /* without a co-founder, nobody inside says "we": the family accountant who keeps the books does */
     :[['lakshmi','I closed your books for the month. You made money. Actual money.'],['you','After salaries, rent, servers, all of it?'],['lakshmi','All of it. Frame this one. Then do it again next month.']]},
  {id:'tenpeople',title:'Ten people',when:(S: any,r: any)=>r.heads>=10,
   lines:(S: any)=>[['you','Ten people now. When I started, I could carry all of this in my head.'],['priya','You cannot anymore. This is the part where you stop being the best player and start building the team.'],['you','I miss shipping code.'],['priya','You will. Just not this week.']]},
  {id:'lowmorale',title:'The quiet office',when:(S: any,r: any)=>S.morale<30,
   lines:(S: any)=>[cof(S)?['priya','The team is tired. Nobody says it, but you can hear it in the standups.']:['priya','I dropped by your office. Your team looks tired. Nobody says it, but I could see it.'],['you','I keep asking for one more push.'],['priya','Give them a real day off and tell them the truth about where '+(cof(S)?'we stand':'the company stands')+'. People can handle bad news. They cannot handle silence.']]},
  {id:'oneyear',title:'One year',when:(S: any,r: any)=>S.fin.months.length>=12,
   lines:(S: any)=>[['amma',originFor(S.origin||'laidoff',S.country).mom],['you','I did not know what to do.'],['amma','You did the hardest part. You started. Come home on Sunday, I am making what you like.']]},
];
