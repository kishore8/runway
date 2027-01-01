import type { Focus, Move, Play, Strength } from './turf.ts';
import { CITIES } from './turf-cities.ts';

// Simulation tuning. Exposure is the share of the district effect that reaches company-wide results.
// The remaining demand comes from outside this local network.
type Market = { exposure: number; audience: string; segments: [string,string]; focus: Record<Focus,string>; plays: Record<Exclude<Play,'hold'>,string> };
function channel(exposure: number, audience: string, segments: [string,string], needs: string[], actions: string[]): Market {
  const [price, service, product, name] = needs, [match, serve, build, loud] = actions;
  return { exposure, audience, segments, focus: {price, service, product, name}, plays: {match, serve, build, loud} };
}
const local = channel(1,'local orders',['Business buyers','Households'],
  ['total cost','reliable fulfilment','product quality','local reputation'],
  ['Match their offer','Extend service hours','Release the new range','Sponsor a local event']);
const delivery = channel(1,'repeat deliveries',['Office clusters','Residential blocks'],
  ['delivery fees','on-time arrivals','order accuracy','word of mouth'],
  ['Waive delivery fees','Staff the peak shift','Add live order tracking','Run a neighbourhood campaign']);
const consumer = channel(.65,'online reorders and retail demand',['Retail partners','Online shoppers'],
  ['basket price','easy returns','quality','brand recognition'],
  ['Offer a bundle','Open a returns desk','Release the next batch','Send samples to creators']);
const software = channel(.25,'business accounts referred by local teams',['Enterprise teams','Self-serve teams'],
  ['subscription costs','support response time','uptime','client references'],
  ['Offer annual credits','Staff a migration desk','Ship failover support','Publish a customer case study']);
const field = channel(.85,'contracts with local operators',['Institutional buyers','Independent operators'],
  ['contract value','field support','reliability','references'],
  ['Reprice the contract','Assign field technicians','Run a reliability trial','Host a buyer demo']);
const upi = channel(.5,'merchants accepting your QR and customers making repeat payments',['High-volume merchants','Independent shops'],
  ['cashback','settlement support','payment reliability','merchant trust'],
  ['Fund repeat-payment cashback','Staff a settlement helpline','Ship payment retries','Run a merchant referral drive']);
const markets: Record<string, Market> = {
  upi, qcom:delivery, food:delivery, logistics:delivery, saas:software, skincare:consumer, shoes:consumer, razor:consumer, chips:consumer, coffee:consumer,
  agri:field, ev:field, solar:field, deeptech:field,
  aiglobal:{ ...software, exposure:.1, audience:'agency referrals to overseas stores', segments:['US retail chains','Independent US stores'] },
  prop:channel(.9,'verified property enquiries',['Commercial brokers','Home buyers'],
    ['brokerage','viewing availability','listing accuracy','verified reviews'],
    ['Cap brokerage','Extend viewing hours','Verify new listings','Host an open house']),
  insure:channel(.4,'online policy applications from local referrals',['Group policies','Individual applicants'],
    ['premiums','claims support','cover terms','claims history'],
    ['Offer a group plan','Open a claims desk','Add a cover option','Invite policyholder referrals']),
  health:channel(.7,'patient appointments',['Partner clinics','Direct bookings'],
    ['consultation fees','follow-up care','clinical coverage','patient referrals'],
    ['Offer a care package','Add follow-up slots','Introduce a specialty clinic','Run a community health event']),
  edtech:channel(.4,'online enrolments from study groups',['Institutional cohorts','Independent learners'],
    ['tuition','mentor access','course depth','graduate outcomes'],
    ['Offer group tuition','Run mentor sessions','Launch a new module','Host an alumni panel']),
  gaming:channel(.2,'online players in local communities',['Competitive teams','Casual players'],
    ['pass prices','player support','game stability','streamer coverage'],
    ['Bundle season passes','Staff player support','Patch the live servers','Host a creator tournament']),
};
/* Online businesses compete for groups of customers, not for parts of the city: from the first month in the garage
   (systems/race.ts) to the last one on the campus (systems/turf-war.ts). One group stands for one district, in the same
   order, so the ids in every save and every rule stay as they are. */
