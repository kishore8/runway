/*
 * HQ events: realistic situations once you have an HQ (moved from scenarios.ts; G_MORE, the garage
 * cards, stay there). Server only: content.ts registers them with the engine. The browser never draws
 * an event (its guesses skip them) and receives the one that happened inside the game state, so these
 * stay out of the game download.
 * Fields: sec (one sector), grp ('tech' | 'goods'), arch (business types), when(S) (extra condition on
 * the state), min (minimum funding goal reached). Choice effects (fx): cash, users, usersPct, hype, morale, own.
 */

const L = (v: number) => Math.max(100000, Math.round(v / 100000) * 100000);

/** X: amounts that depend on the company ({burn, mrr, arr, cash, runway, heads, money}); S: the game state. */
type X = Record<string, any>;
export type HqEvent = {
  title: string; text?: string; c: any[];
  when?: (S: any) => boolean; need?: (X: X) => boolean; dyn?: (X: X, e: HqEvent) => HqEvent;
  [k: string]: any;
};
export const H_MORE: HqEvent[] = [
  // ---- people ----
  {title:'Mass resignation after appraisals',when:S=>Object.values<any>(S.staff||{}).reduce((a:number,b:any)=>a+(+b||0),0)>=15,text:'Appraisal letters went out. Twelve people resigned the same week, saying raises of 6% are below the market.',c:[
   {l:'Run a mid-year correction (₹45L)',fx:{cash:-4500000,morale:14},t:'Most resignations are withdrawn. The finance team is not happy.'},
   {l:'Hold the line, hire replacements',fx:{morale:-12},pro:['no pay rise for everyone'],t:'Hiring and onboarding costs more than the raises would have.'}]},
  {title:'Moonlighting discovered',text:'Three engineers are found working secretly for another company at night. One of them uses your code.',c:[
   {l:'Fire all three and lock down access',fx:{morale:-4,hype:-2,usersPct:-2},t:'Harsh, but the code is safe. Three empty desks slow the next release.'},
   {l:'Write a clear side-gig policy, fire only the one who used code',fx:{morale:4},later:'moonlightLeave',t:'People appreciate a fair rule written down.'},
   {l:'Keep all three, but make them sign an IP agreement',odds:.6,win:{fx:{morale:2},t:'They sign, stay and stop the side work. Nobody outside hears about it.'},lose:{fx:{hype:-6,morale:-4},t:'The story gets out: your engineers work for another company, and you let them.'}}]},
  {title:'Toxic star manager',fix:1,text:'Your best-performing sales head is accused of bullying by several juniors. HR asks what to do.',c:[
   {l:'Start a proper inquiry (POSH and HR)',fx:{cash:-300000,morale:8,usersPct:-5},later:'toxicPoach',t:'The inquiry confirms it. He leaves, and his biggest deals stall without him.'},
   {l:'Quietly move the juniors to other teams',fx:{morale:-6},later:'toxicLeak',t:'He keeps closing deals. The juniors stop talking to HR.'}]},
  {title:'Work from office mandate',need:X=>X.heads>=8,dyn:(X,e)=>({...e,c:[{...e.c[0],fx:{...e.c[0].fx,cash:-L(X.heads*40000)}},{...e.c[1],fx:{...e.c[1].fx,cash:L(X.heads*15000)}}]}),text:'Your managers want everyone back in office five days a week. Half the team moved back to their hometowns during remote work.',c:[
   {l:'Three days in office, with relocation help',fx:{cash:-2000000,morale:4},t:'A compromise most people can live with.'},
   {l:'Five days, no exceptions',fx:{morale:-14,cash:600000},t:'You save on remote allowances. You lose some good people.'},
   {l:'Stay remote-first',fx:{morale:8,hype:3,usersPct:-3},t:'You hire from all over India now. Shipping slows while the managers learn to run a remote team.'}]},
  {title:'ESOP buyback request',text:'Early employees ask to sell some of their ESOPs. They have been waiting years for real money.',c:[
   {l:'Run a ₹2 crore ESOP buyback',fx:{cash:-20000000,morale:18,hype:6},t:'News of the buyback helps hiring for a year.'},
   {l:'Not until the next round',fx:{morale:-8},t:'People understand. Some quietly update their résumés.'}]},
  {title:'Founder burnout',text:'You have not taken a day off in 14 months. Your doctor says your blood pressure is too high.',c:[
   {l:'Take two weeks off; your team runs things',fx:{morale:6,usersPct:-1},t:'The company survives without you. That is a good sign.'},
   {l:'Push through this quarter',odds:.5,win:{fx:{morale:-6},t:'You get through it. Barely.'},lose:{fx:{morale:-22,hype:-5},t:'You collapse in the middle of a team meeting.'}}]},

  // ---- customers and growth ----
  {title:'A big customer goes bankrupt',need:X=>X.mrr>=500000,dyn:(X,e)=>{const a=L(X.mrr*.4);return{...e,text:`A customer that owed you ${X.money(a)} has filed for insolvency. You are now an unsecured creditor.`,c:[{...e.c[0],fx:{morale:-4}},{...e.c[1],fx:{cash:L(a*.2)}}]}},text:'A customer that owed you ₹1.2 crore has filed for insolvency. You are now an unsecured creditor.',c:[
   {l:'File your claim and write it off',fx:{cashPct:-4,morale:-4},later:'claimRecovered',t:'You may get 10 paise on the rupee in two years.'},
   {l:'Sell the receivable to a recovery firm',fx:{cash:2500000,cashPct:-4},t:'Some money now, beats more money maybe.'}]},
  {title:'Festive sale season',text:'Big Billion Days and Great Indian Festival are coming. Ad prices double; demand triples.',c:[
   {l:'Go big: ₹1.5 crore on festive ads',fx:{cash:-15000000,usersPct:14,hype:10},t:'Your best month ever. January will be quiet.'},
   {l:'Stay disciplined',fx:{usersPct:3},t:'Smaller spike, healthier margins.'}]},
  {title:'A celebrity wants equity for promotion',text:'A cricket star offers to be your brand ambassador for ₹3 crore plus 0.5% equity.',c:[
   {l:'Sign the deal',fx:{cash:-30000000,own:-0.5,hype:22,usersPct:8},t:'The ads are everywhere during the IPL.'},
   {l:'Use micro-influencers instead',fx:{cash:-5000000,hype:8,usersPct:4},t:'Cheaper, more authentic, harder to scale.'}]},
  {title:'Price hike backlash',text:'You raised prices by 15%. #Boycott is trending with your company name.',c:[
   {l:'Roll back for existing customers only',fx:{hype:4,usersPct:-2},t:'Grandfathering calms the loudest people.'},
   {l:'Explain the costs publicly and hold',odds:.5,win:{fx:{hype:-3},t:'The trend dies in two days. Revenue is up.'},lose:{fx:{hype:-12,usersPct:-8},t:'A rival runs ads mocking your hike.'}}]},
  {title:'A competitor raises ₹800 crore',text:'Your biggest rival just raised a huge round and is giving 60% discounts in your cities.',c:[
   {l:'Match their discounts',fx:{cashPct:-15,usersPct:12},t:'You hold share. Your runway shrinks by months.'},
   {l:'Focus on loyal customers and profitability',fx:{usersPct:-6,morale:3},t:'You lose deal-hunters. The ones who stay are profitable.'},
   {l:'Go to a city they ignore',fx:{cash:-8000000,usersPct:3,hype:4},t:'Tier 2 cities welcome you.'}]},
  {title:'Tier 2 surprise',text:'Your data shows Indore, Lucknow and Coimbatore growing faster than Mumbai, with half the acquisition cost.',c:[
   {l:'Shift 30% of marketing to Tier 2 now',odds:.6,win:{fx:{usersPct:9,hype:3},t:'The new users are loyal and cheaper to win.'},lose:{fx:{usersPct:-4,hype:-3},t:'Tier 2 grows slowly, and your rival takes the metro customers you stopped courting.'}},
   {l:'Test one city for two months',fx:{cash:-1500000,usersPct:2},t:'Indore works. It is small, but now you know.'},
   {l:'Stay metro-focused',fx:{cashPct:3},t:'Metro customers pay more per order. The Tier 2 cities are still open, for now.'}]},
  {title:'Vernacular launch',text:'Your product team proposes Hindi, Tamil, Telugu and Marathi versions.',c:[
   {l:'Launch all four (₹80L)',fx:{cash:-8000000,usersPct:9,hype:5},t:'The next 100 million users do not browse in English.'},
   {l:'Start with Hindi only',fx:{cash:-2000000,usersPct:3},t:'A careful start.'}]},

  // ---- regulators and government ----
  {title:'Income tax survey',text:'Income tax officers arrive for a "survey" at your office, asking about your angel round valuation.',c:[
   {l:'Cooperate fully, CA and lawyer present',fx:{cash:-1500000,morale:-4},t:'Two days of questions. Your paperwork holds up.'},
   {l:'Delay and ask for more time',odds:.4,win:{fx:{cash:-500000},t:'They accept your documents later.'},lose:{fx:{cash:-6000000,hype:-6},t:'A demand notice arrives. Appeals take years.'}}]},
  {title:'Labour inspection',arch:['marketplace','food','health','brand','hardware'],text:'A labour inspector visits your warehouse to check contract workers\' PF, ESI and overtime records.',when:s=>s.users>2000,c:[
   {l:'Pay the arrears to every contract worker',fx:{cash:-3500000,morale:6},t:'Workers notice you paid what they were owed.'},
   {l:'Say the staffing agency is responsible',fx:{cash:-1000000,morale:-6,hype:-3},t:'The law says the principal employer is responsible too.'}]},
  {title:'Data localisation rule',cty:'in',text:'A new rule says certain user data must be stored only in India. Your analytics run on a US server.',grp:'tech',c:[
   {l:'Move everything to Mumbai region (₹1.2Cr)',fx:{cash:-12000000,hype:3},t:'Compliant ahead of the deadline.'},
   {l:'Move only the required data',fx:{cash:-4000000},t:'Enough. For now.'}]},
  {title:'GST rate change',need:X=>X.mrr>=200000,dyn:(X,e)=>({...e,c:[{...e.c[0],fx:{...e.c[0].fx,cash:-L(X.mrr*.15)}},{...e.c[1],fx:{...e.c[1].fx,cash:L(X.mrr*.1)}}]}),text:'The GST Council changed the rate on your category. Your billing system and prices need updating by the 1st.',c:[
   {l:'Update systems and pass on any cut to customers',fx:{cash:-1500000,hype:6},t:'Customers and the anti-profiteering rules are both happy.'},
   {l:'Update systems, keep the benefit',fx:{cash:1000000,hype:-5},t:'More margin. Some angry tweets.'}]},
  {title:'Consumer court notice',fix:1,text:'A customer took you to consumer court over a refund of ₹4,999. A lawyer would charge more than that.',c:[
   {l:'Pay, and open refunds to everyone who asks',fx:{cash:-400000,hype:2},t:'The case closes. Forty more people ask in the same week, and you pay them too.'},
   {l:'Fight on principle',odds:.5,win:{fx:{cash:-300000,hype:1},t:'You win quickly, and fewer customers file claims they cannot back up.'},lose:{fx:{cash:-600000,hype:-4},t:'You win after two years. The story online was about you bullying a customer.'}}]},
  {title:'Dark patterns guidelines',cty:'in',text:'The consumer affairs ministry lists "dark patterns" like fake countdowns and hidden charges. Your checkout has two of them.',c:[
   {l:'Take both out of the checkout',fx:{usersPct:-3,hype:5},t:'Conversion dips a little. Trust goes up.'},
   {l:'Wait for enforcement',odds:.5,win:{fx:{},t:'Nothing happens this year.'},lose:{fx:{cash:-5000000,hype:-10},t:'You are named in an official notice.'}}]},

  // ---- money and investors ----
  {title:'Investor wants a secondary sale',text:'Your seed investor\'s fund is ending. They want to sell their stake to a new investor at a 30% discount.',min:2,c:[
   {l:'Help find a buyer at a fair price',fx:{cash:-500000,hype:2},t:'A new fund comes in. Your seed investor leaves happy.'},
   {l:'Let them sell at the discount',fx:{hype:-6},t:'The discounted price becomes the new rumour about your value.'}]},
  {title:'Bank wants personal guarantee',need:X=>X.mrr>=500000,dyn:(X,e)=>{const a=L(Math.min(X.arr*.25,100000000)),h=L(a/2);const ln=(v:number)=>({k:'debt',amt:v,emi:Math.round(v*1.14/24),left:Math.round(v*1.14)});return{...e,text:`A bank offers a ${X.money(a)} working capital loan over two years at about 14%, but only if you personally guarantee it.`,c:[{l:'Sign the guarantee',loan:ln(a),fx:{morale:-6},t:'Your house is now on the line. The company has fuel, and a monthly repayment.'},{...e.c[1],win:{fx:{},loan:ln(h),t:'A government guarantee scheme covers it. Smaller, safer, still a loan to repay.'}}]}},text:'A bank offers a ₹10 crore working capital loan, but only if you personally guarantee it.',min:1,c:[
   {l:'Sign the guarantee',fx:{cash:100000000,morale:-6},t:'Your house is now on the line. The company has fuel.'},
   {l:'Try a startup credit guarantee scheme instead',odds:.5,win:{fx:{cash:50000000},t:'A government guarantee scheme covers it. Smaller, safer.'},lose:{fx:{morale:-3},t:'Rejected. Paperwork incomplete.'}}]},
  {title:'Revenue recognition question',arch:['software'],text:'Your auditor says you booked annual subscriptions as this month\'s revenue. Real monthly revenue is lower than your deck says.',c:[
   {l:'Restate the numbers to the board',fx:{hype:-5,morale:4},t:'Uncomfortable. The board trusts you more after.'},
   {l:'Argue the accounting',odds:.3,win:{fx:{},t:'The auditor lets it go, this year.'},lose:{fx:{hype:-18,cashPct:-5},t:'A qualified audit report. Investors ask hard questions.'}}]},
  {title:'Foreign investor paperwork',text:'Your foreign investor\'s money arrived, but the bank needs the FC-GPR filing within 30 days or you pay late fees.',min:1,c:[
   {l:'Pay a CA, and give them three days of your time',fx:{cash:-300000,usersPct:-1},t:'Clean FEMA paperwork. Two customer meetings moved to next month, and one of them moved on.'},
   {l:'Keep selling, and file when it is quiet',odds:.6,win:{fx:{usersPct:1},t:'You win the week. The bank accepts the forms on the last day.'},lose:{fx:{cash:-1200000},t:'It is never quiet. Late fees, and a letter from the bank.'}}]},
  {title:'Fake GST invoices from a vendor',text:'Your vendor\'s GST registration was cancelled for fake invoices. Your input tax credit of ₹70 lakh is blocked.',c:[
   {l:'Reverse the credit and change vendors',fx:{cash:-7000000,morale:-3},t:'Painful but clean.'},
   {l:'Fight it in appeal',odds:.5,win:{fx:{cash:-1000000},t:'You prove you paid genuinely. Most credit restored.'},lose:{fx:{cash:-9000000},t:'Credit blocked plus interest.'}}]},

  // ---- the world ----
  // arch: only businesses that have riders or a warehouse of stock (see business.ts)
  {title:'A heatwave',arch:['marketplace','food','health','brand'],text:'45°C in north India. Delivery workers are collapsing; customers are ordering more than ever.',c:[
   {l:'Rest stops, water and shorter shifts',fx:{cash:-2500000,morale:8,hype:8},t:'Your riders tell other riders. Your fleet grows.'},
   {l:'Business as usual',fx:{morale:-10,hype:-8},t:'A video of a rider fainting goes viral.'}]},
  {title:'Mumbai floods',arch:['marketplace','food','health','brand','hardware'],text:'Mumbai is flooded. Your warehouse in Bhiwandi has water up to the first shelf.',c:[
   {l:'Move stock to higher racks, pay for insurance claims',fx:{cash:-4000000,usersPct:-2},t:'Most of the stock survives. The claim takes a year.'},
   {l:'You did not have flood insurance',fx:{cash:-9000000,morale:-6},t:'Next year you will.'}]},
  {title:'A cyber attack',text:'Ransomware encrypted your order system. The attackers want $200,000 in crypto.',c:[
   {l:'Do not pay; restore from backups',odds:.65,win:{fx:{usersPct:-3,cash:-3000000},t:'Two days down. Backups worked.'},lose:{fx:{usersPct:-10,cash:-10000000,hype:-10},t:'Backups were incomplete. A week of chaos.'}},
   {l:'Report to CERT-In and bring in experts',fx:{cash:-6000000,hype:3,usersPct:-2},t:'Expensive but handled professionally.'}]},
  {title:'Elections in your state',text:'State elections are coming. Ad rates are up, and some approvals are slow because of the model code of conduct.',c:[
   {l:'Pause expansions until results',fx:{morale:-2},t:'Slower, safer.'},
   {l:'Keep pushing, plan around it',fx:{cash:-2000000,usersPct:2},t:'You grow while competitors wait.'}]},
  {title:'An acquisition offer for a small team',text:'A struggling startup offers its 12-person engineering team and product for ₹6 crore in stock.',min:2,c:[
   {l:'Acqui-hire them',fx:{own:-2,morale:6,usersPct:4},t:'Twelve great engineers, overnight.'},
   {l:'Hire the best three directly',fx:{cash:-3000000,morale:2},t:'Cheaper. The founders feel cheated.'}]},
  {title:'Your app goes down during IPL final',text:'Traffic spikes 20x during the IPL final ad slot you paid ₹2 crore for. The app crashes.',grp:'tech',c:[
   {l:'Public apology plus a big discount',fx:{cash:-5000000,hype:4},t:'Memes, then goodwill.'},
   {l:'Blame the cloud provider',fx:{hype:-12},t:'Nobody believes it.'}]},
];
