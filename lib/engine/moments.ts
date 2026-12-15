import { originFor } from './origins.ts';
/*
 * Moments: small human scenes that fire at real turning points (first customer money,
 * first payday, a cash scare...). They are the emotional heartbeat of building a company.
 * when(S, rec, run): rec = the month that just closed, run = months of cash left (or null).
 * lines(S): [[speaker, text], ...] using the story cast (you, amma, priya, lakshmi, ...).
 */
/* Priya is a friend (your ex tech lead) unless you made her your co-founder: only then does she speak from inside the company */
const cof=(S: any)=>!!(S.flags&&S.flags.priya==='cofounder');
/* ---- memory: a moment remembers what you chose earlier ----
   Each line needs a flag your own choice set (stories, events, chapters). A moment takes the memories that
   apply, and different moments start at a different place in the list, so the same memory isn't repeated. */
const F=(S: any,k: string)=>S.flags&&S.flags[k];
const style=(S: any)=>{const s=S.style||{},r=s.risk||0,c=s.safe||0;return r>=6&&r>c*1.2?'risky':c>=10&&r*3<c?'careful':''};
const MEMORY: [(S: any)=>boolean, (S: any)=>[string,string]][] = [
  [S=>F(S,'snapped')==='ignored', ()=>['you','I still think about the intern I snapped at. I never did apologise.']],
  [S=>F(S,'snapped')==='sorry'||F(S,'snapped')==='public', ()=>['lakshmi','Your people still talk about the day you apologised in front of everyone. It mattered.']],
  [S=>F(S,'supEnd')==='fixed', ()=>['you','Every time I see a cheap quote now, I remember the returns from that supplier.']],
  [S=>F(S,'supEnd')==='partner', ()=>['lakshmi','Staying loyal to your supplier is paying off. They put you first in every shortage.']],
  [S=>F(S,'inflEnd')==='wait', ()=>['amma','Beta, that film person you paid is still in the news. Why did you not say anything?']],
  [S=>F(S,'inflEnd')==='meetup', ()=>['you','Three people from that customer meetup now test everything we ship.']],
  [S=>F(S,'govEnd')==='fight', ()=>['lakshmi','Taking the state to the dispute board was brave. Other vendors still ask me how you did it.']],
  [S=>F(S,'gov')==='skip', ()=>['you','We never chased government work. Some months I wonder about it.']],
  [S=>F(S,'oss')==='open', ()=>['you','Half our best engineers found us through the code we gave away.']],
  [S=>F(S,'leaveEnd')==='minimum', ()=>['lakshmi','Making people take ten days off was the best policy you wrote. Nobody has burned out since.']],
  [S=>F(S,'leaveEnd')==='none', ()=>['you','Unlimited leave, and nobody took any. I should have seen that coming.']],
  [S=>F(S,'debt')==='taken', ()=>['lakshmi','Remember, the lender checks your balance every month. That loan bought time, not freedom.']],
  [S=>F(S,'starEnd')==='stay', ()=>['amma','People still ask me about that actor you stood by. I do not know what to tell them.']],
  [S=>F(S,'pwEnd')==='won', ()=>['you','Holding our price when the rival slashed theirs was the best decision we made that year.']],
  [S=>F(S,'pwEnd')==='last', ()=>['lakshmi','The price war cost more than any round you have raised. You won it. Do not do it again.']],
  [S=>F(S,'meera')==='investor', ()=>['meera','I still have the first deck you sent me. It was terrible. You were not.']],
  [S=>F(S,'meera')==='mentor', ()=>['meera','Our monthly coffees are the best 0.5% you ever spent. Same time next month.']],
  [S=>F(S,'meera')==='none', ()=>['you','I turned down Meera\'s money. Every month we stay alive on our own, I am glad I did.']],
  [S=>F(S,'priya')==='declined', ()=>['you','I keep wondering what this would look like if Priya had joined.']],
  [S=>F(S,'winter')==='cold', ()=>['lakshmi','People still talk about the 9:02 a.m. calendar invite. Some of them are your customers now.']],
  [S=>F(S,'winter')==='kind'||F(S,'winter')==='spared', ()=>['you','We got through the winter without losing who we are. That still surprises me.']],
  [S=>F(S,'cityAuto')==='yes', ()=>['you','Giving the city heads their own budgets was scary. They run faster than I ever could.']],
  [S=>F(S,'quiet')==='townhall', ()=>['lakshmi','That town hall without managers changed something. People argue in meetings again.']],
  [S=>style(S)==='risky', ()=>['lakshmi','You have bet the company more times than I can count. One day the odds will not be kind.']],
  [S=>style(S)==='careful', ()=>['you','We have never bet everything on one throw. Some days I wonder if we are too careful.']],
];
/** up to n memories that fit and haven't been told yet, starting at a different place for each moment */
export function memories(S: any, seed: number, n = 1): [string,string][] {
  const used: number[] = (S.memUsed = S.memUsed || []);
  const fit = MEMORY.map((m, i) => [m, i] as const).filter(([[w], i]) => { if (used.includes(i)) return false; try { return w(S); } catch (e) { return false; } });
  if (!fit.length) return [];
  const out: [string,string][] = [];
  for (let k = 0; k < Math.min(n, fit.length); k++) { const [[, line], i] = fit[(seed + k) % fit.length]; used.push(i); out.push(line(S)); }
  return out; /* each memory is told once a game */
}
/** a moment that already speaks to your play style uses up the style memories, so it isn't said twice */
const styleSaid=(S: any)=>{const u=(S.memUsed=S.memUsed||[]);MEMORY.forEach((_,i)=>{if(i>=MEMORY.length-2&&!u.includes(i))u.push(i)});return true};
const runOK=(S: any)=>{const m=(S.fin&&S.fin.months)||[],r=m[m.length-1];return r?(r.net||0)>0:false};
export const MOMENTS = [
  {id:'firstrupee',title:'Your first revenue',when:(S: any,r: any)=>r.rev>0,
   lines:(S: any)=>[['you','The first payment landed. ₹'+Math.round(S.fin.months[S.fin.months.length-1].rev).toLocaleString('en-IN')+'. I screenshotted the SMS.'],['amma','Beta, send me that screenshot too. I want to show your aunt. She said startups are for rich boys.'],['you','It is not much, Amma.'],['amma','It is yours. That is what matters. Eat something.']]},
  {id:'firstpayday',title:'Payday',when:(S: any,r: any)=>r.sal>0&&r.heads>1&&(S.team||0)>=2,/* a co-founder alone is not "someone else's rent" */
   lines:(S: any)=>[['you','Today is the 1st. Someone else\'s rent depends on me for the first time.'],['priya','You know they all checked their bank apps at 9 a.m., right? That is what a salary is.'],['you','I will never be late.'],['priya','Do not promise that. Promise you will tell them early when it is going to be.']]},
  {id:'cashscare',title:'2:07 a.m.',when:(S: any,r: any,run: any)=>run!=null&&run<3&&S.cash>0,
   lines:(S: any)=>[['you','I opened the banking app again. Same number as five minutes ago.'],['lakshmi','Three months is not zero. People raise money with less. But decide this week, not next month.'],
     ...(F(S,'debt')==='taken'?[['lakshmi','And the lender checks your balance at month end. Call them before they call you.'] as [string,string]]:[]),
     ...(style(S)==='risky'&&styleSaid(S)?[['lakshmi','No more big bets until there are six months in the bank. Not one.'] as [string,string]]:[]),
     ['you','What do I cut first?'],['lakshmi','Whatever does not bring a customer or keep one. Start there. And sleep.']]},
  {id:'onelakh',title:'₹1 lakh a month',when:(S: any,r: any)=>r.rev>=100000,
   lines:(S: any)=>[['amma','Your father showed the numbers to the neighbours. He pretended he was not proud.'],['you','He said that?'],['amma','He said "it is a good start". From him, that is a speech.']]},
  {id:'firstprofit',title:'The first profitable month',when:(S: any,r: any)=>r.rev-r.sal-r.ops+(r.other||0)>0&&S.fin.months.length>3,
   lines:(S: any)=>cof(S)?[['priya','Did you see the sheet? We made money this month. Actual money.'],['you','After salaries, rent, servers, all of it.'],['priya','I am not going to cry in the office. I will do it at home.']]
     /* without a co-founder, nobody inside says "we": the family accountant who keeps the books does */
     :[['lakshmi','I closed your books for the month. You made money. Actual money.'],['you','After salaries, rent, servers, all of it?'],['lakshmi','All of it. Frame this one. Then do it again next month.'],...memories(S,5)]},
  {id:'tenpeople',title:'Ten people',when:(S: any,r: any)=>r.heads>=10,
   lines:(S: any)=>[['you','Ten people now. When I started, I could carry all of this in my head.'],
     style(S)==='risky'&&styleSaid(S)?['priya','Ten people, and we still bet the company every other month. They joined a startup, not a casino.']
     :style(S)==='careful'&&styleSaid(S)?['priya','Ten people, and nobody has ever been paid late. That is rarer than you think.']
     :(S.morale||0)<45?['priya','Ten people, and half of them look exhausted. Growing is not the same as building a team.']
     :['priya','You cannot anymore. This is the part where you stop being the best player and start building the team.'],
     ['you','I miss shipping code.'],['priya','You will. Just not this week.'],...memories(S,3)]},
  {id:'lowmorale',title:'The quiet office',when:(S: any,r: any)=>S.morale<30,
   lines:(S: any)=>[cof(S)?['priya','The team is tired. Nobody says it, but you can hear it in the standups.']:['priya','I dropped by your office. Your team looks tired. Nobody says it, but I could see it.'],['you','I keep asking for one more push.'],['priya','Give them a real day off and tell them the truth about where '+(cof(S)?'we stand':'the company stands')+'. People can handle bad news. They cannot handle silence.']]},
  {id:'secondcity',title:'A second city',when:(S: any)=>(S.cities||[]).length>=2,
   lines:(S: any)=>[['you','We opened in '+((S.cities||[])[1]||'a new city')+' today. A second team, a second office, a second set of problems.'],
     style(S)==='risky'&&styleSaid(S)?['lakshmi','Opening a city is the most expensive bet you have made. Watch its numbers on their own, not mixed with the first city.']
     :['lakshmi','Give it six months before you judge it. New cities always look bad at first.'],...memories(S,11)]},
  {id:'fifty',title:'Fifty people',when:(S: any,r: any)=>r.heads>=50,
   lines:(S: any)=>[['you','Fifty people. I do not know everyone\'s name any more.'],
     (S.morale||0)>=65?['lakshmi','They still believe in what you are building. Write down why, before you forget how it felt.']
     :['lakshmi','At fifty, culture is what happens when you are not in the room. Right now, it is tired.'],...memories(S,17,2)]},
  {id:'twoyears',title:'Two years',when:(S: any)=>(S.mi||0)>=24,
   lines:(S: any)=>[['amma','Two years, beta. Most of your cousins have changed jobs twice in that time.'],
     runOK(S)?['you','And the company pays for itself now.']:['you','It still costs more than it makes. Some nights that scares me.'],...memories(S,23,2)]},
  {id:'oneyear',title:'One year',when:(S: any,r: any)=>S.fin.months.length>=12,
   lines:(S: any)=>[['amma',originFor(S.origin||'laidoff',S.country).mom],['you','I did not know what to do.'],
     runOK(S)?['amma','And now it pays for itself. Your father has started calling it "our company".']
     :(S.hype||0)>=60?['amma','Even your aunt saw you in the news. She pretended she always believed in you.']
     :(S.users||0)<1000?['amma','A year, and it is still small. Small is not failing. Small is starting.']
     :['amma','You did the hardest part. You started.'],
     ...memories(S,7),['amma','Come home on Sunday, I am making what you like.']]},
];
