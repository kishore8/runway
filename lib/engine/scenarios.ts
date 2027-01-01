/*
 * Extra scripted scenarios: realistic situations Indian founders actually face.
 * G_MORE are early-stage cards (garage phase). The HQ events (H_MORE) are in events.ts, server only.
 * Fields: sec (one sector), grp ('tech' | 'goods'), need (a Playbook step done first),
 * when(S) (HQ only: extra condition on the state), min (HQ only: minimum funding goal reached).
 * Choice effects (fx): cash, users, usersPct, hype, morale, own (negative = dilution), team, layoff.
 */

const L=(v: any)=>Math.max(100000,Math.round(v/100000)*100000);
export const G_MORE = [
  // ---- everyone, early days ----
  // a notice period that holds an engineer for months is not a thing in at-will US jobs
  {id:'x_notice',cty:['in','uk','sg','ae','ng'],title:'The notice-period trap',text:'Your best engineer friend wants to join, but her company is holding her to a 90-day notice period. Buying it out costs ₹2.4 lakh.',c:[
   {l:'Pay the notice buyout',fx:{cash:-240000,team:1,morale:8},t:'She joins on Monday. The first week she ships more than you did all month.'},
   {l:'Wait three months',fx:{morale:-4},t:'She joins later. Until then, the work she would have done waits.'}]},
  {id:'x_parents',when:(S: any)=>false,/* family scenes are off */title:'Parents found out',text:'Your parents just learned you quit the job hunt to "do a startup". Your father asks when you will get a proper job, and a marriage proposal is waiting on hold.',c:[
   {l:'Sit them down with your plan and numbers',odds:.6,win:{fx:{morale:10},t:'Your mother asks for the website link to share with relatives. Your father is still quiet, but he reads it.'},lose:{fx:{morale:-8},t:'Dinner ends early. They are worried, not angry. It still hurts.'}},
   {l:'Promise to job hunt if it fails in 12 months',fx:{morale:3},t:'A deadline. Strangely, it sharpens your focus.'}]},
  {id:'x_rent',cty:'in',title:'Rent deposit for an office',text:'A small office in a tech park needs a 10-month deposit (₹3 lakh). The landlord will not budge, which is normal here.',c:[
   {l:'Take the office',fx:{cash:-300000,morale:6,hype:2},flag:{office:'rented'},t:'A real door with your logo on it. Candidates take you more seriously.'},
   {l:'Stay at home and meet at cafés',fx:{morale:-2},t:'Your cash lasts longer. The cafe staff now know your order.'}]},
  {id:'x_upiblock',title:'Bank account frozen',text:'A customer\'s payment got flagged in a cyber-fraud complaint far away, and your bank put a hold on your current account. This happens to many small businesses.',c:[
   {l:'Hire a lawyer to get it lifted (₹40k)',fx:{cash:-40000,morale:-3},t:'Two weeks of letters and visits. The hold is lifted on the disputed amount only.'},
   {l:'Wait it out and keep emailing the bank',odds:.5,win:{fx:{morale:-2},t:'The bank lifts it after the police confirm you were not involved.'},lose:{fx:{cash:-120000,morale:-8,users:-80},t:'A month with no account. You lose customers who could not pay you.'}}]},
  {id:'x_firstbig',title:'A big-company pilot',text:'A large company wants a pilot. Their procurement team asks for a 90-day payment term, a vendor code that takes 6 weeks, and a discount.',c:[
   {l:'Accept: the logo is worth it',fx:{cash:-150000,hype:10,users:200},t:'Their logo goes on your deck. Their money arrives four months later.'},
   {l:'Ask for 50% up front',odds:.4,win:{fx:{cash:200000,hype:6},t:'They agree. A founder-friendly manager pushed it through.'},lose:{fx:{morale:-3},t:'Procurement says no. The pilot goes to a bigger vendor.'}}]},
  {id:'x_tds',cty:'in',title:'TDS was deducted',text:'Your first client paid you ₹90,000 instead of ₹1 lakh. They deducted 10% TDS and say you can claim it when you file your tax return.',c:[
   {l:'Pay an accountant and claim it back next year',fx:{cash:-5000,morale:-1},t:'Two evenings of receipts, and your books are set up. The money is not lost, only a year late.'},
   {l:'Ask the client to pay the missing ₹10,000 now',odds:.4,win:{fx:{cash:10000},t:'They pay it, and will take it off a later invoice. You needed it this month.'},lose:{fx:{morale:-3,users:-30},t:'They were right to deduct it. The relationship cools.'}}]},
  {id:'x_poach',when:(S: any)=>(S.team||0)>=2,/* a co-founder is not an intern: there has to be a hire */title:'A rival poaches your intern',text:'Your star intern got an offer from a funded rival at twice the stipend.',c:[
   {l:'Match it and offer a full-time role',fx:{cash:-60000,morale:6},t:'She stays, and tells her college friends about you.'},
   {l:'Wish her well',fx:{morale:-3},t:'She leaves with a good recommendation from you. You might hire her back one day.'}]},
  {id:'x_linkedin',title:'Your LinkedIn post blew up',text:'You wrote honestly about why you started up and what it has cost you. It has 2 lakh views, and your inbox is full.',c:[
   {l:'Post every week about the journey',fx:{hype:12,users:300,morale:-3},t:'"Building in public" works. It also eats your Sunday evenings.'},
   {l:'Use it once to hire, then go quiet',fx:{hype:5,team:1,cash:-60000},t:'You hire a strong engineer from the comments.'}]},
  {id:'x_govtender',cty:'in',title:'A government tender',text:'A state department posts a tender that fits your product. Startups get relaxed rules on prior experience and turnover, but payment can take 6–9 months.',c:[
   {l:'Bid on it',need:'dpiit',odds:.4,win:{fx:{cash:600000,hype:8,users:500},t:'You win. A reference customer that bigger buyers trust.'},lose:{fx:{cash:-50000,morale:-3},t:'An established vendor wins on price. You learn how tenders work.'}},
   {l:'Too slow for you right now',fx:{},t:'You focus on customers who pay this month.'}]},
  {id:'x_laptop',title:'Laptop stolen',text:'Your laptop was stolen from a cab. It had the only copy of last week\'s work and your password manager was not set up.',c:[
   {l:'Buy a new one and set up proper backups',fx:{cash:-90000,morale:-4},t:'You lost a week. Every file now lives in two places.'},
   {l:'Work from your old college laptop',fx:{morale:-8},t:'It overheats every hour. Shipping slows down.'}]},
  {id:'x_mentor',title:'A mentor asks for equity',text:'A well-known "mentor" offers to open doors to investors, for 2% of the company. Founders often regret these deals.',c:[
   {l:'Give 2% on a vesting schedule tied to intros',fx:{own:-2,hype:4},t:'You sign an advisor agreement with vesting. If the intros never come, neither does the equity.'},
   {l:'Decline politely',fx:{},t:'Good mentors rarely ask for equity on the first call.'}]},
  {id:'x_dengue',cty:['in','sg'],title:'You are sick for two weeks',text:'Dengue season. You are in bed for two weeks while the business needs you.',c:[
   {l:'Stay in bed for two weeks and answer nobody',fx:{users:-50,morale:4},t:'You recover fully. A few customers churned; the business survived.'},
   {l:'Work from the hospital bed',fx:{morale:-12},t:'The work gets done, badly. Recovery takes twice as long.'}]},

  // ---- sector-specific ----
  {id:'x_qc_dark',sec:'qcom',title:'Dark store landlord trouble',text:'Residents complain about delivery riders crowding the lane outside your dark store. The housing society threatens to go to the municipality.',c:[
   {l:'Rent a parking spot and set rider rules (₹35k/mo)',fx:{cash:-105000,hype:3},t:'The lane is quiet. The society secretary now orders from you.'},
   {l:'Ignore it',odds:.4,win:{fx:{},t:'The complaints fade.'},lose:{fx:{cash:-200000,users:-200,morale:-5},t:'A sealing notice. You move the store in a hurry and lose a week of orders.'}}]},
  {id:'x_qc_rain',sec:'qcom',title:'Rain surge pricing',dyn:(X: any,e: any)=>({...e,c:[{...e.c[0],fx:{...e.c[0].fx,cash:Math.max(10000,Math.round(X.mrr*.02/1000)*1000)}},e.c[1]]}),text:'Heavy rain. Orders triple, riders are stuck, and customers are angry about late deliveries.',c:[
   {l:'Add a rain fee and pay riders a bonus',fx:{cash:40000,morale:4,hype:-2},t:'Riders show up. Some customers grumble, most understand.'},
   {l:'Pause deliveries in flooded areas',fx:{users:-60,hype:2},t:'You lose orders but nobody gets hurt. People notice.'}]},
  {id:'x_upi_mdr',sec:'upi',title:'Zero MDR squeeze',text:'UPI payments carry no merchant fee, so your payment revenue is close to zero. Your investor asks how you will ever make money.',c:[
   {l:'Add paid features: loans, ledgers, invoices',fx:{cash:-100000,hype:4,users:150},t:'Merchants pay for the tools, not the payments. Many fintechs make money this way.'},
   {l:'Chase volume and worry later',fx:{users:400,cash:-150000},t:'Users grow. Revenue does not.'}]},
  {id:'x_upi_kyc',sec:'upi',title:'KYC audit',text:'Your partner bank\'s audit found incomplete KYC for some merchants. The bank wants it fixed in 30 days or it will stop onboarding.',c:[
   {l:'Freeze onboarding and fix every file',fx:{users:-150,cash:-80000,morale:-3},t:'A painful month. The bank trusts you again.'},
   {l:'Fix only the flagged ones',odds:.5,win:{fx:{},t:'The bank accepts it.'},lose:{fx:{users:-500,hype:-8},t:'The bank pauses onboarding for 60 days.'}}]},
  {id:'x_saas_usd',cty:'in',sec:'saas',title:'Your first US customer',text:'A US company wants to buy, paying in dollars. You need a FIRA (proof of foreign payment) for export benefits, and they want a SOC 2 report.',c:[
   {l:'Sell to them, start SOC 2 (₹8 lakh)',fx:{cash:-800000,hype:10,users:40},t:'One dollar customer pays like ten Indian ones. SOC 2 opens more US doors.'},
   {l:'Stay India-only for now',fx:{morale:-2},t:'Simpler. Smaller.'}]},
  {id:'x_saas_custom',sec:'saas',title:'"Just one custom feature"',text:'Your biggest customer wants a custom feature only they will use. They hint they will leave without it.',c:[
   {l:'Build it',fx:{cash:-120000,morale:-5},t:'They stay. Your roadmap slips by a month.'},
   {l:'Offer it as a paid add-on',odds:.55,win:{fx:{cash:150000},t:'They pay for it. Now it is a product.'},lose:{fx:{users:-25,hype:-3},t:'They leave for a competitor who said yes.'}}]},
  {id:'x_ed_refund',sec:'edtech',when:(S: any)=>(S.users||0)>=300,title:'Refund complaints',text:'Parents post on social media that your sales calls pushed them into loans for courses. Consumer forums are filling up.',c:[
   {l:'Refund everyone who asks, stop loan sales',fx:{cash:-250000,hype:6,morale:4},t:'Expensive. The trust you earn is worth more.'},
   {l:'Defend how you sell',fx:{hype:-15,users:-200},t:'A news channel picks up the story.'}]},
  {id:'x_ed_exam',sec:'edtech',title:'Exam date moved',text:'The national exam your course targets has been postponed by three months. Students want to pause their subscriptions.',c:[
   {l:'Let them pause for free',fx:{cash:-80000,hype:5},t:'Students remember. Renewals go up next season.'},
   {l:'Launch a bonus revision series',fx:{cash:-50000,users:120},t:'Students use the extra time with you.'}]},
  {id:'x_food_fssai',sec:'food',title:'A hygiene complaint',text:'A customer posts a photo of a hair in their biryani from one of your partner kitchens. It is going viral.',c:[
   {l:'Refund, suspend the kitchen, audit all partners',fx:{cash:-60000,hype:2,users:-40},t:'Fast and public. The post now ends with "they handled it well".'},
   {l:'Send a coupon privately',fx:{hype:-10,users:-150},t:'The customer posts the coupon too.'}]},
  {id:'x_food_comm',sec:'food',when:(S: any)=>(S.users||0)>=500,title:'Restaurants want lower commission',text:'A restaurant association says your 25% commission is too high and threatens to delist.',c:[
   {l:'Drop to 18% for small restaurants',fx:{cash:-120000,users:200,hype:4},t:'Margins shrink. Your restaurant count grows.'},
   {l:'Hold your rate',odds:.5,win:{fx:{},t:'Most stay. You are their biggest channel.'},lose:{fx:{users:-300,hype:-6},t:'A hundred restaurants leave in a week.'}}]},
  {id:'x_razor_import',cty:'in',sec:'razor',title:'Blade import duty raised',text:'The budget raised customs duty on imported blade cartridges. Your margin drops by 8 points overnight.',c:[
   {l:'Find an Indian maker under Make in India',fx:{cash:-200000,hype:3},t:'Three months of samples. Cheaper and closer, after that.'},
   {l:'Raise prices by ₹20',fx:{users:-120},t:'Some customers go back to the big brand.'}]},
  {id:'x_chips_shelf',sec:'chips',title:'Shelf space in kirana stores',text:'A big chips brand pays shopkeepers to keep their packs at eye level. Your packs are on the bottom shelf.',c:[
   {l:'Pay shops ₹200 a month for display',fx:{cash:-180000,users:500},t:'Eye level sells. Literally.'},
   {l:'Give shopkeepers higher margin instead',fx:{cash:-90000,users:280,morale:2},t:'Shopkeepers push your packs to customers themselves.'}]},
  {id:'x_chips_exp',sec:'chips',title:'Expired stock returns',text:'Distributors are sending back packs that crossed their expiry date and want full credit.',c:[
   {l:'Take them back',fx:{cash:-140000,hype:2},t:'Distributors trust you. You make smaller batches from now on.'},
   {l:'Refuse',fx:{users:-250},t:'Two distributors drop you.'}]},
  {id:'x_skin_claim',sec:'skincare',title:'"Dermatologist tested" claim',text:'The advertising standards body flags your ad claim "removes pigmentation in 7 days". You have no clinical study.',c:[
   {l:'Pull the ad and fund a proper study',fx:{cash:-300000,hype:-3},t:'Six months later you have real data and a claim nobody can touch.'},
   {l:'Rephrase and keep running',fx:{hype:-6,users:-80},t:'The watchdog names you in its monthly list.'}]},
  {id:'x_skin_qcom',sec:'skincare',title:'Quick commerce listing',text:'A 10-minute delivery app will list you, but wants a 30% margin and free stock for 50 stores.',c:[
   {l:'Go on it',fx:{cash:-250000,users:700,hype:6},t:'Impulse buys at midnight. Sales spike.'},
   {l:'Stay D2C only',fx:{},t:'Your margin is safe. Your reach is not.'}]},
  {id:'x_coffee_crop',sec:'coffee',title:'Bad harvest in Chikmagalur',text:'Unseasonal rain hit the coffee estates. Green bean prices are up 40%.',c:[
   {l:'Absorb the cost for two months',fx:{cash:-220000,morale:2},t:'Customers never notice. Your accountant does.'},
   {l:'Raise prices and tell the story',fx:{users:-60,hype:4},t:'Most customers like knowing where the beans come from.'}]},
  {id:'x_shoes_size',sec:'shoes',title:'Return rate at 30%',text:'Customers order two sizes and return one. Reverse shipping is eating your margin.',c:[
   {l:'Build a size guide with foot scanning',fx:{cash:-200000,hype:4},t:'Returns drop to 14%.'},
   {l:'Charge for returns',fx:{users:-150},t:'Returns drop. So do orders.'}]},
  {id:'x_shoes_fake',sec:'shoes',title:'Fake copies on marketplaces',text:'Copies of your best-selling sneaker are selling at half price on marketplaces.',c:[
   {l:'Register a design and file takedowns',need:'tm',fx:{cash:-80000,hype:3},t:'Most listings come down within a week.'},
   {l:'Ignore it',fx:{users:-120,hype:-3},t:'Some customers buy the copy and blame you for the quality.'}]},
  {id:'x_goods_moq',grp:'goods',title:'Minimum order quantity',text:'Your manufacturer will only run a batch of 10,000 units, far more than you have sold so far.',c:[
   {l:'Order 10,000 and push sales',fx:{cash:-400000,users:300},t:'Cheap per unit. Your living room is a warehouse now.'},
   {l:'Pay extra for a 3,000 run',fx:{cash:-180000},t:'Less risk. Thinner margin.'}]},
  {id:'x_goods_amazon',grp:'goods',title:'Marketplace ad spend',text:'Your product is buried on page 5 of a big marketplace. Sponsored ads could bring it up, at ₹40 a click.',c:[
   {l:'Spend ₹1.5 lakh on ads',fx:{cash:-150000,users:450,hype:3},t:'You reach page 1. You need to keep paying to stay there.'},
   {l:'Focus on reviews from early buyers',fx:{users:120,morale:2},t:'Slower, but the reviews keep working for free.'}]},
  {id:'x_tech_downtime',grp:'tech',title:'Cloud bill shock',text:'A test server was left running with a GPU. This month\'s cloud bill is ₹2.6 lakh instead of ₹30k.',c:[
   {l:'Pay it and set budget alerts',fx:{cash:-260000,morale:-3},t:'An expensive lesson. Alerts are on everywhere now.'},
   {l:'Ask the cloud company for a credit',odds:.6,win:{fx:{cash:-40000},t:'They waive most of it, since you are a startup in their programme.'},lose:{fx:{cash:-260000},t:'No luck this time.'}}]},
  {id:'x_tech_playstore',grp:'tech',title:'App removed from the app store',text:'The app store removed your app for a policy issue with the permissions you request. Downloads stop.',c:[
   {l:'Remove the permission and appeal',fx:{users:-100,morale:-3},t:'Back in five days.'},
   {l:'Push users to the website meanwhile',fx:{users:-40,cash:-30000},t:'You learn your web version matters too.'}]},
];