const groups: Record<string, string[]> = {
  saas:['Startups','Agencies','Retail teams','Finance','Health teams','Logistics','Enterprise','Education'],
  aiglobal:['US boutiques','US chains','Agencies','Apparel','Home goods','Electronics','Beauty','Wholesale'],
  gaming:['Casual','Competitive','Creators','Guilds','Streamers','Collectors','Speedrunners','Social'],
  edtech:['Schools','Colleges','Test prep','Career switch','Languages','Certification','Tutoring','Corporate'],
  insure:['Families','Employees','First policy','Self-employed','Retirees','Small firms','Renewals','Savers'],
};
/** Does this business compete for customer groups instead of districts? */
export const online = (sector: string) => Object.hasOwn(groups, sector);
/** What the market with this id is called for this business: a customer group, or the district itself. */
export function marketNamed(sector: string, city: string, id: string): string {
  const i = CITIES[city]?.findIndex((x) => x.id === id) ?? -1;
  return (online(sector) && groups[sector][i]) || CITIES[city]?.[i]?.n || id;
}
export const marketFor = (sector: string): Market => markets[sector] || local;
export const exposure = (sector: string) => marketFor(sector).exposure;
export function tactic(sector: string, p: Play, fallback: {n:string;t:string}) {
  if (p === 'hold' || !markets[sector]) return fallback;
  return { n: marketFor(sector).plays[p], t: '' };
}
export function rivalMove(sector: string, mv: Move, fallback: {n:string;a:string;t:string}) {
  if (!mv || !markets[sector]) return fallback;
  const {focus, audience} = marketFor(sector);
  if (sector === 'upi') return {
    cut:{n:'Cashback week',a:'a cashback week',t:'Their app pays a reward on the third QR payment at the same shop.'},
    poach:{n:'QR switch',a:'a QR switch campaign',t:'They are asking merchants to make their QR the default at checkout.'},
    blitz:{n:'Referral drive',a:'a referral drive',t:'Their app is inviting regular payers to bring another shop online.'},
    doubt:{n:'Settlement dispute',a:'a settlement dispute',t:'They are circulating screenshots of delayed merchant settlements.'},
  }[mv];
  return {
    cut:{n:'New pricing',a:'a pricing campaign',t:'They are quoting a lower price for the first month.'},
    poach:{n:'Switching offer',a:'a switching offer',t:'They are contacting your regular customers directly.'},
    blitz:{n:'Campaign launch',a:'a campaign launch',t:'Their latest campaign targets ' + audience + '.'},
    doubt:{n:'Public comparison',a:'a public comparison',t:'They are questioning your record on ' + focus.service + '.'},
  }[mv];
}

type State = { sector:string; users:number; industry?: {last?: {carry:number; quality:number}} };
export function marketStrength(state: State, base: Strength): Strength {
  const last = state.industry?.last;
  if (!last) return base;
  const s = {...base}, volume = Math.max(10, Math.round(state.users * .04));
  const adjust = (k: Focus, n: number) => { s[k] = Math.max(0,Math.min(100,Math.round(s[k]+n))); };
  const load = Math.min(1, Math.max(0,last.carry / volume));
  // A backlog of risky activations erodes the credibility of both referrals and settlement support.
  if (state.sector === 'upi' || state.sector === 'insure') {
    adjust('name',-Math.min(24,load*100));
    adjust('service',-Math.min(18,load*75));
  } else if (['saas','aiglobal'].includes(state.sector)) adjust('name',Math.min(10,last.carry/2));
  else if (state.sector === 'food') adjust('service',(last.carry-65)/4);
  else if (['gaming','edtech','health','ev','shoes','logistics','deeptech'].includes(state.sector)) adjust('service',-load*16);
  if (last.quality) adjust('product',Math.min(10,last.quality));
  return s;
}

/** Local operations, office salaries and sector demand all affect a launch quote. */
export function launchMarket(sector:string, city: { size?:number; ops?:number; sal?:number; aff?:Record<string,number> }) {
  const local = exposure(sector);
  const affinity = city.aff?.[sector] || 0;
  const size = 1 + ((city.size ?? 1) - 1) * local;
  const costs = (city.ops ?? 1)*local + (city.sal ?? 1)*(1-local);
  return {
    audience: marketFor(sector).audience,
    cost: .5 + .5 * costs,
    demand: size * (1 + affinity),
    competition: (.7 + .3 * size) * (.6 + .4 * costs) / (1 + affinity),
  };
}
export function launchReadiness(state: State) {
  const s = marketStrength(state,{service:50, price:50, name:50, product:50});
  return (s.service + s.name + s.product) / 150;
}
