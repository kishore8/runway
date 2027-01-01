/*
 * Timed crises: the hard calls real founders make with the clock running.
 * Each one has `tl` (seconds to decide). If time runs out, `to` happens, because
 * in real life "I will think about it" is also a decision and it is usually the worst one.
 * Effects use percentages of cash/users so they stay meaningful at any stage.
 * Optional gates: min (funding goal reached), sec (one sector), grp ('tech' | 'goods').
 */
/* Amounts that depend on the company: X is {burn, mrr, arr, cash, runway, heads, money}. need(X) says when the event can happen. */
import { monthsOf } from './story-words.ts';
const L=(v: any)=>Math.max(100000,Math.round(v/100000)*100000);
/* How much of a four-year vest with a one-year cliff has vested after `months`: nothing in the first year, then a
   forty-eighth a month, all of it at four years. */
export const vestedShare=(months: number)=>months<12?0:Math.min(1,months/48);
/* "Your co-founder wants out", once she is on the vest agreed the first time (the win on "Introduce 4-year vesting
   retroactively" stamps the month). The card used to come back saying she "has no vesting" and offering to introduce
   it again. Now it is the same moment under the terms that were signed: she leaves with what has vested, and the rest
   stays with the company. `own` is the founders' share: a leaver who keeps shares takes them out of it. */
function vested(X: any,e: any,v: number){
  const months=Math.max(0,(X.mi||0)-X.vestAt),part=vestedShare(months),kept=Math.round(30*part),p=L(Math.max(300000,v*(kept/100)*.3));
  const ago=months<12?(months<=1?'last month':months+' months ago'):months<24?'a year ago':Math.floor(months/12)+' years ago';
  const has=kept?`${kept} of her 30 points have vested`:'Nothing has vested yet: she is inside the first year, the cliff';
  const goes=kept?'She leaves with the shares that had vested. The rest stay with the company.':'She leaves before the cliff, with no shares. It is what you both signed.';
  return{...e,
    text:`Your co-founder is on the four-year vest you agreed ${ago}. ${has}. She says she is burned out and wants to leave next week.${kept?` On paper the vested shares are worth about ${X.money(L(v*kept/100))}; someone leaving this early is usually paid about a third of that.`:''}`,
    c:[
      ...(kept?[{l:`Buy back what has vested at a fair price (${X.money(p)})`,fx:{cash:-p,morale:-4},cofGoes:1,t:'She leaves on good terms, paid for what she earned. The cap table is clean.'}]:[]),
      {l:kept?'Let her go with what has vested':'Let her go, as the vest says',fx:{own:-kept||0,morale:kept?2:-3},cofGoes:1,t:goes},
      {l:'Ask her to take a month away first',odds:.45,win:{fx:{morale:3},t:'She comes back rested, for now. The vest keeps running.'},lose:{fx:{own:-kept||0,morale:-6},cofGoes:1,t:kept?'She does not come back. She keeps what had vested.':'She does not come back. Nothing had vested.'}}],
    to:{fx:{own:-kept||0,morale:-10,hype:-4},cofGoes:1,t:kept?'You avoided the talk. She left with what had vested, and a bad feeling.':'You avoided the talk. She left before the cliff, with nothing and a bad feeling.'}};
}
/* A co-founder asks to leave when things between the two of you have gone wrong, not out of a clear sky: below this
   trust. Trust starts at 60 and falls when you overrule them or break what you agreed (people.ts, partner-plan.ts). */
export const WANTS_OUT=50;
const cofTrust=(S: any)=>((S.ppl||[]).find((p: any)=>p.role==='cofounder'&&!p.gone)?.trust??60);
export const CRISES = [
  {title:'Your site is down on sale day',tl:40,text:'It is your biggest sale of the year and your website and app have been crashing for 6 minutes. Support is flooded, and Twitter is asking if you shut down. Every minute costs orders.',
   c:[{l:'Roll back the last release',odds:.65,win:{fx:{hype:3,cashPct:-1},t:'The old version holds. You lost 14 minutes of sales and gained a lesson about Friday deploys.'},lose:{fx:{usersPct:-3,hype:-8,cashPct:-4},t:'The rollback also breaks. Forty minutes down, and the screenshots are everywhere.'}},
    {l:'Buy emergency server capacity (₹3L)',fx:{cash:-300000,hype:2},t:'Costly, but it stays up. Your bill is brutal and nobody remembers the outage.'},
    {l:'Post an honest apology and wait for the fix',fx:{hype:-3,usersPct:-2},t:'People forgive honesty. They do not forgive the lost cart.'}],
   to:{fx:{hype:-10,usersPct:-5,cashPct:-4},t:'No call was made while the site stayed down. By the time you acted, the customers were gone.'}},

  {title:'A researcher says your data is exposed',cty:'in',tl:45,text:'A security researcher emails: your database is open to the internet, with 20,000 user phone numbers and emails visible. He has told no one else yet. Under Indian rules, serious incidents must be reported to CERT-In within 6 hours.',
   c:[{l:'Report it to CERT-In and tell every user tonight',fx:{cash:-200000,hype:-6,usersPct:-3,morale:2},t:'A rough week. Some users leave the same night. The researcher posts a thank-you instead of a warning.'},
    {l:'Quietly patch it and tell nobody',odds:.5,win:{fx:{},t:'Nothing comes out. This time.'},lose:{fx:{hype:-18,cashPct:-12,usersPct:-6},t:'He publishes anyway. The penalty, the headlines and the coverup are worse than the leak.'}},
    {l:'Hire a security firm first (₹6L)',fx:{cash:-600000,hype:-3},t:'Proper audit, proper report. It takes a week, but you have a paper trail.'}],
   to:{fx:{hype:-15,cashPct:-10},t:'The six hours passed in silence. The researcher went public.'}},

  {title:'An investor offers a term sheet, but lower',tl:60,min:1,need:(X: any)=>X.runway<8&&X.burn>0,dyn:(X: any,e: any)=>{const a=L(X.burn*12),b=L(X.burn*14);return{...e,text:`A fund offers ${X.money(a)} at 35% below the valuation you hoped for, with a 1x liquidation preference. It expires tonight. Your runway is ${monthsOf(X.runway)}, and no other term sheet is in sight.`,c:[{...e.c[0],fx:{...e.c[0].fx,cash:a}},{...e.c[1],win:{...e.c[1].win,fx:{...e.c[1].win.fx,cash:b}}},e.c[2]]}},text:'A fund offers a term sheet at 35% below the valuation you hoped for, with a 1x liquidation preference. It expires tonight. Your runway is 5 months, and no other term sheet is in sight.',
   c:[{l:'Sign it: cash now beats pride',fx:{cash:5000000,own:-22,morale:4},t:'The money lands in 3 weeks. You gave up more than you wanted, but you are funded.'},
    {l:'Counter for a higher valuation',odds:.5,win:{fx:{cash:6000000,own:-18,hype:6},t:'They meet you in the middle. The partner says nobody has countered this well in a while.'},lose:{fx:{hype:-4},t:'They withdraw. The offer is gone, and so is a month of your runway.'}},
    {l:'Walk away and keep growing',fx:{morale:-3,hype:2},t:'You keep your equity. You also keep the stress.'}],
   to:{fx:{hype:-3},t:'The term sheet expired while you thought about it. The partner moved to the next deal.'}},

  {title:'Your co-founder wants out',when:(S: any)=>S.flags&&S.flags.priya==='cofounder'&&!S.cofLeft&&!S.listed&&(S.goal||0)<=1&&cofTrust(S)<WANTS_OUT,/* "the next round": a young company's crisis, not a listed one's. The buy-back is priced from what the company is worth: her 30% at the last valuation (or four times yearly revenue if you never raised), and a leaver is paid about a third of that. */tl:60,dyn:(X: any,e: any)=>{const v=Math.max(X.val||0,(X.arr||0)*4),p=L(Math.max(500000,v*.3*.3));if(X.vestAt!=null)return vested(X,e,v);return{...e,text:`${e.text} On paper her shares are worth about ${X.money(L(v*.3))}; someone leaving this early is usually paid about a third of that.`,c:[{...e.c[0],l:`Offer a buy-back at a fair price (${X.money(p)})`,fx:{...e.c[0].fx,cash:-p}},...e.c.slice(1)]}},text:'Your co-founder holds 30% and has no vesting. She says she is burned out and wants to leave next week, and keep her shares. Investors will ask about this at the next round.',
   c:[{l:'Offer a buy-back at a fair price (₹15L)',fx:{cash:-1500000,own:6,morale:-4},cofGoes:1,t:'She leaves on good terms. The cap table is clean again.'},
    {l:'Introduce 4-year vesting retroactively',odds:.55,win:{fx:{morale:-2,own:4},stamp:'vestAt',t:'She agrees to a cliff and a vest. It is hard, but fair, and it saves the company.'},lose:{fx:{morale:-12,hype:-5},cofGoes:1,t:'She feels ambushed and leaves bitter. The two of you stop talking.'}},
    {l:'Let her keep every share and go',fx:{own:-30,morale:2},cofGoes:1,t:'Friendly but costly. A dead-weight shareholder will complicate every future round.'}],
   to:{fx:{morale:-10,hype:-4},cofGoes:1,t:'You avoided the talk. She left with all her shares and a bad feeling.'}},

  {title:'Your biggest customer threatens to leave',tl:45,text:'The customer behind 30% of your revenue wants a 25% discount and three custom features by next month, or they move to a competitor.',
   c:[{l:'Give the discount',fx:{cashPct:-5,hype:2},t:'They stay. Now every other customer has heard what a threat can win.'},
    {l:'Offer a 12% discount for a 2-year contract',odds:.6,win:{fx:{cashPct:3,hype:4},owe:{months:24,k:'term',off:12},t:'They sign. Locked-in revenue is worth more than a perfect price.'},lose:{fx:{usersPct:-8,cashPct:-4},t:'They leave. You lose a third of your income in one email.'}},
    {l:'Say no and accept the risk',odds:.45,win:{fx:{hype:6,morale:4},t:'They were bluffing. Their switching cost was bigger than they said.'},lose:{fx:{usersPct:-10,cashPct:-6,morale:-5},t:'They left. The team now looks at the revenue chart differently.'}}],
   to:{fx:{usersPct:-9,cashPct:-5},t:'You did not reply in time. They signed with your competitor that afternoon.'}},

  {title:'An influencer says your product is a scam',fix:1,tl:30,text:'A creator with 800,000 followers posted a thread calling you a scam after one bad experience. It has 4,000 shares and climbing, with your name in the replies.',
   c:[{l:'Respond publicly with facts and a refund',fx:{cash:-50000,hype:4},t:'A calm reply and a refund. The creator posts an update. The story turns around.'},
    {l:'Send a legal notice',odds:.35,win:{fx:{hype:-2},t:'The post comes down. A few people notice.'},lose:{fx:{hype:-14,usersPct:-3},t:'"Startup threatens creator" becomes the story. It is worse than the first thread.'}},
    {l:'Ignore it and hope it fades',odds:.4,win:{fx:{},t:'It fades. You got lucky.'},lose:{fx:{hype:-12,usersPct:-4},t:'It spreads for three days. Your inbox is full of cancellations.'}}],
   to:{fx:{hype:-10,usersPct:-3},t:'A day passed with no reply. The thread has 40,000 shares.'}},

  {title:'The payment gateway holds your settlement',tl:40,need:(X: any)=>X.heads<=30,when:(S: any)=>!S.listed,/* a listed company has a finance team and a treasury *//* a fixed hold that threatens payroll, and salaries from your own savings: only a small company */text:'Your gateway put a KYC hold on ₹18 lakh of settlement and says it takes 7–10 working days. Payroll goes out in 3 days.',
   c:[{l:'Take a quick working-capital loan at 2.5% a month',fx:{cashPct:-2,morale:2},t:'Payroll is on time. The interest stings, and the money arrives right after.'},
    {l:'Ask the team to wait a few days for salary',fx:{morale:-14},t:'People understand once. A few start quietly updating their résumés.'},
    {l:'Pay this month\'s salaries from your own savings',fx:{morale:3,hype:-2},t:'Payroll is on time, from your own account. The company\'s money is untouched; your own safety net is thinner. Do not make this a habit.'}],
   to:{fx:{morale:-12,cashPct:-3},t:'Payroll was missed by a day. The Slack channel went quiet.'}},

  {title:'A GST notice lands',tl:45,need:(X: any)=>X.heads<=30,when:(S: any)=>!S.listed,/* a listed company has a finance team and a treasury *//* a small notice and "your accountant is on leave": a company without a finance team */text:'The GST department sent a notice about ₹6 lakh of mismatched input credit. You have 7 days to reply, and your accountant is on leave.',
   c:[{l:'Hire a GST consultant (₹50k)',fx:{cash:-50000},t:'They file a clean reply and the demand drops to ₹80,000.'},
    {l:'Reply yourself with your invoices',odds:.5,win:{fx:{},t:'Your records were clean. The notice is dropped.'},lose:{fx:{cash:-600000,morale:-3},t:'An error in your reply costs you the full demand plus interest.'}},
    {l:'Ignore it, it is probably nothing',fx:{},later:'Ignore it for now',t:'You put the notice in a drawer. Nothing happens this month.'}],
   to:{fx:{cash:-900000,morale:-4},t:'The seven days passed. An ex-parte order arrived with interest.'}},

  {title:'A rival cuts prices by 40%',tl:45,text:'A funded competitor just cut prices by 40% and launched a ₹200 cashback campaign. Your users are asking if you will match it.',
   c:[{l:'Match the price cut',fx:{cashPct:-10,usersPct:5},t:'You keep your users and lose your margin. The rival has more cash than you.'},
    {l:'Hold your price and double down on service',odds:.55,win:{fx:{hype:6,usersPct:3},t:'The loyal users stay. Some come back from the rival after a bad experience.'},lose:{fx:{usersPct:-9,hype:-4},t:'The price-sensitive users leave in a week.'}},
    {l:'Launch a cheaper plan for the price-sensitive',fx:{cashPct:-1,usersPct:6,morale:-4},t:'Your main plan keeps its price. The team spends a month building and supporting a second plan.'}],
   to:{fx:{usersPct:-8,hype:-3},t:'You hesitated, and your users noticed the other app first.'}},

  /* a company that makes goods has no engineers to lose: the same card, about its best people */
  {title:'A rival offers triple pay to your top 3 engineers',fix:1,tl:40,dyn:(X: any,e: any)=>X.makerSide==='production'?{...e,title:'A rival offers triple pay to 3 of your best people',text:e.text.replace('best engineers','best people')}:e,text:'Three of your best engineers got offers from a rival at 3× pay. They told you before deciding, which is a good sign. Your core product depends on them.',
   c:[{l:'Give them ESOPs and a raise (₹18L a year)',fx:{cash:-1800000,morale:8,own:-2},t:'They stay, and they now feel like owners. The rest of the team notices too.'},
    {l:'Match the pay',fx:{cash:-3500000,morale:-3},t:'They stay. Everyone else hears about it and asks for a raise.'},
    {l:'Let them go and hire',fx:{morale:-12,hype:-3},t:'Knowledge walks out the door. Hiring replacements takes four months.'}],
   to:{fx:{morale:-14,hype:-3},t:'No answer came. All three accepted the other offer.'}},

  {title:'Runway is 4 months and the board wants cuts',tl:60,min:1,need:(X: any)=>X.runway<6&&X.heads>=5,dyn:(X: any,e: any)=>{const a=L(X.burn*6);return{...e,title:`Runway is ${monthsOf(X.runway)} and the board wants cuts`,c:[e.c[0],e.c[1],{...e.c[2],l:`No cuts: take a ${X.money(a)} bridge from existing investors`,fx:{...e.c[2].fx,cash:a}}]}},text:'Your investors say the next round is not guaranteed. They suggest cutting 20% of the team now to extend runway.',
   c:[{l:'Cut 20% now, clearly and kindly',fx:{layoff:20,cashPct:-2,morale:-10},t:'It hurts. Runway extends and the people who stay know where they stand.'},
    {l:'Cut deeper, 35%, and reset',fx:{layoff:35,cashPct:-1,opsPct:-6,morale:-20,hype:-3},t:'You may have cut too deep. The team is stretched and scared.'},
    {l:'No cuts: take a bridge from existing investors',fx:{cash:2500000,own:-4,morale:2},t:'It buys time. You are now on the clock for a good quarter.'}],
   to:{fx:{morale:-8,cashPct:-2},t:'The board decided for you, with a bigger cut than you wanted.'}},

  {title:'A journalist is about to publish a rumour',tl:35,text:'A reporter emails you: "Sources say you are shutting down and investors are pulling out. Comment by 6 PM." It is not true, but your team has seen the email.',
   c:[{l:'Reply with the facts and your numbers',fx:{hype:2,morale:2},t:'The story is changed to "Startup denies rumours". Calm returns.'},
    {l:'Decline to comment',odds:.5,win:{fx:{},t:'The story is dropped.'},lose:{fx:{hype:-10,morale:-6},t:'The story runs with "did not respond to requests for comment".'}},
    {l:'Call the editor and push back',odds:.35,win:{fx:{hype:5},t:'The editor checks again and drops the story. Nobody ever sees it.'},lose:{fx:{hype:-6},t:'The story runs, with a new line: the company tried to stop it.'}}],
   to:{fx:{hype:-10,morale:-6},t:'The deadline passed with no comment. The story ran as written.'}},

  {title:'A batch shipped with a defect',tl:45,grp:'goods',text:'Quality control found that 4,000 units from last week\'s batch have a faulty seal. Nobody has complained yet. Some are already at customers.',
   c:[{l:'Recall everything and refund (₹8L)',fx:{cash:-800000,hype:6,morale:3},t:'Expensive, but you earn trust. Customers share the news that you did the right thing.'},
    {l:'Recall quietly only where complaints arrive',odds:.5,win:{fx:{cash:-200000},t:'A few replacements and nothing more.'},lose:{fx:{hype:-14,usersPct:-6,cashPct:-8},t:'A customer posts a video. Now you look like you hid it.'}},
    {l:'Say nothing and hope',odds:.25,win:{fx:{},t:'Nothing happens. A lucky escape you should not repeat.'},lose:{fx:{hype:-20,usersPct:-9,cashPct:-12},t:'A defect, a coverup and a regulator letter. It is the worst case.'}}],
   to:{fx:{hype:-12,usersPct:-5,cashPct:-8},t:'While you debated, complaints began. You now recall under pressure.'}},

  {title:'The food inspector arrives with a hint',fix:1,tl:40,sec:'food',text:'An inspector arrives unannounced at your kitchen. He finds a minor labelling issue and says, quietly, that it can be "settled" right now without paperwork.',
   c:[{l:'Refuse politely and take the formal notice',fx:{cash:-60000,morale:4,hype:2},t:'You pay a small fine and fix the labels. Your team sees what kind of company this is.'},
    {l:'Pay him quietly',fx:{cash:-20000},later:'bribeReturns',t:'He leaves with an envelope and a smile. It was cheaper than the fine.'},
    {l:'Call a lawyer and keep him waiting politely',fx:{cash:-30000,hype:1},t:'The lawyer arrives, the notice is formal, and everyone behaves.'}],
   to:{fx:{cash:-120000,hype:-6,morale:-5},t:'You stalled. He closed the visit with a harsher notice and a heavier fine.'}},

  {title:'Your lead engineer resigns before a launch',fix:1,tl:40,text:'The engineer who built the core of your product resigns, two days before a major launch. She has another offer, and her notice period is 15 days.',
   c:[{l:'Counter-offer with a raise and ESOPs',fx:{cash:-600000,own:-1.5,morale:4},t:'She stays, but the people who did not get a raise notice.'},
    {l:'Ask for a clean handover and delay launch by a week',fx:{hype:-3,morale:2},t:'A good handover. The launch slips and the engineer leaves on good terms.'},
    {l:'Promote her junior to lead now',odds:.6,win:{fx:{morale:7,hype:3},t:'The junior steps up. The team sees growth is possible here.'},lose:{fx:{morale:-6,usersPct:-3},t:'Too much too soon. Launch has bugs that a senior would have caught.'}}],
   to:{fx:{morale:-8,hype:-4},t:'No plan was set. She left on day 3 and the launch had to slip.'}},

  {title:'An investor wants a board seat and a veto',tl:60,min:1,need:(X: any)=>X.runway<12&&X.burn>0,dyn:(X: any,e: any)=>{const a=L(X.burn*8);return{...e,text:`An existing investor will bridge ${X.money(a)}, but wants a board seat, a veto over senior hires and the right to approve your budget.`,c:[{...e.c[0],fx:{...e.c[0].fx,cash:a}},{...e.c[1],win:{...e.c[1].win,fx:{...e.c[1].win.fx,cash:a}}},e.c[2]]}},text:'An existing investor will bridge ₹2 crore, but wants a board seat, a veto over hiring above ₹30 lakh and the right to approve your budget.',
   c:[{l:'Accept all terms',fx:{cash:20000000,own:-5,morale:-3},t:'Cash arrives. Your autonomy shrinks, and so does your Friday evening.'},
    {l:'Take the board seat, refuse the budget veto',odds:.55,win:{fx:{cash:20000000,own:-5,morale:3},t:'They agree. A fair deal where both sides can live with it.'},lose:{fx:{hype:-4,morale:-4},t:'They walk. You have lost a month and a lot of goodwill.'}},
    {l:'Decline the bridge and tighten spending',fx:{morale:-4,cashPct:3},t:'Independence preserved. The next six months are lean.'}],
   to:{fx:{hype:-3},t:'No reply came in time. The investor moved the money to another company.'}},

  {title:'A big client is 90 days late paying',tl:50,need:(X: any)=>X.mrr>=300000,dyn:(X: any,e: any)=>{const a=L(X.mrr*.25);return{...e,text:`Your biggest client owes ${X.money(a)} and says "payment is in process" for the third time. Your own bills are due on the 1st.`,c:[{...e.c[0],fx:{...e.c[0].fx,cash:Math.round(a*.97)}},{...e.c[1],win:{...e.c[1].win,fx:{...e.c[1].win.fx,cash:a}}},e.c[2]]}},text:'Your enterprise client owes ₹25 lakh and says "payment is in process" for the third time. Your own bills are due on the 1st.',
   c:[{l:'Sell the invoice to a factoring company (3% fee)',fx:{cash:2400000,hype:-2},t:'You pay the fee and get the cash today. The client is annoyed when a collection agent calls them.'},
    {l:'Escalate to their CEO',odds:.55,win:{fx:{cash:2500000,hype:2},t:'The payment arrives within a week, and the relationship survives.'},lose:{fx:{usersPct:-5,morale:-3},t:'They pay, and then they leave. You were right and you lost the customer.'}},
    {l:'Wait politely',fx:{cashPct:-4,morale:-2},later:'lateClientPays',t:'Another month of waiting. You skip two vendor payments.'}],
   to:{fx:{cashPct:-5,morale:-4},t:'No action was taken. The invoice drifted to day 120.'}},

  {title:'A complaint under the POSH Act',fix:1,cty:'in',tl:60,text:'An employee filed a formal complaint against a senior manager under the Prevention of Sexual Harassment Act. Your company has no Internal Committee yet. The manager is an important hire.',
   c:[{l:'Form an Internal Committee and investigate impartially',fx:{cash:-150000,morale:5,hype:2},t:'A proper process protects everyone, including the accused. The result is fair and the team trusts you more.'},
    {l:'Settle quietly and move the manager',odds:.3,win:{fx:{},t:'The matter fades.'},lose:{fx:{morale:-16,hype:-10,cashPct:-5},t:'It was not quiet. The complainant went public and a legal case followed.'}},
    {l:'Dismiss the complaint to protect the company',fx:{morale:-6},pro:['no cost and no headlines today'],later:'posh',t:'The office goes quiet. Half the team stops trusting you, and the law is not optional.'}],
   to:{fx:{morale:-12,hype:-6},t:'A delay was read as indifference. The complainant went to the Local Committee.'}},

  {title:'Your app is suspended on the app store',tl:40,grp:'tech',text:'The app store suspended your app for a policy violation in an ad SDK. 60% of your signups come from it. The appeal takes 3–7 days.',
   c:[{l:'Remove the SDK, file the appeal and ship a clean build',fx:{usersPct:-2,hype:-2},t:'The appeal is accepted in 4 days. You lose a week of installs.'},
    {l:'Push a web version while you wait',fx:{cash:-200000,usersPct:2,hype:3},t:'Your web app catches some of the traffic. A useful backup you should have had already.'},
    {l:'Publish under a new developer account',odds:.3,win:{fx:{},t:'Slipped through, for now.'},lose:{fx:{usersPct:-12,hype:-8},t:'Linked accounts are banned together. Both apps are gone.'}}],
   to:{fx:{usersPct:-7,hype:-4},t:'The appeal window passed without action. The suspension became permanent for the app.'}},

  {title:'Festival demand is 3× your stock',tl:35,grp:'goods',text:'Diwali orders are 3 times your forecast. You have 40% of the stock needed and 5 days to restock. Customers are paying in advance.',
   c:[{l:'Air-freight an emergency batch (₹12L)',fx:{cash:-1200000,usersPct:7,hype:6},t:'The goods arrive on day 4. Expensive, but your best week ever.'},
    {l:'Cap orders and run a waitlist',fx:{hype:-2,usersPct:2},t:'You disappoint some customers and keep the rest happy.'},
    {l:'Keep taking orders and promise on time',odds:.4,win:{fx:{usersPct:8,hype:5,cashPct:6},t:'Your supplier delivers early. Lucky.'},lose:{fx:{usersPct:-6,hype:-12,cashPct:-5},t:'Late deliveries and refunds on the biggest week of the year.'}}],
   to:{fx:{hype:-5,usersPct:-3},t:'No call was made. Stock-outs were hidden, then delivered late.'}},

  {title:'You went viral: 10× signups overnight',tl:40,text:'A celebrity shared your product. You have 10 times the signups in one night, and support, servers and cash are all at the limit.',
   c:[{l:'Spend on servers and support to catch it all (₹10L)',fx:{cash:-1000000,usersPct:12,hype:12},t:'You catch most of it. Some of these users stay for years.'},
    {l:'Gate it with a waitlist and keep quality',fx:{usersPct:5,hype:7,morale:3},t:'Scarcity works. The waitlist becomes its own story.'},
    {l:'Ride it out and hope',odds:.4,win:{fx:{usersPct:10,hype:8},t:'The stack held. A very lucky night.'},lose:{fx:{usersPct:-3,hype:-10},t:'Crashes everywhere. The new users leave with a bad first impression.'}}],
   to:{fx:{usersPct:2,hype:-6},t:'The wave passed while you were deciding. Most of it was lost.'}},

  {title:'You have not slept in four days',fix:1,tl:45,/* only when things are hard: low morale, or more gambles than safe choices */when:(S: any)=>(S.morale||100)<55||((S.style||{}).risk||0)>((S.style||{}).safe||0),text:'You have slept about four hours a night for weeks. Your closest colleague says you are making worse calls, and you almost sent an angry email to a customer this morning.',
   c:[{l:'Take 3 days off and delegate',fx:{morale:12,cashPct:-1},t:'You return clearer. Your team surprised you by handling it all.'},
    {l:'Push through until launch',odds:.45,win:{fx:{hype:5},t:'Launch is a success. You collapse after it.'},lose:{fx:{morale:-14,hype:-5},t:'You make a costly mistake, and then burn out anyway.'}},
    {l:'Hire a COO to take over operations (₹2L a month)',fx:{cash:-200000,morale:9,hype:2},t:'Costly, but it frees you to do the work only you can do.'}],
   to:{fx:{morale:-8,hype:-2},t:'You told yourself you would rest later. The mistakes kept piling up.'}},

  {title:'New regulation: 30 days to comply',tl:45,sec:'upi',text:'A new regulator circular says fintech apps need a licensed partner bank for every wallet balance, effective in 30 days. Your current setup does not qualify.',
   c:[{l:'Partner with a licensed bank at a higher cost',fx:{cashPct:-6,hype:2},t:'Compliant and costlier. You are ahead of three rivals who did not.'},
    {l:'Apply for your own licence',odds:.3,win:{fx:{hype:15,cashPct:-4},t:'Approved. A moat that lasts years.'},lose:{fx:{cashPct:-9,usersPct:-6},t:'Rejected after 4 months of paperwork and fees.'}},
    {l:'Pause the wallet feature',fx:{usersPct:-8,hype:-4},t:'Safe, but users miss the feature.'}],
   to:{fx:{cashPct:-8,usersPct:-6},t:'You missed the deadline and got a notice to stop the feature.'}},

  {title:'A bigger brand says your name is too close to theirs',tl:45,text:'A legal notice says your name is "deceptively similar" to a larger company\'s trademark. They want you to stop using it in 14 days.',
   c:[{l:'Rebrand now before it escalates (₹10L)',fx:{cash:-1000000,hype:-5,morale:-2},t:'Painful, but done. The new name is yours alone.'},
    {l:'Fight it, your registration is older',need:'tm',odds:.7,win:{fx:{cash:-150000,hype:5},t:'Your trademark filing is earlier. They withdraw.'},lose:{fx:{cash:-400000,morale:-4},t:'A long, expensive fight that you eventually settle.'}},
    {l:'Negotiate a coexistence deal',odds:.6,win:{fx:{cash:-300000},t:'You agree on categories and logos. Everyone gets back to work.'},lose:{fx:{cash:-700000,hype:-3},t:'Talks fail after two months. You pay their lawyers and change your logo anyway.'}}],
   to:{fx:{cash:-500000,hype:-5},t:'The 14 days expired and they filed for an injunction.'}},

  {title:'Payroll is short by ₹14 lakh in 2 days',tl:50,need:(X: any)=>X.cash<X.burn*4,text:'A customer payment slipped by two weeks, and payroll goes out in two days. The bank balance is ₹14 lakh short.',
   c:[{l:'Draw a one-month overdraft at 14%',fx:{cashPct:-1,morale:2},t:'Payroll goes out on time. A small interest charge.'},
    {l:'Founders defer their own salaries',fx:{morale:6},later:'foundersUnpaid',t:'The team sees you putting yourselves last. It earns real loyalty.'},
    {l:'Pay half now, the rest next week',fx:{morale:-12,hype:-2},t:'Some people have EMIs. Some do not forget.'}],
   to:{fx:{morale:-14},t:'No plan, so payroll was late. The best people started looking.'}},

  {title:'A big company wants an exclusive deal',tl:60,min:1,need:(X: any)=>X.mrr>=1000000,dyn:(X: any,e: any)=>{const a=L(X.arr*.3),b=L(X.arr*.2);return{...e,text:`A conglomerate offers ${X.money(a)} upfront for exclusive rights in your category for 12 months. You could not sell to their competitors.`,c:[{...e.c[0],fx:{...e.c[0].fx,cash:a}},{...e.c[1],win:{...e.c[1].win,fx:{...e.c[1].win.fx,cash:b}}},e.c[2]]}},text:'A conglomerate offers ₹3 crore upfront for exclusive rights in your category for 12 months. You could not sell to their competitors.',
   c:[{l:'Take the money and the exclusivity',fx:{cash:30000000,hype:6,usersPct:-3},t:'A great cash cushion. You also gave up a fast-growing segment.'},
    {l:'Negotiate to exclusivity only in one region',odds:.5,win:{fx:{cash:20000000,hype:5},t:'They agree. Less cash, much more freedom.'},lose:{fx:{hype:-2},t:'They walk away and sign with a rival.'}},
    {l:'Decline and keep your options open',fx:{hype:3,morale:2},t:'You stay independent. The cash cushion you wanted does not come.'}],
   to:{fx:{hype:-3},t:'The offer lapsed. They signed with your competitor the next morning.'}},

  {title:'Your marketing agency sent you fake sign-ups',tl:40,text:'Your analytics show 30% of last month\'s paid sign-ups came from bot farms and never came back. You paid ₹22 lakh for them.',
   c:[{l:'Demand a refund and fire the agency',odds:.6,win:{fx:{cash:1500000,hype:2},t:'The agency gives back most of it, and your metrics are clean again.'},lose:{fx:{cash:-300000,morale:-3},t:'They deny it and a legal fight begins.'}},
    {l:'Pause all spend and audit every channel first',fx:{cashPct:2,usersPct:-3},t:'You stop the bleeding. Your growth dips for a month.'},
    {l:'Keep going, the numbers look fine in the deck',fx:{cashPct:-6,hype:-3},t:'You keep paying for vanity numbers. The investors will notice.'}],
   to:{fx:{cashPct:-5,hype:-3},t:'The next invoice was paid without review.'}},

  {title:'An anonymous review claims toxic work culture',tl:35,/* only where it could be true: a tired team, a founder who snapped and let it pass, or a cold layoff */when:(S: any)=>(S.morale||100)<50||(S.flags&&(S.flags.snapped==='ignored'||S.flags.winter==='cold'||S.flags.leaveEnd==='none')),text:'An anonymous review on a jobs site says "founders shout and nobody gets leave". It is partly exaggerated, partly true, and your team knows who wrote it.',
   c:[{l:'Reply publicly and change one thing visibly',fx:{cash:-500000,morale:5,hype:2},t:'Acknowledging the truth builds trust. People notice the changes.'},
    {l:'Find out who wrote it',odds:.4,win:{fx:{morale:-2},t:'It points to one manager. He leaves, and the complaints stop.'},lose:{fx:{morale:-12,hype:-4},t:'Even a rumour of a witch-hunt is worse than the review.'}},
    {l:'Ignore it',fx:{morale:-3},t:'The review stays at the top of your company page for months.'}],
   to:{fx:{morale:-5,hype:-3},t:'The review sat unanswered. Candidates started asking about it.'}},
];
