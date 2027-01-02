/*
 * Runway: game engine.
 * Pure game rules, shared by the server (authoritative) and the browser (read-only display and prediction).
 * The module keeps the "current" state in S while one synchronous call runs; every exported
 * function binds its own state first, so calls never leak into each other.
 * Randomness comes from a seeded generator stored in the state, and the seed never leaves the server.
 * Typing is loose here on purpose (ported from the prototype); the exported API is typed below.
 */
import { runwayLabel, THIN_LABEL } from './runway-label.ts';
import { cloneState } from './clone.ts';
import { cofounderLines, cofLines } from './cofounder.ts';
import * as Bond from './cofounder-bond.ts';
import { G_MORE } from './scenarios.ts';
import * as Year from './founder-year.ts';
import * as Industry from './industry.ts';
import * as Track from './track-record.ts';
import { opponent, settleField } from './field-work.ts';
import * as Campus from './campus.ts';
import { calendar, spendTime, homecoming, downtime, bookTime, finishTime } from './founder-time.ts';
import {
  customerTrouble,
  fortnightAct,
  fortnightChurn,
  fortnightInfo,
  fortnightMonth,
  fortnightTick,
} from './systems/fortnight.ts';
import { mergerBegin, mergerInfo, mergerMonth, mergerPlan } from './systems/merger.ts';
import * as Breath from './breathing.ts';
import * as SaveFormat from './save-format.ts';
import * as Promises from './promises.ts';
import { apply } from './systems/effect-rules.ts';
import * as Owed from './owed.ts';
import * as Open from './open-market.ts';
import { invented } from './written-years.ts';
import { openMail } from './systems/open-market.ts';
import { MERGE } from './merger.ts';
import { onAir, challenge, recordAir, settleAir } from './on-air.ts';
import { pressStep } from './press.ts';
import { reportCard } from './report.ts';
import { reviewGame, judgeDecision } from './review.ts';
import { LIVE as LIVEDEC, LIVE_KINDS } from './live.ts';
import { liveOn as calOn } from './calendar.ts';
import {
  accountsStep,
  accountsView,
  accountApply,
  accountWord,
  launchInfo as launchInfo0,
  launchStart,
  launchStep,
} from './accounts.ts';
import * as Words from './story-words.ts';
import { LINEUP_IN } from './countries/lineup-in.ts';
import * as SP from './sector-profile.ts';
import { TWISTS, pickTwists, twistArcs } from './twists.ts';
import { loc as locP, money as moneyP, fmtI, INDIA_RE, indiaRe } from './countries/base.ts';
import { META, COUNTRY_LIST, INDIA_ONLY_STARTS, ABROAD_EXPANSION } from './countries/meta.ts';
import { BOOT } from './countries/boot.ts';
import { MOMENTS } from './moments.ts';
import { LATER, RARE, RELIEF } from './consequences.ts';
import { season, INFLATION, LOAN_RATE } from './economy.ts';
import { OPS, OPS_PROBLEMS } from './ops.ts';
import { clears, counterResult, verdict } from './decision.ts';
import { standout } from './standout.ts';
import { plotAt } from './campus-grid.ts';
import * as MoraleBook from './morale-book.ts';
import * as Energy from './energy.ts';
import { inOne, withFullPrice } from './full-price.ts';
import * as Pulse from './pulse.ts';
import { hypeNext } from './word-of-mouth.ts';
import * as Spend from './spend.ts';
import * as PlaceNames from './place-names.ts';
import * as NeedSite from './need-site.ts';
import { shape as shapeOf } from './mind/usual.ts';
import { keepsakes, putUp } from './keepsakes.ts';
import { ORIGINS, originFor } from './origins.ts';
import { eveningsOnly, jobArcs, jobSalary, startingSalary } from './day-job.ts';
import { TRAITS, TRAIT_KEYS, ASKS, AWAY, REMEMBERS, PASSED } from './people.ts';
import { WORLD, weekOfDay, worldOfWeek } from './world.ts';
import * as FIN from './finance.ts';
import * as B2 from '../engine2/brain/index.ts';
import { KITS, DESK as KDESK } from './kits.ts';
import { CALLBACKS, cbFor, quoteOf } from './callbacks.ts';
import { ABIL, lvlOf, nextAt, cooldown as abCd, monthXP, crewFrom } from './crew.ts';
import { pitchQs } from './pitchq.ts';
import * as WW from './waitwork.ts';
import * as CH from './chain.ts';
import { AREAS, MARK_SCORE, areaOf, learn as skLearn, extremes as skExt, KINDS_OF } from './skills.ts';
import * as MK from './market.ts';
import { negotiation } from './negotiation.ts';
import * as LS from './listing.ts';
import * as Worth from './share-value.ts';
import * as Tower from './tower.ts';
import * as Guide from './guidance.ts';
import * as Turf from './turf.ts';
import { exposure, launchMarket, launchReadiness } from './markets.ts';
import { objection } from './offer-fit.ts';
import * as Stale from './stale-offers.ts';
import * as Link from './link.ts';
import { concerns, costMul, reaches, shockCard, type Shock } from './shock.ts';
import { paidPlace, placesFor } from './first-place.ts';
import { leads as deckLeads, type Lead } from './deck-lead.ts';
import { missingSides, type Seen as OptionSeen } from './opportunity.ts';
import { handedOver, handoverLine, shortHandover } from './handed-on.ts';
import * as NV from './nerve.ts';
import * as RS from './results.ts';
import * as PV from './preview.ts';
import * as TO from './tradeoffs.ts';
import * as STANCE from './pitch-stance.ts';
import * as Evidence from './evidence.ts';
import * as Road from './roadshow.ts';
import { bidAct, bidPrice, bidTick } from './systems/bidding.ts';
export { bidInfo } from './systems/bidding.ts';
import * as GarageFit from './garage-fit.ts';
import * as FirstRead from './mind/first-read.ts';
import {
  focusChose,
  focusInfo,
  usualFor,
  usualNote,
  usualRan,
  formKeep,
  formPace,
  mindBefore,
  mindChose,
  mindEvent,
  mindFiled,
  mindStep,
  planFit,
  planFx,
  planInfo,
  plotPublic,
  ruleStop,
  rulesInfo,
} from './systems/mind.ts';
export { firesNow, focusInfo, focusName, formPace, planInfo, rulesInfo } from './systems/mind.ts';
export { ap, cityHealth, msgResolve, runwayLabel };
import * as FM from './first-mistake.ts';
import * as BD from './board.ts';
import * as LP from './late-payment.ts';
import * as SO from './standing.ts';
import * as VO from './voices.ts';
import * as CX from './context.ts';
import {
  archFor,
  SKIN,
  BREAK_ROOM,
  ECON,
  ROUND_MULT,
  TUNE,
  KPI,
  FIRSTS,
  FIRSTS_BY_SECTOR,
  productFor,
  marketSize,
  isPlace,
  buildIt,
} from './business.ts';
/* Country content. India is built in; the other countries' packs, local cards and line-ups come from
   boot.ts: all of them on the server and in tests, none in the browser, which loads them on demand
   (foreign.ts, registerCountries) before it shows a company outside India. */
import {
  CARDC,
  setCARDC,
  EV,
  QUIET,
  STREAM,
  PK,
  CTRY,
  TAXR,
  S,
  M,
  SCALE_DRAG,
  NOWRT,
  WHY,
  TRAP,
  TRQ,
  TRME,
  TRSC,
  TRALT,
  SHOCK_P,
  INV_YEARS,
  DEED,
  ENERGY_ON,
  NERVE_ON,
  HOLD_GO,
  STORY,
  STORY_EPI,
  ACT_NOW,
  setEV,
  setQUIET,
  setSTREAM,
  setPK,
  setCTRY,
  setTAXR,
  setS,
  setM,
  setSCALE_DRAG,
  setNOWRT,
  setWHY,
  setTRAP,
  setTRQ,
  setTRME,
  setTRSC,
  setTRALT,
  setSHOCK_P,
  setINV_YEARS,
  setDEED,
  setENERGY_ON,
  setNERVE_ON,
  setHOLD_GO,
  setSTORY,
  setSTORY_EPI,
  setACT_NOW,
} from './state.ts';
const PACKS: Record<string, any> = {},
  LOCAL: Record<string, any> = {},
  LINEUP: Record<string, any[]> = { in: LINEUP_IN };
export function registerCountries(f: any) {
  if (!f) return;
  Object.assign(PACKS, f.packs);
  Object.assign(LOCAL, f.local);
  Object.assign(LINEUP, f.lineup);
}
/** Is this country's full content loaded? (India always is.) */
export const countryReady = (id?: string) => !id || id === 'in' || !!PACKS[id];
registerCountries(BOOT);

export const emit = (e: any) => {
  if (!QUIET) EV.push(e);
};
export const toast = (m: any): any => emit({ t: 'toast', m });
export const snd = (k: any) => emit({ t: 'snd', k });
const confetti = (x = 0, z = 0, n = 110, c?: any) => emit({ t: 'confetti', x, z, n, c });
const raidFx = (ok: any, name: any, c: any) => emit({ t: 'raid', ok, name, c });
export const news = (k: any, m: any) => emit({ t: 'news', k, m, city: S.city, sector: S.sector });
const render = () => {},
  save = () => {},
  renderModal = () => {};
const aiReady = () => !!S.aiOn;
/* Each launched city has its own 10x10 map. Plot ids are cityIndex*100 + row*10 + col. */
/* the campus grid: 24x24 per city. You start in the middle and buy rings of land outwards (up to 11), like a village that keeps growing. */
const GW = 24,
  PLOT = GW * GW,
  CEN = (GW - 1) / 2,
  HQI = (GW / 2 - 1) * GW + (GW / 2 - 1);
const tilePos = (i: any) => {
  const l = ((i % PLOT) + PLOT) % PLOT;
  return [plotAt(l % GW, GW), plotAt(Math.floor(l / GW), GW)];
};
/* While a system is running, its draws come from its own stream: story cards, the rival, fundraising and exits, and the
   month's market and fines each have one. A new draw inside one of them no longer shifts the luck of the others. inStream
   is set by thin wrappers around each system's entry points (listed after dice() below); draws outside them use the shared stream. */

function inStream<T>(k: string, f: () => T): T {
  const o = STREAM;
  setSTREAM(k);
  try {
    return f();
  } finally {
    setSTREAM(o);
  }
}
export function rng() {
  if (STREAM) return dice(STREAM);
  S.seed = (S.seed + 0x6d2b79f5) | 0;
  let t = S.seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
/* Separate dice. rng() above is one stream shared by everything that has not been moved yet, so a new draw anywhere shifts the luck everywhere after it.
   dice(name) is a stream of its own: its seed is derived once from the game's seed and its name, and drawing from it never moves rng() or any other stream.
   New rules draw from here (or from a hash of the month, as context.ts, nerve.ts and listing.ts do). Streams in use: 'board' (votes), 'listing' (listing-day demand and price). */
function dice(name: string) {
  const D = (S.dice = S.dice || {});
  let x = D[name];
  if (x == null) {
    let h = S.seed | 0;
    for (let i = 0; i < name.length; i++) h = Math.imul(h ^ name.charCodeAt(i), 0x01000193);
    x = h | 0;
  }
  x = (x + 0x6d2b79f5) | 0;
  D[name] = x;
  let t = x;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export { dice as diceRoll };
/* entry points of each system, run on its own stream */
function hqEvent(...a: any[]) {
  return inStream('events', () => (hqEvent__ as any)(...a));
}
function drawCard(...a: any[]) {
  return inStream('events', () => (drawCard__ as any)(...a));
}
function liveAdd(...a: any[]) {
  return inStream('events', () => (liveAdd__ as any)(...a));
}
function alUse(...a: any[]) {
  return inStream('events', () => (alUse__ as any)(...a));
}
function laterAdd(...a: any[]) {
  return inStream('events', () => (laterAdd__ as any)(...a));
}
function cbStep(...a: any[]) {
  return inStream('events', () => (cbStep__ as any)(...a));
}
function rivalStep(...a: any[]) {
  return inStream('rival', () => (rivalStep__ as any)(...a));
}
function rivalBrain(...a: any[]) {
  return inStream('rival', () => (rivalBrain__ as any)(...a));
}
function raid(...a: any[]) {
  return inStream('rival', () => (raid__ as any)(...a));
}
function hostile(...a: any[]) {
  return inStream('rival', () => (hostile__ as any)(...a));
}
function buyRival(...a: any[]) {
  return inStream('rival', () => (buyRival__ as any)(...a));
}
function tickRaise(...a: any[]) {
  return inStream('money', () => (tickRaise__ as any)(...a));
}
function exitOpen(...a: any[]) {
  return inStream('money', () => (exitOpen__ as any)(...a));
}
function exitCounter(...a: any[]) {
  return inStream('money', () => (exitCounter__ as any)(...a));
}
function exitAccept(...a: any[]) {
  return inStream('money', () => (exitAccept__ as any)(...a));
}
function raiseDeck(...a: any[]) {
  return inStream('money', () => (raiseDeck__ as any)(...a));
}
function pitchAns(...a: any[]) {
  return inStream('money', () => (pitchAns__ as any)(...a));
}
function closeRound(...a: any[]) {
  return inStream('money', () => (closeRound__ as any)(...a));
}
function partnerPitch(...a: any[]) {
  return inStream('money', () => (partnerPitch__ as any)(...a));
}
function makeSheet(...a: any[]) {
  return inStream('money', () => (makeSheet__ as any)(...a));
}
function opsRaise(...a: any[]) {
  return inStream('money', () => (opsRaise__ as any)(...a));
}
function boardStep(...a: any[]) {
  return inStream('money', () => (boardStep__ as any)(...a));
}
function resolveMonth(...a: any[]) {
  return inStream('market', () => (resolveMonth__ as any)(...a));
}
function shockStep(...a: any[]) {
  return inStream('market', () => (shockStep__ as any)(...a));
}
function marketTick(...a: any[]) {
  return inStream('market', () => (marketTick__ as any)(...a));
}
function seatStep(...a: any[]) {
  return inStream('market', () => (seatStep__ as any)(...a));
}
export function attackPlayer(...a: Parameters<typeof attackPlayer__>) {
  return inStream('rival', () => attackPlayer__(...a));
}

const esc = (s: any) =>
  String(s).replace(
    /[&<>"']/g,
    (c: any) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c as '&'],
  );

const fmtIn = (n: any) => {
  n = Math.round(n);
  const a = Math.abs(n),
    s = n < 0 ? '-' : '',
    f = (x: any, d: any) => String(parseFloat(x.toFixed(d)));
  /* past ₹1 lakh crore the commas stop helping: ₹7.36 lakh Cr, not ₹7,35,721Cr */
  if (a >= 1e12) {
    const v = a / 1e12;
    return s + (v >= 100 ? Math.round(v).toLocaleString('en-IN') : f(v, v >= 10 ? 1 : 2)) + ' lakh Cr';
  }
  return a >= 1e10
    ? s + Math.round(a / 1e7).toLocaleString('en-IN') + 'Cr'
    : /* a number that rounds up to the next unit is written in it: ₹1L, not ₹100k; ₹1Cr, not ₹100L */ a >= 9995000
      ? s + f(a / 1e7, a >= 1e9 ? 0 : a >= 1e8 ? 1 : 2) + 'Cr'
      : a >= 99950
        ? s + f(a / 1e5, a >= 1e6 ? 1 : 2) + 'L'
        : a >= 1e3
          ? s + f(a / 1e3, 1) + 'k'
          : String(n);
};
const fmt = (n: any) => (PK ? fmtI(n) : fmtIn(n));
/* the most a company can spend on marketing in a month (₹100 crore); the API allows the same */
const BUDMAX = 1e9;
const money = (n: any) => (PK ? moneyP(PK, n) : (n < 0 ? '−₹' : '₹') + fmtIn(Math.abs(n)));
const clamp = (v: any, a = 0, b = 100) => Math.max(a, Math.min(b, v));
export const rnd = (n: any) => Math.floor(rng() * n);
const K = 'pinkslip-india-v1';

const SECTORS: any[] = [
  {
    id: 'qcom',
    grp: 'tech',
    name: 'Quick commerce',
    like: 'Zepto, Blinkit',
    pitch: '10-minute grocery delivery from dark stores',
    vpu: 240,
    g: 1.3,
    extra: 60000,
    co: 'PalBhar',
    tag: 'Fast growth, heavy burn',
    story:
      'Every evening after standup you ordered groceries that took 40 minutes to arrive. You are sure 10 minutes is possible, with a small dark store in every neighbourhood.',
  },
  {
    id: 'upi',
    grp: 'tech',
    name: 'UPI payments',
    like: 'PhonePe, Paytm',
    pitch: 'A UPI app with rewards for small shops',
    vpu: 170,
    g: 1.65,
    extra: 0,
    co: 'PaySetu',
    tag: 'Spreads fast, thin margins',
    story:
      "Your uncle's medical shop still loses money to cash mistakes and card fees. The big payment apps never built anything for small shops like his.",
  },
  {
    id: 'saas',
    grp: 'tech',
    name: 'B2B SaaS',
    like: 'Zoho, Freshworks',
    pitch: 'Billing and GST software for small businesses',
    vpu: 420,
    g: 0.9,
    extra: 0,
    co: 'KhataCloud',
    tag: 'High value, slow growth',
    story:
      'For six years you built dashboards for a fintech. Meanwhile every small business you know still files GST from a messy Excel sheet.',
  },
  {
    id: 'edtech',
    grp: 'tech',
    name: 'Edtech',
    like: 'PhysicsWallah, Unacademy',
    pitch: 'Affordable exam prep in Hindi and English',
    vpu: 300,
    g: 1.1,
    extra: 0,
    co: 'PadhoPro',
    tag: 'Balanced',
    story:
      "Your cousin's family spent ₹1.5 lakh on exam coaching in another city. You think great teaching should cost a tenth of that, in the student's own language.",
  },
  {
    id: 'food',
    grp: 'tech',
    name: 'Food delivery',
    like: 'Swiggy, Zomato',
    pitch: 'Home-chef meals delivered across the city',
    vpu: 220,
    g: 1.35,
    extra: 30000,
    co: 'GharKaKhana',
    tag: 'Fast growth, delivery costs',
    story:
      "A neighbourhood aunty's tiffin service got you through your first job. Her food beats any restaurant's, and nobody outside your lane knows about it.",
  },
  {
    id: 'razor',
    grp: 'goods',
    name: 'Razors and grooming',
    like: 'Bombay Shaving Company',
    pitch: 'Sharp, affordable razors and shaving kits',
    vpu: 190,
    g: 1.2,
    extra: 25000,
    co: 'Dhaar',
    tag: 'Repeat buyers, inventory-heavy',
    story:
      'Your father has used the same imported razor for 30 years and complains about the price every month. You think India can make a better blade for less.',
  },
  {
    id: 'chips',
    grp: 'goods',
    name: 'Snacks and chips',
    like: 'Balaji Wafers, Too Yumm',
    pitch: 'Masala chips from a family recipe',
    vpu: 120,
    g: 1.55,
    extra: 50000,
    co: 'Chatpata Co',
    tag: 'Huge volume, tiny margins',
    story:
      "Your grandmother's masala chips were the hit of every office potluck. Colleagues kept asking where they could buy a packet.",
  },
  {
    id: 'skincare',
    grp: 'goods',
    name: 'Skincare',
    like: 'Mamaearth, Minimalist',
    pitch: 'Ayurvedic skincare made for Indian weather',
    vpu: 260,
    g: 1.15,
    extra: 20000,
    co: 'Neem & Co',
    tag: 'Brand-led, ad-hungry',
    story:
      'Your sister spent years looking for skincare that works in Indian humidity without harsh chemicals. She is your first customer and your toughest critic.',
  },
  {
    id: 'coffee',
    grp: 'goods',
    name: 'Specialty coffee',
    like: 'Blue Tokai, Sleepy Owl',
    pitch: 'Estate coffee roasted and shipped fresh',
    vpu: 240,
    g: 1.12,
    extra: 20000,
    co: 'Kaapi Kaadu',
    tag: 'Premium, loyal customers',
    story:
      "Your family's small estate in the Western Ghats sells beans at commodity prices. The same beans sell for ten times more as specialty coffee in city cafes.",
  },
  {
    id: 'shoes',
    grp: 'goods',
    name: 'Footwear',
    like: "Neeman's, Bata",
    pitch: 'Comfortable sneakers from recycled materials',
    vpu: 280,
    g: 0.9,
    extra: 40000,
    co: 'Chappal Lab',
    tag: 'High value, slow repeat',
    story:
      'You walked 15,000 steps a day in cheap office shoes and wrecked your knees. You want stylish, comfortable footwear made in India.',
  },
];
const GROUPS = [
  ['tech', 'Tech startups'],
  ['goods', 'Consumer products'],
];
const GSTR = {
  qcom: [5, 'Most packaged groceries are taxed at 5% after GST 2.0.'],
  upi: [18, 'Payment and platform fees are services, taxed at 18%.'],
  saas: [18, 'Software subscriptions are services, taxed at 18%.'],
  edtech: [18, 'Paid online coaching is taxed at 18%.'],
  food: [5, 'Restaurant food sold through delivery apps is taxed at 5%, without input tax credit.'],
  razor: [5, 'Shaving products moved to 5% under GST 2.0. Confirm the rate for your exact HSN code.'],
  chips: [5, 'Packaged namkeen moved from 12% to 5% under GST 2.0.'],
  skincare: [18, 'Skin care was not cut under GST 2.0 and stays at 18%.'],
  coffee: [5, 'Coffee moved to 5% under GST 2.0.'],
  shoes: [5, 'Footwear up to ₹2,500 a pair is taxed at 5%; pricier pairs at 18%.'],
};

const CITYP: any = {
  Bengaluru: {
    st: 'Karnataka',
    lang: 'Kannada',
    tier: 1,
    sal: 1.15,
    ops: 1.2,
    arpu: 1.1,
    size: 1.3,
    pitch: 6,
    pt: 1,
    lm: 'dome',
    aff: { saas: 0.15, qcom: 0.1, edtech: 0.08, upi: 0.05 },
    prog: "Karnataka's Elevate programme gives grants to early startups without taking equity.",
    note: "India's startup capital: the deepest pool of talent and investors, but the priciest engineers and the worst traffic.",
  },
  Hyderabad: {
    st: 'Telangana',
    lang: 'Telugu',
    tier: 1,
    sal: 1,
    ops: 0.9,
    arpu: 1,
    size: 1.15,
    pitch: 3,
    pt: 1,
    lm: 'charminar',
    aff: { saas: 0.1, food: 0.1, edtech: 0.06, coffee: 0.05 },
    prog: 'T-Hub, a partnership between the Telangana government, IIIT Hyderabad, ISB and NALSAR, incubates startups.',
    note: 'A fast-growing tech hub: costs below Bengaluru and strong state support through T-Hub.',
  },
  Mumbai: {
    st: 'Maharashtra',
    lang: 'Marathi and Hindi',
    tier: 1,
    sal: 1.1,
    ops: 1.45,
    arpu: 1.2,
    size: 1.4,
    pitch: 5,
    pt: 1,
    lm: 'gateway',
    aff: { upi: 0.1, skincare: 0.12, food: 0.08, razor: 0.06 },
    prog: "The Maharashtra State Innovation Society runs the state's startup programmes.",
    note: 'The money capital: big-spending customers and investors, but painful office rents.',
  },
  'Delhi NCR': {
    st: 'Delhi and Haryana',
    lang: 'Hindi',
    tier: 1,
    sal: 1.05,
    ops: 1.15,
    arpu: 1.12,
    size: 1.45,
    pitch: 4,
    pt: 0,
    lm: 'arch',
    aff: { qcom: 0.12, food: 0.1, skincare: 0.08, shoes: 0.08 },
    prog: null,
    note: 'A huge consumer market for delivery and D2C brands. Delhi and Haryana levy no professional tax.',
  },
  Pune: {
    st: 'Maharashtra',
    lang: 'Marathi',
    tier: 1,
    sal: 0.95,
    ops: 0.85,
    arpu: 1,
    size: 0.9,
    pitch: 1,
    pt: 1,
    lm: 'fort',
    aff: { edtech: 0.12, saas: 0.08, chips: 0.05 },
    prog: "The Maharashtra State Innovation Society runs the state's startup programmes.",
    note: 'A student city with strong engineers at lower cost: a great test market for edtech.',
  },
  Chennai: {
    st: 'Tamil Nadu',
    lang: 'Tamil',
    tier: 1,
    sal: 0.92,
    ops: 0.9,
    arpu: 0.98,
    size: 1,
    pitch: 2,
    pt: 1,
    lm: 'clock',
    aff: { saas: 0.2, coffee: 0.1 },
    prog: 'StartupTN, the Tamil Nadu Startup and Innovation Mission, runs seed grants such as TANSEED.',
    note: "India's SaaS hub: deep product talent at reasonable cost, and customers who expect Tamil.",
  },
  Kolkata: { st: 'West Bengal', lang: 'Bengali', tier: 1, size: 1.1 },
  Ahmedabad: { st: 'Gujarat', lang: 'Gujarati', tier: 1, size: 1 },
  Jaipur: { st: 'Rajasthan', lang: 'Hindi', tier: 2, size: 0.7 },
  Lucknow: { st: 'Uttar Pradesh', lang: 'Hindi', tier: 2, size: 0.75 },
  Kochi: { st: 'Kerala', lang: 'Malayalam', tier: 2, size: 0.6 },
  Indore: { st: 'Madhya Pradesh', lang: 'Hindi', tier: 2, size: 0.6 },
  Chandigarh: { st: 'Chandigarh', lang: 'Punjabi and Hindi', tier: 2, size: 0.55 },
  Coimbatore: { st: 'Tamil Nadu', lang: 'Tamil', tier: 2, size: 0.55 },
  Bhubaneswar: { st: 'Odisha', lang: 'Odia', tier: 2, size: 0.5 },
  Nagpur: { st: 'Maharashtra', lang: 'Marathi', tier: 2, size: 0.5 },
};
const CITIES = [
  'Bengaluru',
  'Mumbai',
  'Delhi NCR',
  'Hyderabad',
  'Pune',
  'Chennai',
  'Kolkata',
  'Ahmedabad',
  'Jaipur',
  'Lucknow',
  'Kochi',
  'Indore',
  'Chandigarh',
  'Coimbatore',
  'Bhubaneswar',
  'Nagpur',
];
const IN_CITIES = [...CITIES];

import { launchCost } from './launch-cost.ts';
const cofSubject = (g: string) => (g === 'm' ? 'he' : g === 'n' ? 'they' : 'she');
const G: any[] = [
  {
    id: 'cofounder',
    title: 'The co-founder question',
    get text() {
      const o = S && S.origin;
      return (
        (o === 'student'
          ? 'Priya, who built the project with you in college,'
          : o === 'heir'
            ? "Priya, a friend who knows your family's trade,"
            : o === 'returnee'
              ? CTRY && CTRY !== 'in'
                ? 'Priya, a local founder you met in your first week,'
                : 'Priya, an old friend who never left,'
              : o === 'serial'
                ? 'Priya, who stayed with you to the end last time,'
                : o === 'sidehustle'
                  ? 'Priya, who sits next to you at your day job and knows what you do at night,'
                  : o === 'quit'
                    ? 'Priya, your old tech lead, heard you resigned. She'
                    : 'Priya, your old tech lead, got the same email. She') +
        (o === 'quit' || o === 'laidoff' || !o ? '' : ' says ' + cofSubject(S.cofG)) +
        ' wants in, for 40% of the company.'
      );
    },
    set text(v) {
      Object.defineProperty(this, 'text', { value: v, writable: true, enumerable: true, configurable: true });
    },
    c: [
      {
        l: 'Bring her on',
        fx: { team: 1, morale: 15, hype: 5, own: -40 },
        t: 'Two founders, one whiteboard. Costs go up, and so does your speed.',
      },
      { l: 'Go solo for now', fx: { morale: -5 }, t: 'You keep 100% of the company, and 100% of the 2 am pages.' },
    ],
  },
  {
    id: 'shark',
    title: 'The Big Pitch audition',
    text: 'Your episode could reach crores of viewers. The judges are known to be tough on valuations.',
    c: [
      {
        l: 'Go on the show',
        odds: 0.45,
        win: {
          fx: { cash: 3000000, own: -12, hype: 35, users: 1500 },
          t: 'Two judges fought over you. Deal: ₹30 lakh for 12%. Your website crashed from the traffic.',
        },
        lose: { fx: { hype: 15, users: 500, morale: -5 }, t: 'No deal, but the episode aired. Sign-ups still jumped.' },
      },
      { l: 'Not ready yet', fx: { morale: 3 }, t: 'Maybe next season.' },
    ],
  },
  {
    id: 'angel',
    when: (S: any) => S.users >= 300 && mrr() > 0,
    cause: (S: any) => `${fmt(Math.round(S.users))} people already use what you built, and angels hear about traction`,
    title: 'An angel network calls',
    text: 'An angel network offers ₹20 lakh for 15% of the company.',
    c: [
      {
        l: 'Take the cheque',
        fx: { cash: 2000000, morale: -5, own: -15 },
        t: 'Your money lasts longer now. You also have a board meeting every quarter.',
      },
      { l: 'Stay bootstrapped', fx: { morale: 8 }, t: 'Lean, scrappy and fully in control.' },
    ],
  },
  {
    id: 'freelance',
    when: (S: any) => runwayM() < 6,
    cause: (S: any) => `only about ${runwayLabel(runwayM())} of cash left, and word got around that you take side work`,
    title: 'A freelance lifeline',
    text: 'An old client wants a website built in three weeks, for ₹4.5 lakh.',
    c: [
      {
        l: 'Take the project',
        fx: { cash: 450000, morale: -10, hype: -5 },
        t: 'Rent is paid. Your product sat still for a month.',
      },
      { l: 'Protect your focus', fx: { users: 50, hype: 5 }, t: 'You ship two features users asked for.' },
    ],
  },
  {
    id: 'outage',
    title: 'Payment gateway down on a Sunday',
    text: 'Payments are failing in your busiest hour. Users are posting angry screenshots.',
    c: [
      {
        l: 'Switch to a backup gateway now',
        fx: { morale: -10, cash: -30000 },
        t: 'Back up in 40 minutes. You post an honest update.',
      },
      {
        l: 'Wait for the gateway to fix it',
        fx: { usersPct: -10, hype: -10 },
        t: 'It took six hours. One in ten users left.',
      },
    ],
  },
  {
    id: 'demo',
    grp: 'tech',
    title: 'The big-client demo',
    text: 'A 200-store retail chain will sign, if you build a custom feature by Friday.',
    c: [
      {
        l: 'Promise it',
        odds: 0.5,
        win: { fx: { cash: 650000, users: 150, hype: 5 }, t: 'Shipped Thursday night. They signed a yearly deal.' },
        lose: { fx: { morale: -12, hype: -5 }, t: 'It half worked. They said "we will revert" and never did.' },
      },
      { l: 'Politely decline', fx: { morale: 5 }, t: 'You stay on your roadmap.' },
    ],
  },
  {
    id: 'viral',
    title: 'Your LinkedIn post is going viral',
    get text() {
      return `A post about ${ORG().story} has 20 lakh views.`;
    },
    set text(v) {
      Object.defineProperty(this, 'text', { value: v, writable: true, enumerable: true, configurable: true });
    },
    c: [
      {
        l: 'Run a ₹1.5L giveaway',
        fx: { cash: -150000, users: 550, hype: 20 },
        t: 'Sign-ups spike. India loves an underdog story.',
      },
      {
        l: 'Reply to every comment yourself',
        fx: { users: 180, hype: 10, morale: 5 },
        t: 'Slow, personal and oddly effective.',
      },
    ],
  },
  {
    id: 'copycat',
    title: 'A funded copycat from Gurugram',
    text: 'A rival with ₹15 crore of seed money launched your features at half the price.',
    c: [
      {
        l: 'Match their discounts',
        fx: { cash: -250000, users: 300, morale: -5 },
        t: 'You keep your users. Your margins hurt.',
      },
      {
        l: 'Out-build them',
        fx: { hype: 10, morale: 5 },
        t: 'You ship faster and talk to customers more. Some notice.',
      },
    ],
  },
  {
    id: 'burnout',
    title: 'Running on fumes',
    text: 'You have worked 41 days straight. Someone at home hid your laptop charger.',
    c: [
      {
        l: 'Take a week off',
        fx: { morale: 30, usersPct: -3 },
        t: 'You come back with three ideas and a working brain.',
      },
      { l: 'Push through', fx: { morale: -20, users: 120 }, t: 'More features. Less of you.' },
    ],
  },
  {
    id: 'hire',
    when: (S: any) => !S.firstOrder && !(S.team > 0),
    title: 'Your first hire',
    text: 'A sharp engineer from a tier-2 college wants ₹1.2 lakh a month and some ESOPs.',
    c: [
      {
        l: 'Hire her, with ESOPs',
        fx: { team: 1, morale: 8, own: -2 },
        t: 'You ship twice as fast. Payroll stress doubles too.',
      },
      { l: 'Not yet', fx: { morale: -4 }, t: 'You keep doing everything yourself.' },
    ],
  },
  {
    id: 'accel',
    title: 'Accelerator deadline',
    text: 'A top accelerator closes applications tonight. Very few get in.',
    c: [
      {
        l: 'Apply',
        odds: 0.45,
        win: {
          fx: { cash: 1600000, hype: 25, users: 200, own: -7 },
          t: 'You got in! A cheque, mentors and a demo day.',
        },
        lose: { fx: { morale: -6 }, t: 'Rejected. The feedback was useful, though.' },
      },
      { l: 'Skip it', fx: { users: 40 }, t: 'One more night of shipping.' },
    ],
  },
  {
    id: 'family',
    when: (S: any) => false && (runwayM() < 5 || S.morale < 50),
    cause: (S: any) =>
      runwayM() < 5
        ? 'your parents can see the money is running out'
        : 'you have looked exhausted at every family dinner',
    title: 'The family dinner',
    text: 'Your parents forward a job posting. "Beta, just interview. For safety."',
    c: [
      {
        l: 'Take a part-time contract',
        fx: { cash: 400000, morale: -8, hype: -5 },
        t: 'Safety net built. Two jobs, one brain.',
      },
      {
        l: 'Show them your dashboard',
        fx: { morale: 10 },
        t: 'Your father asks what ARR means, then asks how he can help.',
      },
    ],
  },
  {
    id: 'influencer',
    title: 'An Instagram creator messages you',
    text: 'A creator with 8 lakh followers will feature you for ₹2.5 lakh.',
    c: [
      {
        l: 'Pay for the reel',
        odds: 0.7,
        win: { fx: { cash: -250000, users: 650, hype: 15 }, t: 'Her audience is exactly your audience.' },
        lose: { fx: { cash: -250000, users: 40 }, t: 'Lots of views, hardly any sign-ups.' },
      },
      { l: 'Pass', fx: {}, t: 'You keep the money in the bank.' },
    ],
  },
  {
    id: 'vernacular',
    title: '"Hindi mein hai kya?"',
    text: 'Half your support tickets ask for Hindi, Tamil or Telugu.',
    c: [
      {
        l: 'Add three Indian languages (₹80k)',
        fx: { users: 300, morale: -5, cash: -80000 },
        t: 'Tier-2 and tier-3 cities start signing up.',
      },
      { l: 'English only for now', fx: { hype: -3 }, t: 'You stay focused on metro users.' },
    ],
  },
  {
    id: 'gst',
    need: 'gst',
    title: 'A GST notice arrives',
    text: 'The tax department flags a mismatch in your input tax credit.',
    c: [
      { l: 'Hire a CA to respond (₹40k)', fx: { cash: -40000 }, t: 'Sorted in two weeks.' },
      {
        l: 'Reply yourself',
        odds: 0.5,
        win: { fx: {}, t: 'It was a portal glitch. Closed.' },
        lose: { fx: { cash: -180000, morale: -8 }, t: 'Penalty plus interest. Ouch.' },
      },
    ],
  },
  {
    id: 'diwali',
    when: (S: any) => {
      const m = ((((S.sm || 0) + (S.month || 1) - 1) % 12) + 12) % 12;
      return m === 8 || m === 9;
    },
    cause: () => 'the festive season is a few weeks away',
    title: 'Diwali is coming',
    text: 'Everyone is spending, and your competitors are running festive offers.',
    c: [
      { l: 'Run a festive campaign (₹3L)', fx: { cash: -300000, users: 700, hype: 12 }, t: 'Your biggest month yet.' },
      { l: 'Sit this one out', fx: { morale: 5 }, t: 'You save money. Rivals take the festive traffic.' },
    ],
  },
  {
    id: 'cowork',
    when: (S: any) => !(S.flags && S.flags.office) && !paidPlace(S),
    title: 'Out of the spare room?',
    text: 'A co-working space offers six desks for ₹60k a month.',
    c: [
      {
        l: 'Move in',
        fx: { cash: -60000, morale: 12, hype: 4 },
        flag: { office: 'cowork' },
        t: 'Real desks, free chai and other founders to learn from.',
      },
      { l: 'Stay at home', fx: { morale: -3 }, t: 'Cheaper. The Wi-Fi drops every time someone starts a video call.' },
    ],
  },
  {
    id: 'c_blr1',
    city: 'Bengaluru',
    when: (S: any) => (S.team || 0) >= 2,
    /* a team, not just you and a co-founder */ title: 'The Outer Ring Road commute',
    text: 'Your team loses three hours a day in traffic getting to your rented flat-office.',
    c: [
      {
        l: 'Move to a co-working space in HSR (₹50k)',
        fx: { cash: -50000, morale: 12 },
        t: 'Ten minutes from home for everyone. Productivity jumps.',
      },
      { l: 'Go remote-first', fx: { morale: 6, hype: -3 }, t: 'No commute, fewer whiteboard sessions.' },
    ],
  },
  {
    id: 'c_blr2',
    city: 'Bengaluru',
    need: 'incorp',
    title: "Karnataka's Elevate call is open",
    text: "The state's Elevate programme gives grants to early startups without taking equity. The pitch is next week.",
    c: [
      {
        l: 'Apply and pitch',
        odds: 0.4,
        win: { fx: { cash: 2500000, hype: 12 }, t: 'Selected! Grant money with no dilution.' },
        lose: { fx: { morale: -4 }, t: 'Not selected this round. The jury feedback was sharp and useful.' },
      },
      { l: 'Skip it this time', fx: { users: 60 }, t: 'You stay heads-down on customers.' },
    ],
  },
  {
    id: 'c_hyd1',
    city: 'Hyderabad',
    title: 'T-Hub comes calling',
    text: 'T-Hub, the state-backed innovation hub, invites you into its incubation programme: mentors, desks and corporate connections.',
    c: [
      {
        l: 'Join T-Hub',
        fx: { hype: 12, morale: -5, users: 40 },
        t: 'A mentor who has scaled before, and corporates who now take your calls. Demo days and reviews take two days of every week.',
      },
      {
        l: 'Stay independent and use the time to sell',
        fx: { users: 110, hype: -3 },
        t: 'You spend those two days a week with buyers. Nobody at the hub knows your name yet.',
      },
    ],
  },
  {
    id: 'c_hyd2',
    city: 'Hyderabad',
    title: 'A HITEC City pilot',
    text: 'A large IT campus wants to trial your product with its 20,000 employees.',
    c: [
      {
        l: 'Run a free pilot (₹1L)',
        fx: { cash: -100000, users: 900, hype: 6 },
        t: 'Word spreads across every cafeteria in Madhapur.',
      },
      {
        l: 'Charge full price',
        odds: 0.4,
        win: { fx: { cash: 300000, users: 400 }, t: 'They signed at full price.' },
        lose: { fx: { morale: -5 }, t: 'Procurement said no.' },
      },
    ],
  },
  {
    id: 'c_mum1',
    city: 'Mumbai',
    title: 'The landlord raises the rent',
    text: 'Your Andheri office rent goes up 25% at renewal.',
    c: [
      { l: 'Pay it (₹1.2L)', fx: { cash: -120000 }, t: 'Same desks, smaller bank balance.' },
      { l: 'Move to Navi Mumbai', fx: { morale: -6, cash: 40000 }, t: 'Cheaper and bigger. The commute is not.' },
    ],
  },
  {
    id: 'c_mum2',
    city: 'Mumbai',
    need: 'incorp',
    title: 'Coffee in Lower Parel',
    text: 'A well-known angel agrees to a 20-minute coffee. You have one shot.',
    c: [
      {
        l: 'Pitch for ₹20 lakh',
        odds: 0.55,
        win: { fx: { cash: 2000000, own: -8, hype: 8 }, t: 'A cheque and a WhatsApp group of her founder friends.' },
        lose: { fx: { morale: -4 }, t: '"Come back when you have more traction."' },
      },
      { l: 'Just ask for advice', fx: { hype: 4, morale: 4 }, t: 'Two introductions and a better pricing page.' },
    ],
  },
  {
    id: 'c_del1',
    city: 'Delhi NCR',
    when: (S: any) => {
      const m = ((((S.sm || 0) + (S.month || 1) - 1) % 12) + 12) % 12;
      return m === 10 || m === 11 || m === 0;
    },
    title: 'GRAP restrictions hit',
    text: 'Winter air pollution triggers GRAP curbs on construction and some vehicles. Deliveries and site work slow down.',
    c: [
      {
        l: 'Switch to EV delivery partners (₹3L)',
        fx: { cash: -300000, hype: 8 },
        t: 'Deliveries keep moving, and customers notice the green bikes.',
      },
      { l: 'Wait it out', fx: { usersPct: -6 }, t: 'A slow fortnight across the city.' },
    ],
  },
  {
    id: 'c_del2',
    city: 'Delhi NCR',
    title: 'Wedding season rush',
    text: 'Wedding season fills every calendar in NCR, and spending spikes.',
    c: [
      {
        l: 'Stock up and run offers (₹1.5L)',
        fx: { cash: -150000, users: 700, hype: 6 },
        t: 'Your best month in NCR yet.',
      },
      { l: 'Business as usual', fx: { morale: 3 }, t: 'A steady month.' },
    ],
  },
  {
    id: 'c_pun1',
    city: 'Pune',
    title: 'Campus ambassadors',
    text: 'Students from a dozen Pune colleges want to be your campus ambassadors.',
    c: [
      {
        l: 'Recruit 50 ambassadors (₹60k)',
        fx: { cash: -60000, users: 500, hype: 6 },
        t: 'Your app is suddenly in every hostel group chat.',
      },
      { l: 'Not now', fx: {}, t: 'Maybe next semester.' },
    ],
  },
  {
    id: 'c_che1',
    city: 'Chennai',
    when: (S: any) => {
      const m = ((((S.sm || 0) + (S.month || 1) - 1) % 12) + 12) % 12;
      return m >= 9 && m <= 11;
    },
    title: 'Northeast monsoon warning',
    text: 'Heavy rain is forecast for a week. Low-lying areas may flood.',
    c: [
      {
        l: 'Move servers and stock to safety (₹80k)',
        fx: { cash: -80000, morale: 4 },
        t: 'The rain came, and you were ready.',
      },
      {
        l: 'Risk it',
        odds: 0.5,
        win: { fx: {}, t: 'You got lucky this time.' },
        lose: { fx: { usersPct: -10, cash: -100000 }, t: 'Water got in. A week of apologies to customers.' },
      },
    ],
  },
  {
    id: 'c_che2',
    city: 'Chennai',
    need: 'incorp',
    title: 'StartupTN seed support',
    text: "StartupTN, the state's startup mission, is accepting applications for its TANSEED seed support.",
    c: [
      {
        l: 'Apply',
        odds: 0.4,
        win: { fx: { cash: 1000000, hype: 10 }, t: 'Selected! Seed support and a state-backed stamp of credibility.' },
        lose: { fx: { morale: -3 }, t: 'Not this round.' },
      },
      { l: 'Skip it', fx: { users: 50 }, t: 'Back to selling.' },
    ],
  },
  {
    id: 's_qcom',
    sec: 'qcom',
    title: 'A dark store opportunity',
    text: 'A 3,000 sq ft basement in a busy neighbourhood is free. Deposit and fit-out: ₹2.5 lakh.',
    c: [
      {
        l: 'Lease it',
        fx: { cash: -250000, users: 900, hype: 10 },
        t: 'Delivery times drop to 9 minutes. Orders triple in that area.',
      },
      {
        l: 'Partner with kirana stores',
        fx: { users: 400, morale: 5 },
        t: 'Slower, but cheaper, and the shop owners love you.',
      },
    ],
  },
  {
    id: 's_upi',
    sec: 'upi',
    title: 'A cap on UPI market share',
    text: 'A proposed rule may cap how much UPI traffic one app can handle. Everyone in payments is nervous.',
    c: [
      {
        l: 'Lean into merchants and soundboxes',
        fx: { cash: -200000, users: 600 },
        t: 'Kirana shops love the payment speaker. So do their customers.',
      },
      {
        l: 'Lobby with the industry body',
        fx: { hype: 8, morale: -4 },
        t: 'Your op-ed gets quoted. The rule is delayed.',
      },
    ],
  },
  {
    id: 's_saas',
    sec: 'saas',
    cty: 'in',
    title: 'A US customer wants to sign',
    text: 'A company in Texas wants your product, paid in dollars. They need security audits and US-hours support.',
    c: [
      {
        l: 'Go global (₹5L to get ready)',
        fx: { cash: -500000, users: 200, hype: 15 },
        t: 'Dollar revenue! Every invoice feels 85 times bigger.',
      },
      { l: 'Stay India-first', fx: { users: 150 }, t: 'GST filing season brings a wave of small-business sign-ups.' },
    ],
  },
  /* the sector card is queued as the very first card (startGame), before any hire, so it must read right for a solo founder */
  {
    id: 's_edtech',
    sec: 'edtech',
    title: 'Parents complain about sales calls',
    text: "The call agency you pay per sign-up is pushing parents too hard. A parent's complaint is trending.",
    c: [
      {
        l: 'Drop the call agency',
        fx: { usersPct: -20, hype: 15, morale: 5 },
        t: 'Fewer sales, far more trust. Teachers start recommending you.',
      },
      {
        l: 'Keep the targets',
        odds: 0.5,
        win: { fx: { cash: 300000 }, t: 'Revenue holds up this month.' },
        lose: { fx: { usersPct: -15, hype: -20 }, t: 'A news channel picks it up. Refund requests pour in.' },
      },
    ],
  },
  {
    id: 's_food',
    sec: 'food',
    title: 'Home chefs push back',
    text: 'Your home-chef partners want a lower commission, or they log off on Saturday.',
    c: [
      {
        l: 'Cut commission to 15%',
        fx: { cash: -150000, morale: 6, hype: 5 },
        t: 'The chefs stay. Margins thin, but the food stays great.',
      },
      {
        l: 'Hold firm',
        odds: 0.5,
        win: { fx: {}, t: 'Most chefs stay online.' },
        lose: { fx: { usersPct: -12, hype: -10 }, t: 'Saturday dinner was a disaster.' },
      },
    ],
  },
  {
    id: 's_skincare',
    sec: 'skincare',
    title: 'Marketplace or your own website?',
    text: 'A large marketplace offers you a featured spot in its big sale, at 30% commission.',
    c: [
      {
        l: 'List on the marketplace',
        need: 'gst',
        fx: { users: 900, cash: -100000 },
        t: "Huge volume. You don't own those customers, though.",
      },
      { l: 'Push your own website', fx: { users: 300, hype: 8 }, t: 'Smaller numbers, but every customer is yours.' },
    ],
  },
  {
    id: 's_razor',
    sec: 'razor',
    title: 'Your blade supplier raises prices',
    text: 'The overseas factory that makes your blades wants 30% more, starting next month.',
    c: [
      {
        l: 'Find a manufacturer in India (₹3L to set up)',
        fx: { cash: -300000, hype: 10, morale: 5 },
        t: 'Made in India. Better margins in a few months, and a great story to tell.',
      },
      { l: 'Absorb the cost', fx: { cash: -150000, morale: -5 }, t: 'Customers notice nothing. Your accountant does.' },
    ],
  },
  {
    id: 's_chips',
    sec: 'chips',
    title: 'A supermarket chain wants you',
    text: 'A big chain will stock you in 400 stores, for a ₹5 lakh listing fee and 60-day payment terms.',
    c: [
      {
        l: 'Pay for the shelf space',
        need: 'gst',
        odds: 0.6,
        win: { fx: { cash: -500000, users: 2000, hype: 12 }, t: 'Your packets fly off the shelves.' },
        lose: { fx: { cash: -500000, users: 400 }, t: 'You got the bottom shelf, near the floor. Slow sales.' },
      },
      { l: 'Stick to kiranas and delivery apps', fx: { users: 500 }, t: 'Smaller, but you get paid faster.' },
    ],
  },
  {
    id: 's_coffee',
    sec: 'coffee',
    when: (S: any) => {
      const m = ((((S.sm || 0) + (S.month || 1) - 1) % 12) + 12) % 12;
      return m >= 6 && m <= 9;
    },
    title: 'A late monsoon hits the estate',
    text: "The rains came late and this year's harvest is down by a third.",
    c: [
      {
        l: 'Buy beans from neighbouring estates',
        fx: { cash: -250000, morale: -3 },
        t: 'Quality holds. Margins dip for a season.',
      },
      {
        l: 'Launch a limited "monsoon reserve"',
        odds: 0.6,
        win: { fx: { cash: 200000, hype: 15 }, t: 'Scarcity sells. It was gone in two days.' },
        lose: { fx: { usersPct: -10 }, t: 'Customers mostly saw "out of stock".' },
      },
    ],
  },
  {
    id: 's_shoes',
    sec: 'shoes',
    title: 'A factory in Agra',
    text: 'A family-run shoe factory offers to make your next batch, with a 2,000-pair minimum order.',
    c: [
      {
        l: 'Place the big order (₹6L)',
        fx: { cash: -600000, users: 800, hype: 8 },
        t: 'Better quality, lower cost per pair. Your storeroom is full of boxes.',
      },
      {
        l: 'Keep making small batches',
        fx: { morale: -3, users: 150 },
        t: 'Safe, but popular sizes keep selling out.',
      },
    ],
  },
  {
    id: 'g_qc',
    grp: 'goods',
    title: 'The delivery apps call',
    text: 'The 10-minute delivery apps want to list your product. They keep 25% and want marketing money too.',
    c: [
      {
        l: 'List everywhere',
        need: 'gst',
        fx: { users: 900, cash: -150000 },
        t: 'Orders arrive from cities you have never shipped to.',
      },
      {
        l: 'Sell only on your own website',
        fx: { hype: 6, users: 200 },
        t: 'You keep the margin and the customer data.',
      },
    ],
  },
  {
    id: 'g_dist',
    grp: 'goods',
    title: 'A distributor wants credit',
    text: 'A distributor covering 3,000 kirana stores wants 60 days to pay you.',
    c: [
      {
        l: 'Accept the terms',
        need: 'gst',
        fx: { users: 1100, cash: -350000 },
        t: 'You are in small shops across the state. Your cash is stuck in the market.',
      },
      { l: 'Cash on delivery only', fx: { users: 150 }, t: 'Fewer stores, but no money stuck.' },
    ],
  },
  {
    id: 'g_label',
    grp: 'goods',
    title: 'A labelling inspection',
    text: 'An inspector checks your packaging for the required labels, batch numbers and claims.',
    c: [
      {
        l: 'Hire a compliance consultant (₹50k)',
        fx: { cash: -50000 },
        t: 'Every label is fixed before the next batch.',
      },
      {
        l: 'Your labels are probably fine',
        odds: 0.5,
        win: { fx: {}, t: 'Passed, with one small note.' },
        lose: { fx: { cash: -200000, usersPct: -5 }, t: 'A batch was pulled from shelves for relabelling.' },
      },
    ],
  },
];

const PUB = [
  {
    pub: 1,
    title: 'An activist investor',
    text: 'A hedge fund has quietly bought 4% of your shares and wants two board seats and a big buyback.',
    c: [
      {
        l: 'Give them one seat',
        fx: { pxPct: 4, morale: -4 },
        t: 'The market likes the compromise. Board meetings get longer.',
      },
      {
        l: 'Fight them in public',
        odds: 0.55,
        win: { fx: { pxPct: 6, hype: 6 }, t: 'Other shareholders back you. The fund sells out.' },
        lose: { fx: { pxPct: -9, morale: -8 }, t: 'Proxy advisers side with the fund. It gets messy.' },
      },
      {
        l: 'Announce the buyback (₹50 crore)',
        fx: { cash: -500000000, pxPct: 7 },
        t: 'The stock jumps. The fund declares victory anyway.',
      },
    ],
  },
  {
    pub: 1,
    title: 'A short-seller report',
    text: 'A US short-seller publishes a 60-page report calling your growth numbers "aggressive".',
    c: [
      {
        l: 'Rebut it line by line',
        odds: 0.65,
        win: { fx: { pxPct: 5, hype: 5 }, t: 'Your rebuttal goes viral. The shorts cover.' },
        lose: { fx: { pxPct: -12 }, t: 'A few of their points stick. The stock slides.' },
      },
      { l: 'Stay quiet, let results speak', fx: { pxPct: -6 }, t: 'The stock drifts lower until your next quarter.' },
    ],
  },
  {
    pub: 1,
    title: 'Index inclusion',
    text: 'Your stock may join a major index next month if liquidity holds up.',
    c: [
      {
        l: 'Run an investor day',
        fx: { cash: -20000000, pxPct: 6, hype: 5 },
        t: 'Fund managers leave impressed. Inclusion looks likely.',
      },
      { l: 'Keep heads down', fx: { pxPct: 2 }, t: 'You make the index anyway, just barely.' },
    ],
  },
  {
    pub: 1,
    title: 'SEBI wants answers',
    text: "SEBI asks why your stock jumped 9% the day before your results. A director's cousin bought shares.",
    c: [
      {
        l: 'Cooperate fully, tighten insider rules',
        fx: { cash: -5000000, pxPct: -2, morale: 3 },
        t: 'SEBI closes the matter with a warning. Governance points earned.',
      },
      {
        l: 'Lawyer up and say nothing',
        odds: 0.5,
        win: { fx: {}, t: 'It goes nowhere.' },
        lose: { fx: { pxPct: -10, hype: -10 }, t: 'SEBI issues a show-cause notice. Headlines follow.' },
      },
    ],
  },
  {
    pub: 1,
    title: 'A rival lists too',
    text: 'Your biggest rival has filed its DRHP. Analysts start comparing your margins line by line.',
    c: [
      {
        l: 'Push for profitability this year',
        fx: { hype: -4, pxPct: 5 },
        t: 'Analysts love it. The team grumbles about budget cuts.',
      },
      {
        l: 'Double down on growth',
        fx: { cash: -100000000, users: 5000, pxPct: -3 },
        t: 'Users pour in. The stock wobbles on cash burn.',
      },
    ],
  },
];
const H: any[] = [
  {
    title: 'A unicorn wants your CTO',
    when: (S: any) => S.flags && S.flags.priya === 'cofounder',
    text: 'A big unicorn offered Priya double her salary and fat ESOPs.',
    c: [
      {
        l: 'Counter with ESOPs and ₹15L',
        fx: { cash: -1500000, morale: 10, own: -1 },
        t: 'She stays. The team noticed you fought for her.',
      },
      {
        l: 'Let her decide',
        odds: 0.5,
        win: { fx: { morale: 5 }, t: 'She stays, for the mission.' },
        lose: { fx: { morale: -25, hype: -10 }, t: 'She left. The team is rattled.' },
      },
    ],
  },
  {
    title: 'Funding winter',
    text: 'Global investors have pulled back. Your board wants you to cut burn by 30%.',
    c: [
      {
        l: 'Cut marketing, keep the team',
        fx: { hype: -15, morale: 5, budgetPct: -70 },
        t: 'Growth slows, but nobody loses their job.',
      },
      { l: 'Lay off 10% of staff', fx: { layoff: 1 }, t: '{{layoffEmail}} Your money lasts longer.' },
    ],
  },
  {
    title: 'An IPL ad slot',
    text: 'A broadcaster offers a 10-second slot during an IPL playoff for ₹1.5 crore.',
    c: [
      {
        l: 'Buy the slot',
        fx: { cash: -15000000, usersPct: 12, hype: 30 },
        t: 'The whole country saw your logo between overs.',
      },
      { l: 'Stick to digital ads', fx: { usersPct: 2 }, t: 'Cheaper and measurable.' },
    ],
  },
  {
    grp: 'tech',
    title: 'An enterprise deal',
    text: 'A large private bank wants a pilot, but needs security audits first.',
    c: [
      {
        l: 'Get certified (₹30L)',
        fx: { cash: -3000000, usersPct: 8, hype: 10 },
        t: 'Pilot signed. Other big companies follow.',
      },
      { l: 'Stay with small businesses', fx: { morale: 5 }, t: 'You keep moving fast.' },
    ],
  },
  {
    title: 'Annual filing season',
    text: 'Your company secretary reminds you: audited accounts (AOC-4), the annual return (MGT-7), director KYC and the income tax return are all due.',
    c: [
      {
        l: 'Hire a CS firm and file on time (₹1.5L)',
        fx: { cash: -150000, morale: 2 },
        set: 'annualOk',
        t: 'Filed on time. Clean records make investor due diligence much faster.',
      },
      {
        l: 'Deal with it later',
        fx: {},
        set: 'annualDue',
        t: 'Late fees on ROC forms add up for every day you are late. Check the Playbook.',
      },
    ],
  },
  {
    title: 'Monsoon floods the office road',
    text: 'Your team is stuck in traffic for three hours every day.',
    c: [
      { l: 'Work from home for a week', fx: { morale: 8 }, t: 'Nobody misses the commute.' },
      {
        l: 'Book hotel rooms near the office (₹4L)',
        fx: { cash: -400000, morale: 3, usersPct: 1 },
        t: 'Deadlines met. Expensive.',
      },
    ],
  },
  {
    grp: 'tech',
    cty: 'in',
    title: 'Join ONDC?',
    text: 'The government-backed open commerce network invites you to plug in.',
    c: [
      {
        l: 'Integrate (₹8L)',
        fx: { cash: -800000, usersPct: 6, hype: 8 },
        t: 'New customers arrive through apps you never partnered with.',
      },
      { l: 'Not a priority', fx: {}, t: 'Maybe later.' },
    ],
  },
  {
    title: 'A business paper wants your story',
    text: 'A reporter wants your founder story for the weekend edition.',
    c: [
      { l: 'Tell your founder story', fx: { hype: 25, usersPct: 3, morale: -4 }, t: '{{tellReply}}' },
      { l: 'Keep it about the product', fx: { hype: 6, usersPct: 5 }, t: 'Solid coverage.' },
    ],
  },
  {
    title: 'ESOP buyback',
    text: 'Your early employees have worked for years on paper wealth.',
    c: [
      {
        l: 'Run a ₹50L buyback',
        fx: { cash: -5000000, morale: 30 },
        t: 'Someone made a down payment on a flat. The team is fired up.',
      },
      { l: 'After the next round', fx: { morale: -6 }, t: 'They understand. Mostly.' },
    ],
  },
  {
    title: 'Team offsite',
    text: 'Everyone has been heads-down for months.',
    c: [
      { l: 'Goa offsite (₹12L)', fx: { cash: -1200000, morale: 30 }, t: 'Sunburns and a fresh roadmap.' },
      { l: 'Biryani Friday', fx: { cash: -40000, morale: 8 }, t: 'Cheap, cheerful, effective.' },
    ],
  },
  {
    city: 'Bengaluru',
    title: 'Summer water shortage',
    text: "Bengaluru's summer water crisis hits your office park. Tankers are expensive and staff are stressed.",
    c: [
      {
        l: 'Pay for tankers and allow WFH (₹6L)',
        fx: { cash: -600000, morale: 10 },
        t: 'The team feels looked after.',
      },
      { l: 'Ask everyone to manage', fx: { morale: -12 }, t: 'Grumbling in every Slack channel.' },
    ],
  },
  {
    city: 'Hyderabad',
    title: 'T-Hub demo day',
    text: 'You are invited to present at a T-Hub demo day in front of investors and corporates.',
    c: [
      { l: 'Present', fx: { hype: 15, usersPct: 3, morale: -7 }, t: 'Three investor meetings and a corporate pilot.' },
      { l: 'Send a deck instead', fx: { hype: 3 }, t: 'A polite reply or two.' },
    ],
  },
  {
    city: 'Mumbai',
    title: 'Monsoon stops the local trains',
    text: "Heavy rain halts Mumbai's local trains for two days.",
    c: [
      {
        l: 'Work from home, pay for cabs for the on-call team (₹3L)',
        fx: { cash: -300000, morale: 6 },
        t: 'Nothing broke. The team noticed you cared.',
      },
      { l: 'Expect everyone in', fx: { morale: -14 }, t: 'Some slept at the office. Nobody was happy.' },
    ],
  },
  {
    city: 'Delhi NCR',
    title: 'Severe air quality week',
    text: 'AQI crosses severe levels. Schools shut and doctors advise staying indoors.',
    c: [
      { l: 'Air purifiers and a WFH week (₹4L)', fx: { cash: -400000, morale: 10 }, t: 'Healthy team, steady output.' },
      { l: 'Business as usual', fx: { morale: -10, usersPct: -2 }, t: 'Coughs, sick days and slow deliveries.' },
    ],
  },
  {
    city: 'Pune',
    title: 'Hinjewadi traffic jam',
    text: 'Metro construction turns the IT park commute into a two-hour crawl.',
    c: [
      {
        l: 'Open a satellite office in Baner (₹5L)',
        fx: { cash: -500000, morale: 10 },
        t: 'Half the team now walks to work.',
      },
      { l: 'Flexible hours', fx: { morale: 4 }, t: 'Fewer jams, a few scheduling headaches.' },
    ],
  },
  {
    city: 'Chennai',
    title: 'Cyclone alert',
    text: 'A cyclone is expected to make landfall near Chennai this week.',
    c: [
      { l: 'Shut early and back up everything (₹2L)', fx: { cash: -200000, morale: 6 }, t: 'Safe team, no data lost.' },
      {
        l: 'Stay open',
        odds: 0.5,
        win: { fx: {}, t: 'It weakened before landfall.' },
        lose: { fx: { cashPct: -8, morale: -10 }, t: 'Power cuts and flooded roads for days.' },
      },
    ],
  },
  { acq: true, title: 'Acquisition offer' },
];

const B: any = {
  hq: {
    n: 'Headquarters',
    base: 1200000,
    col: ['#e8504a', '#b8322e'],
    g: 'HQ',
    d: 'Raises the level cap, building limit and desk count for everything else.',
  },
  lab: {
    n: 'Dev Lab',
    base: 320000,
    col: ['#4f8ff7', '#2f63c7'],
    g: '</>',
    d: 'Product strength +10% for each level.',
  },
  sales: {
    n: 'Sales Office',
    base: 240000,
    col: ['#ffc928', '#c99300'],
    g: '₹',
    d: 'Closes deals over time. Tap to collect cash.',
  },
  mkt: {
    n: 'Marketing Tower',
    base: 280000,
    col: ['#ff7ac0', '#cf4b92'],
    g: 'AD',
    d: 'Generates leads. Tap to turn them into customers.',
  },
  farm: { n: 'Server Farm', base: 400000, col: ['#8996a4', '#5b6673'], g: 'DB', d: '+8,000 capacity for each level.' },
  cafe: {
    n: 'Chai Corner',
    base: 200000,
    col: ['#b5743f', '#7b4620'],
    g: 'CHAI',
    d: 'Restores team morale over time.',
  },
  shield: {
    n: 'Legal Cell',
    base: 360000,
    col: ['#3fbf8f', '#23906a'],
    g: '§',
    d: 'Handles contracts, notices and inspections, so legal and security shocks hit less often.',
  },
  ai: {
    n: 'AI Lab',
    base: 650000,
    col: ['#8a6cf0', '#5b3fc4'],
    g: 'AI',
    need: 3,
    d: 'Product strength +14% for each level. Needs HQ level 3.',
  },
  wh: {
    n: 'Warehouse',
    base: 380000,
    col: ['#c28a4a', '#8f5f2a'],
    g: 'WH',
    d: '+5,000 capacity and about 2% lower running costs for each level.',
  },
  hub: {
    n: 'Support Hub',
    base: 300000,
    col: ['#2fb5c9', '#1d8497'],
    g: '24x7',
    d: 'Each level keeps about 2,500 more customers from leaving.',
  },
  acad: {
    n: 'Training Academy',
    base: 260000,
    col: ['#e8a23a', '#b97a16'],
    g: 'EDU',
    d: 'Hiring costs about 4% less for each level.',
  },
  gym: {
    n: 'Wellness Hub',
    base: 240000,
    col: ['#5fcf8a', '#32a05d'],
    g: 'FIT',
    d: 'Restores team morale faster than a Chai Corner.',
  },
  studio: {
    n: 'Brand Studio',
    base: 320000,
    col: ['#f0629a', '#c23672'],
    g: 'BRAND',
    need: 2,
    d: 'Hype fades slower and slowly builds. Needs HQ level 2.',
  },
};
G.push(...G_MORE); /* the HQ events in events.ts and crises.ts join H on the server only (content.ts, registerEvents) */
const RIVALS = [
  'Jhapaak',
  'Lapaak',
  'Dhadaak',
  'Bindaas',
  'Mastmaula',
  'Zhatpatly',
  'SangSaath',
  'Chalbey',
  'Zingo',
  'Apnaa',
  'Sarpatt',
  'Dhoom',
];
const ACQ = ['Kaveri Group', 'Sahyadri Ventures', 'Indus Conglomerate', 'Ganga Holdings'];
const GOALS = [
  { n: 'Seed round', at: 833334, mult: 15 },
  { n: 'Series A', at: 4166667, mult: 20 },
  { n: 'Series B', at: 12500000, mult: 25 },
  { n: 'Series C', at: 33333334, mult: 30 },
  { n: 'IPO on NSE and BSE', at: 833333334, mult: 45, ipo: true, hq: 5 },
];
const UNICORN = 83e9;
const DISC =
  'Simplified for the game. Facts checked November 2026. Rules, fees and limits change and differ by state, so check the official portal or ask a CA or CS before you file for real.';
const ROLES: any = {
  eng: { n: 'Engineer', sal: 120000, d: 'Product strength +8% each, +2 defence' },
  rep: { n: 'Sales rep', sal: 70000, d: '+25% Sales Office output each' },
  mkt: { n: 'Marketer', sal: 80000, d: '+25% leads and +8 attack power each' },
  sup: { n: 'Support agent', sal: 35000, d: 'Each one keeps about 4,000 customers from leaving' },
  law: { n: 'Lawyer', sal: 160000, d: '+12 defence each' },
  cfo: {
    n: 'Finance head',
    sal: 350000,
    d: 'Runs a two-year forecast, keeps marketing inside a cash target and brings one more investor to each round. Can be promoted to CFO. One per company',
    max: 1,
  },
  pm: { n: 'Product manager', sal: 150000, d: 'Product strength +6% each. Up to 3', max: 3 },
  des: { n: 'Designer', sal: 95000, d: '+12% marketing output each. Up to 3', max: 3 },
  ops: { n: 'Operations lead', sal: 90000, d: 'Cuts running costs by 3% each. Up to 4', max: 4 },
  hr: { n: 'HR manager', sal: 85000, d: 'Team morale recovers faster. Up to 2', max: 2 },
  fin: { n: 'Finance analyst', sal: 100000, d: '+2.5% valuation in every pitch each. Up to 2', max: 2 },
  sec: {
    n: 'Security engineer',
    sal: 170000,
    d: 'Protects customer data: breaches and leaks become rarer. Up to 3',
    max: 3,
  },
};
const QS = [
  {
    k: 'churn',
    q: '"What does your churn look like?"',
    a: [
      ['Give the honest number and what drives it', 0, 'plan'],
      ['Promise to halve it within six months', 0, 'promise'],
      ['Say customers who leave come back, and show three who did', 0, 'bold'],
    ],
  },
  {
    k: 'comp',
    q: '"Who is your competition?"',
    a: [
      ['Show the market map, including where you lose', 0, 'plan'],
      ['Promise to pass the nearest rival within a year', 0, 'promise'],
      ['Say you are making a new market, and they are in the old one', 0, 'bold'],
    ],
  },
  {
    q: '"How will you use the money?"',
    a: [
      ['Show a plain budget: people, product and a reserve', 0, 'plan'],
      ['Promise a sales target for every part of the money', 0, 'promise'],
      ['Put it all into new cities before anyone else gets there', 0, 'bold'],
    ],
  },
  {
    q: '"What if a big conglomerate enters with deep pockets?"',
    a: [
      ['Admit it would hurt, and show which customers would stay', 0, 'plan'],
      ['Promise to sign your top customers to yearly contracts first', 0, 'promise'],
      ['Say they will have to buy you', 0, 'bold'],
    ],
  },
  {
    k: 'team',
    q: '"Tell me about the team."',
    a: [
      ['Walk through the org chart, and the seats still empty', 0, 'plan'],
      ['Promise two senior hires within a quarter', 0, 'promise'],
      ['Say this team beats companies ten times its size', 0, 'bold'],
    ],
  },
  {
    k: 'growth',
    q: '"Show me the numbers."',
    a: [
      ['Open the live dashboard, bad weeks included', 0, 'plan'],
      ['Promise next quarter’s number, and put it in writing', 0, 'promise'],
      ['Show the best month, and draw the line forward', 0, 'bold'],
    ],
  },
  {
    cty: 'in',
    q: '"Is this for India 1, or for Bharat?"',
    a: [
      ['Say metros first, and be clear about what Bharat will cost', 0, 'plan'],
      ['Promise a tier-2 launch within a year', 0, 'promise'],
      ['Say both at once: whoever waits loses Bharat', 0, 'bold'],
    ],
  },
  {
    k: 'unit',
    q: '"What are your unit economics?"',
    a: [
      ['Show the margin city by city, including the weak ones', 0, 'plan'],
      ['Promise every city will make money within a year', 0, 'promise'],
      ['Say margins arrive with scale, and scale is coming', 0, 'bold'],
    ],
  },
  {
    k: 'burn',
    q: '"How long does the money last?"',
    a: [
      ['Show the runway month by month, and the cuts you would make', 0, 'plan'],
      ['Promise this is the last round before profit', 0, 'promise'],
      ['Say you will raise again long before it runs out, at twice the price', 0, 'bold'],
    ],
  },
  {
    q: '"Why are you the founder for this?"',
    a: [
      ['{{pitch}}', 0, 'plan'],
      ['Promise to stay full time until the company is listed', 0, 'promise'],
      ['Say nobody else could have got this far this fast', 0, 'bold'],
    ],
  },
];
const QS_IPO = [
  {
    cty: 'in',
    q: 'SEBI asks about the losses in your DRHP.',
    a: [
      ['Disclose every loss, with the reason for each', 0, 'plan'],
      ['Commit to a date for a full year of profit', 0, 'promise'],
      ['Say the losses were an investment, and show what they built', 0, 'bold'],
    ],
  },
  {
    q: 'Anchor investors ask about pricing.',
    a: [
      ['Leave something on the table for retail investors', 0, 'plan'],
      ['Promise no founder shares will be sold for two years', 0, 'promise'],
      ['Price at the very top of the band', 0, 'bold'],
    ],
  },
  {
    q: 'A business channel asks if you are overvalued.',
    a: [
      ['Talk about profit, and what could go wrong', 0, 'plan'],
      ['Give a profit number for next year, on air', 0, 'promise'],
      ['Say that in five years this price will look cheap', 0, 'bold'],
    ],
  },
  {
    q: 'Retail investors want to know your plans.',
    a: [
      ['Explain the next three years plainly, risks included', 0, 'plan'],
      ['Promise a first dividend within two years', 0, 'promise'],
      ['Say you will be bigger than the companies they already own', 0, 'bold'],
    ],
  },
];

/* ---------- Founder's Playbook: how to set up a business in India ---------- */
const PT_CITIES = ['Bengaluru', 'Mumbai', 'Hyderabad', 'Pune', 'Chennai'];
const REGS = [
  {
    id: 'dsc',
    stage: 'Before you incorporate',
    name: 'Digital Signature Certificate (DSC)',
    cost: 3000,
    mo: 0,
    what: 'A Class 3 digital signature. Every proposed director needs one to sign company forms on the MCA portal.',
    when: 'Before you file anything with the Ministry of Corporate Affairs (MCA).',
    where: 'Any licensed Certifying Authority, online with OTP or video verification.',
    docs: ['PAN', 'Aadhaar or other address proof', 'Passport-size photo', 'Email and mobile number'],
    real: 'Roughly ₹1,000–2,000 per director, usually ready in a day or two.',
    game: 'Unlocks name approval.',
    due: () => S.month >= 2,
    q: [
      'What does a DSC let a director do?',
      ['Sign MCA forms online', 'Open a bank account on its own', 'Skip KYC'],
      0,
    ],
  },
  {
    id: 'name',
    stage: 'Before you incorporate',
    name: 'Name approval (SPICe+ Part A)',
    cost: 1000,
    mo: 0,
    req: ['dsc'],
    what: 'You propose up to two names for your company on the MCA portal. The Registrar checks they are not too similar to existing companies or trademarks.',
    when: 'Before incorporation. An approved name stays reserved for 20 days, so incorporate quickly.',
    where: 'MCA portal (mca.gov.in), SPICe+ Part A.',
    docs: ['Two proposed names', 'A line on what the business does', 'Trademark search, to be safe'],
    real: 'Small government fee, a few working days.',
    game: 'Unlocks incorporation.',
    due: () => S.month >= 2,
    q: ['How long does SPICe+ Part A keep an approved name reserved?', ['20 days', '1 year', 'Forever'], 0],
  },
  {
    id: 'incorp',
    stage: 'Incorporate',
    name: 'Incorporate the company',
    cost: 15000,
    mo: 1,
    req: ['name'],
    choice: 1,
    what: 'Pvt Ltd: SPICe+ Part B on the MCA portal, which also gives you DIN for up to 3 directors, a company PAN and TAN. Its linked form AGILE-PRO-S (INC-35) can apply for GSTIN, EPFO, ESIC, professional tax (some states) and a bank account. LLP: a cheaper, separate route (FiLLiP), but VCs generally invest only in Pvt Ltd companies.',
    when: 'Before you take investment, sign big contracts or hire formally.',
    where: 'MCA portal: SPICe+ Part B with e-MoA (INC-33), e-AoA (INC-34), INC-9 and AGILE-PRO-S (INC-35).',
    docs: [
      'ID and address proof of every director and shareholder',
      "Registered office proof: rent agreement, recent utility bill and owner's NOC",
      'e-MoA and e-AoA (objects and rules of the company)',
      'Declarations by directors and subscribers (INC-9)',
    ],
    real: 'Government fees are low for small companies; stamp duty varies by state. With a CA or CS, typically ₹2,000–10,000 in professional fees and 7–10 working days.',
    game: 'You get a Certificate of Incorporation (CIN), PAN and TAN. You need it to unlock the campus. Your first angel can invest earlier in the game.',
    due: () => S.month >= 3,
    q: [
      'Which form bundles GSTIN, EPFO, ESIC and a bank account with incorporation?',
      ['AGILE-PRO-S (INC-35)', 'Form 16', 'TM-A'],
      0,
    ],
  },
  {
    id: 'bank',
    stage: 'First 30 days',
    name: 'Current bank account',
    cost: 0,
    mo: 0,
    req: ['incorp'],
    what: "A business current account in the company's name. Shareholders deposit their share money here, and all business money should flow through it.",
    when: 'Right after incorporation. It can be requested through AGILE-PRO-S.',
    where: 'Any bank. Many open it from your SPICe+ data.',
    docs: [
      'Certificate of Incorporation',
      'Company PAN',
      'MoA and AoA',
      'Board resolution naming the signatories',
      'KYC of directors',
    ],
    real: 'Free to open; minimum balance rules vary by bank.',
    game: 'Required before you unlock the campus.',
    due: () => done('incorp'),
    q: [
      'Which document does the bank need from a new company?',
      ['Certificate of Incorporation', 'Your old salary slip', 'A TV pitch show contract'],
      0,
    ],
  },
  {
    id: 'post',
    stage: 'First 180 days',
    name: 'Board meeting, auditor and INC-20A',
    cost: 10000,
    mo: 0,
    req: ['bank'],
    rel: () => !S.llp,
    what: 'Hold the first board meeting within 30 days, appoint the first statutory auditor within 30 days, and file INC-20A (declaration of commencement of business) within 180 days after shareholders deposit their share money.',
    when: 'Within 30 days (meeting, auditor) and 180 days (INC-20A) of incorporation.',
    where: 'MCA portal (INC-20A); the board meeting and auditor appointment are minuted internally.',
    docs: [
      'Board meeting minutes',
      "Auditor's consent and appointment letter",
      'Bank statement showing share money received',
    ],
    real: 'A CS usually handles this for a few thousand rupees.',
    game: 'Without INC-20A a company cannot start business or borrow. Skipping it brings a penalty, and investors check it before pitches.',
    due: () => done('incorp') && !S.llp && S.month >= (S.reg.incorp.at || 0) + 2,
    q: ['Within how many days of incorporation is INC-20A due?', ['180 days', '30 days', '365 days'], 0],
  },
  {
    id: 'gst',
    stage: 'Before you scale',
    name: 'GST registration',
    cost: 2000,
    mo: 1,
    req: ['incorp'],
    what: 'Registration under the Goods and Services Tax. You collect GST on sales, claim credit on GST you pay, and file returns.',
    when: 'When annual turnover crosses ₹40 lakh for goods (most states) or ₹20 lakh for services; lower in special category states. Selling through e-commerce marketplaces or across state lines usually needs it from day one.',
    where: 'GST portal (gst.gov.in), or through AGILE-PRO-S at incorporation.',
    docs: [
      'Company PAN',
      'Certificate of Incorporation',
      'Address proof of the place of business',
      'Bank details',
      'Aadhaar authentication of the signatory',
    ],
    real: 'No government fee. Usually around a week.',
    game: 'Needed for marketplace and distributor deals. Crossing the limit without it brings penalties every month.',
    due: () => arr() >= (goods() ? 4000000 : 2000000),
    q: [
      'For a goods business in most states, when is GST registration mandatory?',
      ['Turnover above ₹40 lakh', 'Turnover above ₹1 crore', 'Never'],
      0,
    ],
  },
  {
    id: 'se',
    stage: 'First 30 days',
    name: 'Shops and Establishments registration',
    cost: 2000,
    mo: 0,
    req: ['incorp'],
    what: 'A state labour law registration for offices and shops. It sets rules for working hours, leave and holidays.',
    when: 'Within 30 days of starting operations in states like Karnataka. Rules and timelines vary by state.',
    where:
      "Your state labour department's portal (Karnataka uses e-Karmika). Some states issue it through AGILE-PRO-S.",
    docs: ['Office address proof', 'Owner and employer details', 'Number of employees'],
    real: 'Small state fee, based on headcount.',
    game: "Skipping it risks an inspector's fine.",
    due: () => done('incorp'),
    q: [
      'In Karnataka, when must a new office register under the Shops and Establishments Act?',
      ['Within 30 days of starting', 'After 5 years', 'Only with 100+ staff'],
      0,
    ],
  },
  {
    id: 'pt',
    stage: 'When you hire',
    name: 'Professional tax',
    cost: 2500,
    mo: 0,
    req: ['incorp'],
    rel: () => !!cityP().pt,
    what: 'A small state tax on salaries. The employer registers, deducts it from salaries every month and pays it to the state.',
    when: 'Once you pay salaries, in states that levy it (for example Karnataka, Maharashtra, Telangana and Tamil Nadu). Not every state does.',
    where: "Your state's commercial tax or professional tax portal.",
    docs: ['Company PAN and incorporation certificate', 'Office address', 'Employee and salary details'],
    real: 'Small registration fees; monthly deduction capped at a few hundred rupees per employee.',
    game: 'Due once you have a team.',
    due: () => S.team > 0 || heads() > 0,
    q: ['Who deducts professional tax from salaries?', ['The employer', 'The central government', 'The customer'], 0],
  },
  {
    id: 'udyam',
    stage: 'Benefits',
    name: 'Udyam (MSME) registration',
    cost: 0,
    mo: 0,
    req: ['incorp'],
    what: 'Registers you as a micro, small or medium enterprise. It is free, paperless and permanent.',
    when: 'Anytime. It is voluntary, but most startups take it for the benefits.',
    where: 'udyamregistration.gov.in only. It is free; ignore sites that charge a fee.',
    docs: ['Aadhaar of the authorised signatory', 'Company PAN', 'Bank details and a business activity (NIC) code'],
    real: 'Free, the same day.',
    game: 'Halves your trademark fee and protects you on delayed payments from big buyers.',
    q: ['How much does Udyam registration cost on the official portal?', ['Nothing', '₹2,500', '₹10,000'], 0],
  },
  {
    id: 'dpiit',
    stage: 'Benefits',
    name: 'DPIIT Startup India recognition',
    cost: 0,
    mo: 1,
    req: ['incorp'],
    what: 'Official "startup" status. It brings self-certification under some labour and environment laws, cheaper patents and trademarks, and the right to apply for the Section 80-IAC tax holiday.',
    when: 'Up to 10 years from incorporation, if turnover has never crossed ₹200 crore (raised from ₹100 crore in February 2026) and you are working on innovation or a scalable model. The 80-IAC tax holiday is a separate application with its own conditions.',
    where: 'startupindia.gov.in',
    docs: [
      'Certificate of Incorporation',
      'A short write-up of what is innovative',
      'Website or pitch deck',
      'Director details',
    ],
    real: 'Free; usually a few days to a few weeks.',
    game: '+6 investor confidence in every pitch and a cheaper trademark.',
    q: [
      'After the February 2026 update, what is the turnover cap for DPIIT recognition?',
      ['₹200 crore', '₹25 crore', 'No cap'],
      0,
    ],
  },
  {
    id: 'tm',
    stage: 'Protect your brand',
    name: 'Trademark (Form TM-A)',
    cost: 9000,
    mo: 1,
    req: ['incorp'],
    what: 'Protects your brand name and logo in the classes of goods or services you choose.',
    when: 'As early as possible, ideally before you spend on branding. Search first to avoid conflicts.',
    where: 'IP India e-filing portal (ipindia.gov.in), Form TM-A.',
    docs: [
      'Brand name and logo',
      'The class or classes you sell in',
      'Date you first used the mark',
      'MSME or Startup India certificate for the lower fee',
    ],
    real: '₹4,500 per class for individuals, startups and small enterprises filing online; ₹9,000 for others. Registration can take many months.',
    game: 'Rivals steal fewer customers in raids, and copycats think twice.',
    q: [
      'When can you use the ® symbol?',
      ['Only after the mark is registered', 'As soon as you file', 'Any time you like'],
      0,
    ],
  },
  {
    id: 'fssai',
    stage: 'Before you sell',
    name: 'FSSAI food licence',
    cost: 3000,
    mo: 1,
    req: ['incorp'],
    rel: () => ['chips', 'coffee', 'food'].includes(baseOf(S.sector)) || !!sec().food,
    what: 'Every food business needs FSSAI registration or a licence. The 14-digit number must appear on your packaging and listings.',
    when: 'Before you sell any food. From 1 April 2026: basic registration up to ₹1.5 crore turnover, a state licence up to ₹50 crore, and a central licence above that (also needed for imports).',
    where: "FSSAI's FoSCoS portal (foscos.fssai.gov.in).",
    docs: [
      'ID and address proof',
      'Kitchen or factory address proof',
      'List of food products',
      'Water test report and layout plan, for licences',
    ],
    real: 'Basic registration ₹100 a year; state licences cost more. A few weeks.',
    game: 'Selling without it risks inspections, fines and lost customers.',
    due: () => S.month >= 2,
    q: ['From April 2026, basic FSSAI registration covers turnover up to…', ['₹1.5 crore', '₹12 lakh', '₹50 crore'], 0],
  },
  {
    id: 'lm',
    stage: 'Before you sell',
    name: 'Legal Metrology packaging rules',
    cost: 10000,
    mo: 1,
    req: ['incorp'],
    rel: () => goods(),
    what: 'Under the Legal Metrology (Packaged Commodities) Rules, 2011, manufacturers, packers and importers of packaged goods must register, and every retail pack needs mandatory declarations.',
    when: 'Before you sell packaged products.',
    where: "Your state's Legal Metrology department (registration under Rule 27).",
    docs: [
      'Label artwork showing: maker, packer or importer name and address; common name; net quantity; MRP inclusive of taxes; month and year of manufacture; consumer care details',
      'Company documents',
      'Packing premises details',
    ],
    real: 'Modest state fees. Fines apply for wrong or missing label declarations.',
    game: 'Skipping it risks fines and products pulled from shelves.',
    due: () => S.month >= 3,
    q: [
      'Which must a retail package label show?',
      ["MRP, net quantity and maker's name and address", "The founder's phone number", "The investors' names"],
      0,
    ],
  },
  {
    id: 'iec',
    stage: 'Going global',
    name: 'Import Export Code (IEC)',
    cost: 500,
    mo: 0,
    req: ['incorp'],
    rel: () => ['razor', 'coffee', 'saas'].includes(baseOf(S.sector)),
    what: 'A 10-digit code linked to your PAN, needed to import or export goods. Service exporters mostly need it to claim export benefits.',
    when: 'Before you import blades, export coffee or claim export incentives.',
    where: 'DGFT portal (dgft.gov.in).',
    docs: ['Company PAN', 'Bank certificate or cancelled cheque', 'Address proof'],
    real: 'A small government fee, usually the same day.',
    game: 'Opens imports and exports in sector events.',
    q: ['Which portal issues the Import Export Code?', ['DGFT', 'FSSAI', 'MCA'], 0],
  },
  {
    id: 'esi',
    stage: 'As you grow',
    name: 'ESI registration',
    cost: 3000,
    mo: 0,
    req: ['incorp'],
    what: "Employees' State Insurance gives health and other benefits to lower-paid employees. Employers contribute 3.25% and employees 0.75% of wages.",
    when: 'Within 15 days of having 10 or more employees in most states. It covers employees earning up to ₹21,000 a month.',
    where: 'ESIC portal (esic.gov.in), or AGILE-PRO-S at incorporation.',
    docs: ['Company registration documents', 'Employee list with wages', 'Bank details'],
    real: 'No registration fee; monthly contributions.',
    game: 'Due at 10 people on your team. Missing it brings inspections and fines.',
    due: () => heads() + S.team >= 10,
    q: ['In most states, ESI registration becomes mandatory at…', ['10 employees', '50 employees', '100 employees'], 0],
  },
  {
    id: 'epf',
    stage: 'As you grow',
    name: 'EPF registration',
    cost: 3000,
    mo: 0,
    req: ['incorp'],
    what: "The Employees' Provident Fund: retirement savings where employer and employee each contribute a share of wages.",
    when: 'Within 30 days of reaching 20 employees. Smaller teams can join voluntarily.',
    where: 'EPFO portal (epfindia.gov.in), or AGILE-PRO-S at incorporation.',
    docs: ['Company registration documents', 'Employee list', 'Bank details', "Signatory's digital signature"],
    real: 'No registration fee; monthly contributions.',
    game: 'Due at 20 people. Missing it brings dues with interest and penalties.',
    due: () => heads() + S.team >= 20,
    q: ['EPF registration becomes mandatory at…', ['20 employees', '5 employees', '500 employees'], 0],
  },
  {
    id: 'annual',
    stage: 'Every year',
    name: 'Annual ROC filings',
    cost: 150000,
    mo: 0,
    req: ['incorp'],
    what: 'Every company gets its accounts audited and files them with the Registrar: AOC-4 (financial statements) within 30 days of the AGM, MGT-7 (annual return) within 60 days of the AGM, DIR-3 KYC for directors, plus the income tax return.',
    when: 'Every financial year.',
    where: 'MCA portal and the income tax portal.',
    docs: ['Audited financial statements', "Board's report", 'Shareholding details', 'Director KYC'],
    real: 'Late fees accrue per day of delay, so most startups use a CS and CA.',
    game: 'Comes up as an event on your campus. Investors and the IPO need a clean record.',
    due: () => !!S.annualDue,
    q: ['Within how many days of the AGM is AOC-4 due?', ['30 days', '365 days', '7 days'], 0],
  },
];
const RG = (id: any): any => REGS.find((r) => r.id === id);
const done = (id: any) => !!(S.reg && S.reg[id] && S.reg[id].ok);
const pend = (id: any) => !!(S.reg && S.reg[id] && !S.reg[id].ok);
const rel = (r: any) => !r.rel || r.rel();
const isDue = (r: any) => rel(r) && !done(r.id) && !!(r.due && r.due());
// Inspect only after a full decision window. Incorporation takes one close.
// A pending filing is protected, but ignoring the prerequisite cannot defer risk forever.
const inspections = [
  { id: 'fssai', amount: 100000, chance: 0.35 },
  { id: 'lm', amount: 50000, chance: 0.25 },
  { id: 'se', amount: 25000, chance: 0.2 },
];
export function garageInspections() {
  if (!S || S.phase !== 'garage') return [];
  return inspections.flatMap(({ id, amount, chance }) => {
    const r = RG(id);
    if (!r || !isDue(r) || pend(id)) return [];
    const ready = (r.req || []).every(done);
    const active = S.month >= 3 && (ready || (S.month >= 4 && !pend('incorp')));
    return [{ id, name: r.name, amount, chance, active }];
  });
}
const dueList = () => REGS.filter((r) => isDue(r) && !pend(r.id));
const regCost = (r: any) =>
  r.id === 'tm' && (done('udyam') || done('dpiit')) ? 4500 : r.id === 'incorp' && S.llp ? 8000 : r.cost;
const missingFor = (list: any) =>
  list.filter((id: any) => {
    const r = RG(id);
    return rel(r) && !done(id);
  });
const unlockNeeds = () => missingFor(['incorp', 'bank', 'gst', 'fssai', 'lm']);

const fresh = () => ({
  seed: 1,
  flags: {},
  ch: null,
  sceneQ: [],
  phase: 'intro',
  name: '',
  co: '',
  city: 'Bengaluru',
  sector: 'qcom',
  cash: 1000000,
  users: 40,
  hype: 30,
  morale: 70,
  team: 0,
  month: 1,
  card: 'cofounder',
  q: [],
  out: null,
  used: [],
  hist: [0],
  log: [],
  b: [],
  clock: 0,
  builders: 1,
  goal: 0,
  peak: 0,
  own: 100,
  staff: {},
  pend: [],
  cities: [],
  reg: {},
  quiz: [0, 0],
  sy: CUR_Y,
  sm: CUR_M,
  mi: 0,
  eraSeen: [],
  dec: [],
  ach: [],
  speed: 1,
  custom: 0,
  blocked: 0,
  aiT: [],
  trophies: 0,
  gv: 4,
  land: {},
  style: { risk: 0, safe: 0 },
  stats: {},
  mkt: null,
  pl: null,
  fin: { cur: { rev: 0, sal: 0, ops: 0, raised: 0, start: 1000000 }, months: [], fys: {}, loss: 0 },
  ts: Date.now(),
});
const sec: any = () => SECTORS.find((i) => i.id === S.sector);
const goods = () => sec().grp === 'goods';
/* the side of the company that makes the product, which the co-founder runs: engineering, or production where goods are made (story-words.ts) */
const makerSide = () => Words.makerSide(sec().grp, ARCH());
const cityP = () => CITYP[S.city] || CITYP[CITIES[0]];
const aff = () => (cityP().aff || {})[S.sector] || 0;
/* The home market: how much yearly revenue there is to win, how much of it your cities reach, and how full it is.
   One city reaches about a third of the country; six cities reach all of it. */
const mktSize = () => marketSize(S.sector, CTRY, PK ? PK.m : 1);
const mktReach = () => Math.min(1, 0.35 + 0.13 * Math.max(0, ((S.cities && S.cities.length) || 1) - 1));
const mktFull = () => {
  const t = mktSize() * mktReach();
  return t > 0 ? Math.max(0, (mrrMain() * 12) / t) : 0;
};
/** growth multiplier as the reachable market fills: gentle at first, stops when it is full */
const mktRoom = () => Math.max(0, 1 - Math.pow(Math.min(1.2, mktFull()), 2));
/** The bigger the company, the smaller the share each new month can add: full speed up to ₹2 crore a year, then slower for every tenfold after. */

export function setScaleDrag(v: number) {
  setSCALE_DRAG(v);
}
const scaleDrag = (a = mrrMain() * 12) => 1 / (1 + SCALE_DRAG * Math.max(0, Math.log10(Math.max(1, a / 2e7))));
const cityMul = (k: any) =>
  k === 'sal'
    ? (cityP().sal || 1) * ((PK && PK.salx) || 1)
    : k === 'arpu'
      ? (cityP().arpu || 1) * ((PK && PK.arpx) || 1)
      : cityP()[k] || 1;
const PROD = () => {
    const s: any = sec() || {};
    return productFor(s.id, ARCH());
  },
  unitPrice = () => Math.max(1, Math.round(PROD().price * priceMul() * cityMul('arpu'))),
  unitsOf = (v: any) => Math.max(0, Math.round(v / unitPrice()));
/* A one-off order: n units at today's price. Added to cash and to this month's revenue, so the books match. */
function sell(n: any, receipt?: string) {
  n = Math.max(0, Math.round(n));
  if (!n) return 0;
  const amt = n * unitPrice();
  S.cash += IN(amt, 'sale', receipt || (WHY ? `${WHY}: order` : 'Order'));
  if (S.fin) {
    S.fin.cur.sale = (S.fin.cur.sale || 0) + amt;
    S.fin.cur.units = (S.fin.cur.units || 0) + n;
  }
  return amt;
}
const ARCH = () => {
    const s = sec() || {};
    return archFor(s.id, s.base);
  },
  SK0 = () => SKIN[ARCH()] || SKIN.software,
  BRK = () => BREAK_ROOM[CTRY] || BREAK_ROOM.in;
/* the business kit for this sector in this country (lib/engine/kits.ts), merged over the business-type skin:
   real names for every building and role, what this kind of company does not have, and what it cannot run without */
const KITC: any = {};
function KIT(s = sec() || {}) {
  const id = s.id || S.sector,
    arch = archFor(s.id, s.base),
    key = id + '|' + CTRY + '|' + arch;
  if (KITC[key]) return KITC[key];
  const k: any = KITS[id] || KITS[s.base] || {},
    c = (k.c && k.c[CTRY]) || {},
    a: any = SKIN[arch] || SKIN.software;
  const b: any = { ...a.b },
    r: any = { ...a.r };
  for (const src of [k.b || {}, c.b || {}])
    for (const t in src) {
      const x: any = src[t],
        prev = (a.b as any)[t] || {},
        mech = prev.d || (B[t] && B[t].d) || '';
      b[t] = { n: x.n, g: x.g || prev.g, d: mech, w: x.w || '' };
    }
  for (const src of [k.r || {}, c.r || {}])
    for (const t in src) {
      const x: any = src[t],
        prev = (a.r as any)[t] || {};
      r[t] = { n: x.n, d: prev.d, w: x.w };
    }
  const no = [...new Set([...(k.no || []), ...(c.no || [])])].filter(
      (t) => t !== 'hq' && t !== 'cafe' && t !== 'farm' && t !== 'lab',
    ),
    noR = [...new Set([...(k.noR || []), ...(c.noR || [])])].filter((x) => !['cfo', 'hr', 'fin'].includes(x));
  const desk: any = {};
  const dk: any = { ...KDESK, ...(k.desk || {}), ...(c.desk || {}) };
  for (const t in dk) if (!no.includes(t) && !noR.includes(dk[t])) desk[t] = dk[t];
  return (KITC[key] = {
    ...a,
    b,
    r,
    first: c.first || k.first || a.first,
    no,
    noR,
    desk,
    must: (c.must || k.must || []).filter((m: any) => !no.includes(m.t)),
  });
}
const SK = () => {
  try {
    return S ? KIT() : SK0();
  } catch (e) {
    return SK0();
  }
};
const bOK = (t: any) => t === 'hq' || !(SK().no || []).includes(t),
  rOK = (r: any) => !(SK().noR || []).includes(r);
const U = () => SK().unit || (goods() ? 'customers' : 'users');
/* the kit's name for the building, said as a place (place-names.ts): "RBI Compliance" is the "RBI Compliance Office" */
const bname = (t: any) => (t === 'cafe' ? BRK().n : PlaceNames.place(t, (SK().b[t] && SK().b[t].n) || B[t].n));
const bglyph = (t: any) =>
  t === 'cafe' ? BRK().g : t === 'sales' ? (PK ? PK.sym.trim() : '₹') : (SK().b[t] && SK().b[t].g) || B[t].g;
const r1 = (v: any) => Math.round(v * 10) / 10,
  rN = (v: any) => {
    const k = v >= 1e5 ? 5000 : v >= 2e4 ? 1000 : v >= 5000 ? 500 : 100;
    return Math.round(v / k) * k;
  };
/* one line on what product strength does, for the build and hire screens */
/* what one more step of product strength is worth to this company today */
const PADD = (who: any, d: any) => {
  const p = CAMP() ? PS() : 1;
  return `${who} adds ${Math.round(d * 100) / 100} to product strength (${r1(p)}x now): about +${r1((d / p) * 100)}% revenue.`;
};
const PSAY = () =>
  `A stronger product earns more from each ${U().replace(/s$/, '')} (up to twice the list price) and lets you serve and win more of them.`;
const bnum = (t: any) => {
  const w: any = bw(t),
    u = U();
  switch (t) {
    case 'lab':
      return `${PADD('Each level', 0.1 * w)} ${PSAY()}`;
    case 'ai':
      return `${PADD('Each level', 0.14 * w)} ${PSAY()} Needs HQ level 3.`;
    case 'farm':
      return `+${fmt(rN(8000 * w * RCH()))} capacity for each level.`;
    case 'wh':
      return `+${fmt(rN(5000 * w * RCH()))} capacity and about ${r1(2 * w)}% lower running costs for each level.`;
    case 'hub':
      return `Each level keeps about ${fmt(rN(2500 * w * RCH()))} more ${u} from leaving.`;
    case 'shield':
      return `+${Math.round(14 * w)} defence against rival raids for each level.`;
    default:
      return null;
  }
};
const bdesc = (t: any) => {
  if (t === 'gym') return `Restores team morale faster than a ${bname('cafe')}.`;
  const sk = (SK().b[t] && SK().b[t].d) || B[t].d,
    n = bnum(t),
    why = TN().why.b[t];
  let d = n || sk;
  {
    const w: any = SK().b[t] && SK().b[t].w;
    if (w) d = `${w} ${d}`;
  }
  if (!n && bw(t) !== 1)
    d += ` Works ${bw(t) > 1 ? 'better' : 'less well'} for this kind of business (${Math.round(bw(t) * 100)}%).`;
  return why ? d + ' ' + why : d;
};
const rnum = (r: any) => {
  const w: any = rw(r),
    u = U();
  switch (r) {
    case 'eng':
      return `${PADD('Each one', 0.08 * w)} +2 defence`;
    case 'pm':
      return `${PADD('Each one', 0.06 * w)} Up to 3`;
    case 'rep':
      return `+${Math.round(25 * w)}% ${bname('sales')} output each`;
    case 'mkt':
      return `+${Math.round(25 * w)}% leads and +${Math.round(8 * w)} attack power each`;
    case 'des':
      return `+${Math.round(12 * w)}% marketing output each. Up to 3`;
    case 'sup':
      return `Each one keeps about ${fmt(rN(4000 * w * RCH()))} ${u} from leaving`;
    case 'law':
      return `+${Math.round(12 * w)} defence each`;
    case 'sec':
      return `+${Math.round(10 * w)} defence each. Up to 3`;
    case 'ops':
      return `Cuts running costs by ${r1(3 * w)}% each. Up to 4`;
    default:
      return null;
  }
};
const rdesc = (r: any) => {
  const w: any = SK().r[r] && SK().r[r].w,
    n0 = rnum(r) || ((SK().r[r] && SK().r[r].d) || ROLES[r].d).replace('Sales Office', bname('sales')),
    n = w ? `${w} ${n0}` : n0,
    why = TN().why.r[r];
  return why ? `${n}. ${why}` : n;
};
function firstMoment(kind: any, k: any, offline: any) {
  const F: any = FIRSTS_BY_SECTOR[S.sector] || FIRSTS[ARCH()];
  let t = F && F[kind] && F[kind][k];
  if (!t) return;
  /* the story is written with the business type's building name; a sector that calls it something else (skincare's Formulation Lab, not the Design Studio) gets its own name */
  if (kind === 'b') {
    const base = (SK0().b as any)?.[k]?.n || B[k]?.n,
      nm = bname(k);
    t = Words.ownPlace(t, base, nm);
    if (nm && !isPlace(nm)) t = t.replace('The ' + nm + ' ', nm + ' ');
    else if (nm && t.startsWith(nm + ' ')) t = 'The ' + t;
  } else t = Words.ownJob(t, lcN(rn(k))); /* and with the company's own name for the job */
  const seen = (S.firsts = S.firsts || []),
    id = kind + ':' + k;
  if (seen.includes(id)) return;
  seen.push(id);
  log(t, 'good');
  const title = kind === 'r' ? 'First ' + lcN(rn(k)) : bname(k) + ' opens';
  if (S.clim) {
    inboxAdd({ title, text: t, from: 'Your team' });
    return;
  }
  if (!M && !offline) setM({ k: 'evout', r: { t, fx: {} }, e: { title } });
}
const prodInfo = () => ({ ...PROD(), price: unitPrice(), units: unitsOf(mrr()) });
/* What this company needs right now, from its own bottlenecks, using the building and role that do
   that job best for this kind of business. [{k:'b'|'r', t, why}] most urgent first. */
/* ---------- campus guidance ---------- */
/* one more person in each job that shapes the product, and what `f` would then be */
function oneMore(f: () => number) {
  const out: { t: string; v: number }[] = [];
  for (const t of ['sup', 'eng', 'pm', 'des'])
    if (ROLES[t] && rOK(t) && !(ROLES[t].max && st(t) >= ROLES[t].max)) {
      const had = S.staff[t];
      S.staff[t] = (had || 0) + 1;
      try {
        out.push({ t, v: f() });
      } finally {
        if (had == null) delete S.staff[t];
        else S.staff[t] = had;
      }
    }
  return out;
}
/* What would really keep more customers: try one more of each on the company as it is now and measure how many would still
   leave. The advice used to name a lab whenever quality was low, and labs hardly move quality, so it never went away
   however many were built. Nothing that helps by less than 1%, or costs more than it brings in, is called needed. */
function keepers() {
  if (S.phase !== 'hq' || !(S.users > 0)) return null;
  const now = churnM();
  if (now * 100 <= 5) return null;
  const room = (t: any) =>
    (S.cities || []).some(
      (c: any) =>
        count(t, c) < maxN(t, c) || S.b.some((b: any) => b.t === t && !b.up && inCity(b, c) && b.lvl < maxL(t, c)),
    );
  const tries: { k: 'b' | 'r'; t: string; v: number }[] = [];
  for (const t of ['hub', 'lab', 'ai'])
    if (B[t] && bOK(t) && hqL() >= (B[t].need || 0) && room(t)) {
      const x: any = { t, i: 0, lvl: 1 };
      S.b.push(x);
      try {
        tries.push({ k: 'b', t, v: churnM() });
      } finally {
        S.b.splice(S.b.indexOf(x), 1);
      }
    }
  for (const x of oneMore(churnM)) tries.push({ k: 'r', ...x });
  /* it must also earn its keep: customers who stay longer bring in more every month than the person costs, and pay a
     building back within a year */
  const worth = mrr() * GMR(),
    pays = (x: { k: 'b' | 'r'; t: string; v: number }) => {
      const gain = worth * (now / Math.max(0.005, x.v) - 1);
      return x.k === 'r' ? gain > roleSal(x.t) * (S.infl || 1) * cityMul('sal') : gain * 12 > cost(x.t, 1);
    };
  const top = tries.filter(pays).sort((a, b) => a.v - b.v)[0];
  if (!top || top.v > now * 0.99 || Math.round(top.v * 1000) >= Math.round(now * 1000)) return null;
  return { k: top.k, t: top.t, to: Math.round(top.v * 1000) / 10 };
}
function needs() {
  if (S.phase !== 'hq') return [];
  const out = [],
    e = econ(),
    u = S.users,
    c = cap(),
    best = (ks: any, typ: any) =>
      ks
        .filter((k: any) => (typ === 'b' ? B[k] : ROLES[k]))
        .sort((a: any, b: any) => (typ === 'b' ? bw(b) - bw(a) : rw(b) - rw(a)))[0];
  if (u > c * 0.85)
    out.push({
      k: 'b',
      t: best(['farm', 'wh'], 'b'),
      say: 'Almost full',
      why: `You are at ${Math.round((u / c) * 100)}% of capacity. New ${U()} will be turned away.`,
      w: 9,
    });
  if (supCov() < 0.6 && u > 2000)
    out.push({
      k: 'r',
      t: 'sup',
      say: 'Calls go unanswered',
      why: `Support covers only ${Math.round(supCov() * 100)}% of your ${U()}. Unanswered problems become cancellations.`,
      w: 7,
    });
  const keep = keepers();
  if (keep)
    out.push({
      k: keep.k,
      t: keep.t,
      say: 'Customers are leaving',
      why: `${e.churn}% of ${U()} leave every month. About ${keep.to}% is possible.`,
      w: 6,
    });
  if (mQual() < 0.95) {
    const who = oneMore(mQual).sort((a, b) => b.v - a.v)[0];
    if (who)
      out.push({
        k: 'r',
        t: who.t,
        say: 'The product disappoints',
        why:
          who.t === 'sup'
            ? 'Customers wait too long for answers, and it makes the whole product feel weak.'
            : 'Your product is weaker than what customers expect for the price.',
        w: 5,
      });
  }
  if (!st('rep') && mrr() > 0 && (ARCH() === 'software' || ARCH() === 'food' || ARCH() === 'brand'))
    out.push({
      k: 'r',
      t: 'rep',
      say: 'Deals are waiting',
      why: 'People ask for a quote, and nobody calls them back.',
      w: 4,
    });
  if (bw('shield') >= 1.4 && !sum('shield'))
    out.push({
      k: 'b',
      t: 'shield',
      say: 'One audit from trouble',
      why: 'In this business, one failed inspection or audit can shut you down.',
      w: 6,
    });
  if (rw('law') >= 1.4 && !st('law'))
    out.push({
      k: 'r',
      t: 'law',
      say: 'Letters from the regulator',
      why: 'Regulators decide whether you exist, and nobody here can answer their letters.',
      w: 5,
    });
  if (heads() >= 15 && !st('fin') && !moneyLead())
    out.push({
      k: 'r',
      t: 'fin',
      say: 'Nobody watches the money',
      why: 'A team this size with nobody senior watching the money is how fraud and surprises happen.',
      w: 4,
    });
  if (heads() >= 20 && !st('hr'))
    out.push({
      k: 'r',
      t: 'hr',
      say: 'People feel lost here',
      why: 'New people wait for a desk, a contract and somebody to ask.',
      w: 3,
    });
  const seen = new Set();
  return out
    .filter((x) => x.t && (x.k !== 'b' || !Campus.responding(S, x.t)) && !seen.has(x.k + x.t) && seen.add(x.k + x.t))
    .sort((a, b) => b.w - a.w)
    .slice(0, 4);
}
const keyFor = () => ({
  b: Object.entries(TN().b)
    .filter(([, w]: any) => w >= 1.3)
    .map(([k]) => k),
  r: Object.entries(TN().r)
    .filter(([, w]: any) => w >= 1.3)
    .map(([k]) => k),
});
const bizKPI = () => {
  try {
    const P = PROD(),
      r = lastM(),
      rev = r ? r.rev : mrr(),
      pr = r && r.price ? r.price : unitPrice();
    /* the home office has nothing to build, so no capacity row */ const keep = (R: [string, string, string][]) =>
      S.phase === 'garage' && Array.isArray(R)
        ? R.filter((x: any) => !(Array.isArray(x) && /^(Capacity used|Servers in use)$/.test(x[0])))
        : R;
    return keep(
      KPI[ARCH()]({
        users: S.users || 0,
        mrr: rev,
        gm: GMR(),
        churn: churnM(),
        cap: cap(),
        heads: heads(),
        staff: staffN(),
        units: Math.round(rev / pr),
        price: pr,
        u: P.u,
        us: P.us,
        per: P.per,
        b: (k) => sum(k),
        money,
        fmt,
      }),
    );
  } catch (e) {
    return [];
  }
};
const noticeSecs = () => 30 * PACE();
const bizInfo = () => ({ arch: ARCH(), label: SK().label, first: SK().first });
const rn = (r: any) => (SK().r[r] && SK().r[r].n) || ROLES[r].n;
/* job titles in running text: lower case, except acronyms (CFO, HR, CTO, RERA-registered); 'an' before a vowel sound, including spoken letters (an HR manager, a CFO) */
export const lcN = (n: any) =>
  String(n)
    .split(' ')
    .map((w) => (/^\(?[A-Z]{2,}(s|-\S+)?\)?$/.test(w) ? w : w.toLowerCase()))
    .join(' ');
const aRn = (r: any) => {
  const n = lcN(rn(r));
  /* letters spoken one by one take 'an' (an HR manager, an FSSAI manager); an acronym said as a word does not (a RERA-registered agent) */
  const spelt = /^[FHLMNRSX][A-Z]/.test(n) && !/^(RERA|NAFDAC)\b/.test(n);
  return (/^[aeiou]/i.test(n) || spelt ? 'an ' : 'a ') + n;
};
const cityOf = (i: any) => S.cities[Math.floor(i / PLOT)];
const plotRC = (i: any) => {
  const l = i % PLOT;
  return [Math.floor(l / GW), l % GW];
};
const ringOf = (i: any) => {
  const [r, c] = plotRC(i);
  return Math.max(Math.abs(r - CEN), Math.abs(c - CEN)) - 0.5;
};
const sideOf = (i: any) => {
  const [r, c] = plotRC(i),
    dr = r - CEN,
    dc = c - CEN;
  return Math.abs(dr) >= Math.abs(dc) ? (dr < 0 ? 'N' : 'S') : dc < 0 ? 'W' : 'E';
};
const baseR = (c: any) => (c === S.city ? 2 : 1);
const parcelOf = (i: any) => {
  const g: any = ringOf(i);
  return g <= baseR(cityOf(i)) ? null : g + sideOf(i);
};
const landOwned = (c: any) => (S.land && S.land[c]) || [];
/* Shaped land: coast, lakes, rivers and hills take some outer plots out of play. */
const wv = (a: any, k: any, ph: any) => Math.sin(a * k + ph);
/* (r, c) here are on the original 14x14 map, from 0 to 13 */
const NOGO: any = {
  Mumbai: (r: any, c: any) => (r < 1.6 + 1.4 * wv(c, 0.7, 1) || c < 0.8 + 1.3 * wv(r, 0.8, 2) ? 'w' : 0),
  Chennai: (r: any, c: any) => (13 - c < 1.7 + 1.3 * wv(r, 0.6, 0.5) ? 'w' : 0),
  Kochi: (r: any, c: any) =>
    r < 1.5 + 1.2 * wv(c, 0.8, 0) || (Math.abs(c - 2 - 0.6 * wv(r, 0.5, 1)) < 0.6 && r > 3) ? 'w' : 0,
  Hyderabad: (r: any, c: any) => (Math.hypot(r - 2.2, c - 2.2) < 2.8 ? 'w' : 0),
  Bengaluru: (r: any, c: any) => (Math.hypot(r - 2, c - 11.5) < 2.6 ? 'w' : 0),
  'Delhi NCR': (r: any, c: any) => (13 - c < 1.2 + 1.1 * wv(r, 0.55, 0) ? 'w' : 0),
  Kolkata: (r: any, c: any) => (13 - c < 1.6 + 1.2 * wv(r, 0.5, 1) ? 'w' : 0),
  Lucknow: (r: any, c: any) => (13 - c < 1.1 + 1 * wv(r, 0.6, 2) ? 'w' : 0),
  Ahmedabad: (r: any, c: any) => (c < 1.4 + 1.1 * wv(r, 0.5, 1) || Math.hypot(r - 2, c - 11.5) < 2.3 ? 'w' : 0),
  Pune: (r: any, c: any) => (c < 1.2 + 1.1 * wv(r, 0.6, 0) ? 'w' : Math.hypot(r - 2, c - 2) < 2.4 ? 'r' : 0),
  Jaipur: (r: any, c: any) =>
    r < 1.3 + 1.5 * Math.abs(wv(c, 0.5, 1)) ? 'r' : Math.hypot(r - 11, c - 11.5) < 2.2 ? 'w' : 0,
  Chandigarh: (r: any, c: any) =>
    r < 1.2 + 1.2 * Math.abs(wv(c, 0.6, 0)) ? 'r' : Math.hypot(r - 11, c - 2.5) < 2.4 ? 'w' : 0,
  Coimbatore: (r: any, c: any) =>
    c < 1.3 + 1.5 * Math.abs(wv(r, 0.5, 2)) ? 'r' : Math.abs(r - 11.5 + 0.5 * wv(c, 0.6, 0)) < 0.6 && c > 5 ? 'w' : 0,
  Bhubaneswar: (r: any, c: any) => (Math.hypot(r - 2.4, c - 2.4) < 2.6 ? 'w' : 0),
  Nagpur: (r: any, c: any) => (Math.hypot(r - 11.2, c - 11.4) < 2.8 ? 'w' : 0),
};
/* the city maps were drawn on a 14x14 grid; they are stretched to the bigger grid, so coasts and lakes stay at the edges and corners */
const blockKind = (i: any) => {
  const c = cityOf(i);
  if (!c || !NOGO[c]) return 0;
  const [r, cc] = plotRC(i);
  if (ringOf(i) <= 3) return 0;
  const k = 13 / (GW - 1);
  return NOGO[c](r * k, cc * k) || 0;
};
const plotOpen = (i: any) => {
  const c = cityOf(i);
  if (!c) return false;
  if (blockKind(i)) return false;
  const p = parcelOf(i);
  return !p || landOwned(c).includes(p);
};
const parcels = (c: any) => {
  const out = [],
    ci = S.cities.indexOf(c);
  for (let g: any = baseR(c) + 1; g <= GW / 2 - 1; g++)
    for (const d of ['N', 'E', 'S', 'W']) {
      const p = g + d;
      let any = false;
      for (let l = 0; l < PLOT && !any; l++) {
        const i = ci * PLOT + l;
        if (parcelOf(i) === p && !blockKind(i)) any = true;
      }
      if (any) out.push(p);
    }
  return out;
};
/** The outermost ring you can build on in a city (your starting land, plus every ring of land you bought). */
const landRing = (c: any) => Math.max(baseR(c), ...landOwned(c).map((p: any) => parseInt(String(p), 10) || 0));
const landCost = (c: any, p: any) =>
  Math.round(500000 * (+p[0]) ** 1.7 * 1.4 ** landOwned(c).length * (c === S.city ? 1 : 0.7));
const inCity = (b: any, c: any) => c == null || cityOf(b.i) === c;
const sum = (t: any, c?: any) =>
  S.b.filter((b: any) => b.t === t && inCity(b, c)).reduce((a: any, b: any) => a + b.lvl, 0);
const count = (t: any, c?: any) => S.b.filter((b: any) => b.t === t && inCity(b, c)).length;
const hqOf = (c: any) => S.b.find((b: any) => b.t === 'hq' && cityOf(b.i) === c);
const hqL = () => (S.b.find((b: any) => b.t === 'hq' && b.i < PLOT) || { lvl: 1 }).lvl;
const cityL = (c: any) => (c == null || c === S.city ? hqL() : (hqOf(c) || { lvl: 1 }).lvl);
const branchL = () => S.b.filter((b: any) => b.t === 'hq' && b.i >= PLOT).reduce((a: any, b: any) => a + b.lvl, 0);
const crowd = () => Math.max(0, Math.min(1, (S.mkt && S.mkt.crowd) || 0));
const PTS: any = {
  month: 2,
  raidWin: 5,
  round: 50,
  city: 25,
  beat: 30,
  ipo: 150,
  land: 5,
  build: 1,
  upgrade: 1,
  pvpWin: 12,
  chapter: 10,
  turfWin: 12,
  crown: 60,
};
export const stat = (k: any, n = 1) => {
  S.stats = S.stats || {};
  S.stats[k] = (S.stats[k] || 0) + n;
  if (PTS[k]) emit({ t: 'pts', n: PTS[k] * n, why: k });
};
const st = (r: any) => (S.staff && S.staff[r]) || 0;
const heads = () => Object.keys(ROLES).reduce((a, r) => a + st(r), 0);
/* Desks. The HQ city's office has 3 + 3 per level (as before). Every other city's office adds 1 + 1 per level for a
   local team, and each work building adds 1 desk for its own role (Dev Lab and AI Lab: an engineer, Sales Office: a
   rep, Marketing Tower: a marketer, Support Hub: support, Legal Cell: a lawyer). The extra desks from other cities and
   work buildings are capped at half the HQ's own count, so a named team stays a team of key people, not hundreds.
   People are one team; the desk view fills the HQ city first, then the other cities in the order you opened them. */
const WROLE = () => SK().desk || { lab: 'eng', ai: 'eng', sales: 'rep', mkt: 'mkt', hub: 'sup', shield: 'law' };
/* Where on the campus each current need shows, so the city itself says what is wrong (the 3D view draws a sign there and
   the building's sheet leads with the fix). A building need sits on that building when the company has one; a hiring need
   sits on the building where that role works. Anything with no building yet sits on the HQ. The two most pressing only,
   like the "Right now" strip. [{k,t,why,i,here}]: i is the plot, here says the marked building is the one to act on. */
function needSpots() {
  if (S.phase !== 'hq') return [];
  const W: any = WROLE(),
    B0 = (S.b || []).filter((b: any) => b.lvl > 0),
    hq = B0.find((b: any) => b.t === 'hq' && b.i < PLOT) || B0.find((b: any) => b.t === 'hq');
  return needs()
    .slice(0, 2)
    .map((n: any) => {
      const ts = n.k === 'b' ? [n.t] : Object.keys(W).filter((k) => W[k] === n.t),
        at =
          B0.filter((b: any) => ts.includes(b.t) && (n.k !== 'b' || b.lvl < maxL(b.t, cityOf(b.i)))).sort(
            (a: any, b: any) => a.lvl - b.lvl || a.i - b.i,
          )[0] || hq; /* the least developed one is the one to work on */
      return at ? { k: n.k, t: n.t, say: n.say, why: n.why, i: at.i, here: n.k === 'b' && at.t === n.t } : null;
    })
    .filter(Boolean) as { k: string; t: string; say: string; why: string; i: number; here: boolean }[];
}
/* ---- where a needed building goes (rule in need-site.ts) ----
   The first empty plot where one more of this building may be put up, trying the city on screen first. */
export function buildSite(t: string, first?: string): NeedSite.Site {
  const cs = (S.cities || []).slice().sort((a: any, b: any) => +(b === first) - +(a === first));
  return NeedSite.site(
    cs,
    (c) => !!B[t] && bOK(t) && hqL() >= (B[t].need || 0) && count(t, c) < maxN(t, c),
    (c) => {
      const ci = S.cities.indexOf(c);
      for (let l = 0; l < PLOT; l++) {
        const i = ci * PLOT + l;
        if (plotOpen(i) && !S.b.some((b: any) => b.i === i)) return i;
      }
      return -1;
    },
  );
}
/* ---- HQ and city teams ----
   HQ seats the central team: 3 desks a level, plus one desk for each work building's role (together at most half
   of HQ's own desks). Every other city's office seats that city's own team: 2 desks, +2 a level, for the people
   who work in a city (sales, support, operations and marketing). Engineers, finance, legal and product stay central. */
export const CITYR = ['rep', 'sup', 'ops', 'mkt'];
export const homeCity = () => (S.cities && S.cities[0]) || S.city;
const officeOf = (c: any) => (S.b || []).find((b: any) => b.t === 'hq' && cityOf(b.i) === c);
export const cityDesks = (c: any) => {
  if (c === homeCity()) return 0;
  const o: any = officeOf(c);
  return o && o.lvl > 0 ? 2 + 2 * o.lvl : 0;
};
const placeOf = (c: any) => ((S.place = S.place || {})[c] = S.place[c] || {});
export const placedIn = (c: any) => {
  const p = (S.place || {})[c] || {};
  let n = 0;
  for (const r in p) n += p[r] || 0;
  return n;
};
const placedR = (r: any) => {
  let n = 0;
  for (const c in S.place || {}) n += S.place[c][r] || 0;
  return n;
};
export const pendIn = (c: any) => (S.pend || []).filter((p: any) => p.c === c).length;
function placeFix() {
  /* HQ over its desks (people hired before city offices seated their own teams): city roles move to a city with room */
  if (S.cities && S.cities.length > 1) {
    const home = homeCity(),
      hd = deskMap()[home].desks;
    let over = heads() - Object.keys(S.place || {}).reduce((a, c) => a + placedIn(c), 0) - hd;
    for (const r of CITYR) {
      if (over <= 0) break;
      let atHQ = st(r) - placedR(r);
      for (const c of S.cities) {
        if (c === home || over <= 0 || atHQ <= 0) continue;
        let room = cityDesks(c) - placedIn(c) - pendIn(c);
        while (room > 0 && atHQ > 0 && over > 0) {
          const pl = placeOf(c);
          pl[r] = (pl[r] || 0) + 1;
          room--;
          atHQ--;
          over--;
        }
      }
    }
  }
  if (!S.place) return;
  for (const c in S.place) if (!S.cities.includes(c) || c === homeCity()) delete S.place[c];
  for (const r of CITYR) {
    let over = placedR(r) - st(r);
    for (const c of Object.keys(S.place).reverse()) {
      if (over <= 0) break;
      const p = S.place[c];
      const k = Math.min(over, p[r] || 0);
      if (k) {
        p[r] -= k;
        over -= k;
      }
    }
  }
  for (const c in S.leads || {})
    if (!S.cities.includes(c) || !(S.ppl || []).some((x: any) => x.id === S.leads[c])) delete S.leads[c];
}
export function deskMap() {
  const m: any = {},
    cs = S.cities && S.cities.length ? S.cities : [S.city];
  for (const c of cs) m[c] = { c, desks: 0 };
  const home = cs[0];
  let work = 0;
  for (const b of S.b || []) {
    if (b.t !== 'hq' && WROLE()[b.t] && b.lvl > 0 && cityOf(b.i) != null) work++;
  }
  const hqD = 3 + hqL() * 3 + (flagship() ? 6 : 0) + Math.round(8 * Tower.worth(S.tower, 'desks'));
  m[home].desks = hqD + Math.min(work, Math.ceil(hqD / 2));
  for (const c of cs) if (c !== home) m[c].desks = cityDesks(c);
  return m;
}
/** How healthy a city's team is, 0..1: its people (and a city lead, who counts as one) against what its office needs. */
function cityHealth(c: any) {
  if (c === homeCity()) return 1;
  const o: any = officeOf(c);
  if (!o || !o.lvl) return 0;
  const lead = S.leads && S.leads[c] ? 1 : 0,
    boost = S.cityBoost && S.cityBoost[c] && S.cityBoost[c].until > (S.mi || 0) ? 2 : 0;
  return Math.min(1, (placedIn(c) + lead + boost) / (1 + o.lvl));
}
const seats = () => {
  if (S.phase !== 'hq' || !(S.b || []).length) return 3 + hqL() * 3;
  let n = 0;
  const m = deskMap();
  for (const k in m) n += m[k].desks;
  return n;
};
/* empty work desks: one per work building for its role, minus the people in that role (and those joining) */
function roleDesks() {
  const d: any = {},
    W = WROLE();
  for (const b of S.b || []) {
    const r = W[b.t];
    if (r && b.lvl > 0) d[r] = (d[r] || 0) + 1;
  }
  return d;
}
function deskGaps() {
  if (heads() + (S.pend || []).length >= seats()) return [];
  const d = roleDesks(),
    out = [];
  for (const r in d) {
    const have = st(r) + (S.pend || []).filter((p: any) => p.r === r).length,
      cap = ROLES[r].max ? Math.min(d[r], ROLES[r].max) : d[r],
      n = cap - have;
    if (n > 0) {
      const W = WROLE(),
        t = Object.keys(W)
          .filter((k) => W[k] === r && sum(k) > 0)
          .sort((a, b) => sum(b) - sum(a))[0];
      out.push({ r, n, t });
    }
  }
  return out.sort((a, b) => b.n - a.n);
}
/* what this business cannot run without (the kit's `must` list) and where it is missing: per city, or anywhere */
function mustGaps() {
  if (S.phase !== 'hq') return [];
  const out = [],
    cs = S.cities && S.cities.length ? S.cities : [S.city];
  for (const m of SK().must || []) {
    if (m.city) {
      for (const c of cs)
        if (!S.b.some((b: any) => b.t === m.t && cityOf(b.i) === c)) out.push({ t: m.t, city: c, why: m.why });
    } else if (!S.b.some((b: any) => b.t === m.t)) out.push({ t: m.t, city: null, why: m.why });
  }
  return out;
}
/* How many of one role the company can hire now: each hire's fee and salary must still leave six months of cash
   (or keep the company profitable), and there must be a free desk and room under the role's limit. At most five. */
export function hirePlan(r: any, state?: any) {
  if (state) bindView(state);
  if (!S || S.phase !== 'hq' || !ROLES[r] || !rOK(r)) return null;
  const free = Math.max(0, seats() - heads() - (S.pend || []).length),
    have = st(r) + (S.pend || []).filter((p: any) => p.r === r).length,
    roomR = ROLES[r].max ? Math.max(0, ROLES[r].max - have) : 99;
  const sal = Math.round(roleSal(r) * cityMul('sal') * (S.infl || 1)),
    nb0 = netBurn() + noticePayroll();
  let cash = S.cash,
    n = 0,
    rwAfter = runwayM();
  const lim = Math.min(5, free, roomR);
  for (let k = 0; k < lim; k++) {
    const fee = hireCost(r, k),
      c2 = cash - fee,
      nb = nb0 + sal * (k + 1),
      rw = cashHorizon(c2, nb, mrr(), S.loans || []).months ?? 99;
    if (rw < 6) break;
    cash = c2;
    n = k + 1;
    rwAfter = rw;
  }
  const why = !free
    ? 'every desk is taken'
    : !roomR
      ? 'you have as many as this role allows'
      : n === 0
        ? 'even one would leave less than six months of cash'
        : '';
  return { n, free, rwAfter: rwAfter >= 99 ? 99 : Math.round(rwAfter), sal, fee: hireCost(r), why };
}
function hireRunway(r: any) {
  return hiringPreview(r)?.after ?? 99;
}
function deskFeat() {
  if (S.phase !== 'hq') return {};
  const g: any = deskGaps(),
    top = g[0];
  return {
    kitMiss: mustGaps().length,
    deskFree: Math.max(0, seats() - heads() - (S.pend || []).length),
    roleGap: g.reduce((a: any, x: any) => a + x.n, 0),
    gapSal: top ? roleSal(top.r) : 0,
    hireRw: top ? Math.round(hireRunway(top.r) * 10) / 10 : 99,
  };
}
export function kitInfo(state?: any) {
  if (state) bindView(state);
  if (!S) return null;
  const k = SK();
  return {
    label: k.label,
    no: (k.no || []).map((t: any) => ({ t, n: B[t] ? B[t].n : t })),
    noR: (k.noR || []).map((r: any) => ({ r, n: ROLES[r] ? ROLES[r].n : r })),
    must: (k.must || []).map((m: any) => ({ t: m.t, n: bname(m.t), city: !!m.city, why: m.why })),
    gaps: mustGaps().map((g) => ({ t: g.t, n: bname(g.t), city: g.city, why: g.why })),
  };
}
export function seatInfo(state?: any) {
  if (state) bindView(state);
  if (!S || S.phase !== 'hq') return null;
  const m = deskMap(),
    home = homeCity();
  const cities = Object.values(m).map((x: any) => ({
    city: x.c,
    desks: x.desks,
    used:
      x.c === home
        ? heads() -
          Object.keys(S.place || {}).reduce((a, c) => a + placedIn(c), 0) +
          (S.pend || []).filter((p: any) => !p.c).length
        : placedIn(x.c) + pendIn(x.c),
  }));
  return {
    total: seats(),
    used: heads() + (S.pend || []).length,
    cities,
    gaps: deskGaps().map((x) => ({ role: x.r, roleName: rn(x.r), n: x.n, building: x.t ? bname(x.t) : '' })),
  };
}
/** HQ and every city team: desks, people by role, the city lead and how healthy the team is. */
export function cityTeams(state?: any) {
  if (state) bindView(state);
  if (!S || S.phase !== 'hq') return null;
  const si: any = seatInfo(),
    home = homeCity();
  return S.cities.map((c: any, ix: any) => {
    const x = si.cities.find((y: any) => y.city === c) || { desks: 0, used: 0 },
      o: any = officeOf(c),
      lid = S.leads && S.leads[c],
      lead = lid ? (S.ppl || []).find((p: any) => p.id === lid) : null,
      team: any = {};
    if (c === home) {
      for (const r of Object.keys(ROLES)) {
        const n = st(r) - placedR(r);
        if (n > 0) team[r] = n;
      }
    } else {
      const p = (S.place || {})[c] || {};
      for (const r in p) if (p[r] > 0) team[r] = p[r];
    }
    return {
      city: c,
      ix,
      home: c === home,
      lvl: o ? o.lvl : 0,
      desks: x.desks,
      used: x.used,
      team: Object.keys(team).map((r) => ({ r, n: rn(r), k: team[r] })),
      lead: lead ? { id: lead.id, n: lead.n, role: rn(lead.role) } : null,
      health: Math.round(cityHealth(c) * 100),
      need: c === home ? 0 : 1 + (o ? o.lvl : 0),
      roles: CITYR.filter((r) => rOK(r)),
    };
  });
}
const salCut = () =>
  (S.salCut && (S.mi || 0) < S.salCut.until ? 1 - S.salCut.p : 1) * aimWorth('pay') * bigWorth('pay');
const payroll = () =>
  Math.round(
    (Object.keys(ROLES).reduce((a, r) => a + st(r) * roleSal(r), 0) * cityMul('sal') + staffCost() + execPay()) *
      salCut() *
      (S.infl || 1),
  ) + aiCost();
/** This month's payroll line by line: the people you hired by name, everyone else on the payroll, and AI agents. The lines add up to payroll(). */
export function payrollInfo(state?: any) {
  if (state) bindView(state);
  if (!S || S.phase !== 'hq') return null;
  const k = cityMul('sal') * salCut() * (S.infl || 1),
    rows = Object.keys(ROLES)
      .filter((r) => st(r) > 0)
      .map((r) => ({ r, n: rn(r), k: st(r), amt: Math.round(st(r) * roleSal(r) * k) })),
    ai = aiCost(),
    total = payroll(),
    sn = staffN();
  if (execs())
    rows.push({
      r: 'exec',
      n: 'Leaders from outside',
      k: execs(),
      amt: Math.round(execPay() * salCut() * (S.infl || 1)),
    });
  return {
    rows,
    staff: { k: sn, amt: Math.max(0, total - ai - rows.reduce((a, x) => a + x.amt, 0)) },
    ai,
    total,
    heads: heads(),
    people: heads() + execs() + sn,
  };
}
/* somebody runs the money: a finance head on the payroll, or a CFO in the seat */
export const moneyLead = () => st('cfo') > 0 || !!cfoAtWork();
/* investors pay more for a company with a CFO: whoever sits in the seat, or the CFO hired under the older rules */
const finM = () =>
  (cfoAtWork() || (S.cfoWas && st('cfo')) ? 1.2 : 1) * (1 + 0.025 * st('fin')) * clim().fm * prioWorth('raise');
const hireCost = (r: any, extra = 0) =>
  Math.round(
    roleSal(r) *
      (S.infl || 1) *
      cityMul('sal') *
      2 *
      (1 + 0.15 * (st(r) + (S.pend || []).filter((p: any) => p.r === r).length + extra)) *
      (perk(5) ? 0.9 : 1) *
      (1 - Math.min(0.3, extra ? 0 : S.hireDisc || 0)) *
      (1 - Math.min(0.24, 0.04 * sum('acad')) * prioWorth('hire')) *
      (S.cap && S.cap.some((x: any) => x.kind === 'esop' && x.p >= 10) ? 0.9 : 1),
  );
/* Low-margin businesses charge more per sale (their direct costs are higher), so the same customers bring more gross revenue. */
const PU = () => 0.9 / (GMR() - 0.06);
const TN = (): any => TUNE[ARCH()] || { b: {}, r: {}, sal: {}, why: { b: {}, r: {} } },
  bw = (k: any) => TN().b[k] ?? 1,
  rw = (k: any) => TN().r[k] ?? 1,
  roleSal = (r: any) => Math.round(ROLES[r].sal * (TN().sal[r] ?? 1));
/* Product strength: labs, AI and the people who build the product. It used to multiply revenue per customer without limit,
   so a late-game customer paid ten times the list price and a ₹1,000 crore company had only two lakh customers. Now it splits in two:
   UP    what a stronger product earns from each customer: 2P/(P+1), so never more than twice the list price;
   RCH   reach, (P+1)/2: how many more customers the same servers, support team and marketing rupee can serve and win.
   UP x RCH = P, so revenue at full capacity is what it always was. Every rule that counts customers against a fixed number
   (support cover, capacity, cost to win a customer, team stretch) divides by reach first: UB() is customers in those base units.
   When reach rises the extra customers arrive over the next month (reachSync); when it falls, they leave. */
const PS = () =>
  1 +
  0.1 * sum('lab') * bw('lab') +
  0.14 * sum('ai') * bw('ai') +
  0.08 * (st('eng') + agE('eng')) * rw('eng') +
  0.06 * st('pm') * rw('pm');
const UP = () => {
    const p = PS();
    return (2 * p) / (p + 1);
  },
  CAMP = () => !!(S && S.b && S.b.length && S.phase !== 'garage'),
  RCH = () => (CAMP() ? (PS() + 1) / 2 : 1),
  UB = () => (S.users || 0) / RCH();
function reachSync() {
  if (!S || S.phase !== 'hq') return;
  const g = RCH();
  if (!(S.gP > 0)) {
    S.gP = g;
    return;
  }
  if (Math.abs(g - S.gP) < 1e-9) return;
  const r = g / S.gP;
  S.gP = g;
  /* customers here plus customers on their way move together with reach. A rise only adds to those on their way; a fall takes from them first,
    so someone who joins and leaves inside a month costs nothing */
  const u = S.users || 0,
    t = Math.round((u + (S.pipeU || 0)) * r);
  S.users = Math.min(u, t);
  S.pipeU = Math.max(0, t - S.users);
}
/* an effect's customer numbers are written in base units; this is what they mean for this company today */
const fxR = (fx: any) => {
  if (!fx || !fx.users) return fx;
  const g = RCH();
  return g === 1 ? fx : { ...fx, users: Math.round(fx.users * g) };
};
/* ---------- money in two currencies (sector-profile.ts) ----------
   The books are in rupees. The dollar share of revenue and of running costs is converted at this month's rate.
   Games that started abroad (country packs) keep their own currency and skip this. */
const PRF = () => SP.profileOf(S.sector, sec()?.base);
const fxRate = () => (PK ? SP.BASE_RATE : SP.rateFor(S));
const fxRev = () => (PK ? 1 : SP.revenueMul(PRF(), fxRate()));
const fxCost = () => (PK ? 1 : SP.costMul(PRF(), fxRate()));
export function moneyMix() {
  if (!S) return null;
  const p = PRF(),
    r = fxRate(),
    f = S.flags || {},
    locked = typeof f.fxLock === 'number' && (S.mi || 0) - (f.fxLockAt ?? -99) < 12;
  return {
    ...p,
    rate: r,
    locked,
    lockLeft: locked ? 12 - ((S.mi || 0) - f.fxLockAt) : 0,
    dollars: SP.dollarsOf(p, mrr(), r),
  };
}
/** The districts held against the rival are part of the company's sales (turf.ts). */
const streets = () =>
  S.turf && S.phase === 'hq' ? 1 + exposure(S.sector) * (Turf.earn(S.turf, Object.values(S.fronts || {})) - 1) : 1;
const mrrMain = () =>
  Math.round(
    S.users *
      sec().vpu *
      PU() *
      cityMul('arpu') *
      (CAMP() ? UP() : PS()) *
      priceMul() *
      (S.vpuX || 1) *
      fxRev() *
      streets(),
  );
/** One home district, in money a month: what it brings when it is yours, and what it costs when it is theirs. */
export const districtPays = () => Math.round((mrrMain() / streets()) * Turf.PAYS * exposure(S.sector));
export const districtTakes = () => Math.round((mrrMain() / streets()) * Turf.TAKES * exposure(S.sector));
const mrr = () => mrrMain() + divRev();
const arr = () => mrr() * 12;
const grossCapacity = () =>
  Math.round(
    (5000 + sum('farm') * 8000 * bw('farm') + sum('wh') * 5000 * bw('wh')) *
      (1 + 0.06 * Tower.worth(S.tower, 'line')) *
      RCH(),
  );
function assignedCapacity() {
  if (!S.sharedUnit || S.phase !== 'hq') return 0;
  const unit = divById(S.sharedUnit.id);
  if (!unit || unit.users >= divCap(unit)) return 0;
  // Never evict a customer or take more than the founder allocated.
  return Math.max(0, Math.min(S.sharedUnit.slots, Math.floor(grossCapacity() - S.users)));
}
const cap = () => grossCapacity() - assignedCapacity();
export function capacityPlan() {
  const gross = grossCapacity(),
    held = assignedCapacity();
  const target = S.sharedUnit && divById(S.sharedUnit.id);
  return {
    gross,
    held,
    free: Math.max(0, Math.floor(gross - S.users) - held),
    target: target?.name,
    limit: target ? S.sharedUnit.slots : 0,
    options: [10, 20].map((p) => ({ p, slots: Math.floor((gross * p) / 100) })),
  };
}
function shareCapacity(a: any) {
  if (S.phase !== 'hq') return 'not now';
  if (a.p === 0) {
    delete S.sharedUnit;
    return;
  }
  const d = divById(a.id);
  const opt = capacityPlan().options.find((o) => o.p === a.p);
  if (!d || !opt || d.users >= divCap(d) || opt.slots > grossCapacity() - S.users) return 'not enough spare capacity';
  S.sharedUnit = { id: d.id, slots: opt.slots };
  log('Reserved ' + fmt(opt.slots) + ' customer slots for ' + d.name + '.');
}

/** New customers each garage teammate (the co-founder included) brings in every month. */
const GARAGE_TEAM_NU = 14;
/** What saying yes to the co-founder brings, from the card's own numbers: the co-founder card shows it beside what she costs. */
export function partnerBrings() {
  const c = G.find((x: any) => x.id === 'cofounder'),
    f = (c && c.c[0].fx) || {},
    solo = (c && c.c[1].fx) || {};
  return {
    users: GARAGE_TEAM_NU * (f.team || 1),
    morale: f.morale || 0,
    hype: f.hype || 0,
    soloMorale: solo.morale || 0,
  };
}
const garagePay = (team: number) => Math.round(team * 120000 * cityMul('sal') * salCut());
const salG = () => garagePay(S.team),
  opsG = () =>
    Math.round((90000 + sec().extra) * cityMul('ops') * (S.opsAdj || 1) * fxCost() * costMul(S.tradeHits, S.mi || 0));
const burn = () => salG() + opsG() + lev().budget + cogs(mrr());
const baseCost = (t: any, l: any) => B[t].base * 2.3 ** (l - 1);
const cost = (t: any, l: any) => Math.round(baseCost(t, l) * (S?.infl || 1));
/* Pacing. New games get S.pace>1: big actions take real time and players come back later.
   Old saves and tests keep pace 1. */
export const PACE = () => S.pace || 1;
/* Daily months: the first 6 months are free (get hooked first), then 3 game months unlock per real
   day (India time), saved up to 21 so a missed day doesn't hurt but nobody finishes in one night.
   Games without S.al (older saves, tests, simulations) are unlimited. */
/* Months refill through the day: one every three hours, saved up to ten. Nobody waits a whole day, and a
   player who drops in morning, lunch and evening gets about eight. (Was five at midnight, saved up to 35.)
   day: months per day, for the explainer. Old saves keep what they had banked. */
const AL = { freeMi: 5, every: 3 * 3600e3, max: 10, day: 8 };
const alDay = (now: any) => Math.floor(((now || 0) + 19800000) / 864e5);
function alRefill(now: any) {
  const a: any = S.al;
  if (!a || !now) return;
  a.d = alDay(now);
  if (a.t == null) {
    a.t = now;
    return;
  }
  if (a.b >= AL.max) {
    a.t = now;
    return;
  }
  const n = Math.floor((now - a.t) / AL.every);
  if (n > 0) {
    a.b = Math.min(AL.max, a.b + n);
    a.t = a.b >= AL.max ? now : a.t + n * AL.every;
  }
}
/** Bonus months for doing something useful between months (the daily founder case). They may go past the bank's limit. */
export function grantMonths(state: GameState, n: number, why: string, now: number) {
  bind(clone(state));
  if (S.al) {
    alRefill(now);
    S.al.b += Math.max(0, Math.min(3, Math.floor(n) || 0));
    log(why, 'good');
    emit({ t: 'months', n });
  }
  return finish(now);
}
/* The daily month limit is gone (Dec 2026): play as many months as you like. S.al stays on live games only as a marker. */
const alOk = () => true;
function alUse__() {
  if (S.al && (S.mi || 0) > 8 && rng() < 0.08) liveAdd(1 + rng() * 2);
}
/* Real-time decisions (lib/engine/live.ts): a moment with a real deadline in hours. Answer before it, or the
   last option happens. One open at a time; they arrive when the months run out, and now and then in play. */

function liveAdd__(hours?: any) {
  if (!S.clim || !['garage', 'hq'].includes(S.phase) || !NOWRT) return;
  if ((S.inbox || []).some((m: any) => m.rt && !m.res)) return;
  const ctx = {
    co: S.co,
    mrr: mrr(),
    users: S.users,
    reach: RCH(),
    cash: S.cash,
    hype: S.hype,
    morale: S.morale,
    rival: (S.rival && S.rival.n) || 'a rival',
    staff: S.phase === 'hq' ? staffN() : S.team || 0,
    hq: S.phase === 'hq',
    money: (n: any) => money(n),
    cust: goods() ? 'retail chain' : 'business customer',
    mentor: 'Your mentor',
    rng,
  };
  const kinds = LIVE_KINDS.filter((k) => k !== S.liveLast).sort(() => rng() - 0.5);
  for (const k of kinds) {
    const m = LIVEDEC[k](ctx);
    if (!m) continue;
    S.liveLast = k;
    const c = m.c.map((ch) =>
      ch.r
        ? {
            l: ch.l,
            t: ch.t,
            odds: ch.r[0].w / (ch.r[0].w + ch.r[1].w),
            win: { fx: ch.r[0].fx, t: ch.r[0].t, ...(ch.r[0].owe ? { owe: ch.r[0].owe } : {}) },
            lose: { fx: ch.r[1].fx, t: ch.r[1].t },
          }
        : ch,
    );
    const rt = NOWRT + Math.round((hours || 2 + rng() * 4) * 3600e3);
    return inboxAdd({ title: m.title, from: m.from, text: m.d, c, rt, def: c.length - 1, live: k });
  }
}
/* One shared event a week for every founder; your brand; how close the next milestone is. */
/* Live events (calendar.ts): real moments on the real calendar for every founder in the country. Each company
   gets one decision per event, the first time it plays while the event is on. */
const calDate = (now: any) => new Date((now || 0) + 19800000);
function calStep(now: any) {
  if (!S.clim || !now || (S.phase !== 'garage' && S.phase !== 'hq') || (S.mi || 0) < 2) return;
  const L = calOn(calDate(now), CTRY);
  if (!L) return;
  const key = L.ev.id + L.y,
    seen = (S.calSeen = S.calSeen || []);
  if (seen.includes(key)) return;
  seen.push(key);
  if (seen.length > 30) seen.shift();
  const e = L.ev.make({ co: S.co, rival: (S.rival && S.rival.n) || '', mrr: Math.max(0, mrr()), money });
  inboxAdd({ ...e, from: `${L.ev.icon} Live now`, cal: key, exp: (S.mi || 0) + 2 });
  log(`Live now: ${L.ev.n}.`);
}
export function calInfo(now: any) {
  if (!S) return null;
  const L = calOn(calDate(now), CTRY);
  if (!L) return null;
  const m = (S.inbox || []).find((x: any) => x.cal === L.ev.id + L.y);
  return { id: L.ev.id, n: L.ev.n, icon: L.ev.icon, left: L.left, msg: m ? { id: m.id, done: !!m.res } : null };
}
function worldStep(now: any) {
  if (!S.clim || !now || (S.phase !== 'garage' && S.phase !== 'hq') || (S.mi || 0) < 2) return;
  const wk = weekOfDay(alDay(now));
  if (S.wev === wk) return;
  S.wev = wk;
  const w = worldOfWeek(wk),
    e = w.make({
      co: S.co,
      rival: (S.rival && S.rival.n) || '',
      campus: S.phase === 'hq',
      users: S.users,
      /* a garage is you, a co-founder perhaps, and sometimes a first hire: a message must not lose people you never had */
      small: S.phase === 'garage',
      mate: foundingEmployee()?.n || (S.flags?.priya === 'cofounder' && !S.cofLeft ? castName(S, 'priya') : ''),
    });
  inboxAdd({ ...e, from: 'Every founder this week', world: wk, wid: w.id, exp: (S.mi || 0) + 2 });
  log(`This week on Runway: ${w.n}.`);
}
export function worldInfo(now: number) {
  const wk = weekOfDay(alDay(now)),
    w = worldOfWeek(wk),
    m = S && (S.inbox || []).find((x: any) => x.world === wk);
  const next = new Date((wk * 7 - 3 + 7) * 864e5 - 19800000);
  return {
    wk,
    id: w.id,
    n: w.n,
    title: w.make({ co: (S && S.co) || 'your company', rival: '' }).title,
    pick: m && m.res ? m.pick : null,
    mid: m && !m.res ? m.id : null,
    ends: next.getTime(),
  };
}
const BRAND_C = ['#e4572e', '#2e86de', '#20bf6b', '#8854d0', '#f7b731', '#eb3b5a', '#0fb9b1', '#4b6584'],
  BRAND_E = ['●', '▲', '■', '◆', '★', '✚'];
function brandOf(s: any) {
  const b = s.brand || {},
    company = String(s.co || '');
  const h = hash(`${s.name}|${s.co}|brand|${company}`);
  const c = Number.isInteger(b.c) && BRAND_C[b.c] ? b.c : h % BRAND_C.length;
  const e = Number.isInteger(b.e) && BRAND_E[b.e] ? b.e : (h >>> 3) % BRAND_E.length;
  const mark = BRAND_E[e];
  return { c, e, color: BRAND_C[c], mark, sign: [mark, company.trim() || 'HQ'].filter(Boolean).join(' ') };
}
export function brandInfo(state?: any) {
  const s = state || S;
  return { ...brandOf(s), colors: BRAND_C, marks: BRAND_E };
}
export function milestoneInfo() {
  if (!S || (S.phase !== 'garage' && S.phase !== 'hq')) return null;
  const g: any = GOALS[S.goal];
  if (!g) return null;
  let at = goalAt(g),
    cur = mrr();
  /* the campus needs revenue and a finished setup checklist: say both, so 'Ready' never hides missing filings */
  if (S.phase === 'garage') {
    const u = GOALS[0].at,
      need = unlockNeeds(),
      fl = need.length,
      ok = cur >= u;
    return {
      n: 'Campus',
      d:
        ok && fl
          ? `Revenue is there. Finish ${fl} filing${fl === 1 ? '' : 's'} in the Playbook (${need.map((id: any) => RG(id).name).join(', ')}) to move into your campus.`
          : `Reach ${money(u * 12)} a year in revenue to move out of the garage into your own campus${fl ? `, and finish ${fl} filing${fl === 1 ? '' : 's'} in the Playbook` : ''}.`,
      pct: Math.max(0, Math.min(ok && fl ? 99 : 100, Math.round((100 * cur) / Math.max(1, u)))),
      left: Math.max(0, u - cur),
      filings: fl,
    };
  }
  return {
    n: g.n,
    d:
      g.hq && hqL() < g.hq && cur >= at
        ? `Revenue is there. Now upgrade HQ to level ${g.hq} (yours is ${hqL()}) for the ${g.n}.`
        : `Monthly revenue needed for the ${g.n}${g.hq ? `, with HQ level ${g.hq}` : ''}.`,
    pct: Math.max(0, Math.min(g.hq && hqL() < g.hq ? 99 : 100, Math.round((100 * cur) / Math.max(1, at)))),
    left: Math.max(0, at - cur),
    hq: g.hq && hqL() < g.hq ? g.hq : 0,
    wait: g.ipo ? 0 : raiseWait(),
  };
}
function djWindow(now: any) {
  return Math.floor((now || 0) / AL.every);
}
/* Stories you care about (inspired by TikTok's For You): how long you spend on each kind of story, against
   how long it takes to read, tells the brain which kinds you enjoy. Only the time is used; nothing else. */
function storyRead(e: any, rt: any) {
  rt = +rt;
  if (!S.clim || QUIET || !(rt > 0) || rt > 600000) return;
  try {
    const k = evKind(e) || 'other';
    let ti = e.title;
    if (typeof ti === 'function') ti = ti(sec());
    const chars =
        String(ti || '').length +
        (typeof e.text === 'string' ? e.text.length : 0) +
        (e.c || []).reduce((a: any, c: any) => a + String(c.l || '').length, 0),
      need = chars * 25 + 1500,
      read = Math.max(0, Math.min(1.5, rt / need));
    const G = (S.eng = S.eng || {}),
      g: any = G[k] || { v: 0.7, n: 0 };
    G[k] = { v: Math.round((g.n ? g.v * 0.7 + read * 0.3 : read) * 1000) / 1000, n: g.n + 1 };
  } catch (x) {}
}
function storyW(e: any) {
  const G = S.eng;
  if (!G) return 1;
  return B2.storyWeight(evKind(e) || 'other', G);
}
export function storiesInfo(state?: any) {
  if (state) bindView(state);
  if (!S || !S.eng) return null;
  const N: any = {
    money: 'money troubles',
    support: 'customer problems',
    outage: 'outages',
    security: 'security scares',
    reg: 'rules and regulators',
    rival: 'rivals',
    people: 'team drama',
    media: 'press and fame',
    other: 'everything else',
  };
  const xs = Object.entries(S.eng)
    .filter(([, g]: any) => g.n >= 3)
    .sort((a: any, b: any) => b[1].v - a[1].v);
  if (xs.length < 2) return null;
  return {
    likes: xs.slice(0, 2).map(([k]) => N[k] || k),
    skims: xs
      .slice(-1)
      .filter(([, g]: any) => g.v < 0.5)
      .map(([k]) => N[k] || k),
  };
}
export function skillsInfo(state?: any) {
  if (state) bindView(state);
  if (!S) return null;
  const sk = S.skl || {},
    x: any = skExt(sk),
    lab = (v: any) => (v >= 70 ? 'Strong' : v >= 55 ? 'Solid' : v >= 40 ? 'Getting there' : 'Needs work');
  return {
    areas: AREAS.map((a) => {
      const s = sk[a.k];
      return {
        k: a.k,
        n: a.n,
        d: a.d,
        v: s ? Math.round(s.v) : null,
        seen: s ? s.n : 0,
        label: s && s.n >= 3 ? lab(s.v) : 'Not enough yet',
      };
    }),
    weak: x.weak,
    strong: x.strong,
    weakN: x.weak ? AREAS.find((a) => a.k === x.weak)!.n : '',
    strongN: x.strong ? AREAS.find((a) => a.k === x.strong)!.n : '',
  };
}
/* Preparing for what the year-end card warns about (see waitwork.ts). The between-months mini-games that used to live above this were switched off with the month limit and have been removed. */
function wwFx(fx: any, why: any) {
  if (!fx) return;
  const o: any = {};
  for (const [k, v] of Object.entries(fx) as any) {
    if (!v) continue;
    if (k === 'cashF') o.cash = (o.cash || 0) + Math.round(Math.max(20000, burn() || 0) * v);
    else if (k === 'cashM') o.cash = (o.cash || 0) + Math.round(Math.max(0, mrr() || 0) * v);
    else o[k] = v;
  }
  if (Object.keys(o).length) ap(o, why);
}
function wwCost(c: any) {
  const o: any = {};
  if (c.cashF) o.cash = Math.round(Math.max(20000, burn() || 0) * c.cashF);
  if (c.morale) o.morale = c.morale;
  return o;
}
function prepNow() {
  const h = S.hook;
  if (!h) return null;
  /* saves from before the hook kept its kind */ if (!h.ev && h.kind === 'threat') {
    const k = Object.keys(HOOK_T).find((k) => String(h.t || '').includes(HOOK_T[k]));
    if (k) h.ev = k;
  }
  if (!h.ev || !WW.PREP[h.ev]) return null;
  return h;
}
function prepStep() {
  const p = S.prep;
  if (p && !p.used && (S.mi || 0) > p.at + 1) {
    S.prep = null;
  }
}
function wwAct(a: any, now: any) {
  if (a.type === 'prep') {
    const h = prepNow();
    if (!h) return 'nothing to prepare';
    if (S.prep && S.prep.at === h.at) return toast('You have already prepared for this.') || 'done';
    const pk = String(a.id || a.k || '');
    if (pk === 'none') {
      S.prep = { at: h.at, ev: h.ev, kind: h.kind, k: 'none', l: '', boost: 0, dodge: 0 };
      return;
    }
    const o: any = WW.PREP[h.ev].opts.find((x) => x.id === pk);
    if (!o) return 'bad choice';
    ap(wwCost(o.cost), `Preparing: ${o.l}`);
    S.prep = { at: h.at, ev: h.ev, kind: h.kind, k: o.id, l: o.l, boost: o.boost, dodge: o.dodge };
    hbNudge('gamble', 0, 0.1);
    log(`Prepared: ${o.l.toLowerCase()}.`, 'good');
    emit({ t: 'toast', m: `Prepared: ${o.l.toLowerCase()}.` });
    return;
  }
  return 'unknown';
}
/** The year in review: shown when a financial year closes on the campus. A natural place to stop for the day, with the
 *  year's numbers, how they compare with the year before, and a warning (or good news) for the year ahead to get ready for. */
function yearEndCard(fyName: any, fy: any, closing?: any) {
  if (!S.clim || S.phase !== 'hq' || (fy.months || 0) < 3) return;
  const f = S.fin,
    names = Object.keys(f.fys),
    pi = names.indexOf(fyName),
    pv = pi > 0 ? f.fys[names[pi - 1]] : null;
  /* the month that closes the year is not on the list yet: without it, March could never be the best month */
  const ms = [...(f.months || []).filter((m: any) => m.fy === fyName), ...(closing ? [closing] : [])],
    best = ms.reduce((b: any, m: any) => (!b || m.rev > b.rev ? m : b), null),
    u0 = ms.length ? ms[0].users : S.users;
  S.hook = null;
  plantHook();
  const h = prepNow(),
    P = h ? WW.PREP[h.ev] : null;
  const m: any = {
    k: 'yearend',
    fy: fyName,
    months: fy.months,
    rev: Math.round(fy.rev),
    pbt: Math.round(fy.pbt),
    tax: Math.round(fy.tax || 0),
    cash: Math.round(S.cash),
    users: Math.round(S.users),
    users0: Math.round(u0),
    heads: heads() + staffN(),
    prev:
      pv && pv.months >= 3
        ? { rev: Math.round((pv.rev / pv.months) * 12), pbt: Math.round((pv.pbt / pv.months) * 12) }
        : null,
    best: best ? { m: best.m, rev: Math.round(best.rev) } : null,
    runway: (() => {
      try {
        return runwayM();
      } catch (e) {
        return 99;
      }
    })(),
    hook: S.hook
      ? {
          kind: S.hook.kind,
          t: S.hook.t,
          q: P ? P.q : '',
          opts: P
            ? [
                ...P.opts.map((o) => ({ id: o.id, l: o.l, d: o.d, cost: wwCost(o.cost) })),
                { ...WW.PREP_NONE, cost: {} },
              ]
            : [],
        }
      : null,
  };
  if (!M) setM(m);
  else (S.sceneQ = S.sceneQ || []).push(m);
}
/* The business chain and AI agents (lib/engine/chain.ts): who this kind of company depends on, and who does the work. */
function chStages() {
  return S && S.clim && (S.phase === 'hq' || (S.phase === 'garage' && (S.mi || 0) >= 2))
    ? CH.chainFor(S.sector, baseOf(S.sector))
    : null;
}
/** What a supplier's character is drawn from: the same for the whole game, and known to the page as well as the server.
    It was the seed, which the page never gets (publicState) and which moves with every draw, so the answers on screen were
    not the server's and a supplier became somebody else during the contract. */
export const supplierKey = (s: GameState): string => s.climKey || `${s.name}|${s.co}`;
function chFx() {
  const L = chStages(),
    C = S.chain || {};
  let m = 0,
    g = 0;
  if (L)
    for (const st of L) {
      const c = C[st.id];
      if (c && c.o != null) {
        const t = CH.truth(st, c.o, supplierKey(S));
        m += t.m + (c.dm || 0) - (c.bk ? CH.BACKUP_M : 0);
        g += t.g;
      }
    }
  S.chx = {
    m: Math.max(-0.08, Math.min(0.08, Math.round(m * 1000) / 1000)),
    g: Math.max(0.8, Math.min(1.35, Math.round((1 + g) * 100) / 100)),
  };
}
const chBase = () => Math.max(50000, Math.round((burn() || 0) * 0.5));
const chLk = (st: any, c: any) => (c.lk != null ? c.lk : CH.truth(st, c.o, supplierKey(S)).lock);
function chLock(st: any, c: any) {
  if (!c || c.o == null || c.out) return 0;
  return Math.max(0, chLk(st, c) - ((S.mi || 0) - c.at));
}
function chainAct(a: any) {
  const L = chStages();
  if (!L) return 'not now';
  const st = L.find((x) => x.id === a.id);
  if (!st) return 'bad stage';
  const C = S.chain || (S.chain = {}),
    c = C[st.id] || (C[st.id] = { o: null, at: 0, asked: {}, n: 0, fails: 0 });
  if (a.type === 'chainBackup') {
    if (c.o == null) return 'sign someone first';
    c.bk = c.bk ? 0 : 1;
    chFx();
    log(
      c.bk
        ? `${st.t}: you are keeping a second partner warm. It costs a little margin every month.`
        : `${st.t}: you dropped the backup partner.`,
    );
    return;
  }
  const i = int(a.i, 0, 2);
  if (i == null) return 'bad choice';
  if (a.type === 'chainAsk') {
    const q = int(a.k, 0, CH.QUESTIONS.length - 1);
    if (q == null) return 'bad question';
    if (c.asked[`${i}${q}`]) return;
    if (c.n >= CH.ASK_MAX) return toast('You have used your questions for this stage. Time to decide.') || 'done';
    c.asked[`${i}${q}`] = 1;
    c.n++;
    hbNudge('curious', 1, 0.1);
    return;
  }
  if (c.o === i) return 'done';
  const D = CH.DEALS[int(a.k, 0, CH.DEALS.length - 1) ?? 0],
    t = CH.truth(st, i, supplierKey(S)),
    brk = c.o != null && chLock(st, c) > 0 ? Math.round(chBase() * 0.5) : 0,
    cost = Math.round(chBase() * t.setup) + brk;
  // refused for money, like every other action that costs money: 'cash'
  if (S.cash < cost) return toast(`You need ${money(cost)} to sign this.`) || 'cash';
  const was = c.o != null ? CH.truth(st, c.o, supplierKey(S)).n : '';
  if (cost) S.cash -= OUT(cost, 'event', `${st.t}: signed ${t.n}${brk ? ' (and broke the old contract)' : ''}`);
  c.o = i;
  c.at = S.mi || 0;
  c.out = 0;
  c.ren = 0;
  c.dm = D.dm;
  c.lk = D.lock != null ? D.lock : t.lock + D.add;
  chFx();
  log(
    `${st.t}: you chose ${chQ(t.n)}${was ? `, replacing ${chQ(was)}` : ''} (${D.n.toLowerCase()}).${cost ? ` Cost: ${money(cost)}.` : ''}`,
    'good',
  );
  emit({ t: 'toast', m: `${st.t}: you chose ${chQ(t.n)}.` });
}
/** Once a month: an unreliable partner lets you down sooner or later (and the game says which choice it was), contracts
 *  come up for renewal, and each kind of business has a story of its own. In the garage there are no pop-ups: a failure
 *  simply costs customers, with the reason in the feed. */
function chainStep() {
  const L = chStages();
  if (!L) return;
  /* a contract signed under the older draw is brought to what the screen says */
  if (S.chx) chFx();
  const C = S.chain || {},
    mi = S.mi || 0,
    hq = S.phase === 'hq',
    busy = !!(S.pendingEv || M);
  if (mi - (S.chFailAt ?? -9) >= 5)
    for (let k = 0; k < L.length; k++) {
      const st = L[k],
        c = C[st.id];
      if (!c || c.o == null || mi - c.at < 2) continue;
      const t = CH.truth(st, c.o, supplierKey(S));
      if ((hh('chf', mi * 31 + k * 7 + (S.seed % 997)) % 1000) / 1000 >= (1 - t.r) * 0.08) continue;
      c.fails = (c.fails || 0) + 1;
      S.chFailAt = mi;
      const Bad = st.bad.charAt(0).toUpperCase() + st.bad.slice(1);
      if (c.bk) {
        const fee = Math.max(5000, Math.round(mrr() * 0.03));
        S.cash -= OUT(Math.min(fee, Math.max(0, S.cash)), 'event', `${st.t}: backup partner stepped in`);
        c.saved = (c.saved || 0) + 1;
        log(
          `${st.t}: your partner (${chQ(t.n)}) let you down (${st.bad}). Your backup partner covered it for ${money(fee)}. Customers never noticed.`,
          'good',
        );
        toast(`${st.t}: your backup partner covered a failure.`);
        return;
      }
      if (!hq || busy) {
        S.users = Math.max(0, Math.round(S.users * 0.985));
        log(`${st.t}: your partner (${chQ(t.n)}) let you down. ${Bad}. You lost about 1.5% of your customers.`, 'bad');
        toast(`${st.t}: your partner let you down.`);
        return;
      }
      const fix = Math.max(20000, Math.round(mrr() * 0.08)),
        asked = c.asked[`${c.o}1`],
        ago = mi - c.at;
      S.pendingEv = {
        title: `${st.t}: your partner let you down`,
        why: `Why now: you chose ${chQ(t.n)} for ${st.t.toLowerCase()}, and they are right about ${Math.round(t.r * 100)} months in 100.`,
        text: `${Bad}. You chose ${chQ(t.n)} ${ago} month${ago === 1 ? '' : 's'} ago${asked ? ', knowing they sometimes slip' : ', without asking how often they let customers down'}.${c.fails > 1 ? ` This is the ${c.fails === 2 ? 'second' : 'third or more'} time.` : ''}`,
        c: [
          {
            l: `Pay somebody else to finish the job (${money(fix)})`,
            fx: { cash: -fix },
            t: 'Expensive, but customers barely notice.',
          },
          {
            l: 'Absorb it and apologise to customers',
            fx: { usersPct: -1.5, morale: -2 },
            t: 'Some customers leave. The team spends the week saying sorry.',
          },
          {
            l: 'Tell them you are looking elsewhere',
            fx: { usersPct: -1 },
            x: 'chout:' + st.id,
            t: 'They promise to do better. You are now free to sign someone else without a penalty.',
          },
        ],
        learn:
          'A cheap or fast partner is only cheap if they deliver. Founders ask for references, keep a second option warm, and avoid long contracts with anyone unproven.',
      };
      return;
    }
  if (!hq || busy) return;
  /* a contract that has run its course: the partner wants better terms */
  for (const st of L) {
    const c = C[st.id];
    if (!c || c.o == null || c.ren || c.out) continue;
    const lk = chLk(st, c);
    if (lk < 6 || mi - c.at < Math.max(12, lk)) continue;
    c.ren = 1;
    const t = CH.truth(st, c.o, supplierKey(S));
    S.pendingEv = {
      title: `${st.t}: time to renew`,
      why: `Why now: the contract you signed ${mi - c.at} months ago has run out.`,
      text: `Your contract for ${chQ(t.n)} has run its course. To renew, they want a higher price${c.fails || 0 ? `, even though they let you down ${c.fails === 1 ? 'once' : 'more than once'}` : ''}.`,
      c: [
        {
          l: 'Accept the higher price',
          fx: {},
          x: 'chdm:' + st.id,
          t: 'Simple, and it costs you half a point of margin every month from now on.',
        },
        {
          l: 'Offer another year in exchange for the old price',
          fx: {},
          x: 'chlk:' + st.id,
          t: 'They take the certainty. You are tied in for twelve more months.',
        },
        {
          l: 'Let the contract end and look around',
          fx: { usersPct: -1 },
          x: 'chout:' + st.id,
          t: 'A bumpy few weeks. You can now sign anyone without a penalty.',
        },
      ],
      learn:
        'Renewal is when a supplier has the most power, because switching costs you time. Founders start talking to alternatives a few months before a contract ends.',
    };
    return;
  }
  /* this kind of business has a story of its own, once */
  if (!S.chStory && mi >= 10) {
    const key = CH.chainKey(S.sector, baseOf(S.sector)),
      sy = key ? CH.STORIES[key] : null,
      c = sy ? C[sy[0]] : null;
    if (sy && c && c.o != null && mi - c.at >= 4 && (hh('chs', mi * 13 + (S.seed % 983)) % 1000) / 1000 < 0.15) {
      S.chStory = 1;
      S.chFailAt = mi;
      S.pendingEv = {
        title: sy[1],
        why: `Why now: this comes with running a business like yours (${String(sec().name).toLowerCase()}).`,
        text: sy[2],
        c: sy[3].map((x) => ({ l: x[0], fx: { ...x[1] }, t: x[2] })),
      };
      return;
    }
  }
  const A = S.agents || {};
  if ((A.sup || 0) > 0 && !S.aiBack) {
    const q = CH.aiQuality(S.sector, baseOf(S.sector), sec().grp, 'sup');
    if (q < 0.8 && (hh('aif', mi * 17 + (S.seed % 991)) % 1000) / 1000 < 0.07) {
      S.chFailAt = mi;
      const fix = Math.max(20000, Math.round(mrr() * 0.08));
      S.pendingEv = {
        title: 'An AI agent gave a customer the wrong answer',
        why: 'Why now: you replaced support people with AI agents in a business where they fit poorly.',
        text: `A support agent confidently told a customer something false, and they acted on it. In ${String(sec().name).toLowerCase()}, a wrong answer has real consequences. Agents now handle the work of ${A.sup} ${A.sup === 1 ? 'person' : 'people'} you let go.`,
        c: [
          {
            l: `Refund them and review every agent reply for a month (${money(fix)})`,
            fx: { cash: -fix, hype: 1 },
            t: 'Slow and costly. The story ends there.',
          },
          {
            l: 'Apologise and move on',
            fx: { usersPct: -2, hype: -4 },
            t: 'They post the screenshots. Others share their own.',
          },
          {
            l: 'Put a person back in charge of anything risky',
            fx: { cash: -Math.round(roleSal('sup') * 2) },
            x: 'aiback',
            t: 'You hire one person back to check the agents. Mistakes drop sharply.',
          },
        ],
        learn:
          'AI agents are cheap and tireless, and sometimes confidently wrong. Companies that do this well keep a person responsible for anything touching money, health or safety.',
      };
    }
  }
}
/* a chain choice is named like a plan ("Through farmer groups", "Two banks, split"), not a company, so sentences quote it */
const chQ = (n: string) => `“${n}”`;
const agE = (r: any) => {
  const A = S.agents,
    T = S.aiTools;
  if (!A && !T && !deployed(r)) return 0;
  const q = CH.aiQuality(S.sector, baseOf(S.sector), sec().grp, r);
  return (((A && A[r]) || 0) + Number(deployed(r))) * q + (T && T[r] ? st(r) * 0.2 : 0);
};
const aiCost = () => {
  const A = S.agents,
    T = S.aiTools;
  if (!A && !T && !S.campus) return 0;
  let c = 0;
  for (const r of CH.AI_ROLES)
    c += (((A && A[r]) || 0) + Number(deployed(r))) * roleSal(r) * 0.15 + (T && T[r] ? st(r) * roleSal(r) * 0.06 : 0);
  return Math.round(c * cityMul('sal'));
};
function aiAct(a: any) {
  if (!S.clim || S.phase !== 'hq') return 'not now';
  const r = String(a.r || '');
  if (!(CH.AI_ROLES as readonly string[]).includes(r)) return 'bad team';
  const v = int(a.v, 1, 2),
    q = CH.aiQuality(S.sector, baseOf(S.sector), sec().grp, r);
  if (v === 1) {
    const n = Math.floor(st(r) / 2);
    if (n < 1) return toast('You need at least two people in the team to replace half of it.') || 'too few';
    for (let k = 0; k < n; k++) removeStaff(r);
    const sev = 2 * n * roleSal(r);
    S.cash -= OUT(Math.min(sev, Math.max(0, S.cash)), 'salary', `Severance: ${rn(r)} roles taken over by AI agents`);
    mood(-Math.min(14, 5 + 2 * n), 'Roles replaced by AI agents');
    hbNudge('automate', 1, 0.4);
    hbNudge('care', 0, 0.2);
    (S.agents = S.agents || {})[r] = (S.agents[r] || 0) + n;
    if (r === 'sup') S.aiSup = (S.aiSup || 0) + Math.round(n * 4000 * q);
    log(
      `${n} ${n === 1 ? 'person' : 'people'} in ${rn(r)} let go; AI agents took over their work. Severance: ${money(sev)}. The rest of the team is watching how you handle it.`,
      'bad',
    );
    emit({ t: 'toast', m: `AI agents now do the work of ${n} ${n === 1 ? 'person' : 'people'}.` });
    return;
  }
  if (v === 2) {
    if (S.aiTools && S.aiTools[r]) return 'done';
    if (st(r) < 1) return toast('There is nobody in this team yet.') || 'too few';
    const cost = Math.round(st(r) * roleSal(r));
    if (S.cash < cost) return toast(`Training costs ${money(cost)}.`) || 'cash';
    S.cash -= OUT(cost, 'event', `Training ${rn(r)} to work with AI tools`);
    (S.aiTools = S.aiTools || {})[r] = 1;
    mood(2, 'Training on AI tools');
    hbNudge('automate', 0.4, 0.2);
    hbNudge('care', 1, 0.15);
    if (r === 'sup') S.aiSup = (S.aiSup || 0) + Math.round(st(r) * 1000 * q);
    log(`${rn(r)}: everyone trained to work with AI tools. Nobody left, and each person now gets more done.`, 'good');
    emit({ t: 'toast', m: `${rn(r)} now work with AI tools.` });
    return;
  }
  return 'bad choice';
}
export function chainInfo(state: GameState) {
  if (state && state !== S) bindView(state);
  const L = chStages();
  if (!L) return null;
  const C = S.chain || {},
    base = chBase();
  const stages = L.map((st) => {
    const c = C[st.id] || { o: null, asked: {}, n: 0, fails: 0 };
    return {
      id: st.id,
      t: st.t,
      q: st.q,
      signed: c.o,
      since: c.o != null ? (S.mi || 0) - c.at : 0,
      lock: chLock(st, c),
      left: Math.max(0, CH.ASK_MAX - (c.n || 0)),
      fails: c.fails || 0,
      bk: !!c.bk,
      saved: c.saved || 0,
      brk: c.o != null && chLock(st, c) > 0 ? Math.round(base * 0.5) : 0,
      o: st.o.map((o, i) => {
        const t = CH.truth(st, i, supplierKey(S)),
          known: any = {};
        CH.QUESTIONS.forEach((_, q) => {
          if (c.asked[`${i}${q}`]) known[q] = CH.answer(t, q);
        });
        return {
          n: t.n,
          d: t.d,
          cost: Math.round(base * t.setup),
          known,
          real:
            c.o === i
              ? { m: Math.round((t.m + (c.dm || 0) - (c.bk ? CH.BACKUP_M : 0)) * 1000) / 10, g: Math.round(t.g * 100) }
              : null,
        };
      }),
    };
  });
  const ai = CH.AI_ROLES.filter((r) => ROLES[r]).map((r) => {
    const q = CH.aiQuality(S.sector, baseOf(S.sector), sec().grp, r),
      n = Math.floor(st(r) / 2);
    return {
      r,
      n: rn(r),
      people: st(r),
      agents: (S.agents && S.agents[r]) || 0,
      tools: !!(S.aiTools && S.aiTools[r]),
      fit: q >= 0.95 ? 'good' : q >= 0.78 ? 'fair' : 'poor',
      why: CH.AI_WHY[r],
      half: n,
      sev: 2 * n * roleSal(r),
      save: Math.round(n * roleSal(r) * 0.85 * cityMul('sal')),
      train: Math.round(st(r) * roleSal(r)),
    };
  });
  return {
    sector: sec().name,
    phase: S.phase,
    deals: CH.DEALS.map((d) => ({ n: d.n, d: d.d })),
    stages,
    qs: CH.QUESTIONS,
    fx: S.chx || { m: 0, g: 1 },
    done: stages.filter((x) => x.signed != null).length,
    ai,
    aiCost: aiCost(),
  };
}
function liveStep(now: any) {
  (S.inbox || []).forEach((m: any) => {
    if (!m.rt || !m.c || m.res) return;
    /* you answered: the other side replies a little later, as in real life */ if (m.ans != null) {
      if (now >= m.wait) {
        msgResolve(m, m.ans, false);
        m.unread = 1;
        log(`${m.from || 'They'} replied: ${m.title}`);
      }
      return;
    }
    if (now >= m.rt) msgResolve(m, m.def != null ? m.def : m.c.length - 1, true);
  });
}
/* When the months run out, the brain sets up next month: something real is coming (a strength paying off or a
   pressure about to bite), so the player has a reason to come back, and it does happen when they do. */
const HOOK_T: any = {
  money: 'money gets tight: a supplier or a payment may not wait',
  support: 'unhappy customers are close to boiling over',
  outage: 'your servers are near their limit',
  security: 'your security gaps are a target',
  reg: 'an official notice is likely',
  rival: 'your rival is getting ready to move',
  people: 'someone on the team is close to quitting',
  media: 'the press is starting to notice you',
};
function plantHook() {
  if (!S.clim || S.hook || !['garage', 'hq'].includes(S.phase)) return;
  const r = brainRead(),
    top = r.pressures[0],
    best = r.strengths[0];
  const kind = top && top.score >= 0.35 ? 'threat' : best ? 'opportunity' : top ? 'threat' : null;
  if (!kind) return;
  const x: any = kind === 'threat' ? top : best;
  S.hook = {
    kind,
    ev: x.ev,
    at: (S.mi || 0) + 1,
    t:
      kind === 'threat'
        ? `Coming up: ${HOOK_T[x.ev] || 'trouble is brewing'} (${x.why}).`
        : `Coming up: good news may come your way, because ${x.why}.`,
  };
}
/* No build takes longer than a month (120 clock seconds). Levels 5 to 7 used to take one to two months, which was waiting, not a decision.
   A slower pace setting still stretches it, as the player chose. */
const BUILD_MAX = 120;
const upTime = (l: any) =>
  Math.round(Math.min(BUILD_MAX, 4 + l * l * 5) * (PACE() > 1 ? 1 + ((PACE() - 1) * l) / 2 : 1));
export { upTime as buildTime };
// Let a founder see several monthly consequences before the first timed break.
const gateMs = () => (PACE() > 1 && S.month > 4 ? ((S.month <= 12 ? 45 : 75) * 1000 * PACE()) / 4 : 0);
/* HQ goes to level 6; level 7, the Flagship HQ, opens after a Series B or a listing */
const flagOK = () => S.phase === 'hq' && (S.listed || S.wasListed || S.goal >= 3);
const flagship = () => hqL() >= 7;
const maxL = (t: any, c: any) => {
  const br = c != null && c !== S.city;
  return t === 'hq'
    ? br
      ? hqL()
      : flagOK()
        ? 7
        : 6
    : Math.min(7, cityL(c) + 1) + (br || cityL(c) < 7 ? 0 : Tower.lift(S.tower));
};
const maxN = (t: any, c: any) => (t === 'hq' ? 1 : !bOK(t) ? 0 : cityL(c) + (t === 'farm' ? 1 : 0));
const defense = (c: any) => {
  const br = c != null && c !== S.city;
  return Math.round(
    (br ? cityL(c) * 7 : hqL() * 10) +
      sum('shield', c) * 14 * bw('shield') +
      sum('lab') * 3 +
      st('law') * 12 * rw('law') +
      st('eng') * 2 +
      st('sec') * 10 * rw('sec'),
  );
};
const attackP = () =>
  Math.round(
    st('mkt') * 8 * rw('mkt') +
      sum('mkt') * 12 * bw('mkt') +
      sum('lab') * 5 +
      hqL() * 6 +
      S.hype * 0.3 +
      S.cities.length * 3,
  );
const rivalP = () => (15 + 2 * (mrr() / 80000) ** 0.75) * (1 + 0.25 * crowd());
const busy = () => S.b.filter((b: any) => b.up).length;
/* Sales offices close bigger deals: about +2% revenue a month per level, if there are sales reps to staff them.
   Marketing studios make your marketing budget work harder (+20% customers from it per level): no budget, no customers. */
const prod = (b: any): any => {
  const l = b.lvl;
  if (b.t === 'sales') {
    const r =
      (Math.max(3000, mrrMain()) *
        0.02 *
        l *
        Math.min(1, (0.5 + (st('rep') + agE('rep')) * rw('rep')) / l) *
        bw('sales') *
        headMakes('sales')) /
      120;
    return { r, c: r * 120, u: '₹' };
  }
  if (b.t === 'mkt') {
    const r =
      ((lev().budget / Math.max(1, cacV())) *
        0.2 *
        l *
        (1 + 0.1 * st('mkt') * rw('mkt') + 0.05 * st('des') * rw('des')) *
        bw('mkt') *
        headMakes('mkt') *
        aimWorth('leads') *
        bigWorth('leads') *
        pactWorth('leads') *
        prioWorth('leads')) /
      120;
    return { r, c: r * 120, u: 'users' };
  }
  return null;
};
export const log = (m: any, k = '') => {
  S.log.unshift({ m, k });
  S.log.length = Math.min(S.log.length, 40);
};
const sgn = (v: any) => (v > 0 ? '+' : '') + v;

function layoff(pct = 10) {
  const f = pct / 100;
  if (S.phase === 'garage') {
    S.team = Math.max(0, Math.round((S.team || 0) * (1 - f)));
    mood(-10, 'People let go');
    return;
  }
  const w0 = staffN();
  S.staffAdj = Math.max(0.4, (S.staffAdj || 1) * (1 - f));
  let n = Math.max(heads() ? 1 : 0, Math.round(heads() * f));
  const gone = n + Math.max(0, w0 - staffN());
  log(
    `You let go ${gone} ${gone === 1 ? 'person' : 'people'}, about ${pct}% of the company. Payroll drops from next month.`,
    'bad',
  );
  while (n-- > 0) {
    const r = Object.keys(ROLES).sort((a, b) => st(b) - st(a))[0];
    if (st(r)) removeStaff(r);
  }
  mood(-10, 'People let go');
}
/* ---------- money ledger ----------
   Every change to cash is written here with what caused it and the balance after, so players and tests can trace
   each rupee. Income and costs that accrue continuously (sales, salaries, running costs) are grouped into one
   "Operations" line, written just before the next other movement, so the running balance chains exactly.
   Categories in LGRP feed the matching line of the monthly books; everything else is itemized under "Other". */
const LEDMAX = 400,
  LGRP: any = {
    op: 'ebitda',
    sale: 'ebitda',
    collect: 'ebitda',
    abroad: 'ebitda',
    fund: 'fund',
    loan: 'fund',
    assets: 'fund',
    debt: 'debt',
    tax: 'tax',
    open: 'open',
  };

const r2 = (v: any) => Math.round(v * 100) / 100;
function ledInit() {
  if (S.led && S.led.e) return S.led;
  S.led = {
    bal: S.cash || 0,
    acc: { rev: 0, sal: 0, ops: 0, un: 0 },
    cur: {},
    e: [{ m: S.mi || 0, c: 'open', t: 'Opening balance', a: 0, b: r2(S.cash || 0) }],
    n: 1,
  };
  return S.led;
}
function ledPush(a: any, c: any, t: any, x?: any, mo?: number) {
  const L = ledInit();
  L.bal += a;
  L.cur[c] = (L.cur[c] || 0) + a;
  const last = L.e[L.e.length - 1];
  if (last && last.c === c && last.m === (S.mi || 0) && last.t === t && (c === 'collect' || c === 'sale')) {
    last.a = r2(last.a + a);
    last.b = r2(L.bal);
    last.k = (last.k || 1) + 1;
    return;
  }
  const e: any = { m: mo ?? (S.mi || 0), c, t: str(t || '', 140), a: r2(a), b: r2(L.bal) };
  if (x) e.x = x;
  L.e.push(e);
  L.n = (L.n || 0) + 1;
  if (L.e.length > LEDMAX) L.e.splice(0, L.e.length - LEDMAX);
}
function ledFlush(mo?: number) {
  const L = ledInit(),
    x: any = L.acc;
  if (Math.abs(x.rev) < 0.5 && Math.abs(x.sal) < 0.5 && Math.abs(x.ops) < 0.5 && Math.abs(x.un || 0) < 0.5) return;
  const net = x.rev - x.sal - x.ops + x.un;
  L.acc = { rev: 0, sal: 0, ops: 0, un: 0 };
  ledPush(net, 'op', 'Operations', { rev: r2(x.rev), sal: r2(x.sal), ops: r2(x.ops), un: r2(x.un) }, mo);
  if (x.un) {
    L.cur.op -= x.un;
    L.cur.short = (L.cur.short || 0) + x.un;
  }
}
/* Money in, money out, or a new balance; each returns the amount so the caller still changes S.cash itself.
   Day-to-day sales and costs build up in L.acc and are written as one Operations line when the month closes. */
export function IN(v: any, c: any, t: any) {
  v = +v || 0;
  if (v) ledPush(v, c, t);
  return v;
}
export function OUT(v: any, c: any, t: any) {
  v = +v || 0;
  if (v) ledPush(-v, c, t);
  return v;
}
function SETC(v: any, c: any, t: any) {
  const d = v - S.cash;
  if (Math.abs(d) > 1e-9) ledPush(d, c, t);
  return v;
}
function ACC(r: any, s: any, o: any) {
  const L = ledInit();
  L.acc.rev += r;
  L.acc.sal += s;
  L.acc.ops += o;
  return r - s - o;
}
/* Safety net: anything that changed cash without going through the ledger is recorded as "unrecorded" (tests fail on it). */
function ledCheck() {
  if (!S || S.cash == null) return;
  const L = ledInit(),
    x: any = L.acc,
    d = S.cash - (L.bal + x.rev - x.sal - x.ops + x.un);
  if (Math.abs(d) > 0.01) {
    ledFlush();
    ledPush(d, 'unrec', 'Unrecorded change');
    L.u = (L.u || 0) + 1;
  }
  // Cash is updated per tick, while the ledger sums sales, payroll and costs separately.
  // Reconcile only floating-point noise at the current magnitude before it accumulates.
  else if (d && Math.abs(d) <= 16 * Number.EPSILON * Math.max(Math.abs(S.cash), Math.abs(L.bal), x.rev, x.sal, x.ops))
    L.bal += d;
}
/* Realism: one decision can't multiply a tiny customer base. New customers from a single choice are capped at
   the larger of 60 or 80% of today's base (a 40-customer startup can't gain 900 overnight); big companies are unaffected.
   ap() returns the effects actually applied, so outcome screens show the real numbers. */
function realFx(fx: any) {
  if (!fx || !S) return fx;
  fx = fxR(fx);
  if (!(fx.users > 0)) return fx;
  const cap = Math.max(100, Math.round((S.users || 0) * 1));
  if (fx.users <= cap) return fx;
  S.pipeU = (S.pipeU || 0) + fx.users - cap;
  return { ...fx, users: cap };
}
/* The rest of a big win arrives over the next months, as word spreads and orders build (never more than 40% a month). */
function pipeStep() {
  reachSync();
  const p = S.pipeU || 0;
  if (p <= 0) return;
  const n = Math.min(p, Math.max(60, Math.round((S.users || 0) * 0.5)));
  S.pipeU = p - n;
  S.users += n;
  if (S.phase === 'hq' && S.users > cap()) {
    S.users = cap();
    S.pipeU = 0;
  }
}
/* ---- the founder's energy beside the team's morale (energy.ts); only with ENERGY_ON ---- */
export const setEnergyOn = (v: boolean) => setENERGY_ON(v);
/** Two numbers from the first day on the campus. In the garage it is one room and one mood, and the number is the founder's. */
const twoOfUs = () => ENERGY_ON && S.phase === 'hq';
/** Take the founder's part of a change and give back the team's. */
function yours(by: number, why: string, deed: [string, string] | null = null): number {
  if (!by || !twoOfUs()) return by;
  S.en ??= S.morale;
  const d = Energy.divide(by, Energy.shareOf(deed?.[0] || why, deed?.[1] || '', why)),
    was = S.en;
  S.en = clamp(was + d.you);
  S.eb = MoraleBook.write(S.eb, was, S.en, why);
  return d.team;
}
/** The founder's own evenings, rest and night shifts are written for the one number. With two, they run on the founder's. */
function asMine<T>(why: string, run: () => T): T {
  if (!twoOfUs()) return run();
  const team = S.morale,
    was = (S.en ??= team);
  S.morale = was;
  try {
    const out = run();
    S.en = clamp(S.morale);
    S.eb = MoraleBook.write(S.eb, was, S.en, why);
    return (typeof out === 'string' ? ownWords(out) : out) as T;
  } finally {
    S.morale = team;
  }
}
/** What was written for the one number and is true of both: a founder who goes home, and a team that follows. */
export function youToo(by: number, why: string) {
  if (!twoOfUs() || !by) return;
  const was = (S.en ??= S.morale);
  S.en = clamp(was + by);
  S.eb = MoraleBook.write(S.eb, was, S.en, why);
}
/** "Morale +8" in a note about the founder's own evening. */
const ownWords = (t: string) => t.replace(/\bMorale (\+|was|full)/g, 'Your energy $1').replace(/\bmorale\b/g, 'energy');
/** The team at nothing is not the end of the founder: one point is left, and people leave (moraleStep). */
const floorTeam = () => {
  if (twoOfUs() && S.morale < 1) S.morale = 1;
};
/** What the founder carries: trouble, cities, and the people who take a part of it. */
const founderLoad = (): Energy.Load => ({
  stress: stressNow(),
  cofounder: S.flags?.priya === 'cofounder' && !S.cofLeft,
  carried: Object.keys(S.mandates || {}).length + Object.keys(S.leads || {}).length + (S.industry?.charge ? 1 : 0),
  cities: (S.cities || []).length,
});
/** For the page: whose number is whose. Null while the game has only one (the switch is off). In the garage there is one
    bar, the founder's own; on the campus two. `left`: months at the bottom before it ends, once somebody has said so. */
export function energyInfo() {
  if (!ENERGY_ON || !S || (S.phase !== 'garage' && S.phase !== 'hq')) return null;
  const two = twoOfUs(),
    you = two ? (S.en ?? S.morale) : S.morale,
    l = founderLoad(),
    low = two && you <= Energy.BOTTOM ? S.lowE || 0 : 0;
  return {
    two,
    you: you as number,
    team: two ? (S.morale as number) : null,
    rest: two ? Energy.energyRest(l) : you,
    why: two ? Energy.energyWhy(l, runwayM() < 6) : '',
    left: low >= Energy.WARN ? Math.max(1, Energy.MONTHS - low) : 0,
    page: two ? ((S.eb?.last as MoraleBook.Page) ?? null) : null,
  };
}
function energyMonth() {
  if (!twoOfUs()) {
    /* switched off again: the old number is not picked up months later */
    delete S.en;
    return;
  }
  S.en = Energy.energyMonth((S.en ??= S.morale), founderLoad());
  S.eb = MoraleBook.close(S.eb, S.en, 'Day to day', Energy.energyWhy(founderLoad(), runwayM() < 6));
  S.lowE = S.en <= Energy.BOTTOM ? (S.lowE || 0) + 1 : 0;
}
const enPace = () => (twoOfUs() && S.en != null ? Energy.pace(S.en) : 1);
/** Morale moves, and the month's page says why (morale-book.ts). */
export function mood(by: number, why: string) {
  by = yours(by, why);
  const was = S.morale;
  S.morale = clamp(was + by);
  floorTeam();
  S.mb = MoraleBook.write(S.mb, was, S.morale, why);
}
/** Last month's page, and whose morale it is: a founder alone has only their own. */
export function moraleBook(): (MoraleBook.Page & { alone: boolean }) | null {
  const p = S?.mb?.last;
  return p
    ? { ...p, alone: S.phase === 'garage' && !(S.team > 0) && !(S.ppl || []).length && S.flags?.priya !== 'cofounder' }
    : null;
}
function ap(fx: any, why: any) {
  const w = WHY;
  setWHY(why || '');
  const c0 = S.cash,
    u0 = S.users,
    m0 = S.morale;
  fx = inOne(realFx(fx), S.cash);
  const you0 = S.en ?? S.morale,
    team = fx?.morale ? yours(fx.morale, why || '', DEED) : 0;
  if (DEED) setDEED(null);
  try {
    apply(fx?.morale && team !== fx.morale ? { ...fx, morale: team } : fx);
    floorTeam();
  } finally {
    setWHY(w);
    S.mb = MoraleBook.write(S.mb, m0, S.morale, why || '');
    if (TRAP) {
      TRAP.n++;
      TRAP.dc += S.cash - c0;
      TRAP.du += S.users - u0;
      TRAP.dm += S.morale - m0;
    }
  }
  /* the outcome screen shows whose it was */
  if (fx?.morale && twoOfUs()) return { ...fx, morale: Math.round(team), you: Math.round((S.en ?? you0) - you0) };
  return fx;
}
/* ---------- the founder's trail: every decision, what it did to cash, customers and morale ---------- */

const TRAIL_T = {
  bootstrap: 1,
  launch: 1,
  choose: 1,
  ev: 1,
  scene: 1,
  msg: 1,
  build: 1,
  upgrade: 1,
  hire: 1,
  fire: 1,
  levers: 1,
  term: 1,
  expand: 1,
  acquire: 1,
  venture: 1,
  hostile: 1,
  retire: 1,
};

function trailLabel(a: any) {
  setTRQ('');
  try {
    const i = a.i | 0,
      T = (t: any) => (typeof t === 'function' ? t(sec()) : t);
    if (a.type === 'choose') {
      const c = cardById(S.card);
      return c && c.c[i] ? `${T(c.title)}: ${setTRQ(c.c[i].l)}` : '';
    }
    if (a.type === 'ev' && M && M.e) return `${T(M.e.title)}: ${setTRQ((M.e.c[i] || {}).l || '')}`;
    if (a.type === 'scene' && M)
      return `${M.title || 'A conversation'}: ${setTRQ(((M.choices || [])[i] || {}).l || '')}`;
    if (a.type === 'msg') {
      const m = (S.inbox || []).find((x: any) => x.id === a.id);
      return m && m.c ? `${m.title || 'Message'}: ${setTRQ((m.c[i] || {}).l || '')}` : '';
    }
    if (a.type === 'build') return B[a.t] ? `Built a ${BN(a.t)}` : '';
    if (a.type === 'upgrade') {
      const b = (S.b || []).find((x: any) => x.i === (a.i | 0));
      return b && B[b.t] ? `Upgraded the ${BN(b.t)}` : '';
    }
    if (a.type === 'hire') return ROLES[a.r] ? `Hired ${aRn(a.r)}` : '';
    if (a.type === 'fire') return ROLES[a.r] ? `Let ${aRn(a.r)} go` : '';
    if (a.type === 'levers') {
      const L = S.lev || {};
      const p = a.price != null && Math.abs(a.price - (L.price || 1)) > 0.01,
        d = a.disc != null && a.disc !== (L.disc || 0),
        m = a.budget != null && a.budget !== (L.budget || 0);
      return [
        p && `price to ${Math.round(a.price * 100)}%`,
        d && `discount to ${a.disc}%`,
        m && `marketing to ${money(a.budget)} a month`,
      ].filter(Boolean).length
        ? 'Set ' +
            [
              p && `price to ${Math.round(a.price * 100)}%`,
              d && `discount to ${a.disc}%`,
              m && `marketing to ${money(a.budget)} a month`,
            ]
              .filter(Boolean)
              .join(', ')
        : '';
    }
    if (a.type === 'term' && M && M.g) return `${M.g.n}: sold ${a.p}% of the company`;
    if (a.type === 'expand') return 'Opened in a new city';
    if (a.type === 'retire') return 'Stepped down';
    if (a.type === 'bootstrap') {
      const g: any = bootOK();
      return g ? `Passed ${g.n} without raising` : '';
    }
    if (a.type === 'launch') {
      const L = launchInfo(),
        x: any = L && L.list.find((y: any) => y.id === a.id);
      return x ? `Started building ${x.n}` : '';
    }
    return a.type;
  } catch (e) {
    return '';
  }
}
function fxSum(fx: any) {
  if (!fx) return 'no change';
  const p = [];
  if (fx.cash) p.push(`${fx.cash > 0 ? '+' : '−'}${money(Math.abs(fx.cash))}`);
  if (fx.cashPct) p.push(`${fx.cashPct > 0 ? '+' : '−'}${Math.abs(fx.cashPct)}% of cash`);
  if (fx.users) p.push(`${fx.users > 0 ? '+' : '−'}${fmt(Math.abs(fxR(fx).users))} ${U()}`);
  if (fx.usersPct) p.push(`${fx.usersPct > 0 ? '+' : '−'}${Math.abs(fx.usersPct)}% ${U()}`);
  if (fx.morale) p.push(`morale ${fx.morale > 0 ? '+' : '−'}${Math.abs(fx.morale)}`);
  if (fx.hype) p.push(`buzz ${fx.hype > 0 ? '+' : '−'}${Math.abs(fx.hype)}`);
  if (fx.own) p.push(`${Math.abs(fx.own)}% of the company`);
  if (fx.layoff) p.push(`${fx.layoff}% of the team let go`);
  return p.join(', ') || 'no change';
}
export function oddsWord(p: number) {
  p = +p || 0;
  if (p > 1) p /= 100;
  return p >= 0.8
    ? 'Very likely'
    : p >= 0.62
      ? 'Likely'
      : p >= 0.42
        ? 'Could go either way'
        : p >= 0.22
          ? 'Long shot'
          : 'Very long shot';
}
function choiceSum(c: any) {
  if (!c) return '';
  if (c.odds && c.win)
    return `${oddsWord((oddsNow(c) || {}).p ?? c.odds)}: ${fxSum(c.win.fx)}; otherwise ${fxSum(c.lose && c.lose.fx)}`;
  if (c.loan) return `a loan of ${money(c.loan.amt)} with monthly repayments`;
  if (c.sell || c.pe) return 'sell the company';
  if (c.shut) return 'close the company';
  return fxSum(c.fx);
}
/* what an option would do, in numbers, for the company review (expected value for a gamble; null when not comparable) */
function estFx(fx: any) {
  if (!fx) return { dc: 0, du: 0, dm: 0, hy: 0, own: 0, lay: 0 };
  const u = S.users || 0,
    uu = fx.users ? Math.min(fxR(fx).users, Math.max(100, u)) : 0;
  return {
    dc: (fx.cash || 0) + (fx.cashPct ? (S.cash * fx.cashPct) / 100 : 0),
    du: uu + (fx.usersPct ? (u * fx.usersPct) / 100 : 0),
    dm: fx.morale || 0,
    hy: fx.hype || 0,
    own: fx.own ? Math.abs(fx.own) : 0,
    lay: fx.layoff || 0,
  };
}
/* only options whose whole effect is in fx (or a gamble over fx) can be valued; anything with extra mechanics is skipped */
const EST_OK = new Set(['l', 'fx', 't', 'odds', 'win', 'lose', 'need', 'why', 'tip', 'tag']);
function estOpt(c: any) {
  if (!c || Object.keys(c).some((k) => !EST_OK.has(k))) return null;
  if (c.odds && c.win) {
    const w: any = estFx(c.win.fx),
      l: any = estFx(c.lose && c.lose.fx),
      p = c.odds,
      o: any = {};
    for (const k in w) o[k] = w[k] * p + l[k] * (1 - p);
    return o;
  }
  return estFx(c.fx);
}
function trailScale() {
  try {
    const m = mrr(),
      r = lastM(),
      cm = Math.max(30000, r ? (r.sal || 0) + (r.ops || 0) : netBurn() + m),
      u = S.users || 0;
    return {
      rw: Math.round(runwayM() * 10) / 10,
      uv: u > 0 ? (m / u) * 12 * 0.5 : 0,
      mv: cm * 0.03,
      hv: cm * 0.01,
      cm: Math.round(cm),
      val: m * 12 * 4,
    };
  } catch (e) {
    return null;
  }
}

function trailAlts(a: any) {
  setTRME(null);
  setTRSC(trailScale());
  try {
    const i = a.i | 0;
    let L = null;
    if (a.type === 'choose') {
      const c = cardById(S.card);
      L = c && c.c;
    } else if (a.type === 'ev' && M && M.e) L = M.e.c;
    else if (a.type === 'scene' && M) L = M.choices;
    else if (a.type === 'msg') {
      const m = (S.inbox || []).find((x: any) => x.id === a.id);
      L = m && m.c;
    }
    if (!L || L.length < 2) return null;
    setTRME(estOpt(L[i]));
    return L.map((c: any, j: any) =>
      j === i ? null : { l: String(c.l).slice(0, 90), e: choiceSum(c).slice(0, 120), v: estOpt(c) },
    )
      .filter(Boolean)
      .slice(0, 3);
  } catch (e) {
    return null;
  }
}

function trailPush(t: any, k: any, dc: any, du: any, dm: any) {
  if (!t || !S.clim) return;
  const tr = S.trail || (S.trail = []);
  const x: any = {
    mi: S.mi || 0,
    m: S.month || 0,
    t: String(t).slice(0, 140),
    k,
    dc: Math.round(dc || 0),
    du: Math.round(du || 0),
    dm: Math.round(dm || 0),
  };
  if (TRALT) {
    x.alt = TRALT;
    setTRALT(null);
  }
  if (TRSC) {
    x.rw = TRSC.rw;
    if (TRME) {
      x.me = TRME;
      x.sc = TRSC;
    }
  }
  setTRME(null);
  setTRSC(null);
  x.id = S.trN = (S.trN || 0) + 1;
  /* a number per entry, so two identical moments are never confused when histories are joined */ tr.push(x);
  try {
    cbNote(x);
  } catch (e) {}
  try {
    const j = judgeDecision(x, money);
    if (j) {
      const R = S.revj || (S.revj = []);
      R.push(j);
      if (R.length > 300) R.shift();
      const ar = areaOf(j.k, j.t);
      if (ar && MARK_SCORE[j.mark] != null) S.skl = skLearn(S.skl || {}, ar, MARK_SCORE[j.mark]);
    }
  } catch (e) {}
  /* what other founders did: an anonymous count of this story decision and whether it went well */ if (
    x.k === 'ev' &&
    !QUIET
  ) {
    const i = x.t.lastIndexOf(': ');
    if (i > 0) {
      const jj = (S.revj || []).slice(-1)[0],
        mk = jj && jj.mi === x.mi && jj.t === x.t ? MARK_SCORE[jj.mark] : null;
      emit({
        t: 'choice',
        ev: x.t.slice(0, i),
        c: x.t.slice(i + 2),
        good: mk != null ? (mk >= 0.7 ? 1 : 0) : x.dc >= 0 && x.du >= 0 && x.dm >= -2 ? 1 : 0,
      });
    }
  }
  if (tr.length > 400) tr.splice(0, tr.length - 400);
  if (tr.length > 120) for (let j = 0; j < tr.length - 120; j++) delete tr[j].alt;
}
const gstR = () => ((GSTR as any)[S.sector] || [18])[0] / 100;
const opsCut = () =>
  Math.max(0.55, 1 - 0.03 * st('ops') * rw('ops') - 0.02 * sum('wh') * bw('wh')) *
  aimWorth('costs') *
  bigWorth('costs') *
  pactWorth('costs') *
  prioWorth('costs');
/* Direct costs follow the business type's gross margin, plus about 6% overheads (rent, tools, admin). */
const rMult = (g: any) => (ROUND_MULT[Math.max(0, GOALS.indexOf(g))] || g.mult) * VM();
const GMR = () => ECON[ARCH()].gm,
  RPE = () => ECON[ARCH()].rpe,
  VM = () => ECON[ARCH()].vm;
const cogs = (m: any) =>
  Math.round(
    m *
      (1 -
        GMR() -
        ((S && S.chx && S.chx.m) || 0) -
        (S?.campus?.supply && Campus.signed(S) ? 0.005 * S.campus.supply : 0)),
  ); /* the business chain moves the margin */
/* Buildings cost money to run every month: about 1% of what the current level cost (power, upkeep, security),
   2% for data centres (power and cooling). */
const upkRate = (t: any) => (t === 'farm' ? 0.02 : 0.01);
export const bldUpkeep = () =>
  S.phase === 'hq' && S.b
    ? Math.round(
        S.b.reduce((a: any, b: any) => a + (b.lvl ? Math.round(baseCost(b.t, b.lvl)) * upkRate(b.t) : 0), 0) *
          cityMul('ops') *
          (S.infl || 1),
      )
    : 0;
const opsCost = () =>
  (flagship() ? Math.max(1e6, Math.round(mrr() * 0.015)) : 0) +
  Math.round(mrr() * Tower.keep(S.tower)) +
  Math.round(
    mrr() *
      ((1 - GMR()) * (1 + (cityMul('ops') - 1) * 0.25) + 0.06 * cityMul('ops')) *
      opsCut() *
      (S.opsAdj || 1) *
      (S.opsTemp && S.opsTemp.until > (S.mi || 0) ? S.opsTemp.mul : 1) *
      costMul(S.tradeHits, S.mi || 0),
  ) +
  lev().budget +
  divCost() +
  bldUpkeep();
/* The wider team: beyond your named hires, a real company at this revenue needs more people. */
const staffN = () => (S.phase === 'hq' ? Math.max(0, Math.round((arr() / RPE() - heads()) * (S.staffAdj || 1))) : 0);
const staffCost = () => Math.round(staffN() * 100000 * cityMul('sal'));
/* Financial year end: March in India and the UK's common default here; calendar year (December) where the pack says so */
const fyEnd = () => (PK && PK.fyEnd != null ? PK.fyEnd : 2);
function fyOf(i: any) {
  const t = (S.sm || 0) + i,
    y = (S.sy || CUR_Y) + Math.floor(t / 12),
    mo = ((t % 12) + 12) % 12,
    e = fyEnd();
  if (e === 11) return `FY ${y}`;
  const st = mo > e ? y : y - 1;
  return `FY ${st}-${String((st + 1) % 100).padStart(2, '0')}`;
}
/* Cash tied up as the business grows: customers who haven't paid yet, and stock on the shelves. */
function wcStep(rev: any) {
  if (S.phase !== 'hq') return;
  const t = MK.workingCapital(ARCH(), rev, cogs(rev));
  if (S.wc == null) {
    S.wc = t;
    return;
  }
  const d = t - S.wc;
  S.wc = t;
  if (d >= 1) S.cash -= OUT(d, 'wc', 'More cash tied up: customers yet to pay and stock');
  else if (d <= -1) S.cash += IN(-d, 'wc', 'Cash released: customers paid and stock sold');
}
/* Overdue bills are paid first from any cash. Owing too much for too long ends the company. */
function settleBills() {
  if (!(S.ap > 0)) return;
  if (S.cash > 0) {
    const p = Math.min(S.ap, Math.round(S.cash));
    if (p > 0) {
      S.cash -= OUT(p, 'ap', 'Paid overdue bills');
      S.ap -= p;
    }
  }
  if (S.ap < 1) {
    S.ap = 0;
    S.apM = 0;
    S.ultAt = 0;
    S.ultOpen = 0;
    log('All overdue bills are paid. Suppliers and staff are relieved.', 'good');
    return;
  }
}
function apStep() {
  settleBills();
  if (!(S.ap > 0)) return;
  S.apM = (S.apM || 0) + 1;
  mood(-(4 * S.apM), 'Bills and salaries paid late');
  const ds = mDist();
  if (ds.insolvent && S.phase === 'hq') {
    if (!S.ultAt) {
      S.ultAt = S.mi;
      S.ultOpen = 1;
      S.pendingEv = {
        title: 'Creditors want their money',
        text: `You owe ${money(S.ap)} in unpaid salaries and supplier bills. Two suppliers have stopped deliveries and staff are talking to lawyers. You have about two months to fix this before creditors take the company to court.`,
        c: [
          {
            l: 'Emergency bridge from your investors (give up 15%)',
            fx: { fund: Math.round(S.ap * 1.3), own: -15, morale: 5 },
            set: 'ultDone',
            t: 'They wire the money, at a painful price. The money goes to overdue bills first.',
          },
          {
            l: 'Cut deep: lay off 30% and stop all marketing',
            fx: { layoff: 30, budgetPct: -100, morale: -8 },
            set: 'ultDone',
            t: 'Costs fall hard. It hurts, but the company might survive.',
          },
        ],
      };
      log(`Creditors have given you an ultimatum: you owe ${money(S.ap)}.`, 'bad');
    } else if (S.mi >= S.ultAt + (S.ultOpen ? 3 : 2)) {
      S.ultOpen = 0;
      S.insolv = 1;
      log(`Insolvent: you still owe ${money(S.ap)} and can't pay. Creditors are taking the company to court.`, 'bad');
    }
  } else
    log(
      `You still owe ${money(S.ap)} in overdue salaries and bills (month ${S.apM}). Suppliers are slowing down and staff are anxious. Raise money or cut costs now.`,
      'bad',
    );
}
import { agree, breakFocus, reviewPlan, expansionConflict } from './partner-plan.ts';
function partnerNow() {
  return (!S.cofLeft && (S.ppl || []).find((p: any) => p.role === 'cofounder' && !p.gone)) || undefined;
}
function partnerMoment(p: any, kind: string, line: string) {
  if (kind === 'broken') S.partnerBreach = S.mi;
  const title =
    kind === 'covered' ? p.n + ' took the night shift' : kind === 'broken' ? 'A broken agreement' : 'Six months later';
  const note =
    kind === 'covered'
      ? 'Team morale +10.'
      : kind === 'broken'
        ? 'Trust −20.'
        : kind === 'earned'
          ? `At 55+ trust I can cover one shift if ${twoOfUs() ? 'your energy' : 'morale'} falls to 25 or less in the next year.`
          : '';
  recordPage('partner-' + p.plan.review + '-' + kind, title, line, 'priya', p.n);
  log(p.n + ' · ' + line + ' ' + note, kind === 'broken' || kind === 'missed' ? 'bad' : 'good');
  inboxAdd({ from: p.n, title, text: line + ' ' + note });
}
function partnerMonth() {
  const p = partnerNow();
  if (!p?.plan) return;
  /* the extra shift is for a founder who is worn out; whether growth was worth it is about the team */
  const result = reviewPlan(p, S.mi, mrr(), twoOfUs() && p.plan.stage === 'earned' ? (S.en ?? S.morale) : S.morale);
  if (!result) return;
  mood(result.morale, 'Your plan with your co-founder');
  partnerMoment(p, result.kind, result.line);
}
function moraleStep() {
  if (!S.clim || S.phase !== 'hq') return;
  energyMonth();
  if (twoOfUs() && S.lowE >= Energy.MONTHS) return end('burnout');
  if (twoOfUs() && S.lowE === Energy.WARN)
    inboxAdd({
      title: 'You are running on empty',
      from: S.flags && S.flags.priya === 'cofounder' ? 'Your co-founder' : 'Your closest colleague',
      text: 'Three months now. You are not sleeping, and you read the same email four times. The company can spare you for a week. It cannot spare you for good.',
    });
  if (S.morale > 12) {
    S.lowM = 0;
    return;
  }
  S.lowM = (S.lowM || 0) + 1;
  if (S.lowM === 3) {
    layoff(12);
    S.hype = clamp(S.hype - 8);
    inboxAdd({
      title: 'People are quitting',
      from: 'Your team',
      text: `Morale has been at rock bottom for three months. About one in eight people resigned this month, and the rest are updating their CVs. ${twoOfUs() ? 'Raises' : 'Rest, raises'}, an HR lead or a break room would help.`,
    });
    log('Morale at rock bottom: about one in eight people resigned.', 'bad');
  } else if (twoOfUs()) {
    /* the team's own bottom: people go on leaving, a few every third month, and the founder is still there */
    if (S.lowM % 3 === 0) layoff(12);
  } else if (S.lowM === 6 && !teamChance())
    inboxAdd({
      title: 'You are running on empty',
      from: S.flags && S.flags.priya === 'cofounder' ? 'Your co-founder' : 'Your closest colleague',
      text: 'Six months at rock bottom. You are not sleeping and the team can tell. If nothing changes, this ends with you, not the company.',
    });
  else if (S.lowM >= 9) end('burnout');
}
/* Empty desks in a work building: the brain decides whether to suggest a hire now (it still leaves enough cash),
   to suggest waiting (it would not), or to stay quiet (nothing to fill, or the story is tense right now). */
/* The brain says when the business is missing something it cannot run without, once per gap every few months. */
function needStep() {
  if (!S.clim || S.phase !== 'hq' || QUIET) return;
  const mi = S.mi || 0;
  if ((S.inbox || []).some((m: any) => m.need && !m.read)) return;
  const F = B2.featuresOf(brainRaw()),
    adv = B2.needAdvice(F);
  if (!adv) return;
  const A = (S.needAsk = S.needAsk || {}),
    g: any = mustGaps().find((x) => mi - (A[x.t + '|' + (x.city || '')] ?? -99) >= adv.again);
  if (!g) return;
  A[g.t + '|' + (g.city || '')] = mi;
  const b = bname(g.t),
    c = cost(g.t, 1);
  inboxAdd({
    need: 1,
    title: g.city ? `${g.city} has no ${b}` : `You have no ${b} yet`,
    from: S.flags && S.flags.priya === 'cofounder' ? 'Your co-founder' : advisor(),
    text: `${g.why} ${buildIt(b)}${g.city && S.cities.length > 1 ? ` in ${g.city}` : ''}: it costs about ${money(c)}.`,
    learn: `Every kind of business has a few things it cannot run without. For a ${sec().name.toLowerCase()} company, ${isPlace(b) ? 'the ' : ''}${b} is one of them.`,
  });
}
function seatStep__() {
  if (!S.clim || S.phase !== 'hq' || QUIET) return;
  const mi = S.mi || 0;
  if ((S.inbox || []).some((m: any) => m.seat && !m.res)) return;
  /* only a desk somebody can actually sit at: a role that works from head office has no desk while head office is full,
     and offering that hire was refused every time ("No eligible desk is free"), so the same message came back for years */
  const g: any = deskGaps().find((x: any) => deskFor(x.r).ok);
  if (!g || !g.t) return;
  const A = (S.seatAsk = S.seatAsk || {}),
    last = A[g.r];
  if (last && mi - last.mi < B2.hireRules().again) return;
  const F = B2.featuresOf(brainRaw()),
    adv = B2.hireAdvice(F);
  if (!adv) return;
  if (last && last.go === 'wait' && adv.go === 'wait') return;
  const r = g.r,
    b = bname(g.t),
    n = g.n,
    fee = hireCost(r),
    sal = Math.round(roleSal(r) * cityMul('sal') * (S.infl || 1)),
    why = B2.hireWhy(F),
    ds = n === 1 ? 'desk' : 'desks';
  A[r] = { mi, go: adv.go };
  if (adv.go === 'hire') {
    if (rng() > (adv.comfy ? 0.8 : 0.5) * B2.directorWeight('people', F, S.br && S.br.lastK)) return;
    inboxAdd({
      seat: 1,
      title: `Your ${b} has ${n} empty ${ds}`,
      from: S.flags && S.flags.priya === 'cofounder' ? 'Your co-founder' : 'Your team',
      exp: mi + 2,
      text: `${n === 1 ? 'One desk' : `${n} desks`} for ${aRn(r)} ${n === 1 ? 'is' : 'are'} empty in your ${b}. Hiring costs ${money(fee)} and then ${money(sal)} a month. ${why.charAt(0).toUpperCase() + why.slice(1)}.`,
      learn:
        'Founders hire for the work they can see waiting, and only when the salary still leaves months of cash. An empty desk is cheaper than a salary you cannot pay.',
      c: [
        {
          l: `Hire ${aRn(r)} (${money(fee)})`,
          hire: r,
          fee,
          fx: { cash: -fee },
          t: `The offer goes out. They join after their notice period.`,
        },
        {
          l: 'Leave the desks empty for now',
          fx: {},
          pro: ['no new salary'],
          con: [`the ${b} keeps working below its best`],
          t: 'The desks stay empty. You can hire from the Team screen any time.',
        },
      ],
    });
  } else
    inboxAdd({
      seat: 1,
      title: `Your ${b} is ready, but hold off on hiring`,
      from: 'Your finance notes',
      text: `Your ${b} has ${n} empty ${ds} for ${aRn(r)}, but ${why}. A hire costs ${money(fee)} and then ${money(sal)} a month. Fill the ${ds} once revenue or a raise gives you at least ${B2.hireRules().after} months after the hire.`,
    });
}
/* Twelve years in without a listing: the game offers a way to end well (hand over: 'Built to last' if the record holds)
   or keep going, and asks again every two years, so a game never runs on with no finish in sight. */

export function setShockP(v: number) {
  setSHOCK_P(v);
}
function shockStep__() {
  if (S.phase !== 'hq' || M || (S.mi || 0) < 18) return;
  if ((S.mi || 0) < (S.shockAt || 0)) return;
  if (rnd(100) >= SHOCK_P) return;
  S.shockAt = (S.mi || 0) + 6;
  const r = Math.max(mrr(), 1),
    R = (x: number) => -Math.round((r * x) / 1000) * 1000,
    k = ['bust', 'reg', 'rival', 'slump'][rnd(4)];
  S.shocks = (S.shocks || 0) + 1;
  if (k === 'bust') {
    const bust = Words.bustWords(accountWord(ARCH(), S.sector), U());
    apply({ usersPct: -20, cash: R(3) });
    setM({
      k: 'event',
      e: {
        title: `Your biggest ${bust.who} went bust`,
        text: `They owed ${S.co} about three months of revenue, and ${bust.gone} gone with them. Nobody saw it coming, including their own board.`,
        c: [
          {
            l: 'Chase the unpaid bills',
            odds: 0.35,
            win: { fx: { cash: -R(1) }, t: 'Their liquidator pays out half. Better than nothing.' },
            lose: { fx: { morale: -4 }, t: 'Months of calls, nothing back.' },
          },
          { l: 'Write it off and move on', fx: { morale: 2 }, t: 'The team respects the call. You move on.' },
        ],
      },
    });
    return;
  }
  if (k === 'reg') {
    apply({ opsPct: 12 });
    setM({
      k: 'event',
      e: {
        title: 'A new rule for your sector',
        text: 'The government adds a compliance requirement for companies like yours. Running costs go up for good.',
        c: [
          {
            l: 'Stop new work for a month and rebuild the process',
            fx: { cash: R(0.6), usersPct: -4, morale: -3 },
            t: 'Lawyers, audits and long evenings. Nothing new shipped for a month, and some customers went to a company that did ship.',
          },
          {
            l: 'Hire a consultant to sign it off, and keep selling',
            odds: 0.5,
            win: {
              fx: { cash: R(0.3), usersPct: 2 },
              t: 'The file is in order and you never stopped selling. Nobody opens it this year.',
            },
            lose: {
              fx: { cash: R(2.5), hype: -8 },
              t: 'An inspector opens the file and finds the gaps. A fine, and a story in the papers.',
            },
          },
          {
            l: 'Drop the part of the business it covers',
            fx: { usersPct: -7, opsPct: -8 },
            t: 'The rule does not touch what you no longer sell. The customers who came for it have gone too.',
          },
        ],
        ...cameBack('reg'),
      },
    });
    return;
  }
  if (k === 'rival') {
    apply({ usersPct: -16, hype: -8 });
    setM({
      k: 'event',
      e: {
        title: 'A rival just raised a huge round',
        text: 'A newly funded competitor is giving your product away at half price. Some customers are already trying them.',
        c: [
          {
            l: 'Match their discounts for a quarter',
            fx: { cash: R(1.5), usersPct: 5 },
            t: 'You hold most customers, at a cost.',
          },
          { l: 'Hold your price', fx: { usersPct: -5 }, t: 'Price-hunters leave. The loyal ones stay.' },
        ],
        ...cameBack('rival'),
      },
    });
    return;
  }
  apply({ usersPct: -14 });
  setM({
    k: 'event',
    e: {
      title: 'Customers are cutting budgets',
      text: 'A slowdown hits your market. Renewals are smaller and new deals take longer to close.',
      c: [
        { l: 'Cut costs now', fx: { opsPct: -5, morale: -6 }, t: 'Leaner. The team feels it.' },
        { l: 'Ride it out', fx: { morale: 2 }, t: 'You keep the team whole and wait.' },
      ],
      ...cameBack('slump'),
    },
  });
}
/* investors need their money back: a fund wants its money back about 6 years after investing to its own backers.
   A year before that, they warn you; at the deadline, if you have not listed, the board pushes for a sale. */

export function setInvYears(v: number) {
  setINV_YEARS(v);
}
function investorStep() {
  if (S.phase !== 'hq' || S.listed || M) return;
  const has = (S.cap || []).some((x: any) => x.kind === 'inv' && x.p > 0);
  if (!has) return;
  const mi = S.mi || 0;
  if (S.invAt == null) S.invAt = mi;
  const due = S.invDue ?? S.invAt + INV_YEARS * 12;
  if (!S.invWarn && mi >= due - 12) {
    S.invWarn = 1;
    setM({
      k: 'event',
      e: {
        title: 'Your investors want an exit',
        text: `The fund that backed ${S.co} has to return money to its own backers in about a year. They want you listed or sold by then. If not, the board will push for a sale.`,
        c: [
          { l: 'Aim to list within the year', fx: { morale: -2 }, t: 'The clock is on the whiteboard now.' },
          {
            l: 'Start quiet talks with buyers',
            fx: { hype: -2 },
            t: 'A banker starts making calls. Word gets around a little.',
          },
        ],
      },
    });
    {
      const o = smeOffer(),
        e = M.e;
      e.text += o.ok
        ? ` You already qualify for ${smeBoard()}: sell ${LS.SME.float}% to the public and your investors can sell their shares in the market.`
        : ` A smaller listing on ${smeBoard()} would also satisfy them. ${LS.missing(o.why, money(smeMin()))}`;
      if (o.ok) e.c.push(smeChoice(o));
    }
    return;
  }
  if (mi < due) return;
  S.invDue = mi + 12;
  const gi = Math.min(S.goal, GOALS.length - 1),
    val = Math.max(1, Math.round(Math.max(arr(), mrr() * 12) * Math.min(5, rMult(GOALS[gi]) * 0.32) * 0.6)),
    invP = (S.cap || []).filter((x: any) => x.kind === 'inv').reduce((s: number, x: any) => s + x.p, 0),
    buy = Math.round((val * invP) / 100),
    ch: any[] = [{ l: `Sell the company (${money(val)})`, sell: val }];
  if (S.cash >= buy)
    ch.unshift({
      l: `Buy out your investors (${money(buy)})`,
      buyout: buy,
      t: 'You write the biggest cheque of your life. The company is yours again.',
    });
  ch.unshift({ l: 'Refuse and fight the board', fight: 1 });
  const so = smeOffer();
  if (so.ok) ch.unshift(smeChoice(so));
  setM({
    k: 'event',
    e: {
      title: 'The board wants a sale',
      text:
        `Your investors' time is up. ${S.co} has not listed, and they hold ${Math.round(invP)}% of it. The board has found a buyer at ${money(val)}, a discount for a forced sale.` +
        (so.ok
          ? ` Your profit record is good enough for ${smeBoard()}: list ${LS.SME.float}% of the company there and the investors can sell in the market instead.`
          : ` A listing on ${smeBoard()} is not open to you. ${LS.missing(so.why, money(smeMin()))}`),
      c: ch,
    },
  });
}
/* The founder's own listing: a quarter of the company on the exchange's board for smaller companies. Rules in listing.ts. */
const SME_BOARD: any = {
  in: 'NSE Emerge',
  us: 'the Nasdaq Capital Market',
  uk: 'AIM',
  sg: 'Catalist',
  ae: 'the ADX Growth Market',
  ng: 'the NGX Growth Board',
};
const smeBoard = () => SME_BOARD[homeC()] || 'the board for smaller companies';
const smeMin = () => toUnits(homeC(), LS.SME.minArr);
function smeOffer() {
  const r = listingRecord((S.fin && S.fin.months) || []),
    gi = Math.min(S.goal || 0, GOALS.length - 1);
  return LS.offer({
    arr: arr(),
    mult: Math.min(5, rMult(GOALS[gi]) * 0.32) * 0.8,
    months: r.months,
    profitable: r.profitable,
    recent: r.recent,
    minArr: smeMin(),
    /* nobody sells shares in a company for less than the cash it holds */
    floor: Math.max(0, shareBooks().cash - shareBooks().owed),
  });
}
const smeKeep = () => Math.round((S.own || 0) * (1 - LS.SME.float / 100) * 10) / 10;
function smeChoice(o: LS.Offer) {
  return {
    l: `List on ${smeBoard()} (sell ${LS.SME.float}%, raise ${money(o.raise - o.fee)}) · 4 quarters and ${SMALL_BOARD_MULTIPLE}× price to prove it`,
    sme: 1,
  };
}
function smeList() {
  if (S.phase !== 'hq' || S.listed) return 'not now';
  const o = smeOffer();
  if (!o.ok) return no(`${smeBoard()} will not take ${S.co} yet. ${LS.missing(o.why, money(smeMin()))}`);
  const p = LS.SME.float;
  S.cash += IN(o.raise, 'fund', 'Listing: new shares sold');
  if (S.fin && S.fin.cur) S.fin.cur.raised += o.raise;
  S.cash -= OUT(o.fee, 'legal', 'Listing: bankers and exchange fees');
  if (S.cap) {
    dilute(p / 100);
    S.cap.forEach((x: any) => {
      if (x.kind === 'inv') x.liq = 0;
    });
    S.cap.push({ n: 'Public shareholders', p, kind: 'public' });
    syncOwn();
  } else S.own = Math.round(S.own * (1 - p / 100) * 10) / 10;
  /* listing-day move: its own dice, so it never shifts the rest of the game's luck */
  S.pop = LS.pop((hh('sme', (S.mi || 0) * 61 + 7) % 1000) / 1000);
  S.mcap = Math.round(o.value * (1 + S.pop / 100));
  S.sme = smeBoard();
  S.smeAt = S.mi || 0;
  S.invDue = null;
  S.invAt = null;
  goPublic();
  S.smeTarget = Math.round(S.ipoPx * SMALL_BOARD_MULTIPLE * 100) / 100;
  log(
    `You sold ${p}% of ${S.co} on ${S.sme} and raised ${money(o.raise - o.fee)} after ${money(o.fee)} in fees. You own ${S.own}%. Report ${LS.SME.provenQuarters} quarters, reach ${SMALL_BOARD_MULTIPLE} times the listing price and step down with stable service and a listing-quality profit record.`,
    'good',
  );
}
const smeProven = () => !S.sme || LS.proven(S.qn || 0, S.px || 0, S.smeTarget ?? S.ipoPx ?? 0);
/* once: when the record first qualifies, the bankers say so. Listing is the founder's choice, not a milestone. */
function smeStep() {
  if (!S.clim || S.phase !== 'hq' || S.listed || S.wasListed || M || QUIET || S.smeAsked || (S.mi || 0) < 48) return;
  const o = smeOffer();
  if (!o.ok) return;
  S.smeAsked = 1;
  const r = listingRecord((S.fin && S.fin.months) || []),
    inv = (S.cap || []).some((x: any) => x.kind === 'inv' && x.p > 0);
  setM({
    k: 'event',
    e: {
      title: 'The bankers say you could list',
      text: `${S.co} made a profit in ${r.profitable} of the last 12 months on ${money(arr())} of yearly revenue. That is enough for ${smeBoard()}. You would sell ${LS.SME.float}% to the public, raise about ${money(o.raise - o.fee)} after fees, and keep ${smeKeep()}%.${inv ? ' Your investors could sell in the market, so their deadline would stop.' : ''} From then on every quarter is reported in the open, and a share price that keeps falling can cost you the company.`,
      c: [
        smeChoice(o),
        {
          l: 'Not yet. Keep building for the main board',
          fx: { morale: 2 },
          t: 'You tell the bankers to call back. The team likes the ambition.',
        },
      ],
    },
  });
}
/* a smaller listing that has grown into the main board's size moves up: no new shares, a better price */
function mainBoard() {
  const g = GOALS[S.goal];
  if (!S.sme || !S.listed || !g || !g.ipo) return 'not now';
  if (mrr() < goalAt(g))
    return no(`The main board wants ${money(goalAt(g))} a month in revenue. You are at ${money(mrr())}.`);
  const from = S.sme;
  S.sme = 0;
  S.goal++;
  S.px = Math.round(S.px * 1.08 * 100) / 100;
  S.mcap = mcapNow();
  S.peakMcap = Math.max(S.peakMcap || 0, S.mcap);
  log(`${S.co} moved from ${from} to the ${exchName()}. Bigger funds can buy the shares now.`, 'good');
  celebrate('main', 'Main board', `${S.co} has moved up from ${from}.`);
  save();
  render();
}
/* Standing orders for hiring and upgrades (standing.ts): the founder sets the rule once; each month at most one hire and one upgrade go through under it. */
function underOrder(f: () => any) {
  /* an order never opens a prompt or a toast: whatever it could not do waits for the founder */ const m0 = M,
    n = EV.length;
  try {
    return f();
  } finally {
    if (M !== m0) setM(m0);
    EV.length = n;
  }
}
function orderTell(key: string, text: string) {
  const O = S.orders;
  if (!SO.shouldTell(O, key, S.mi || 0)) return;
  (O.told = O.told || {})[key] = S.mi || 0;
  log(text);
}
function setOrders(a: any) {
  if (S.phase !== 'hq' || !S.clim) return 'not now';
  const f = SO.floorOf(a.p);
  if (f == null || (a.id !== 'hire' && a.id !== 'build')) return 'bad order';
  const O = (S.orders = S.orders || {});
  O[a.id] = f;
  if (O.told) delete O.told[a.id];
  log(
    a.id === 'hire'
      ? f
        ? `Standing order: hire what the company is short of, while ${f} months of cash remain afterwards.`
        : 'Standing order for hiring switched off.'
      : f
        ? `Standing order: upgrade what the company has outgrown, then whatever is furthest behind, while ${f} months of cash remain afterwards.`
        : 'Standing order for upgrades switched off.',
  );
}
export function ordersInfo() {
  const O = (S && S.orders) || {};
  return { hire: O.hire || 0, build: O.build || 0, floors: [...SO.FLOORS] };
}
function standingStep() {
  /* A big company's upkeep is many small things. While each one is pocket change, the team works through several in a
     month; anything that would be felt still goes one at a time. */
  for (let k = 0; k < SO.MANY; k++) {
    const c0 = S.cash,
      n0 = (S.pend || []).length + busy();
    standingOnce();
    const spent = c0 - S.cash;
    if ((S.pend || []).length + busy() <= n0 || !SO.small(spent, S.cash)) return;
  }
}
function standingOnce() {
  if (!S.clim || S.phase !== 'hq' || QUIET || evOpen()) return;
  const O = S.orders;
  if (!O || (!O.hire && !O.build)) return;
  const nd = needs(),
    burnV = Math.max(0, netBurn() + debtLoad());
  let desks = false;
  if (O.hire) {
    const x: any = nd.find((y: any) => y.k === 'r' && rOK(y.t));
    if (x) {
      const c = hireCost(x.t),
        sal = ROLES[x.t].sal || 0;
      if (!SO.fits({ cash: campaignCash(S), cost: c, burn: burnV, addBurn: sal, floor: O.hire }))
        orderTell(
          'hireCash',
          `Standing order waiting: hiring ${aRn(x.t)} now would leave under ${O.hire} months of cash.`,
        );
      else if (heads() + S.pend.length >= seats()) {
        desks = true;
        orderTell('hireDesk', `Standing order waiting: there is no free desk for ${aRn(x.t)}.`);
      } else {
        const p0 = S.pend.length,
          hint = S.deskHint;
        underOrder(() => hire(x.t, null));
        S.deskHint = hint;
        if (S.pend.length > p0) {
          stat('orderHire');
          log(`Standing order: ${x.why} An offer has gone out to ${aRn(x.t)}.`, 'good');
        }
      }
    }
  }
  if (O.build) {
    const x: any = nd.find((y: any) => y.k === 'b'),
      hqB = desks ? S.b.find((b: any) => b.t === 'hq' && b.i < PLOT) : null;
    /* what the company has outgrown: the building it named, at its lowest level; or the HQ, when a hire under orders found no desk.
     With nothing outgrown, the building furthest behind is brought up, but only if it costs a quarter of the cash or less: keeping the campus level is upkeep, a big bet is not. */
    const open = (y: any) => y.lvl && !y.up && !y.queued && y.lvl < maxL(y.t, cityOf(y.i)),
      full = S.users > cap() * 0.85;
    const named: any =
      (x && S.b.filter((y: any) => y.t === x.t && open(y)).sort((p: any, q: any) => p.lvl - q.lvl)[0]) ||
      (hqB && open(hqB) ? hqB : null);
    const behind: any = named
      ? null
      : S.b
          .filter((y: any) => y.t !== 'hq' && open(y) && ((y.t !== 'farm' && y.t !== 'wh') || full))
          .sort((p: any, q: any) => p.lvl - q.lvl)[0];
    const b: any = named || (behind && SO.modest(cost(behind.t, behind.lvl + 1), campaignCash(S)) ? behind : null);
    if (b && busy() < S.builders) {
      const c = cost(b.t, b.lvl + 1);
      if (!SO.fits({ cash: campaignCash(S), cost: c, burn: burnV, floor: O.build })) {
        if (named)
          orderTell(
            'buildCash',
            `Standing order waiting: upgrading the ${bname(b.t)} now would leave under ${O.build} months of cash.`,
          );
      } else {
        const c0 = S.cash;
        underOrder(() => upgrade(b.i));
        if (S.cash < c0) {
          stat('orderUp');
          log(
            `Standing order: ${!named ? 'nothing is outgrown, so the building furthest behind is brought up.' : b.t === 'hq' ? 'every desk is taken.' : x.why} The ${bname(b.t)} is being upgraded to level ${b.lvl + 1} (${money(c)}).`,
            'good',
          );
        }
      }
    } else if (x && !b && !S.b.some((y: any) => y.t === x.t && y.lvl))
      orderTell(
        'buildNew',
        `Standing order waiting: the company needs a ${bname(x.t)}, and a new building is yours to place.`,
      );
  }
}
/* Named voices (voices.ts): the first buyer, the co-founder and the first hire speak later messages while they are still around. */
export function castNow(): VO.Cast {
  const P = (S.ppl || []).filter((p: any) => !p.gone),
    co = P.find((p: any) => p.role === 'cofounder'),
    fh = S.firstHireId ? P.find((p: any) => p.id === S.firstHireId) : null,
    inv = (S.cap || []).some((x: any) => x.kind === 'inv' && x.p > 0),
    C = S.cast || {};
  return {
    cofounder: co ? co.n : (S.flags && S.flags.priya === 'cofounder' && S.phase !== 'hq' && C.priya) || null,
    firstHire: fh ? fh.n : null,
    buyer: (S.firstOrder && S.firstOrder.buyer) || null,
    investor: inv ? C.rohan || null : null,
    adviser: C.lakshmi || null,
  };
}
/* The accountant runs the last six months forward and says when the cash ends, once, while there is still time to act (board.ts). */
function outlookStep() {
  if (!S.clim || S.phase !== 'hq' || QUIET || S.listed) return;
  const ms = (S.fin && S.fin.months) || [],
    O = BD.outlook({
      mi: S.mi || 0,
      cash: campaignCash(S),
      nets: ms.map((m: any) => opNet(m)),
      lastAt: S.outAt,
      lastMonths: S.outM,
    });
  if (!O) return;
  S.outAt = S.mi || 0;
  S.outM = O.months;
  const title = `At this rate the cash lasts about ${O.months} month${O.months === 1 ? '' : 's'}`;
  const who = VO.accountant(castNow()),
    text = `${who.opens} ${S.co} is losing about ${money(O.loss)} a month${O.drift > 0 ? `, and the loss is growing by about ${money(O.drift)} each month` : O.drift < 0 ? `, and the loss is shrinking by about ${money(-O.drift)} each month` : ''}. If nothing changes the bank account is empty in about ${O.months} month${O.months === 1 ? '' : 's'}. Three things move that date: your price, the marketing budget, and the size of the team. A raise moves it too, and takes about three months to close.`;
  log(`${title}. ${text}`, 'bad');
  inboxAdd({
    title,
    from: who.from,
    text,
    learn:
      'Founders who know the month the money runs out act a year early. The ones who find out from the bank act in the last eight weeks, when every option is expensive.',
  });
}
/* Nerve: what caution and lost bets cost. Rules in nerve.ts; this keeps the counters and applies the cost. */
/* Results: the ones the founder could have read off the card go to the feed; the rest still stop the game. Rule in results.ts. */
function resultFor(title: string, c: any, r: any, learn: string, cash0: number) {
  const fx = r.fx || {},
    seen = (S.res && S.res.n) || 0;
  /* the card showed its own price and effects (preview.ts), so only what it did not show can be a surprise */ const shown =
      (c && c.fx) || {},
    told = (shown.cash < 0 ? shown.cash : 0) + (shown.cashPct < 0 ? (cash0 * shown.cashPct) / 100 : 0);
  const stop =
    QUIET ||
    RS.interrupts({
      bet: !!(c && c.odds),
      next: !!(r.raise || r.city),
      side: !!(c && (c.loan || c.bridge)) || !!r.loan,
      seen,
      cash: Math.min(0, S.cash - cash0 - told),
      cashBefore: cash0,
      morale: Math.min(0, (fx.morale || 0) - Math.min(0, shown.morale || 0)),
      own: shown.own < 0 ? 0 : fx.own || 0,
    });
  S.res = { n: seen + 1, title, pick: (c && c.l) || '', r, learn, mi: S.mi || 0, shown: stop ? 1 : 0 };
  return stop ? { k: 'evout', r, learn } : null;
}
/* a switch for balance runs and tests, like setShockP: with it off, caution and lost bets cost nothing extra */

export function setNerve(v: boolean) {
  setNERVE_ON(!!v);
}
function nerveFair(cs: any[], c: any) {
  if (!NERVE_ON || !S || !S.clim || S.phase !== 'hq' || QUIET) return null;
  return {
    offered: (cs || []).some((x: any) => {
      if (!x || !x.odds || x === c) return false;
      let p = x.odds;
      try {
        const o = oddsNow(x);
        if (o) p = o.p;
      } catch (e) {}
      return p >= NV.FAIR;
    }),
  };
}
function nerveCost(k: NV.Cost, why: string) {
  const f = ap(k.fx, why);
  if (k.board) S.boardConf = clamp((S.boardConf || 0) + k.board, -30, 30);
  if (k.clock) {
    if (S.invDue != null) S.invDue -= k.clock;
    else if (S.invAt != null) S.invAt -= k.clock;
  }
  return f;
}
function nerveTurn(fair: any, c: any, r: any, title: string) {
  if (!fair || !c) return null;
  const X = (S.nv = S.nv || { pass: 0, fail: 0, hits: 0, q: [] }),
    bet = !!c.odds,
    inv = (S.cap || []).some((x: any) => x.kind === 'inv' && x.p > 0);
  const t = NV.turn(
    X,
    {
      offered: fair.offered,
      bet,
      won: bet && String(r.luck || '').startsWith('It paid off'),
      months: availableMonths(),
    },
    { rival: S.rival && S.rival.n, investors: inv },
  );
  X.pass = t.nerve.pass;
  X.fail = t.nerve.fail;
  X.hits = t.nerve.hits;
  if (t.later && (X.q = X.q || []).length < 3) X.q.push({ ...t.later, at: (S.mi || 0) + 1 });
  if (!t.now) return null;
  const f = nerveCost(t.now, title),
    fx = { ...(r.fx || {}) };
  for (const k in f) if (typeof f[k] === 'number') fx[k] = (fx[k] || 0) + f[k];
  stat('nerve');
  return { fx, text: t.now.text };
}
function nerveStep() {
  if (!S.clim || S.phase !== 'hq' || QUIET) return;
  const X = S.nv;
  if (!X || !X.q || !X.q.length) return;
  const mi = S.mi || 0,
    i = X.q.findIndex((q: any) => q.at <= mi);
  if (i < 0) return;
  const k = X.q.splice(i, 1)[0];
  const c0 = S.cash,
    u0 = S.users,
    m0 = S.morale,
    fx = nerveCost(k, k.title),
    v = VO.caution(k.id, castNow(), { from: k.from, text: k.text });
  trailPush(k.title, 'later', S.cash - c0, S.users - u0, S.morale - m0);
  log(`${k.title}: ${v.text}`, 'bad');
  inboxAdd({ title: k.title, text: v.text, from: v.from, fx, applied: 1 });
}
function longStep() {
  if (S.phase !== 'hq' || S.listed || M) return;
  const at = S.longAt ?? 144;
  if ((S.mi || 0) < at) return;
  S.longAt = (S.mi || 0) + 24;
  const yrs = Math.floor((S.mi || 0) / 12);
  setM({
    k: 'event',
    e: {
      title: `${yrs} years of ${S.co}`,
      // the record, and nothing about whether stepping back would be a win: that is the founder's to read
      text: `${S.co} has run for ${yrs} years. ${handoverFacts()} You could hand it to a CEO and step back, or keep building towards a listing.`,
      c: [
        { l: 'Hand it to a CEO and step back', retire: 1 },
        { l: 'Keep building', fx: { morale: 4 }, t: 'Two more years. The team is in.' },
      ],
    },
  });
}
/* Leading your market: at least 35% of what your reachable market spends, held for twelve months with a profitable record, four or more years in.
   Offered once as an ending you can take; you can also keep building towards a sale or a listing. */
function leaderStep() {
  if (S.phase !== 'hq' || S.listed || S.leadDone) return;
  let full = 0;
  try {
    full = mktFull();
  } catch (e) {}
  const ms = (S.fin && S.fin.months) || [],
    last = ms[ms.length - 1],
    rec = listingRecord(ms),
    ok = full >= 0.35 && !!last && opNet(last) > 0 && rec.profitable >= 9;
  S.leadM = ok ? (S.leadM || 0) + 1 : 0;
  if (S.leadM < 12 || (S.mi || 0) < 48 || M) return;
  S.leadDone = 1;
  setM({
    k: 'event',
    e: {
      title: 'You lead your market',
      text: `${S.co} now takes about ${Math.round(full * 100)}% of what customers in your market spend, and has held that lead for a year, profitably. You can end here as the category leader, or keep building towards a sale or a listing.`,
      c: [
        { l: 'End here as the category leader', leader: 1 },
        { l: 'Keep building', fx: { morale: 6, hype: 6 }, t: 'The team wants the next mountain.' },
      ],
    },
  });
}
import { handoverNote, reviewHandover, type Handover } from './customer-loyalty.ts';
function startHandover(p: any, rival: string) {
  if (S.phase !== 'hq' || S.handover || !rival || S.frRival || S.rival?.fr || !st(p.role) || S.users < 50) return;
  const h: Handover = {
    name: p.n,
    rival,
    role: p.role,
    job: rn(p.role).toLowerCase(),
    target: st(p.role),
    at: S.mi + 3,
    stage: 'open',
  };
  S.handover = h;
}
function handoverStep() {
  const h: Handover | undefined = S.handover;
  if (!h) return;
  const event = reviewHandover(S, h);
  if (!event) return;
  const { users, morale, lead } = event;
  if (users < 0) S.users += users;
  if (users > 0) {
    const gain = Math.min(users, Math.max(0, Math.floor(cap() - S.users)));
    S.users += gain;
    if (gain < users) h.line = String(gain) + ' customers came back. You had no spare capacity for the rest.';
  }
  mood(morale, 'The customers ' + h.rival + ' went after');
  if (lead) {
    const p = lead as any;
    p.xp = (p.xp || 0) + 2;
    p.mem = (p.mem || []).concat({ mi: S.mi, m: 'trusted me with the customer handover', d: 0 }).slice(-6);
  }
  const title =
    h.stage === 'lost'
      ? 'A customer group left'
      : h.stage === 'held'
        ? 'The customers stayed'
        : h.stage === 'recovered'
          ? 'The second chance'
          : 'The offer expired';
  const line = h.line || '';
  log(line, users < 0 ? 'bad' : morale ? 'good' : '');
  recordPage('handover-' + h.stage, title, line);
  if (h.stage === 'lost') inboxAdd({ title, from: 'Sales', text: line + ' ' + handoverNote(S, h) });
}
import { priceResponse, rememberPrice } from '../engine2/brain/price-response.ts';
import * as RivalBooks from './rival-books.ts';
function rivalStep__() {
  if (S.phase !== 'hq') return;
  if (!S.rival) S.rival = { ...rivalS(), n: RIV() };
  rivalBrain();
  const r = S.rival,
    h = S.hist || [],
    g: any = h.length > 1 && h[h.length - 2] > 0 ? h[h.length - 1] / h[h.length - 2] - 1 : 0,
    pe = lev().price * (1 - lev().disc / 100);
  let mv: any = MK.rivalMonth(r, pe, g, mVal(), rng());
  /* what it can afford of that, from its own money (rival-books.ts: switched off) */
  if (RivalBooks.on(S) && !r.fr && !friendHere()) {
    mv = RivalBooks.month(r, mv, S.clim?.k === 'boom' || S.clim?.k === 'winter' ? S.clim.k : 'normal');
    const line = RivalBooks.says(mv.said, r.n, r.books);
    if (line) log(line);
  }
  /* friends as rivals: their real price and size replace the made-up rival's; a real price cut is news */
  {
    const f = friendHere();
    if (f) {
      const share = f.users / (f.users + Math.max(1, S.users)),
        size = Math.min(0.9, Math.max(0.15, 0.15 + share * 0.75)),
        was = r.fr && r.n === f.n ? r.price : null;
      mv = {
        rival: {
          n: f.n,
          fr: f.by,
          price: f.price,
          /* once they fight for a city too: half how big they are, half how good they are */
          str: Math.round((f.copy ? (size + f.copy.str) / 2 : size) * 100) / 100,
          real: friendReal(f, r),
          giant: undefined,
          open: f.open,
        },
        news:
          was != null && f.price <= was - 0.05 ? 'priceCut' : was != null && f.price >= was + 0.05 ? 'priceUp' : null,
      };
    } else if (r.fr) {
      const keep = S.rival;
      S.rival = null;
      const base = rivalS();
      S.rival = keep;
      mv = {
        rival: {
          ...base,
          n: RIV(),
          fr: undefined,
          real: undefined,
          open: undefined,
          since: undefined,
          said: undefined,
        },
        news: null,
      };
      log(`${r.n} is no longer competing with you in ${S.city}.`, 'good');
    }
  }
  S.rival = { ...r, ...mv.rival };
  for (const k of ['fr', 'real', 'giant', 'open', 'since', 'said'] as const)
    if (S.rival[k] === undefined) delete S.rival[k];
  friendMonth(r);
  if (S.rival.fr || r.fr || r.n !== S.rival.n) delete S.rival.priceReplies;
  const n = S.rival.fr ? Open.called(S.rival) : r.n,
    np = S.rival;
  handoverStep();
  partnerMonth();
  /* their price is a move in the same city as yours (link.ts) */
  if (mv.news === 'priceCut') push([{ f: 'price', v: 4 }], 'rival', `${n} cut prices`);
  if (mv.news === 'priceUp') push([{ f: 'price', v: -3 }], 'rival', `${n} raised prices`);
  if (mv.news === 'priceUp')
    log(
      `${n} raised prices to ${Math.round(np.price * 100)}% of normal. Some of their customers are shopping around.`,
      'good',
    );
  if (mv.news === 'priceCut' && !S.pendingEv) {
    if (S.cutPrompt?.name === n && (S.mi || 0) - S.cutPrompt.mi < 9) {
      log(`${n} cut prices to ${Math.round(np.price * 100)}% of normal. Your pricing plan stays in place.`);
      return;
    }
    S.cutPrompt = { name: n, mi: S.mi || 0 };
    const cut = Math.round((1 - np.price) * 100),
      nl = Math.max(0.7, Math.round((lev().price - 0.1) * 100) / 100),
      inv = Math.max(150000, Math.round(mrr() * 0.15));
    S.pendingEv = priceResponse(np, S.mi, lev().price, {
      title: `${n} cuts prices to ${cut}% below normal`,
      text: `${np.fr ? Open.realCut(n) : `Your rival ${n} has noticed you undercutting them and is fighting back.`} Price-sensitive customers will compare. You charge ${Math.round(lev().price * 100)}% of the normal price${lev().disc ? ` with a ${lev().disc}% discount` : ''}.`,
      c: [
        {
          l: `Lower your price to ${Math.round(nl * 100)}%`,
          lev: { price: nl },
          t: 'You keep your customers. Every sale now earns less.',
        },
        {
          l: `Keep your price, improve the product (${money(inv)})`,
          fx: { cash: -inv, hype: 4, morale: 3 },
          t: 'Customers who care about quality stay. Some bargain hunters leave.',
        },
        {
          l: 'Keep your price and wait',
          fx: {},
          t: 'Some customers try them. If your product is better, many come back.',
        },
      ],
    });
    S.pendingEv = Open.cutCard(np, S.pendingEv);
  } else if (mv.news === 'raised')
    log(`${n} raised a new round to fight you for customers. Competition just got tougher.`, 'bad');
  else if (mv.news === 'weakened') log(`${n} is losing customers to you. Your better value is paying off.`, 'good');
  else if (mv.news === 'priceUp') log(`${n} raised its prices back toward normal.`);
}
function closeMonth(rev: any, sal: any, ops: any) {
  if (S.industry?.order) industryClose();
  if (S.broadcast?.stage === 'live' && S.phase === 'hq') {
    const result = settleAir(S, cap());
    if (result) {
      S.users += result.served;
      ap(result.fx, 'Podcast bookings');
      Track.remember(
        S,
        'customers',
        result.text,
        result.served === S.broadcast.target && S.broadcast.answer !== 'air:dodge',
      );
      hbNudge('promise', result.served === S.broadcast.target && S.broadcast.answer !== 'air:dodge' ? 1 : 0, 0.35);
      const { stage, served, target, closed, answer, retry } = S.broadcast;
      S.latestEpisode = { stage, served, target, closed, answer, retry };
      const terms = podcastEvidence(S.latestEpisode, S.mi);
      recordPage('broadcast-' + S.mi, 'After the interview', result.text);
      inboxAdd({
        title: 'Your podcast results',
        from: 'The producer',
        text:
          result.text +
          (terms ? ' For six months, private investors will factor this into new offers. ' + terms.note : ''),
      });
      log(result.text, result.served === S.broadcast.target ? 'good' : 'bad');
    }
  }
  try {
    prepStep();
    chainStep();
  } catch (e) {}
  ledFlush(Math.max(0, (S.mi || 0) - 1));
  /* the month that just ended */ const debtPaid = payLoans(rev) || 0;
  if (rev - sal - ops > 0 && S.phase === 'hq') {
    S.msd = S.msd || {};
    if (!S.msd.prof) {
      S.msd.prof = 1;
      cameo('profit');
      S.album = S.album || [];
      S.album.push({ id: 'prof', t: 'First profitable month', mi: S.mi, sy: S.sy, sm: S.sm });
    }
  }
  const f = S.fin,
    c = f.cur,
    i = S.mi - 1;
  rev = Math.round(rev + (c.sale || 0));
  sal = Math.round(sal);
  ops = Math.round(ops);
  wcStep(rev);
  apStep();
  const other = FIN.otherMovement({
      cash: S.cash,
      start: c.start,
      raised: c.raised,
      debtPaid,
      ebitda: rev - sal - ops,
    }),
    { marketing: mk, infra: inf, office: off, admin: adm } = FIN.splitOps(ops, c.mk),
    pr =
      S.phase === 'hq'
        ? Object.keys(ROLES).reduce((o, r) => {
            const v = Math.round(st(r) * roleSal(r) * cityMul('sal') * salCut());
            if (v) o[r] = v;
            return o;
          }, {} as any)
        : null,
    rec: any = {
      m: dstr(i),
      fy: fyOf(i),
      rev,
      sal,
      ops,
      mk,
      inf,
      off,
      adm,
      pr,
      heads: S.phase === 'hq' ? heads() + staffN() : S.team + 1,
      users: S.users,
      other,
      ebitda: rev - sal - ops,
      pbt: rev - sal - ops + other,
      tax: 0,
      gst: Math.round(rev * gstR()),
      start: Math.round(c.start),
      fund: Math.round(c.raised),
      debt: debtPaid,
      orders: Math.round(c.sale || 0),
      units: unitsOf(rev),
      price: unitPrice(),
    };
  /* dollar businesses: the rate this month and how many dollars were invoiced; exports pay no GST (zero-rated) */
  if (!PK && (PRF().usd || PRF().usdCost)) {
    rec.fx = fxRate();
    if (PRF().usd) {
      rec.usd = SP.dollarsOf(PRF(), rev, rec.fx);
      rec.gst = Math.round(rec.gst * (1 - PRF().usd));
    }
  }
  {
    const L = ledInit(),
      it: any = {};
    let sm = 0;
    for (const k in L.cur) {
      if (LGRP[k]) continue;
      const v = Math.round(L.cur[k]);
      if (v) {
        it[k] = v;
        sm += v;
      }
    }
    const d = other - sm;
    if (d) it[Math.abs(d) <= 5 ? 'round' : 'early'] = d;
    rec.items = it;
    const capex = -Math.round((L.cur.build || 0) + (L.cur.land || 0));
    S.fa = (S.fa || []).filter((x: any) => x.left > 0);
    if (capex > 0) S.fa.push({ a: capex, left: 60 });
    let dep = 0;
    for (const x of S.fa) {
      dep += x.a / 60;
      x.left--;
    }
    dep = Math.round(dep);
    const bs = Math.round((L.cur.wc || 0) + (L.cur.short || 0) + (L.cur.ap || 0));
    rec.bs = bs;
    rec.ap = Math.round(S.ap || 0);
    rec.capex = capex;
    rec.dep = dep;
    rec.oneoff = other + capex - bs;
    rec.upk = bldUpkeep();
    rec.pbt = rec.ebitda + rec.oneoff - dep;
  }
  /* salaries by role are a snapshot of today's team; people who joined mid-month were paid for part of it, so the split is scaled to what was actually paid */ if (
    rec.pr
  ) {
    const t: any = Object.values(rec.pr).reduce((a: any, b: any) => a + b, 0);
    if (t > sal && t > 0) for (const k in rec.pr) rec.pr[k] = Math.round((rec.pr[k] * sal) / t);
  }
  const fy = f.fys[rec.fy] || (f.fys[rec.fy] = { rev: 0, pbt: 0, tax: 0, gst: 0, months: 0 });
  fy.rev += rev;
  fy.sal = (fy.sal || 0) + sal;
  fy.mk = (fy.mk || 0) + mk;
  fy.inf = (fy.inf || 0) + inf;
  fy.off = (fy.off || 0) + off;
  fy.adm = (fy.adm || 0) + adm;
  fy.pbt += rec.pbt;
  fy.gst += rec.gst;
  fy.months++;
  if (((((S.sm || 0) + i) % 12) + 12) % 12 === fyEnd()) {
    const yt = FIN.yearEndTax(fy.pbt, f.loss, PK ? PK.tax : TAXR),
      tx = yt.taxable,
      tax = yt.tax;
    f.loss = yt.lossCarried;
    fy.tax = tax;
    fy.closed = 1;
    rec.tax = tax;
    if (tax > 0) {
      const paid = S.phase === 'hq' ? Math.min(tax, Math.max(0, Math.round(S.cash))) : tax;
      rec.tax = paid;
      if (paid) S.cash -= OUT(paid, 'tax', `Income tax for ${rec.fy}`);
      if (tax > paid) S.ap = (S.ap || 0) + tax - paid;
      log(
        `${rec.fy} closed: income tax of ${money(tax)} on ${money(tx)} of taxable profit${paid < tax ? `. You could only pay ${money(paid)}; the rest is owed` : ' paid'}.`,
        'bad',
      );
      toast(`${rec.fy} closed: income tax ${money(tax)}`);
    } else log(`${rec.fy} closed with no income tax due. Losses carried forward: ${money(f.loss)}.`);
    try {
      yearEndCard(rec.fy, fy, rec);
    } catch (e) {}
  }
  rec.net = rec.pbt - rec.tax;
  rec.end = Math.round(S.cash);
  f.months.push(rec);
  {
    const hq = S.phase === 'hq';
    S.mb = MoraleBook.close(
      S.mb,
      S.morale,
      hq ? 'Day to day at work' : 'Everything else',
      hq ? Pulse.moraleWhy(workplaceNow()) : '',
    );
  }
  if (S.phase === 'hq' && rec.net > 0 && f.months.length >= 3 && f.months.slice(-3).every((m: any) => m.net > 0)) {
    recordPage(
      'profit',
      'Three profitable months',
      'I opened the accounts expecting to find a mistake. Three months in a row, we earned more than we spent.',
    );
  }
  if (S.clim) {
    const H = S.cashH || (S.cashH = []);
    H.push({
      mi: S.mi || 0,
      c: rec.end,
      r: Math.round(rec.rev || 0),
      x: Math.round((rec.sal || 0) + (rec.ops || 0)),
      mo: Math.round(S.morale),
    });
    if (H.length > 240) H.shift();
  }
  if (f.months.length > 36) f.months.shift();
  try {
    const x: any = explainMonth();
    if (x && x.dNet != null && x.lines.length && Math.abs(x.dNet) >= 1000) {
      const t = x.lines[0];
      log(
        `${rec.m}: net ${x.net < 0 ? 'loss' : 'profit'} ${money(Math.abs(x.net))}, ${x.dNet >= 0 ? 'up' : 'down'} ${money(Math.abs(x.dNet))} on last month. Biggest reason: ${t.t.charAt(0).toLowerCase() + t.t.slice(1)} (${t.v > 0 ? '+' : ''}${money(t.v)}).`,
        x.dNet >= 0 ? 'good' : '',
      );
    }
  } catch (e) {}
  {
    const seen = (S.flags.mo = S.flags.mo || {}),
      burn = -(rec.rev - rec.sal - rec.ops + (rec.other || 0)),
      run = burn > 0 ? S.cash / burn : null;
    const m = MOMENTS.find(
      (x) =>
        !seen[x.id] &&
        (() => {
          try {
            return x.when(S, rec, run);
          } catch (e) {
            return false;
          }
        })(),
    );
    if (m) seen[m.id] = 1;
    const mL = m ? m.lines(S) : [],
      mFam = mL.some((l: any) => l && (l[0] === 'amma' || l[0] === 'dad'));
    /* a moment told through a parent is skipped */ if (m && !mFam) {
      /* a story moment has nothing to decide, so it never stops the game: in the garage it arrives as a note on the next card, on the campus as one line in the company feed */ if (
        S.phase === 'garage'
      )
        (S.notes = S.notes || []).push({ title: m.title, lines: mL });
      else {
        const l = mL.find((x: any) => x && x[0] !== 'you') || mL[0];
        if (l) {
          const who =
            l[0] === 'you'
              ? ''
              : l[0] === 'priya' && S.flags.priya !== 'cofounder'
                ? nameOf('opsl')
                : String(nameOf(l[0])).split(' ')[0];
          log(`${m.title}. ${who ? who + ': ' : ''}"${l[1]}"`, 'good');
        }
      }
    }
  }
  c.rev = c.sal = c.ops = c.raised = c.mk = 0;
  c.sale = 0;
  c.units = 0;
  c.start = S.cash;
  ledInit().cur = {};
  if (rec.net > 0) S.profitable = 1;
}
/* ---------- why the numbers changed ----------
   Compares the last two closed months and breaks the change in net profit into its parts:
   units sold, price, other revenue, salaries, marketing, building running costs, other running costs,
   each kind of one-off, depreciation and tax. The parts always add up to the real change.
   Also flags spending that looks too high, with a suggestion for each. */
const CATN: any = {
  sale: 'One-off orders',
  collect: 'Collected from buildings',
  abroad: 'Business abroad',
  hire: 'Hiring fees',
  filing: 'Filings',
  fine: 'Fines',
  legal: 'Legal costs',
  event: 'Events and decisions',
  bonus: 'Bonuses and rewards',
  raid: 'Raids',
  turf: 'The fight for the city',
  intl: 'Expansion abroad',
  venture: 'New ventures',
  acquire: 'Acquisitions',
  buyback: 'Buybacks',
  brand: 'Brand',
  short: 'Bills left unpaid',
  wc: 'Cash tied up in customers and stock',
  ap: 'Overdue bills paid',
  unrec: 'Unrecorded',
  round: 'Rounding',
  early: 'Before the money history began',
};
function explainMonth() {
  const ms = (S.fin && S.fin.months) || [],
    a = ms[ms.length - 1],
    b = ms[ms.length - 2];
  if (!a) return null;
  const L: any = [],
    add = (t: any, v: any, k: any) => {
      v = Math.round(v);
      if (v) L.push({ t, v, k });
    },
    ucf = (x: any) => x.charAt(0).toUpperCase() + x.slice(1),
    u = U();
  const out: any = {
    m: a.m,
    prev: b ? b.m : null,
    net: a.net,
    dNet: b ? a.net - b.net : null,
    lines: L,
    cash: [],
    warn: [],
  };
  if (b) {
    const dRev = a.rev - b.rev;
    if (a.units > 0 && b.units > 0 && a.price > 0 && b.price > 0) {
      const vol = (a.units - b.units) * b.price,
        pr = (a.price - b.price) * a.units;
      {
        const pu = prodInfo().us || 'units';
        add(`${ucf(pu)} sold: ${fmt(b.units)} → ${fmt(a.units)}`, vol, 'rev');
      }
      add(`Price ${a.price >= b.price ? 'up' : 'down'}: ${money(b.price)} → ${money(a.price)} each`, pr, 'rev');
      add('Other revenue (orders, collections, abroad)', dRev - Math.round(vol) - Math.round(pr), 'rev');
    } else add(`Revenue ${dRev >= 0 ? 'up' : 'down'}`, dRev, 'rev');
    add(
      a.heads !== b.heads ? `Salaries: ${b.heads} → ${a.heads} people` : `Salaries ${a.sal >= b.sal ? 'up' : 'down'}`,
      -(a.sal - b.sal),
      'cost',
    );
    const dMk = (a.mk || 0) - (b.mk || 0),
      dUp = (a.upk || 0) - (b.upk || 0);
    add(`Marketing: ${money(b.mk || 0)} → ${money(a.mk || 0)}`, -dMk, 'cost');
    add(`Building running costs: ${money(b.upk || 0)} → ${money(a.upk || 0)}`, -dUp, 'cost');
    add('Other running costs (they rise and fall with sales)', -(a.ops - b.ops - dMk - dUp), 'cost');
    const ia = a.items || {},
      ib = b.items || {},
      ks = new Set([...Object.keys(ia), ...Object.keys(ib)]);
    for (const k of ks) {
      if (['build', 'land', 'wc', 'short', 'ap'].includes(k)) continue;
      add(CATN[k] || ucf(k), (ia[k] || 0) - (ib[k] || 0), 'oneoff');
    }
    add('Depreciation of buildings and land', -((a.dep || 0) - (b.dep || 0)), 'oneoff');
    add('Income tax', -((a.tax || 0) - (b.tax || 0)), 'tax');
    const rest = out.dNet - L.reduce((s: any, x: any) => s + x.v, 0);
    if (rest) add('Rounding', rest, 'oneoff');
    L.sort((x: any, y: any) => Math.abs(y.v) - Math.abs(x.v));
  }
  /* where the cash went, beyond profit */
  const dc = a.end - a.start;
  out.cashChange = dc;
  if (a.capex) out.cash.push({ t: 'Bought buildings and land', v: -a.capex });
  if (a.dep) out.cash.push({ t: 'Depreciation is in profit but costs no cash this month', v: a.dep });
  if (a.bs) out.cash.push({ t: 'Customers yet to pay, stock and overdue bills', v: a.bs });
  if (a.fund) out.cash.push({ t: 'Funding raised or borrowed', v: a.fund });
  if (a.debt) out.cash.push({ t: 'Loan repayments', v: -a.debt });
  /* warnings, each with a suggestion */
  const W = (lvl: any, t: any, d: any, act?: any) => out.warn.push({ lvl, t, d, act: act || '' }),
    rev = Math.max(1, a.rev),
    pct = (v: any) => Math.round((v / rev) * 100);
  if (a.upk && a.upk / rev > 0.15)
    W(
      'warn',
      `Buildings cost ${pct(a.upk)}% of revenue to run`,
      `They cost ${money(a.upk)} a month for power, upkeep and security. Data centres cost the most. Only build or upgrade when you are close to capacity (${fmt(S.users)} of ${fmt(cap())} ${u}).`,
    );
  if (a.capex && a.capex > Math.max(a.rev, 1) * 0.5 && a.net < 0)
    W(
      'warn',
      'Big building spend while losing money',
      `You spent ${money(a.capex)} on buildings and land last month. Each one also adds running costs. Pause building until revenue catches up.`,
    );
  const spend = ['raid', 'event', 'legal', 'acquire', 'venture', 'brand', 'intl', 'fine'].reduce(
    (s, k) => s + Math.min(0, (a.items || {})[k] || 0),
    0,
  );
  if (-spend > rev * 0.3) {
    const big = ['raid', 'event', 'legal', 'acquire', 'venture', 'brand', 'intl', 'fine'].sort(
      (x, y) => ((a.items || {})[x] || 0) - ((a.items || {})[y] || 0),
    )[0];
    W(
      'warn',
      `One-offs took ${pct(-spend)}% of revenue`,
      `The biggest was ${(CATN[big] || big).toLowerCase()}: ${money(-((a.items || {})[big] || 0))}. One-offs don't grow the business by themselves; check they were worth it.`,
    );
  }
  if ((a.items || {}).short > 0)
    W(
      'danger',
      'You ran out of cash and left bills unpaid',
      `${money(a.items.short)} of salaries and bills went unpaid. The team noticed and morale fell. Cut costs or raise money before next month.`,
      'budget',
    );
  if (b && ms.length >= 4) {
    const c = ms[ms.length - 4],
      sg = c.sal > 0 ? a.sal / c.sal - 1 : 0,
      rg = c.rev > 0 ? a.rev / c.rev - 1 : 0;
    if (sg > 0.25 && sg > rg + 0.15)
      W(
        'warn',
        'Salaries are growing faster than revenue',
        `Over three months, salaries grew ${Math.round(sg * 100)}% and revenue ${Math.round(rg * 100)}%. Hire when there's revenue to pay for it.`,
      );
  }
  if (a.ap > 0)
    W(
      'danger',
      `You owe ${money(a.ap)} in overdue bills`,
      `Suppliers slow down, customers leave and investors walk away while bills are unpaid. If you owe more than three months of costs, or stay overdue for four months, creditors take the company. Raise money or cut costs now.`,
      'budget',
    );
  if ((a.items || {}).wc < 0 && -(a.items || {}).wc > Math.max(1, a.rev) * 0.2)
    W(
      '',
      `Growth tied up ${money(-(a.items || {}).wc)} of cash`,
      `Customers who pay later and stock on shelves need cash before sales pay it back. Fast growth can run you out of cash even when you're profitable.`,
    );
  if (a.net > 0 && dc < 0 && a.capex)
    W(
      '',
      'Profitable, but cash went down',
      `You made ${money(a.net)} profit, but ${money(a.capex)} went on buildings and land. Profit spreads that cost over 5 years; cash pays it all at once.`,
    );
  if (b && a.net > 0 && b.net <= 0)
    W(
      'good',
      'You turned profitable',
      L.length
        ? `Mostly thanks to: ${L.filter((x: any) => x.v > 0)
            .slice(0, 2)
            .map((x: any) => x.t.toLowerCase())
            .join(' and ')}.`
        : '',
    );
  return out;
}
function pick(c: any) {
  const r = pick0(c);
  if (!QUIET && S && c && c.l) {
    const d = (S.dna = S.dna || {});
    if (c.odds != null) d.bet = (d.bet || 0) + 1;
    else d.safe = (d.safe || 0) + 1;
    hbNudge('gamble', c.odds != null ? 1 : 0, 0.15);
  }
  return r && typeof r.t === 'string' && r.t.includes('{{') ? { ...r, t: tok(r.t) } : r;
}
/* ---- chances come from the company: a risky choice's odds and a safe choice's size follow what the founder has built ---- */
const DOMRE: any[] = [
  [
    'legal',
    /\b(law|lawyer|legal|tax|court|notice|regulat|complian|licen[cs]e|govern|inspect|fine|gst|audit|filing|police)/i,
  ],
  [
    'money',
    /\b(investor|raise|loan|bank|fund|cash|pay|price|debt|valuation|round|credit|revenue|cost|budget|salary cut)/i,
  ],
  [
    'people',
    /\b(hire|hiring|team|quit|poach|co-?founder|morale|staff|employee|engineer|intern|talent|culture|resign|mentor)/i,
  ],
  [
    'product',
    /\b(launch|build|ship|feature|app|bug|tech|outage|server|product|code|prototype|platform|data|hack|security)/i,
  ],
  [
    'market',
    /\b(customer|marketing|campaign|rival|competitor|brand|viral|press|ad\b|ads\b|influencer|media|deal|partner|sales|discount|offer)/i,
  ],
];
const DOMC = new WeakMap();
function choiceDomain(c: any) {
  if (!c || typeof c !== 'object') return 'general';
  if (DOMC.has(c)) return DOMC.get(c);
  if (c.hire || c.refer || c.alumHire || c.hireOps || c.trust || c.promise) return 'people';
  if (c.stake != null || c.loan || c.bridge || c.fr || c.flag?.angelMet) return 'money';
  if (c.acct || c.lev || c.rv) return 'market';
  // Wording in the outcome must never change the skill tested by the action.
  const t = typeof c.l === 'string' ? c.l : '';
  let d = 'general';
  for (const [k, re] of DOMRE)
    if (re.test(t)) {
      d = k;
      break;
    }
  DOMC.set(c, d);
  return d;
}
const recOf = (d: any) => {
  const r = S && S.rec && S.rec[d];
  return typeof r === 'number' ? r : 0;
};
/** Readiness for this decision. Reasons are shown only after commitment. */
function oddsNow(c: any) {
  if (!c || !c.odds) return null;
  // The angel has already priced growth, cash pressure, crisis history and temperament into this offer.
  if (!S || !S.clim || c.flag?.angelMet === 'negotiated') return { p: c.odds, base: c.odds, why: [] };
  const T = (f: any, d: any) => {
    try {
      return f();
    } catch (e) {
      return d;
    }
  };
  const F = T(() => B2.featuresOf(brainRaw()), null);
  if (!F) return { p: c.odds, base: c.odds, why: [] };
  const d = choiceDomain(c),
    o = B2.oddsFor(c.odds, d, F, recOf(d));
  {
    const pp = S.prep;
    if (
      pp &&
      !pp.used &&
      pp.boost &&
      M &&
      M.k === 'event' &&
      M.e &&
      M.e.c &&
      M.e.c.includes(c) &&
      (S.mi || 0) >= pp.at &&
      evKind(M.e) === pp.ev
    ) {
      o.p = Math.min(0.95, o.p + pp.boost);
      o.why = [{ t: `you had prepared (${pp.l.toLowerCase()})`, s: pp.boost * 4 }, ...o.why];
    }
  }
  return { ...o, d };
}
const whyTxt = (w: any, n = 2) =>
  w
    .slice(0, n)
    .map((x: any) => x.t)
    .join(' and ');
function pick0(c: any) {
  const quote = c.odds ? oddsNow(c) : null,
    prior = S.clim ? recOf(choiceDomain(c)) : 0;
  S.style = S.style || { risk: 0, safe: 0 };
  S.style[c.odds ? 'risk' : 'safe']++;
  if (S.clim) {
    // Remember delivery in this domain. Passing on a decision cannot build expertise.
    const d = choiceDomain(c),
      R = (S.rec = S.rec || {}),
      delivered = c.odds ? clears(quote?.p ?? c.odds) : null;
    if (delivered !== null || Object.values(c.fx || {}).some((v) => typeof v === 'number' && v > 0)) {
      const change = delivered === null ? 0.05 : delivered ? 0.12 : -0.12;
      R[d] = Math.max(-1, Math.min(1, Math.round((prior * 0.85 + change) * 100) / 100));
    }
  }
  if (c.odds) {
    const o = quote,
      p = o ? o.p : c.odds,
      w = clears(p);
    laterAdd(c, w);
    const price = w ? null : betPrice(c);
    return {
      ...(w ? c.win : c.lose),
      ...(price ? { fx: { ...((c.lose && c.lose.fx) || {}), ...price.fx } } : {}),
      luck: verdict(w, o?.why || []),
    };
  }
  laterAdd(c, true);
  /* a safe choice lands bigger or smaller depending on the company (costs stay as agreed) */
  if (S.clim && c.fx && !(S.phase === 'hq' && situationKind(c.fx, c))) {
    const T = (f: any, d: any) => {
      try {
        return f();
      } catch (e) {
        return d;
      }
    };
    const F = T(() => B2.featuresOf(brainRaw()), null),
      d = choiceDomain(c);
    if (F) {
      const z = B2.sizeFor(d, F, prior, 0.5),
        f = Math.round(z.m * 100) / 100;
      if (Math.abs(f - 1) >= 0.12) {
        const fx = { ...c.fx };
        let ch = 0;
        for (const k of ['hype', 'morale', 'users', 'usersPct', 'mrrPct'])
          if (fx[k] > 0) {
            const v = Math.max(1, Math.round(fx[k] * f));
            if (v !== fx[k]) {
              fx[k] = v;
              ch = 1;
            }
          }
        if (ch) {
          const help = z.why.filter(
            (x) => (f < 1 ? x.s < 0 : x.s > 0) && (mom() != null || !/^revenue is (falling|growing)$/i.test(x.t)),
          );
          return {
            ...c,
            fx,
            luck:
              (f < 1 ? 'It worked, but less than you hoped.' : 'It went better than expected.') +
              (help.length ? ` ${f < 1 ? 'It hurt that' : 'It helped that'} ${whyTxt(help)}.` : ''),
          };
        }
      }
    }
  }
  return c;
}

/* ---------- the early months ---------- */
function resolveMonth__() {
  const i: any = sec();
  const exposed = garageInspections().filter((r) => r.active);
  function inspect(id: string) {
    const rule = exposed.find((r) => r.id === id);
    return rule && !S.reg[id] && rng() < rule.chance ? rule.amount : 0;
  }
  const gr =
    0.11 *
    (S.hype / 50 + 0.15) *
    i.g *
    (1 + aff()) *
    (S.morale < 30 ? 0.4 : 1) *
    (1 - 0.2 * crowd()) *
    growthMul() *
    eveningsOnly(S) *
    ((S.chx && S.chx.g) || 1);
  const nu = Math.round(S.users * gr + 10 + S.team * GARAGE_TEAM_NU + lev().budget / cacV());
  const churn = S.morale < 30 ? Math.round(S.users * 0.06) : 0;
  S.users = Math.max(0, S.users + nu - churn);
  const rev = mrr(),
    bn = burn(),
    cg = cogs(rev);
  S.cash += ACC(rev, salG(), bn - salG());
  const pay = jobSalary(S);
  S.cash += IN(pay, 'bonus', 'Salary from your day job');
  S.hype = Math.round(S.hype * 0.88 + 3);
  mood(-3, 'Another month of long hours');
  S.month++;
  stat('month');
  S.mi = S.month - 1;
  alUse();
  const pipe0 = S.pipeU || 0;
  climStep();
  const piped = Math.max(0, pipe0 - (S.pipeU || 0));
  ageMonth();
  S.hist.push(rev);
  S.peak = Math.max(S.peak, rev);
  const pen: any = [];
  for (const id in S.reg) {
    const g: any = S.reg[id];
    if (!g.ok && !g.hq && S.month >= g.at) {
      g.ok = 1;
      log(`Approved: ${RG(id).name}.`, 'good');
    }
  }
  const fine = (amt: any, msg: any) => {
    S.cash -= OUT(amt, 'fine', msg);
    pen.push(msg + ` (−${money(amt)})`);
    log(msg, 'bad');
  };
  if (isDue(RG('gst'))) S.gstDue = S.gstDue || S.month;
  /* three months from crossing the limit to apply, and nothing is charged while the application is with the department */ if (
    isDue(RG('gst')) &&
    !S.reg.gst &&
    S.month - S.gstDue >= 3
  )
    fine(
      Math.max(10000, Math.round(rev * 0.18)),
      `You crossed the sales-tax limit without registering (${RG('gst').name}). Tax, interest and a late-registration penalty are piling up.`,
    );
  const foodFine = inspect('fssai');
  if (foodFine) {
    fine(foodFine, `A food safety officer found you selling without this done: ${RG('fssai').name}.`);
    S.users = Math.round(S.users * 0.9);
  }
  const labelFine = inspect('lm');
  if (labelFine) fine(labelFine, `An inspector fined you for missing label declarations (${RG('lm').name}).`);
  if (isDue(RG('post')) && S.month >= (S.reg.incorp.at || 0) + 6)
    fine(
      50000,
      `You missed the deadline for ${RG('post').name}. Penalties apply and you can't borrow until it is fixed.`,
    );
  const shopFine = inspect('se');
  if (shopFine) fine(shopFine, `A labour inspector fined you for operating without this done: ${RG('se').name}.`);
  const orders = Math.round(S.fin.cur.sale || 0);
  S.fin.cur.mk = lev().budget;
  closeMonth(rev, salG(), opsG() + cg + lev().budget);
  return { nu: nu + piped, churn, rev: rev + orders, bn, pen, ...(pay ? { pay } : {}) };
}
function choose(i: any) {
  const card = cardById(S.card);
  if (!card) return;
  const ch = card.c[i];
  if (ch.need && !done(ch.need)) return toast(`First complete: ${RG(ch.need).name}`);
  S.notes = [];
  setDEED([ch.l || '', ch.t || '']);
  const label = choiceLabel(ch),
    price = priceNow(ch.fx, ch);
  let r = pick(ch);
  {
    if (price) r = { ...r, fx: { ...r.fx, ...price.fx }, t: `${r.t} It had a price: ${price.why}.` };
  }
  if (card.id === 'copycat' && done('tm'))
    r = {
      ...r,
      fx: { ...r.fx, hype: (r.fx.hype || 0) + 5 },
      t: r.t + ' Your trademark filing also let you send them a legal notice over their look-alike name.',
    };
  if (card.covid) r = covidFx(r);
  {
    const f2 = r.flag || ch.flag;
    if (f2) setFlags(f2);
  }
  tradeHit(card.title, r.shock || ch.shock);
  feedFight(ch, r, card.title, card.text);
  marketPrep(ch.mkt);
  finishMonth(card, label, r);
}
function finishMonth(card: any, pickL: any, r: any) {
  if (card.pilotStep === 1 && !S.flags.pilot) S.flags.pilotClosed = 'custom';
  if (card.pilotStep === 2 && !S.flags.pilotClosed) S.flags.pilotClosed = 'custom';
  // Only a signed, server-generated term sheet issues shares. Custom moves still advance the story.
  if (card.beat === 'rival') {
    S.openingRevenue = mrr();
    if (!S.flags.rivalMet) setFlags({ rivalMet: 'custom' });
  }
  if (card.beat === 'crisis') {
    if (!S.flags.crisisMet) setFlags({ crisisMet: 'custom' });
    if (S.flags.pilot && !S.flags.pilotClosed) setFlags({ pilotClosed: 'custom' });
    const first = foundingEmployee();
    if (first && S.flags.crisisMet === 'hands') {
      first.trust = clamp(first.trust + 5);
      first.xp = (first.xp || 0) + 1;
      personRemember(first, {}, { m: 'trusted me with the first customer crisis', trust: 5 }, false);
    }
  }
  if (card.beat === 'angel') {
    if (card.angel) S.firstAngelId = card.angel.id;
    if (!S.flags.angelMet) setFlags({ angelMet: 'custom' });
    if (r.stake > 0 && r.fx?.fund > 0) {
      const amount = r.fx.fund;
      capInit();
      dilute(r.stake / 100);
      S.cap!.push({
        n: card.angel?.name || 'First angel',
        p: r.stake,
        kind: 'inv',
        round: 'Angel',
        amt: amount,
        liq: 0,
        part: false,
        ratchet: 'none',
        board: false,
        inst: 'Equity',
        pre: Math.round((amount * 100) / r.stake) - amount,
      });
      syncOwn();
    }
  }
  if (card.id === 'cofounder' && S.sector === 'coffee' && r.fx?.team)
    r = { ...r, t: castName(S, 'priya') + ' takes the morning roast. You have time to visit buyers.' };
  const own0 = S.own;
  const fx0 = ap(r.fx || {}, card.title);
  if (card.id === 'cofounder' && r.verdict) {
    r = {
      ...r,
      t: partnerResult(castName(S, 'priya'), S.flags.priya === 'cofounder', own0, S.own, S.sector === 'coffee'),
    };
  }
  if (card.beat && ['rival', 'crisis', 'angel'].includes(card.beat)) {
    recordPage('opening-' + card.beat, card.title, r.t);
    if (card.beat === 'angel' && r.stake > 0)
      celebrate('round', 'First investment · ' + money(r.fx.fund), S.co + ' · ' + S.own + '% yours');
  }
  if (card.id === 'cofounder' && S.flags.priya === 'cofounder')
    recordPage(
      'partner',
      'Two founders',
      'You trusted me with ' + (Math.round(own0 - S.own) || 40) + '%. Tonight I’ll take the late calls.',
      'priya',
      castName(S, 'priya'),
    );
  if (card.id === 'cofounder' && S.flags.priya === 'declined')
    recordPage('partner', 'Going solo', 'I kept my shares. I kept the late calls, too.');
  albumAdd(card.learn, card.title);
  const rep = resolveMonth(),
    read = firstRead();
  S.out = {
    t: r.t,
    luck: r.luck || '',
    fx: fx0 || {},
    rep,
    pick: pickL,
    learn: card.learn || '',
    ...(read ? { read } : {}),
  };
  if (card.id !== 'ai' && card.id !== 'arc') S.used.push(card.id);
  if (/Indian languages/.test(pickL)) S.vern = 1;
  if (card.y) S.eraSeen.push(card.id);
  remember(card.title, pickL, r.t);
  log(
    `${dstr(S.mi - 1)}: ${card.title}. ${r.t}`,
    String(r.luck || '').startsWith('It did not pay off') || r.verdict === 'bad' ? 'bad' : '',
  );
  snd(rep.pen.length ? 'bad' : 'click');
  save();
  render();
  /* the rival's month (systems/race.ts) */
  inStream('race', raceMonth);
}
/* where the founder stands today, for the garage cards' fit rules (garage-fit.ts) */
function garagePos(): GarageFit.Pos {
  const T = (f: any, d: any) => {
    try {
      const v = f();
      return v == null || Number.isNaN(v) ? d : v;
    } catch (e) {
      return d;
    }
  };
  return {
    mi: S.mi || 0,
    users: S.users || 0,
    U: U(),
    cash: S.cash,
    money,
    runway: T(() => runwayM(), 99),
    hype: S.hype,
    morale: S.morale,
    team: S.team || 0,
    cof: S.flags?.priya === 'cofounder',
    office: !!S.flags?.office || paidPlace(S),
    investors:
      !!S.listed ||
      (S.cap || []).some((x: any) => x.kind === 'inv') ||
      S.flags?.bank === 'bridge' ||
      S.flags?.meera === 'investor',
    month: ((((S.sm || 0) + (S.month || 1) - 1) % 12) + 12) % 12,
    city: S.city,
  };
}
function scriptedCard() {
  const lossOK = (c: any) =>
      !(c.c || []).some((o: any) =>
        [o.fx, o.win && o.win.fx, o.lose && o.lose.fx].some(
          (f: any) => f && f.users < 0 && -f.users > (S.users || 0) * 0.6,
        ),
      ),
    fits = (c: any) =>
      lossOK(c) &&
      (!c.when || c.when(S)) &&
      (!c.city || c.city === S.city) &&
      (!c.sec || c.sec === S.sector) &&
      (!c.grp || c.grp === sec().grp) &&
      (!c.need || done(c.need));
  const pos = garagePos(),
    /* asked only when it fits the founder's position, with two answers within reach */
    fitsNow = (c: any) => GarageFit.reason(c.id, pos) !== null && GarageFit.affordable(c, S.cash),
    all = [...G, ...LCARDS()].filter((c) => indOK(c) && fits(c));
  let pool = all.filter((c) => fitsNow(c) && !S.used.includes(c.id));
  if (!pool.length) {
    /* nothing new fits: a card from long ago that fits today comes before a new one that does not */
    const recent = S.used.slice(-6);
    pool = all.filter((c) => fitsNow(c) && c.id !== S.card && !recent.includes(c.id));
    if (!pool.length) pool = all.filter((c) => !S.used.includes(c.id));
    if (!pool.length) {
      S.used = [];
      pool = all.filter((c) => c.id !== S.card);
    }
  }
  /* the brain aims the garage too: a card about the company's weakest spot (or its best strength) is likelier */
  if (S.clim && pool.length > 1) {
    brainBeat();
    const w = pool.map((c) => brainW(c)),
      tot = w.reduce((a, b) => a + b, 0);
    let x: any = rng() * tot;
    for (let i = 0; i < pool.length; i++) {
      x -= w[i];
      if (x <= 0) {
        S.cardWhy = cardCause(pool[i]) || brainWhy(pool[i]);
        return pool[i].id;
      }
    }
  }
  const pc = pool[rnd(pool.length)];
  S.cardWhy = cardCause(pc);
  return pc.id;
}
function cardCause(c: any) {
  try {
    if (c && c.cause) return `Why now: ${c.cause(S)}.`;
    const why = c && GarageFit.reason(c.id, garagePos());
    return why ? `Why now: ${why}.` : '';
  } catch (e) {
    return '';
  }
}
function nextMonth() {
  const r = nextMonth0();
  if (S.phase === 'garage') raceNews();
  if (!M && S.phase === 'garage') runwayCheck();
  return r;
}
function nextMonth0() {
  S.out = null;
  {
    const b = burn() - mrr();
    if (b > 0 && S.cash > 0 && S.cash < b * (les('cash') ? 6 : 2) && !S.lowWarn) {
      S.lowWarn = 1;
      toast(
        `Careful: only about ${Math.max(1, Math.floor(S.cash / b))} ${Math.floor(S.cash / b) > 1 ? 'months' : 'month'} of cash left. Pick cheaper options or grow revenue.`,
      );
    }
  }
  if (S.cash < 0 && !S.rescued && S.month <= 24) {
    S.rescued = 1;
    setM({
      k: 'scene',
      title: 'The bank balance is red',
      lines: [
        [
          'you',
          (S.team || 0) > 0
            ? 'The account is overdrawn. Salaries are due Monday.'
            : 'The account is overdrawn. Rent and the cloud bill are due Monday.',
        ],
        S.flags.priya === 'cofounder'
          ? [
              'priya',
              'You could break your own fixed deposit. Or we both freelance nights for a few months. It will hurt, but we keep going.',
            ]
          : [
              'you',
              'I could break my own fixed deposit. Or freelance nights for a few months. It will hurt, but the company keeps going.',
            ],
      ],
      choices: [
        {
          l: 'Break your fixed deposit (back up to ₹6 lakh)',
          fx: { fund: 600000 - S.cash, morale: -8 },
          flag: { fd: 1 },
          t:
            (S.team || 0) > 0
              ? 'The last of your personal safety net goes into the company account. Salaries go out on Monday.'
              : 'The last of your personal safety net goes into the company account. The bills get paid on Monday.',
        },
        {
          l: 'Freelance nights (back up to ₹4 lakh, exhausting)',
          fx: { fund: 400000 - S.cash, morale: -12, hype: 3 },
          t: 'Three months of 2 am work for other people. Your personal savings stay untouched, and two clients later ask about your product.',
        },
        { l: 'Shut it down', fx: {}, shut: 1, t: 'You close the company.' },
      ],
    });
    return drawCard();
  }
  if (S.cash < 0 && S.clim && !S.lastChance) {
    S.lastChance = 1;
    const b = Math.max(50000, Math.round((Math.max(burn() - mrr(), burn() * 0.5) * 3) / 1000) * 1000),
      amt = b - S.cash;
    setM({
      k: 'event',
      e: {
        title: 'Last chance',
        text: `The account is ${money(-S.cash)} overdrawn and the family money is gone. You can borrow one more time, take outside work to keep the lights on, or close the company with your head held high.`,
        c: [
          {
            l: `Emergency loan (${money(amt)}, about 30% a year)`,
            loan: { k: 'debt', amt, ...amort(amt, 0.3, 12) },
            fx: { morale: -6 },
            t: 'The money arrives in two days. So will the repayments, every month.',
          },
          {
            l: 'Take a consulting contract for three months',
            fx: { cash: amt, morale: -15, usersPct: -10, hype: -6 },
            t: "You build someone else's product by day and yours at night. Some customers notice.",
          },
          { l: 'Close the company', shut: 1, fx: {}, t: 'You close the company.' },
        ],
      },
    });
    return drawCard();
  }
  if (S.cash < 0) return end('broke');
  if (S.morale <= 0) return end('burnout');
  if (mrr() >= GOALS[0].at) {
    const n = unlockNeeds();
    if (!n.length) return unlockHQ();
    if (!S.gateMsg) {
      S.gateMsg = 1;
      log(
        `₹1 crore ARR! But investors\' due diligence found gaps: ${n.map((id: any) => RG(id).name).join(', ')}. Complete them in the Playbook to unlock your campus.`,
        'bad',
      );
      toast('Complete your setup checklist to unlock the campus');
    }
  }
  drawCard();
}
/* the month's card is drawn even when a cash rescue opens first, so last month's card never plays twice */
// A founder's first contract comes back for renewal. Use the existing arc
// payload so the client receives the exact options and prices the server resolves.
function pilotDecision() {
  const f = S.flags;
  if (!S.clim || !f?.pilotStart || f.pilotClosed || S.phase !== 'garage') return null;
  const joined = f.priya === 'cofounder';
  const partner = joined ? castName(S, 'priya') : 'you';
  const district = S.city;
  const rival = S.rival?.n || castName(S, 'kabir');
  const contact =
    (
      {
        student: 'Your campus alumni group',
        heir: 'A supplier your family trusts',
        returnee: 'A local business association',
        serial: 'An old customer',
        quit: 'A former colleague',
        laidoff: 'A former teammate',
        sidehustle: 'A friend outside work',
      } as Record<string, string>
    )[S.origin] || 'A customer';
  const costName = launchCost(S.sector);
  const arc = { name: 'The first contract', step: 1, of: 2 };
  if (!f.pilot) {
    if (S.mi < 1 || S.mi > 6) return null;
    const spend = Math.max(1000, Math.round((opsG() * 0.4) / 1000) * 1000);
    const referral = S.firstOrder?.personal;
    const count = Math.max(6, Math.round(S.users * 0.18)) + (referral ? 3 : 0);
    return {
      id: 'arc',
      pilotStep: 1,
      arc,
      title: 'Would you pay to win this deal?',
      text: `${referral ? S.firstOrder.buyer + ' introduces you to a buyer in ' + district + '. Three more people want in after your personal help.' : contact + ' introduces you to a buyer in ' + district + '.'} They want free ${costName}. ${joined ? partner + ' can handle a small trial while you run the business.' : 'You would have to handle every request alone.'}`,
      c: [
        {
          l: `Cover ${costName} for ${money(spend)}`,
          fx: { cash: -spend, users: count, hype: 3 },
          flag: { pilot: 'paid' },
          t: `They sign. The buyer circles “free ${costName}” and asks if it also applies to the next group.`,
        },
        {
          l: 'Run a smaller pilot yourself',
          fx: { users: Math.ceil(count / 3), morale: joined ? -2 : -6 },
          flag: { pilot: 'small' },
          t: joined
            ? `${partner} takes support. You ship on time, but the buyer asks for a bigger rollout.`
            : 'You handle every call. The trial works, but other orders have to wait.',
        },
        {
          l: `Split the cost of ${costName}`,
          fx: { cash: -Math.round(spend / 2), users: Math.ceil(count * 0.65), morale: -2 },
          flag: { pilot: 'split' },
          t: 'The buyer pays half and agrees to a smaller launch. They ask you to put a limit on future costs.',
        },
      ],
      learn:
        'Paying to bring in customers uses cash now. Compare that cost with the profit those customers generate over time.',
    };
  }
  if (S.mi < f.pilotAt + 2) return null;
  if (f.pilot === 'split') {
    const cap = Math.max(1000, Math.round((opsG() * 0.16) / 1000) * 1000);
    return {
      id: 'arc',
      pilotStep: 2,
      arc: { ...arc, step: 2 },
      title: 'Who pays for the next group?',
      text: `The ${district} buyer brings twice the group you expected. They remember agreeing to split the bill. Will you put a cap on your share?`,
      c: [
        {
          l: 'Keep splitting every invoice',
          fx: { cash: -2 * cap, usersPct: 11, hype: 2 },
          flag: { pilotClosed: 'expand' },
          t: 'The whole group joins. Your share of the bill doubles with it.',
        },
        {
          l: 'Cap the subsidy',
          fx: { cash: -cap, usersPct: 6, morale: 3 },
          flag: { pilotClosed: 'protect' },
          t: 'The buyer accepts a smaller rollout. Your team knows what it can spend.',
        },
      ],
      learn: 'A percentage is an open-ended commitment. A cash cap limits what faster growth can cost.',
    };
  }
  const paid = f.pilot === 'paid',
    cost = Math.max(1000, Math.round((opsG() * 0.25) / 1000) * 1000);
  return {
    id: 'arc',
    pilotStep: 2,
    arc: { ...arc, step: 2 },
    title: paid ? 'They want the discount again' : 'The pilot has a waiting list',
    text: paid
      ? `You covered ${costName} in ${district}. Now the buyer wants the same deal for another group. ${rival} has offered to match it.`
      : `The buyer remembers the hands-on pilot in ${district}. They want a full rollout before Friday. ${joined ? partner + ' says the team needs help.' : 'Your support queue is already full.'}`,
    c: [
      {
        l: paid ? `Renew the offer for ${money(cost)}` : `Bring in help for ${money(cost)}`,
        fx: { cash: -cost, usersPct: paid ? 12 : 9, hype: 2 },
        flag: { pilotClosed: 'expand' },
        t: paid
          ? 'The second group signs at the same price. You still have to prove that customers will pay full price.'
          : 'With help on support, the rollout lands before Friday.',
      },
      {
        l: paid ? 'Hold your price' : 'Roll out in stages',
        fx: paid ? { usersPct: -3, morale: 3 } : { usersPct: 3, morale: 4 },
        flag: { pilotClosed: 'protect' },
        t: paid
          ? `Some of the group switch to ${rival}. You keep your cash and stop subsidising new signups.`
          : 'Only the first group goes live this week. The team clears the backlog.',
      },
    ],
    learn: paid
      ? 'A discount can become the price a buyer expects. Set an expiry date before you offer one.'
      : 'A slower rollout can protect service quality when hiring ahead of demand would stretch cash.',
  };
}
// The first customer returns with a problem caused by the response to the rival.
// A pilot renewal is resolved here too, so it never comes back as a second, unrelated crisis.
function openingCrisis() {
  const f = S.flags,
    buyer = S.firstOrder.buyer,
    rival = S.rival?.n || 'the competition';
  const pilot = f.pilot && !f.pilotClosed ? f.pilot : null;
  const person = foundingEmployee();
  const price = f.rivalMet === 'price',
    service = f.rivalMet === 'service';
  const help = person?.n || (f.priya === 'cofounder' && !S.cofLeft ? castName(S, 'priya') : '');
  const problem = price
    ? 'The launch discount spread beyond the first group. Every new request now costs you money.'
    : service
      ? 'Your personal calls worked. Now everyone expects an immediate reply and the queue has doubled.'
      : f.rivalMet === 'ignore'
        ? rival + ' is offering free setup. Customers who never heard back from you are asking to leave.'
        : rival + ' just posted a lower price and your first customers are asking what happens next.';
  const request =
    pilot === 'paid'
      ? 'You covered setup last time. Does that still apply to the next group?'
      : pilot === 'split'
        ? 'We agreed to split the bill. Can you still pay half if the group doubles?'
        : pilot === 'small'
          ? 'Our whole group wants in by Friday. Can we still count on personal help?'
          : 'My friends are about to switch. What should I tell them tonight?';
  const cost = Math.max(
    1000,
    Math.round((opsG() * (pilot === 'paid' ? 0.4 : pilot === 'split' ? 0.2 : price ? 0.3 : 0.16)) / 1000) * 1000,
  );
  const flag = (v: string) => ({
    crisisMet: v,
    ...(pilot ? { pilotClosed: v === 'rescue' ? 'expand' : 'protect' } : {}),
  });
  const experienced = S.priorChoice === 'service';
  const teamwork = Math.max(1, (person?.tr === 'loyal' ? 2 : help ? 4 : 8) - (experienced ? 2 : 0));
  return {
    id: 'arc',
    beat: 'crisis',
    title: buyer + ' needs an answer tonight',
    text:
      `${problem} “${request}”` +
      (experienced ? ' Your old customer call list from ' + S.prevCo + ' makes the backlog easier to split.' : ''),
    c: [
      {
        l: `Cover the extra cost · ${money(cost)}`,
        fx: { cash: -cost, usersPct: 12, hype: 2 },
        flag: flag('rescue'),
        t: `${buyer} stays and brings the next group. You paid for the extra capacity.`,
      },
      {
        l:
          (help ? 'Split the backlog with ' + help : 'Work through the backlog yourself') +
          ' · −' +
          teamwork +
          ' morale',
        fx: { morale: -teamwork, usersPct: person?.tr === 'ambitious' ? 9 : 6 },
        flag: { ...flag('hands'), backlogHelper: help },
        t:
          (help ? help + ' takes the first shift. ' : 'You work past midnight. ') +
          buyer +
          ' agrees to a smaller rollout and keeps the group together.',
      },
      {
        l: 'Set a firm limit and risk losing customers',
        fx: { usersPct: -6, morale: 4 },
        flag: flag('limit'),
        t: `${buyer} appreciates the honest answer. Some of the group switch to ${rival}.`,
      },
    ],
    learn: 'Revenue can grow while cash runs out. A limit on what you promise each buyer protects the next payroll.',
  };
}

import { angelResponse } from '../engine2/brain/angel.ts';

function angelMeeting() {
  const f = S.flags,
    base = S.openingRevenue,
    latest = mrr();
  const growth = base > 0 ? Math.round((latest / base - 1) * 100) : null;
  const growing = growth != null && growth >= 15;
  const tight = netBurn() > 0 && S.cash < 2 * netBurn();
  const kept = f.crisisMet === 'rescue' || f.crisisMet === 'hands';
  const pct = 10 + (tight ? 2 : 0) - (growing ? 1 : 0) - (kept ? 1 : 0);
  const amt = Math.max(1000000, Math.round((burn() * 6) / 100000) * 100000);
  const counterPct = pct - 3 - (S.priorChoice === 'counter' ? 1 : 0);
  const standard = Math.round((amt * (growing && kept ? 0.8 : tight ? 0.5 : 0.65)) / 1000) * 1000;
  const response = S.firstOrder ? angelResponse(f, f.backlogHelper) : null;
  const change = response ? Math.round((amt * response.points) / 100 / 1000) * 1000 : 0;
  const counterAmt = standard + change;
  const context =
    f.crisisMet === 'hands'
      ? 'You cleared the backlog without buying extra capacity.'
      : f.crisisMet === 'rescue'
        ? 'You paid to keep the customer group together.'
        : f.crisisMet === 'limit'
          ? 'You protected cash but lost some of the group.'
          : 'I have been following your sales.';
  const evidence = [
    ...(response
      ? [
          `Smaller cheque: ${money(standard)} ${change > 0 ? '+' : '−'} ${money(Math.abs(change))} = ${money(counterAmt)} at the same ${counterPct}% stake. ${response.reason}`,
        ]
      : []),
    ...(S.priorChoice === 'counter'
      ? ['Your negotiation at ' + S.prevCo + ' saves another point on the counteroffer']
      : []),
    growth == null
      ? 'No comparable revenue yet'
      : `Monthly revenue ${growth > 0 ? '+' : ''}${growth}% since the rival arrived`,
    growing ? 'Growth earned 1 point less dilution' : '15% growth earns 1 point less dilution',
    ...(kept ? ['Keeping the group earned 1 point less dilution'] : []),
    ...(tight ? ['Under two months of runway adds 2 points'] : []),
  ];
  function terms(cash: number, stake: number, decision: string) {
    return {
      l: `${money(cash)} for ${stake}%`,
      stake,
      fx: { fund: cash },
      flag: { angelMet: decision },
      t: `The angel wires ${money(cash)} to ${S.co} for ${stake}%. You retain ${Math.round((S.own * (100 - stake)) / 10) / 10}%.`,
    };
  }
  return {
    id: 'arc',
    beat: 'angel',
    ...(!PK ? { angel: Partners.firstAngel(S, hash) } : {}),
    title: 'Your first investment offer',
    evidence,
    text: response
      ? `“${response.reason} For ${counterPct}%, I’ll offer ${money(counterAmt)}. That’s ${money(Math.abs(change))} ${change > 0 ? 'more' : 'less'} than I planned.”`
      : `“${context} I can put ${money(amt)} into ${S.co} for ${pct}%. I’ll take a smaller stake for a smaller cheque.”`,
    c: [
      terms(amt, pct, 'took'),
      counterBid(terms(counterAmt, counterPct, 'negotiated'), {
        growing,
        kept,
        tight,
        angel: !PK ? Partners.firstAngel(S, hash) : undefined,
      }),
      {
        l: 'Decline funding',
        stake: 0,
        fx: { morale: 3 },
        flag: { angelMet: 'declined' },
        t: 'You decline the cheque. Everyone keeps their current stake.',
      },
    ],
    learn:
      'New shares dilute every existing shareholder. A smaller cheque preserves ownership but leaves less time to reach the next milestone.',
  };
}

/* The angel weighs growth, customer retention, prior negotiation and cash pressure. */
function counterBid(term: any, x: { growing: boolean; kept: boolean; tight: boolean; angel?: any }) {
  const who = x.angel?.name || 'The angel';
  const p = Math.max(
    0.25,
    Math.min(
      0.85,
      0.6 +
        (x.growing ? 0.15 : 0) +
        (x.kept ? 0.1 : 0) -
        (x.tight ? 0.25 : 0) +
        (S.priorChoice === 'counter' ? 0.05 : 0) +
        (x.angel?.temper?.d || 0),
    ),
  );
  return {
    ...term,
    odds: Math.round(p * 100) / 100,
    hint: x.angel?.temper?.hint || '',
    win: { ...term, t: term.t + ` ${who} agrees, and will remember that you pushed.` },
    lose: {
      l: term.l,
      stake: 0,
      fx: {},
      flag: { angelMet: 'walked' },
      t: `${who} walks away. “I gave you a fair number.” There is no cheque, and no second offer.`,
    },
  };
}
import { challenger, validRivalChoice } from './systems/first-rival.ts';
const rivalAim = () => FirstRead.aim(S.rival?.opening?.style, climH('aim'));
/* a month after the first rival opened, its plan happens: once, and only if the founder was shown the signs */
function firstRead() {
  const q = S.read1;
  if (!q || q.done || S.phase !== 'garage' || !S.flags?.rivalMet) return null;
  /* the answer to the rival closes the first month, the next decision the second */
  q.k = (q.k || 0) + 1;
  if (q.k < 2) return null;
  q.done = 1;
  if (!S.rival || S.rival.fr || S.rival.n !== q.n || S.cash < 0) return null;
  const v = FirstRead.outcome(rivalAim(), S.flags.rivalMet, q.n),
    fx = ap(v.fx, v.title) || {};
  if (S.flags.rivalMet !== 'custom') {
    const R = (S.reads = S.reads || { n: 0, ok: 0 });
    R.n++;
    if (v.ok) R.ok++;
  }
  log(`${v.title}. ${v.text}`, v.ok ? 'good' : '');
  return { ok: v.ok ? 1 : 0, title: v.title, text: v.text, fx };
}
function openingBeat() {
  const f = S.flags || (S.flags = {});
  if (!S.clim || S.phase !== 'garage' || f.angelMet || S.goal) return null;
  const ready = S.firstOrder ? S.mi >= 1 && f.priya && (!f.pilotStart || f.pilot || f.pilotClosed) : S.mi >= 2;
  if (!f.rivalMet && ready) {
    if (!S.rival) S.rival = { ...rivalS(), n: RIV() };
    S.rival.opening = challenger(S, climH);
    const r = S.rival.n,
      spend = Math.max(10000, Math.round((burn() * 0.25) / 1000) * 1000),
      u = Math.max(8, Math.round((S.users || 0) * 0.12));
    /* what the rival is really after can be worked out from three things on the card (mind/first-read.ts) */
    const signs = FirstRead.signs(rivalAim(), r, (k) => climH('read' + k));
    S.read1 = { n: r };
    const early = foundingEmployee(),
      loyal = early?.tr === 'loyal',
      ambitious = early?.tr === 'ambitious';
    return {
      id: 'arc',
      beat: 'rival',
      title: `${r} launches in ${S.city}`,
      text: `${r} opened this week with the same idea, a funded team and a launch offer at a lower price. ${S.firstOrder ? S.firstOrder.buyer + ' forwarded the offer. “Can you match this?”' : 'Two early customers have asked whether you will match it.'} That offer is what everyone can see. It may not be the plan.`,
      signs,
      c: [
        {
          l: `Match their launch offer for a month (${money(spend)})`,
          fx: { cash: -spend, users: ambitious ? u + 5 : u, hype: 2 },
          flag: { rivalMet: 'price' },
          t: ambitious
            ? `${early.n} wins extra sign-ups by explaining the offer in person.`
            : `Your ${U()} stay. ${r} notices you did not blink.`,
        },
        {
          l: loyal ? 'Split customer calls with ' + early.n : 'Call every early customer yourself',
          fx: { morale: loyal ? 0 : -3, hype: 4, users: Math.ceil(u / 2) },
          flag: { rivalMet: 'service' },
          t: loyal
            ? `${early.n} takes half the calls. Nobody needs to work late.`
            : `It takes two late nights. Customers remember who picked up the phone first.`,
        },
        {
          l: 'Leave the offer alone and bring your next launch forward',
          fx: { morale: 2 },
          flag: { rivalMet: 'ignore' },
          t: `You ship your next feature. ${r} keeps running ads in your neighbourhood.`,
        },
      ],
      learn:
        'The loudest part of a launch is often not the plan. Ask what each thing a rival does would be for, then protect that.',
    };
  }
  if (!f.rivalMet) return null;
  if (S.firstOrder && !f.crisisMet) return openingCrisis();
  return angelMeeting();
}
function drawCard__() {
  S.cardWhy = '';
  // Honour an explicit introduction before drawing the normal sector queue.
  if (S.mi === 1 && S.flags?.pilotStart && !S.flags.pilot) {
    const deal = pilotDecision();
    if (deal) {
      S.arcCard = deal;
      S.card = 'arc';
      return (save(), render());
    }
  }
  // Finish the connected opening without queuing a sector event between the customer's call and the answer.
  {
    const beat = openingBeat();
    if (beat) {
      S.arcCard = beat;
      S.card = 'arc';
      return (save(), render());
    }
  }
  const era = eraDue();
  if (era) {
    S.card = era.id;
    return (save(), render());
  }
  /* a founder with a day job hears from the manager, then from HR, before any other story gets its turn (day-job.ts) */
  {
    const job = jobSalary(S) ? arcDue().find((e) => String(e.id).startsWith('tw_job')) : null;
    if (job) {
      S.arcCard = { ...arcEvent(job), id: 'arc' };
      S.card = 'arc';
      return (save(), render());
    }
  }
  /* the garage's one scare: the month the biggest customer pays late (late-payment.ts) */
  if (LP.due({ phase: S.phase, month: S.month || 0, cash: S.cash, used: S.used || [] }) && indOK(cardById(LP.ID))) {
    S.card = LP.ID;
    S.cardWhy = cardCause(cardById(LP.ID));
    return (save(), render());
  }
  /* queued cards (sector card, home-city card, live cards): one whose own condition has gone is dropped, one that does not
     fit the founder's position yet (garage-fit.ts) waits in the queue */
  {
    S.q = S.q.filter((id: any) => {
      const c = id === 'live' ? null : cardById(id);
      return id === 'live' || (c && (!c.when || c.when(S)));
    });
    const pos = garagePos(),
      at = S.q.findIndex((id: any) => {
        if (id === 'live') return true;
        const c = cardById(id);
        return GarageFit.reason(id, pos) !== null && GarageFit.affordable(c, S.cash);
      });
    if (at >= 0) {
      const id = S.q.splice(at, 1)[0];
      if (id !== 'live') S.cardWhy = cardCause(cardById(id));
      S.card = id;
      return (save(), render());
    }
  }
  const pilot = pilotDecision();
  if (pilot) {
    S.arcCard = pilot;
    S.card = 'arc';
    return (save(), render());
  }
  if (aiReady() && S.month >= 3 && rng() < 0.6) {
    S.card = 'ai_wait';
    emit({ t: 'need_ai', kind: 'card' });
    return;
  }
  {
    const ad = arcDue(),
      tw = ad.filter((e) => String(e.id).startsWith('tw_'));
    if (tw.length || (ad.length && rng() < 0.35)) {
      S.arcCard = { ...arcEvent(tw.length ? tw[0] : ad[rnd(ad.length)]), id: 'arc' };
      S.card = 'arc';
      return (save(), render());
    }
  }
  S.card = scriptedCard();
  save();
  render();
}
/* Saved at the decision, never reconstructed from current stats. */
import { snapshot, podcastEvidence, type Moment } from './milestone-memory.ts';
export function recordPage(id: string, title: string, line: string, who = 'you', name = S.name, moment?: Moment) {
  if (!S.clim) return;
  const pages = S.storyPages || (S.storyPages = []);
  if (pages.some((p: any) => p.id === id)) return;
  if (pages.length >= 24) {
    const at = pages.findIndex((p: any) => /^(lead|left|mentor)-/.test(p.id));
    pages.splice(at < 0 ? 2 : at, 1);
  }
  const scene = moment || snapshot(S, id);
  pages.push({
    id,
    mi: S.mi || 0,
    title,
    line,
    who,
    name,
    own: S.own,
    cash: Math.round(S.cash),
    users: S.users || 0,
    city: S.city,
    company: S.co,
    level: S.b?.find((b: any) => b.t === 'hq')?.lvl || 0,
    ...(scene ? { scene } : {}),
  });
}
function roundPage(round: string) {
  const line =
    S.goal === 1
      ? 'I watched the bank balance change. Then I opened the hiring plan we’d put on hold.'
      : S.goal === 2
        ? 'The first question was about growth. The next one was about what we’d do if it stopped.'
        : S.goal === 3
          ? 'I used to know every person we hired. Today I asked who would be teaching them.'
          : 'I left the meeting with a date to aim for and a set of accounts to defend.';
  recordPage('stage-' + S.goal, round + ' closed', line, 'you', S.name, { kind: 'round', amount: S.lastRaiseAmt });
}
function companyVoice(id: string, title: string) {
  const partner = S.flags?.priya === 'cofounder' && !S.cofLeft;
  const led = (S.ppl || []).find((p: any) => p.career?.mentored);
  const last = S.lastDefection;
  const shared = (line: string) => recordPage(id, title, line, 'priya', castName(S, 'priya'));
  if (id === 'campus') {
    const first = foundingEmployee();
    if (first && !first.gone && S.flags?.crisisMet === 'hands' && S.flags.backlogHelper === first.n)
      return recordPage(
        id,
        title,
        'That first night we split the calls. I kept my half of the list. Can I put it up by my desk?',
        'opsl',
        first.n,
      );
    if (partner)
      return shared(
        S.origin === 'serial'
          ? 'Last time we packed everything into boxes. Today I get to put our names on the door.'
          : 'I kept the first whiteboard. Where do you want it?',
      );
    return recordPage(
      id,
      title,
      S.flags?.priya === 'declined'
        ? 'I used to answer every late call myself. Tonight I’m writing down how to do it, so someone else can take a shift.'
        : 'The first key is in my pocket. I keep checking it’s still there.',
    );
  }
  if (id === 'ipo') {
    if (S.handover?.stage === 'held' && S.handover.lead) {
      const lead = S.ppl?.find((p: any) => !p.gone && p.id === S.handover.lead);
      if (lead)
        return recordPage(
          id,
          title,
          'Remember the customers I called when ' +
            S.handover.name +
            ' left? One of them sent me a picture of the opening bell.',
          'opsl',
          lead.n,
        );
    }
    if (led)
      return recordPage(
        id,
        title,
        'I brought the person I trained. We wanted to hear the bell together.',
        'opsl',
        led.n,
      );
    if (partner)
      return shared(
        'I found our first agreement. Two signatures, a percentage and absolutely no idea how long this would take.',
      );
    return recordPage(
      id,
      title,
      'My phone lit up with the opening price. I called the team before I checked what my shares were worth.',
    );
  }
  if (id === 'end') {
    if (partner && partnerNow()?.plan?.stage === 'covered' && S.end === 'burnout')
      return shared('I could cover one night. I wish I’d asked how long you’d been taking every other shift.');
    if (S.end === 'broke' || S.end === 'burnout') {
      if (partner)
        return shared(
          S.end === 'burnout'
            ? 'Give me the keys. You’re going home tonight. I’ll take the calls.'
            : 'I was here for the first call. You don’t have to make the last one alone.',
        );
      return recordPage(
        id,
        title,
        S.end === 'burnout'
          ? 'For once I let the phone ring.'
          : 'I wrote the message to the team three times. In the end I just told them what happened.',
      );
    }
    if (S.end === 'ousted')
      return recordPage(id, title, 'My calendar still says board meeting next week. Someone else will be in my chair.');
    if (S.end === 'acq' && S.payout === 0)
      return recordPage(
        id,
        title,
        'I read the purchase price twice. Then I found my line on the payment schedule. Zero.',
      );
    if (led)
      return recordPage(
        id,
        title,
        'You made time for me to teach someone else. Now they can run the shift without either of us.',
        'opsl',
        led.n,
      );
    if (last)
      return recordPage(
        id,
        title,
        `I almost sent the news to ${last.n}. I still have their number under our company name.`,
      );
    if (partner)
      return shared(
        S.end === 'acq'
          ? 'I saved a copy of the first pitch. I want to remember whose idea this was.'
          : 'Do you remember arguing over how much of the company we’d each own? Look how many people built it with us.',
      );
    return recordPage(id, title, 'For the first time in months there’s nothing on my calendar tomorrow.');
  }
}
function mentorJoin(role: string) {
  const lead = (S.ppl || []).find((p: any) => p.career?.stage === 'lead' && !p.career.mentored);
  if (!lead) return;
  const arc = lead.career;
  arc.mentored = true;
  lead.xp = (lead.xp || 0) + 2;
  const before = lead.trust ?? 50;
  lead.trust = clamp(before + 5);
  const line = arc.kept
    ? `You promised me ${arc.what} in ${dstr(arc.at)}. You kept your word. Today I took the new hire through their first shift.`
    : `I nearly left after that conversation in ${dstr(arc.at)}. Then you let me lead. Today I had someone to teach.`;
  recordPage('mentor-' + lead.id, `${lead.n} trained a new ${rn(role).toLowerCase()}`, line, 'opsl', lead.n);
  log(`${lead.n} trained the new hire. +2 XP and +${lead.trust - before} trust.`, 'good');
  return lead;
}
function unlockHQ() {
  if (jobSalary(S)) {
    log('You handed in your notice at your day job. The company needs your days now.');
    setFlags({ job: 'quit' });
  }
  for (const id in S.reg) S.reg[id].ok = 1;
  S.phase = 'hq';
  S.clock = 0;
  S.nextRaid = 100;
  S.nextEvent = 50;
  S.cd = 0;
  S.b = [
    { t: 'hq', lvl: 1, i: HQI, s: 0, up: 0 },
    { t: 'sales', lvl: 1, i: HQI - 1, s: 0, up: 0 },
    { t: 'farm', lvl: 1, i: HQI + GW, s: 0, up: 0 },
  ];
  S.land = S.land || {};
  S.gP = 1;
  const early = foundingEmployee();
  if (early) {
    S.team = Math.max(0, S.team - 1);
    S.staff[early.role] = st(early.role) + 1;
    log(early.n + ' moved from the garage into the first campus.', 'good');
  }
  S.miU = S.mi;
  companyVoice('campus', 'First campus in ' + S.city);
  if (perk(7)) S.builders = Math.max(S.builders, 2);
  S.users = Math.min(S.users, cap());
  log(`${S.co} crossed ₹1 crore ARR. Welcome to your campus in ${S.city}.`, 'good');
  raceHome();
  setM({ k: 'unlock' });
  snd('win');
  save();
  render();
  confetti(-1.3, 0, 160);
}

/* ---------- campus, in real time ---------- */
/* Waiting (buildings, notice periods, due diligence) is work in progress, not months: it keeps moving
   in real time even when today's months are used up or the founder is away, so nothing looks stuck. */
function campusStep(credit: number, offline: boolean) {
  if (credit || S.b.some((b: any) => b.queued || (b.up && b.up <= S.clock)))
    Campus.work(S, credit, (b: any) => {
      if (b.lvl === 1) firstMoment('b', b.t, offline);
      log(`${bname(b.t)} is now level ${b.lvl}.`, 'good');
      if (!offline) {
        toast(`${bname(b.t)} reached level ${b.lvl}`);
        snd('build');
        const [x, z] = tilePos(b.i);
        confetti(x, z, 30, cityOf(b.i));
      }
    });
  const c = S.campus;
  if (!c?.jobs?.length) return;
  c.jobs = c.jobs.filter((j: any) => {
    j.at -= credit;
    if (j.at > S.clock) return true;
    let result = '';
    /* ---------- HQ field projects ---------- */
    if (j.id === 'field' || j.id === 'rest') {
      result = settleField(S, j, cap());
      if (j.id === 'rest' && twoOfUs()) {
        youToo(15, 'Time off');
        result = 'Everybody took time off, you too. Your energy and the team’s morale rose by 15, up to 100.';
      }
    } else if (j.role) {
      c[j.id] = 1;
      c.off = c.off || {};
      c.off[j.role] = true;
      result = 'Training complete. Deploy from Campus projects when you are ready to pay the monthly fee.';
    } else if (j.id === 'academy') {
      const p = S.ppl?.find((p: any) => p.id === j.pid) || Campus.trainee(S);
      if (p) {
        p.xp = (p.xp || 0) + 6;
        p.trust = clamp((p.trust ?? 50) + 3);
        result = p.n + ' earned 6 XP and 3 trust.';
      } else {
        mood(2, 'Time at the academy');
        result = 'No trainee remained. Team morale rose instead.';
      }
    } else if (j.id === 'podcast') {
      c.episodes = [...(c.episodes || []), S.broadcast].slice(-6);
      delete S.broadcast;
      S.nextEvent = Math.min(S.nextEvent ?? Infinity, S.clock + 5);
      result = 'The producer booked your next interview.';
    } else if (j.id === 'campaign') {
      const n = Math.max(
        0,
        Math.min(
          Math.floor(cap() - S.users),
          Math.round((60 + S.users * 0.012) * (1 + S.hype / 100) * (1 + 0.2 * j.level)),
        ),
      );
      S.users += n;
      S.hype = clamp(S.hype + 2);
      result = n ? fmt(n) + ' new customers.' : 'No room for more customers. Increase capacity first.';
    } else if (j.id === 'break') {
      mood(6, 'An afternoon off together');
      for (const p of S.ppl || []) p.trust = clamp((p.trust ?? 50) + 2);
      result = 'The team returned refreshed.';
    } else {
      c[j.id] = (c[j.id] || 0) + 1;
      result = 'Tier ' + c[j.id] + ' complete.';
    }
    (c.cool ??= {})[j.id] = (S.mi || 0) + (j.id === 'rest' ? 3 : j.id === 'field' ? 2 : 1);
    c.last = j.title + ' · ' + result;
    log(c.last, 'good');
    if (!offline) toast(c.last);
    return false;
  });
}
const deployed = (r: string) => !!(S?.campus?.['bot' + r] && !S.campus.off?.[r] && st(r) > 0);
/** Read the same HQ requirements used by build(). */
export function upcomingSites() {
  if (S.phase !== 'hq') return [];
  const level = hqL();
  return Object.keys(B)
    .filter((t) => B[t].need > level && bOK(t))
    .map((t) => ({ t, name: bname(t), need: Number(B[t].need), left: B[t].need - level }))
    .sort((a, b) => a.need - b.need);
}
export function campusOptions() {
  return Campus.projectOptions(S, mrr())
    .filter((p) => p.site.some(bOK))
    .map((p) => ({
      ...p,
      fee: p.role ? Math.round(roleSal(p.role) * 0.15 * cityMul('sal')) : 0,
      enabled: p.role && p.rank && !S.campus.off?.[p.role],
    }));
}
function campusAct(a: any) {
  if (S.phase !== 'hq' || !S.clim) return 'not now';
  const opt = campusOptions().find((p) => p.id === a.id);
  if (!opt) return 'unknown project';
  const c = S.campus || (S.campus = { cool: {}, jobs: [] });
  if (opt.role && opt.rank && typeof a.on === 'boolean') {
    if (a.on && (!st(opt.role) || S.cash < opt.fee)) return 'needs supervisor and first month fee';
    c.off[opt.role] = !a.on;
    log(opt.title + (a.on ? ' deployed.' : ' paused.'), 'good');
    return;
  }
  if (opt.lock || a.on != null) return 'project unavailable';
  if (S.cash < opt.price || (opt.price > 0 && !cashKeep(opt.price))) return 'insufficient cash';
  if (opt.id === 'rest') S.hype -= 5;
  else S.cash -= OUT(opt.price, 'event', opt.title);
  (c.jobs ??= []).push({
    ...(opt.id === 'field' ? { opponent: opponent(S) } : {}),
    id: opt.id,
    at: S.clock + opt.seconds,
    seconds: opt.seconds,
    title: opt.title,
    site: opt.name,
    role: opt.role,
    level: opt.level,
    pid: opt.target?.id,
  });
  log(opt.title + ' started.', 'good');
  toast(opt.title + ' started.');
}
function waitShrink(sec: any) {
  if (!(sec > 0) || S.phase !== 'hq') return;
  campusStep(sec, true);
  (S.pend || []).forEach((p: any) => {
    if (p.at > S.clock) p.at = Math.max(S.clock, p.at - sec);
  });
  if (S.fr && S.fr.dd && S.fr.dd.at > S.clock) S.fr.dd.at = Math.max(S.clock, S.fr.dd.at - sec);
  /* investors keep replying and meeting while game months wait */ if (S.fr && S.fr.inv)
    S.fr.inv.forEach((x: any) => {
      if ((x.st === 'asked' || x.st === 'meeting') && x.at > S.clock) x.at = Math.max(S.clock, x.at - sec);
    });
}
/* HOLD: one rhythm for the whole game. In the garage a month ends when the founder decides; on the campus it used to end
   every 120 seconds on its own. A held company (S.hold, set for new companies) keeps the campus clock for everything
   inside a month (builds, notice periods, production), but the clock stops a hair short of the month's end and waits
   there. What time passes while it waits goes to the things that are waiting, as under the old daily month limit
   (waitShrink), so a founder who is thinking is never also stuck behind a timer. The endMonth action lets the clock
   through, once. Old saves, tests and simulations without the flag run exactly as before. */

const monthEndsAt = () => ((S.mi || 0) - (S.miU || 0) + 1) * 120;
function tick(dt: any, mode: any) {
  tickRun(dt, mode);
  /* a card the game raised is on screen, or was raised in this step: the breathing space runs from here (breathing.ts) */
  if (S && S.phase === 'hq') S.quiet = Breath.seen(S.quiet, M?.k, S.clock);
}
function tickRun(dt: any, mode: any) {
  const offline = !!mode && mode !== 'live';
  if (S.phase !== 'hq') return;
  if (!alOk()) {
    const nb = ((S.mi || 0) - (S.miU || 0) + 1) * 120;
    if (S.clock + dt >= nb) {
      const ok = Math.max(0, nb - S.clock - 0.001);
      waitShrink(dt - ok);
      dt = ok;
    }
  }
  if (S.hold && !HOLD_GO) {
    const nb = monthEndsAt();
    if (S.clock + dt >= nb) {
      const ok = Math.max(0, nb - S.clock - 0.001);
      waitShrink(dt - ok);
      dt = ok;
    }
  }
  /* A decision on screen stops the clock of a held company, except the ones with a timer of their own. Without this the
     money kept draining while the founder read the card, so "you have ₹11.9L in the bank" was false by the time they
     answered. What is on the way (hires, builders, investors) still gets the time, as while a month waits. Closing the month runs through. */
  if (S.hold && !HOLD_GO && M && !M.dl && mode !== 'offline') {
    waitShrink(dt);
    return;
  }
  S.clock += dt;
  fortnightTick(dt);
  storeMind();
  divTick(dt);
  reachSync();
  if (S.referrals?.owner && (S.miU || 0) + Math.floor(S.clock / 120) > S.mi) referralClose();
  if (M && M.k === 'event' && M.dl) {
    if (mode === 'offline') M.dl += dt;
    else if (mode === 'live' && S.clock >= M.dl) evTimeout();
  }
  if (S.b.some((b: any) => b.up && b.up <= S.clock) || S.campus?.jobs?.length) campusStep(0, offline);
  {
    const mi = (S.miU || 0) + Math.floor(S.clock / 120);
    if (mi > S.mi) {
      serviceClose();
      S.mi = mi;
      alUse();
      /* the teaser planted when the months ran out happens early in this month */ if (S.hook && S.mi >= S.hook.at)
        S.nextEvent = Math.min(S.nextEvent == null ? Infinity : S.nextEvent, S.clock + 20);
      S.hist.push(mrr());
      if (S.hist.length > 150) S.hist.shift();
      investorStep();
      staleOffers();
      endlessMonth();
      const c = S.fin.cur;
      closeMonth(c.rev, c.sal, c.ops);
      rivalStep();
      leaderStep();
      longStep();
      shockStep();
      seatStep();
      needStep();
      climStep();
      moraleStep();
      turfMonth();
      marketMonth__();
      inStream('ahead', aheadMonth);
      becomeMonth();
      fortnightMonth();
      mergerMonth();
      owedMonth();
      // the month's steps above can end the game; the type check cannot see that they change the phase
      if ((S.phase as string) === 'over') return;
      if (S.insolv && S.phase === 'hq' && !offline) {
        S.insolv = 0;
        end('broke');
        return;
      }
    }
  }
  S.pend = S.pend.filter((p: any) => {
    if (S.clock < p.at) return true;
    S.staff[p.r] = st(p.r) + 1;
    if (p.c && S.cities.includes(p.c)) {
      const pl = placeOf(p.c);
      pl[p.r] = (pl[p.r] || 0) + 1;
    }
    if (p.inboxId) {
      const m = (S.inbox || []).find((x: any) => x.id === p.inboxId);
      if (m) {
        m.hiring = 'joined';
        m.res = rn(p.r) + ' joined in ' + (p.c || homeCity()) + ' in ' + dstr(S.mi) + '.';
      }
    }
    const mentor = mentorJoin(p.r);
    const newbie = personJoin(p.r, p.alum);
    passedOver(newbie);
    /* their city, for the street and the building they work in (who-where.ts) */
    if (newbie && p.c && S.cities.includes(p.c)) newbie.c = p.c;
    if (mentor && newbie) newbie.xp = (newbie.xp || 0) + 1;
    if (!p.c || p.c === S.city) turfDid(Link.joins(p.r), `New: ${rn(p.r)}`);
    log(`Your new ${rn(p.r).toLowerCase()} finished their notice period and joined.`, 'good');
    firstMoment('r', p.r, offline);
    if (!offline) toast(`New ${rn(p.r).toLowerCase()} has joined`);
    return false;
  });
  const m = mrr(),
    pr = payroll(),
    op = opsCost();
  S.cash += ACC((m / 120) * dt, (pr / 120) * dt, (op / 120) * dt);
  S.peak = Math.max(S.peak, m);
  {
    const c = S.fin.cur;
    c.rev += (m / 120) * dt;
    c.sal += (pr / 120) * dt;
    c.ops += (op / 120) * dt;
    c.mk = (c.mk || 0) + (lev().budget / 120) * dt;
  }
  if (S.cash < 0) {
    ledInit().acc.un += -S.cash;
    S.ap = (S.ap || 0) - S.cash;
    S.cash = 0;
    mood(-(0.5 * dt), 'Bills and salaries paid late');
    if (!offline && rng() < dt / 20) toast('Salaries are late: morale is dropping');
  }
  const mv = mVal(),
    msh = mShare(),
    mds = mDist().level;
  S.users = Math.max(
    0,
    S.users -
      ((S.users *
        MK.churn({ arch: ARCH(), value: mv, supportCover: supCov(), morale: S.morale, share: msh, distress: mds }) *
        Pulse.letDown(S.hype, hypeEarned()) *
        formKeep() *
        segChurn() *
        // the same weight the churn figure shows (churnM): a problem left costs customers as the clock runs
        fortnightChurn()) /
        120) *
        dt,
  );
  const c = cap(),
    mf = Pulse.workRate(S.morale) * formPace() * enPace(),
    cg =
      1 +
      S.cities.reduce((a: any, c: any) => {
        if (c === homeCity()) return a;
        const o = officeOf(c);
        return a + (0.08 + 0.03 * (o ? o.lvl : 0)) * (0.5 + 0.5 * cityHealth(c));
      }, 0);
  /* how well the team works and how well you read the company move all growth, paid or not: at scale most of it is paid */
  const room = (S.clim ? mktRoom() * scaleDrag() : 1) * ((S.chx && S.chx.g) || 1) * mf;
  const budget = lev().budget;
  if (S.clim && budget > 0 && dt > 0) {
    const ads = S.adMonth || (S.adMonth = { customers: 0, spent: 0 });
    ads.spent += (budget * dt) / 120;
  }
  if (S.users < c) {
    const organic =
      ((room *
        S.users *
        MK.organicGrowth({
          arch: ARCH(),
          value: mv,
          hype: Pulse.hypeThatWorks(S.hype, hypeEarned()),
          share: msh,
          crowd: crowd(),
          macro: macroMul() * climDm(),
          fit: aff(),
          distress: mds,
        })) /
        120) *
      cg *
      dt;
    S.users = Math.min(c, S.users + organic);
    if (budget > 0 && dt > 0) {
      const paid =
        ((room * budget * Pulse.nameHelps(S.hype, hypeEarned())) / cacV() / 120) *
        Math.min(1.5, Math.pow(Math.max(0.3, mv), 0.6)) *
        msh *
        climDm() *
        dt;
      if (S.clim) {
        const a = S.adMonth;
        // Refresh at most every ten simulation seconds and after budget changes.
        if (a.budget !== budget || S.clock >= a.refresh) {
          a.factor = marketingPlan(budget).factor;
          a.budget = budget;
          a.refresh = S.clock + 10;
        }
        const gain = Math.min(c - S.users, paid * a.factor);
        a.customers += gain;
        S.users += gain;
      } else S.users = Math.min(c, S.users + paid);
    }
  }
  S.b.forEach((b: any) => {
    if (!b.lvl || b.up) return;
    const p = prod(b);
    if (!p) return;
    const mf2 = Math.min(1.3, Math.pow(Math.max(0.3, mv), MK.archMarket(ARCH()).elastic)) * msh * climDm();
    if (p.u === '₹') {
      const v = p.r * dt * Math.min(1.2, mf2);
      S.cash += ACC(v, 0, 0);
      S.fin.cur.rev += v;
      b.s = 0;
    } else b.s = Math.min(p.c, (b.s || 0) + p.r * dt * mf2);
  });
  /* both settle at a level the company sets, and a decision moves them away from it for a while (pulse.ts); a name that has
     fallen under what the product earned is talked back up (word-of-mouth.ts) */
  S.morale = clamp(Pulse.moraleStep(S.morale, Pulse.moraleRest(workplaceNow()), dt));
  S.hype = clamp(hypeNext(S.hype, hypeEarned(), sum('studio'), dt));
  if (offline) {
    if (mode === 'offline') {
      S.nextRaid = Math.max(S.nextRaid, S.clock + 60);
      S.nextEvent = Math.max(S.nextEvent, S.clock + 40);
      if (S.listed) {
        S.qtrAt = Math.max(S.qtrAt || 0, S.clock + 20);
        S.nextMkt = Math.max(S.nextMkt || 0, S.clock + 20);
      }
      if (S.fr) tickRaise();
    }
    return;
  }
  for (const id in S.reg) {
    const g: any = S.reg[id];
    if (!g.ok && g.hq && S.clock >= g.at) {
      g.ok = 1;
      log(`Approved: ${RG(id).name}.`, 'good');
      toast(`Approved: ${RG(id).name}`);
    }
  }
  if (S.clock >= (S.nextAudit || 60)) {
    S.nextAudit = S.clock + 60;
    [
      ['esi', 200000, 'An ESIC inspection found you owe contributions, with interest'],
      ['epf', 300000, 'EPFO found unpaid provident fund dues, with interest and damages'],
      ['annual', 100000, 'Late fees on your overdue ROC filings keep piling up'],
    ].forEach(([id, a, m]: any) => {
      if (isDue(RG(id)) && !pend(id)) {
        S.cash = SETC(Math.max(0, S.cash - a), 'fine', m);
        mood(-4, 'Fined by an inspection');
        log(`${m} (−${money(a)}).`, 'bad');
        toast(m);
      }
    });
  }
  if (S.fr) tickRaise();
  /* a breathing space after a card the game raised (breathing.ts): what comes due in it waits, nothing is dropped */
  const free = !M && Breath.free(S.quiet, S.clock);
  if (free && S.goal >= 1 && !S.listed) {
    if (!S.boardAt) S.boardAt = S.clock + 360;
    else if (S.clock >= S.boardAt) {
      boardMeeting();
      render();
      return;
    }
  }
  if (free && payroll() > 0 && S.cash < payroll() * 1.2 && netBurn() > 0 && S.clock > (S.crunchAt || -1e9) + 600) {
    cashCrunch();
    render();
    return;
  }
  if (free && runwayCheck()) {
    render();
    return;
  }
  if (S.listed) {
    if (S.clock >= (S.nextMkt || 0)) marketTick();
    if (S.clock >= (S.qtrAt || 1e12) && free) {
      quarter();
      if (S.phase !== 'hq') return;
      render();
      return;
    }
  }
  /* rival raids were removed: rivals compete through prices, hiring, copying launches and events */
  if (!M && S.endSucc) {
    S.endSucc = 0;
    setM({ k: 'succ', opts: succOpts() });
    render();
    return;
  }
  if (turfOpen() || becomeOpen()) {
    render();
    return;
  }
  if (free && S.endQ && S.endQ.length) {
    setM({ k: 'event', e: S.endQ.shift() });
    render();
    return;
  }
  if (!M) {
    /* a card waiting in the single pendingEv slot is not held: another card would overwrite it there, and it would be
       lost. It opens as it always did. Everything with a real queue waits for the space. */
    const e: any = free ? eraDue() : null;
    if (e) {
      S.eraSeen.push(e.id);
      setM({ k: 'event', e });
      render();
      return;
    }
    if (S.pendingEv) {
      setM({ k: 'event', e: S.pendingEv });
      S.pendingEv = null;
      render();
      return;
    }
  }
  if (S.clock >= S.nextEvent) {
    if (free) hqEvent();
    else if (M) S.nextEvent = S.clock + 10;
  }
}
function raid__() {
  const p = Math.round(rivalP() * (0.7 + rng() * 0.6)),
    r = RIV();
  const c = S.cities.length > 1 && rng() < 0.45 ? S.cities[1 + rnd(S.cities.length - 1)] : S.city,
    br = c !== S.city,
    d = defense(c),
    where = br ? ` your ${c} branch` : '';
  if (d >= p) {
    const tr = 8 + rnd(8);
    S.trophies += tr;
    S.hype = clamp(S.hype + 3);
    S.blocked = (S.blocked || 0) + 1;
    stat('raidWin');
    log(
      `${r} tried to poach${where || ' your'} customers with cashback${br ? ' in ' + c : ''}. Defence ${d} beat their ${p}. +${tr} trophies.`,
      'good',
    );
    toast(`Raid by ${r} blocked${br ? ' in ' + c : ''}!`);
    snd('ok');
    raidFx(true, r, c);
  } else {
    const lc = Math.round(Math.min(Math.max(0, S.cash) * 0.02, mrr() * (br ? 0.08 : 0.15))),
      lu = Math.round(S.users * (br ? 0.01 : done('tm') ? 0.012 : 0.02));
    S.cash -= OUT(lc, 'raid', 'Cashback to win back customers a rival poached');
    S.users -= lu;
    mood(-5, 'A rival took customers');
    S.trophies = Math.max(0, S.trophies - 5);
    log(
      `${r} raided${where || ' you'} with a cashback war: power ${p} vs defence ${d}. Lost ${money(lc)} and ${fmt(lu)} ${U()}.`,
      'bad',
    );
    toast(`${r} raided${br ? ' ' + c : ' you'}! −${money(lc)}`);
    snd('raid');
    raidFx(false, r, c);
  }
  S.nextRaid = S.clock + 70 + rnd(30);
}
/* The director reads how you are doing: coasting with lots of runway brings harder months (more
   crises, sooner); nearly out of cash sometimes brings a real-world lifeline instead of another blow. */
/* ===================== THE BRAIN =====================
   The core of the game. Every month it reads the company the way an experienced investor would
   (cash, growth, product, customers, operations, team, rivals, rules, the market), works out
   what is under the most strain and what is going well, and decides what kind of month comes next:
   - a THREAT aimed at the weakest spot (thin support brings complaints, no security brings a breach),
   - an OPPORTUNITY that builds on a strength (high buzz brings press, fast growth brings investors),
   - a BREATHER after a hard stretch, so the player can act on what they learned,
   - or relief when the company is about to die (see director()).
   Tension rises in quiet months and falls after a crisis, so the story has a rhythm instead of a dice roll.
   Every event it picks carries a "why now" line, so the player can see the cause behind what happened. */
/* Brain v2 (lib/engine2/brain): the game hands it plain numbers; the read, the weights and the reasons live there as data. */
/* signals from the newer systems: city teams, the product roadmap and what you look at */
function newSignals() {
  const o: any = {};
  if (S.phase === 'hq') {
    const cs = S.cities.filter((c: any) => c !== homeCity() && officeOf(c) && officeOf(c)!.lvl > 0);
    o.cityHealth = cs.length ? Math.min(...cs.map(cityHealth)) : 1;
    o.building = (S.launch ? 1 : 0) + (S.launchB ? 1 : 0);
    const last = (S.launched || []).reduce((a: any, d: any) => Math.max(a, d.mi || 0), -1);
    o.noShip = o.building ? 0 : Math.max(0, (S.mi || 0) - (last < 0 ? 0 : last));
  }
  const t = S.taps,
    n = t ? t.reduce((a: any, b: any) => a + b, 0) : 0;
  o.watchMoney = n >= 40 ? t[0] / n : -1;
  return o;
}
function brainRaw(forRead = false) {
  const hq = S.phase === 'hq',
    T = (f: any, d: any) => {
      try {
        const v = f();
        return v == null ? d : v;
      } catch (e) {
        return d;
      }
    },
    u = S.users,
    habits: any = {},
    C = companyNow();
  for (const k of B2.HABIT_KEYS) habits[k] = hv(k);
  return {
    hq,
    mi: C.mi,
    runway: C.runway,
    /* months of costs the bank balance covers: a profitable company with half a month in the bank is not 'plenty of cash' */ cushion:
      T(() => {
        const c = netBurn() + mrr();
        return c > 0 ? Math.max(0, S.cash) / c : 99;
      }, 99),
    trend: T(() => cashTrend(), 99),
    tension: S.br ? S.br.tension : 30,
    ...decFeat(),
    growth: T(() => mom(), 0),
    supCov: C.support,
    qual: hq ? C.quality : 1,
    full: C.full,
    nearCap: T(() => u > cap() * 0.8, false),
    users: T(() => UB(), u),
    noSec: !sum('shield') && !st('sec'),
    engShort: T(() => st('eng') + st('ops') < Math.max(1, UB() / 40000), false),
    due: T(() => dueList().length, 0) || 0,
    regMiss: Object.values(S.reg || {}).filter((x: any) => !x.ok).length,
    lawGap: T(() => rw('law') >= 1.4 && !st('law'), false),
    rival: C.rival,
    ops: hq ? T(() => opsNow().h, 100) : 100,
    morale: C.morale,
    hype: C.hype,
    ...T(() => deskFeat(), {}),
    stress: T(() => stressNow(), 0),
    ...T(() => newSignals(), {}),
    habits,
  };
}
/* the founder's last 12 decisions from the trail, as the brain sees them (a pattern needs at least 6) */
function decFeat() {
  const tr = (S.trail || []).slice(-12),
    n = tr.length,
    mi = S.mi || 0;
  if (n < 6) return { dN: n, dFire: 0 };
  const sh = (f: any) => tr.filter(f).length / n;
  return {
    dN: n,
    dSpend: sh((t: any) => t.dc < 0),
    dWin: sh((t: any) => t.du > 0),
    dLose: sh((t: any) => t.du < 0),
    dTeam: tr.reduce((a: any, t: any) => a + (t.dm || 0), 0),
    dFire: (S.trail || []).filter((t: any) => t.k === 'fire' && t.mi >= mi - 6).length,
  };
}
/* months until cash runs out if the last three months' cash trend continues (99 = not shrinking) */
function cashTrend() {
  const H = S.cashH || [];
  if (H.length < 4) return 99;
  /* cash spent on buildings, land or one big decision is not a trend: a business that earns money and holds
     three months of costs is not running out */
  const last = (S.fin?.months || []).slice(-3);
  if (last.length === 3 && last.reduce((t: number, x: any) => t + opNet(x), 0) > 0 && S.cash > monthCosts() * 3)
    return 99;
  const a = H[H.length - 4].c,
    b = H[H.length - 1].c,
    d = (b - a) / 3;
  if (d >= 0) return 99;
  return Math.max(0, b / -d);
}
/* training data: what the brain saw when it picked each month's event (kept small, sent anonymously when the game ends) */
function brainLog(e: any) {
  if (S.br && e) S.br.lastK = evKind(e) || S.br.lastK;
  if (QUIET || !S.clim) return;
  try {
    const L = S.bsm || (S.bsm = []);
    L.push(B2.sampleOf(brainRaw(), evKind(e) || 'other'));
    if (L.length > 60) L.shift();
  } catch (x) {}
}
function brainRead() {
  const c = B2.readCompany(brainRaw(true), S.rival && S.rival.n),
    strip = (x: any) => ({ k: x.k, score: x.score, why: x.why, ev: x.ev });
  return {
    pressures: c.pressures.map(strip),
    strengths: c.strengths.map(strip),
    runway: c.f.runway,
    growth: c.f.growth,
  };
}
/** Decide what kind of month is next, and keep the story's rhythm. */
/* How stressed the founder probably is, 0..100: cash panic, a run of bad calls, falling cash, and rushed answers
   (events answered much faster than they can be read while things are going wrong). A long winning run counts down. */
export function stressOf(state: any) {
  if (state) bindView(state);
  return S ? stressNow() : 0;
}
function stressNow() {
  const T = (f: any, d: any) => {
    try {
      const v = f();
      return v == null ? d : v;
    } catch (e) {
      return d;
    }
  };
  let x = 0;
  const rw = T(() => runwayM(), 99);
  x += rw < 3 ? 40 : rw < 6 ? 20 : 0;
  const js = (S.revj || []).slice(-6),
    bad = js.filter((j: any) => j.mark === 'mistake' || j.mark === 'blunder').length,
    good = js.filter((j: any) => j.mark === 'great' || j.mark === 'brilliant' || j.mark === 'good').length;
  x += bad * 8;
  if (js.length >= 6 && good >= 6) x -= 20;
  const H = (S.cashH || []).slice(-3);
  if (H.length === 3 && H[2].c < H[1].c && H[1].c < H[0].c) x += 15;
  const G: any = S.eng ? Object.values(S.eng).filter((g: any) => g.n >= 2) : [];
  if (G.length && x >= 20 && G.reduce((a: any, g: any) => a + g.v, 0) / G.length < 0.35) x += 15;
  return Math.max(0, Math.min(100, Math.round(x)));
}
function brainBeat() {
  if (!S.clim) return null;
  const br = S.br || (S.br = { tension: 30, last: '', streak: 0, at: -1 });
  if (br.at === (S.mi || 0)) return br.beat;
  br.at = S.mi || 0;
  /* the teaser from when the months ran out comes true now */
  if (S.hook && (S.mi || 0) >= S.hook.at) {
    const r0 = brainRead(),
      k = S.hook.kind,
      pp = S.prep;
    S.hook = null;
    if (
      k === 'threat' &&
      pp &&
      pp.k !== 'none' &&
      pp.at <= (S.mi || 0) &&
      (hh('prep', (S.mi || 0) * 7 + pp.k.length) % 1000) / 1000 < pp.dodge
    ) {
      pp.used = 1;
      pp.res = 'dodged';
      br.beat = 'breather';
      br.last = 'breather';
      br.streak = 1;
      br.top = null;
      br.best = r0.strengths[0] || null;
      log(`Because you prepared (${pp.l.toLowerCase()}), the trouble you saw coming never arrived.`, 'good');
      return 'breather';
    }
    br.beat = k;
    br.last = k;
    br.streak = 1;
    br.top = r0.pressures[0] || null;
    br.best = r0.strengths[0] || null;
    if (br.top || br.best) return k;
  }
  const r = brainRead(),
    top = r.pressures[0],
    best = r.strengths[0];
  br.tension = Math.max(0, Math.min(100, br.tension + (top ? 6 + top.score * 6 : 4)));
  let beat = 'normal';
  if (br.last === 'threat' && br.streak >= 2) beat = best ? 'opportunity' : 'breather';
  else if (br.tension >= 75 && top) beat = 'threat';
  else if (top && top.score >= 0.7) beat = 'threat';
  else if (best && best.score >= 0.5 && hh('brain', S.mi || 0) % 3 === 0) beat = 'opportunity';
  else if (br.last === 'threat' && br.tension < 35) beat = 'breather';
  {
    /* stress-aware pacing: a founder in a rough patch gets a breather instead of another threat (unless the threat is critical); a founder cruising gets a challenge */ const ss =
      stressNow();
    br.stress = ss;
    if (ss >= B2.paceRules().high && beat === 'threat' && !(top && top.score >= 0.9))
      beat = best ? 'opportunity' : 'breather';
    else if (ss <= B2.paceRules().low && beat === 'normal' && top && hh('pace', S.mi || 0) % 2 === 0) beat = 'threat';
  }
  br.streak = beat === br.last ? br.streak + 1 : 1;
  br.last = beat;
  br.beat = beat;
  br.top = top || null;
  br.best = best || null;
  return beat;
}
/* What an event is about, and what in this company makes it possible. Each rule returns the reason when the company has
   that thing (a marketing budget, a GST registration, customers, a team...) and null when it does not: then the event
   cannot happen at all. The reason becomes the "Why now" line, so every pop-up says which part of your company it comes from. */
const evTitle = (e: any) => {
  let ti = e && e.title;
  if (typeof ti === 'function') {
    try {
      ti = ti(sec());
    } catch (x) {
      ti = '';
    }
  }
  return String(ti || '');
};
const TOPICS: [RegExp, () => string | null][] = [
  [
    /\bads?\b|marketing|sign-ups|influencer|campaign/i,
    () => (lev().budget > 0 ? `you spend ${money(lev().budget)} a month on marketing` : null),
  ],
  [
    /\bGST\b|tax office|tax notice|expense claims|income tax/i,
    () => (done('gst') ? 'you are registered for GST and file returns every month' : null),
  ],
  [
    /not paid|paying late|late paying|days late|giant customer|biggest customer|went bust|big client|big bank wants/i,
    () =>
      (S.users || 0) >= 20
        ? `you have ${Math.round(S.users).toLocaleString('en-IN')} customers, and the biggest ones carry weight`
        : null,
  ],
  [
    /cloud bill|down for|site is down|servers?\b|outage/i,
    () =>
      (S.users || 0) > 0
        ? `your product runs on servers you pay for, serving ${Math.round(S.users).toLocaleString('en-IN')} customers`
        : null,
  ],
  [
    /lease|landlord|your office|own building/i,
    () => ((S.b || []).length > 1 ? 'you rent the space your company works from' : null),
  ],
  [/supplier|raises prices|stock runs/i, () => ((S.users || 0) > 0 ? 'you depend on suppliers to deliver' : null)],
  [
    /customer data|stranger found|passwords|breach|data is exposed/i,
    () => ((S.users || 0) > 0 ? `you hold data on ${Math.round(S.users).toLocaleString('en-IN')} customers` : null),
  ],
  [
    /lead engineer|best salesperson|finance head|freelancers|star intern|your team loses|resigns|poaching/i,
    () => (heads() + staffN() >= 3 ? `you have ${heads() + staffN()} people on the team` : null),
  ],
  [
    /recession|AI agents|carbon|election|flood|bank has collapsed|interest rates|budget day/i,
    () => 'this is happening to the whole economy, not only to you',
  ],
  [/more money than ever/i, () => (S.cash > 2e7 ? `you have ${money(S.cash)} in the bank` : null)],
  [
    /slashes prices|cuts prices|price war|cashback war/i,
    () => (S.rival && S.rival.n ? `${S.rival.n} fights you for the same customers` : null),
  ],
  [
    /payment provider|chargeback|fraud|froze your money|off your platform|customer money/i,
    () =>
      (S.users || 0) > 0
        ? `money from ${Math.round(S.users).toLocaleString('en-IN')} customers flows through your company`
        : null,
  ],
  [
    /brand name|name is too close|owns your brand|trademark/i,
    () => (done('tm') ? null : 'you have not registered your trademark yet'),
  ],
  [
    /pay \d+ people|mass resignation|appraisals|head chef|head roaster|food technologist has an offer|city heads/i,
    () => (heads() + staffN() >= 10 ? `you have ${heads() + staffN()} people on the payroll` : null),
  ],
  [
    /wants to talk about equity|wants the final say|bigger cut|celebrity wants equity|takes your team|wants your team/i,
    () =>
      heads() + staffN() >= 2 || (S.users || 0) >= 100
        ? 'as the company grows, people want a bigger share of it'
        : null,
  ],
  [/monsoon|exam season|wedding season|diwali|festive|summer/i, () => 'it is that time of the year'],
  [
    /partner bank|lender|bank wants to renegotiate|checks the numbers/i,
    () => ((S.users || 0) > 0 ? 'you depend on a bank partner, and they review you as you grow' : null),
  ],
  [
    /robots|vernacular|tier 2|app store|faulty batch|ingredient|goes bankrupt|cyber attack/i,
    () =>
      (S.users || 0) >= 50
        ? `you serve ${Math.round(S.users).toLocaleString('en-IN')} customers, and bigger companies meet bigger problems`
        : null,
  ],
  [
    /doctor|not slept|exhausted|burn ?out/i,
    () => {
      let s = 0;
      try {
        s = stressNow();
      } catch (x) {}
      return s >= 50 ? 'you have been running at a punishing pace' : null;
    },
  ],
  [
    /money is missing|auditor can|consumer court|exclusive deal|listing fee|security review|in one go/i,
    () =>
      (S.users || 0) >= 50
        ? `you are big enough now (${Math.round(S.users).toLocaleString('en-IN')} customers) for bigger partners and bigger problems`
        : null,
  ],
  [/heatwave|storm|rains/i, () => 'it is that time of the year'],
  [
    /wedding|college friend|side project|paid yourself|your health|your family/i,
    () => "it comes with a founder's life, not with anything in the company",
  ],
];
/** The part of your company an event is about: a reason, '' when no rule covers it, or null when it cannot apply to you. */
function topicWhy(e: any): string | null {
  const t = evTitle(e) + ' ' + (typeof e.text === 'string' ? e.text.slice(0, 160) : '');
  for (const [re, f] of TOPICS)
    if (re.test(t)) {
      try {
        return f();
      } catch (x) {
        return null;
      }
    }
  return '';
}
/** An event that nothing in this company explains: no strain, habit, earlier choice, sector, country, offer, or part of your company. */
function isLuck(e: any) {
  if (!e || e.why || e.follow || e.sme || e.arc || e.sec || e.grp || e.cty || e.city || e.acq || e.board) return false;
  let c = '';
  try {
    c = e.cause ? e.cause(S) : '';
  } catch (x) {
    c = '';
  }
  return !c && !brainWhy(e) && !habitWhy(e) && !topicWhy(e);
}
const brainTag = (e: any) => {
  if (!e || e.why) return e;
  /* a listing offer is earned by the accounts it quotes, never luck */
  if ((e.c || []).some((x: any) => x.sme))
    return { ...e, why: 'Why now: your profit record is good enough for the exchange.' };
  let w = brainWhy(e) || habitWhy(e);
  /* every pop-up says where it came from: a strain or strength in the company, a habit, an earlier choice, the kind of business, or plain luck */
  if (!w) {
    const arc = Array.isArray(e.arc) ? { name: e.arc[0], step: e.arc[1] } : e.arc,
      c = (() => {
        try {
          return e.cause ? e.cause(S) : '';
        } catch (x) {
          return '';
        }
      })();
    const tw = topicWhy(e);
    w = c
      ? `Why now: ${c}.`
      : tw
        ? `Why now: ${tw}.`
        : arc && arc.step > 1
          ? `Why now: this follows from what you chose earlier in "${arc.name}".`
          : e.sec || e.grp
            ? `Why now: this comes with running a business like yours (${String(sec().name).toLowerCase()}).`
            : e.cty
              ? 'Why now: this comes with doing business in this country.'
              : e.acq || e.board
                ? ''
                : 'Why now: nothing you did. This is luck, and it reaches most companies sooner or later.';
  }
  return w ? { ...e, why: w } : e;
};
function brainHit(e: any) {
  /* a crisis releases tension; a good month lowers it a little */ if (!S.br) return;
  S.br.tension = Math.max(0, S.br.tension - (e && e.tl ? 35 : 20));
}
/** How much more (or less) likely an event is this month, given what the brain wants. */
/* ---------- the player model: what the game learns from how you play ----------
   Eight habits, each between 0 and 1, learned from what you actually do (recent moves count more).
   They shift what happens next, and the "Why now" line says which habit caused it. */
const HABITS: any = {
  buffer: {
    n: 'Cash cushion',
    s: 'Cash',
    lo: 'You run close to the edge on cash',
    hi: 'You keep a thick cash cushion',
    good: 'hi',
    tlo: 'Keep at least six months of costs in the bank.',
    thi: '',
  },
  gamble: {
    n: 'Appetite for risk',
    s: 'Risk',
    lo: 'You pick the safe option',
    hi: 'You often take the gamble',
    good: '',
    tlo: '',
    thi: 'Take the safer option when the downside could sink you.',
  },
  promise: {
    n: 'Keeping your word',
    s: 'Word',
    lo: 'You have broken promises to your team or board',
    hi: 'You keep the promises you make',
    good: 'hi',
    tlo: 'Keep the next promise you make, even if it costs you.',
    thi: '',
  },
  market: {
    n: 'Marketing nerve',
    s: 'Marketing',
    lo: 'You cut marketing when things get tight',
    hi: 'You keep spending to grow',
    good: 'hi',
    tlo: 'Hold marketing steady through a bad month.',
    thi: '',
  },
  automate: {
    n: 'People or machines',
    s: 'Machines',
    lo: 'You grow by hiring people',
    hi: 'You reach for automation and AI',
    good: '',
    tlo: '',
    thi: 'Automation saves money, but watch how the team feels.',
  },
  reply: {
    n: 'Answering people',
    s: 'Replies',
    lo: 'Messages often wait until it is too late',
    hi: 'You answer people quickly',
    good: 'hi',
    tlo: 'Answer messages before they expire.',
    thi: '',
  },
  care: {
    n: 'Looking after the team',
    s: 'Team',
    lo: 'Your team does not feel looked after',
    hi: 'Your team trusts you',
    good: 'hi',
    tlo: 'Recognise people, give breaks, keep raises you promised.',
    thi: '',
  },
  capex: {
    n: 'Buying things',
    s: 'Buying',
    lo: 'You keep cash rather than buy',
    hi: 'You spend on buildings and land',
    good: '',
    tlo: '',
    thi: 'Pause big purchases until cash is comfortable.',
  },
  curious: {
    n: 'Getting out of the building',
    s: 'Out there',
    lo: 'You rarely leave the office',
    hi: 'You get out and meet people',
    good: 'hi',
    tlo: 'Explore the city while you wait for the next month.',
    thi: '',
  },
  craft: {
    n: 'Founder judgement',
    s: 'Judgement',
    lo: 'Your calls with customers and investors often go wrong',
    hi: 'You handle customers, candidates and investors well',
    good: 'hi',
    tlo: 'Do the founder work and read why the best answers are best.',
    thi: '',
  },
};
const hb = () => S.hb || (S.hb = {});
export function hbNudge(k: any, v: any, w = 0.2) {
  if (!S || !S.clim || QUIET) return;
  const h = hb();
  h[k] = Math.round((h[k] == null ? 0.5 * (1 - w) + v * w : h[k] * (1 - w) + v * w) * 1000) / 1000;
  (S.hbN = S.hbN || {})[k] = ((S.hbN || {})[k] || 0) + 1;
}
export const hv = (k: any) => {
  const h = S.hb || {},
    n = (S.hbN || {})[k] || 0;
  return n >= 2 && h[k] != null ? h[k] : 0.5;
};
function habitMonth() {
  if (!S.clim || (S.phase !== 'hq' && S.phase !== 'garage')) return;
  const T = (f: any) => {
    try {
      return f();
    } catch (e) {
      return null;
    }
  };
  const rw = T(() => runwayM());
  hbNudge('buffer', rw == null || rw >= 99 ? 1 : Math.max(0, Math.min(1, rw / 18)), 0.12);
  const b = lev().budget,
    pb = S.hbBud;
  if (pb != null && pb > 0 && b < pb * 0.8) hbNudge('market', 0, 0.35);
  else if (b > 0 && (pb == null || b >= pb))
    hbNudge('market', Math.min(1, 0.5 + b / Math.max(1, (T(() => mrr()) || 0) * 0.3)), 0.08);
  S.hbBud = b;
  const ppl = S.ppl || [];
  if (ppl.length)
    hbNudge(
      'care',
      Math.max(0, Math.min(1, ppl.reduce((a: any, p: any) => a + (p.trust || 0), 0) / ppl.length / 100)),
      0.12,
    );
  if (S.hb && (!S.hbSnap || (S.mi || 0) - S.hbSnap.mi >= 3))
    S.hbSnap = { mi: S.mi || 0, hb: { ...S.hb }, prev: S.hbSnap ? S.hbSnap.hb : null };
  if ((S.hb || {}).capex != null) S.hb.capex = Math.round(S.hb.capex * 0.95 * 1000) / 1000;
  if ((S.hb || {}).curious != null) S.hb.curious = Math.round(S.hb.curious * 0.97 * 1000) / 1000;
}
/* which habit makes which kind of event likelier: [habit, low or high, kind, weight] */
const HABIT_W = { filter: (f: any) => B2.habitRules().filter(f), find: (f: any) => B2.habitRules().find(f) };
const hbSide = (k: any, side: any) => {
  const v = hv(k);
  return side === 'lo' ? v < 0.35 : v > 0.68;
};
function habitW(e: any, F = B2.featuresOf(brainRaw())) {
  if (!S.clim || !S.hb) return 1;
  return B2.habitWeight(evKind(e), F);
}
/* what investors hear about you from your board and your team: reputation follows habits */
function habitRep() {
  const notes = [];
  let d = 0;
  if (S.warm > 0) {
    S.warm--;
    d += 4;
    notes.push('+4 for a warm introduction from your coffee with an investor');
  }
  if (!S.clim || !S.hb) return { d, notes };
  if (hbSide('promise', 'hi')) {
    d += 5;
    notes.push('+5 because your board says you keep your word');
  } else if (hbSide('promise', 'lo')) {
    d -= 7;
    notes.push('−7 because they heard you break promises');
  }
  if (hbSide('buffer', 'hi')) {
    d += 3;
    notes.push('+3 for a careful cash cushion');
  }
  if (hbSide('care', 'lo')) {
    d -= 4;
    notes.push('−4: people who left your team talk');
  }
  return { d, notes };
}
function habitWhy(e: any) {
  if (!S.clim || !S.hb) return '';
  const k = evKind(e);
  if (!k) return '';
  const m = B2.habitCause(k, B2.featuresOf(brainRaw()));
  if (!m) return '';
  const H = HABITS[m[0]];
  return `Why now: ${(m[1] === 'lo' ? H.lo : H.hi).toLowerCase()}.`;
}
/** How the game reads you: the habits it has learned so far. */
export function habitsInfo() {
  if (!S || !S.clim) return null;
  const n = S.hbN || {},
    snap = S.hbSnap && S.hbSnap.prev;
  return Object.keys(HABITS)
    .filter((k) => (n[k] || 0) >= 2)
    .map((k) => {
      const v = hv(k),
        H = HABITS[k],
        side = v < 0.35 ? 'lo' : v > 0.68 ? 'hi' : '',
        was = snap && snap[k] != null ? snap[k] : null;
      return {
        k,
        n: H.n,
        short: H.s,
        v: Math.round(v * 100),
        side,
        says: side === 'lo' ? H.lo : side === 'hi' ? H.hi : '',
        tone: !side ? '' : !H.good ? 'mixed' : side === H.good ? 'good' : 'bad',
        tip: side === 'lo' ? H.tlo : side === 'hi' ? H.thi : '',
        trend: was == null ? 0 : Math.round((v - was) * 100),
        moves: n[k] || 0,
        effect: HABIT_W.filter(([h, s2]: any) => h === k && hbSide(h, s2)).map(([, , ev, x]) => ({ ev, more: x > 1 })),
      };
    });
}
function brainW(e: any) {
  const br = S.br;
  if (!S.clim || !br || !br.beat) return 1;
  return B2.beatWeight(evKind(e), br.beat, br.top && br.top.ev, br.best && br.best.ev);
}
/** The "why now" line for an event, from the pressure or strength it speaks to. */
function brainWhy(e: any) {
  const br = S.br;
  if (!br || !br.beat) return '';
  let ti = e.title;
  if (typeof ti === 'function') {
    try {
      ti = ti(sec());
    } catch (x) {
      ti = '';
    }
  }
  /* only explain when the headline itself is clearly about that cause (rules may be named in the text) */
  const kt = (EVK.find(([, re]) => re.test(ti || '')) || [])[0],
    k =
      kt ||
      (evKind(e) === 'reg' &&
      /fil|regist|gst|tax|licen|complian|inspect|notice/i.test(
        String(ti || '') + ' ' + String(typeof e.text === 'string' ? e.text : ''),
      )
        ? 'reg'
        : '');
  if (!k) return '';
  const r = brainRead();
  /* trouble is explained by a strain; only good news (press, investor interest) is explained by a strength */
  const t = ti || '',
    good =
      k === 'media' ||
      (k === 'money' &&
        /invest|term sheet|offer|wants to back|cheque/i.test(t) &&
        !/short|missing|froze|late|owe|dinner/i.test(t));
  const m = good ? r.strengths.find((x) => x.ev === k) : r.pressures.find((x) => x.ev === k && x.score >= 0.15);
  return m ? `Why now: ${m.why}.` : '';
}
/** The brain's read of the company, for the Company view. */
/* Threat forecast: the same pool and weights the game uses to pick the next ordinary event, summed by kind.
   Shown as odds, never as certainty, so it stays honest: the forecast is the real chance, not a guess. */
import { eventWeight, eventMix, timedChance } from '../engine2/brain/event-mix.ts';
function ordinaryPool(EX: any) {
  const luckOK = (S.mi || 0) - (S.luckAt ?? -99) >= 9;
  const pool = evPool(EX).filter((e: any) => topicWhy(e) !== null && (luckOK || !isLuck(e)));
  const fresh = pool.filter((e) => !(S.seenH || []).includes(e.title));
  /* all seen: the third seen longest ago */
  const at = (e: any) => (S.seenH || []).lastIndexOf(e.title),
    old = fresh.length
      ? []
      : [...pool].sort((a: any, b: any) => at(a) - at(b)).slice(0, Math.max(3, Math.ceil(pool.length / 3)));
  return { events: fresh.length ? fresh : old, reset: !fresh.length };
}
export function forecastInfo() {
  if (!S || !S.clim || S.phase !== 'hq' || (S.mi || 0) < 3) return null;
  try {
    const { events } = ordinaryPool(evX());
    if (!events.length) return null;
    const F = B2.featuresOf(brainRaw(true));
    const by = eventMix(
      events.map((e) => ({
        kind: evKind(e) || 'other',
        timed: !!e.tl,
        weight: eventWeight(evWeight(e, F), e, S.sector),
      })),
      director(false) === 'pressure',
    );
    const r = brainRead(),
      why = (k: any) => {
        const p = r.pressures.find((x) => x.ev === k);
        return p ? p.why : '';
      };
    const B_: any = {
      outage: 'farm',
      support: 'hub',
      security: 'shield',
      reg: 'shield',
      money: 'hq',
      rival: 'sales',
      people: 'cafe',
      media: 'mkt',
    };
    const what: any = {
      outage: 'an outage when demand peaks',
      support: 'complaints and customers leaving',
      security: 'a security scare',
      reg: 'a notice from a regulator',
      money: 'a cash squeeze',
      rival: 'a rival going after your customers',
      people: 'someone on the team wanting to leave',
      media: 'press interest',
    };
    const prep: any = {
      outage: (t: any) => `Add capacity: build or upgrade a ${bname('farm')}.`,
      support: (t: any) => `Hire support, or upgrade your ${bname('hub')}.`,
      security: (t: any) => `Hire ${aRn('sec')} or build a ${bname('shield')}.`,
      reg: (t: any) => `File what is due and keep a ${bname('shield')}.`,
      money: (t: any) => 'Keep six months of costs in the bank before you spend.',
      rival: (t: any) => 'Hold your price and look after your best customers.',
      people: (t: any) => 'Recognise people and keep the raises you promised.',
      media: (t: any) => 'Have a story ready: good press is coming your way.',
    };
    const list = Object.keys(by)
      .filter((k) => what[k])
      .map((k) => ({
        k,
        pct: Math.round(by[k] * 100),
        what: what[k],
        why: why(k),
        b: B_[k],
        bn: B_[k] ? bname(B_[k]) : '',
        prep: prep[k](),
        good: k === 'media',
      }))
      .filter((x) => x.pct >= 15)
      .sort((a, b) => b.pct - a.pct)
      .slice(0, 2);
    return list.length ? { list } : null;
  } catch (e) {
    return null;
  }
}
export function brainInfo() {
  if (!S || !S.clim || !['garage', 'hq'].includes(S.phase)) return null;
  const r = brainRead(),
    br = S.br || {};
  const next: any = {
    /* bills go unpaid when the cash is nearly gone; before that, short cash is a question about the next raise */
    money:
      r.runway < 6
        ? 'money trouble: suppliers chasing payment, payroll scares'
        : 'hard questions about cash when you next raise money',
    support: 'complaints, refunds and customers leaving',
    outage: 'outages when traffic peaks',
    security: 'a data breach',
    reg: 'notices and fines',
    rival: 'a rival attacking your customers',
    people: 'resignations',
    media: 'press and influencer interest',
  };
  return {
    stress: br.stress || 0,
    tension: Math.round(br.tension ?? 30),
    beat: br.beat || 'normal',
    pressures: r.pressures
      .slice(0, 3)
      .map((x) => ({ k: x.k, why: x.why, score: Math.round(x.score * 100), next: next[x.ev] || '' })),
    strengths: r.strengths.slice(0, 2).map((x) => ({ k: x.k, why: x.why })),
  };
}
/* The director adjusts the pace to the company AND the founder playing it (dynamic difficulty):
   a first-time founder gets help a little sooner and no extra pressure in their first year; a founder who has
   already sold or listed a company is pushed sooner; a run of bad months in a row eases off. */
function director(commit = true) {
  if (!S.clim) return '';
  const rw = runwayM(),
    h = S.hist || [],
    g = h.length > 2 && h[h.length - 3] > 0 ? h[h.length - 1] / h[h.length - 3] - 1 : 0;
  const pl = S.pl || { runs: 0, best: null },
    rookie = (pl.runs || 0) < 1,
    vet = (pl.runs || 0) >= 3 && ['ipo', 'acq'].includes(pl.best || ''),
    mi = S.mi || 0;
  const bad = (S.trail || []).slice(-3),
    slump = bad.length === 3 && bad.every((t: any) => (t.dc || 0) < 0 && (t.du || 0) <= 0);
  const reliefAt = rookie ? 6 : 4,
    pressAt = vet ? 12 : 24;
  const mode =
    rw < reliefAt || S.cash < 0 || (slump && rw < 9)
      ? 'relief'
      : (rw >= pressAt || !(netBurn() > 0)) && g > -0.02 && S.morale > 55 && !(rookie && mi < 12)
        ? 'pressure'
        : '';
  if (commit) S.dir = mode;
  return mode;
}
/* Which campus event comes next depends on the company: outages when you are near capacity with few
   engineers, breaches when security was skipped, complaints when support is thin, press when buzz is
   high, rival attacks when the rival is strong, inspectors when filings or licences are missing,
   resignations when morale is low, money trouble when runway is short. Events are sorted into these
   kinds by what they are about; each kind is weighted by how exposed the company is to it. */
const EVK: any[] = [
  ['people', /POSH|harass|discriminat/i],
  ['outage', /server|outage|downtime|crash|went down|app is slow|traffic spike|site is down/i],
  ['security', /breach|hack|leak|phish|ransom|security|fraud/i],
  ['support', /complain|refund|review|angry|customer service|late deliver|missing item|one-star/i],
  ['media', /press|media|journalist|podcast|feature|viral|influencer|award|tv /i],
  ['rival', /rival|competitor|cashback|poach|price war|undercut/i],
  ['reg', /gst|tax|notice|audit|regulat|licen|inspect|rbi|sebi|fssai|compliance|court/i],
  ['people', /quit|resign|attrition|strike|union|walk out|burnout|morale/i],
  ['money', /investor|loan|bank|bridge|valuation|payroll/i],
];
const evKind = (e: any) => {
  let ti = e.title;
  if (typeof ti === 'function') {
    try {
      ti = ti(sec());
    } catch (x) {
      ti = '';
    }
  }
  const t = `${ti || ''} ${typeof e.text === 'string' ? e.text : ''} ${Array.isArray(e.lines) ? e.lines.map((l: any) => l[1]).join(' ') : ''}`;
  const k = EVK.find(([, re]) => re.test(t));
  return k ? k[0] : '';
};
/* ---- difficulty that adjusts ----
   Across games: a first company is played at normal difficulty. A founder who has run several companies and never got
   past a seed round gets a little help; one who has taken a company to a Series C or an IPO meets more trouble and
   tougher launches. Within a game: a company cruising with years of cash and strong growth meets more trouble. */
function dda() {
  if (!S || !S.runs) return 0;
  const L = S.lvl || 1,
    b = S.bestG || 0;
  return Math.max(-0.25, Math.min(0.4, (L - 3) * 0.08 + (b >= 4 ? 0.15 : b >= 2 ? 0.05 : -0.1)));
}
function cruise() {
  if (!S.clim || S.phase !== 'hq' || (S.mi || 0) < 12) return 0;
  const rw = T0(() => runwayM()),
    g = T0(() => mom());
  return rw != null && (rw >= 48 || netBurn() <= 0) && g != null && g > 0.08 ? 1 : 0;
}
const TROUBLE = ['money', 'outage', 'security', 'rival', 'reg', 'people', 'support'];
function ddaW(e: any) {
  const k = evKind(e);
  if (!TROUBLE.includes(k)) return 1;
  return Math.max(0.6, 1 + 0.6 * dda()) * (cruise() ? 1.12 : 1);
}
function evWeight(e: any, F = B2.featuresOf(brainRaw())) {
  if (!S.clim) return 1;
  return (
    ddaW(e) *
    evWeight0(e, F) *
    brainW(e) *
    brainNew(e) *
    habitW(e, F) *
    (S.country !== 'in' || S.phase !== 'hq' || e.follow || e.arc || e.tl || e.board || e.acq
      ? 1
      : B2.learnedWeight(evKind(e), F)) *
    B2.directorWeight(evKind(e), F, S.br && S.br.lastK) *
    practiceW(e, F) *
    storyW(e)
  );
}
/* the skill model: a little more practice in your weakest area, never while the story is already tense */
function practiceW(e: any, F: any) {
  const w = skExt(S.skl || {}).weak;
  if (!w) return 1;
  return B2.practiceWeight(evKind(e), KINDS_OF[w] || [], F);
}
/* the brain prefers what this founder has not lived through yet: each time an event has happened makes it less likely */
function brainNew(e: any) {
  const n = (S.seenN || {})[typeof e.title === 'function' ? '' : e.title] || 0;
  return 1 / (1 + n * 0.8);
}
function seenCount(e: any) {
  if (!e || typeof e.title !== 'string') return;
  const N = S.seenN || (S.seenN = {});
  N[e.title] = (N[e.title] || 0) + 1;
}
/* A company that has stopped growing: the board asks for a plan. The second time, after ten years of investor money, it is not optional. */
/* what key customers and launches need from the engine */
function KAPI() {
  const T = (f: any, d: any) => {
    try {
      const v = f();
      return v == null || Number.isNaN(v) ? d : v;
    } catch (e) {
      return d;
    }
  };
  return {
    slots: () => (flagship() ? 2 : 1),
    fast: () => (flagship() ? 0.75 : 1),
    rnd: () => (flagship() ? 0.08 : 0) + 0.04 * (S.campus?.research || 0),
    arch: ARCH(),
    sector: S.sector,
    ctry: CTRY,
    hh,
    rng,
    money,
    mrr: () => T(() => mrr(), 0),
    burn: () => T(() => burn(), 0),
    eng: () => T(() => st('eng'), 0) + (S.team || 0),
    quality: () => T(() => mQual(), 1),
    supCov: () => T(() => supCov(), 1),
    opsHealth: () =>
      T(() => {
        const o = opsInfo();
        return o ? o.health : 70;
      }, 70),
    price: () => T(() => lev().price, 1),
    outage: () => T(() => S.users / cap() > 0.97, false),
    season: () => T(() => seasonNow().mul, 1),
    rival: () => (S.rival && S.rival.n) || '',
    log: (t: any, k: any) => log(t, k),
    inboxAdd: (m: any) => inboxAdd(m),
    usersPct: (v: any) => apply({ usersPct: v }),
    vpuPct: (v: any) => {
      S.vpuX = Math.round((S.vpuX || 1) * (1 + v / 100) * 1000) / 1000;
    },
    spend: (c: any, t: any) => {
      S.cash -= OUT(c, 'event', t);
    },
    trail: (t: any, k: any) => trailPush(t, k, 0, 0, 0),
  };
}
export function launchInfo(): any {
  if (!S || !S.clim) return null;
  try {
    return launchInfo0(S, KAPI());
  } catch (e) {
    return null;
  }
}
export function accountsInfo() {
  if (!S || !S.clim || S.phase !== 'hq') return null;
  return accountsView(S, ARCH(), S.sector, mrr());
}
/* ---------- the team's advice: what a founder would do next, with one tap ----------
   Every suggestion comes from the company's numbers and the calendar, says who is suggesting it and
   why, and carries the action itself. The brain ranks them by how much they matter right now. */
export function seasonAhead(k: any) {
  const c = calNow(),
    m = (c.m + k) % 12,
    y = c.y + Math.floor((c.m + k) / 12);
  try {
    return season(CTRY, ARCH() === 'software', m, y);
  } catch (e) {
    return { mul: 1 };
  }
}
export function whoMkt() {
  return st('mkt')
    ? `Your ${rn('mkt').toLowerCase()}`
    : S.flags && S.flags.priya === 'cofounder'
      ? 'Your co-founder'
      : 'Your growth adviser';
}
function whoTech() {
  /* only a real hire is called by their job: the co-founder leads product until there are engineers to lead */ return S.flags &&
    S.flags.priya === 'cofounder' &&
    st('eng') < 3
    ? `${castName(S, 'priya')}, your co-founder`
    : st('eng') >= 3
      ? `Your lead ${rn('eng').toLowerCase()}`
      : st('eng')
        ? `Your ${rn('eng').toLowerCase()}`
        : 'Your tech adviser';
}
function whoOps() {
  return st('ops') ? `Your ${rn('ops').toLowerCase()}` : 'Your operations adviser';
}
const BN = (t: any) => PlaceNames.place(t, (SK().b && SK().b[t] && SK().b[t].n) || (B[t] && B[t].n) || t);
function freePlot() {
  for (let k = 0; k < PLOT * S.cities.length; k++) if (plotOpen(k) && !S.b.some((b: any) => b.i === k)) return k;
  return null;
}
export function adviceInfo() {
  if (!S || !S.clim || S.phase !== 'hq') return [];
  const T = (f: any, d: any) => {
    try {
      return f();
    } catch (e) {
      return d;
    }
  };
  const out: any = [],
    L = lev(),
    m = T(() => mrr(), 0),
    rw = T(() => runwayM(), 99),
    e: any = T(() => econ(), {}),
    q = T(() => mQual(), 1),
    sc = T(() => supCov(), 1),
    cp = T(() => S.users / cap(), 0);
  const lv = (o: any) => ({ type: 'levers', price: L.price, disc: L.disc, budget: L.budget, mix: L.mix, ...o });
  const add = (w: any, who: any, t: any, d: any, act: any, al: any, learn: any) =>
    out.push({ w, who, t, d, act, al, learn });
  {
    const home = homeCity(),
      weak = S.cities
        .filter((c: any) => c !== home && cityDesks(c) > placedIn(c) + pendIn(c) && cityHealth(c) < 0.75)
        .sort((a: any, b: any) => cityHealth(a) - cityHealth(b))[0];
    if (weak) {
      const r =
        sc < 0.8 && rOK('sup')
          ? 'sup'
          : CITYR.find(
              (x) => rOK(x) && (!ROLES[x].max || st(x) + S.pend.filter((p: any) => p.r === x).length < ROLES[x].max),
            );
      if (r && S.cash > hireCost(r) * 3)
        add(
          7,
          whoOps(),
          `${weak} needs its own team`,
          `${placedIn(weak)} of ${cityDesks(weak)} desks in ${weak} are filled. A city with no team of its own brings in about half the growth of a staffed one.`,
          { type: 'hire', r, i: S.cities.indexOf(weak) },
          `Hire ${aRn(r)} for ${weak}`,
          'Each city needs people on the ground: sales, support and operations who know the market.',
        );
    }
  }
  /* the calendar: plan for the peak a month ahead, trim spend in a slow month */
  const nx: any = seasonAhead(1),
    now0 = T(() => seasonNow(), { mul: 1 });
  if (nx.name && nx.mul > 1.08 && m > 0 && !S.budgetPlan) {
    const b = Math.round(Math.max(L.budget * 1.6, L.budget + m * 0.05, 50000) / 1000) * 1000,
      nb = T(() => netBurn(), 0),
      rwA = nb + (b - L.budget) * 2 > 0 ? S.cash / (nb + (b - L.budget) * 2) : 99;
    if (rwA >= 6)
      add(
        8,
        whoMkt(),
        `${nx.name} is next month: get ready`,
        `Demand rises about ${Math.round((nx.mul - 1) * 100)}% next month. ${L.budget > 0 ? `Raise marketing from ${money(L.budget)} to ${money(b)}` : `Start marketing at ${money(b)} a month`} now so ads and offers are live when buyers arrive${cp > 0.75 ? ', and add capacity first: you are already at ' + Math.round(cp * 100) + '%' : ''}.`,
        lv({ budget: b, plan: { budget: L.budget, months: 2 } }),
        `Raise marketing to ${money(b)} for ${nx.name}`,
        'Founders plan for the peak a month ahead: offers, stock, staff and ad spend ready before demand arrives, then back to normal after.',
      );
    else if (L.budget > 0)
      add(
        6,
        advisor(),
        `${nx.name} is next month, but cash is short`,
        `Demand rises about ${Math.round((nx.mul - 1) * 100)}% next month, but a bigger ad budget would leave under six months of cash. Keep marketing where it is and run an offer that costs nothing upfront, like a bundle or free delivery over a minimum order.`,
        lv({ disc: Math.max(L.disc, 5), plan: { disc: L.disc, months: 2 } }),
        'Run a small season offer (5% off)',
        'A peak season does not pay if it leaves you without cash afterwards. Founders with short runway use offers that cost nothing until a sale is made.',
      );
  }
  if (now0.name && now0.mul < 0.92 && L.budget > 0 && !(nx.mul > 1.08)) {
    const b = Math.round((L.budget * 0.6) / 1000) * 1000;
    add(
      5,
      advisor(),
      `${now0.name}: demand is down`,
      `Fewer buyers this month. Ads cost the same but convert less, so trim marketing from ${money(L.budget)} to ${money(b)} until demand returns.`,
      lv({ budget: b }),
      `Trim marketing to ${money(b)}`,
      'Spend where demand is: cut in slow months, lean in when buyers are out.',
    );
  }
  /* money */
  const recentUp = (S.trail || []).some(
      (t: any) => t.k === 'levers' && t.mi >= (S.mi || 0) - 1 && /marketing to/.test(t.t),
    ),
    seasonOn = !!S.budgetPlan;
  if (rw < 4 && L.budget > 0 && (rw < 2 || !(recentUp || seasonOn))) {
    const b =
      Math.round(
        (seasonOn && S.budgetPlan.budget != null ? Math.min(S.budgetPlan.budget, L.budget) * 0.6 : L.budget * 0.4) /
          1000,
      ) * 1000;
    add(
      10,
      advisor(),
      `Only about ${runwayLabel(rw)} of cash left`,
      `${seasonOn ? 'The season push has to end early. ' : ''}Cut marketing to ${money(b)} now, chase every unpaid invoice, and start talking to investors or a lender this week. Survival first, growth second.`,
      lv({ budget: b }),
      `Cut marketing to ${money(b)}`,
      'When runway is short, founders cut what does not pay back within months, collect cash owed, and start raising before they are desperate.',
    );
  }
  if (e.ltvcac >= 3 && rw > 12 && runwayInfo().k !== 'thin' && m > 0 && !seasonOn && L.budget < BUDMAX) {
    const b = Math.min(BUDMAX, Math.round(Math.max(L.budget * 1.3, L.budget + 50000) / 1000) * 1000);
    add(
      6,
      advisor(),
      'Marketing is paying back well',
      `Each customer is worth ${e.ltvcac.toFixed(1)} times what it costs to win them, and ${rw >= 99 ? 'you earn more than you spend' : 'you have over a year of cash'}. Spending more here grows revenue profitably.`,
      lv({ budget: b }),
      `Raise marketing to ${money(b)}`,
      'Spend more on marketing while a customer is worth at least three times what it costs to win, and stop when it is not.',
    );
  }
  if (e.ltvcac > 0 && e.ltvcac < 1 && L.budget > 0) {
    const b = Math.round((L.budget * 0.5) / 1000) * 1000;
    add(
      8,
      advisor(),
      'Marketing is losing money',
      `A customer is worth only ${e.ltvcac.toFixed(1)} times what it costs to win them: every rupee of ads loses money. Halve it and fix retention first.`,
      lv({ budget: b }),
      `Halve marketing to ${money(b)}`,
      'Never scale marketing that loses money per customer. Fix the product or retention first, then spend.',
    );
  }
  if (L.disc >= 15 && rw < 12)
    add(
      6,
      advisor(),
      `A ${L.disc}% discount is eating your margin`,
      'Discounts bring customers who leave when they end. With under a year of cash, end the discount and compete on product.',
      lv({ disc: 0 }),
      'End the discount',
      'Discounts are a loan against future margin. Use them for a launch or a season, not as a strategy.',
    );
  if (q > 1.1 && L.price <= 1.02 && sc > 0.7)
    add(
      5,
      whoMkt(),
      'Customers rate you above the rest: charge for it',
      `Your product is clearly better than what customers expect for the price. A 10% price rise loses few customers and goes straight to profit.`,
      lv({ price: Math.min(1.5, Math.round((L.price + 0.1) * 100) / 100) }),
      'Raise price 10%',
      'The best time to raise prices is when customers clearly get more than they pay for.',
    );
  /* product, support, operations, team */
  if (cp > 0.85) {
    const t = ['farm', 'wh'].find((x) => B[x] && count(x, S.city) < maxN(x, S.city)),
      i = freePlot();
    if (t && i != null)
      add(
        9,
        whoTech(),
        `You are at ${Math.round(cp * 100)}% of capacity`,
        `New ${U()} will soon be turned away. ${buildIt(BN(t))} now; it takes time to come online.`,
        { type: 'build', t, i },
        `${buildIt(BN(t))} (${money(cost(t, 1))})`,
        'Add capacity before you hit the limit. Turning customers away during growth costs far more than an early build.',
      );
  }
  if (sc < 0.7 && S.users > 1500)
    add(
      8,
      whoOps(),
      `Support covers only ${Math.round(sc * 100)}% of customers`,
      'Tickets wait days. Unanswered problems become cancellations and angry posts. Hire support now.',
      { type: 'hire', r: 'sup' },
      hireLabel('sup'),
      'Support is cheaper than churn. Watch how long a ticket waits and hire before it hurts.',
    );
  if (q < 0.95)
    add(
      7,
      whoTech(),
      'The product is behind what customers expect',
      `Customers compare what they get with what they pay. Another ${rn('eng').toLowerCase()} improves the product every month from the day they join.`,
      { type: 'hire', r: 'eng' },
      hireLabel('eng'),
      'When customers say the product is behind, invest in the product before marketing. Ads bring people to a product; only the product keeps them.',
    );
  if (S.morale < 45) {
    const t =
        count('cafe', S.city) < maxN('cafe', S.city)
          ? 'cafe'
          : count('gym', S.city) < maxN('gym', S.city)
            ? 'gym'
            : null,
      i = freePlot();
    if (t && i != null)
      add(
        7,
        st('hr') ? `Your ${rn('hr').toLowerCase()}` : 'Your chief of staff',
        `Team morale is ${Math.round(S.morale)}`,
        'Tired people make mistakes and start interviewing elsewhere. A break space helps every day; so does a week without new fires.',
        { type: 'build', t, i },
        `${buildIt(BN(t))} (${money(cost(t, 1))})`,
        'Morale is a lead indicator: it drops months before people quit. Fix it before the resignations start.',
      );
  }
  {
    const r = S.rival;
    if (r && r.price < L.price - 0.1 && q < 1.05)
      add(
        5,
        whoMkt(),
        `${r.n} is ${Math.round((L.price - r.price) * 100)}% cheaper`,
        'Matching on price starts a race to the bottom. Make the product clearly better, or price 5% lower and win on service.',
        lv({ price: Math.max(0.7, Math.round((L.price - 0.05) * 100) / 100) }),
        'Lower price 5%',
        'Compete on value, not only price. Price wars are won by whoever has the most cash, rarely the startup.',
      );
  }
  {
    const d = T(() => dueList().filter((r) => !pend(r.id) && (r.req || []).every((x) => done(x))), [])[0];
    if (d && S.cash > regCost(d))
      add(
        9,
        advisor(),
        `${d.name} is due`,
        'Missed filings turn into fines and notices, and investors check them in due diligence.',
        { type: 'file', id: d.id, ...(d.id === 'incorp' ? { v: 'pvt' } : {}) },
        `File ${d.name} (${money(regCost(d))})`,
        'Keep a compliance calendar. Fines and notices cost more than the filing ever did.',
      );
  }
  {
    const g = bootOK();
    if (g)
      add(
        7,
        advisor(),
        `You may not need a ${g.n}`,
        `Revenue is at ${g.n} level and the company makes a profit. You can pass this milestone on your own money and keep ${S.own}% of the company, or raise to grow faster.`,
        { type: 'bootstrap' },
        'Stay bootstrapped',
        'Raise when money buys growth you cannot fund yourself. If profits pay for growth, a round costs ownership and control.',
      );
  }
  /* the home market is filling up: more cities reach more of it; past that, growth comes from abroad or a second business */
  {
    const f = T(() => mktFull(), 0),
      rc = T(() => mktReach(), 1),
      cn = PK ? PK.name : 'India';
    if (f >= 0.6 && rc < 1 && S.clock >= (S.cd || 0))
      add(
        f >= 0.85 ? 9 : 7,
        advisor(),
        `You have won ${Math.round(f * 100)}% of the market your cities reach`,
        `Growth slows as you run out of new customers in ${S.cities.length === 1 ? S.city : 'your cities'}. ${S.cities.length === 1 ? 'You reach' : 'Your ' + S.cities.length + ' cities reach'} about ${Math.round(rc * 100)}% of ${cn}. Each new city opens more of the country.`,
        { type: 'cityMenu' },
        'Open a new city',
        'Every market has a ceiling. Founders see it coming and open the next market before growth stalls.',
      );
  }
  /* the next goal waits only on a bigger HQ: say so plainly */
  {
    const g = GOALS[S.goal],
      hq = S.b.find((b: any) => b.t === 'hq' && b.i < PLOT);
    if (g && g.hq && hqL() < g.hq && hq && !hq.up && (m >= goalAt(g) * 0.7 || S.users >= T(() => cap(), 1e12) * 0.95)) {
      const c = T(() => cost('hq', hq.lvl + 1), 0);
      add(
        9,
        advisor(),
        `The ${g.n} needs HQ level ${g.hq}`,
        `${m >= goalAt(g) ? 'Revenue is already there. ' : ''}Bankers will not take the ${g.n} to market until your headquarters is level ${g.hq}; yours is level ${hqL()}. A bigger HQ also adds desks and lets every building grow further.`,
        { type: 'upgrade', i: hq.i },
        `Upgrade HQ to level ${hq.lvl + 1} (${money(c)})`,
        'Big milestones have entry tickets beyond revenue: the right office, governance and filings. Founders line them up before the numbers arrive.',
      );
    }
  }
  /* what to build next, if a key customer asked or the odds are good */
  {
    const li = launchInfo();
    if (li && !li.cur && li.list.length && rw > 9) {
      const x = [...li.list].sort((a, b) => (b.asker ? 20 : 0) + b.odds - ((a.asker ? 20 : 0) + a.odds))[0];
      if (x && x.odds >= 50 && S.cash > x.cost * 3)
        add(
          x.asker ? 7 : 4,
          whoTech(),
          `Build ${x.n} next`,
          `${x.asker ? `${x.asker} asked for it. ` : ''}It costs ${money(x.cost)} and ${x.months} month${x.months === 1 ? '' : 's'} of work.`,
          { type: 'launch', id: x.id },
          `Start building (${money(x.cost)})`,
          'Build what paying customers ask for, and ship a small version first.',
        );
    }
  }
  out.sort((a: any, b: any) => b.w - a.w);
  const seen: any = {};
  return out
    .filter((a: any) => {
      const k = a.act && a.act.type === 'levers' ? 'lev' : a.t;
      if (seen[k]) return false;
      seen[k] = 1;
      return true;
    })
    .map((a: any) => advCheck(a, L))
    .filter(Boolean)
    .slice(0, 4);
}
/* Every suggestion is checked against the money: what it costs now and each month, and the months of cash left after.
   A marketing increase that would leave under six months is cut to the most the company can safely spend. */
function advCheck(a: any, L: any) {
  const T = (f: any, d: any) => {
    try {
      return f();
    } catch (e) {
      return d;
    }
  };
  const nb = T(() => netBurn(), 0),
    rwNow = nb > 0 ? S.cash / nb : 99,
    act = a.act || {};
  let once = 0,
    month = 0;
  if (act.type === 'levers' && act.budget != null) month = act.budget - L.budget;
  else if (act.type === 'build') once = T(() => cost(act.t, 1), 0);
  else if (act.type === 'file') once = T(() => regCost(REGS.find((r) => r.id === act.id)), 0);
  else if (act.type === 'launch') {
    const x = T(() => launchInfo().list.find((y: any) => y.id === act.id), null);
    once = x ? x.cost : 0;
  } else if (act.type === 'hire') {
    /* never suggest a hire the company cannot pay for today */ if (T(() => hireCost(act.r), 0) > S.cash) return null;
    return a;
  } else return a; // hires carry their own plan (hirePlan); price and discount changes cost nothing up front
  if (!once && !month) return a;
  const rwA = nb + month > 0 ? (S.cash - once) / (nb + month) : 99,
    r = (x: any) =>
      x >= 99
        ? 'a profitable company'
        : `about ${Math.max(0, Math.round(x))} month${Math.round(x) === 1 ? '' : 's'} of cash`;
  if (month > 0 && rwA < 6) {
    const room = nb > 0 ? S.cash / 6 - nb : S.cash / 6 - nb;
    const safe = Math.floor(Math.max(0, L.budget + room) / 1000) * 1000;
    if (safe <= L.budget + 10000) return null;
    const act2 = { ...act, budget: safe },
      rw2 = nb + (safe - L.budget) > 0 ? S.cash / (nb + safe - L.budget) : 99;
    return {
      ...a,
      act: act2,
      al: `Raise marketing to ${money(safe)} (the safe amount)`,
      chk: {
        ok: true,
        t: `${money(act.budget)} would leave under six months of cash, so this is the most you can safely spend: ${money(safe)} a month, leaving ${r(rw2)}.`,
      },
    };
  }
  const cost_ = once
    ? `${money(once)} now`
    : month > 0
      ? `${money(month)} more a month`
      : `${money(-month)} less a month`;
  const m_ = (x: any) =>
      x >= 24
        ? 'over two years of cash'
        : `about ${Math.max(0, Math.round(x))} month${Math.round(x) === 1 ? '' : 's'} of cash`,
    profA = nb + month <= 0,
    nowT =
      nb <= 0
        ? S.fin && S.fin.months && S.fin.months.slice(-3).some((x: any) => x && x.net < 0)
          ? "At this month's rates you are profitable"
          : 'You are profitable'
        : `You have ${m_(rwNow)}`,
    aftT = profA
      ? nb <= 0
        ? ', and still will be after this'
        : ', and will be profitable after this'
      : `${nb <= 0 ? ', but not after this: you would have' : '; after this,'} ${m_(rwA)}`;
  return {
    ...a,
    chk: {
      ok: rwA >= 6 || month < 0,
      t: `Costs ${cost_}. ${nowT}${aftT}.${rwA < 6 && month >= 0 ? ' That is under six months: only do it if it brings money in fast.' : ''}`,
    },
  };
}
/* what an event needs to know to size itself to this company */
function evX() {
  const T = (f: any) => {
    try {
      return f();
    } catch (e) {
      return 0;
    }
  };
  return {
    burn: Math.max(
      0,
      T(() => burn()),
    ),
    mrr: T(() => mrr()),
    arr: Math.max(
      T(() => arr()),
      T(() => mrr()) * 12,
    ),
    cash: S.cash,
    runway: T(() => runwayM()) ?? 99,
    fx: T(() => fxRate()) || SP.BASE_RATE,
    usdRev: T(() => SP.dollarsOf(PRF(), mrr(), fxRate())),
    heads: T(() => heads()) + (S.team || 0),
    val: S.val || 0,
    money,
    makerSide: T(() => makerSide()) || 'engineering',
    // the month, and the month a co-founder's vest was agreed, for cards whose terms depend on them (crises.ts)
    mi: S.mi || 0,
    vestAt: S.flags?.vestAt,
  };
}
const evNeed = (e: any, X: any) => {
  if (!e.need) return true;
  try {
    return !!e.need(X);
  } catch (x) {
    return false;
  }
};
const evDyn = (e: any, X: any) => {
  if (!e.dyn) return e;
  try {
    return e.dyn(X, e) || e;
  } catch (x) {
    return e;
  }
};
/* The campus events written by hand carry fixed amounts (a ₹12L offsite, a ₹1.5 crore ad slot) sized for a company making about
   ₹1.5 crore a month. For a company a tenth of that size they were more than it had ever held; for one forty times bigger they were
   small change. sizeEv scales them to this company: costs grow with the square root of revenue, between a quarter and twelve times
   (a steeper scale made the late game too expensive: careful founders' wins fell from 8 of 30 to 2 of 30).
   The same amount quoted in the text, labels and results is rewritten to match. Events marked fix (one customer's refund, one
   person's pay) keep their numbers; events for listed companies and ones that work out their own numbers (dyn) are already sized. */
const SIZE_REF = 15000000,
  sizeK = () => Math.max(0.25, Math.min(12, Math.sqrt(Math.max(1, mrr()) / SIZE_REF)));
const nice2 = (v: any) => {
  const a = Math.abs(v);
  if (a < 1) return 0;
  const p = Math.pow(10, Math.floor(Math.log10(a)) - 1);
  return Math.sign(v) * Math.round(a / p) * p;
};
function sizeEv(e: any) {
  if (!e || e.fix || e.dyn || e.sz || !S.clim || S.phase !== 'hq' || !Array.isArray(e.c) || PUB.includes(e)) return e;
  const k = sizeK();
  if (Math.abs(k - 1) < 0.12) return e;
  const map: any[] = [],
    sc = (fx: any) => {
      if (!fx || typeof fx.cash !== 'number' || Math.abs(fx.cash) < 10000) return fx;
      const n = nice2(fx.cash * k);
      map.push([Math.abs(fx.cash), Math.abs(n)]);
      return { ...fx, cash: n };
    };
  const c = e.c.map((o: any) => ({
      ...o,
      fx: o.fx ? sc(o.fx) : o.fx,
      win: o.win ? { ...o.win, fx: sc(o.win.fx) } : o.win,
      lose: o.lose ? { ...o.lose, fx: sc(o.lose.fx) } : o.lose,
    })),
    to = e.to ? { ...e.to, fx: sc(e.to.fx) } : e.to;
  if (!map.length) return e;
  const m = PK ? PK.m : 1,
    sym = PK ? String(PK.sym).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') : '',
    re = PK
      ? new RegExp(sym + '(\\d[\\d,]*(?:\\.\\d+)?)(k|M|B)?(?![A-Za-z])', 'g')
      : /₹\s?(\d[\d,]*(?:\.\d+)?)\s?(crore|lakh|Cr|L|k|K)?(?![A-Za-z])/g,
    un: any = PK ? { k: 1e3, M: 1e6, B: 1e9 } : { crore: 1e7, Cr: 1e7, lakh: 1e5, L: 1e5, k: 1e3, K: 1e3 };
  const tx = (t: any) =>
    typeof t !== 'string'
      ? t
      : t.replace(re, (all: any, n: any, u: any) => {
          const v = (Number(String(n).replace(/,/g, '')) * (u ? un[u] : 1)) / m,
            h = map.find((x: any) => Math.abs(x[0] - v) <= x[0] * 0.03);
          return h ? money(h[1]) : all;
        });
  return {
    ...e,
    sz: 1,
    text: tx(e.text),
    to: to ? { ...to, t: tx(to.t) } : to,
    c: c.map((o: any) => ({
      ...o,
      l: tx(o.l),
      t: tx(o.t),
      win: o.win ? { ...o.win, t: tx(o.win.t) } : o.win,
      lose: o.lose ? { ...o.lose, t: tx(o.lose.t) } : o.lose,
    })),
  };
}
function stalled() {
  const h = S.hist || [];
  if (h.length < 14) return false;
  const a = h[h.length - 13],
    b = h[h.length - 1];
  return a > 0 && b / a < 1.12;
}
function plateauEvent() {
  if (!S.clim || S.listed || S.phase !== 'hq' || (S.goal || 0) < 2 || !stalled()) return null;
  const mi = S.mi || 0;
  if (mi - (S.platAt ?? -99) < 18) return null;
  /* a VC fund has to return its money: eight years after the first raise a stalled company must pick a way forward,
    and the second time it comes round (the fund's extension is over) only a sale or a hand-over is left, so a profitable
    company that stalls below the IPO bar ends instead of looping through "open a new market" for ever */
  const forced = (S.platN || 0) >= 1 && mi - (S.firstRaiseAt ?? 0) >= 96,
    final = forced && (S.fundN || 0) >= 1;
  if (forced) S.fundN = (S.fundN || 0) + 1;
  S.platAt = mi;
  S.platN = (S.platN || 0) + 1;
  const a = Math.max(arr(), mrr() * 12),
    prof = ((S.fin && S.fin.months) || []).slice(-6).filter((x: any) => opNet(x) > 0).length >= 4,
    pe = Math.max(1, Math.round((a * Service.buyerMultiple(prof, S.service) * (clim().fm || 1)) / 1e5)) * 1e5,
    peMe = payout(pe),
    rescue = exitReview('pe', listingRecord(S.fin?.months || []), S.service?.misses) === 'rescue',
    why = `Revenue has grown less than 12% in a year${prof ? ' while the company makes a profit' : ''}.${Service.backlog(S.service) ? ' The buyer cut its offer for the service backlog.' : ''}`;
  const grow: any[] = [
    {
      l: 'Open a new market (about a fifth of your cash)',
      fx: { cashPct: -20, usersPct: 25, hype: 8, morale: 4 },
      t: 'A new city, a new team, new customers. Growth comes back, for now.',
    },
    {
      l: 'Bet on a second product',
      odds: 0.45,
      win: {
        fx: { cashPct: -15, usersPct: 35, hype: 12, morale: 6 },
        t: 'It works. Customers buy both, and the growth chart bends upward again.',
      },
      lose: {
        fx: { cashPct: -25, morale: -10, hype: -6 },
        t: 'Nobody wanted it. A year of work and a lot of cash, written off.',
      },
    },
  ];
  const c: any[] = [
    ...(final ? [] : grow),
    {
      l: `Sell to a private equity firm for ${money(pe)} (${peMe > 0 ? `you get ${money(peMe)}` : 'investors are paid first: you get nothing'})`,
      pe,
      rescue,
      t: '',
    },
    {
      // no label says whether this wins (docs/hard-choices.md): the card's text gives the record, the founder judges
      l: 'Run it for profit and hand over to a CEO',
      retire: 1,
      t: '',
    },
  ];
  if (!forced)
    c.push({
      l: 'Not yet. Keep going as we are',
      fx: { morale: -3, hype: -4 },
      t: 'The board minutes say "noted". Nobody looks happy.',
    });
  return {
    title: final
      ? "Your investors' fund is closing"
      : forced
        ? 'Your investors want their money back'
        : 'The board wants a plan',
    text: final
      ? `The fund that backed you has used its extension and must return its money this year. ${why} The board will not fund another growth push: sell the company or hand it to a CEO.`
      : forced
        ? `It has been eight years since investors put money in, and their fund has to return it soon. ${why} Pick a way forward: grow again, sell, or hand over.`
        : `${why} Your investors ask the question every stalled company hears: how does this get bigger, or how do we get out?`,
    why: `Why now: ${why.charAt(0).toLowerCase() + why.slice(1, -1)}.`,
    c,
  };
}
function evWeight0(e: any, F = B2.featuresOf(brainRaw())) {
  return B2.baseWeight(evKind(e), F);
}
function wPick(list: any) {
  if (!S.clim || list.length < 2) return list[rnd(list.length)];
  const F = B2.featuresOf(brainRaw()),
    w = list.map((e: any) =>
      eventWeight(evWeight(e, F), e, S.sector),
    ) /* your own earlier choices coming back first, then your sector's own problems */,
    t = w.reduce((a: any, b: any) => a + b, 0);
  let x = rng() * t;
  for (let i = 0; i < list.length; i++) {
    x -= w[i];
    if (x <= 0) return list[i];
  }
  return list[list.length - 1];
}
/* every ordinary event that could happen to this company this month */
function evPool(EX: any) {
  return [
    ...H.filter(
      (e) =>
        evNeed(e, EX) &&
        famOK(e) &&
        fits(e) &&
        indOK(e) &&
        (!e.acq ||
          (S.goal >= 2 &&
            (!S.clim ||
              (((mom() || 0) > 0.03 || (S.goal >= 4 && profitRun(6))) &&
                runwayM() >= 9 &&
                (S.mi || 0) - (S.acqOfferAt ?? -99) >= 24)))) &&
        (!e.min || S.goal >= e.min) &&
        (!e.when || e.when(S)) &&
        (!e.sec || e.sec === S.sector) &&
        (!e.grp || e.grp === sec().grp) &&
        (!e.arch || e.arch.includes(ARCH())) &&
        (!e.city || e.city === S.city) &&
        !(e.acq && S.listed),
    ),
    ...(PK ? PK.events : []),
    ...LEVENTS().filter((e: any) => !e.grp || e.grp === sec().grp),
    ...(S.listed ? PUB.filter(indOK) : []),
  ];
}
// A garage customer can return on campus. No extra timer or modal queue.
function campusContract() {
  const f = S.flags;
  if (
    !f ||
    !['expand', 'protect'].includes(f.pilotClosed) ||
    f.contractEnd ||
    S.listed ||
    S.phase !== 'hq' ||
    S.cash <= 0
  )
    return null;
  const delivery = ['food', 'qcom', 'logistics'].includes(S.sector);
  const promise = delivery
    ? 'a dedicated dispatch window'
    : goods()
      ? 'priority production slots'
      : 'a dedicated support line';
  const contact =
    f.pilot === 'split'
      ? 'the buyer who split the onboarding bill'
      : f.pilot === 'paid'
        ? 'the buyer whose onboarding you paid for'
        : 'the buyer from your small pilot';
  const voice = f.priya === 'cofounder' ? 'priya' : 'you';
  const rival = S.rival?.n || castName(S, 'kabir');
  if (!f.contractTeam) {
    if (S.mi < (S.miU ?? 0) + 2) return null;
    /* priced in runway: about three weeks of spending, so cover is a real cost at every company size */
    const cost = Math.max(1, Math.round(mrr() * 0.12), Math.round((Math.max(0, burn()) * 0.7) / 1000) * 1000);
    return {
      title: 'The buyer asks for priority',
      arc: { name: 'After the pilot', step: 1, of: 2 },
      text: `In ${S.city}, ${contact} wants ${promise}. ${f.pilotClosed === 'expand' ? 'You expanded the last deal quickly. They expect another fast yes.' : 'You set limits last time. They want to know if those limits still hold.'}`,
      lines: [[voice, 'We can cover this launch. Who takes the night shift when the next one comes?']],
      c: [
        {
          l: `Book extra cover for ${money(cost)}`,
          fx: { cash: -cost, usersPct: 5 },
          flag: { contractTeam: 'cover' },
          t: 'The extra shift gets the launch out. The buyer now expects you to pay for the next launch too.',
        },
        {
          l: 'Move the team onto nights',
          fx: { morale: -10, usersPct: 7 },
          flag: { contractTeam: 'nights' },
          later: 'nightsBurnout',
          t: 'Orders come in. The team asks for the next weekend off.',
        },
        {
          l: 'Keep the normal service window',
          fx: { hype: -3, morale: 4, usersPct: -2 },
          flag: { contractTeam: 'limits' },
          t: `The buyer takes a smaller allocation and starts talking to ${rival}. Your other customers keep their slots.`,
        },
        {
          l: 'Offer priority as a paid plan',
          odds: 0.5,
          win: {
            fx: { cash: Math.max(1, Math.round(mrr() * 0.15)), usersPct: 2, hype: 2 },
            flag: { contractTeam: 'cover' },
            t: 'They sign for the paid plan. Priority is now something you sell, not something you give away.',
          },
          lose: {
            fx: { hype: -4, usersPct: -3 },
            flag: { contractTeam: 'limits' },
            t: `They feel squeezed in the middle of a pilot and move part of the work to ${rival}.`,
          },
        },
      ],
      learn:
        'A large sale can squeeze out other customers. Count the cost of serving the contract before promising priority.',
    };
  }
  if (S.mi < f.contractTeamAt + 3) return null;
  const tired = f.contractTeam === 'nights',
    limited = f.contractTeam === 'limits';
  return {
    title: tired ? 'The night shift wants an answer' : 'Renewal day in ' + S.city,
    arc: { name: 'After the pilot', step: 2, of: 2 },
    text: tired
      ? `The team still remembers those nights. ${rival} is offering weekday shifts. Another rush order just arrived.`
      : limited
        ? `The buyer split the work with ${rival}. Your regular customers want to reserve those same slots for next quarter.`
        : 'The shift logs show how much priority service costs. The buyer wants to renew at the standard rate.',
    lines: [
      [
        voice,
        tired
          ? 'We promised them a weekend. I put it on the calendar.'
          : limited
            ? 'Whose order do we turn away if both call on Friday?'
            : 'Our last invoice never included the extra shift.',
      ],
    ],
    c: [
      {
        l: tired
          ? 'Give the team the weekend'
          : limited
            ? 'Reserve the regular slots'
            : 'Quote a separate priority fee',
        fx: { usersPct: -2, morale: tired ? 14 : 6, hype: 2 },
        flag: { contractEnd: 'team' },
        t: tired
          ? 'The rush order goes elsewhere. On Monday the whole shift comes back.'
          : 'The buyer trims the order. The team can now serve everyone on the schedule.',
      },
      {
        l: tired ? 'Accept another rush order' : 'Guarantee priority at the old rate',
        fx: { usersPct: 6, morale: tired ? -14 : -7 },
        flag: { contractEnd: 'volume' },
        t: 'The buyer signs. The weekend roster fills up again.',
      },
    ],
    learn:
      'Measure a deal by the margin and capacity it leaves for the next one. Working extra hours can hide the true cost.',
  };
}
function hqEvent__() {
  const dm = director(),
    beat = brainBeat();
  if (beat === 'breather' && rng() < 0.7) {
    /* the brain gives the player room to act */ S.nextEvent = S.clock + 150 + rnd(60);
    render();
    return;
  }
  if (dm === 'relief' && rng() < 0.4 && (S.mi || 0) - (S.relief || -99) >= 6) {
    S.relief = S.mi || 0;
    const e = RELIEF[rnd(RELIEF.length)](arr(), CTRY);
    setM({ k: 'event', e });
    S.nextEvent = S.clock + 200 + rnd(60);
    render();
    return;
  }
  /* the founder's plan, its yearly review, or a choice between the two worst problems (systems/mind.ts) */
  const thought = dm === 'relief' ? null : mindEvent();
  if (thought) {
    setM({ k: 'event', e: thought });
    S.nextEvent = S.clock + 200 + rnd(40);
    render();
    return;
  }
  // Deal with a severe service gap before bringing in a new audience.
  if (beat === 'threat' && S.br?.top?.k === 'support' && S.br.top.score >= 0.8 && !S.supportShift && supCov() < 0.65) {
    const fee = Math.max(1000, Math.round(roleSal('sup') * (S.infl || 1) * cityMul('sal')));
    const choices: any[] = [
      {
        l: 'Move the team onto support',
        fx: { morale: -4, hype: -1 },
        x: 'coverShift',
        t: 'For two months the team can cover 2,000 more customers. They need a permanent solution.',
      },
      {
        l: 'Narrow the service window',
        fx: { usersPct: -2, morale: 3 },
        t: 'Some customers leave. The team gets its evenings back.',
      },
    ];
    if (S.cash > fee)
      choices.unshift({
        l: 'Book temporary help · ' + money(fee),
        fx: { cash: -fee },
        x: 'coverTemps',
        t: 'For two months contractors cover 4,000 extra customers. Hire or automate before they leave.',
      });
    S.supportShift = { until: 0, extra: 0 };
    setM({
      k: 'event',
      e: {
        title: 'The support queue is overflowing',
        why: 'Why now: ' + S.br.top.why + '.',
        text:
          'Customers are posting unanswered tickets. ' +
          (S.rival?.n || 'A rival') +
          ' is replying to them. Who takes the next shift?',
        fix: true,
        c: choices,
      },
    });
    S.nextEvent = S.clock + 180;
    brainHit(M.e);
    render();
    return;
  }
  const callback =
    S.broadcast?.stage === 'booked' || (S.broadcast?.stage === 'closed' && S.broadcast.served < S.broadcast.target);
  if (dm !== 'relief' && (callback || (!S.broadcast && beat !== 'threat' && S.br?.top?.k !== 'support'))) {
    const episode = onAir(S, cap(), bname);
    if (episode) {
      episode.why =
        S.broadcast?.stage === 'closed'
          ? 'Your missed bookings are up for review.'
          : callback
            ? 'The host is checking the promise you made on air.'
            : S.campus?.episodes?.length
              ? 'Your studio booked this interview.'
              : 'The host wants to hear from a local founder with paying customers.';
      setM({ k: 'event', e: episode });
      S.nextEvent = S.clock + 180;
      render();
      return;
    }
  }
  const renewal = campusContract();
  if (renewal) {
    setM({ k: 'event', e: renewal });
    S.nextEvent = S.clock + 180;
    render();
    return;
  }
  {
    const ad = arcDue(),
      tw = ad.filter((e) => String(e.id).startsWith('tw_'));
    /* from the third year the ordinary cards have mostly been seen: a story told once comes first whenever one is ready */
    if (tw.length || (ad.length && rng() < ((S.mi || 0) >= 24 ? 0.75 : 0.45))) {
      /* a story already under way continues before a new one starts */ const cont = ad.filter(
        (e) => e.arc && e.arc[1] > 1,
      );
      /* a large company hears its own kind of story first (scale-stories.ts) */
      const grown = ad.filter((e) => String(e.id).startsWith('sc_')),
        from = grown.length && rng() < 0.65 ? grown : ad;
      setM({
        k: 'event',
        e: brainTag(arcEvent(tw.length ? tw[0] : cont.length && rng() < 0.7 ? wPick(cont) : wPick(from))),
      });
      brainHit(M.e);
      S.nextEvent = S.clock + 150 + rnd(60);
      render();
      return;
    }
  }
  if (aiReady() && !S.aiBusy && rng() < 0.5) {
    S.aiBusy = 1;
    S.nextEvent = S.clock + 150 + rnd(60);
    emit({ t: 'need_ai', kind: 'event' });
    return;
  }
  {
    const pe = plateauEvent();
    if (pe) {
      setM({ k: 'event', e: pe });
      brainHit(pe);
      S.nextEvent = S.clock + 180 + rnd(60);
      render();
      return;
    }
  }
  const CA = S.chalAt || (S.chalAt = {}),
    chal = CHAL.filter((x, ix) => {
      if ((S.mi || 0) - (CA[ix] ?? -99) < 24) return false;
      try {
        return x.when();
      } catch (e) {
        return false;
      }
    });
  if (chal.length && rng() < 0.35) {
    const pk = chal[rnd(chal.length)];
    CA[CHAL.indexOf(pk)] = S.mi || 0;
    const ev = pk.make();
    if (!famOK(ev)) {
      render();
      return;
    }
    famMark(ev);
    setM({ k: 'event', e: brainTag(ev) });
    brainHit(ev);
    S.nextEvent = S.clock + 150 + rnd(60);
    render();
    return;
  }
  /* every pop-up must follow from something: the company's state, a habit, an earlier choice, the kind of business or the country.
    Pure luck still happens, but at most once in nine months, so the game never feels like random noise. */
  const EX = evX(),
    mi0 = S.mi || 0,
    { events: fresh, reset } = ordinaryPool(EX);
  if (!fresh.length) {
    S.nextEvent = S.clock + 150 + rnd(60);
    render();
    return;
  }
  /* every one of these has been seen in this game: most months say nothing instead of saying it again, and the one that does
     come back is among those seen longest ago */
  if (reset && S.seenH && rng() < 0.75) {
    S.nextEvent = S.clock + 230 + rnd(70);
    render();
    return;
  }
  if (!S.seenH) S.seenH = [];
  const cr = fresh.filter((x) => x.tl);
  const e = cr.length && rng() < timedChance(dm === 'pressure') ? wPick(cr) : wPick(fresh);
  if (isLuck(e)) S.luckAt = mi0;
  famMark(e);
  brainLog(e);
  seenCount(e);
  S.seenH.push(e.title);
  if (S.seenH.length > 160) S.seenH.shift();
  /* about one decision every two months (a month is 120 seconds): every six weeks or so under pressure, three months after relief. Fewer, better pop-ups. */ S.nextEvent =
    S.clock + (dm === 'pressure' ? 170 + rnd(50) : dm === 'relief' ? 320 + rnd(60) : 230 + rnd(70));
  if (e.acq) {
    S.acqOfferAt = S.mi || 0;
    const eq = S.clim ? exitQual() : { m: 1, up: [], down: [] };
    /* only growing companies with cash in the bank get a strategic offer, at most one every two years; priced like the bankers' offers: revenue × a multiple for your stage, more for fast growth, less in a winter */ const gi =
        Math.min(S.goal, GOALS.length - 1),
      g = mom() || 0,
      val = S.clim
        ? Math.round(
            Math.max(arr(), mrr() * 12) *
              Math.min(5, rMult(GOALS[gi]) * 0.32) *
              eq.m *
              clim().fm *
              (1 + Math.max(-0.05, Math.min(0.05, g / 2))),
          )
        : Math.round(arr() * (6 + rnd(8))),
      r = ACQ[rnd(ACQ.length)];
    setM({
      k: 'event',
      e: {
        title: 'Acquisition offer',
        text: `${r} offers ${money(val)} to buy ${S.co} outright.${qualTxt(eq)}`,
        c: [
          { l: `Sell for ${money(val)}`, sell: val },
          {
            l: 'Decline, keep building',
            fx: { hype: 10, morale: 8 },
            t: 'The team cheers. You are in this for the long run.',
          },
        ],
      },
    });
  } else setM({ k: 'event', e: brainTag(sizeEv(evDyn(e, EX))) });
  if (M && M.e) {
    brainHit(M.e);
    if (M.e.tl) M.dl = S.clock + M.e.tl;
  }
  render();
}
function evTimeout() {
  const e = M.e,
    c = e.to ? { fx: e.to.fx, t: e.to.t } : pick(e.c[e.c.length - 1]);
  const cx = cxFx(c.fx || {}, e.to || e.c[e.c.length - 1], e.title),
    fx1 = ap(cx.fx, e.title);
  const r = { ...c, fx: fx1, t: 'Time ran out. ' + c.t, luck: cx.note || 'Not deciding is also a decision.' };
  remember(e.title, 'No decision in time', r.t);
  if (e.to?.cofGoes) cofGoes();
  log(`${e.title}: ${r.t}`, 'bad');
  snd('bad');
  toast('Time ran out!');
  setM({ k: 'evout', r });
  save();
  render();
}

/* ---------- selling the company: offers and negotiation ----------
   Founders can explore a sale at any time (once every six months). The offers depend on how
   things are going: a growing company draws a strategic buyer, a struggling one gets an
   acqui-hire or a distressed private equity bid. Each offer can be countered once; leverage
   comes from runway, growth, hype and having more than one offer on the table. */
const EXB: any = {
    in: ACQ,
    us: ['Plumbline Holdings', 'Chalkline Yard Group', 'Crestview Corp', 'Meridian Industries'],
    uk: ['Albion Holdings', 'Queensferry Lane Group', 'Pennine Industries', 'Thameside plc'],
    sg: ['Straits Holdings', 'Harbourfront Group', 'Merlion Industries', 'Bukit Lane Capital Group'],
    ae: ['Falcon Holdings', 'Gulf Crescent Group', 'Al Noor Industries', 'Desert Rose Group'],
    ng: ['Eko Holdings', 'Lagoon Group', 'Zuma Industries', 'Ikoyi Capital Group'],
  },
  EXPE: any = {
    in: ['Deccan Equity', 'Malabar Partners', 'Konkan Capital', 'Vindhya Investors'],
    us: ['Postern Gate Capital', 'Cairn Saddle Partners', 'Keystone Investors', 'Brackwater Equity'],
    uk: ['Mooring Post Equity', 'Cobblegate Partners', 'Heathfold Capital', 'Fenwick Investors'],
    sg: ['Pulau Capital', 'Sentosa Partners', 'Raffles Bay Equity', 'Tanjong Investors'],
    ae: ['Wadi Bend Equity', 'Dune Partners', 'Corniche Capital', 'Saffron Investors'],
    ng: ['Niger Equity', 'Kainji Partners', 'Sapele Capital', 'Obudu Investors'],
  };
// A static comparison, never a simulated purchase. No clock, RNG or ledger changes.
/* ---------- cash after scheduled repayments ---------- */
import { cashHorizon, paymentDue } from './cash-horizon.ts';
export function fundingPreview(change = 0, extraCost = 0) {
  const cash = S.cash + change,
    burn = netBurn() + extraCost;
  const { months, debt } = cashHorizon(cash, burn, mrr(), S.loans || []);
  return { cash, months, debt, afterBills: cash - burn - debt };
}
/* ---------- payroll commitments during notice periods ---------- */
function noticePayroll() {
  if (S.phase !== 'hq' || !S.pend?.length) return 0;
  const active = S,
    base = payroll(),
    staff = { ...S.staff };
  for (const p of S.pend) if (ROLES[p.r]) staff[p.r] = (staff[p.r] || 0) + 1;
  try {
    setS({ ...active, staff });
    return Math.max(0, payroll() - base);
  } finally {
    setS(active);
  }
}
export function hiringPreview(role?: string) {
  const hq = S.phase === 'hq';
  if (!hq && S.phase !== 'garage') return null;
  if (hq && (!role || !Object.hasOwn(ROLES, role))) return null;
  const fee = hq ? hireCost(role) : 0;
  const salary = hq
    ? Math.round(roleSal(role) * cityMul('sal') * salCut() * (S.infl || 1))
    : garagePay(S.team + 1) - salG();
  let monthly = salary;
  if (hq && role) {
    const active = S,
      current = payroll();
    // Reuse payroll's staff estimate and AI costs on a temporary copy.
    try {
      setS({ ...active, staff: { ...active.staff, [role]: st(role) + 1 } });
      monthly = payroll() - current;
    } finally {
      setS(active);
    }
  }
  const notice = noticePayroll(),
    before = fundingPreview(0, notice),
    after = fundingPreview(-fee, monthly + notice);
  return { fee, salary, monthly, notice, cash: after.cash, before: before.months, after: after.months };
}
const netBurn = () => (S.phase === 'hq' ? payroll() + opsCost() : burn() - jobSalary(S)) - mrr();
const runwayM = () => {
  if (S.loans?.length) return fundingPreview().months ?? 99;
  const b = netBurn();
  return b > 0 ? Math.max(0, S.cash / b) : 99;
};
/* What the Runway number should say: months left when losing money; when profitable, whether the cash could absorb one bad month (costs vs cash) */
function runwayInfo() {
  const { months, debt } = fundingPreview(),
    costs = netBurn() + mrr() + debt;
  if (months !== null) return { k: 'burn', m: months, costs, debt };
  return { k: S.cash < costs ? 'thin' : 'profit', m: 99, costs, debt };
}
function exitLeverage() {
  const live = ((S.exit && S.exit.offers) || []).filter((o: any) => o.st === 'open' || o.st === 'raised').length;
  return FIN.exitLeverage({ runwayMonths: runwayM(), momentum: mom(), liveOffers: live, hype: S.hype });
}
/** Buyers look at companies with a track record: on campus, from month 12, or earlier only when cash is running out. */
const SELL_FROM = 12;
function sellOpen() {
  if (!S || S.listed || (S.phase !== 'garage' && S.phase !== 'hq')) return false;
  return S.phase === 'hq' || (S.month || 1) >= SELL_FROM || runwayM() < 6;
}
/* what a buyer pays for: quality, not just growth. Margin, customers who stay, clean filings and steady growth. */
function exitQual() {
  const T = (f: any, d: any) => {
    try {
      const v = f();
      return v == null || Number.isNaN(v) ? d : v;
    } catch (e) {
      return d;
    }
  };
  const ms = ((S.fin && S.fin.months) || []).slice(-12),
    rev = ms.reduce((a: any, x: any) => a + (x.rev || 0), 0),
    net = ms.reduce((a: any, x: any) => a + opNet(x), 0),
    mg = rev > 0 ? net / rev : 0,
    ch = T(() => econ().churn, 5),
    due = T(() => dueList().length, 0),
    g = T(() => mom(), 0) || 0,
    up = [],
    down = [];
  let m = 1;
  if (mg > 0.2) {
    m *= 1.15;
    up.push('strong margins');
  } else if (mg < 0) {
    m *= 0.6;
    down.push('losses');
  } else if (mg < 0.1) {
    m *= 0.85;
    down.push('thin margins');
  }
  if (ch < 3) {
    m *= 1.1;
    up.push('customers who stay');
  } else if (ch > 8) {
    m *= 0.75;
    down.push('customers leaving fast');
  } else if (ch > 5) {
    m *= 0.9;
    down.push('customers leaving');
  }
  if (due > 0) {
    m *= 0.85;
    down.push('overdue filings');
  }
  if (g > 0.08) {
    m *= 1.15;
    up.push('fast growth');
  } else if (g < 0.01) {
    m *= 0.85;
    down.push('slow growth');
  }
  return { m: Math.round(m * 100) / 100, up, down };
}
const qualTxt = (q: any) =>
  q.up.length || q.down.length
    ? ` The price reflects ${[q.up.length ? q.up.slice(0, 2).join(' and ') : '', q.down.length ? (q.up.length ? 'but also ' : '') + q.down.slice(0, 2).join(' and ') : ''].filter(Boolean).join(', ')}.`
    : '';
function exitOpen__() {
  if (S.phase !== 'garage' && S.phase !== 'hq') return 'not now';
  if (S.listed) return no('Listed companies are sold through a takeover offer. Use the Empire screen.');
  if (!sellOpen())
    return no(
      `Buyers want a track record first. You can explore a sale from month ${SELL_FROM}, or sooner if cash runs low.`,
    );
  if (S.exit && S.exit.offers.some((o: any) => o.st === 'open' || o.st === 'raised') && S.mi - S.exit.at < 3) {
    setM({ k: 'exit' });
    return;
  }
  if (S.exit)
    S.exit.offers.forEach((x: any) => {
      if (x.st === 'open' || x.st === 'raised') x.st = 'expired';
    });
  if (S.exit && S.mi - S.exit.at < 6) return no(`Bankers need time. Try again in ${6 - (S.mi - S.exit.at)} months.`);
  const a = Math.max(arr(), mrr() * 12),
    grow = (mom() || 0) > 0.03 || S.hype > 55,
    weak = runwayM() < 6 || (mom() || 0) <= 0,
    gi = Math.min(S.goal, GOALS.length - 1),
    base = a * Math.min(5, rMult(GOALS[gi]) * 0.32),
    team = Math.max(1, heads() + (S.team || 0)),
    offers = [],
    bl = EXB[CTRY] || ACQ,
    acq = bl[rnd(bl.length)],
    pl = EXPE[CTRY] || EXPE.us;
  const xq = S.clim ? exitQual() : { m: 1, up: [], down: [] };
  if (grow && a > 0)
    offers.push({
      kind: 'strategic',
      buyer: acq,
      val: Math.round(base * xq.m * (1 + Math.max(-0.05, Math.min(0.05, (mom() || 0) / 2)))),
      earn: 0.2,
      st: 'open',
      d: 'A big company in your space. Pays a premium for your growth, with part of the price paid later if you hit targets.',
    });
  if (a > 0)
    offers.push({
      kind: 'pe',
      buyer: pl[rnd(pl.length)],
      val: Math.round(base * (weak ? 0.35 : 0.55) * xq.m),
      earn: 0,
      st: 'open',
      d: 'A private equity fund. Buys for cash at a lower price and cuts costs to make it profitable.' + qualTxt(xq),
    });
  if (weak || !a)
    offers.push({
      kind: 'acqhire',
      buyer: acq,
      val: Math.round(team * 6000000 * (0.8 + clamp(S.morale) / 250)),
      earn: 0,
      st: 'open',
      d: 'Mostly wants your team. Small price, but everyone gets a job and you join as a director.',
    });
  if (!offers.length) return no('No buyers yet. Get some revenue first.');
  S.exit = { at: S.mi, offers };
  mood(-4, 'Rumours of a sale');
  log(
    `Bankers took ${S.co} to buyers. ${offers.length} offer${offers.length > 1 ? 's' : ''} came in. The team heard rumours.`,
  );
  setM({ k: 'exit' });
}
function exitCounter__(k: any, lvl: any) {
  const o = S.exit && S.exit.offers[k];
  if (!o || o.st !== 'open') return 'bad offer';
  if (S.mi - S.exit.at >= 3) return no('These offers have expired.');
  const od = FIN.counterOdds(exitLeverage(), lvl === 2 ? 2 : 1),
    res = od.pAgree >= 0.5 ? 'agreed' : od.pWalk >= 0.3 ? 'walked' : 'bump';
  o.val = FIN.counteredValue(o.val, res, od);
  if (res === 'agreed') {
    o.st = 'raised';
    log(`${o.buyer} agreed to ${money(o.val)}.`, 'good');
    toast(`${o.buyer} raised their offer`);
    snd('ok');
  } else if (res === 'walked') {
    o.st = 'walked';
    log(`${o.buyer} walked away after your counter.`, 'bad');
    toast(`${o.buyer} walked away`);
  } else {
    o.st = 'raised';
    log(`${o.buyer} came back with a small bump: ${money(o.val)}. Final offer.`);
    toast(`${o.buyer}: small bump, final offer`);
  }
}
function exitAccept__(k: any) {
  const o = S.exit && S.exit.offers[k];
  if (!o || (o.st !== 'open' && o.st !== 'raised')) return 'bad offer';
  if (S.mi - S.exit.at >= 3) {
    S.exit.offers.forEach((x: any) => {
      if (x.st === 'open' || x.st === 'raised') x.st = 'expired';
    });
    setM(null);
    return no('These offers have expired. Buyers moved on.');
  }
  const { upfront: up, earnout: eo } = FIN.earnoutSplit(o.val, o.earn),
    hit = eo > 0 && clears(FIN.earnoutHitChance(mom()), 0.55);
  const sale = up + (hit ? eo : 0);
  S.sold = sale;
  S.payout = payout(sale);
  S.exitKind = o.kind;
  log(
    o.kind === 'acqhire'
      ? `${o.buyer} acqui-hired the team for ${money(sale)}. Everyone has a job on Monday.`
      : eo
        ? `Sold to ${o.buyer} for ${money(up)} upfront${hit ? ` plus a ${money(eo)} earn-out you hit` : `. The ${money(eo)} earn-out targets were missed`}.`
        : `Sold to ${o.buyer} for ${money(sale)}.`,
    'good',
  );
  setM(null);
  return end('acq');
}
/* ---- what a choice does depends on where you stand ----
   The same choice lands differently in different companies: a morale boost lifts a beaten-down team more than a
   happy one, and a blow hurts most when morale is already low; buzz is worth less when you are already famous, while a
   scandal hurts a famous company more; customers won by a choice follow how good the product is, and customers lost
   follow how well you look after them. The result card shows the adjusted numbers. */
function ctxFx(fx: any) {
  if (!fx || !S || !S.clim || S.phase !== 'hq') return fx;
  const o = { ...fx },
    cl = (v: any, a: any, b: any) => Math.max(a, Math.min(b, v)),
    rnd = (v: any, orig: any) => {
      const n = Math.round(v);
      return n === 0 ? Math.sign(orig) : n;
    };
  if (typeof o.morale === 'number' && o.morale) {
    const m = S.morale / 100;
    o.morale = rnd(o.morale * (o.morale > 0 ? cl(1.25 - 0.5 * m, 0.75, 1.25) : cl(1.2 - 0.4 * m, 0.8, 1.2)), o.morale);
  }
  if (typeof o.hype === 'number' && o.hype) {
    const h = S.hype / 100;
    o.hype = rnd(o.hype * (o.hype > 0 ? cl(1.2 - 0.4 * h, 0.8, 1.2) : cl(0.85 + 0.3 * h, 0.85, 1.15)), o.hype);
  }
  if (typeof o.usersPct === 'number' && o.usersPct) {
    const v =
      o.usersPct > 0 ? cl(T0(() => mQual()) ?? 1, 0.8, 1.2) : cl(1.25 - 0.4 * (T0(() => supCov()) ?? 0.8), 0.85, 1.25);
    o.usersPct = Math.round(o.usersPct * v * 10) / 10;
  }
  return o;
}
/* ---- the same decision, a different company (rules in context.ts) ----
   ctxFx above sizes an effect by how high morale and buzz already are. This reads the whole company: money, team,
   product, market, what the founder did before and the kind of business. It moves the size, plants what follows a
   month or two later, and says why. Only decisions that spend money for customers or the team, or that cut, are read. */
/* what a normal month costs, before sales: the size every bill in systems/mind.ts is measured in */
export const monthCosts = () => Math.max(50000, netBurn() + mrr());
function availableMonths() {
  const burn = netBurn() + debtLoad();
  return burn > 0 ? campaignCash(S) / burn : 99;
}
export function dealOutlook(id?: string) {
  return negotiation({
    months: availableMonths(),
    growth: mom() || 0,
    confidence: S.boardConf || 0,
    promise: hv('promise'),
    alternatives: (S.fr?.sheets || []).filter(
      (x: any) => x.id !== id && !(S.fr.inv || []).some((i: any) => i.id === x.id && i.st === 'pass'),
    ).length,
    arrears: S.ap > 0,
    filings: dueList().length,
    stressed: opsNow().h < 55,
    relationship: id ? S.imem?.[id] || 0 : 0,
    profitable: netBurn() + debtLoad() <= 0,
    ownership: S.own ?? 50,
  });
}
function situationKind(fx: any, c: any) {
  const kind = CX.kindOf(fx);
  return kind === 'push' && ['legal', 'people'].includes(choiceDomain(c)) ? null : kind;
}
export function decisionAdvice(c: any) {
  if (!S || !c) return '';
  if (c.shut) return 'The company closes and this game ends.';
  if (c.sell || c.pe) return `You walk away with ${money(payout(c.sell || c.pe))}, and this game ends.`;
  if (c.retire || c.leader) return 'You step back, and this game ends.';
  if (c.buyout) return `Costs ${money(c.buyout)}. You own the company again.`;
  if (!S?.clim || S.phase !== 'hq' || !c || c.odds) return '';
  if (c.fight) {
    const d = dealOutlook();
    return (
      'You could lose the company. It rests on your results and on how much of it you own' +
      (d.reason ? ' · ' + d.reason : '')
    );
  }
  if (c.sme)
    return (
      'You keep ' +
      smeKeep() +
      '% and need 4 quarters and ' +
      SMALL_BOARD_MULTIPLE +
      '× the listing price to prove the listing'
    );
  if (!c.fx || c.act === 'hire' || c.loan || c.sell || c.shut) return '';
  const cost = CX.costOf(c.fx, S.cash),
    after = campaignCash(S) - cost,
    burn = netBurn() + debtLoad();
  if (cost > 0 && after < 0) return 'Exceeds cash available after overdue bills.';
  if (cost > 0 && burn > 0 && after / burn < 3)
    return 'About ' + (after / burn).toFixed(1) + ' months left after bills and debt payments.';
  const kind = situationKind(c.fx, c);
  if (!kind) return '';
  const read = CX.read(kind, c.fx, cxNow(), 0.5);
  return read.factors.sort((a, b) => Math.abs(b.m - 1) - Math.abs(a.m - 1))[0]?.why || '';
}
/** What a choice shows before it is taken: spend, cash after bills, what it is for, and what could go wrong. Rule in preview.ts. */
export function choicePreview(c: any, m?: any) {
  const p: any = previewOf(c, m);
  if (!p || !twoOfUs()) return p;
  /* with two numbers, a cost or a gain in morale carries the name of whoever it is for */
  const share = Energy.shareOf(c.l || '', c.t || '', m?.e?.title || m?.title || ''),
    who = share === 'you' ? 'your energy' : 'team morale',
    name = (l: any) => (Array.isArray(l) ? l.map((x) => (typeof x === 'string' ? x.replace(/^morale\b/, who) : x)) : l);
  return { ...p, ups: name(p.ups), downs: name(p.downs), either: name(p.either) };
}
function previewOf(c: any, m?: any) {
  if (!S || !c || SPECIAL.some((k) => c[k]) || c.act === 'hire') return null;
  const W = { money, users: U() },
    hq = !!S.clim && S.phase === 'hq',
    cashNow = hq ? campaignCash(S) : Math.max(0, S.cash || 0);
  let burn = 0;
  try {
    burn = hq ? Math.max(0, netBurn() + debtLoad()) : 0;
  } catch (e) {}
  /* a share of the cash is taken from the whole balance, overdue bills or not (apply), so it is shown in money from there */
  const inMoney = (fx0: any) => {
    const fx = inOne(fx0, S.cash);
    if (!(fx.cashPct < 0) || !(S.ap > 0) || !hq) return fx;
    const { cashPct, ...rest } = fx;
    return { ...rest, cash: (fx.cash || 0) + Math.round((S.cash * cashPct) / 100) };
  };
  /* a choice that can come back later says so, without saying how */
  const later = !!(c.later || (LATER as any)[c.l]),
    side = sidesOf(c, m),
    add = (a: string[], b: string[]) => [...new Set([...a, ...b])];
  if (c.odds) {
    const wfx = fxR((c.win && c.win.fx) || {}),
      lost = betPrice(c),
      lfx = fxR({ ...((c.lose && c.lose.fx) || {}), ...(lost ? lost.fx : {}) }),
      ws = sidesOf(c.win || {}, m),
      ls = sidesOf({ ...(c.lose || {}) }, m);
    const p = PV.preview({ win: inMoney(wfx), lose: inMoney(lfx), cashNow, burn }, W);
    /* what winning still costs, and what losing still brings, are part of the bet */
    const ups = add(add(p.ups, ws.ups), [...PV.effects(wfx, W).downs, ...ws.downs]),
      downs = add(add(p.downs, ls.downs), [...PV.effects(lfx, W).ups, ...ls.ups]);
    return {
      ...p,
      ups,
      downs,
      later,
      price: lost ? lost.why : '',
      either: add(side.ups, side.downs),
      moves: { up: wfx, down: lfx },
      text: PV.line(p, W),
    };
  }
  if (!c.fx && !later && !side.ups.length && !side.downs.length) return null;
  let fx = ctxFx(c.fx || {}),
    read: any = null;
  if (hq) {
    const kind = situationKind(c.fx, c);
    if (kind) {
      read = CX.read(kind, c.fx, cxNow(), 0.5);
      fx = CX.applyTo(fx, read);
    }
  }
  const price = priceNow(c.fx, c),
    plan = planFit(c);
  if (price) fx = { ...fx, ...price.fx };
  if (plan) fx = planFx(fx, c);
  /* morale and hype stop at 100: a gain with no room left is not shown as one */
  fx = { ...fx };
  for (const k of ['morale', 'hype']) if (fx[k] > 0 && 100 - (S[k] || 0) < 1) delete fx[k];
  const fin = fxR(fx),
    p = PV.preview({ fx: inMoney(fin), cashNow, burn, read }, W);
  const ups = add(p.ups, side.ups),
    downs = add(p.downs, side.downs);
  return p.spend || ups.length || downs.length || later
    ? {
        ...p,
        ups,
        downs,
        later,
        price: price ? price.why : '',
        plan,
        planN: plan ? planInfo()?.n || '' : '',
        either: [] as string[],
        moves: { up: fin, down: fin },
        text: PV.line(p, W),
      }
    : null;
}
/** The whole of what an option with a price in money takes from the bank; 0 for one with none. */
export function choiceSpend(c: any, m?: any): number {
  if (!S || !(c?.fx?.cash < 0) || c.odds) return 0;
  return orElse(() => choicePreview(c, m)?.spend, 0) || -c.fx.cash;
}
/** An option's label as the button shows it: the price in it is the whole price, the one that is charged (full-price.ts). */
export function choiceLabel(c: any, m?: any): string {
  if (!S || !(c?.fx?.cash < 0) || c.odds) return c?.l || '';
  return withFullPrice(c.l, -c.fx.cash, choiceSpend(c, m), money);
}
/** The pro or con an option's own card leaves out, read from the other options beside it (rules in opportunity.ts). */
export function choiceSides(c: any, all: any[] | null | undefined, m?: any): { pro: string; con: string } {
  if (!S || !c) return { pro: '', con: '' };
  /* ways a company ends: the words are fixed, because no other option can say them */
  if (c.shut) return { pro: 'no more losses, and you choose how it ends', con: 'this company is over' };
  if (SPECIAL.some((k) => c[k])) return { pro: '', con: '' };
  const read = (x: any): OptionSeen => {
    const p = choicePreview(x, m);
    return p
      ? { spend: p.spend, ups: p.ups, downs: p.downs, bet: !!p.bet, later: !!p.later }
      : { spend: 0, ups: [], downs: [], bet: !!x.odds, later: false };
  };
  return missingSides(read(c), (all || []).filter((x) => x && x !== c && x.l !== c.l).map(read), money);
}
/* ---- no free options (rules in tradeoffs.ts): what an option that only helps costs this company today, and the effects an option carries outside its fx ---- */
const SPECIAL = ['shut', 'sell', 'pe', 'retire', 'leader', 'fight', 'buyout', 'sme', 'mergeEq', 'defend'];
function sidesOf(c: any, m?: any) {
  const T = (f: any, d: any) => {
      try {
        const v = f();
        return v == null || Number.isNaN(v) ? d : v;
      } catch (e) {
        return d;
      }
    },
    e: TO.Extra = { pro: [...(c.pro || [])], con: [...(c.con || [])] },
    L: any = S.lev || {},
    hq = S.phase === 'hq',
    who = m && m.pid ? (S.ppl || []).find((p: any) => p.id === m.pid) : null;
  if (c.lev) {
    if (c.lev.price != null) e.price = [L.price ?? 1, c.lev.price];
    if (c.lev.disc != null) e.disc = [L.disc || 0, c.lev.disc];
    if (c.lev.budget != null) e.budget = [L.budget || 0, c.lev.budget];
  }
  if (c.levB && L.budget) e.budget = [L.budget, Math.round(L.budget * c.levB)];
  if (c.plan) e.months = c.plan.months || 2;
  if (c.acct) {
    const a = (S.accts || []).find((x: any) => x.id === c.acct.id);
    if (a)
      e.acct = {
        n: a.n,
        sat: c.acct.sat,
        share: c.acct.share,
        leave: !!c.acct.leave,
        part: a.share,
        term: c.acct.term,
      };
  }
  e.allCustomers = c.acctAll;
  if (!m || m.ops) e.ops = c.ops;
  e.opsCut = c.opsCut;
  e.opsPct = c.opsPct;
  e.slow = c.slow;
  if (c.shock)
    (c.shock.pct > 0 ? e.con! : e.pro!).push(
      `running costs ${c.shock.pct > 0 ? 'up' : 'down'} ${Math.abs(c.shock.pct)}% for ${c.shock.months} months`,
    );
  /* what it does to the fight for the city, by the name of the district (link.ts) */
  {
    const f = fightSides(c, m);
    e.pro!.push(...f.pro);
    e.con!.push(...f.con);
  }
  if (c.wear && S.rival) e.pro!.push(`${S.rival.n} is weaker for good`);
  e.build = !!c.build;
  const role =
    c.hire ||
    c.alumHire?.role ||
    (c.hireOps ? 'ops' : c.refer ? (who && who.role !== 'cofounder' ? who.role : 'eng') : '');
  if (hq && role && ROLES[role]) {
    e.hire = T(() => aRn(role), 'a new hire');
    e.salary = T(() => hiringPreview(role)?.salary, 0);
  }
  if (who || c.trust) e.trust = c.trust;
  e.person = who?.n;
  if (c.promise) e.promise = c.promise.what;
  e.leaves = c.act === 'leave';
  e.check = !!(c.commitment || c.partnerPlan);
  e.board = c.board;
  if (c.loan) e.loan = [c.loan.amt, c.loan.emi || 0];
  e.bridge = c.bridge;
  e.bridgeP = c.bridgeP;
  e.stake = c.stake;
  if (typeof c.cboost === 'string') e.city = c.cboost;
  if (S.rival) {
    e.rival = c.rv || (c.rivalHeat ? 0.05 : 0);
    e.rivalName = S.rival.n;
  }
  if (c.fr && S.fr) e.investor = c.fr.d;
  if (c.boot) {
    e.pro!.push('you keep your shares and your say');
    e.con!.push('growth is limited to what profits can fund');
  }
  if (c.again) e.con!.push('you cannot ask for more time again');
  if (typeof c.x === 'string') {
    const sz = c.sz || Math.max(200000, Math.round(T(() => arr(), 0) * 0.04));
    if (c.x === 'spend') e.spend = Math.min(sz, Math.max(0, S.cash));
    else if (c.x === 'plan') e.spend = Math.round(Math.max(0, S.cash) * 0.08);
    else if (c.x === 'reskill') e.spend = Math.min(Math.round((T(() => heads(), 1) || 1) * 40000), Math.max(0, S.cash));
    else if (c.x === 'save') e.save = sz;
    else if (c.x === 'topup') e.save = sz * 4;
    else if (c.x === 'loan') e.loan = [sz * 3, amort(sz * 3, 0.1, 24).emi];
    else if (c.x === 'seat' || c.x === 'lose') e.seats = 1;
    else if (c.x === 'automate') e.people = st('sup') * 0.5 >= 1 || st('ops') * 0.25 >= 1;
    else if (c.x.startsWith('chdm:')) e.con!.push('you earn less on every sale');
    else if (c.x.startsWith('chlk:')) {
      e.pro!.push('the price is fixed for a year');
      e.con!.push('you cannot switch partner for a year');
    } else if (c.x.startsWith('chout:')) e.con!.push('you must find another partner');
    if (c.x === 'automate' || c.x === 'reskill') e.pro!.push('support can handle more customers');
  }
  e.target = c.target;
  return TO.sides(e, money);
}
/* the cost of an option that would otherwise be free, read from the company as it is now; shown before and charged after */
function priceNow(fx: any, c: any) {
  if (!S || !S.clim || !c || !fx || (S.phase !== 'hq' && S.phase !== 'garage')) return null;
  if (c.odds || c.need || c.later || (LATER as any)[c.l] || SPECIAL.some((k) => c[k])) return null;
  /* the angel and pilot cards compare their terms side by side on a screen of their own */
  if (c.stake != null || c.flag?.pilot || c.flag?.pilotClosed || c.flag?.angelMet) return null;
  /* a share of an empty bank account costs nothing, so it does not count as a cost */
  if (fx.cashPct < 0 && S.cash <= 0) {
    fx = { ...fx };
    delete fx.cashPct;
  }
  const base = TO.free(fx) && !sidesOf(c).downs.length ? TO.priceOf(fx, whereNow()) : null;
  /* the option that clearly out-gains the others on its card pays for the difference (standout.ts) */
  const all = besideIt(c),
    i = all.findIndex((x: any) => x === c || x.l === c.l);
  const more =
    i < 0
      ? null
      : standout(
          i,
          all.map((x: any) => ({
            ...(x === all[i] && base ? { ...x, fx: { ...fx, ...base.fx } } : x),
            odds: x.odds ? orElse(() => oddsNow(x)?.p, x.odds) : 0,
          })),
          { ...whereNow(), cash: Math.max(0, S.cash || 0) },
        );
  if (!more) return base;
  return base ? { fx: { ...base.fx, ...more.fx }, why: more.why } : more;
}
const orElse = (f: any, d: any) => {
  try {
    return f() ?? d;
  } catch (e) {
    return d;
  }
};
/* the options on the card this one is part of: an event on the campus, or the month's card in the garage */
function besideIt(c: any): any[] {
  const has = (list: any) => Array.isArray(list) && list.some((x: any) => x === c || (x && x.l === c.l));
  if (CARDC && has(CARDC)) return CARDC;
  if (M && M.k === 'event' && has(M.e?.c)) return M.e.c;
  if (S.phase === 'garage') {
    const card = orElse(() => cardById(S.card), null);
    if (card && has(card.c)) return card.c;
  }
  return [];
}
/* a bet that costs nothing to try and nothing to lose is not a bet: losing it costs the team's time */
function betPrice(c: any) {
  if (!S || !S.clim || !c || !c.odds || c.need || c.later || (LATER as any)[c.l] || SPECIAL.some((k) => c[k]))
    return null;
  if (c.stake != null || c.flag?.angelMet || (S.phase !== 'hq' && S.phase !== 'garage')) return null;
  const hurts = (x: any) => {
    const fx = (x && x.fx) || {};
    return (
      !!x &&
      (Object.keys(fx).some((k) => (k === 'opsPct' ? fx[k] > 0 : fx[k] < 0) || k === 'layoff') ||
        !!x.next ||
        !!x.act ||
        sidesOf(x).downs.length > 0)
    );
  };
  if (hurts(c.win) || hurts(c.lose) || sidesOf({ ...c, odds: 0, win: 0, lose: 0 }).downs.length) return null;
  return TO.lostBet(whereNow());
}
function whereNow(): TO.Where {
  const T = (f: any, d: any) => {
      try {
        const v = f();
        return v == null || Number.isNaN(v) ? d : v;
      } catch (e) {
        return d;
      }
    },
    hq = S.phase === 'hq',
    burning = hq ? T(() => netBurn() + debtLoad(), 0) : T(() => burn() - mrr(), 0);
  return {
    hq,
    users: S.users || 0,
    runway: burning > 0 ? Math.max(0, S.cash) / burning : 99,
    morale: S.morale,
    hype: S.hype,
    growth: T(() => (mom() ?? NaN) * 100, null),
    support: hq ? T(() => supCov(), 1) : 1,
    full: hq ? T(() => S.users / Math.max(1, cap()), 0) : 0,
    rival: S.rival ? S.rival.str || 0 : 0,
    rivalName: (S.rival && S.rival.n) || '',
  };
}
function rememberDecision(s: CX.Situation, read: CX.Read, title: string, pick: string, exposure: number) {
  const X = (S.cx = S.cx || { h: [], q: [], n: 0 });
  X.h.push({ k: read.kind, mi: s.mi });
  if (X.h.length > 12) X.h.shift();
  for (const e of read.echoes) {
    if (X.q.length >= 4 || X.q.some((q: any) => q.id === e.id)) continue;
    X.q.push({
      id: e.id,
      at: s.mi + e.in,
      mi: s.mi,
      src: String(title || '').slice(0, 60),
      pick: String(pick || title || '').slice(0, 80),
      ...(e.id === 'refunds' ? { exposure: Math.max(0, Math.round(exposure)) } : {}),
    });
  }
}
export function campaignOutlook(r: any, city: boolean) {
  const s = cxNow(),
    power = attackP(),
    opponent = city ? r.diff : r.p;
  const ready = Math.min(1.15, Math.max(0.65, s.quality)) * (s.morale < 40 ? 0.85 : 1);
  const thin =
    S.clim && city ? S.cities.filter((name: string) => name !== homeCity() && cityHealth(name) < 0.5).length : 0;
  const response = Growth.campaign(S.campaignHistory, S.mi, city ? 'launch' : 'attack', thin);
  const market = city && S.clim ? launchReadiness(S) : 1;
  const adjusted = power * (S.clim ? ready : 1) * (1 - response.penalty / 100) * market;
  const p = adjusted / Math.max(1, adjusted + opponent);
  const odds = city ? Math.max(0.3, Math.min(0.9, p)) : p;
  const base = city ? r.gain * RCH() + S.users * 0.05 : r.p * 12 * RCH() + S.users * 0.02;
  const read = CX.read('push', { cash: -r.cost, users: base }, s, 0.5);
  const demand = Math.round(base * (S.clim ? read.mult : 1));
  const gain = Math.max(0, Math.min(demand, Math.floor(cap() - S.users)));
  const burn = netBurn() + debtLoad();
  const risks = [];
  if (burn > 0 && (campaignCash(S) - r.cost) / burn < 3) risks.push('Under three months of cash after launch');
  if (response.counter)
    risks.push((S.rival?.n || 'Rivals') + ' anticipated this tactic · −' + response.counter + '% campaign power');
  if (response.stretch)
    risks.push('Understaffed branches · −' + response.stretch + '% campaign power. Staff them before expanding');
  if (gain < demand) risks.push('Limited by customer capacity');
  if (S.clim && read.factors.length) risks.push(read.factors[0].why);
  const pressure = response.penalty ? ` Repeated campaigns and branch load cost ${response.penalty}% of power.` : '';
  const record = market < 1 ? ' Outstanding work reduced launch capacity.' : '';
  const report = `Campaign strength ${Math.floor(adjusted)} against ${opponent}.${pressure}${record}`;
  return { odds, gain, risks, snapshot: s, report };
}
function wonCampaign(r: any, plan: ReturnType<typeof campaignOutlook>, city: boolean) {
  const { gain, snapshot: s } = plan;
  if (!S.clim || gain < 1) return;
  const read = CX.read('push', { cash: -r.cost, users: gain }, s);
  rememberDecision(s, read, r.n, (city ? 'Launch in ' : 'Compete with ') + r.n, Math.min(r.cost, gain * unitPrice()));
}
// Monthly ads use the market's own price, product elasticity and share. Apply
// only the residual campaign lift, then attribute customers after organic growth.
export function marketingPlan(budget: number) {
  const s = cxNow(),
    fx = { cash: -budget, users: 1 };
  const monthly = netBurn() + debtLoad() + budget - lev().budget;
  const months = monthly > 0 ? campaignCash(S) / monthly : null;
  s.runway = months ?? 99;
  const read = CX.read('push', fx, s, 0.5);
  return { factor: budget > 0 && S.clim ? read.mult : 1, months, notes: read.factors.map((f) => f.why) };
}
function paidMonth() {
  const month = S.adMonth;
  delete S.adMonth;
  if (!month || !S.clim || S.phase !== 'hq') return;
  S.lastAds = { mi: S.mi, customers: Math.round(month.customers), spent: Math.round(month.spent) };
  if (month.customers < 1) return;
  const s = cxNow();
  // Partial months contribute proportionally. A tiny test cannot plant a company-wide consequence.
  if (month.customers < Math.max(1, S.users * 0.005) && month.spent < Math.max(1000, s.cash * 0.05)) return;
  const read = CX.read('push', { cash: -month.spent, users: month.customers }, s);
  rememberDecision(
    s,
    read,
    'Paid acquisition',
    'Spend ' + money(month.spent) + ' on ads',
    Math.min(month.spent, month.customers * unitPrice()),
  );
}

/* One picture of the company. The brain (odds and sizes of choices), the context rules (how an outcome lands) and the board's plan each used to
   read the company for themselves, so the same fact could be computed three ways. They now read these facts from here, and a test holds them equal.
   Runway is two numbers on purpose, and named so: `runway` is what the top bar shows (cash over the monthly loss); `runwayAfterDues` takes overdue
   bills out of the cash and adds loan repayments to the loss, which is what a new spend actually has to survive. */
export function companyNow() {
  const T = (f: any, d: any) => {
    try {
      const v = f();
      return v == null || Number.isNaN(v) ? d : v;
    } catch (e) {
      return d;
    }
  };
  return {
    mi: S.mi || 0,
    cash: S.cash,
    cashFree: campaignCash(S),
    runway: T(() => runwayM(), 99),
    runwayAfterDues: T(() => availableMonths(), 99),
    morale: S.morale,
    hype: S.hype,
    heads: T(() => heads(), 0),
    quality: T(() => mQual(), 1),
    full: T(() => S.users / Math.max(1, cap()), 0),
    support: T(() => supCov(), 1),
    rival: S.rival ? S.rival.str || 0 : 0,
    rivalName: (S.rival && S.rival.n) || '',
    revenue: T(() => Math.round(mrr()), 0),
    burn: T(() => Math.round(netBurn()), 0),
    cities: (S.cities || []).length,
    finance: st('fin') + st('cfo') + (cfoAtWork()?.exec ? 1 : 0),
  };
}
function cxNow(): any {
  const T = (f: any, d: any) => {
      try {
        const v = f();
        return v == null || Number.isNaN(v) ? d : v;
      } catch (e) {
        return d;
      }
    },
    mi = S.mi || 0,
    recent: any = {},
    C = companyNow();
  ((S.cx && S.cx.h) || []).forEach((x: any) => {
    if (mi - x.mi < 4) recent[x.k] = (recent[x.k] || 0) + 1;
  });
  const se: any = T(() => seasonNow(), { mul: 1, name: '' });
  const accounts = (S.accts || []).filter((a: any) => Number.isFinite(a.sat));
  const lead =
    st('mkt') > 0 && (S.ppl || []).some((p: any) => p.role === 'mkt' && !p.gone && p.trust >= 65 && p.xp >= 6);
  return {
    mi,
    cash: C.cashFree,
    runway: C.runwayAfterDues,
    lead,
    launchWindow: !!S.rival && S.rivalCopy?.at === mi + 1,
    inflation: S.infl || 1,
    satisfaction: accounts.length ? accounts.reduce((v: number, a: any) => v + a.sat, 0) / accounts.length : undefined,
    morale: C.morale,
    heads: C.heads,
    marketers: st('mkt'),
    fired: T(() => decFeat().dFire, 0) || 0,
    care: hv('care'),
    quality: C.quality,
    full: C.full,
    support: C.support,
    hype: C.hype,
    rival: C.rival,
    rivalName: C.rivalName,
    season: se.mul || 1,
    seasonName: se.name || '',
    promise: hv('promise'),
    recent,
    arch: ARCH(),
  };
}
function cxFx(fx: any, c: any, title: any, price = priceNow(fx, c)) {
  const r = cxFx0(fx, c, title);
  const plan = planFit(c),
    note = [
      r.note,
      price ? `It had a price: ${price.why}.` : '',
      plan > 0 ? 'It fitted your plan, so it worked better.' : plan < 0 ? 'It went against your plan.' : '',
    ]
      .filter(Boolean)
      .join(' ');
  if (!price && !plan) return r;
  return { fx: planFx({ ...r.fx, ...(price ? price.fx : {}) }, c), note };
}
function cxFx0(fx: any, c: any, title: any) {
  const out = ctxFx(fx);
  if (!fx || !S || !S.clim || S.phase !== 'hq') return { fx: out, note: '' };
  const kind = situationKind(fx, c);
  if (!kind) return { fx: out, note: '' };
  const s = cxNow(),
    R = CX.read(kind, fx, s);
  rememberDecision(s, R, title, c?.l, CX.costOf(fx, s.cash));
  return { fx: CX.applyTo(out, R), note: CX.say(R) };
}
/* what was planted comes due: judged against the company as it is now, one a month at most */
function cxStep() {
  if (!S.clim || S.phase !== 'hq' || QUIET) return;
  const X = S.cx;
  if (!X || !X.q || !X.q.length) return;
  const mi = S.mi || 0,
    i = X.q.findIndex((q: any) => q.at <= mi);
  if (i < 0) return;
  const q = X.q.splice(i, 1)[0],
    r = CX.settle(q, cxNow(), { when: dstr(q.mi), U: 'customers' });
  if (!r) return;
  if (!r.good) {
    const seen = (X.landed = X.landed || {}),
      again = seen[q.id];
    if (again && mi - again.mi <= 12) Object.assign(r, CX.again(r, again.n + 1, q.id, cxNow()));
    seen[q.id] = { n: again && mi - again.mi <= 12 ? again.n + 1 : 1, mi };
  }
  if (q.id === 'refunds' && !r.good && q.exposure > 0) {
    const refund = Math.round(q.exposure * 0.03);
    if (refund > 0) {
      r.fx = { ...r.fx, cash: -refund };
      r.text += ' Refunds cost ' + money(refund) + '.';
    }
  }
  const c0 = S.cash,
    u0 = S.users,
    m0 = S.morale,
    fx = r.fx ? ap(r.fx, r.title) : {};
  trailPush(r.title, 'later', S.cash - c0, S.users - u0, S.morale - m0);
  log(`${r.title}: ${r.text}`, r.good ? 'good' : 'bad');
  inboxAdd({ title: r.title, text: r.text, from: r.from, fx, applied: 1 });
}
/** For the screens and tests: how this company's situation would move a choice's effect right now, without changing anything. */
export function contextRead(fx: any) {
  if (!fx || !S || !S.clim || S.phase !== 'hq') return null;
  const kind = CX.kindOf(fx);
  if (!kind) return null;
  const R = CX.read(kind, fx, cxNow(), 0.5);
  return {
    kind,
    mult: R.mult,
    factors: R.factors,
    echoes: R.echoes.map((e) => e.id),
    fx: CX.applyTo(ctxFx(fx), R),
    note: CX.say(R),
  };
}
function evChoose(i: any) {
  const pp = S.prep,
    hit = pp && !pp.used && pp.k !== 'none' && (S.mi || 0) >= pp.at && M && M.e && evKind(M.e) === pp.ev;
  answered(M?.e, M?.e?.c?.[i]);
  const r = evChoose0(i);
  if (hit) {
    pp.used = 1;
    pp.res = 'ready';
    log(`You were ready for this: ${pp.l.toLowerCase()}.`, 'good');
  }
  return r;
}
function evChoose0(i: any) {
  setCARDC(M.e.c);
  try {
    return evChoose1(i);
  } finally {
    setCARDC(null);
  }
}
function evChoose1(i: any) {
  const c = M.e.c[i];
  if (c && c.shut) {
    setM(null);
    return end('broke');
  }
  if (c.mergeEq) {
    mergeEq({ name: c.mergeEq });
    setM(null);
    render();
    return;
  }
  if (c.defend) {
    defend(c.defend);
    setM(null);
    render();
    return;
  }
  if (c.sell) {
    S.sold = c.sell;
    S.payout = payout(c.sell);
    setM(null);
    return end('acq');
  }
  if (c.retire) {
    setM(null);
    return retireNow();
  }
  if (c.fight) {
    const odds = dealOutlook().board;
    setM(null);
    if (clears(odds, 35)) {
      log('You win the board vote, narrowly. One more year to list or sell.', 'good');
      return;
    }
    S.legacy = legacy();
    return end('ousted');
  }
  if (c.buyout) {
    S.cash -= OUT(c.buyout, 'buyback', 'Bought out the investors');
    S.cap = (S.cap || []).filter((x: any) => x.kind !== 'inv');
    const me = (S.cap || []).find((x: any) => x.kind === 'founder');
    if (me) {
      const tot = S.cap.reduce((s: number, x: any) => s + x.p, 0);
      S.cap.forEach((x: any) => (x.p = (x.p * 100) / Math.max(1, tot)));
    }
    syncOwn();
    S.invDue = null;
    S.invAt = null;
    setM(null);
    log('You bought out your investors. No more exit clock.', 'good');
    return;
  }
  if (c.leader) {
    setM(null);
    S.legacy = legacy();
    return end('leader');
  }
  if (c.sme) {
    setM(null);
    /* the offer was made when the company qualified; if the numbers changed before the answer, say so instead of
       refusing a card that is already closed (the decision used to vanish with an error) */
    if (S.phase === 'hq' && !S.listed && !smeOffer().ok) {
      toast(
        `${smeBoard()} will no longer take ${S.co}: the numbers changed since the offer. Your investors still want an exit.`,
      );
      log(`The ${smeBoard()} listing fell through before you could accept it.`, 'bad');
      return;
    }
    return smeList();
  }
  if (c.pe) {
    S.exitKind = 'pe';
    S.sold = c.pe;
    S.payout = payout(c.pe);
    if (c.rescue) S.exitConcern = 'rescue';
    else delete S.exitConcern;
    setM(null);
    return end('acq');
  }
  if (c.set === 'annualOk') {
    S.reg.annual = { ok: 1, at: S.clock };
    S.annualDue = 0;
  }
  if (c.set === 'annualDue') S.annualDue = 1;
  if (c.set === 'ultDone') {
    S.ultOpen = 0;
    S.ultAt = S.mi;
  }
  // Price the displayed option before pick adjusts the payoff and updates the track record.
  const quoted = priceNow(c.fx, c),
    fair = nerveFair(M.e.c, c),
    cash0 = S.cash;
  let r = pick(c);
  setDEED([c.l || '', r.t || c.t || '']);
  const point = M.e.byTeam ? 0 : focusChose(c, M.e.c, M.e.title),
    street = feedFight(c, r, M.e.title, M.e.text);
  if (!M.e.byTeam) usualNote(M.e.title, c);
  mindChose(c);
  if (M.e.covid) r = covidFx(r);
  r = { ...r };
  {
    const cx = cxFx(r.fx || {}, c, M.e.title, quoted);
    r.fx = ap(cx.fx, M.e.title);
    const said = [cx.note, focusSaid(point), street].filter(Boolean).join(' ');
    if (said) r.luck = ((r.luck || '') + ' ' + said).trim();
  }
  {
    const nv = nerveTurn(fair, c, r, M.e.title);
    if (nv) {
      r.fx = nv.fx;
      r.luck = ((r.luck || '') + ' ' + nv.text).trim();
    }
  }
  if (c.set === 'ultDone' && r.fx.fund > 0) settleBills();
  if (c.x || r.x) {
    const w = WHY;
    setWHY(M.e.title);
    endlessChoice({ ...c, x: r.x || c.x });
    setWHY(w);
  }
  {
    const fl = r.flag || c.flag;
    if (fl) {
      setFlags(fl);
      if (fl.conc === 1) S.flags.concAt = S.mi + 4;
    }
    const fr = r.fr || c.fr;
    if (fr && S.fr) {
      const x = S.fr.inv.find((y: any) => y.id === fr.id);
      if (x) x.bonus = (x.bonus || 0) + fr.d;
    }
    /* what the key customers make of it: inbox answers always did this, and the same answer on a card did nothing */
    if (c.acctAll) for (const x of S.accts || []) x.sat = clamp((x.sat ?? 60) + c.acctAll);
    if (c.board) S.boardConf = clamp((S.boardConf || 0) + c.board, -30, 30);
    if (r.cofGoes || c.cofGoes) cofGoes();
    /* a promise made in words comes due in a known month (owed.ts) */
    if (r.owe || c.owe) S.owed = Owed.owe(S.owed, r.owe || c.owe, S.mi || 0);
    /* terms that start today: the month is kept under the name the outcome gives (a vest agreed, crises.ts) */
    if (r.stamp || c.stamp) (S.flags = S.flags || {})[r.stamp || c.stamp] = S.mi || 0;
    chanceTaken(r.back || c.back, mcapNow);
    if (c.levB) lev().budget = Math.round((lev().budget * c.levB) / 1000) * 1000;
    {
      /* news that hit the whole trade: the running costs move for some months (shock.ts) */
      tradeHit(M.e.title, r.shock || c.shock);
      marketPrep(c.mkt);
    }
    if (c.bp) {
      const lr = lastM();
      S.bp = {
        k: c.bp,
        mi: S.mi || 0,
        b: lev().budget,
        burn: lr && lr.net < 0 ? -lr.net : 0,
        rev: (S.hist || []).slice(-1)[0] || 0,
      };
    }
    const lv = r.lev || c.lev;
    if (lv) Object.assign(lev(), lv);
    {
      const ln = c.loan || (r && r.loan);
      if (ln) {
        // revenue-based financing has no instalment (it takes a share of revenue): 0, not the NaN a missing one made
        (S.loans = S.loans || []).push({
          k: ln.k,
          emi: ln.emi == null ? 0 : loanPayment(ln.emi),
          share: ln.share,
          left: ln.left,
        });
        S.cash += IN(ln.amt, 'loan', ln.k === 'debt' ? 'Loan received' : 'Revenue-based financing received');
        S.fin.cur.raised += ln.amt;
      }
    }
    if (c.bridge) {
      capInit();
      const took = c.bridgeP || 4;
      dilute(took / 100);
      S.cap!.push({ n: 'Bridge note (existing investors)', p: took, kind: 'common' });
      S.bailAt = S.goal;
      syncOwn();
      S.cash += IN(c.bridge, 'fund', 'Bridge note from existing investors');
      S.fin.cur.raised += c.bridge;
    }
  }
  {
    const side = [],
      fr2 = r.fr || c.fr,
      lv2 = r.lev || c.lev;
    if (fr2 && fr2.d) side.push([fr2.d > 0 ? 'Investor more interested' : 'Investor less interested', fr2.d < 0]);
    if (c.board) side.push([c.board > 0 ? 'Board confidence up' : 'Board confidence down', c.board < 0]);
    if (c.loan) side.push([`+${money(c.loan.amt)} loan`, 0]);
    if (c.bridge) side.push([`+${money(c.bridge)} bridge note, ${c.bridgeP || 4}% dilution`, 0]);
    if (lv2 || c.levB) side.push(['Your pricing or marketing plan changed', 0]);
    if (side.length) r = { ...r, side };
  }
  remember(M.e.title, c.l, r.t);
  log(`${M.e.title}: ${r.t}`, String(r.luck || '').startsWith('It did not pay off') ? 'bad' : '');
  snd(String(r.luck || '').startsWith('It did not pay off') ? 'bad' : 'ok');
  albumAdd(M.e.learn, M.e.title);
  setM(resultFor(M.e.title, c, r, M.e.learn || '', cash0));
  /* Leave room to act. Urgent cash checks, board meetings, and scheduled follow-ups run independently. */ if (
    S.clim &&
    S.phase === 'hq'
  )
    S.nextEvent = Math.max(
      S.nextEvent || 0,
      S.clock + ((S.mi || 0) - (S.miU || 0) < 5 ? 120 : (S.mi || 0) >= 24 ? 150 : 255),
    );
  save();
  render();
}
/* When something is blocked, say what is missing and offer the fix, instead of a toast that vanishes. */
function hqIdx(c: any) {
  const h = S.b.find((b: any) => b.t === 'hq' && cityOf(b.i) === (c || S.city));
  return h ? h.i : null;
}
/* a decision that arrived this tick (the board's plan, a crisis) is never replaced by an 'upgrade needed' or
   'builders busy' notice: the event would be lost, and with it things like the fund-closing deadline */
const evOpen = () => !!(M && M.k === 'event');
function needHQ(why: any, c?: any) {
  if (evOpen()) return toast('Answer the decision first');
  const i = hqIdx(c),
    h = i != null ? S.b.find((b: any) => b.i === i) : undefined;
  const acts = [];
  if (h && !h.up && h.lvl + 1 <= maxL('hq', c || S.city))
    acts.push({
      l: `Upgrade ${c && c !== S.city ? `the ${c} office` : 'HQ'} to level ${h.lvl + 1} (${money(cost('hq', h.lvl + 1))})`,
      act: { type: 'upgrade', i },
    });
  setM({
    k: 'need',
    t: 'Upgrade needed',
    d:
      why +
      (acts.length
        ? ''
        : h?.up
          ? ' An upgrade is already underway.'
          : ' Your HQ is already at its highest level here.'),
    acts,
  });
  save();
  render();
}
function needBuilder() {
  if (evOpen()) return toast('Answer the decision first');
  const free = S.b
    .filter((b: any) => b.up > S.clock)
    .map((b: any) => b.up - S.clock)
    .sort((a: any, b: any) => a - b)[0];
  const acts = [];
  if (S.builders < 3) {
    const c = S.builders === 1 ? 1600000 : 7200000;
    acts.push({ l: `Hire another builder (${money(c)})`, act: { type: 'builder' } });
  }
  setM({
    k: 'need',
    t: 'All builders are busy',
    d: `Each builder works on one building at a time.${free ? ` The next one is free in about ${Math.max(1, Math.ceil(free / 120))} month${Math.ceil(free / 120) === 1 ? '' : 's'} of play.` : ''}${S.builders < 3 ? ' Another builder lets you build two things at once.' : ' You already have the most builders.'}`,
    acts,
  });
  save();
  render();
}
/* Buildings and land are paid in cash on the day. Keep one month of salaries and running costs in the bank. */
export function cashKeep(c: any) {
  if (!S.clim) return true;
  const keep = Math.round(Math.max(0, burn()));
  if (S.cash - c >= keep) return true;
  toast(
    `Not now: that would leave less than one month of salaries and costs (${money(keep)}) in the bank. Profit is not cash.`,
  );
  return false;
}
function build(t: any, i: number, order = false) {
  const ci = cityOf(i);
  if (!bOK(t)) return toast(`A ${sec().name.toLowerCase()} company does not need a ${bname(t)}.`);
  if (count(t, ci) >= maxN(t, ci))
    return needHQ(
      `You have as many ${bname(t)}s as ${ci === S.city ? 'your HQ' : `your ${ci} office`} allows. A bigger HQ allows more of every building.`,
      ci,
    );
  if (B[t].need && hqL() < B[t].need)
    return needHQ(`A ${bname(t)} needs HQ level ${B[t].need}; yours is level ${hqL()}.`);
  const c = cost(t, 1);
  if (S.cash < c) return toast('Not enough cash');
  if (!cashKeep(c)) return 'keep';
  if (busy() >= S.builders && (!order || Campus.queue(S).length >= Campus.queueLimit)) return needBuilder();
  S.cash -= OUT(c, 'build', `Built: ${bname(t)}`);
  hbNudge('capex', 1, 0.15);
  const site = { t, lvl: 0, i, s: 0, up: 0, paid: c };
  S.b.push(site);
  Campus.schedule(S, site, upTime(1));
  stat('build');
  if (ci === S.city && Link.BUILDS[t]) turfDid([Link.BUILDS[t]], `Built: ${bname(t)}`);
  /* money went out and work began: its own sound, an octave under the one a finished building plays */
  snd('start');
  save();
  render();
}
function upgrade(i: any, order = false) {
  const b = S.b.find((x: any) => x.i === i);
  if (!b || b.up || b.queued) return 'already scheduled';
  const n = b.lvl + 1,
    ci = cityOf(i),
    br = ci !== S.city;
  if (n > maxL(b.t, ci))
    return b.t === 'hq'
      ? br
        ? needHQ(`The ${ci} office cannot be bigger than your main HQ.`)
        : hqL() >= 6 && !flagOK()
          ? needHQ(
              'Your next office, the Flagship HQ, opens after your Series B or a listing. It adds desks and an R&D lab that builds two products at once.',
            )
          : toast('Your HQ is complete. From here it grows by the floor.')
      : needHQ(
          `${bname(b.t)} cannot go above ${br ? `your ${ci} office` : 'your HQ'}'s level. Upgrade ${br ? 'that office' : 'HQ'} first.`,
          ci,
        );
  const c = cost(b.t, n);
  if (S.cash < c) return toast('Not enough cash');
  if (!cashKeep(c)) return 'keep';
  if (busy() >= S.builders && (!order || Campus.queue(S).length >= Campus.queueLimit)) return needBuilder();
  S.cash -= OUT(c, 'build', `Upgrade: ${bname(b.t)} to level ${n}`);
  b.paid = c;
  hbNudge('capex', 1, 0.1);
  Campus.schedule(S, b, upTime(n));
  stat('upgrade');
  if (ci === S.city && Link.BUILDS[b.t]) turfDid([Link.BUILDS[b.t]], `${bname(b.t)} to level ${n}`);
  snd('start');
  save();
  render();
}
/* ---------- think before you spend (rules in spend.ts) ----------
   What a hire, a new building or an upgrade leaves in the bank, for the button that pays for it; and calling off a hire
   still serving notice or work still under way, for part of the money. */
export function spendInfo(kind: 'hire' | 'build' | 'upgrade', id: any): Spend.After | null {
  if (!S || S.phase !== 'hq') return null;
  const costs = payroll() + opsCost();
  if (kind === 'hire') {
    const x = hiringPreview(String(id));
    return x ? Spend.after(x.fee, x.cash, x.after, costs, money) : null;
  }
  const b = kind === 'upgrade' ? S.b.find((x: any) => x.i === +id) : null;
  if (kind === 'upgrade' ? !b : !B[id]) return null;
  const c = b ? cost(b.t, b.lvl + 1) : cost(id, 1),
    f = fundingPreview(-c, noticePayroll());
  const x = Spend.after(c, f.cash, f.months, costs, money);
  /* the same reserve cashKeep() enforces when the order is placed */
  return S.clim ? Spend.held({ ...x, left: S.cash - c }, Math.round(Math.max(0, burn())), money) : x;
}
/** What calling it off would return, for the row that offers it. */
export function refundInfo(kind: 'hire' | 'build', id: any): { back: number; what: string } | null {
  if (!S || S.phase !== 'hq') return null;
  if (kind === 'hire') {
    const p = lastOffer(String(id));
    return p
      ? { back: Math.round((p.fee ?? hireCost(p.r)) * Spend.refundShare('hire')), what: 'Withdraw the offer' }
      : null;
  }
  const b = S.b.find((x: any) => x.i === +id);
  if (!b || (!b.up && !b.queued)) return null;
  const n = b.lvl + 1,
    done = b.queued ? 0 : clamp(100 - ((b.up - S.clock) / Math.max(1, upTime(n))) * 100) / 100;
  return {
    back: Math.round((b.paid ?? cost(b.t, n)) * Spend.refundShare(b.queued ? 'queued' : 'build', done)),
    what: b.queued ? 'Cancel the order' : 'Stop the work',
  };
}
/* the offer made last for this role: that is the one a founder withdraws */
const lastOffer = (r: string) =>
  (S.pend || []).filter((p: any) => p.r === r).reduce((a: any, p: any) => (!a || p.at > a.at ? p : a), null);
function unhire(r: string) {
  const p = lastOffer(r),
    x = refundInfo('hire', r);
  if (!p || !x) return 'nobody to withdraw';
  S.pend.splice(S.pend.indexOf(p), 1);
  S.cash += IN(x.back, 'hire', `Offer withdrawn: ${rn(r)}`);
  log(`You withdrew the offer to ${aRn(r)}. The recruiter kept half the fee; ${money(x.back)} came back.`);
  toast(`Offer withdrawn: ${money(x.back)} back`);
  save();
  render();
}
function unbuild(i: number) {
  const b = S.b.find((x: any) => x.i === i),
    x = refundInfo('build', i);
  if (!b || !x) return 'nothing to stop';
  const fresh = !b.lvl;
  if (fresh) S.b.splice(S.b.indexOf(b), 1);
  else {
    b.up = 0;
    delete b.queued;
    delete b.duration;
  }
  delete b.paid;
  S.cash += IN(x.back, 'build', `${x.what}: ${bname(b.t)}`);
  log(
    `${fresh ? 'You stopped building' : 'You stopped the upgrade of'} the ${bname(b.t)}. ${money(x.back)} came back.`,
  );
  toast(`${x.what}: ${money(x.back)} back`);
  save();
  render();
}
/* ---------- the tower: floors on top of the flagship (rules in tower.ts) ---------- */
export function towerInfo() {
  if (!S || S.phase !== 'hq' || !flagship()) return null;
  const n = Tower.floorsOf(S.tower),
    price = Math.round(Tower.floorCost(baseCost('hq', 7), n) * (S.infl || 1)),
    wait = Math.max(0, (S.tower?.at || 0) - (S.mi || 0));
  const plans = Tower.plans(S.tower, hash(`${S.name}|${S.co}|tower`)).map((k) => {
    const have = (S.tower?.f || []).filter((x: any) => x === k).length;
    return { id: k, ...Tower.FLOORS[k], have };
  });
  return {
    n,
    price,
    wait,
    plans,
    /** the names of the floors already up, lowest first */
    built: (S.tower?.f || []).map((k: any) => Tower.FLOORS[k as Tower.FloorKind]?.n || 'Floor'),
    lift: Tower.lift(S.tower),
    toLift: Tower.LIFT - (n % Tower.LIFT),
    can: S.cash >= price,
  };
}
function addFloor(id: any) {
  const t = towerInfo();
  if (!t) return 'not now';
  if (t.wait) return no(`The builders finish the last floor in ${t.wait} month${t.wait === 1 ? '' : 's'}.`);
  const p = t.plans.find((x) => x.id === id);
  if (!p) return 'bad floor';
  if (S.cash < t.price) return toast('Not enough cash');
  if (!cashKeep(t.price)) return 'keep';
  S.cash -= OUT(t.price, 'build', `Tower: ${p.n.toLowerCase()}`);
  hbNudge('capex', 1, 0.1);
  const lifted = Tower.lift(S.tower);
  S.tower = { f: [...(S.tower?.f || []), p.id], at: (S.mi || 0) + Tower.GAP };
  ap(p.now, p.n);
  stat('upgrade');
  const n = Tower.floorsOf(S.tower),
    title = Tower.TITLES[n];
  log(`Floor ${n} of the ${S.co} tower: ${p.n.toLowerCase()}. ${p.t}`, 'good');
  if (Tower.lift(S.tower) > lifted)
    log(`Every other building on your home campus can now go to level ${7 + Tower.lift(S.tower)}.`, 'good');
  if (title) {
    S.hype = clamp(S.hype + 6);
    celebrate('tower', `${n} floors`, `The ${S.co} tower is ${title}.`);
    news('hq', `The ${S.co} tower in ${S.city} reached ${n} floors above its headquarters`);
  }
  save();
  render();
}
/* what the floors do every month: the deck keeps the name in the air (the school raises where morale settles: pulse.ts) */
function towerStep() {
  if (!S.tower) return;
  const d = Tower.worth(S.tower, 'deck');
  if (d && S.hype < 65) S.hype = clamp(S.hype + Math.min(3, d));
}
function collect(i: any) {
  const b = S.b.find((x: any) => x.i === i);
  if (!b || !b.s) return;
  const p: any = prod(b);
  snd('coin');
  stat('collect');
  if (p.u === '₹') {
    S.cash += IN(b.s, 'collect', `Collected: ${bname(b.t)}`);
    S.fin.cur.rev += b.s;
    toast('+' + money(b.s));
  } else {
    const add = Math.min(b.s, cap() - S.users);
    S.users += add;
    S.hype = clamp(S.hype + 1);
    toast(add < 1 ? bname('farm') + 's are full: add capacity' : '+' + fmt(add) + ' ' + U());
  }
  b.s = 0;
  save();
  render();
}
// Unpaid payroll and supplier invoices are already committed, even between month closes.
/* ---------- recent campaigns and investor memory ---------- */
import * as Growth from './growth-pressure.ts';
export function campaignCash(state: { cash: number; ap?: number }) {
  return Math.max(0, Math.floor(state.cash - Math.max(0, state.ap || 0)));
}
function campaignBlocked(cost: number) {
  if (cost <= campaignCash(S)) return false;
  toast(S.cash < cost ? 'Not enough cash' : 'Overdue bills come first. Check Finances before launching.');
  return true;
}
function attack(k: any) {
  const r = M.rv[k];
  if (campaignBlocked(r.cost)) return;
  const plan = campaignOutlook(r, false);
  if (!plan.gain) return no('No room for new customers. Expand capacity first.');
  Growth.mark(S, 'attack');
  S.cash -= OUT(r.cost, 'raid', `Marketing campaign against ${r.n}`);
  const w = clears(plan.odds);
  S.cd = S.clock + 25;
  if (w) {
    const gain = plan.gain;
    wonCampaign(r, plan, false);
    const tr = 10 + Math.min(9, Math.round((9 * r.p) / Math.max(1, attackP())));
    S.users += gain;
    S.trophies += tr;
    S.hype = clamp(S.hype + 5);
    snd('win');
    log(`Your campaign against ${r.n} won ${fmt(gain)} users and ${tr} trophies.`, 'good');
    setM({ k: 'evout', r: { t: `You beat ${r.n}! +${fmt(gain)} users, +${tr} trophies. ${plan.report}`, fx: {} } });
  } else {
    mood(-6, 'A campaign that flopped');
    log(`Your campaign against ${r.n} flopped.`, 'bad');
    setM({ k: 'evout', r: { t: `${r.n} out-marketed you. ${plan.report}`, fx: {} } });
  }
  save();
  render();
}
function cityOpts() {
  const n = S.cities.length;
  return CITIES.filter((c) => !S.cities.includes(c))
    .slice(0, 4)
    .map((c, j) => {
      const p = CITYP[c] || { tier: 2, size: 0.6 },
        market = launchMarket(S.sector, p),
        t1 = p.tier === 1,
        vern = S.vern && !/^Hindi$/.test(p.lang || '');
      return {
        n: c,
        st: p.st,
        lang: p.lang,
        tier: p.tier,
        audience: market.audience,
        size: Math.round((p.size || 1) * 100),
        cost: Math.round(1500000 * 1.6 ** (n - 1) * (t1 ? 1 : 0.6) * market.cost),
        gain: Math.round(900 * 1.35 ** (n - 1) * market.demand * (vern ? 1.2 : 1)),
        diff: Math.round((10 + n * 9) * (t1 ? 1.15 : 0.75) * market.competition),
        vern,
      };
    });
}
function expand(k: any) {
  const r = M.rv[k];
  if (campaignBlocked(r.cost)) return;
  const plan = campaignOutlook(r, true);
  Growth.mark(S, 'launch');
  const partner = partnerNow();
  if (partner && expansionConflict(partner)) {
    const line = breakFocus(partner, r.n, S.mi);
    if (line) partnerMoment(partner, 'broken', line);
  }
  S.cash -= OUT(r.cost, 'raid', `Launch campaign in ${r.n}`);
  S.cd = S.clock + 25;
  if (clears(plan.odds)) {
    S.cities.push(r.n);
    S.land[r.n] = [];
    S.b.push({ t: 'hq', lvl: 1, i: (S.cities.length - 1) * PLOT + HQI, s: 0, up: 0 });
    stat('city');
    news('city', `${S.co} launched in ${r.n}`);
    const gain = plan.gain;
    wonCampaign(r, plan, true);
    S.users += gain;
    S.hype = clamp(S.hype + 6);
    if (S.cities.length === 2)
      recordPage(
        'branch',
        'First branch · ' + r.n,
        `I had the keys to ${S.city}. Today I handed someone else the keys to ${r.n}.`,
      );
    if (S.cities.length === 5)
      recordPage(
        'five',
        'Five cities',
        'I started the morning call by asking which of our rules made no sense outside the home office.',
      );
    if (S.cities.length === CITIES.length)
      recordPage(
        'national',
        'Every home market',
        `The last pin on our map was ${r.n}. Now we have to earn the right to stay there.`,
      );
    cameo('city');
    snd('win');
    confetti(0, 0, 80);
    const won = Words.launchGain(gain, fmt(gain), U());
    log(`${S.co} is now live in ${r.n}.${won} A branch office opened there.`, 'good');
    setM({
      k: 'evout',
      r: {
        t: `Launched in ${r.n}!${won} Your branch is ready. ${plan.report}`,
        fx: {},
        city: r.n,
      },
    });
  } else {
    mood(-6, 'A launch that flopped');
    log(`The ${r.n} launch flopped. Local rivals were stronger.`, 'bad');
    setM({
      k: 'evout',
      r: { t: `The ${r.n} launch flopped. ${plan.report}`, fx: {} },
    });
  }
  save();
  render();
}
function buyLand(c: any, p: any) {
  const cost = landCost(c, p);
  if (S.cash < cost) {
    toast('Not enough cash');
    return 'cash';
  }
  if (!cashKeep(cost)) return 'keep';
  S.cash -= OUT(cost, 'land', `Land in ${c}`);
  hbNudge('capex', 1, 0.25);
  (S.land[c] = S.land[c] || []).push(p);
  stat('land');
  log(`Bought a new plot of land in ${c} for ${money(cost)}.`, 'good');
  toast(`New land in ${c}: build on it now`);
  snd('build');
  save();
  render();
}
function hire(r: any, cx: any) {
  if (!rOK(r)) return toast(`A ${sec().name.toLowerCase()} company does not hire ${aRn(r)}.`);
  const R2 = ROLES[r],
    all = st(r) + S.pend.filter((p: any) => p.r === r).length;
  if (R2.max && all >= R2.max) return toast('You already have one');
  const home = homeCity(),
    hd = deskMap()[home].desks,
    central =
      heads() -
      Object.keys(S.place || {}).reduce((a, c) => a + placedIn(c), 0) +
      S.pend.filter((p: any) => !p.c).length;
  let at = cx && cx !== home ? cx : null;
  if (at) {
    if (!S.cities.includes(at)) return 'bad city';
    if (!CITYR.includes(r)) return toast(`${rn(r)}s work from HQ, not from a city office.`) || 'central role';
    if (placedIn(at) + pendIn(at) >= cityDesks(at))
      return toast(`Every desk in ${at} is taken. Upgrade the ${at} office for more.`) || 'city full';
  } else if (central >= hd) {
    if (CITYR.includes(r)) at = S.cities.find((c: any) => c !== home && placedIn(c) + pendIn(c) < cityDesks(c)) || null;
    if (!at) {
      const key = [r, hd, hqL(), S.cities.length].join('|');
      if (S.deskHint?.key === key && (S.mi || 0) - S.deskHint.mi < 6) {
        return toast(
          CITYR.includes(r)
            ? 'No free desk. Add capacity in Buildings.'
            : 'This role needs a free HQ desk. Open Buildings for more space.',
        );
      }
      if (!evOpen()) S.deskHint = { key, mi: S.mi || 0 };
      return needHQ(
        CITYR.includes(r)
          ? `Every desk at HQ and in your city offices is taken. Upgrade HQ or a city office, or open a new city.`
          : `Every desk at HQ is taken (${hd} desks). ${rn(r)}s work from HQ: upgrade HQ, or build a Dev Lab, Sales Office, Marketing Tower, Support Hub or Legal Cell.`,
      );
    }
  }
  const c = hireCost(r);
  if (S.cash < c) return toast('Not enough cash');
  const terms = hiringPreview(r)!;
  if (S.clim) {
    const rv = S.rival;
    const why = objection({
      role: r,
      after: terms.after,
      morale: S.morale,
      reach: S.hype,
      overdue: S.ap || 0,
      stage: S.goal || 0,
      boom: S.clim.k === 'boom',
      poacher: rv && rv.p === 'poacher' && rv.str > 0.5 ? rv.n : undefined,
      pending: S.pend.filter((p: any) => p.r === r).length,
    });
    const cd = (S.hireCd = S.hireCd || {});
    if (why && S.clock < (cd[r] || 0)) return toast(`The candidate ${why}.`);
    S.hireN = (S.hireN || 0) + 1;
    if (why) {
      cd[r] = S.clock + 15;
      log(`Your ${rn(r).toLowerCase()} candidate ${why}. No fee charged.`, 'bad');
      toast(`The candidate ${why}.`);
      snd('bad');
      save();
      render();
      return;
    }
    delete cd[r];
  }
  hbNudge('automate', 0, 0.06);
  const nt = S.clim ? (CTRY === 'in' ? 120 : 60) : 30;
  S.cash -= OUT(c, 'hire', `Hiring fee: ${rn(r)}`);
  if (S.hireDisc) S.hireDisc = 0;
  /* notice periods are real time in game months (a month in India, two weeks elsewhere), not stretched by the ad pace */ const nl =
    S.clim ? nt : nt * PACE();
  S.pend.push(at ? { r, at: S.clock + nl, len: nl, c: at, fee: c } : { r, at: S.clock + nl, len: nl, fee: c });
  stat('hire');
  snd('ok');
  log(
    `Offer accepted by ${aRn(r)}${at ? ` for ${at}` : ''} (${money(terms.salary)}/month). ${S.clim ? (CTRY === 'in' ? "They join after a month's notice." : 'They join in about two weeks.') : 'Serving notice period.'}`,
    'good',
  );
  toast(
    at && !(cx && cx !== home)
      ? `${home} has no free desk, so they will join in ${at}`
      : S.clim && CTRY === 'in'
        ? "Offer accepted. They join after a month's notice"
        : 'Offer accepted. They join after their notice period',
  );
  save();
  render();
}
/* Most staff are anonymous. Only remove a named employee when they leave
   explicitly or when the remaining headcount cannot include them all. */
export function detachPerson(p: any) {
  const transfer = Referrals.handover(S, p);
  if (transfer) {
    log(transfer, 'bad');
    recordPage('referral-left-' + p.id, 'An introduction on hold', transfer);
  }
  S.ppl = (S.ppl || []).filter((x: any) => x.id !== p.id);
  for (const x of S.ppl) if (x.peer?.id === p.id) delete x.peer;
  for (const city in S.leads || {}) if (S.leads[city] === p.id) delete S.leads[city];
  for (const m of S.inbox || [])
    if (m.pid === p.id && !m.res) {
      m.res = p.n + ' has left the company.';
      m.read = 1;
      delete m.wait;
      delete m.ans;
    }
}
export function removeStaff(r: any, city?: string, person?: any) {
  if (person) detachPerson(person);
  if (!st(r)) return;
  delete S.deskHint;
  const branch =
    city && S.place?.[city]?.[r] > 0
      ? city
      : st(r) <= placedR(r)
        ? Object.keys(S.place || {}).find((c) => S.place[c][r] > 0)
        : null;
  if (branch) S.place[branch][r]--;
  S.staff[r]--;
  const named = (S.ppl || []).filter((p: any) => p.role === r && !p.exec);
  while (named.length > st(r)) detachPerson(named.pop());
}
function fire(r: any, cx: any) {
  if (!st(r)) return;
  removeStaff(r, cx);
  mood(-6, 'Somebody let go');
  hbNudge('care', 0, 0.2);
  log(`Let ${aRn(r)} go. The team is shaken.`, 'bad');
  save();
  render();
}
/** Revenue a round needs. The seed round can come a little before the campus milestone, so a company is not stranded right after moving in. */
/* the IPO bar is Rs 1,000 Cr a year, or 35% of the home market for this business if that is smaller: a coffee chain lists smaller than a payments app, as in real life */
export function goalAt(g = GOALS[S && S.goal]) {
  if (!g) return Infinity;
  let at = g.at * (S && S.goal === 0 && S.clim ? 0.6 : 1);
  if (g.ipo && S && S.clim) {
    const t = (() => {
      try {
        return (mktSize() * 0.5) / 12;
      } catch (e) {
        return 0;
      }
    })();
    if (t > 0) at = Math.min(at, t);
  }
  return Math.round(at);
}
/* Investors ask about YOUR company (pitchq.ts): the numbers that stand out, the calls you made, what the money
   is for. Questions asked in your last meeting wait a round, so each meeting feels like a new conversation. */
function pitchCtx() {
  const T = (f: any, d: any) => {
    try {
      const v = f();
      return v == null ? d : v;
    } catch (e) {
      return d;
    }
  };
  const e = T(() => econ(), {}),
    h = S.hist || [],
    n = h.length,
    mi = S.mi || 0,
    L = lev(),
    r = S.rival;
  const gp = n >= 3 && h[n - 3] > 0 ? h[n - 2] / h[n - 3] - 1 : null,
    js = (S.revj || [])
      .filter((j: any) => (j.mark === 'blunder' || j.mark === 'mistake') && mi - j.mi <= 24)
      .sort((a: any, b: any) => (a.mark === 'blunder' ? 0 : 1) - (b.mark === 'blunder' ? 0 : 1) || b.mi - a.mi),
    wj = js[0];
  const H = S.cashH || [],
    at = S.lastRoundAt,
    r0 = at != null ? (H.find((x: any) => x.mi === at) || {}).r : null,
    top = (S.accts || []).slice().sort((a: any, b: any) => b.share - a.share)[0],
    pr = T(() => brainRead().pressures[0], null),
    gap = T(() => mustGaps()[0], null);
  return {
    money,
    U: U(),
    co: S.co,
    rw: T(() => runwayM(), 99),
    profitable: T(() => netBurn(), 1) <= 0,
    burnMult: e.bm || 0,
    growth: T(() => mom(), 0) || 0,
    growthPrev: gp,
    seasonLow: T(() => seasonNow().mul < 0.95, false),
    ltvcac: e.ltvcac || 0,
    cac: e.cac || 0,
    ltv: e.ltv || 0,
    churn: e.churn || 0,
    own: S.own ?? 100,
    raised: at != null ? 1 : 0,
    growthSinceRound: r0 > 0 ? mrr() / r0 - 1 : null,
    worst: wj ? { when: dstr(wj.mi), quote: quoteOf(wj.t), mark: wj.mark } : null,
    fired12: (S.trail || []).filter((t: any) => t.k === 'fire' && mi - t.mi <= 12).length,
    disc: L.disc || 0,
    rival: r
      ? {
          n: r.n,
          cheaper: (r.price || 1) < L.price - 0.05,
          strong: (r.str || 0) > 0.5,
          knows: ((r.knows || []).slice(-1)[0] || {}).t || '',
        }
      : null,
    need: pr ? { ev: pr.ev, why: pr.why } : null,
    gap: gap ? { n: bname(gap.t), why: gap.why } : null,
    topShare: top ? top.share : 0,
    topName: top ? top.n : '',
    cities: (S.cities || []).length,
    heads: heads(),
    cof: !!(S.flags && S.flags.priya === 'cofounder'),
    chain: T(() => {
      const L = chStages();
      if (!L) return null;
      const C = S.chain || {};
      let weak: any = null;
      for (const st of L) {
        const c = C[st.id];
        if (c && c.o != null && (c.fails || 0) > 0 && (!weak || c.fails > weak.fails))
          weak = { t: st.t, n: CH.truth(st, c.o, supplierKey(S)).n, fails: c.fails };
      }
      return {
        unset: L.filter((st) => !C[st.id] || C[st.id].o == null).map((st) => st.t),
        weak,
        agents: Object.values(S.agents || {}).reduce((a: any, b: any) => a + b, 0),
        sector: sec().name,
      };
    }, null),
  };
}
/** What the company can show an investor today (evidence.ts). */
function evidenceNow(x: any): Evidence.Card[] {
  const seats = Object.values(S.mandates || {}) as any[],
    led = seats
      .map((d) => ({ d, p: (S.ppl || []).find((p: any) => p.id === d.pid && !p.gone) }))
      .filter((y): y is { d: any; p: any } => !!y.p && S.mi >= y.d.from)
      .sort((a, b) => (b.p.trust ?? 50) - (a.p.trust ?? 50))[0],
    top = (S.accts || []).slice().sort((a: any, b: any) => (b.share || 0) - (a.share || 0))[0],
    last = lastM();
  return Evidence.cards({
    money,
    U: x.U,
    growth: mom(),
    profit: last ? opNet(last) : 0,
    rw: x.rw,
    profitable: !!last && opNet(last) > 0,
    churn: x.churn,
    cac: x.cac,
    ltv: x.ltv,
    ltvcac: x.ltvcac,
    heads: heads(),
    leader: led
      ? { n: led.p.n, title: String(led.d.key).toUpperCase(), trust: led.p.trust ?? 50, money: led.d.key === 'cfo' }
      : null,
    top: top ? { n: top.n, sat: top.sat ?? 60 } : null,
    cities: S.cities || [],
    led: S.turf ? Turf.count(S.turf, 'you') : 0,
    disc: lev().disc || 0,
    launched: '',
    morale: S.morale,
    years: Math.floor((S.mi || 0) / 12),
  });
}
function ownQs(generic: any, focus?: Parameters<typeof Partners.prioritise>[1], by = '', want = 3) {
  const n = want;
  let dyn: any = [],
    ctx: any = null;
  const seen: Record<string, Evidence.Asked> = S.pqWas || {};
  try {
    ctx = pitchCtx();
    /* a question somebody has asked before gives way to one nobody has, unless there is a figure to compare it with */
    const all = pitchQs(ctx)
      .map((q) => {
        const was = seen[q.k],
          then = was && (S.mi || 0) - was.mi >= 3 ? Evidence.again(q, was, ctx, dstr) : q;
        return was && then === q ? { ...q, w: q.w - 4 * was.n } : then;
      })
      .sort((a, b) => b.w - a.w);
    dyn = Partners.prioritise(all, focus);
  } catch (e) {
    dyn = [];
  }
  const last = [
    ...(S.pqLast || []),
    ...((S.fr && S.fr.askedQ) || []),
  ]; /* in a round, each partner meeting asks what the earlier ones did not */
  const fresh: any[] = dyn.filter((q: any) => !last.includes(q.k)),
    pickD = focus ? fresh.slice(0, n) : [...fresh, ...dyn.filter((q: any) => last.includes(q.k))].slice(0, n);
  S.pqLast = pickD.map((q) => q.k);
  if (ctx)
    for (const q of pickD) {
      const v = Evidence.figure(q.k, ctx);
      S.pqWas = {
        ...(S.pqWas || {}),
        [q.k]: { mi: S.mi || 0, by: by || 'Another investor', n: (seen[q.k]?.n || 0) + 1, ...(v != null ? { v } : {}) },
      };
    }
  let dealt: any[] = pickD;
  try {
    if (ctx && S.phase === 'hq') dealt = Evidence.deal(pickD, evidenceNow(ctx), focus);
  } catch (e) {}
  const mix = dealt.map((q) => {
    const a = q.a
      .map((x: any, i: any) => ({ x, k: hh('pqa' + q.k, i + (S.mi || 0)) }))
      .sort((p: any, r: any) => p.k - r.k)
      .map((y: any) => y.x);
    return { k: 'own_' + q.k, q: q.q, a, s: q.s };
  });
  for (const q of generic) {
    if (mix.length >= n) break;
    mix.push(q);
  }
  return mix.slice(0, n);
}
/* IPO demand is earned, not rolled: the market, how the roadshow went (pitch confidence), growth and buzz.
   The book needs to be covered at least once; the player sees the number before choosing to list. */
const IPOBAR = 0.95;
function ipoBook(conf: any) {
  const k = S.clim ? S.clim.k : 'normal',
    h = S.hist || [],
    n = h.length,
    g6 = n >= 7 && h[n - 7] > 0 ? h[n - 1] / h[n - 7] - 1 : 0,
    why = [];
  let d = k === 'boom' ? 0.8 : k === 'winter' ? 0.35 : 0.6;
  if (k === 'winter') why.push('it is a funding winter');
  else if (k === 'boom') why.push('the market is booming');
  const c = ((conf || 50) - 50) / 100;
  d += c;
  if (c <= -0.1) why.push('the roadshow went badly');
  else if (c >= 0.15) why.push('the roadshow went well');
  if (g6 > 0.1) {
    d += 0.1;
    why.push('revenue is still growing');
  } else if (g6 < 0) {
    d -= 0.1;
    why.push('revenue is shrinking');
  }
  d += Math.min(0.15, (S.hype || 0) / 500);
  if ((S.hype || 0) < 20) why.push('few people have heard of you');
  const drag = Service.pressure(S.service).bookDiscount;
  if (drag) {
    d -= drag / 100;
    why.push('service has been unreliable');
  }
  const cov = Math.round((d / IPOBAR) * 100) / 100;
  return {
    cov,
    why:
      cov >= 1
        ? why.filter((w) => !/winter|badly|shrinking|heard|unreliable/.test(w))
        : why.filter((w) => /winter|badly|shrinking|heard|unreliable/.test(w)),
  };
}
/** The roadshow's rooms, asking about this company (roadshow.ts). Null if the books cannot be read. */
function roadQs(): any[] | null {
  try {
    const x = pitchCtx(),
      r = listingRecord(S.fin?.months || []),
      h = S.hist || [],
      n = h.length,
      odds = Object.entries(S.table?.q || {}).find(([, v]: any) => v >= 50),
      name = (k: string) => (S.mandates as any)?.[k]?.name || '',
      pair = odds ? odds[0].split('|').map(name) : [],
      qs = Road.roadshow(
        {
          co: S.co,
          U: x.U,
          money,
          profitable: r.profitable,
          margin: r.margin || 0,
          growth: mom(),
          growthYear: n >= 13 && h[n - 13] > 0 ? h[n - 1] / h[n - 13] - 1 : null,
          churn: x.churn,
          disc: x.disc,
          owes: (S.loans || []).reduce((a: number, l: any) => a + (l.left || 0), 0),
          top: x.topShare ? { n: x.topName, share: x.topShare } : null,
          seats: Object.values(S.mandates || {}).filter((d: any) => S.mi >= d.from).length,
          quarrel: pair.length === 2 && pair.every(Boolean) ? pair.join(' and ') : '',
          fired: x.fired12,
          hype: S.hype,
          rival: x.rival?.n || '',
          rivalCheaper: !!x.rival?.cheaper,
          cities: x.cities,
          own: S.own ?? 50,
          pulled: S.ipoPulledAt != null ? (S.mi || 0) - S.ipoPulledAt : null,
        },
        S.rsLast || [],
      );
    S.rsLast = qs.map((q) => q.k);
    return Evidence.deal(qs, evidenceNow(x), (q) => Road.ROOMS[q.room].focus).map((q) => ({
      ...mixAnswers(q),
      who: Road.ROOMS[q.room].n,
    }));
  } catch (e) {
    return null;
  }
}
/** The book for the open listing at each price: what has been asked for, by whom, and what it would raise. */
export function bookInfo() {
  if (!M || M.k !== 'term' || !M.g?.ipo) return null;
  const cov = ipoBook(M.conf).cov,
    o = Road.orders(cov, M.heard || []);
  return {
    orders: o,
    prices: Road.PRICES.map((p, i) => ({
      i,
      n: p.n,
      value: Math.round(M.val * p.at),
      asked: o.length ? Road.asked(o, i as Road.Price) : cov * p.keep,
    })),
  };
}
function pitchStart() {
  const g = GOALS[S.goal];
  if (!g) return;
  if (mrr() < goalAt(g)) return toast(`Investors want ${money(goalAt(g) * 12)} ARR first`);
  if (g.hq && hqL() < g.hq) return toast(`Bankers want HQ level ${g.hq} first`);
  if (S.clock < (S.pcd || 0)) return toast('Investors are not taking your calls yet');
  if (g.ipo && S.clim && S.clim.k === 'winter' && !S.ipoWinterOk) {
    S.ipoWinterOk = 1;
    return toast(
      'A funding winter: public investors will pay far less for your shares now. Tap again to list anyway, or wait for the market to turn.',
    );
  }
  if (g.ipo && S.clim && !ipoReady())
    return toast(
      'The bankers want a record of profit first: profit (before one-off costs) in at least nine of the last twelve months, all of the last three, and at least a 12% margin over the year. Public investors buy profits, not promises.',
    );
  {
    const need = missingFor(g.ipo ? ['post', 'gst', 'esi', 'epf', 'annual', 'tm'] : ['post']).filter(
      (id: any) => id !== 'annual' || S.annualDue || g.ipo,
    );
    const n2 = need.filter((id: any) => {
      const r = RG(id);
      return id === 'tm' || id === 'post' || id === 'gst' || isDue(r) || (id === 'annual' && g.ipo && !done('annual'));
    });
    if (n2.length) {
      setM({ k: 'dd', need: n2, g });
      return renderModal();
    }
  }
  if (S.llp) {
    if (S.cash < 150000) return toast('Converting your LLP to a Pvt Ltd costs ₹1.5L');
    S.cash -= OUT(150000, 'legal', 'LLP converted to a private limited company');
    S.llp = 0;
    log('Converted the LLP to a Pvt Ltd for ₹1.5L so investors can come in.');
    toast('LLP converted to Pvt Ltd: −₹1.5L');
  }
  const all = [...(g.ipo ? QS_IPO : QS), ...(LOC() ? (g.ipo ? LOC().qsIpo : LOC().qs) : [])].filter(indOK),
    qs = g.ipo ? roadQs() || pickQs(all) : ownQs(pickQs(all));
  setM({
    k: 'pitch',
    g,
    qs,
    step: 0,
    conf: Math.round(
      30 +
        clim().cf +
        (g.ipo && S.clim && !profitRun(6) ? -15 : 0) +
        S.hype / 5 +
        Math.min(15, S.trophies / 20) +
        (done('dpiit') ? 6 : 0) +
        (cityP().pitch || 0) +
        (perk(8) ? 6 : 0),
    ),
    notes: [
      ...(done('dpiit') ? ['+6 for DPIIT recognition'] : []),
      ...(cityP().pitch ? [`+${cityP().pitch} for ${S.city}'s investor network`] : []),
    ],
  });
  renderModal();
}
/* Investors probe what looks weakest in your numbers (high churn, heavy burn, slow growth, thin
   margins, a small team, a strong rival), then one question of their own. Answers are judged
   against the real numbers: an honest answer about bad churn helps less than about good churn,
   and claiming zero churn is caught unless it is true. */
function weakSpots() {
  const e = econ(),
    g = mom(),
    rw = runwayM(),
    r = S.rival;
  const w = [];
  if (e.churn > 4) w.push(['churn', e.churn]);
  if (netBurn() > 0 && rw < 12) w.push(['burn', 24 - rw]);
  if (g != null && g < 0.05) w.push(['growth', 10 - g * 100]);
  if (e.ltvcac < 3) w.push(['unit', 6 - e.ltvcac]);
  if (heads() < 4) w.push(['team', 4 - heads()]);
  if (r && r.str > 0.5) w.push(['comp', r.str * 10]);
  return w.sort((a: any, b: any) => b[1] - a[1]).map((x) => x[0]);
}
/* the answers come in a different order each month, so the first one is never 'the right one' */
function mixAnswers(q: any) {
  const a = q.a
    .map((x: any, i: number) => ({ x, k: hh('pqm' + (q.k || q.q), i + (S.mi || 0) * 7) }))
    .sort((p: any, r: any) => p.k - r.k)
    .map((y: any) => y.x);
  return { ...q, a };
}
/* how strong the company really is on this question, 0..1 (investor questions built from the company bring their own) */
function pitchStrength(q: any) {
  if (typeof q.s === 'number') return q.s;
  const T = (f: any) => {
    try {
      const v = f();
      return Number.isFinite(v) ? v : 0.5;
    } catch (e) {
      return 0.5;
    }
  };
  if (['churn', 'unit', 'burn', 'comp', 'team', 'growth'].includes(q.k)) return T(() => judge(q.k) / 20);
  return T(() => 0.3 + S.hype / 250 + Math.max(-0.1, Math.min(0.3, (mom() || 0) * 2)));
}
/** What each answer to the open investor question would do, for the screen and for the engine. */
export function pitchOutlook(i: number): STANCE.Outlook | null {
  if (!M || M.k !== 'pitch') return null;
  const q = M.qs[M.step],
    k = q && q.a[i] && q.a[i][2];
  if (k !== 'plan' && k !== 'promise' && k !== 'bold') return null;
  const shown = q.a[i][3];
  return STANCE.outlook(k, {
    s: k === 'plan' && typeof shown === 'number' ? shown : pitchStrength(q),
    focus: M.partner?.focus || (q.room && Road.ROOMS[q.room as Road.RoomId].focus),
    word: hv('promise'),
    morale: S.morale,
  });
}
/* the meeting worked: promises made in it are remembered, and the weak spots you admitted are in the price */
function investorNumbers() {
  const e = econ();
  return {
    sales: mrr(),
    burn: netBurn(),
    churn: e.churn,
    discount: lev().disc || 0,
    concentration: Math.max(0, ...(S.accts || []).map((a: any) => a.share || 0)),
    launches: S.launched?.length || 0,
    payback: e.payback,
  };
}
function pitchClosed(vows: any[]) {
  for (const vow of vows || []) {
    const l = typeof vow === 'string' ? vow : vow.l;
    const target = vow.key && promiseTarget(vow.key, investorNumbers());
    if (!target) {
      laterAdd({ l, later: 'pitchPromise' }, true);
      continue;
    }
    const at = (S.mi || 0) + target.months;
    (S.later ||= []).push({ k: 'pitchPromise', l, at, target });
    log(`Investor commitment due ${dstr(at)}: ${l}`);
  }
}
function pickQs(all: any) {
  all = all.map((q: any) =>
    q.a.some((a: any) => a[0] === '{{pitch}}')
      ? { ...q, a: q.a.map((a: any) => (a[0] === '{{pitch}}' ? [ORG().pitch, ...a.slice(1)] : a)) }
      : q,
  );
  const out: any = [],
    ws = S.clim ? weakSpots() : [];
  for (const k of ws) {
    const q = all.find((x: any) => x.k === k && !out.includes(x));
    if (q && out.length < 2) out.push(q);
  }
  const rest = all.filter((x: any) => !out.includes(x)).sort(() => rng() - 0.5);
  while (out.length < 3 && rest.length) out.push(rest.shift());
  return out.map(mixAnswers);
}
function judge(tag: any) {
  const e = econ(),
    g = mom() || 0,
    rw = runwayM(),
    r = S.rival;
  switch (tag) {
    case 'team':
      return Math.min(25, heads() * 3) - 4;
    case 'growth':
      return Math.round(Math.max(-8, Math.min(22, g * 100 * 1.4))) + (S.clim ? 0 : Math.round(S.hype / 8));
    case 'churn':
      return Math.round(Math.max(4, 22 - e.churn * 2.5));
    case 'churnLie':
      return e.churn < 1.5 ? 20 : -25;
    case 'unit':
      return Math.round(Math.max(-4, Math.min(22, e.ltvcac * 5 - 4)));
    case 'burn':
      return netBurn() <= 0 ? 20 : Math.round(Math.max(2, Math.min(18, rw)));
    case 'comp':
      return r ? Math.round(Math.max(4, 22 - r.str * 18 + (mVal() > 1 ? 4 : 0))) : 18;
  }
  return 0;
}
function pitchAns__(i: any) {
  const q = M.qs[M.step],
    a = q.a[i];
  let d = a[1],
    extra = '';
  const o = pitchOutlook(i);
  if (o) {
    const won = clears(o.odds);
    d = won ? o.win : o.lose;
    if (o.cut) {
      M.cut = (M.cut || 0) + o.cut;
      extra = `, ${o.cut}% off the price`;
    }
    if (o.morale) {
      mood(o.morale, 'Hard talks with an investor');
      extra = `, ${o.morale} morale`;
    }
    if (q.room) {
      const before = d,
        vows = (M.vows || []).length;
      d = Road.moved(a[2], d, vows);
      if (d < before) extra += ', they have heard what you promised the others';
    }
    if (a[2] === 'promise') (M.vows = M.vows || []).push({ key: q.k, l: a[0] });
  } else if (a[2] === 'team') d = judge('team');
  else if (a[2] === 'hype') d = S.clim ? judge('growth') : Math.round(S.hype / 4) - 5;
  else if (typeof a[2] === 'string') {
    d = S.clim || a[2] === 'growth' ? judge(a[2]) : (a[1] ?? 0);
  } else if (a[2]) {
    d = clears(a[2] + (pitchStrength(q) - 0.5) * 0.5) ? a[3] : a[4];
  }
  M.conf = clamp(M.conf + d);
  if (q.room) (M.heard = M.heard || []).push({ room: q.room, d, ...(a[2] === 'bold' && d > 0 ? { said: 1 } : {}) });
  M.notes.push(`${d >= 0 ? '+' : ''}${d} confidence${extra}`);
  M.step++;
  if (M.step >= M.qs.length && M.inv) return partnerDone();
  if (M.step >= M.qs.length) {
    M.val = Math.round(arr() * rMult(M.g) * (0.6 + M.conf / 100) * finM() * (1 - (M.cut || 0) / 100));
    M.k = M.conf < 35 ? 'pitchfail' : 'term';
    if (M.k === 'pitchfail') {
      S.pcd = S.clock + 60;
      log(`${M.g.n} pitch: no term sheet.`, 'bad');
    }
  }
  renderModal();
}
/* ---------- serial founder: reputation carried across runs ---------- */
const LEVELS = [0, 50, 150, 300, 600, 1000, 1600, 2500];
const PERKS = [
  { lvl: 2, n: 'Your network', d: 'Start with ₹5 lakh more from friends who believe in you' },
  { lvl: 3, n: 'Anywhere in India', d: 'Start your company in any of the 16 cities' },
  { lvl: 4, n: 'Known founder', d: 'Start with +15 hype: people have heard of you' },
  { lvl: 5, n: 'Talent magnet', d: 'Hiring costs 10% less' },
  { lvl: 6, n: 'Angel on speed dial', d: 'Start with another ₹15 lakh from an old investor' },
  { lvl: 7, n: 'Second builder', d: 'Your campus starts with two builders' },
  { lvl: 8, n: 'Legend', d: '+6 investor confidence in every pitch' },
];
const levelOf = (rep: any) => {
  let l = 1;
  LEVELS.forEach((t, i) => {
    if (rep >= t) l = i + 1;
  });
  return l;
};
const repFor = (end: any, peakArr: any, ch: any, qn: any, lg = 0) =>
  (({ ipo: 120, acq: 80, retire: 100, leader: 100, ousted: 60, broke: 15, burnout: 15 })[end as 'ipo'] || 0) +
  Math.min(250, Math.floor((peakArr || 0) / 1e8)) +
  (ch || 0) * 5 +
  (qn || 0) * 4 +
  Math.min(400, Math.floor((lg || 0) / 10));
const perk = (l: any) => (S.lvl || 1) >= l;
const SHARES = 1e8;
function goPublic() {
  S.listed = 1;
  S.shares = SHARES;
  S.ipoPx = Math.round((S.mcap / SHARES) * 100) / 100;
  S.px = S.ipoPx;
  S.pxHist = [S.px];
  S.peakMcap = S.mcap;
  S.beats = 0;
  S.weak = 0;
  S.guide = 0.06;
  S.qtrAt = S.clock + 360;
  S.qtrBase = mrr();
  S.nextMkt = S.clock + 45;
  S.mood = 0;
  stat('ipo');
  companyVoice('ipo', 'Listing day');
  news('ipo', `${S.co} listed on ${S.sme || 'the ' + exchName()} at a ${money(S.mcap)} market cap`);
  log(
    `${S.co} listed at ${S.pop >= 0 ? 'a ' + S.pop + '% premium' : 'a ' + -S.pop + '% discount'}. Market cap ${money(S.mcap)}. You are now a public company.`,
    'good',
  );
  setM({ k: 'listed' });
  snd('win');
  confetti(0, 0, 200);
}
const mcapNow = () => (S.listed ? Math.round(S.px * S.shares) : 0);
/* what a listed company owns and earns, for the buyers who step in when its price falls too far (rules in share-value.ts) */
const shareBooks = () => ({
  cash: S.cash || 0,
  owed: (S.loans || []).reduce((a: number, l: any) => a + (l.left || 0), 0),
  profit12: Worth.profitOf(S.fin?.months),
});
function marketTick__() {
  S.nextMkt = S.clock + 45;
  S.mood = clamp(S.mood * 0.8 + (rng() - 0.5) * 0.6, -1, 1);
  const ch =
    (rng() - 0.5) * 0.03 +
    S.mood * 0.01 +
    ((S.hype - 50) / 50) * 0.004 +
    (S.macro && S.mi < S.macro.until ? S.macro.px : 0);
  S.px = Math.max(1, Math.round(S.px * (1 + ch) * 100) / 100);
  S.pxHist.push(S.px);
  if (S.pxHist.length > 80) S.pxHist.shift();
  S.mcap = mcapNow();
  S.peakMcap = Math.max(S.peakMcap || 0, S.mcap);
}
function quarter() {
  const base = S.qtrBase || 1,
    g = mrr() / base - 1,
    beat = g >= S.guide;
  const value = Worth.lift(mcapNow(), shareBooks());
  const sting = Turf.sting(S.turf);
  const move = Guide.resultsMove(g, S.guide) + value + sting;
  S.px = Math.max(1, Math.round(S.px * (1 + move) * 100) / 100);
  S.pxHist.push(S.px);
  S.mcap = mcapNow();
  S.peakMcap = Math.max(S.peakMcap || 0, S.mcap);
  S.qn = (S.qn || 0) + 1;
  if (beat) {
    S.beats = (S.beats || 0) + 1;
    stat('beat');
    S.hype = clamp(S.hype + 5);
  } else {
    S.beats = 0;
    S.hype = clamp(S.hype - 6);
    mood(-3, 'A quarter below what was promised');
  }
  S.weak = S.px < S.ipoPx * WEAK_AT ? (S.weak || 0) + 1 : 0;
  S.qtrBase = mrr();
  S.qtrAt = S.clock + 360;
  log(
    `Q${S.qn} results: revenue ${g >= 0 ? 'up' : 'down'} ${Math.abs(Math.round(g * 100))}% vs ${Math.round(S.guide * 100)}% guidance. ${beat ? 'Beat.' : 'Miss.'} Stock ${move >= 0 ? '+' : ''}${Math.round(move * 100)}%.${value ? ' Buyers stepped in: the shares cost less than the cash and profits behind them.' : ''}`,
    beat ? 'good' : 'bad',
  );
  if (S.weak >= 2 && (S.own < 26 || (S.boardSeats || 0) >= 3)) {
    S.mcap = mcapNow();
    S.legacy = legacy();
    return end('ousted');
  }
  if (S.weak === 1 && (S.own < 26 || (S.boardSeats || 0) >= 3)) boardChance();
  afterQuarter(beat);
  setM({ k: 'qtr', g, beat, move, value, sting, guide: S.guide, warn: S.weak >= 1, rating: S.rating });
  snd(beat ? 'win' : 'bad');
}
function setGuide(i: any) {
  const day = Guide.DAY[i];
  S.guide = Guide.PROMISES[i];
  S.hype = clamp(S.hype + day.hype);
  if (day.px) {
    S.px = Math.max(1, Math.round(S.px * (1 + day.px) * 100) / 100);
    S.pxHist.push(S.px);
    S.mcap = mcapNow();
  }
  log(
    `New guidance: ${Math.round(S.guide * 100)}% revenue growth next quarter.${day.px ? ` The share price ${day.px > 0 ? 'rose' : 'fell'} ${Math.abs(Math.round(day.px * 100))}% on it.` : ''}`,
  );
  setM(null);
}
/** Months until the next buyback may start. */
export const buybackIn = () => Math.max(0, (S?.buyAt ?? 0) - (S?.mi || 0));
function buyback() {
  if (buybackIn())
    return no(
      `The last buyback is still being absorbed. The next one can start in ${buybackIn()} month${buybackIn() === 1 ? '' : 's'}.`,
    );
  const c = Math.round(S.cash * 0.1);
  if (c < 1e6) return toast('Not enough cash for a buyback');
  S.cash -= OUT(c, 'buyback', 'Share buyback');
  S.buyAt = (S.mi || 0) + Guide.BUYBACK_EVERY;
  const old = S.shares;
  S.shares = Math.max(SHARES * 0.5, old - Math.floor(c / S.px));
  S.own = Math.min(99, Math.round(((S.own * old) / S.shares) * 10) / 10);
  S.px = Math.round(S.px * 1.03 * 100) / 100;
  S.mcap = mcapNow();
  log(`Bought back shares worth ${money(c)}. The stock ticks up.`, 'good');
  toast('Buyback done');
  snd('coin');
}
function takeTerm(p: any, at: Road.Price = 1) {
  const g = M.g,
    v = g.ipo ? Math.round(M.val * Road.PRICES[at].at) : M.val,
    book = Road.orders(g.ipo ? ipoBook(M.conf).cov : 1, M.heard || []),
    cov = g.ipo ? (book.length ? Road.came(book, at) : ipoBook(M.conf).cov * Road.PRICES[at].keep) : 1;
  /* listing day can go wrong: in a weak market or with losses, the book doesn't fill and the IPO is pulled */
  if (g.ipo && S.clim) {
    const bk = ipoBook(M.conf);
    if (cov < 1) {
      const fee = Math.max(500000, Math.round(arr() * 0.025));
      S.cash -= OUT(fee, 'legal', 'IPO pulled: bankers and listing costs');
      S.pcd = S.clock + 2160;
      S.ipoPulled = (S.ipoPulled || 0) + 1;
      S.ipoPulledAt = S.mi || 0;
      setM(null);
      S.hype = clamp(S.hype - 15);
      mood(-10, 'The listing called off');
      log(
        `IPO pulled: on the day there were orders for only ${cov.toFixed(2)} times the shares${bk.cov >= 1 ? `. ${book.some((y) => y.said) ? 'Some who had said yes never signed' : 'At that price some of them stayed away'}` : bk.why.length ? ', because ' + bk.why.slice(0, 2).join(' and ') : ''}. ${money(fee)} in fees gone, and the bankers want 18 months before trying again.`,
        'bad',
      );
      toast('IPO pulled: not enough demand');
      return;
    }
  }
  pitchClosed(M.vows);
  if (g.ipo) {
    S.cash += IN(Math.round((v * p) / 100), 'fund', 'IPO: new shares sold');
    S.fin.cur.raised += Math.round((v * p) / 100);
    if (S.cap) {
      dilute(p / 100);
      S.cap.forEach((x: any) => {
        if (x.kind === 'inv') x.liq = 0;
      });
      S.cap.push({ n: 'Public shareholders', p, kind: 'public' });
      syncOwn();
    } else S.own = Math.round(S.own * (1 - p / 100) * 10) / 10;
    /* the first day follows from how many were left wanting shares; only the last few points are the market's own */
    S.pop = Road.firstDay(cov, dice('listing') * 2 - 1);
    S.hype = clamp(S.hype + Math.round(S.pop / 5));
    if (S.pop < 0) mood(-6, 'A weak first day on the market');
    log(
      `On the day there were orders for ${cov.toFixed(1)} times the shares on offer, at ${Road.PRICES[at].n.toLowerCase()}.`,
      'good',
    );
    S.mcap = Math.round(v * (1 + S.pop / 100));
    S.goal++;
    return goPublic();
  }
  const raise = Math.round((v * p) / (100 - p));
  S.cash += IN(raise, 'fund', 'Equity raised');
  S.fin.cur.raised += raise;
  S.own = Math.round(S.own * (1 - p / 100) * 10) / 10;
  S.goal++;
  S.lastRaise = S.mi || 0;
  if (S.firstRaiseAt == null) S.firstRaiseAt = S.mi || 0;
  S.lastRaiseAmt = raise;
  S.hype = clamp(S.hype + 10);
  S.val = v;
  log(`${g.n} closed: raised ${money(raise)} at a ${money(v)} valuation. You own ${S.own}%.`, 'good');
  if (v >= UNICORN && !S.uni) {
    S.uni = 1;
    log(`${S.co} is a unicorn!`, 'good');
  }
  roundPage(g.n);
  stat('round');
  news('round', `${S.co} (${sec().name}, ${S.city}) raised ${money(raise)} in a ${g.n}`);
  if (v >= UNICORN && S.uni === 1) {
    S.uni = 2;
    news('unicorn', `${S.co} from ${S.city} is now a unicorn`);
  }
  cameo('raise');
  setM({ k: 'goal', g, raise, v });
  snd('win');
  save();
  render();
  confetti(0, 0, 160);
}
/* ---------- fundraising: a real journey ---------- */
/* --- Investors and partner meetings --- */
import * as Partners from './partners.ts';
import { SMALL_BOARD_MULTIPLE, exitReview, recovery } from './exit-review.ts';
import { WEAK_AT } from './second-chance.ts';
import { boardChance, chanceTaken, teamChance } from './systems/second-chance.ts';
const INV = [
  {
    id: 'kaveri',
    n: 'Kaveri Angels',
    t: 'angel',
    r: [0],
    likes: 'team',
    d: 'An angel network of ex-founders. Small cheques, quick decisions, no board seat.',
  },
  {
    id: 'deccan',
    n: 'Deccan Seed Fund',
    t: 'vc',
    r: [0, 1],
    likes: 'traction',
    d: 'A seed fund that wants proof customers keep coming back.',
  },
  {
    id: 'sisfs',
    n: 'Startup India Seed Fund (via an incubator)',
    t: 'govt',
    r: [0],
    likes: 'market',
    need: 'dpiit',
    d: 'Government scheme for DPIIT-recognised startups, routed through incubators. Money comes as a convertible debenture: no valuation fight, no board seat, but slow.',
  },
  {
    id: 'neel',
    n: 'Neelgiri Capital',
    t: 'vc',
    r: [0, 1, 2],
    likes: 'traction',
    d: "Rohan's fund. Data-driven, tough on burn.",
  },
  {
    id: 'banyan',
    n: 'Peepal Chowk Ventures',
    t: 'vc',
    r: [1, 2],
    likes: 'market',
    d: 'Big-vision investors who love large markets.',
  },
  {
    id: 'monsoon',
    n: 'First Rain Partners',
    t: 'vc',
    r: [1, 2, 3],
    likes: 'team',
    d: 'Backs founders more than ideas.',
  },
  {
    id: 'bharat',
    n: 'Bharat Growth AIF',
    t: 'aif',
    r: [1, 2],
    likes: 'traction',
    d: "A SEBI-registered AIF that also manages money from SIDBI's Fund of Funds for Startups.",
  },
  {
    id: 'pacific',
    n: 'Farshore Ridge Capital (Singapore)',
    t: 'foreign',
    r: [1, 2, 3],
    likes: 'market',
    foreign: 1,
    d: 'Foreign money: bigger cheques, plus FEMA paperwork.',
  },
  {
    id: 'harbor',
    n: 'Harbor Lane Growth (US)',
    t: 'foreign',
    r: [2, 3],
    likes: 'traction',
    foreign: 1,
    d: 'A US growth fund. Wants a clear path to an IPO.',
  },
  {
    id: 'saffron',
    n: 'Saffron Crossover Fund',
    t: 'vc',
    r: [3],
    likes: 'traction',
    d: 'Invests late, right before IPOs.',
  },
  {
    id: 'indus',
    n: 'Indus Family Office',
    t: 'angel',
    r: [2, 3],
    likes: 'team',
    d: "A business family's investment office. Patient, well connected.",
  },
];
const LEADS = [
  ['traction', 'Lead with traction', 'Growth chart, retention and revenue on slide 2.'],
  ['market', 'Lead with the market', 'How big this gets in India, and why now.'],
  ['team', 'Lead with the team', 'Why you and your team are the ones who win.'],
];
const INVTYPE = { angel: 'Angels', vc: 'Indian VC', govt: 'Government', aif: 'AIF', foreign: 'Foreign VC' };
const INVD = (id: any) =>
  INV.find((x) => x.id === id) || Partners.fund(id, INV) || { n: id, t: 'vc', likes: 'traction' };
const invN = (id: any) => INVD(id).n;
export const lastM = () => S.fin.months[S.fin.months.length - 1];
/* Net burn divided by net new ARR, last month. Lower is better; above 2 worries investors. */
function burnMult() {
  const r = lastM();
  if (!r || r.net >= 0) return r ? 0 : null;
  const h = S.hist,
    d = h.length > 1 ? h[h.length - 1] - h[h.length - 2] : 0;
  if (d <= 0) return 9.9;
  return Math.min(9.9, Math.round((-r.net / (d * 12)) * 10) / 10);
}
function capInit() {
  if (S.cap) return;
  S.cap = [{ n: 'You', p: S.own, kind: 'founder' }];
  if (S.own < 100)
    S.cap.push({
      n: S.flags && S.flags.priya === 'cofounder' ? 'Priya and early backers' : 'Early backers',
      p: Math.round((100 - S.own) * 100) / 100,
      kind: 'common',
    });
}
function syncOwn() {
  if (!S.cap) return;
  const me = S.cap.find((x: any) => x.kind === 'founder');
  S.own = Math.round(me!.p * 10) / 10;
}
function dilute(f: any) {
  S.cap!.forEach((x: any) => (x.p = x.p * (1 - f)));
}
import { investorReview, termPressure, promiseTarget, reviewTarget } from './investor-review.ts';

function fitScore(x: any) {
  const inv = INVD(x.id),
    g = mom() || 0,
    bm = burnMult();
  let s =
    36 +
    (S.fr.lead === inv.likes ? 18 : 0) +
    /* how strong the story really is counts with every investor, not only the ones who care about it */
    (S.fr.story || 0) +
    Math.max(-15, Math.min(25, g * 100)) +
    S.hype / 5 +
    (S.boardConf || 0) / 2 -
    crowd() * 10 +
    (x.warm ? 15 : 0) +
    (moneyLead() ? 5 : 0) +
    (perk(8) ? 6 : 0) +
    (x.bonus || 0);
  if (bm != null) s -= Math.max(0, Math.min(15, (bm - 2) * 5));
  /* investors check unit economics, not just growth */
  if (S.phase === 'hq') {
    const e = econ();
    if (e.ltvcac > 0) s += e.ltvcac < 1 ? -15 : e.ltvcac < 2 ? -6 : e.ltvcac >= 3 ? 6 : 0;
    if (e.churn > 8) s -= 8;
    if (mVal() < 0.9) s -= 6;
    if (S.ap > 0) s -= 25;
  }
  return s + Track.record(S).score;
}
/* months until investors will look at another round; 0 when the door is open. The header and the raise button both ask this. */
const raiseWait = () => (S.clim && S.lastRoundAt != null && !S.fr ? Math.max(0, 9 - ((S.mi || 0) - S.lastRoundAt)) : 0);
function raiseStart() {
  const g = GOALS[S.goal];
  if (!g) return;
  if (S.fr) return;
  const w = raiseWait();
  if (w) {
    return toast(
      `Investors want to see what you did with the last round first. Come back in about ${w} month${w === 1 ? '' : 's'}.`,
    );
  }
  if (mrr() < goalAt(g)) return toast(`Investors want ${money(goalAt(g) * 12)} ARR first`);
  if (S.clock < (S.pcd || 0)) return toast('Investors are not taking your calls yet');
  {
    const n2 = missingFor(['post']).filter((id: any) => id === 'post' || id === 'gst' || isDue(RG(id)));
    if (n2.length) {
      setM({ k: 'dd', need: n2, g });
      return;
    }
  }
  if (S.llp) {
    if (S.cash < 150000) return toast('Converting your LLP to a Pvt Ltd costs ₹1.5L');
    S.cash -= OUT(150000, 'legal', 'LLP converted to a private limited company');
    S.llp = 0;
    log('Converted the LLP to a Pvt Ltd for ₹1.5L so investors can come in.');
  }
  setM({ k: 'deck', g: S.goal });
}
/** What the deck can lead with today, written from the company (rules in deck-lead.ts). */
export function deckInfo(): Lead[] {
  const T = <X>(f: () => X, d: X): X => {
    try {
      const v = f();
      return v == null || Number.isNaN(v as any) ? d : v;
    } catch (e) {
      return d;
    }
  };
  const care = { traction: 0, market: 0, team: 0 };
  for (const x of INV)
    if (x.r.includes(S.goal) && (!x.need || done(x.need)) && x.likes in care) care[x.likes as keyof typeof care]++;
  const last = (S.fin?.months || []).slice(-1)[0];
  return deckLeads({
    co: S.co,
    sector: lcN(sec().name),
    users: U(),
    growth: T(() => mom(), 0) || 0,
    profit: last ? opNet(last) : 0,
    churn: T(() => econ().churn, 0),
    months: S.mi || 0,
    peopleStay: '',
    tail: S.clim?.tw || 1,
    rival: S.rival?.n ? { n: S.rival.n, str: S.rival.str || 0 } : null,
    cities: (S.cities || []).length,
    heads: T(() => heads(), 0),
    cof: S.cofLeft ? '' : S.flags?.priya === 'cofounder' ? T(() => String(nameOf('priya')), '').split(' ')[0] : '',
    word: T(() => hv('promise'), 0.5),
    morale: S.morale,
    origin: T(() => ORG().d, 'Nobody else would have started this one.'),
    care,
    money,
  });
}
function raiseDeck__(i: any) {
  const story = deckInfo()[i];
  const r = S.goal;
  capInit();
  const pool = INV.filter((x) => x.r.includes(r) && (!x.need || done(x.need)));
  const pick = [...pool].sort(() => rng() - 0.5).slice(0, Math.min(6, pool.length));
  const slots = pick.map((x) => x.id);
  const ids = PK ? slots : Partners.shortlist(S, slots, hash);
  if (!PK) {
    S.firstShortlist ??= ids;
    S.previousShortlist = S.lastShortlist || [];
    S.lastShortlist = ids;
  }
  S.fr = {
    g: r,
    lead: LEADS[i][0],
    story: story?.s || 0,
    slide: story?.l || LEADS[i][1],
    intros: 1 + Math.floor(S.hype / 35) + (S.flags.meera === 'investor' ? 1 : 0) + (moneyLead() ? 1 : 0),
    inv: ids.map((id) => ({ id, st: 'new', at: 0, warm: 0 })),
    sheets: [],
    dd: null,
    start: S.clock,
  };
  log(`Started raising your ${GOALS[r].n}. ${story?.l || LEADS[i][1]}: that is slide two.`, 'good');
  setM(null);
}
function reach(k: any, warm: any) {
  const f = S.fr,
    x = f && f.inv[k];
  if (!x || x.st !== 'new') return 'bad investor';
  if (warm) {
    if (f.intros <= 0) {
      toast('No warm intros left. Send a cold email, or build hype to earn more.');
      return 'none';
    }
    f.intros--;
  }
  x.st = 'asked';
  x.warm = warm ? 1 : 0;
  x.at = S.clock + (warm ? 15 : 30) + rnd(20);
  log(`${warm ? 'Warm intro to' : 'Cold email to'} ${invN(x.id)}.`);
}
import { growthBenchmark } from '../engine2/brain/benchmark.ts';
function partnerPitch__(x: any) {
  x.pitched = 1;
  const partner = PK ? null : Partners.brief(S, x.id);
  const inv = INVD(x.id),
    asked = S.fr.askedQ || [],
    gen = [...QS, ...(LOC() ? LOC().qs : [])].filter(indOK),
    genF = gen.filter((q: any) => !asked.includes(q.k)),
    /* the first meeting of a round is the long one; the others have read its notes */
    later = S.fr.inv.filter((y: any) => y.pitched).length > 1,
    qs = ownQs(
      (genF.length >= 3 ? genF : gen).sort(() => rng() - 0.5).slice(0, 3),
      partner?.focus,
      inv.n,
      later ? 2 : 3,
    );
  if (partner) for (const q of qs) if (q.k === 'own_use') q.q = Partners.spendingQuestion(partner, S, money);
  S.fr.askedQ = [...asked, ...qs.map((q: any) => String(q.k).replace(/^own_/, ''))].slice(-40);
  const hr = habitRep();
  const benchmark = growthBenchmark(S, usd(1000000));
  if (benchmark) {
    hr.d += benchmark.d;
    hr.notes.push(benchmark.note);
  }
  return {
    k: 'pitch',
    g: GOALS[S.fr.g],
    qs,
    step: 0,
    inv: x.id,
    ...(partner ? { partner } : {}),
    conf: Math.round(
      28 +
        clim().cf +
        S.hype / 5 +
        Math.min(12, S.trophies / 25) +
        (done('dpiit') ? 6 : 0) +
        (cityP().pitch || 0) +
        (perk(8) ? 6 : 0) +
        (x.bonus || 0) / 2 +
        (partner?.points || 0) +
        (later ? 5 : 0) +
        (S.fr.lead === inv.likes ? 8 : 0) +
        hr.d,
    ),
    notes: [`Partner meeting at ${inv.n}`, ...hr.notes],
  };
}
function makeSheet__(id: any, conf: any) {
  const inv: any = INVD(id),
    g = GOALS[S.fr.g],
    comp = S.fr.sheets.length;
  if (inv.t === 'govt') {
    const amt = Math.min(5000000, Math.max(1000000, Math.round(arr() * 0.4)));
    return {
      id,
      govt: 1,
      pre: 0,
      amt,
      inst: 'Convertible debenture',
      liq: 0,
      part: 0,
      ratchet: 'none',
      board: 0,
      esop: 0,
      proRata: 0,
      foreign: 0,
    };
  }
  const evidence = podcastEvidence(S.latestEpisode, S.mi),
    history = Growth.commitment(S);
  const h = termPressure(conf, runwayM(), comp, S.fr.lead === inv.likes, S.ap > 0),
    pre = Math.round(
      arr() *
        rMult(g) *
        (0.55 + conf / 100) *
        finM() *
        (1 - (history?.cut || 0) / 100) *
        (evidence ? 1 + evidence.pct / 100 : 1) *
        (1 + (S.boardConf || 0) / 200) *
        (1 + comp * 0.08) *
        (1.15 - h * 0.2),
    ),
    dil = inv.t === 'angel' && S.fr.g === 0 ? 0.04 + h * 0.05 : 0.12 + h * 0.12;
  return {
    id,
    pre,
    ...(history ? { commitment: history.note } : {}),
    ...(evidence ? { episode: evidence.note } : {}),
    amt: Math.round((pre * dil) / (1 - dil)),
    inst: inv.t === 'angel' && S.fr.g === 0 ? 'iSAFE note (issued as CCPS)' : 'CCPS',
    liq: h > 0.85 ? 2 : 1,
    part: h > 0.6 ? 1 : 0,
    ratchet: h > 0.72 ? 'full' : 'broad',
    board: inv.t === 'angel' ? 0 : 1,
    esop: h > 0.7 ? 15 : h < 0.35 ? 5 : 10,
    proRata: inv.t === 'angel' ? 0 : 1,
    foreign: inv.foreign ? 1 : 0,
    countered: 0,
  };
}
function partnerDone() {
  const x = S.fr.inv.find((y: any) => y.id === M.inv),
    n = invN(M.inv);
  {
    const mem = (S.imem && S.imem[M.inv]) || 0;
    if (mem) {
      M.conf = clamp(M.conf + mem);
      M.notes && M.notes.push(`${mem > 0 ? '+' : ''}${mem} because ${n} remembers how you treated them`);
    }
  }
  if (M.conf < 35) {
    x.st = 'pass';
    x.why = Partners.feedback(M.partner, M.conf) || 'Partners passed after the meeting';
    log(`${n}'s partners passed.`, 'bad');
    setM({
      k: 'evout',
      r: { t: `${n} passed. ${x.why} Keep the other conversations going.`, fx: {} },
    });
    return;
  }
  x.st = 'sheet';
  const sh: any = makeSheet(x.id, M.conf);
  if (M.vows?.length) sh.vows = M.vows;
  if (M.cut && sh.pre) {
    sh.pre = Math.round(sh.pre * (1 - M.cut / 100));
    sh.amt = Math.round(sh.amt * (1 - M.cut / 100));
  }
  if (M.partner) x.met = M.partner;
  sh.mi = S.mi || 0;
  sh.arr = arr();
  S.fr.sheets.push(sh);
  log(`${n} sent a term sheet.`, 'good');
  snd('win');
  setM({
    k: 'evout',
    r: {
      t: sh.govt
        ? `${n} approved ${money(sh.amt)} as a convertible debenture. Open your fundraise to review it.`
        : `${n} sent a term sheet: ${money(sh.pre)} pre-money for ${money(sh.amt)}. ${sh.episode || 'Read the terms before you sign.'}`,
      fx: {},
      raise: 1,
    },
  });
}
/** The last month an offer can be signed in. */
export const offerEnds = (sh: any) => Stale.lastMonth({ ...sh, mi: sh.mi ?? S.mi ?? 0 }) - 1;
/** Each month's close: open offers run out, and come down when sales have (stale-offers.ts). */
function staleOffers() {
  const f = S.fr;
  if (!f || f.dd || !f.sheets?.length) return;
  const r = Stale.month(f.sheets, S.mi || 0, arr());
  f.sheets = r.keep;
  for (const x of r.news) {
    const n = invN(x.id);
    if (x.k === 'gone') {
      const inv = f.inv.find((y: any) => y.id === x.id);
      if (inv) {
        inv.st = 'pass';
        inv.why = 'Their offer ran out';
      }
      log(`${n}'s term sheet ran out. You did not sign it in time.`, 'bad');
      toast(`${n}'s offer ran out`);
    } else if (x.k === 'cut') {
      log(`${n} cut their offer by ${x.pct}%: sales are lower than when they met you.`, 'bad');
      toast(`${n} cut their offer by ${x.pct}%`);
    } else {
      log(`${n}'s term sheet runs out at the end of this month.`);
      toast(`${n}'s offer runs out this month`);
    }
  }
}
function counter(k: any, v: any) {
  const f = S.fr,
    sh = f && f.sheets[k];
  if (!sh || sh.countered || sh.govt) return 'bad';
  const terms = dealOutlook(sh.id),
    result = counterResult(terms, v === 0);
  sh.countered = 1;
  const n = invN(sh.id);
  if (result === 'accept') {
    if (v === 0) {
      sh.pre = Math.round(sh.pre * 1.12);
      sh.amt = Math.round(sh.amt * 1.12);
      log(`${n} agreed to a 12% higher valuation.`, 'good');
      toast(`${n} raised their offer`);
    } else {
      sh.liq = 1;
      sh.part = 0;
      sh.ratchet = 'broad';
      sh.esop = Math.max(5, (sh.esop || 5) - 5);
      log(`${n} agreed to cleaner terms.`, 'good');
      toast(`${n} agreed to cleaner terms`);
    }
    snd('ok');
  } else if (result === 'walk') {
    f.sheets.splice(k, 1);
    const x = f.inv.find((y: any) => y.id === sh.id);
    if (x) {
      x.st = 'pass';
      x.why = 'Walked away after your counter';
    }
    log(`${n} walked away after your counter.`, 'bad');
    toast(`${n} walked away`);
    snd('bad');
  } else {
    toast(`${n} held firm`);
  }
}
function signSheet(k: any) {
  const f = S.fr,
    sh = f && f.sheets[k];
  if (!sh || f.dd) return 'bad';
  {
    const x = f.inv.find((y: any) => y.id === sh.id);
    if (x && x.st === 'pass') {
      f.sheets.splice(k, 1);
      return toast(`${invN(sh.id)} has pulled out. Their term sheet is gone.`);
    }
  }
  if (S.clim) {
    const mm = (S.imem = S.imem || {});
    f.sheets.forEach((o: any) => {
      if (o !== sh) mm[o.id] = (mm[o.id] || 0) - 8;
    });
  }
  bidPrice(sh);
  delete f.bid;
  f.dd = { sheet: sh, at: S.clock + 45 * PACE(), len: 45 * PACE() };
  if (sh.foreign) {
    const c = 150000;
    S.cash -= OUT(c, 'legal', 'Foreign investment paperwork');
    log(
      PK
        ? `Foreign investment paperwork: a valuation report and the filings for money from abroad (−${money(c)}).`
        : `Foreign investment paperwork: a valuation report under FEMA pricing rules (−${money(c)}). After allotting shares, Form FC-GPR goes to the RBI on the FIRMS portal within 30 days.`,
    );
  }
  log(`Signed the term sheet with ${invN(sh.id)}. Due diligence has started.`, 'good');
  setM({
    k: 'evout',
    r: {
      t: `Due diligence has started with ${invN(sh.id)}. Their lawyers are checking your contracts, filings and cap table${sh.foreign ? ', and the FEMA paperwork for foreign money' : ''}. It takes a little while.`,
      fx: {},
    },
  });
}
/* ---------- bootstrapping: a profitable company can pass a funding milestone without raising ----------
   Eligible when revenue has reached the next round's level, the last three months made an operating
   profit, and there is a year and a half of cash (or no burn at all). The stage advances, no shares
   are sold, no cash comes in. */
export function bootOK() {
  if (S.phase !== 'hq' || S.fr || S.listed) return null;
  const g = GOALS[S.goal];
  if (!g || g.ipo) return null;
  const m3 = ((S.fin && S.fin.months) || []).slice(-3);
  if (m3.length < 3 || !m3.every((x: any) => opNet(x) > 0)) return null;
  if (mrr() < goalAt(g)) return null;
  const nb = netBurn();
  if (nb > 0 && S.cash / nb < 18) return null;
  return g;
}
function bootstrap() {
  const g = bootOK();
  if (!g) return 'not now';
  S.goal++;
  S.boot = (S.boot || 0) + 1;
  recordPage('stage-' + S.goal, g.n + ' · self-funded', 'Customers paid for the next step. We kept our shares.');
  S.lastRoundAt = S.mi || 0;
  S.pcd = 0;
  S.hype = clamp(S.hype + 4);
  log(
    `You passed the ${g.n} milestone without raising. Profits pay for growth, and you still own ${S.own}% of ${S.co}.`,
    'good',
  );
  snd('ok');
  setM({
    k: 'evout',
    r: {
      t: `${g.n} level reached on your own profits. No investors, no dilution, no board seats. Growth may be slower than with a big round, but every decision stays yours.`,
      fx: {},
    },
    learn:
      'Many good companies never raise, or raise late. If customers pay for growth, outside money is a choice, not a need: take it only when it buys growth you could not get otherwise.',
  });
  save();
  render();
}
export function bootInfo(): any {
  if (!S || !S.clim) return null;
  const g = bootOK();
  return g ? { n: g.n, own: S.own } : null;
}
function closeRound__() {
  const f = S.fr,
    sh = f.dd.sheet,
    g = GOALS[f.g],
    n = invN(sh.id);
  if (!f.dd.checked) {
    f.dd.checked = 1;
    const checks = dealOutlook(sh.id);
    if (checks.failure >= 30) {
      f.sheets = f.sheets.filter((s: any) => s.id !== sh.id);
      /* by investor: after a save the sheet is a copy, so matching the object left it signable */ f.dd = null;
      const x = f.inv.find((y: any) => y.id === sh.id);
      if (x) {
        x.st = 'pass';
        x.why = 'Pulled out during due diligence';
      }
      apply({ morale: -6 });
      log(`${n} pulled out during due diligence.`, 'bad');
      snd('bad');
      setM({
        k: 'evout',
        r: {
          t: `${n} pulled out after signing: ${checks.checks ? 'the committee flagged ' + checks.checks : 'the investment committee declined'}.${f.sheets.length ? ' You still have another term sheet.' : ' Keep working the other investors.'}`,
          fx: { morale: -6 },
        },
      });
      return;
    }
  }
  S.lastRoundAt = S.mi || 0;
  if (S.firstRaiseAt == null) S.firstRaiseAt = S.mi || 0;
  pitchClosed(sh.vows);
  capInit();
  const amt = sh.amt;
  let down = false;
  if (sh.govt) S.cap!.push({ n, p: 0, kind: 'note', amt, inst: sh.inst });
  else {
    const prev = S.val || 0;
    if (prev && sh.pre < prev) {
      down = true; /* anti-dilution moves shares from founders and common holders to earlier investors, but never more
   than they own: a deep down round with a full ratchet used to push the founder below zero (-12% in sim seed 1080). They keep at least a tenth. */
      const rat = S.cap!.filter((x: any) => x.kind === 'inv' && x.ratchet !== 'none'),
        want = rat.map((x: any) => x.p * (prev / sh.pre - 1) * (x.ratchet === 'full' ? 1 : 0.35)),
        oth = S.cap!.filter((y: any) => y.kind === 'founder' || y.kind === 'common'),
        tot = oth.reduce((a: any, y: any) => a + y.p, 0),
        need = want.reduce((a: any, v: any) => a + v, 0),
        k = need > 0 ? Math.min(1, (tot * 0.9) / need) : 0;
      rat.forEach((x: any, i: number) => {
        const extra = want[i] * k,
          cur = oth.reduce((a: any, y: any) => a + y.p, 0);
        if (!(cur > 0)) return;
        x.p += extra;
        oth.forEach((y: any) => (y.p -= (extra * y.p) / cur));
      });
      log(
        `This was a down round: priced below the last round. Anti-dilution clauses moved shares from you to earlier investors.`,
        'bad',
      );
    }
    const pool = S.cap!.find((x: any) => x.kind === 'esop'),
      cur = pool ? pool.p : 0;
    if (sh.esop > cur) {
      const add = sh.esop - cur;
      dilute(add / 100);
      if (pool) pool.p += add;
      else S.cap!.push({ n: 'ESOP pool', p: add, kind: 'esop' });
    }
    const post = sh.pre + amt,
      np = (amt / post) * 100;
    dilute(np / 100);
    S.cap!.push({
      n,
      p: np,
      kind: 'inv',
      round: g.n,
      amt,
      liq: sh.liq,
      part: sh.part,
      ratchet: sh.ratchet,
      board: sh.board,
      inst: sh.inst,
      pre: sh.pre,
    });
    S.val = post;
    S.boardSeats = (S.boardSeats || 0) + sh.board;
  }
  S.cap!.forEach((x: any) => (x.p = Math.round(x.p * 100) / 100));
  syncOwn();
  S.cash += IN(amt, 'fund', 'Funding round closed');
  S.fin.cur.raised += amt;
  S.goal++;
  S.lastRaise = S.mi || 0;
  S.lastRaiseAmt = amt;
  S.hype = clamp(S.hype + 10);
  S.fr = null;
  S.pcd = 0;
  if (S.clim) {
    const mm = (S.imem = S.imem || {});
    mm[sh.id] = (mm[sh.id] || 0) + 10;
    // a promise still running is kept and judged on its own month, not replaced (lib/engine/promises.ts)
    if (S.promise) S.promiseQ = Promises.carry(S.promiseQ, S.promise);
    S.promise = {
      inv: sh.id,
      n,
      from: mrr(),
      need: Math.round(Math.max(mrr(), 1e5) * 2),
      at: (S.mi || 0) + 12,
      board: sh.board ? 1 : 0,
    };
  }
  log(
    `${g.n} closed with ${n}: raised ${money(amt)}${sh.govt ? ' as a convertible debenture' : ` at a ${money(S.val)} post-money valuation`}. You own ${S.own}%.`,
    'good',
  );
  if (S.val >= UNICORN && !S.uni) {
    S.uni = 1;
    log(`${S.co} is a unicorn!`, 'good');
  }
  roundPage(g.n);
  stat('round');
  news('round', `${S.co} (${sec().name}, ${S.city}) raised ${money(amt)} in a ${g.n}${down ? ' (down round)' : ''}`);
  if (S.val >= UNICORN && S.uni === 1) {
    S.uni = 2;
    news('unicorn', `${S.co} from ${S.city} is now a unicorn`);
  }
  setM({ k: 'goal', g, raise: amt, v: S.val, inv: n, down, govt: !!sh.govt });
  snd('win');
  confetti(0, 0, 160);
}
function tickRaise__() {
  const f = S.fr;
  if (!f) return;
  frClean();
  if (!M) bidTick();
  if (M) return; /* the game clock, which browser and server both run, clears sheets of investors who left */
  if (f.dd) {
    if (S.clock >= f.dd.at) closeRound();
    return;
  }
  for (const x of f.inv) {
    if (M) return;
    if (x.st === 'partner') {
      setM(partnerPitch(x));
      return;
    }
    if ((x.st === 'asked' || x.st === 'meeting') && S.clock >= x.at) {
      const inv = INVD(x.id),
        s = fitScore(x);
      const evidence = investorReview(S.fr.lead === inv.likes, s, S.accts || [], econ().churn, S.users);
      if (x.st === 'asked') {
        if (evidence.meeting) {
          x.st = 'meeting';
          x.at = S.clock + (x.warm ? 25 : 40);
          log(`${inv.n} took a first meeting.`, 'good');
          toast(`${inv.n} wants a meeting`);
        } else {
          x.st = 'pass';
          x.why = evidence.reason;
          log(`${inv.n}: ${x.why.toLowerCase()}.`);
        }
      } else if (!x.calls && !S.fr.callsN && evidence.references) {
        x.calls = 1;
        S.fr.callsN = 1;
        x.at = S.clock + 8;
        setM({
          k: 'event',
          e: {
            title: `${inv.n} wants customer calls`,
            text: 'Before their partner meeting, an associate wants to speak to five of your customers this week.',
            c: [
              {
                l: 'Arrange the calls ourselves',
                fx: { morale: -2 },
                fr: { id: x.id, d: evidence.curated },
                t:
                  evidence.curated > 0
                    ? 'Your references describe why they stayed. The team spent the week arranging calls.'
                    : 'Even the customers you chose flagged recurring problems.',
              },
              {
                l: 'Let the associate choose the five',
                fx: {},
                fr: { id: x.id, d: evidence.open },
                t: evidence.feedback,
              },
              {
                l: 'Send anonymised retention figures',
                fx: {},
                fr: { id: x.id, d: evidence.summary },
                t: evidence.summary > 0 ? 'Retention held up.' : 'The figures raised doubts about repeat use.',
              },
            ],
          },
        });
        return;
      } else if (evidence.partner) {
        x.st = 'partner';
        setM(partnerPitch(x));
        return;
      } else {
        x.st = 'pass';
        x.why = evidence.reason;
        log(`${inv.n} passed. ${x.why}`, 'bad');
      }
    }
  }
  if (!f.sheets.length && !f.inv.some((x: any) => ['new', 'asked', 'meeting', 'partner'].includes(x.st))) {
    S.fr = null;
    S.pcd = S.clock + 90;
    log(`The ${GOALS[f.g].n} did not come together this time.`, 'bad');
    setM({
      k: 'evout',
      r: {
        t: 'Every investor passed on this round. Grow for a few minutes, then raise again. Tip: lead your deck with what each investor cares about, and spend your warm intros on the best fits.',
        fx: {},
      },
    });
  }
}
/* What the founder actually takes home in a sale, after investors' liquidation preferences. */
function payout(sale: any) {
  if (!S.cap) return Math.round((sale * S.own) / 100);
  let rem = sale;
  const inv = S.cap
      .filter((x: any) => x.kind === 'inv')
      .slice()
      .reverse(),
    me = S.cap.find((x: any) => x.kind === 'founder');
  const participating = new Set<any>();
  inv.forEach((x: any) => {
    const pref = x.amt * x.liq;
    if (x.part) {
      const t = Math.min(rem, pref);
      rem -= t;
      participating.add(x);
    } else if (pref > (sale * x.p) / 100) {
      rem -= Math.min(rem, pref);
    } else participating.add(x);
  });
  const share =
    S.cap
      .filter((x: any) => (x.kind !== 'inv' && x.kind !== 'note') || participating.has(x))
      .reduce((a: any, x: any) => a + x.p, 0) || 100;
  return Math.max(0, Math.round((rem * me!.p) / share));
}
/* ---------- finance levers ---------- */
const lev = () => S.lev || (S.lev = { price: 1, disc: 0, budget: 0, mix: [40, 30, 30] });
const priceMul = () => lev().price * (1 - lev().disc / 100);
const growthMul = () => Math.pow(1 / lev().price, 1.6) * (1 + (lev().disc / 100) * 1.4) * macroMul() * climDm();
const CHEFF: any = { tech: [1.15, 0.9, 0.7], goods: [0.9, 1.15, 1.05] };
const chEff = () => {
  const m = lev().mix,
    e = CHEFF[sec().grp] || CHEFF.tech,
    t = m[0] + m[1] + m[2] || 1;
  return (m[0] * e[0] + m[1] * e[1] + m[2] * e[2]) / t;
};
const cacV = () =>
  Math.round((sec().vpu * 2.2 * cityMul('ops') * (1 + crowd() * 0.6) * (1 + UB() / 250000)) / chEff() / RCH());
/* ---------- the market (rules in market.ts) ---------- */
/* founders answer customers themselves until the team takes over: about 1,500 customers each */
/* a co-founder who has left does none of it; one who is here carries more or less than a founder's worth with how
   things stand between you (cofounder-bond.ts) */
const cofHere = () => !!(S.flags && S.flags.priya === 'cofounder' && !S.cofLeft);
const cofPerson = () => (S.ppl || []).find((p: any) => p.role === 'cofounder' && !p.gone);
const fndrs = () => 1 + (cofHere() ? Bond.weight(cofPerson()?.trust ?? 60) : 0);
const supCov = () =>
  Math.min(
    1,
    (st('sup') * 4000 * rw('sup') +
      sum('hub') * 2500 * bw('hub') +
      (S.clim ? fndrs() * 1500 : 0) +
      (S.aiSup || 0) +
      6000 * Tower.worth(S.tower, 'care') +
      (S.supportShift?.until > S.mi ? S.supportShift.extra : 0) +
      (deployed('sup') ? 4000 * CH.aiQuality(S.sector, baseOf(S.sector), sec().grp, 'sup') : 0)) /
      Math.max(1, UB()),
  );
const mQual = () =>
  MK.quality({
    builders: st('eng') * rw('eng') + st('pm') * rw('pm') + 0.5 * st('des') * rw('des') + (S.clim ? fndrs() : 0),
    labs: sum('lab') * bw('lab') + sum('ai') * bw('ai') + 1.5 * Tower.worth(S.tower, 'lab'),
    supportCover: supCov(),
    morale: S.morale,
    users: UB(),
  }) *
  aimWorth('quality') *
  bigWorth('quality');
/* what sets where morale and hype settle (pulse.ts) */
const workplaceNow = (): Pulse.Workplace => ({
  people: heads() + staffN(),
  cafes: sum('cafe'),
  gyms: sum('gym'),
  hr: st('hr'),
  support: supCov(),
  school: Tower.worth(S.tower, 'school'),
});
export const hypeEarned = () => Pulse.hypeEarned(mQual());
/** For the screens: where morale and hype are heading, and why. */
export function pulseInfo() {
  if (!S || S.phase !== 'hq') return null;
  const w = workplaceNow(),
    rest = Pulse.moraleRest(w),
    earned = hypeEarned();
  return { morale: S.morale, rest, why: Pulse.moraleWhy(w), hype: S.hype, earned, over: Math.max(0, S.hype - earned) };
}
const mVal = () => MK.value(mQual(), lev().price, lev().disc);
const rivalS = () =>
  S.rival || {
    n: '',
    price: 1,
    str: Math.round(Math.min(0.9, (0.25 + 0.3 * crowd()) * ((S.clim && S.clim.rv) || 1)) * 100) / 100,
    q: 0.9,
  };
const mShare = () => MK.rivalShare(mVal(), rivalS());
const mDist = () => MK.distress(S.ap || 0, Math.max(1, payroll() + opsCost()), S.apM || 0);
const churnM = () => {
  if (S.phase !== 'hq') return S.morale < 30 ? 0.06 : 0.025;
  return (
    MK.churn({
      arch: ARCH(),
      value: mVal(),
      supportCover: supCov(),
      morale: S.morale,
      share: mShare(),
      distress: mDist().level,
    }) *
    Pulse.letDown(S.hype, hypeEarned()) *
    formKeep() *
    segChurn() *
    // a problem the founder has left weighs on retention every month (lib/engine/fortnight-lasting.ts)
    fortnightChurn() *
    aimWorth('churn') *
    bigWorth('churn') *
    pactWorth('churn') *
    prioWorth('churn')
  );
};
/* Customer groups: your price and quality decide who you win. Budget customers leave when someone is
   cheaper; premium ones stay while quality is high; business customers (B2B) sign contracts and leave
   slowly, if you can support them. New games only. */
function segMix() {
  const pe = lev().price * (1 - lev().disc / 100),
    q = mQual(),
    b2b = ARCH() === 'software',
    sup = supCov();
  let bud = clamp(0.3 + (1 - pe) * 0.9 - (q - 1) * 0.3, 0.05, 0.8),
    pre = clamp(0.15 + (q - 1) * 0.6 + (pe - 1) * 0.4, 0.03, 0.6),
    ent = b2b ? clamp(0.08 + 0.04 * st('sales') + 0.06 * Math.min(1, sup) + (q - 1) * 0.2, 0.02, 0.5) : 0;
  let main = Math.max(0.05, 1 - bud - pre - ent);
  const t = bud + pre + ent + main;
  return { budget: bud / t, main: main / t, premium: pre / t, business: ent / t };
}
const segChurn = () => {
  if (!S.clim || S.phase !== 'hq') return 1;
  const m = segMix(),
    r = S.rival,
    cheaper = r && r.price < lev().price * (1 - lev().disc / 100) - 0.05 ? 1.35 : 1,
    qok = mQual() >= 1 ? 0.8 : 1.1,
    sup = supCov() >= 0.8 ? 0.5 : 0.9;
  return (m.budget * 1.35 * cheaper + m.main + m.premium * 0.75 * qok + m.business * sup) * opsChurn();
};
function econ() {
  const u = Math.max(1, S.users),
    arpu = mrr() / u,
    vp = 0.1 * cityMul('ops'),
    margin = arpu * (1 - vp),
    ch = churnM(),
    cac = cacV();
  return {
    arpu: Math.round(arpu),
    margin: Math.round(margin),
    churn: Math.round(ch * 1000) / 10,
    cac,
    ltv: Math.round(margin / Math.max(0.005, ch)),
    ltvcac: Math.round((margin / Math.max(0.005, ch) / cac) * 10) / 10,
    payback: Math.round((cac / Math.max(1, margin)) * 10) / 10,
    bm: burnMult(),
    mktUsers: Math.round(lev().budget / cac),
    ps: Math.round(PS() * 10) / 10,
    up: Math.round((CAMP() ? UP() : 1) * 100) / 100,
    reach: Math.round(RCH() * 10) / 10,
    list: Math.round(sec().vpu * PU() * cityMul('arpu')),
  };
}
/** The CFO may reduce marketing, never spend more or touch salaries. */
export function financeOrder() {
  const months = S.financeFloor || 0,
    budget = lev().budget;
  const room = months ? Math.floor((S.cash / months - (netBurn() - budget)) / 1000) * 1000 : budget;
  return { months, budget, limit: Math.max(0, Math.min(budget, room)), active: moneyLead(), short: room < 0 };
}
function reviewFinanceOrder() {
  if (!S.financeFloor || !moneyLead() || S.phase !== 'hq') return;
  const o = financeOrder();
  if (o.limit >= o.budget) return;
  lev().budget = o.limit;
  S.financeNote =
    advisor() +
    ' reduced monthly marketing from ' +
    money(o.budget) +
    ' to ' +
    money(o.limit) +
    ' to protect ' +
    o.months +
    ' months of runway.' +
    (o.short ? ' Further savings are needed.' : '');
  log(S.financeNote);
}
function financeRule(a: any) {
  if (S.phase !== 'hq' || ![0, 6, 12, 18].includes(a.p) || (!moneyLead() && a.p !== 0)) return 'unavailable';
  S.financeFloor = a.p;
  delete S.financeNote;
  reviewFinanceOrder();
  toast(S.financeNote || (a.p ? 'Runway target updated.' : 'Manual spending restored.'));
}
function setLevers(a: any) {
  if (S.adMonth) S.adMonth.refresh = 0;
  const L = lev(),
    n = (v: any, lo: any, hi: any, d: any) => {
      v = Number(v);
      return Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : d;
    };
  const was = { price: L.price, disc: L.disc || 0 };
  L.price = Math.round(n(a.price, 0.7, 1.5, L.price) * 100) / 100;
  L.disc = Math.round(n(a.disc, 0, 40, L.disc));
  turfDid(
    Link.pushes({ lev: { price: L.price, disc: L.disc } }, was),
    L.price * (1 - L.disc / 100) < was.price * (1 - was.disc / 100) ? 'You got cheaper' : 'You got dearer',
  );
  L.budget = Math.round(n(a.budget, 0, BUDMAX, L.budget) / 1000) * 1000;
  if (Array.isArray(a.mix) && a.mix.length === 3) {
    const m = a.mix.map((v: any) => n(v, 0, 100, 0)),
      t = m[0] + m[1] + m[2];
    if (t > 0) L.mix = m.map((v: any) => Math.round((v / t) * 100));
  }
  if (a.plan && typeof a.plan === 'object') {
    const mo = int(a.plan.months, 1, 4) ?? 2,
      pb = Number(a.plan.budget),
      pd = Number(a.plan.disc);
    S.budgetPlan = {
      ...(Number.isFinite(pb) ? { budget: Math.max(0, Math.round(pb / 1000) * 1000) } : {}),
      ...(Number.isFinite(pd) ? { disc: Math.max(0, Math.min(40, Math.round(pd))) } : {}),
      at: (S.mi || 0) + mo,
    };
  }
  /* a standing plan: marketing as a share of last month's revenue, so the budget grows with the company and the founder does not have to come back each month to raise it */
  if (a.share != null) {
    const sh = int(a.share, 0, 30) ?? 0;
    L.share = sh > 0 ? sh : 0;
    if (L.share) L.budget = shareBudget();
  }
  reviewFinanceOrder();
  log(
    `New plan: price ${Math.round(L.price * 100)}% of list, ${L.disc}% discount, marketing ${L.share ? `${L.share}% of revenue (${money(L.budget)} this month)` : `${money(L.budget)} a month`}.`,
  );
}
const shareBudget = () => Math.max(0, Math.min(BUDMAX, Math.round((mrr() * (lev().share || 0)) / 100 / 1000) * 1000));
/* each month the standing plan resets the budget from revenue. A season plan the founder set for a few months wins while it runs, and the CFO's runway rule still has the last word. */
function standingBudget() {
  const L = lev();
  if (!L.share || S.phase !== 'hq' || S.budgetPlan) return;
  const b = shareBudget(),
    was = L.budget;
  if (b === was) return;
  L.budget = b;
  if (S.adMonth) S.adMonth.refresh = 0;
  reviewFinanceOrder();
  if (Math.abs(L.budget - was) >= Math.max(1000, was * 0.1))
    log(`Marketing follows revenue: ${money(L.budget)} this month (${L.share}% of revenue, was ${money(was)}).`);
}
export { brainRaw as brainFacts, nerveStep as nerveNow };
export { standingBudget as standingNow, mrr as revenueNow, standingStep as ordersNow };
/* ---------- board meetings, cash crunch, debt: now in systems/board-and-debt.ts ---------- */
import {
  amort,
  boardMeeting,
  cashCrunch,
  debtLoad,
  loanPayment,
  payLoans,
  runwayCheck,
} from './systems/board-and-debt.ts';
export { debtLoad, runwayPhrase } from './systems/board-and-debt.ts';
/* ---------- challenges with lasting effects ---------- */
const CHAL = [
  /* Realistic money scenarios. Amounts come from the company's own numbers, so they always fit its size.
   Each can happen again at most every 18 months. */
  ...(() => {
    const due = (id: any) => S.phase === 'hq' && mrr() > 200000 && !(S.mi - (S.flags['rs_' + id] || -99) < 18),
      mark = (id: any) => {
        S.flags['rs_' + id] = S.mi;
      },
      A = () => ARCH(),
      goodsA = () => ['brand', 'food', 'hardware'].includes(A()),
      r0 = (v: any) => Math.max(10000, Math.round(v / 1000) * 1000);
    return [
      {
        when: () => due('late') && ['software', 'hardware', 'health', 'property', 'brand'].includes(A()),
        make: () => {
          mark('late');
          const x = r0(mrr() * 0.2),
            d = r0(x * 0.03);
          return {
            title: 'Your biggest customer is paying late',
            text: `Your largest customer owes ${money(x)}, and the invoice is now 60 days overdue. Their finance team says "next week" every week.`,
            c: [
              {
                l: `Offer 3% off to pay now (${money(d)})`,
                fx: { cash: -d },
                t: `They pay within days. The discount cost ${money(d)}, but the cash is in the bank.`,
              },
              {
                l: 'Keep chasing politely',
                odds: 0.7,
                win: { fx: {}, t: 'They pay three weeks later, in full.' },
                lose: {
                  fx: { cash: -r0(x * 0.5), hype: -3 },
                  t: `They go bust. You write off half the invoice: ${money(r0(x * 0.5))}.`,
                },
              },
              {
                l: 'Pause their service until they pay',
                odds: 0.6,
                win: { fx: { morale: 2 }, t: 'The invoice is paid in two days. Funny how that works.' },
                lose: { fx: { usersPct: -3, hype: -4 }, t: 'They pay, then quietly move to a competitor.' },
              },
            ],
          };
        },
      },
      {
        when: () => due('defect') && goodsA(),
        make: () => {
          mark('defect');
          const n = Math.max(20, Math.round(S.users * 0.04)),
            p = unitPrice(),
            cost = r0(n * p),
            u = prodInfo().us || 'orders';
          return {
            title: 'A faulty batch reaches customers',
            text: `About ${fmt(n)} ${u} from one batch have a defect. Refunding them all would cost ${money(cost)} at ${money(p)} each. Complaints are starting online.`,
            c: [
              {
                l: `Recall and refund everyone (${money(cost)})`,
                fx: { cash: -cost, hype: 4, morale: 2 },
                t: 'Expensive, but customers trust you more. Reviews praise how you handled it.',
              },
              {
                l: `Replace only for people who complain (about ${money(r0(cost * 0.35))})`,
                odds: 0.6,
                win: {
                  fx: { cash: -r0(cost * 0.35) },
                  t: 'Most customers never noticed. The complainers got new ones.',
                },
                lose: {
                  fx: { cash: -r0(cost * 0.35), usersPct: -5, hype: -10 },
                  t: 'A video of the defect goes viral. Customers leave.',
                },
              },
              {
                l: 'Stay quiet',
                odds: 0.35,
                win: { fx: {}, t: 'It blows over.' },
                lose: {
                  fx: { usersPct: -9, hype: -18, morale: -6 },
                  t: 'A consumer show picks up the story. Sales drop for months.',
                },
              },
            ],
          };
        },
      },
      {
        when: () => due('supplier') && goodsA(),
        make: () => {
          mark('supplier');
          return {
            title: 'Your main supplier raises prices 12%',
            text: `Raw materials got dearer, and your supplier passes it on from next month. Your cost of goods is about ${money(cogs(mrr()))} a month.`,
            c: [
              { l: 'Accept it', fx: { opsPct: 6 }, t: 'Running costs rise. Margins get thinner.' },
              {
                l: 'Raise your own price by 5%',
                lev: { price: Math.min(1.5, Math.round((lev().price + 0.05) * 100) / 100) },
                fx: { usersPct: -2 },
                t: 'Most customers accept it. A few bargain hunters leave.',
              },
              {
                l: `Find a new supplier (${money(r0(mrr() * 0.1))} to switch)`,
                odds: 0.7,
                win: { fx: { cash: -r0(mrr() * 0.1), opsPct: -2 }, t: 'The new supplier is cheaper and just as good.' },
                lose: {
                  fx: { cash: -r0(mrr() * 0.1), usersPct: -4, hype: -6 },
                  t: 'The first batch from the new supplier is poor. Customers notice.',
                },
              },
            ],
          };
        },
      },
      {
        when: () => due('poach') && st('eng') >= 3,
        make: () => {
          mark('poach');
          const raise = r0(roleSal('eng') * cityMul('sal') * 0.4 * 6);
          return {
            title: 'A big company is poaching your best engineer',
            fix: 1,
            text: `They offered 40% more salary. She built half of your product and the team looks up to her.`,
            c: [
              {
                l: `Retention bonus: 40% more for six months (${money(raise)})`,
                fx: { cash: -raise, morale: 6 },
                t: 'She stays. The team noticed you fought for her.',
              },
              {
                l: 'Offer more stock options instead',
                fx: { own: -0.5, morale: 3 },
                t: 'She stays for the long-term upside. You give up a little ownership.',
              },
              {
                l: 'Wish her well',
                fx: { morale: -8, hype: -2 },
                t: 'She leaves. Two features slip by a month while the team catches up.',
              },
            ],
          };
        },
      },
      {
        when: () =>
          due('taxq') && S.mi >= 14 && (arr() >= 2e7 || ((S.style || {}).risk || 0) > ((S.style || {}).safe || 0)),
        /* the tax office looks at bigger companies, and at founders who cut corners */ make: () => {
          mark('taxq');
          const d = r0(arr() * 0.03),
            t = r0(d * 0.25 * 1.18);
          return {
            title: 'The tax office questions your expense claims',
            text: `They want proof for ${money(d)} of expenses you deducted last year. If they disallow it, you owe ${money(t)} in tax plus interest.`,
            c: [
              {
                l: `Hire an accountant to respond (${money(r0(d * 0.02))})`,
                odds: 0.85,
                win: { fx: { cash: -r0(d * 0.02) }, t: 'Your records hold up. The query is closed.' },
                lose: {
                  fx: { cash: -r0(d * 0.02) - t },
                  t: 'Some receipts were missing. You pay the tax and interest.',
                },
              },
              {
                l: 'Reply yourself',
                odds: 0.5,
                win: { fx: { morale: -2 }, t: 'A few late nights, and it is closed.' },
                lose: {
                  fx: { cash: -r0(t * 1.5), morale: -4 },
                  t: 'You missed a deadline. Tax, interest and a penalty.',
                },
              },
              { l: `Just pay it (${money(t)})`, fx: { cash: -t }, t: 'Closed quickly. You wonder if you overpaid.' },
            ],
          };
        },
      },
      {
        when: () => due('cloud') && ['software', 'fintech', 'edu', 'marketplace'].includes(A()),
        make: () => {
          mark('cloud');
          const x = r0(mrr() * 0.08);
          return {
            title: 'Your cloud bill jumped',
            text: `Last month's servers cost ${money(x)} more than usual. An engineer finds test machines left running and a database that was never sized down.`,
            c: [
              {
                l: 'Spend a week cleaning it up',
                fx: { cash: -Math.round(x / 2), opsPct: -3, morale: -2 },
                t: 'You pay this bill, and running costs fall for good.',
              },
              { l: 'Pay it and move on', fx: { cash: -x }, t: 'Paid. It will probably happen again.' },
            ],
          };
        },
      },
      {
        when: () => due('fraud') && ['fintech', 'marketplace'].includes(A()),
        make: () => {
          mark('fraud');
          const x = r0(mrr() * 0.12);
          return {
            title: 'A fraud ring hit your platform',
            text: `Stolen cards and fake accounts cost ${money(x)} in chargebacks this month. Your payment partner warns that a higher rate could get you cut off.`,
            c: [
              {
                l: `Build fraud checks now (${money(r0(x * 0.8))}, on top of the ${money(x)} already lost)`,
                fx: { cash: -x - r0(x * 0.8), hype: 2 },
                t: 'Chargebacks drop to almost nothing. Some genuine customers find sign-up slower.',
              },
              {
                l: 'Absorb it and watch',
                odds: 0.5,
                win: { fx: { cash: -x }, t: 'It was a one-off. Losses stop.' },
                lose: {
                  fx: { cash: -x * 2, usersPct: -4, hype: -8 },
                  t: 'They come back harder. Your payment partner adds a reserve on your money.',
                },
              },
            ],
          };
        },
      },
      {
        when: () => due('lease') && S.mi >= 24,
        make: () => {
          mark('lease');
          const x = r0(opsCost() * 0.04);
          return {
            title: 'Your office lease is up for renewal',
            text: `The landlord wants 25% more: about ${money(x)} more a month, locked in for three years.`,
            c: [
              { l: 'Sign it', fx: { opsPct: 2, morale: 2 }, t: 'Same desks, higher rent.' },
              {
                l: `Move to a cheaper building (${money(r0(x * 3))} to move)`,
                fx: { cash: -r0(x * 3), hype: 2, opsPct: -3 },
                t: 'A week of boxes and lost productivity. Rent is lower now.',
              },
              {
                l: 'Go hybrid and take half the space',
                fx: { morale: -3, opsPct: -1 },
                t: 'Fewer desks, lower rent. Some people miss the buzz.',
              },
            ],
          };
        },
      },
    ];
  })(),
  {
    when: () => S.goal >= 2 && (S.divs || []).length >= 1 && !S.listed && S.val > 0 && !(S.mi - (S.eqAt || -99) < 8),
    make: () => {
      S.eqAt = S.mi;
      const nm2 = BRANDS[hh('eq', S.mi) % BRANDS.length];
      return {
        title: `${nm2} wants to merge as equals`,
        text: `${nm2}, a rival in your market, proposes combining the two companies. Both founders stay. You would give up about a fifth of ${S.co}.`,
        c: [
          { l: 'Merge as equals', mergeEq: nm2 },
          { l: 'Decline politely', fx: { morale: 2 }, t: 'They shake your hand and say the door stays open.' },
        ],
      };
    },
  },
  {
    when: () => S.goal >= 2 && (S.divs || []).length >= 1 && !S.listed && S.val > 0 && !(S.mi - (S.hbAt || -99) < 10),
    make: () => {
      S.hbAt = S.mi;
      const v = Math.round(arr() * (5 + rnd(4)));
      return {
        title: `A raider is circling ${S.co}`,
        text: `A fund has quietly built a stake and offers ${money(v)} for the whole group, over your board's head. How do you answer?`,
        c: [
          { l: 'Adopt a poison pill', defend: 'pill' },
          { l: 'Find a white knight investor', defend: 'knight' },
          { l: `Take the money: ${money(v)}`, sell: v },
        ],
      };
    },
  },
  {
    when: () => S.flags.priya === 'cofounder' && !S.flags.vest,
    make: () => ({
      title: 'Priya wants to talk about equity',
      text: `Priya has been working 80-hour weeks and now runs all of ${makerSide()}. She says the 4-year vesting you both signed feels unfair.`,
      c: [
        {
          l: 'Give her 3% more, fully vested',
          fx: { own: -3, morale: 6 },
          flag: { vest: 'gave' },
          t: 'She hugs you. The team notices the founders are solid.',
        },
        {
          l: 'Keep vesting, add a performance grant',
          fx: { morale: 2, cash: -500000 },
          flag: { vest: 'grant' },
          t: 'A fair middle ground. She signs, a little quieter than usual.',
        },
        {
          l: 'Hold the line: a deal is a deal',
          odds: 0.5,
          win: { fx: {}, flag: { vest: 'held' }, t: 'She accepts it after a long walk.' },
          lose: {
            fx: { morale: -15, hype: -5 },
            flag: { vest: 'left', priya: 'left' },
            t: `She resigns. ${makerSide() === 'production' ? 'Production' : 'Engineering'} is in shock.`,
          },
        },
      ],
    }),
  },
  {
    when: () => !S.flags.conc,
    make: () => ({
      title: 'One giant customer',
      text: 'A national chain wants an exclusive deal worth 40% of your revenue, with a 25% discount and 90-day payment terms.',
      c: [
        {
          l: 'Sign it',
          fx: { usersPct: 20, cash: -Math.max(100000, Math.round((mrr() * 0.1) / 10000) * 10000) },
          flag: { conc: 1 },
          t: 'Revenue jumps. Sales celebrates. Setting them up cost real money, and one customer now pays a big share of your bills.',
        },
        {
          l: 'Sign, but cap them at 20% of revenue',
          fx: { usersPct: 8 },
          flag: { conc: 2 },
          t: 'A smaller win with much less risk.',
        },
        {
          l: 'Walk away',
          fx: { hype: -2, morale: 2 },
          flag: { conc: 3 },
          t: 'You stay diversified, and nobody has to chase 90-day invoices.',
        },
      ],
    }),
  },
  {
    when: () => S.flags.conc === 1 && !S.flags.concGone && S.mi > (S.flags.concAt || 0),
    make: () => ({
      title: 'Your biggest customer is leaving',
      text: 'The national chain has signed with a cheaper rival. They were 40% of your revenue.',
      c: [
        {
          l: 'Offer a deeper discount to keep them',
          odds: 0.45,
          win: { fx: { cash: -1000000 }, flag: { concGone: 'kept' }, t: 'They stay, at a painful margin.' },
          lose: {
            fx: { usersPct: -20, morale: -8 },
            flag: { concGone: 1 },
            t: 'They leave anyway. A big slice of revenue is gone.',
          },
        },
        {
          l: 'Let them go, double down on small customers',
          fx: { usersPct: -18, morale: -5, hype: 3 },
          flag: { concGone: 1 },
          t: 'It hurts. But no single customer can do this to you again.',
        },
      ],
    }),
  },
  {
    when: () => done('gst') && !S.flags.gstn,
    make: () => {
      const d = Math.max(200000, Math.round(mrr() * 0.6));
      return {
        title: 'A GST notice',
        text: `The GST department says your GSTR-1 and GSTR-3B don't match for last year and demands ${money(d)} plus interest.`,
        c: [
          {
            l: `Pay it with interest (${money(Math.round(d * 1.18))})`,
            fx: { cash: -Math.round(d * 1.18) },
            flag: { gstn: 1 },
            t: 'Paid. Your CA sets up monthly reconciliation so it never happens again.',
          },
          {
            l: "Reply with your CA's reconciliation",
            odds: 0.6,
            win: {
              fx: { cash: -Math.max(50000, Math.round((d * 0.05) / 1000) * 1000) },
              flag: { gstn: 1 },
              t: 'The mismatch was a timing difference. The notice is dropped.',
            },
            lose: {
              fx: { cash: -Math.round(d * 1.4) },
              flag: { gstn: 1 },
              t: 'The officer is not convinced. You pay the demand, interest and a penalty.',
            },
          },
          {
            l: 'Ignore it for now',
            odds: 0.2,
            win: { fx: {}, flag: { gstn: 1 }, t: 'Somehow, nothing happens.' },
            lose: {
              fx: { cash: -Math.round(d * 2), hype: -5 },
              flag: { gstn: 1 },
              t: 'The department attaches your bank account. Payments bounce for a week.',
            },
          },
        ],
      };
    },
  },
  {
    when: () => sec().grp === 'tech' && !S.flags.breach,
    make: () => ({
      title: 'A data breach',
      text: 'An engineer finds customer phone numbers and emails in a public bucket. Indian rules require reporting a cyber incident to CERT-In within 6 hours, and the DPDP Act requires telling affected users.',
      c: [
        {
          l: 'Report to CERT-In now and email every user',
          fx: { cash: -500000, hype: -4, morale: 2 },
          flag: { breach: 'reported' },
          t: 'Painful headlines for a day, then praise for handling it well.',
        },
        {
          l: 'Fix it quietly and hope nobody noticed',
          odds: 0.5,
          win: { fx: {}, flag: { breach: 'hid' }, t: 'Nobody noticed. This time.' },
          lose: {
            fx: { cash: -3000000, hype: -15, morale: -6 },
            flag: { breach: 'caught' },
            t: 'A security researcher posts it. Regulators and journalists call the same afternoon.',
          },
        },
      ],
    }),
  },
  {
    when: () => S.users > 2000,
    make: () => {
      const r = RIV();
      return {
        title: `${r} slashes prices by 30%`,
        text: `${r} just raised a huge round and is pricing below cost to grab your customers.`,
        c: [
          {
            l: 'Match them with a 20% discount',
            lev: { disc: 20 },
            fx: { hype: 2 },
            t: 'You keep your customers. Your margins take the hit. (Discount set to 20% in your plan.)',
          },
          {
            l: 'Hold your price, focus on quality',
            fx: { usersPct: -10, morale: 3 },
            t: 'Some customers leave for the cheaper option. The loyal ones stay.',
          },
          {
            l: 'Launch a premium tier instead',
            odds: 0.6,
            win: {
              fx: { hype: 8, cash: -1000000 },
              lev: { price: 1.15 },
              t: 'The premium tier sells out. You move up-market. (Price set to 115%.)',
            },
            lose: { fx: { usersPct: -6, cash: -1000000 }, t: 'The premium tier flops and the price war still bites.' },
          },
        ],
      };
    },
  },
];

function file(id: any, v: any, quiz = true) {
  const r: any = RG(id);
  if (done(id) || pend(id)) return;
  const miss = (r.req || []).filter((x: any) => !done(x));
  if (miss.length) return toast(`First complete: ${RG(miss[0]).name}`);
  if (id === 'incorp' && v === 'llp') S.llp = 1;
  if (id === 'incorp' && v === 'pvt') S.llp = 0;
  const c = regCost(r);
  if (S.cash < c && c > 0) return toast('Not enough cash');
  S.cash -= OUT(c, 'filing', `Filing: ${r.name}`);
  const hq = S.phase === 'hq',
    wait = r.mo || 0;
  S.reg[id] = wait
    ? { ok: 0, hq, at: hq ? S.clock + wait * 30 : S.month + wait }
    : { ok: 1, at: hq ? S.clock : S.month };
  if (id === 'annual') S.annualDue = 0;
  if (S.phase === 'garage' && S.gateAt > S.ts) S.gateAt = S.ts;
  remember(
    'Paperwork',
    r.name + (id === 'incorp' ? (S.llp ? ' as an LLP' : ' as a Pvt Ltd') : ''),
    wait ? 'Filed' : 'Done',
  );
  log(
    `${wait ? 'Filed' : 'Done'}: ${r.name}${id === 'incorp' ? (S.llp ? ' (LLP)' : ' (Pvt Ltd)') : ''}${c ? ' for ' + money(c) : ''}.`,
    'good',
  );
  if (quiz) setM({ k: 'quiz', id });
  else toast(`${r.name} ${wait ? 'filed' : 'complete'}`);
  save();
  render();
}
function answer(i: any) {
  const r: any = RG(M.id),
    ok = i === r.q[2];
  S.quiz = S.quiz || [0, 0];
  S.quiz[1]++;
  if (ok) {
    S.quiz[0]++;
    S.hype = clamp(S.hype + 3);
    mood(4, 'A filing you got right');
  }
  snd(ok ? 'ok' : 'bad');
  setM({ k: 'qres', id: M.id, ok, pick: i });
  save();
  render();
}
/* Four ways to win (Dec 2026): a healthy listed company, a non-rescue sale that changes your life (you personally take home at least ₹10 Cr,
   or the same in local money), a company you hand over after five or more years with a profitable record and a
   stake that is worth that same sum to you, or leading your market. Every other ending is a loss, however graceful. */
const LIFE_PAYOUT = () => {
  try {
    return toUnits(homeC(), 1e8);
  } catch (e) {
    return 1e8;
  }
};
/* Built to last has to mean it. The company has run five years; its profit is steady by the measure bankers use for a
   listing (nine profitable months of twelve, and a year's profit of at least 12% of revenue; two of the last three
   months, where a listing asks for all three); and the founder's stake, after investors take what their terms give
   them, is worth the same life-changing sum a sale must pay. A company that scrapes above zero, or that owes its
   investors more than it is worth, can still be handed over, but that is stepping down, not a win. */
function handover() {
  const r = listingRecord((S.fin && S.fin.months) || []),
    record = (S.mi || 0) >= 60 && r.months === 12 && r.profitable >= 9 && r.recent >= 2 && r.marginMet;
  let stake = 0;
  try {
    stake = payout(coValue());
  } catch (e) {}
  const need = LIFE_PAYOUT();
  const backlog = Service.backlog(S.service);
  return { record, stake, need, backlog, ok: record && stake >= need && !backlog };
}
/**
 * What a founder can read about handing the company over, as facts: the profit record, the service queue and what
 * their own stake is worth. It never says whether a handover would count as a win.
 */
export function handoverFacts(): string {
  const r = listingRecord((S.fin && S.fin.months) || []),
    ho = handover();
  const parts = [
    r.months < 12
      ? `It has ${r.months} month${r.months === 1 ? '' : 's'} of accounts so far.`
      : `${r.profitable} of the last twelve months made a profit, and the year's profit was ${Math.round((r.margin || 0) * 100)}% of revenue.`,
    ho.backlog ? 'Customers are waiting on a service backlog.' : '',
    `After your investors' terms your own stake is worth ${money(ho.stake)}.`,
  ];
  return parts.filter(Boolean).join(' ');
}
/** The same for a listed company: quarters reported, and the share price against the price it listed at. */
export function listedFacts(): string {
  if (!S.listed) return '';
  const r = listingRecord((S.fin && S.fin.months) || []);
  return `${S.qn || 0} quarter${(S.qn || 0) === 1 ? '' : 's'} reported as a public company. ${r.profitable} of the last twelve months made a profit.${Service.backlog(S.service) ? ' Customers are waiting on a service backlog.' : ''}`;
}
export function retirementPreview() {
  if (S.listed) {
    const record = listingRecord(S.fin?.months || []);
    const reason = recovery(record, S.service?.misses);
    return {
      win: smeProven() && !exitReview('public', record, S.service?.misses),
      left: S.sme ? Math.max(0, LS.SME.provenQuarters - (S.qn || 0)) : 0,
      reason,
    };
  }
  const ho = handover();
  return {
    win: ho.ok,
    left: 0,
    reason: ho.backlog
      ? 'Close a month at 60+ service to clear the backlog.'
      : (S.mi || 0) < 60
        ? 'Run the company for five years.'
        : !ho.record
          ? 'Earn a 12% annual margin with 9 profitable months in 12, including 2 of the last 3.'
          : ho.stake < ho.need
            ? `Your stake after investor terms must reach ${money(ho.need)}.`
            : '',
  };
}
function builtToLast() {
  return handover().ok;
}
function winKind(kind: any) {
  if (S.exitConcern && (kind === 'ipo' || kind === 'acq' || kind === 'retire')) return '';
  if (kind === 'ipo') return smeProven() ? kind : '';
  if (kind === 'leader') return kind;
  if (kind === 'acq') return (S.payout || 0) >= LIFE_PAYOUT() ? 'acq' : '';
  if (kind === 'retire') return S.listed ? (smeProven() ? 'ipo' : '') : S.lastWin ? 'retire' : '';
  return '';
}
export function endWin(state?: any) {
  const sv = S;
  if (state) setS(state);
  try {
    return !!(S && S.phase === 'over' && winKind(S.end));
  } finally {
    setS(sv);
  }
}
export function end(kind: any) {
  // Never re-grade an already completed save from its trimmed financial history.
  if (kind === 'ipo' || (kind === 'retire' && S.listed)) {
    const risk = exitReview('public', listingRecord(S.fin?.months || []), S.service?.misses);
    if (risk) S.exitConcern = risk;
    else delete S.exitConcern;
  }
  if (kind === 'retire') {
    const ho = handover();
    S.lastWin = ho.ok ? 1 : 0;
    /* the record as it stood, for what is said on the last screen (handed-on.ts) */
    const books = S.fin?.months || [];
    S.handed = handedOver(S, listingRecord(books), books);
    if (ho.backlog) S.lastBacklog = 1;
    else delete S.lastBacklog;
    if (!ho.ok && ho.record && !ho.backlog) S.lastShort = 1;
    else delete S.lastShort;
  }
  S.phase = 'over';
  S.end = kind;
  companyVoice(
    'end',
    (
      {
        broke: 'The last payroll',
        burnout: 'Time away',
        ousted: 'The board vote',
        acq: 'The sale',
        ipo: 'The final quarter',
        leader: 'Market leader',
      } as any
    )[kind] || 'Handing over',
  );
  setM(null);
  emit({ t: 'ended', kind });
  if (kind === 'ipo') news('ipo', `${S.co} listed on the stock exchange at ${money(S.mcap || 0)}`);
  if (kind === 'acq') news('acq', `${S.co} was acquired for ${money(S.sold || 0)}`);
  if (kind === 'leader') news('leader', `${S.co} now leads ${sec().name.toLowerCase()} in ${S.city}`);
  const win = !!winKind(kind);
  /* a sale that pays the founder nothing is not a win */ snd(win ? 'win' : 'bad');
  save();
  render();
  if (win) confetti(0, 0, 200);
}

/* ---------- calendar & growth ---------- */
const MN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const NOW = new Date(),
  CUR_Y = NOW.getFullYear(),
  CUR_M = NOW.getMonth();
const dstr = (i: any) => {
  const t = (S.sm || 0) + i;
  return MN[((t % 12) + 12) % 12] + ' ' + ((S.sy || CUR_Y) + Math.floor(t / 12));
};
export function monthLabel(i: any) {
  return dstr(i);
}
const today = () => dstr(S.mi || 0);
const gpct = (a: any, b: any) => (b > 0 ? a / b - 1 : null);
const mom = () => {
  const h = S.hist || [],
    n = h.length;
  return n >= 2 ? gpct(h[n - 1], h[n - 2]) : null;
};
const yoy = () => {
  const h = S.hist || [],
    n = h.length;
  return n >= 13 ? gpct(h[n - 1], h[n - 13]) : null;
};
const pctS = (v: any) =>
  v == null
    ? '—'
    : (v >= 0 ? '+' : '−') +
      (Math.abs(v) >= 1 ? Math.round(Math.abs(v) * 100) : Math.round(Math.abs(v) * 1000) / 10) +
      '%';

/* ---------- history: real events by year ---------- */
const COVID: any = {
  qcom: 30,
  upi: 25,
  saas: 10,
  edtech: 35,
  food: -10,
  razor: 5,
  chips: 10,
  skincare: 15,
  coffee: 15,
  shoes: -25,
};
const ERAS = [
  {
    y: 2017,
    m: 6,
    id: 'e_gst',
    title: 'GST goes live',
    text: 'On 1 July 2017 India replaces VAT, service tax and excise duty with one Goods and Services Tax. Every invoice, price and billing system has to change.',
    c: [
      {
        l: 'Hire a CA to migrate everything (₹60k)',
        fx: { cash: -60000, morale: 3 },
        t: 'Your invoices are GST-ready on day one while competitors scramble.',
      },
      {
        l: 'Figure it out yourself',
        odds: 0.5,
        win: { fx: { morale: 5 }, t: 'A few late nights, but you got it right.' },
        lose: { fx: { cash: -120000, morale: -8 }, t: 'Wrong tax rates on a month of invoices. Costly to fix.' },
      },
    ],
  },
  {
    y: 2020,
    m: 2,
    id: 'e_covid',
    covid: 1,
    title: 'Nationwide lockdown',
    text: 'From 25 March 2020 India goes into a nationwide lockdown. Offices shut, supply chains stall, and everyone is suddenly at home and online.',
    c: [
      {
        l: 'Go remote and protect every job (₹1L)',
        fx: { morale: 12, cash: -100000 },
        t: 'Your team will remember how you handled this.',
      },
      {
        l: 'Cut salaries 30% for six months',
        fx: { salPct: -30, morale: -18 },
        t: 'Your money lasts longer. Trust takes a hit.',
      },
    ],
  },
  {
    y: 2021,
    m: 5,
    id: 'e_boom',
    title: 'The 2021 funding boom',
    text: 'Investors are pouring record money into Indian startups and new unicorns appear almost every week. Term sheets arrive in days, not months.',
    c: [
      { l: 'Take a quick bridge round', fx: { cash: 2500000, own: -6, hype: 10 }, t: 'Money in the bank in ten days.' },
      { l: 'Stay disciplined', fx: { morale: 4 }, t: 'You keep your stake. Some call you cautious.' },
    ],
  },
  {
    y: 2022,
    m: 6,
    id: 'e_winter',
    title: 'Funding winter',
    text: 'Interest rates rise worldwide and investors pull back. Startups across India announce layoffs and cut marketing to make their money last.',
    c: [
      {
        l: 'Cut burn hard now',
        fx: { hype: -10, morale: -6, budgetPct: -50, opsPct: -10 },
        t: 'Leaner, slower, safer.',
      },
      {
        l: 'Keep spending to grab share',
        odds: 0.4,
        win: { fx: { usersPct: 15, hype: 10 }, t: 'Rivals retreat and you take their customers.' },
        lose: { fx: { cashPct: -25, morale: -10 }, t: 'Money ran out faster than growth came in.' },
      },
    ],
  },
  {
    y: 2024,
    m: 6,
    id: 'e_angel',
    title: 'Angel tax abolished',
    text: 'In the July 2024 Union Budget the government abolishes angel tax for all classes of investors, a long-standing pain point for startups raising money.',
    c: [
      { l: 'Celebrate with the team', fx: { morale: 8, hype: 6 }, t: 'One less thing to worry about when you raise.' },
      {
        l: 'Call your angel investors',
        fx: { hype: 10, cash: 500000, own: -3 },
        t: 'An old angel tops up your round.',
      },
    ],
  },
];
const eraIdx = (e: any) => (e.y - S.sy) * 12 + e.m - S.sm;
const eraDue = () => ERAS.find((e) => indOK(e) && !S.eraSeen.includes(e.id) && eraIdx(e) >= 0 && eraIdx(e) <= S.mi);
export const LOC = () => LOCAL[CTRY] || null;
export const RIV = () => {
  const R = LOC() ? LOC().rivals : RIVALS;
  return R[rnd(R.length)];
};
const LCARDS = () => (LOC() ? LOC().cards : []),
  LEVENTS = () => (LOC() ? LOC().events : []);
G.push(...FM.CARDS, {
  ...LP.CARD,
  when: (x: any) => LP.due({ phase: x.phase, month: x.month || 0, cash: x.cash, used: x.used || [] }),
});
/* What a filing opens in this company's own story: the decisions it unlocks (options a card keeps locked until then,
   schemes that only call registered companies) and the investors who need it. The filing's page lists them, so a filing
   reads as a choice with something at stake and not only as a fee. This sector and city only; at most four. */
export function regOpens(id: string): string[] {
  const out: string[] = [],
    T = (t: any) => String(typeof t === 'function' ? t(sec()) : t || ''),
    fits = (c: any) =>
      indOK(c) && (!c.city || c.city === S.city) && (!c.sec || c.sec === S.sector) && (!c.grp || c.grp === sec().grp);
  for (const c of [...G, ...LCARDS()]) {
    if (!c || !fits(c)) continue;
    if (c.need === id && c.id !== id) out.push(T(c.title));
    for (const o of c.c || []) if (o && o.need === id) out.push(`${T(c.title)}: ${T(o.l)}`);
  }
  for (const v of INV as any[]) if (v.need === id) out.push(v.n);
  return [...new Set(out.filter(Boolean))].slice(0, 4);
}
const cardById = (id: any) =>
  id === 'arc'
    ? S.arcCard
    : id === 'ai'
      ? S.aiCard
      : id === 'live'
        ? S.liveCard
        : G.find((c) => c.id === id) || LCARDS().find((c: any) => c.id === id) || ERAS.find((e) => e.id === id);
function covidFx(r: any) {
  const v = COVID[S.sector] ?? COVID[baseOf(S.sector)] ?? 0;
  return {
    ...r,
    fx: { ...r.fx, usersPct: v },
    t:
      r.t +
      (v >= 0
        ? ` Lockdown habits push demand for ${sec().name.toLowerCase()} up.`
        : ` Lockdown hits demand for ${sec().name.toLowerCase()} hard.`),
  };
}
function remember(event: any, choice: any, outcome: any) {
  (S.dec = S.dec || []).push({ when: today(), event, choice, outcome });
  if (S.dec.length > 12) S.dec.shift();
}

/* ---------- AI game master helpers (calls happen in lib/ai) ---------- */
function ctx() {
  return {
    country: PK ? PK.name : 'India',
    currency: PK ? PK.sym.trim() : '₹',
    company: S.co,
    product: sec().name + ': ' + sec().pitch,
    city: S.city + ', ' + cityP().st,
    city_notes: cityP().note || '',
    date: today(),
    founded: dstr(0),
    stage: S.phase === 'hq' ? 'scaling, has a campus office' : 'early stage, working from home',
    cash_inr: Math.round(S.cash),
    monthly_revenue_inr: mrr(),
    last_month_net_profit_inr: (S.fin.months.slice(-1)[0] || {}).net || 0,
    monthly_costs_inr: S.phase === 'hq' ? payroll() : burn(),
    customers: Math.round(S.users),
    mom_growth: pctS(mom()),
    yoy_growth: pctS(yoy()),
    team_size: S.phase === 'hq' ? heads() : S.team + 1,
    who_is_there:
      S.phase !== 'hq' && !S.team
        ? 'The founder works alone. There is no team, no staff and no co-founder: never mention one.'
        : S.flags?.priya === 'cofounder'
          ? 'A co-founder and the team.'
          : 'The founder and the team. There is no co-founder.',
    morale_0_100: Math.round(S.morale),
    hype_0_100: Math.round(S.hype),
    founder_ownership_pct: S.own,
    last_round: S.goal ? GOALS[S.goal - 1].n : 'none',
    registrations_done: REGS.filter((r) => done(r.id)).map((r) => r.name),
    registrations_overdue: dueList().map((r) => r.name),
    recent_decisions: (S.dec || []).slice(-8),
    cities_live: S.cities,
    local_market: S.mkt
      ? {
          other_founders_in_same_city_and_sector: S.mkt.same || 0,
          founders_in_city: S.mkt.city || 0,
          crowding_0_1: Math.round(crowd() * 100) / 100,
        }
      : null,
    player_style: playStyle(),
    player_history: S.pl || null,
    public_company: S.listed
      ? {
          share_price_inr: S.px,
          ipo_price_inr: S.ipoPx,
          market_cap_inr: S.mcap,
          quarters_reported: S.qn || 0,
          beats_in_a_row: S.beats || 0,
          next_quarter_guidance_pct: Math.round(S.guide * 100),
        }
      : null,
    founder_level: S.lvl || 1,
    fundraising: S.fr ? { round: GOALS[S.fr.g].n, term_sheets: S.fr.sheets.length, in_due_diligence: !!S.fr.dd } : null,
    unit_economics: econ(),
    pricing: {
      price_pct_of_list: Math.round(lev().price * 100),
      discount_pct: lev().disc,
      marketing_per_month: lev().budget,
    },
    board_confidence: S.boardConf || 0,
    debts: (S.loans || []).length,
  };
}
function playStyle() {
  const st2 = S.style || { risk: 0, safe: 0 },
    n = st2.risk + st2.safe,
    r = n ? st2.risk / n : 0.5;
  return {
    risky_choice_share: Math.round(r * 100) / 100,
    own_moves_written: S.custom || 0,
    tendency: n < 4 ? 'unknown yet' : r > 0.6 ? 'risk-taker' : r < 0.35 ? 'cautious' : 'balanced',
  };
}
const LIM = () => ({
  cash: Math.max(300000, Math.round(mrr() * 3 + Math.abs(S.cash) * 0.25)),
  users: Math.max(400, Math.round(S.users * 0.3)),
});
function cleanFx(fx: any) {
  const L = LIM(),
    o: any = {};
  if (!fx || typeof fx !== 'object') return o;
  const n = (v: any, a: any, b: any) => {
    v = Number(v);
    return isFinite(v) ? Math.round(Math.max(a, Math.min(b, v))) : 0;
  };
  if ('cash' in fx) o.cash = n(fx.cash, -L.cash, L.cash);
  if ('users' in fx) o.users = n(fx.users, -L.users, L.users) / RCH();
  /* the judge answers in real customers; effects are stored in base units */ if ('usersPct' in fx)
    o.usersPct = n(fx.usersPct, -20, 20);
  if ('hype' in fx) o.hype = n(fx.hype, -20, 20);
  if ('pxPct' in fx && S.listed) o.pxPct = n(fx.pxPct, -15, 15);
  if ('morale' in fx) o.morale = n(fx.morale, -25, 25);
  if ('own' in fx) o.own = n(fx.own, -15, 0);
  if ('budgetPct' in fx) o.budgetPct = n(fx.budgetPct, -70, 50);
  if ('opsPct' in fx) o.opsPct = n(fx.opsPct, -20, 10);
  for (const k in o) if (!o[k]) delete o[k];
  return o;
}
const str = (v: any, n: any) =>
  String(v == null ? '' : v)
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, n);
function cleanCard(j: any) {
  if (!j || !Array.isArray(j.choices)) return null;
  const c = j.choices
    .slice(0, 3)
    .map((ch: any) => {
      if (!ch) return null;
      const odds =
          typeof ch.odds === 'number' && ch.odds >= 0.2 && ch.odds <= 0.95 ? Math.round(ch.odds * 100) / 100 : null,
        w = ch.win || {},
        lo = ch.lose,
        o: any = { l: str(ch.label, 60) };
      if (odds && lo) {
        o.odds = odds;
        o.win = { fx: cleanFx(w.fx), t: str(w.text, 220) };
        o.lose = { fx: cleanFx(lo.fx), t: str(lo.text, 220) };
      } else {
        o.fx = cleanFx(w.fx);
        o.t = str(w.text, 220);
      }
      return o;
    })
    .filter((c: any) => c && c.l && (c.t || c.win));
  return c.length < 2
    ? null
    : { id: 'ai', ai: 1, title: str(j.title, 70) || 'Something comes up', text: str(j.text, 320), c };
}
const GM_ = () =>
  'You are the game master of "Runway", a realistic simulation of building a startup in ' +
  (PK ? PK.name : 'India') +
  '. Ground everything in how ' +
  (PK ? PK.adj : 'Indian') +
  " startups actually work in the given month and year: customers, regulation, investors, hiring, competition and culture. Make consequences follow from the founder's recent decisions, and refer back to them when it fits. Never name real private individuals. Tailor the drama to the player: tempt cautious founders with bold bets, and make risk-takers face the bill for past gambles. If the local market is crowded, make competition from other local startups part of the story. Plain English, no markdown.";
const GM = () =>
  GM_() +
  (PK
    ? ` Write every money amount with the \u20B9 symbol and lakh or crore units (for example \u20B93 lakh): the game converts amounts to the player's local money automatically. Never name rupees, India or Indian places in your text. Use local places, rules, taxes, companies and wording for ${PK.name}.`
    : '');
const FXRULE = (L: any) =>
  `fx may use only these keys: cash (rupees, from -${L.cash} to ${L.cash}), users (customers, from -${L.users} to ${L.users}), usersPct (-20 to 20), hype (-20 to 20), morale (-25 to 25), own (founder equity change, -15 to 0, only for equity deals)${S.listed ? ', pxPct (share price change in %, -15 to 15)' : ''}.`;
const VERD = { great: 'Brilliant move.', good: 'Good call.', mixed: 'Mixed results.', bad: 'That backfired.' };

const ACH = [
  { id: 'pvt', n: 'Incorporated', d: 'Register your company', chk: () => done('incorp') },
  {
    id: 'hire1',
    n: 'First hire',
    d: 'Grow your team beyond yourself',
    chk: () => heads() + S.team > (S.phase === 'garage' && S.flags?.priya === 'cofounder' ? 1 : 0),
  },
  { id: 'quiz5', n: 'Quiz whiz', d: 'Answer 5 Playbook questions correctly', chk: () => (S.quiz || [0])[0] >= 5 },
  { id: 'mine', n: 'My own way', d: 'Make a move in your own words', chk: () => (S.custom || 0) > 0 },
  {
    id: 'rocket',
    n: 'Rocket month',
    d: 'Grow revenue 20% in a month',
    chk: () => (mom() || 0) >= 0.2 && S.hist.length > 2,
  },
  { id: 'profit', n: 'In the black', d: 'Make a net profit in a month', chk: () => !!S.profitable },
  { id: 'crore', n: 'Crore club', d: 'Cross ₹1 crore ARR', chk: () => S.peak * 12 >= 1e7 },
  {
    id: 'clean',
    n: 'Paperwork pro',
    d: 'Have nothing overdue after incorporating',
    chk: () => done('incorp') && done('gst') && dueList().length === 0,
  },
  { id: 'seed', n: 'Funded', d: 'Close a seed round', chk: () => S.goal >= 1 },
  { id: 'fort', n: 'Fortress', d: 'Block 5 rival raids', chk: () => (S.blocked || 0) >= 5 },
  { id: 'cities3', n: 'Pan-India', d: 'Go live in 3 cities', chk: () => S.cities.length >= 3 },
  { id: 'team10', n: 'Squad', d: 'Build a team of 10', chk: () => heads() >= 10 },
  { id: 'seriesA', n: 'Series A', d: 'Close a Series A', chk: () => S.goal >= 2 },
  { id: 'unicorn', n: 'Unicorn', d: 'Get valued above ₹8,300 crore', chk: () => !!S.uni || (S.mcap || 0) >= UNICORN },
  { id: 'ipo', n: 'Ding ding', d: 'List on the NSE and BSE', chk: () => !!S.listed || S.end === 'ipo' },
  { id: 'beat4', n: 'Street favourite', d: 'Beat guidance 4 quarters in a row', chk: () => (S.beats || 0) >= 4 },
  { id: 'bluechip', n: 'Blue chip', d: 'Reach a ₹50,000 crore market cap', chk: () => (S.peakMcap || 0) >= 5e11 },
  { id: 'streak3', n: 'Regular', d: 'Play 3 days in a row', chk: () => streakN() >= 3 },
];

/* ---------- story campaign ---------- */
const CAST: any = {
  you: { n: 'You', r: 'Founder', c: '#ffc928' },
  vikram: { n: 'Vikram', r: 'Your old boss', c: '#5b6673' },
  priya: { n: 'Priya Nair', r: 'Your ex tech lead', c: '#4f8ff7' },
  amma: { n: 'Amma', r: 'Your mother', c: '#e8504a' },
  lakshmi: { n: 'Lakshmi Aunty', r: 'Family CA', c: '#3fbf8f' },
  meera: { n: 'Meera Iyer', r: 'Angel investor', c: '#ff9f1a' },
  kabir: { n: 'Kabir Malhotra', r: 'Founder, Jhapaak', c: '#b8322e' },
  rohan: { n: 'Rohan Bhatia', r: 'Partner, Neelgiri Capital', c: '#1abc9c' },
  partner: { n: 'Sam', r: 'Your partner', c: '#e86fa0' },
  opsl: { n: 'Nisha', r: 'Head of operations', c: '#c28a4a' },
  salesl: { n: 'Dev', r: 'Head of sales', c: '#ffc928' },
  supl: { n: 'Joseph', r: 'Head of customer support', c: '#2fb5c9' },
  friend: { n: 'Arjun', r: 'Your oldest friend', c: '#4fb3a9' },
  doc: { n: 'Dr. Rao', r: 'Your doctor', c: '#6c8ebf' },
  dad: { n: 'Appa', r: 'Your father', c: '#8a6d4b' },
  rider: { n: 'Ramesh', r: 'Delivery rider', c: '#f0803c' },
  intern: { n: 'Tanvi', r: 'Your intern', c: '#8a6cf0' },
  journalist: { n: 'Farah', r: 'Business reporter', c: '#d94f7a' },
  customer: { n: 'A customer', r: 'Early user', c: '#2fb5c9' },
  hr: { n: 'Sunita', r: 'HR manager', c: '#e8a23a' },
};
const FIRST: any = {
  qcom: 'A hostel in your lane ordered milk and noodles at 1 am. You delivered in 9 minutes.',
  upi: "Your uncle's medical shop took its first payment through your app, and the speaker announced it loudly.",
  saas: 'A tiles dealer filed his GST from your software and called to say thank you.',
  edtech: 'A girl from a small town finished your first mock test at 2 am and emailed a question.',
  food: "Aunty's rajma chawal sold out in forty minutes on day one.",
  razor: 'Your father ordered a pack and admitted, grudgingly, that it was a better shave.',
  chips: "The first 200 packets of your grandmother's masala chips sold out at a college fest.",
  skincare: 'Your sister posted an unfiltered selfie and tagged you.',
  coffee: 'A cafe owner ordered 20 kg after one cup.',
  shoes: 'A delivery rider walked 12,000 steps in your shoes without pain, and told everyone at the hub.',
};
const CHAPTERS = [
  {
    get title() {
      return ORG().ch1;
    },
    goal: 'Decide on Priya, then file your name approval in the Playbook',
    done: () => !!S.flags.priya && done('name'),
    scene: () => ({
      lines: [
        ...ORG().scene({ co: S.co, sector: S.sector, city: S.city, prevCo: S.prevCo, prevWon: S.prevWon }),
        ...(S.twists || []).flatMap((k: any) => (TWISTS[k] ? TWISTS[k].line() : [])),
      ],
    }),
  },
  {
    title: 'Paper Tiger',
    get goal() {
      let b = 'open a bank account';
      try {
        b = RG('bank').name;
      } catch (e) {}
      return 'Incorporate the company, then: ' + b.toLowerCase();
    },
    set goal(v) {
      Object.defineProperty(this, 'goal', { value: v, writable: true, enumerable: true, configurable: true });
    },
    done: () => done('incorp') && done('bank'),
    scene: () => {
      const n = (id: any) => {
          try {
            const r = RG(id);
            return r && rel(r) ? r.name : '';
          } catch (e) {
            return '';
          }
        },
        lc = (x: any) => x,
        ln = (legalNames() || {}).pvt || 'company',
        first = [n('dsc'), n('name'), n('incorp')].filter(Boolean).map(lc),
        then = [n('bank'), n('post')].filter(Boolean).map(lc);
      return {
        lines: [
          ['lakshmi', 'So you are starting a company! First rule: paperwork before parties.'],
          ['lakshmi', `Here it starts with ${first.join(', then ')}. Choose a ${ln} if you ever want investors.`],
          [
            'lakshmi',
            `Then ${then.join(', and ')}. The Founder's Playbook has every form, and I have written notes on each one.`,
          ],
          ['you', 'No parties yet. Got it.'],
        ],
      };
    },
  },
  {
    title: 'The First Hundred',
    goal: 'Reach 500 customers',
    done: () => S.users >= 500,
    scene: () => ({
      lines: [
        [
          'you',
          sec().first || FIRST[S.sector] || FIRST[baseOf(S.sector)] || 'Your first customer paid you real money.',
        ],
        [
          S.flags.priya === 'cofounder' ? 'priya' : 'lakshmi',
          S.flags.priya === 'cofounder'
            ? 'Frame that first invoice. We will want it later.'
            : 'Your first customer! Keep that invoice. It is the first line of your books.',
        ],
        ['you', 'Now we need five hundred more.'],
      ],
    }),
  },
  {
    title: 'Hustle Mode',
    goal: 'Reach ₹25 lakh ARR',
    done: () => arr() >= 2500000,
    scene: () => ({
      lines: [
        ['you', 'We crossed 500 customers.'],
        ['lakshmi', 'Good. Now find out which of them would pay twice as much, and why.'],
        ['you', 'And get to ₹25 lakh a year.'],
      ],
    }),
  },
  {
    title: 'The Angel',
    goal: 'Take angel money, or reach ₹60 lakh ARR on your own',
    done: () => S.flags.meera === 'investor' || arr() >= 6000000,
    scene: () => ({
      lines: [
        ['meera', 'I sold my logistics company a few years ago. I like founders who know their numbers.'],
        ['meera', `What is your monthly burn, and why will ${S.co} win?`],
        ['you', 'I tell her. She listens without interrupting, then smiles.'],
      ],
      choices: [
        {
          l: "Take Meera's ₹25 lakh for 10%",
          fx: { cash: 2500000, own: -10 },
          flag: { meera: 'investor' },
          t: "Meera wires the money and adds you to her founders' WhatsApp group.",
        },
        {
          l: 'Ask her to mentor you, for 0.5%',
          fx: { own: -0.5, hype: 5 },
          flag: { meera: 'mentor' },
          t: 'Meera agrees to monthly coffees. Her advice is blunt and worth more than money.',
        },
        {
          l: 'Stay bootstrapped',
          fx: { morale: 5 },
          flag: { meera: 'none' },
          t: '"Call me when you change your mind," she says.',
        },
      ],
    }),
  },
  {
    title: 'Crore Club',
    goal: 'Reach ₹1 crore ARR with your paperwork in order to unlock the campus',
    done: () => S.phase === 'hq',
    scene: () => ({
      lines: [
        ['lakshmi', '₹1 crore ARR is close. Investors will check every filing before they take you seriously.'],
        ['you', 'Then every filing will be clean before they ask.'],
      ],
    }),
  },
  {
    title: 'Series A',
    goal: 'Close your Series A',
    done: () => S.goal >= 2,
    scene: () => {
      const L = [
        [
          'kabir',
          'Congrats on the new office. Jhapaak just raised ₹200 crore. We will be in every city you are in by Diwali.',
        ],
      ];
      let ch;
      if (S.flags.priya === 'declined') {
        L.push(['kabir', 'Oh, and meet my new CTO.'], ['priya', 'I am sorry. You said no. They said yes.']);
        ch = [
          {
            l: 'Wish her well',
            fx: { morale: 4 },
            flag: { priyaRival: 'friendly' },
            t: 'Priya smiles. "May the best team win."',
          },
          {
            l: 'Declare war on Jhapaak',
            fx: { hype: 10, morale: -4 },
            flag: { priyaRival: 'war' },
            t: 'The team is fired up. You are a little scared.',
          },
        ];
      } else {
        L.push(['priya', 'Kabir offered me ₹2 crore to switch. I told him to get lost.']);
        ch = [
          {
            l: 'Give Priya 2% more equity',
            fx: { own: -2, morale: 10 },
            flag: { priyaLoyal: 1 },
            t: 'Priya laughs. "You did not have to." The team hears about it anyway.',
          },
          { l: 'Thank her and move on', fx: { morale: -2 }, t: 'She nods, a little quieter than usual.' },
        ];
      }
      L.push(['rohan', 'Rohan Bhatia, Neelgiri Capital. Get to ₹5 crore ARR and my partners will listen.']);
      return { lines: L, choices: ch };
    },
  },
  {
    title: 'Blitzscale',
    goal: 'Be live in 4 cities with a team of 10',
    done: () => S.cities.length >= 4 && heads() >= 10,
    scene: () => ({
      lines: [
        ['rohan', 'Now we go everywhere. Four cities, a real team. Growth fixes everything.'],
        [
          S.flags.meera && S.flags.meera !== 'none' ? 'meera' : 'lakshmi',
          S.flags.meera && S.flags.meera !== 'none'
            ? 'Growth fixes everything except culture. Hire slowly, fire kindly.'
            : 'Growth also multiplies every filing and every mistake. Hire a finance lead before the fourth city.',
        ],
      ],
      choices: [
        {
          l: 'Go fast: hire and launch aggressively',
          fx: { hype: 15, morale: -6 },
          flag: { pace: 'fast' },
          t: 'Rohan is delighted. Your calendar is not.',
        },
        {
          l: 'Go steady: profitable growth first',
          fx: { morale: 8, hype: -5 },
          flag: { pace: 'steady' },
          t: 'Slower headlines, healthier team.',
        },
      ],
    }),
  },
  {
    title: 'Winter Is Here',
    goal: 'Survive six months of the funding winter',
    done: () => S.winterAt != null && S.mi >= S.winterAt + 6,
    scene: () => ({
      lines: [
        ['rohan', 'Funding winter. Every portfolio company cuts 20% of burn this quarter. No exceptions.'],
        ['you', ORG().winter],
        ...(S.origin === 'laidoff'
          ? [['vikram', 'I heard about your board. For what it is worth: do it with dignity. I did not.']]
          : []),
      ],
      choices: [
        {
          l: 'Cut founder pay and marketing first, protect jobs',
          fx: { morale: 12, hype: -15, budgetPct: -60, salPct: -5 },
          flag: { winter: 'spared' },
          t: 'Nobody loses their job. Growth slows to a crawl.',
        },
        {
          l: 'Lay off 10% with generous severance and a personal call each',
          fx: { layoff: 10, cashPct: -3, morale: -6 },
          flag: { winter: 'kind' },
          t: 'It hurts. People still thank you on LinkedIn months later.',
        },
        {
          l: 'Send a 9:02 am calendar invite',
          fx: { layoff: 10, morale: -25, hype: -10 },
          flag: { winter: 'cold' },
          t:
            S.origin && S.origin !== 'laidoff'
              ? 'It lands like a bomb. The team never forgets.'
              : 'You became Vikram. The team never forgets.',
        },
      ],
    }),
  },
  {
    title: 'The Big Round',
    goal: 'Close your Series C',
    done: () => S.goal >= 4,
    scene: () => {
      const o = S.origin || 'laidoff';
      if (o === 'student' || o === 'returnee')
        return {
          lines: [
            [
              'friend',
              o === 'student'
                ? 'Remember when you skipped placements and I took the safe job? They just laid off my whole team. Are you hiring?'
                : 'You told me this market had changed. My company just shut its office here. Are you hiring?',
            ],
          ],
          choices: [
            {
              l: 'Hire your friend to lead a team',
              fx: { morale: 5 },
              flag: { vikram: 'hired' },
              t: 'Old friends, new roles. It is strange for a week, then it works.',
            },
            {
              l: 'Help them find a job elsewhere',
              fx: { morale: 1 },
              flag: { vikram: 'declined' },
              t: 'You make three calls. They land somewhere good.',
            },
          ],
        };
      if (o === 'heir')
        return {
          lines: [
            [
              'dad',
              'The family business had a bad year. A big customer went to an online seller. Maybe your world and mine should talk.',
            ],
          ],
          choices: [
            {
              l: 'Bring your father on as an advisor',
              fx: { morale: 4, hype: 2 },
              flag: { vikram: 'hired' },
              t: 'He knows suppliers and bankers you never could. He also has opinions.',
            },
            {
              l: 'Help the family business, separately',
              fx: { morale: 2 },
              flag: { vikram: 'declined' },
              t: 'You spend two weekends fixing their online orders. He says thank you, once.',
            },
          ],
        };
      return {
        lines: [
          [
            'vikram',
            o === 'quit'
              ? 'You turned down my offer and look at you now. The company just let me go. Are you hiring?'
              : 'I got laid off last month. Funny how it goes around. Are you hiring?',
          ],
        ],
        choices: [
          {
            l: 'Bring Vikram on as an advisor',
            fx: { morale: 4, hype: 3 },
            flag: { vikram: 'hired' },
            t: 'He is humbler now, and very good at enterprise sales.',
          },
          {
            l: 'Politely decline',
            fx: {},
            flag: { vikram: 'declined' },
            t: 'He understands, wishes you luck, and means it.',
          },
        ],
      };
    },
  },
  {
    title: 'Ring the Bell',
    goal: 'List on the NSE and BSE',
    done: () => !!S.listed || S.end === 'ipo',
    scene: () => ({
      lines: [
        ['rohan', 'The bankers say your numbers are IPO-ready. File the DRHP when you are.'],
        ['you', 'Then we file when the last two quarters are clean.'],
      ],
    }),
  },
  {
    title: 'Street Smart',
    goal: 'Beat your guidance two quarters in a row',
    done: () => (S.beats || 0) >= 2,
    scene: () => ({
      lines: [
        ['rohan', 'Congratulations. Now every 90 days, strangers will grade you.'],
        ['priya', 'So we set targets we can beat, and then beat them.'],
      ],
    }),
  },
  {
    title: 'Blue Chip',
    goal: 'Reach a ₹50,000 crore market cap',
    done: () => (S.mcap || 0) >= 5e11,
    scene: () => ({
      lines: [
        ['meera', 'Two quarters of beats. The big funds are calling me about you.'],
        ['kabir', 'We used to fight over the same customers. Now you are on the index. Respect.'],
      ],
      choices: [
        {
          l: 'Invite Kabir to merge forces',
          fx: { users: 20000, morale: -3, own: -2 },
          flag: { kabir: 'merged' },
          t: 'The merger closes. Your old rival now runs your newest division.',
        },
        {
          l: 'Stay independent',
          fx: { hype: 4 },
          flag: { kabir: 'rival' },
          t: 'Kabir laughs. "See you in the next price war."',
        },
      ],
    }),
  },
  {
    title: 'Legacy',
    goal: 'Keep growing as long as you like. Retire whenever you choose.',
    done: () => false,
    scene: () => ({
      lines: [
        ['rohan', 'You have built something that will outlast all of us.'],
        ['you', 'Maybe. But I am not done yet.'],
        ['lakshmi', 'Then decide what your company stands for, before the market decides for you.'],
      ],
    }),
  },
];
const chapter = () => CHAPTERS[S.ch || 0];
function queueScene(sc: any, title: any) {
  const m = { k: 'scene', title, ...sc };
  if (!M) setM(m);
  else (S.sceneQ = S.sceneQ || []).push(m);
}
function storyCheck() {
  if (S.phase === 'intro' || S.ch == null || S.clim) return;
  /* chapters were retired: the story now comes from events, twists and the inbox */ let n = 0;
  while (n++ < 1 && S.phase !== 'over') {
    const ch = CHAPTERS[S.ch];
    if (!ch) return;
    let ok = false;
    try {
      ok = ch.done();
    } catch (e) {}
    if (!ok) return;
    /* one chapter at a time, at least 2 game months apart, so goals that were already met never stack into a pile of popups */
    if (S.chAt != null && S.mi - S.chAt < 2) return;
    if (M || (S.sceneQ && S.sceneQ.length)) return;
    S.chAt = S.mi;
    S.ch++;
    const nx = CHAPTERS[S.ch];
    if (!nx) return;
    if (S.ch === 8) S.winterAt = S.mi;
    log(`Chapter ${S.ch + 1}: ${nx.title}.`, 'good');
    emit({ t: 'chapter', n: S.ch + 1, title: nx.title });
    chapterMsg(nx.scene(), `Chapter ${S.ch + 1}: ${nx.title}`);
  }
}
/* New chapters arrive in the inbox instead of interrupting: the story is there to read, and a decision waits until you open it. */
function chapterMsg(sc: any, title: any) {
  if (!S.clim) return queueScene(sc, title);
  const who = (w: any) => (w === 'you' ? 'You' : castName(S, w) || w);
  const m = {
    title,
    from: 'Your story',
    chapter: 1,
    text: (sc.lines || []).map(([w, t]: any) => `${who(w)}: ${t}`).join('\n'),
    ...(sc.choices && sc.choices.length ? { c: sc.choices.filter((c: any) => !c.shut) } : {}),
  };
  deepNames(m);
  inboxAdd(m);
  toast(`${title}. It is in your inbox.`);
}
function nextScene() {
  if (!M && S.sceneQ && S.sceneQ.length) setM(S.sceneQ.shift());
}
function sceneChoose(i: any) {
  if (!M || M.k !== 'scene' || !M.choices) return 'no scene';
  const c = M.choices[i];
  if (!c) return 'bad choice';
  if (c.shut) {
    setM(null);
    return end('broke');
  }
  const quoted = priceNow(c.fx, c),
    point = focusChose(c, M.choices, M.title),
    street = feedFight(c, null, M.title);
  setDEED([c.l || '', c.t || '']);
  const cx = cxFx(c.fx || {}, c, M.title, quoted),
    fx2 = ap(cx.fx, M.title || 'Story');
  Object.assign(S.flags, c.flag || {});
  remember(M.title || 'Story', c.l, c.t);
  log(`${M.title || 'Story'}: ${c.t}`, 'good');
  setM(
    resultFor(
      M.title || 'Story',
      c,
      { t: c.t, fx: fx2 || {}, luck: [cx.note, focusSaid(point), street].filter(Boolean).join(' ') },
      '',
      S.cash - ((fx2 && fx2.cash) || 0),
    ),
  );
}
function epilogue() {
  const f = S.flags || {},
    L = [];
  if (S.end === 'ipo') {
    L.push(
      S.listed
        ? `${S.name} retires after ${S.qn || 0} quarter${S.qn === 1 ? '' : 's'} as a listed CEO. The bell-ringing photo still hangs in the lobby.`
        : `${S.name} rings the bell. The whole first team is in the front row.`,
    );
  } else if (S.end === 'ousted')
    L.push(`The board voted ${S.name} out after two bad quarters. The next idea is already brewing.`);
  else if (S.end === 'acq' && S.exitKind === 'pe')
    L.push(
      `${S.name} signs over ${S.co} to a private equity firm. The company keeps going under new owners; the investors finally get their money back.`,
    );
  else if (S.end === 'acq' && S.exitKind === 'acqhire')
    L.push(
      `${S.name} signs the papers. The company is gone, but everyone on the team starts at the new place on Monday.`,
    );
  else if (S.end === 'acq')
    L.push(`${S.name} signs the acquisition papers. The newspaper clipping goes up on the office wall.`);
  else if (S.end === 'leader')
    L.push(
      `${S.co} is the name people in ${S.city} use for the whole category now. ${S.name} keeps the first invoice framed by the door.`,
    );
  else if (S.end === 'retire') L.push(handoverLine(S.name, S.co, S.handed));
  else L.push(`${S.co} shuts down. ${S.name} sleeps for two days, then opens a new notebook.`);
  if (f.priya === 'cofounder')
    L.push(
      f.priyaLoyal
        ? 'Priya stands beside you, the co-founder who never left.'
        : 'Priya, your co-founder, is already sketching the next product.',
    );
  else if (f.priyaRival === 'friendly') L.push('Priya sends a message from Jhapaak: "Well played. Coffee soon?"');
  else if (f.priyaRival === 'war') L.push("Jhapaak's CTO does not call. Some wars leave marks.");
  if (f.winter === 'kind')
    L.push('The people you laid off during the winter send congratulations. Many want to come back.');
  if (f.winter === 'spared')
    L.push('Not one person lost their job during the winter. The team talks about it at every offsite.');
  if (f.winter === 'cold') L.push('An anonymous post about your 9:02 am invite still trends every winter.');
  if (f.meera === 'investor') L.push("Meera's 10% cheque turned out to be the best investment of her life.");
  else if (f.meera === 'mentor') L.push('Meera calls with one line: "Told you."');
  if (f.fd)
    L.push(
      S.end === 'ipo' || S.end === 'acq'
        ? 'The fixed deposit you broke came back ten times over.'
        : 'You never did rebuild that fixed deposit.',
    );
  if (f.vikram === 'hired') {
    const o = S.origin || 'laidoff';
    L.push(
      o === 'student' || o === 'returnee'
        ? 'The friend you hired when their company let them go now runs a team of their own at yours.'
        : o === 'heir'
          ? 'Your father still advises you every Sunday. The family business sells through your platform now.'
          : o === 'quit'
            ? 'Vikram, the manager who tried to keep you, now runs your enterprise sales.'
            : o === 'sidehustle'
              ? 'Vikram, the manager who found your website, now runs your enterprise sales. He still leaves at six on the dot.'
              : 'Vikram, once your boss, now runs your enterprise sales. He still apologises for that call.',
    );
  }
  STORY_EPI.forEach((fn: any) => L.push(...fn(f, S.end)));
  return L;
}

/* ---------- engine API ---------- */
function checkAch() {
  if (S.phase === 'intro') return;
  S.ach = S.ach || [];
  ACH.forEach((a) => {
    let ok = false;
    try {
      ok = a.chk();
    } catch (e) {}
    if (ok && !S.ach.includes(a.id)) {
      S.ach.push(a.id);
      S.hype = clamp(S.hype + 4);
      log(`Badge unlocked: ${a.n}.`, 'good');
      emit({ t: 'badge', id: a.id, n: a.n });
    }
  });
}
/* ---------- per-game cast, cameos and celebrations: now in systems/cast.ts ---------- */
import {
  MS,
  POOL,
  REGION,
  cameo,
  MOURN_AFTER,
  celebrate,
  mourn,
  deepNames,
  ensureCast,
  hash,
  nameMap,
  nameOf,
  reEsc,
  rivalFounder,
} from './systems/cast.ts';
export { celebrate } from './systems/cast.ts';
/* ---------- goal of the month and map surprises (no seeded rng used) ---------- */
const GOALS_M = [
  {
    id: 'grow',
    t: (b: any) => `Grow to ${fmt(Math.ceil(b.users * 1.15 + 50))} ${U()} this month`,
    ok: (b: any) => S.users >= b.users * 1.15 + 50,
    p: (b: any) => Math.min(1, (S.users - b.users) / (b.users * 0.15 + 50)),
  },
  {
    id: 'hire',
    t: (b: any) => `Hire ${2} people this month`,
    ok: (b: any) => (S.team || 0) + (S.pend || []).length >= b.team + 2,
    p: (b: any) => Math.min(1, ((S.team || 0) + (S.pend || []).length - b.team) / 2),
  },
  {
    id: 'build',
    t: (b: any) => 'Build 2 new buildings this month',
    ok: (b: any) => S.b.length >= b.nb + 2,
    p: (b: any) => Math.min(1, (S.b.length - b.nb) / 2),
  },
  {
    id: 'morale',
    t: (b: any) => 'Get team morale to 80 or more',
    ok: (b: any) => S.morale >= 80,
    p: (b: any) => Math.min(1, S.morale / 80),
  },
  {
    id: 'cash',
    t: (b: any) => `Grow your cash by 10% to ${money(Math.round(b.cash * 1.1))}`,
    ok: (b: any) => S.cash >= b.cash * 1.1,
    p: (b: any) => Math.min(1, Math.max(0, (S.cash - b.cash) / (b.cash * 0.1))),
  },
  {
    id: 'hype',
    t: (b: any) => 'Push hype to 70 or more',
    ok: (b: any) => S.hype >= 70,
    p: (b: any) => Math.min(1, S.hype / 70),
  },
];
export const hh = (a: any, b: any = 0) => hash(`${S.name}|${S.co}|${a}|${b}`);
function monthGoal() {
  if (S.phase !== 'hq') return;
  const w = S.wg;
  if (w && w.mi === S.mi) return;
  if (w && !w.done && !w.miss) {
    w.miss = 1;
    S.wgHist = S.wgHist || { w: 0, m: 0 };
    S.wgHist.m++;
  }
  const b = { users: S.users, team: S.team || 0, nb: S.b.length, cash: S.cash };
  /* never a goal the company has already met: the reward is for doing something this month */
  const open = GOALS_M.filter((x) => !x.ok(b)),
    pool = open.length ? open : GOALS_M,
    g = pool[hh('goal', S.mi) % pool.length];
  S.wg = {
    mi: S.mi,
    id: g.id,
    b,
    rw: Math.max(60000, Math.round(mrr() * 0.25)),
    done: 0,
    miss: 0,
  };
}
function goalInfo(state: any) {
  const sv = S;
  setS(state);
  try {
    const w = S.wg;
    if (!w) return null;
    const g = GOALS_M.find((x) => x.id === w.id);
    if (!g) return null;
    return { text: g.t(w.b), p: w.done ? 1 : g.p(w.b), done: !!w.done, rw: w.rw };
  } finally {
    setS(sv);
  }
}
function goalCheck() {
  const w = S.wg;
  if (!w || w.done || w.miss) return;
  const g = GOALS_M.find((x) => x.id === w.id);
  if (g && g.ok(w.b)) {
    w.done = 1;
    S.cash += IN(w.rw, 'bonus', 'Monthly goal reward');
    if (S.ap > 0) settleBills();
    S.hype = clamp(S.hype + 5);
    S.wgHist = S.wgHist || { w: 0, m: 0 };
    S.wgHist.w++;
    log(`Goal done: ${g.t(w.b)}. +${money(w.rw)} and +5 hype.`, 'good');
    emit({ t: 'goal', m: `Goal done! +${money(w.rw)}` });
    snd('win');
    if (S.wgHist.w % 3 === 0) celebrate('goal', 'Goal streak!', `${S.wgHist.w} goals reached`, null);
  }
}
const SUR = [
  ['cash', 'A suitcase of cash'],
  ['hype', 'A viral post'],
  ['users', 'A surprise bulk order'],
];
function surpriseTick() {
  if (S.phase !== 'hq' || QUIET) return;
  const sr = S.sur;
  if (sr && S.clock > sr.exp) {
    S.sur = null;
    S.surAt = S.clock + 60;
  }
  if (!S.sur && S.clock >= (S.surAt == null ? 90 : S.surAt)) {
    const ci = hh('sc', Math.floor(S.clock)) % S.cities.length;
    let i = -1;
    for (let n = 0; n < 60; n++) {
      const k = ci * PLOT + (hh('sp', Math.floor(S.clock) + n) % PLOT);
      if (plotOpen(k) && !S.b.some((b: any) => b.i === k)) {
        i = k;
        break;
      }
    }
    if (i < 0) {
      S.surAt = S.clock + 30;
      return;
    }
    const kind = SUR[hh('sk', Math.floor(S.clock)) % 3][0];
    S.sur = { i, kind, exp: S.clock + 75 };
    S.surAt = S.clock + 150;
  }
}
function takeSurprise() {
  const sr = S.sur;
  if (!sr) return 'none';
  S.sur = null;
  S.surAt = S.clock + 120;
  const m = Math.max(80000, Math.round(mrr() * 0.3));
  let t;
  if (sr.kind === 'cash') {
    S.cash += IN(m, 'bonus', 'Surprise windfall');
    t = `A suitcase of cash: +${money(m)}`;
  } else if (sr.kind === 'hype') {
    S.hype = clamp(S.hype + 12);
    t = 'A post about you went viral: +12 hype';
  } else {
    const g = Math.max(30, Math.round(S.users * 0.04));
    S.users = Math.min(cap(), S.users + g);
    t = `A surprise bulk order: +${fmt(g)} ${U()}`;
  }
  S.stats.surprise = (S.stats.surprise || 0) + 1;
  log(t + '.', 'good');
  toast(t);
  snd('coin');
  confetti(...tilePos(sr.i).map((v) => v), 50, cityOf(sr.i));
  if (S.stats.surprise % 5 === 0) celebrate('sur', 'Lucky streak!', `${S.stats.surprise} surprises found`, null);
}

/* ---------- keepsakes: what the company has earned to put on its campus (keepsakes.ts) ---------- */
export const keepsNow = () =>
  S
    ? keepsakes(S, { people: S.phase === 'hq' ? heads() + staffN() : 0, round: (i) => GOALS[i]?.n || 'the last round' })
    : [];
/* ---------- the group: second ventures, acquisitions, mergers, rebrands, spin-offs, sales ---------- */
const MAXDIV = 8;
const BRANDS = [
  'ZipHaat',
  'PayPeti',
  'LedgerGali',
  'LearnLark',
  'ThaliBox',
  'ShaveDaily',
  'CrunchCo',
  'UbtanCo',
  'BrewDeg',
  'KadamKar',
  'CartNinja',
  'PhurrPay',
  'BillMor',
  'QuizManch',
  'MealYaar',
  'TrimTribe',
  'SnackNest',
  'TwachaOs',
  'DanaBox',
  'SoleSpark',
  'FastGali',
  'Tiffin Tech',
  'Pranaam Labs',
  'Chai Capital',
];
const SECT = (id: any) => SECTORS.find((x) => x.id === id) || SECTORS[0];
const divCap = (d: any) => 6000 * (1 + d.lvl * 1.6);
const divVpu = (d: any) => SECT(d.sector).vpu * (1 + 0.08 * d.lvl);
const syn = () => {
  const ids = new Set([S.sector, ...(S.divs || []).map((d: any) => d.sector)]);
  return 1 + 0.03 * Math.max(0, ids.size - 1);
};
function divRev() {
  return S && S.divs && S.divs.length
    ? Math.round(S.divs.reduce((a: any, d: any) => a + d.users * divVpu(d) * (d.own / 100), 0) * syn())
    : 0;
}
function divCost() {
  return S && S.divs && S.divs.length
    ? Math.round(S.divs.reduce((a: any, d: any) => a + 30000 + d.users * divVpu(d) * 0.4, 0))
    : 0;
}
function divTick(dt: number) {
  if (!S.divs?.length || dt <= 0) return;
  const held = assignedCapacity();
  for (const d of S.divs) {
    const g = 0.0007 * (1 + S.hype / 150) * (1 + 0.25 * d.lvl) * (d.fit ? 1.3 : 1);
    const organic = Math.min(divCap(d), d.users + (d.users * g + 0.02) * dt);
    // Up to one percent of committed slots convert each month. Related companies convert twice as many.
    const linked = S.sharedUnit?.id === d.id ? (held * (d.fit ? 0.02 : 0.01) * dt) / 120 : 0;
    d.users = Math.min(divCap(d), organic + linked);
    if (linked) d.sharedWins = (d.sharedWins || 0) + (d.users - organic);
  }
}
const divById = (id: any) => (S.divs || []).find((d: any) => d.id === id);
const divValue = (d: any) => Math.round(d.users * divVpu(d) * 12 * (3.2 + 0.5 * d.lvl));
function offers() {
  const q = Math.floor((S.mi || 0) / 3),
    n = [];
  for (let i = 0; i < 3; i++) {
    const h = hh('acq', q * 10 + i),
      sc = LIVE()[h % LIVE().length],
      users = Math.round((600 + ((h >>> 4) % 4000)) * (1 + Math.min(6, mrr() / 2e6))),
      lvl = 0,
      fake = { sector: sc.id, lvl, users },
      ask = Math.round((users * sc.vpu * 12 * (2.4 + ((h >>> 9) % 20) / 10)) / 1000) * 1000;
    n.push({ k: i, id: 'o' + q + '_' + i, name: BRANDS[(h >>> 13) % BRANDS.length], sector: sc.id, users, ask, mi: q });
  }
  return n;
}
function newDiv(o: any) {
  const d = {
    id: 'd' + (S.divSeq = (S.divSeq || 0) + 1),
    name: o.name,
    sector: o.sector,
    users: o.users,
    lvl: 0,
    own: 100,
    from: o.from,
    born: S.mi,
    city: o.city || S.city,
  };
  (S.divs = S.divs || []).push(d);
  return d;
}
function gReq() {
  if (S.phase !== 'hq') return 'not now';
  return null;
}
function ventureCost() {
  return 1500000 + 600000 * (S.divs || []).length;
}
/* second businesses that fit the first: they share customers, shelves or fleets, so they grow faster */
const FIT: any = {
  qcom: [
    ['chips', 'Your own snack brand on your own shelves'],
    ['logistics', "Your delivery fleet can carry other companies' parcels"],
    ['food', 'Hot food from the kitchens next to your dark stores'],
  ],
  food: [
    ['qcom', 'Groceries on the same delivery app'],
    ['chips', 'Packaged snacks under your brand'],
    ['coffee', 'Coffee for the people who already order lunch from you'],
  ],
  upi: [
    ['saas', 'Billing software for the shops already on your app'],
    ['prop', 'Rent payments through your app'],
  ],
  saas: [
    ['upi', 'Payments built into your billing software'],
    ['edtech', "Training for your customers' staff"],
  ],
  edtech: [
    ['saas', 'Software for the schools you already sell to'],
    ['health', 'Health checks for students'],
  ],
  razor: [
    ['skincare', 'Skincare for the same customers'],
    ['shoes', 'A second brand on the same shelves'],
  ],
  skincare: [
    ['razor', 'Grooming for the same customers'],
    ['coffee', 'Another brand for your online store'],
  ],
  chips: [
    ['qcom', 'Your own delivery for your snacks'],
    ['coffee', 'A drinks range next to your chips'],
  ],
  coffee: [
    ['chips', 'Snacks to go with the coffee'],
    ['food', 'Cafés that serve hot food'],
  ],
  shoes: [
    ['skincare', 'A second brand for the same buyers'],
    ['razor', 'Grooming on the same shelves'],
  ],
  health: [
    ['qcom', 'Medicine delivery in minutes'],
    ['saas', 'Software for the clinics you work with'],
  ],
  ev: [
    ['logistics', 'Delivery fleets that run on your vehicles'],
    ['solar', 'Charging from your own solar'],
  ],
  logistics: [
    ['qcom', 'Your own quick-delivery app'],
    ['ev', 'Electric vehicles for your fleet'],
  ],
  agri: [
    ['chips', "Snacks made from your farmers' crops"],
    ['food', 'Fresh produce for kitchens'],
  ],
  prop: [
    ['saas', 'Software for the builders you list'],
    ['solar', 'Rooftop solar for the homes you sell'],
  ],
  solar: [
    ['ev', 'Charging stations for electric vehicles'],
    ['prop', 'Homes built with solar'],
  ],
};
/** Ideas for a second business that fit this one. */
export function ventureFits() {
  if (!S || S.phase !== 'hq') return [];
  const have = new Set((S.divs || []).map((d: any) => d.sector));
  return (FIT[S.sector] || [])
    .filter(([id]: any) => LIVE().some((x) => x.id === id) && !have.has(id) && id !== S.sector)
    .map(([id, why]: any) => ({ id, name: SECT(id).name, why }));
}
function startVenture(a: any) {
  const e: any = gReq();
  if (e) return e;
  if ((S.divs || []).length >= MAXDIV) return toast(`A group can hold ${MAXDIV} companies`) || 'full';
  if (!LIVE().some((x) => x.id === a.sector)) return 'bad sector';
  const c = ventureCost();
  if (S.cash < c) return toast(`Starting a new company costs ${money(c)}`) || 'cash';
  S.cash -= OUT(c, 'venture', 'Started a new company');
  const sc = SECT(a.sector),
    d: any = newDiv({
      name: (a.name && String(a.name).trim().slice(0, 22)) || sc.co,
      sector: sc.id,
      users: 60,
      from: 'venture',
    });
  if ((FIT[S.sector] || []).some(([id]: any) => id === sc.id)) d.fit = 1;
  stat('venture');
  log(`You started a second company: ${d.name} (${sc.name.toLowerCase()}).`, 'good');
  toast(`${d.name} is born`);
  celebrate('venture', `${d.name} is born!`, `A new ${sc.name.toLowerCase()} company joins your group`, 'build');
  addAlbum('venture' + d.id, `Started ${d.name}`);
}
function addAlbum(id: any, t: any) {
  S.album = S.album || [];
  if (!S.album.some((a: any) => a.id === id)) {
    S.album.push({ id, t, mi: S.mi, sy: S.sy, sm: S.sm });
    if (S.album.length > 40) S.album.shift();
  }
}
function acquire(a: any) {
  const e: any = gReq();
  if (e) return e;
  if ((S.divs || []).length >= MAXDIV) return toast(`A group can hold ${MAXDIV} companies`) || 'full';
  const o = offers().find((x) => x.k === (a.k | 0));
  if (!o) return 'no offer';
  if (S.acqDone && S.acqDone.includes(o.id)) return 'taken';
  const pay = a.pay === 'stock' ? 'stock' : 'cash';
  let price = o.ask;
  if (pay === 'cash') {
    if (S.cash < price) return toast(`They want ${money(price)} in cash`) || 'cash';
    S.cash -= OUT(price, 'acquire', 'Acquisition paid in cash');
  } else {
    if (!S.val) return toast('Raise a round first: stock needs a valuation') || 'no stock';
    const f = Math.min(0.25, price / (S.val * 1.0));
    capInit();
    dilute(f);
    S.cap!.push({ n: o.name + ' founders', p: f * 100, kind: 'common' });
    syncOwn();
  }
  (S.acqDone = S.acqDone || []).push(o.id);
  const d = newDiv({ name: o.name, sector: o.sector, users: o.users, from: 'acquired' });
  stat('acquire');
  S.hype = clamp(S.hype + 6);
  log(
    `You acquired ${o.name} for ${money(price)}${pay === 'stock' ? ' in stock' : ''}. +${fmt(o.users)} ${U()}.`,
    'good',
  );
  celebrate('acq', 'Acquisition!', `${o.name} joins your group`, 'raise');
  addAlbum('acq' + o.id, `Acquired ${o.name}`);
}
function mergeDiv(a: any) {
  const e: any = gReq();
  if (e) return e;
  const d = divById(a.id);
  if (!d) return 'no unit';
  const c = Math.round(150000 + d.users * 20);
  if (S.cash < c) return toast(`Merging costs ${money(c)}`) || 'cash';
  S.cash -= OUT(c, 'venture', 'Merger costs');
  if (S.sharedUnit?.id === d.id) delete S.sharedUnit;
  const add = Math.min(cap() - S.users, Math.round(d.users * 0.75 * RCH()));
  S.users += Math.max(0, add);
  S.hype = clamp(S.hype + 4);
  mood(-4, 'A business merged in');
  S.divs = S.divs.filter((x: any) => x !== d);
  stat('merge');
  log(`${d.name} merged into ${S.co}. +${fmt(Math.max(0, add))} ${U()} after integration.`, 'good');
  celebrate('merge', 'Merger complete!', `${d.name} is now part of ${S.co}`, 'raise');
  addAlbum('merge' + d.id, `Merged ${d.name} into the core`);
}
function rebrand(a: any) {
  const e: any = gReq();
  if (e) return e;
  if (!(S.divs || []).length) return toast('Rebrand as a group once you own a second company') || 'need unit';
  const nm2 = String(a.name || '')
    .trim()
    .slice(0, 24);
  if (nm2.length < 3) return toast('Pick a name with at least 3 letters') || 'bad name';
  if (nm2 === S.co) return 'same';
  const c = 500000;
  if (S.cash < c) return toast(`A rebrand costs ${money(c)}`) || 'cash';
  S.cash -= OUT(c, 'brand', 'Rebrand');
  S.main = S.main || S.co;
  S.co = nm2;
  S.hold = nm2;
  S.hype = clamp(S.hype + 8);
  stat('rebrand');
  log(`${S.main} is now a business of ${nm2}. New group name, same ambition.`, 'good');
  celebrate('rebrand', `${nm2}`, `The group is born. ${S.main} becomes one of its brands`, 'raise');
  addAlbum('rebrand' + nm2, `Became ${nm2}`);
}
function spinoff(a: any) {
  const e: any = gReq();
  if (e) return e;
  const d = divById(a.id);
  if (!d) return 'no unit';
  if (d.users < 4000) return toast('A unit needs 4,000 customers to list') || 'small';
  if (d.own <= 50) return toast('You already hold the minimum stake') || 'min';
  const sold = 25,
    gain = Math.round(((divValue(d) * sold) / 100) * 1.1);
  d.own -= sold;
  d.listed = 1;
  S.cash += IN(gain, 'assets', 'Spin-off: shares sold');
  S.fin.cur.raised += gain;
  S.hype = clamp(S.hype + 6);
  stat('spinoff');
  log(`${d.name} listed on the exchange. You sold ${sold}% for ${money(gain)} and keep ${d.own}%.`, 'good');
  celebrate('spin', `${d.name} is listed!`, `You raised ${money(gain)} and keep ${d.own}%`, null);
}
function divest(a: any) {
  const e: any = gReq();
  if (e) return e;
  const d = divById(a.id);
  if (!d) return 'no unit';
  const gain = Math.round(((divValue(d) * d.own) / 100) * 0.85);
  S.cash += IN(gain, 'assets', 'Business unit sold');
  S.fin.cur.raised += gain;
  S.divs = S.divs.filter((x: any) => x !== d);
  if (S.sharedUnit?.id === d.id) delete S.sharedUnit;
  stat('divest');
  log(`You sold ${d.name} for ${money(gain)}.`, 'good');
  toast(`Sold ${d.name}: +${money(gain)}`);
  snd('coin');
}
function closeDiv(a: any) {
  const e: any = gReq();
  if (e) return e;
  const d = divById(a.id);
  if (!d) return 'no unit';
  S.divs = S.divs.filter((x: any) => x !== d);
  if (S.sharedUnit?.id === d.id) delete S.sharedUnit;
  mood(-2, 'A business closed');
  log(`You shut down ${d.name}.`, 'bad');
  toast(`${d.name} closed`);
}
function investDiv(a: any) {
  const e: any = gReq();
  if (e) return e;
  const d = divById(a.id);
  if (!d) return 'no unit';
  if (d.lvl >= 5) return toast('Already at the top level') || 'max';
  const c = 400000 * (1 + d.lvl);
  if (S.cash < c) return toast(`This costs ${money(c)}`) || 'cash';
  S.cash -= OUT(c, 'venture', `Invested in ${d.name}`);
  d.lvl++;
  log(`${d.name} upgraded to level ${d.lvl}.`, 'good');
  toast(`${d.name} level ${d.lvl}`);
  snd('build');
}
function targets() {
  const q = Math.floor((S.mi || 0) / 3),
    n = [];
  for (let i = 0; i < 2; i++) {
    const h = hh('hos', q * 10 + i),
      sc = LIVE()[h % LIVE().length],
      users = Math.round((3000 + ((h >>> 4) % 6000)) * (1 + Math.min(6, mrr() / 3e6))),
      ask = Math.round((users * sc.vpu * 12 * (4.2 + ((h >>> 9) % 15) / 10)) / 1000) * 1000;
    n.push({
      k: i,
      id: 'h' + q + '_' + i,
      name: BRANDS[(h >>> 13) % BRANDS.length] + ' Corp',
      sector: sc.id,
      users,
      ask,
      mi: q,
    });
  }
  return n;
}
/* ---- buy your rival ----
   The rival you have been fighting can be bought: the price follows how strong they are and how big you are, and
   their board says yes when they are weak and you have buzz and cash to spare (a fixed bar, no roll). Yes: their
   customers move over across six months, and how many stay depends on your support, your service and your room
   when they arrive (merger.ts); a hype boost and a merger that tires the team; a new, smaller rival turns up later.
   No: the bankers' fees are gone and the rival, warned, gets a little stronger. Once a year at most. */
export function buyRivalInfo() {
  if (!S || S.phase !== 'hq' || !S.rival || !S.rival.n) return null;
  const r = S.rival,
    str = r.str || 0.3,
    yr = Math.max(mrr(), 1e5) * 12;
  // years of agreements kept with them make them easier to buy, and ones the founder broke make them harder
  const ask = Math.round((yr * (1.5 + 5 * str) * rivalPrice()) / 1e5) * 1e5,
    ch = Math.max(
      0.15,
      Math.min(
        0.8,
        0.25 +
          rivalEar() +
          (0.6 - str) * 0.8 +
          S.hype / 400 +
          Math.min(0.1, (S.cash / ask - 1) * 0.05) +
          (S.goal || 0) * 0.02,
      ),
    ),
    gain = Math.round(Math.min(40, 8 + 30 * str));
  const wait = Math.max(0, (S.buyRivalAt ?? -99) + 12 - (S.mi || 0));
  const mv = mergerPlan(r.n, gain);
  return {
    name: r.n,
    brings: mv.pool,
    shared: Math.round(mv.shared * 100),
    months: MERGE.months,
    ask,
    odds: Math.round(ch * 100),
    gain,
    fee: Math.round(ask * 0.1),
    wait,
    ok: !wait && S.cash >= ask && (S.goal || 0) >= 1,
    needRound: !((S.goal || 0) >= 1),
  };
}
function buyRival__() {
  const b = buyRivalInfo();
  if (!b) return 'no rival';
  if (b.needRound) return toast('Buying a rival needs investors behind you: raise your Series A first.') || 'round';
  if (b.wait)
    return (
      toast(`${b.name}'s board will not take another offer for ${b.wait} month${b.wait === 1 ? '' : 's'}.`) || 'wait'
    );
  if (S.cash < b.ask) return toast(`${b.name} wants ${money(b.ask)} in cash`) || 'cash';
  S.buyRivalAt = S.mi || 0;
  const won = clears(b.odds, 50);
  if (won) {
    S.cash -= OUT(b.ask, 'acquire', `Bought ${b.name}`);
    // nobody moves on the day: the customers come over across the next months, and the company they arrive at decides
    // how many stay (lib/engine/merger.ts)
    const mv = mergerBegin(b.name, b.gain);
    S.hype = clamp(S.hype + 8);
    mood(-4, 'A company bought');
    stat('hostile');
    log(
      `You bought ${b.name} for ${money(b.ask)}. ${fmt(mv.pool)} ${U()} who are new to you move over across the next ${MERGE.months} months.`,
      'good',
    );
    celebrate('acq', 'Rival bought!', `${b.name} is part of ${S.co} now`, 'raise');
    addAlbum('buyriv' + (S.mi || 0), `Bought ${b.name}`);
    const o = b.name;
    if (S.handover?.rival === o && ['open', 'lost'].includes(S.handover.stage)) {
      S.handover.stage = 'cancelled';
      S.handover.line = 'Buying ' + o + ' ended the fight for those customers.';
    }
    let n = RIV();
    for (let j = 0; j < 6 && n === o; j++) n = RIV();
    S.rival = { ...rivalS(), n, str: 0.2 };
    inboxAdd({
      from: 'Market news',
      title: `${n} wants to be the next ${o}`,
      text: `With ${o} gone, ${n} has raised money to take its place. They are small for now.`,
      learn: 'Buying a rival removes one competitor, not competition. Someone always moves into the space you cleared.',
    });
  } else {
    const fee = b.fee;
    S.cash -= OUT(fee, 'acquire', `Bankers' fees: failed bid for ${b.name}`);
    S.rival.str = Math.min(0.95, (S.rival.str || 0.3) + 0.05);
    S.hype = clamp(S.hype - 3);
    log(`${b.name}'s board turned you down. The ${money(fee)} in bankers' fees is gone, and they are warned.`, 'bad');
    toast(`${b.name} said no`);
  }
  save();
  render();
  return null;
}
function hostile__(a: any) {
  const e: any = gReq();
  if (e) return e;
  if ((S.divs || []).length >= MAXDIV) return toast(`A group can hold ${MAXDIV} companies`) || 'full';
  if (!S.val) return toast('Raise a round first: a bid needs backers') || 'no stock';
  const o = targets().find((x) => x.k === (a.k | 0));
  if (!o) return 'no target';
  if (S.acqDone && S.acqDone.includes(o.id)) return 'taken';
  if (S.cash < o.ask) return toast(`A hostile bid needs ${money(o.ask)} in cash`) || 'cash';
  (S.acqDone = S.acqDone || []).push(o.id);
  const ch = Math.max(
    0.2,
    Math.min(0.8, 0.3 + S.hype / 300 + Math.min(0.2, (S.cash / o.ask - 1) * 0.08) + (S.morale - 50) / 400),
  );
  if (clears(ch)) {
    S.cash -= OUT(o.ask, 'acquire', `Takeover of ${o.name}`);
    const d = newDiv({ name: o.name, sector: o.sector, users: o.users, from: 'takeover' });
    d.lvl = 1;
    stat('hostile');
    S.hype = clamp(S.hype + 10);
    mood(-6, 'A takeover');
    log(`Hostile takeover of ${o.name} succeeded for ${money(o.ask)}. +${fmt(o.users)} ${U()}.`, 'good');
    celebrate('acq', 'Takeover!', `${o.name} fell to your bid`, 'raise');
    addAlbum('hos' + o.id, `Took over ${o.name}`);
  } else {
    const fee = Math.round(o.ask * 0.1);
    S.cash -= OUT(fee, 'acquire', `Failed takeover bid for ${o.name}: fees`);
    S.hype = clamp(S.hype - 6);
    log(`${o.name} fought off your bid. Lawyers and bankers cost ${money(fee)}.`, 'bad');
    toast(`Bid failed: -${money(fee)}`);
    snd('bad');
  }
}
function mergeEq(a: any) {
  const e: any = gReq();
  if (e) return e;
  if ((S.divs || []).length >= MAXDIV) return 'full';
  if (!S.val) return 'no stock';
  const f = 0.2 + Math.min(0.1, UB() / 4e5);
  capInit();
  dilute(f);
  S.cap!.push({ n: 'Merger partners', p: f * 100, kind: 'common' });
  syncOwn();
  const sc = SECT((a && a.sector) || S.sector),
    d = newDiv({
      name: (a && a.name) || BRANDS[hh('eq', S.mi) % BRANDS.length],
      sector: sc.id,
      users: Math.round(Math.max(1500, UB() * 0.7)),
      from: 'merger',
    });
  d.lvl = 2;
  stat('mergeEq');
  S.hype = clamp(S.hype + 10);
  log(
    `Merger of equals: ${d.name} joins ${S.co}. You gave up ${Math.round(f * 100)}% and gained ${fmt(d.users)} ${U()}.`,
    'good',
  );
  celebrate('merge', 'Merger of equals!', `${d.name} and ${S.co} become one group`, 'raise');
  addAlbum('eq' + d.id, `Merged with ${d.name}`);
}
function defend(kind: any) {
  if (kind === 'knight') {
    if (!S.val) return;
    const f = 0.15,
      c = Math.round(S.val * f * 0.9);
    S.cash += IN(c, 'fund', 'White knight investment');
    S.fin.cur.raised += c;
    capInit();
    dilute(f);
    S.cap!.push({ n: 'White knight fund', p: f * 100, kind: 'common' });
    syncOwn();
    S.hype = clamp(S.hype + 8);
    log(`A friendly fund bought ${Math.round(f * 100)}% for ${money(c)}. The raider walked away.`, 'good');
  } else if (kind === 'pill') {
    const c = Math.min(S.cash, 800000);
    S.cash -= OUT(c, 'legal', 'Poison pill defence');
    S.hype = clamp(S.hype + 6);
    mood(4, 'A raider sent away');
    log(`Poison pill adopted (${money(c)} in legal fees). The raider backed off.`, 'good');
  }
}
function groupInfo(state: any) {
  const sv = S;
  setS(state);
  try {
    return {
      units: (S.divs || []).map((d: any) => ({
        ...d,
        rev: Math.round(d.users * divVpu(d) * (d.own / 100)),
        value: divValue(d),
        cap: Math.round(divCap(d)),
        up: 400000 * (1 + d.lvl),
        merge: Math.round(150000 + d.users * 20),
        sname: SECT(d.sector).name,
      })),
      targets: targets()
        .filter((o) => !(S.acqDone || []).includes(o.id))
        .map((o) => ({ ...o, sname: SECT(o.sector).name })),
      offers: offers()
        .filter((o) => !(S.acqDone || []).includes(o.id))
        .map((o) => ({ ...o, sname: SECT(o.sector).name })),
      ventureCost: ventureCost(),
      syn: syn(),
      main: S.main || null,
      hold: S.hold || null,
      max: MAXDIV,
      rev: divRev(),
      total: mrr(),
    };
  } finally {
    setS(sv);
  }
}
function cinema() {
  if (S.phase === 'intro' || QUIET) return;
  S.msd = S.msd || {};
  monthGoal();
  goalCheck();
  surpriseTick();
  for (const [n, cm, t] of MS) {
    const id = 'u' + n;
    if (n === 1 && S.workplace && !S.firstOrder && S.mi === 0) continue;
    if (S.users >= n && !S.msd[id]) {
      S.msd[id] = 1;
      if (S.phase === 'hq' || n >= 100) celebrate('users', t, `${S.co} is growing`, cm);
    }
  }
  const rv = arr();
  if (rv >= 1e7 && !S.msd.a1c) {
    S.msd.a1c = 1;
    celebrate('arr', '₹1 crore ARR!', 'You are a real business now', 'raise');
  }
  if (rv >= 1e8 && !S.msd.a10c) {
    S.msd.a10c = 1;
    celebrate('arr', '₹10 crore ARR!', 'Investors are calling');
  }
  if ((S.team || 0) >= 10 && !S.msd.t10) {
    S.msd.t10 = 1;
    celebrate('team', 'A team of 10!', 'Your first real office party');
  }
  if (S.val >= UNICORN && !S.msd.uni) {
    S.msd.uni = 1;
    celebrate('unicorn', 'UNICORN!', 'A billion-dollar company');
  }
  // founder's album: remember the big moments
  S.album = S.album || [];
  const add = (id: any, t: any) => {
    if (!S.album.some((a: any) => a.id === id)) {
      S.album.push({ id, t, mi: S.mi, sy: S.sy, sm: S.sm });
      if (S.album.length > 40) S.album.shift();
    }
  };
  if (S.msd.u1) add('u1', 'First paying customer');
  if (S.msd.u100) add('u100', '100 customers');
  if (S.msd.u1000) add('u1000', '1,000 customers');
  if (S.msd.u10000) add('u10000', '10,000 customers');
  if (S.msd.a1c) add('a1c', '₹1 crore ARR');
  if (S.msd.t10) add('t10', 'Team of 10');
  if (S.msd.uni) add('uni', 'Became a unicorn');
  if (S.ch != null && S.ch > 0)
    for (let i = 1; i <= S.ch && i < CHAPTERS.length; i++) add('ch' + i, 'Chapter ' + i + ': ' + CHAPTERS[i - 1].title);
}
const streakN = () => S.streak || 0;
const int = (v: any, lo: any, hi: any): any => {
  const n = Math.floor(Number(v));
  return Number.isFinite(n) && n >= lo && n <= hi ? n : null;
};
/* 'quiz': the Playbook question after a filing is an offer, not a gate. Closing it skips the question (no reward, no penalty). */
const INFO = [
  'need',
  'unlock',
  'goal',
  'evout',
  'pitchfail',
  'dd',
  'daily',
  'qres',
  'listed',
  'raided',
  'deck',
  'yearend',
  'quiz',
];
function collectAll() {
  let c = 0,
    u = 0;
  S.b.forEach((b: any) => {
    if (!b.lvl || b.up || !b.s) return;
    const p = prod(b);
    if (!p) return;
    if (p.u === '₹') {
      c += b.s;
      S.cash += IN(b.s, 'collect', 'Collected from buildings');
      S.fin.cur.rev += b.s;
    } else {
      const add = Math.max(0, Math.min(b.s, cap() - S.users));
      S.users += add;
      u += add;
    }
    b.s = 0;
  });
  if (c || u) {
    stat('collect');
    snd('coin');
    toast(`Collected ${money(c)}${u ? ' and ' + fmt(u) + ' ' + U() : ''}`);
  }
}
/* ---------- story arcs: multi-part scenarios that remember what you chose ----------
   Each step is an event with an arc label, a few lines of dialogue from the cast, and choices that set a flag.
   Later steps check those flags (and how many months have passed), so consequences arrive when you have half forgotten them. */
const fl = (k: any) => S.flags && S.flags[k];
const GX = {
  S: () => S,
  fl: (k: any) => fl(k),
  ago: (k: any) => ago(k),
  mom: () => mom(),
  runwayM: () => runwayM(),
  netBurn: () => netBurn(),
  cname: (id: any) => castName(S, id),
  fmt: (v: any) => fmt(v),
  money: (v: any) => money(v),
  prod: () => PROD(),
  price: () => unitPrice(),
  units: () => {
    const r = lastM();
    return unitsOf(r ? r.rev : mrr());
  },
  mrr: () => {
    const r = lastM();
    return r ? r.rev : mrr();
  },
  heads: () => heads(),
  staffN: () => staffN(),
  payroll: () => payroll(),
  arch: () => ARCH(),
  makerSide: () => makerSide(),
};
/* Story arcs and their epilogue lines live in separate files that only the server loads (content.ts
   registers them), so the browser doesn't download the whole story. */

/** Server-side content (content.ts): HQ events the browser never draws. Added once, after the built-in ones. */
export function registerEvents(list: any) {
  if ((H as any).__more) return;
  (H as any).__more = 1;
  H.push(...list);
}
export function registerContent(make: any) {
  const r = make(GX);
  setSTORY(r.arcs || []);
  setSTORY_EPI(r.epilogues || []);
}
const ago = (k: any) => (S.mi || 0) - ((S.flags && S.flags[k + 'At']) ?? -999);
export const TWA = [...twistArcs(GX), ...jobArcs(GX)];
export const ARCS = [
  /* 1. The whale customer: a pilot, procurement, then the contract */
  {
    id: 'wh1',
    arc: ['The whale', 1, 3],
    when: () => S.goal >= 1 && !fl('whale'),
    title: (x: any) => (x.grp === 'goods' ? "The country's biggest store chain calls" : 'A big bank wants a pilot'),
    lines: [
      [
        'rohan',
        'Big news. One of the largest companies in the country wants to try you. This could double your revenue.',
      ],
      ['priya', 'Or eat our whole roadmap. Their last vendor built custom features for a year and then got dropped.'],
    ],
    text: 'They want a three-month pilot, custom features, and their own security review. They have not mentioned paying for any of it.',
    c: [
      {
        l: 'Say yes to a free pilot',
        fx: { morale: -4, hype: 6 },
        flag: { whale: 'free' },
        t: 'Two engineers now work only for them. Everyone else covers the gap.',
      },
      {
        l: 'Offer a paid pilot instead',
        odds: 0.6,
        win: {
          fx: { cashPct: 4, hype: 4 },
          flag: { whale: 'paid' },
          t: 'They grumble, then sign a small paid pilot. Money on the table changes how seriously they take you.',
        },
        lose: {
          fx: { hype: -3 },
          flag: { whale: 'lost' },
          t: 'They go with a bigger, cheaper rival. Rohan sighs loudly on the call.',
        },
      },
      {
        l: 'Turn it down and stay focused',
        fx: { morale: 4 },
        flag: { whale: 'no' },
        t: 'The team is relieved. Rohan is not.',
      },
    ],
  },
  {
    id: 'wh2',
    arc: ['The whale', 2, 3],
    when: () => ['free', 'paid'].includes(fl('whale')) && ago('whale') >= 3,
    title: () => 'Procurement wants 25% off',
    lines: [
      ['you', 'The pilot went well. Their team loves it.'],
      [
        'rohan',
        'Their procurement team does not care. They want 25% off, payment in 120 days and unlimited liability if anything breaks.',
      ],
    ],
    text: 'Signing on these terms would make them your biggest customer and your biggest risk at the same time.',
    c: [
      {
        l: 'Sign it. Biggest logo we will ever get.',
        fx: { usersPct: 12, hype: 10, cashPct: -6 },
        flag: { whale2: 'signed' },
        t: 'The logo goes on your homepage. The money will not arrive for four months.',
      },
      {
        l: 'Push back: 10% off, 45 days, capped liability',
        odds: () => (fl('whale') === 'paid' ? 0.7 : 0.4),
        win: {
          fx: { usersPct: 10, hype: 8 },
          flag: { whale2: 'fair' },
          t: 'They agree. You just learned that the person who asks first does not set the price.',
        },
        lose: {
          fx: { hype: -6, morale: -4 },
          flag: { whale2: 'gone' },
          t: 'They walk. Two engineers spent three months on features nobody else wants.',
        },
      },
      {
        l: 'Walk away',
        fx: { morale: -2 },
        flag: { whale2: 'gone' },
        t: 'Painful, but you keep your terms and your sanity.',
      },
    ],
  },
  {
    id: 'wh3',
    arc: ['The whale', 3, 3],
    when: () => fl('whale2') === 'signed' && ago('whale2') >= 4,
    title: () => 'The whale is late paying, and wants more',
    lines: [
      ['priya', 'They have not paid a single invoice. Now they want a new module by next quarter.'],
      [
        'meera',
        'I have seen this movie. Big customers squeeze small vendors until they break. Decide what you will not do.',
      ],
    ],
    text: 'Their unpaid invoices are now a real hole in your cash. Their new request would take your whole team.',
    c: [
      {
        l: 'Pause the new work until they pay',
        odds: 0.65,
        win: { fx: { cashPct: 12, morale: 6 }, t: 'The money arrives within a week. They respect you more for it.' },
        lose: { fx: { usersPct: -8, hype: -8 }, t: 'They leave and badmouth you to their industry friends.' },
      },
      {
        l: 'Build it anyway to keep them happy',
        fx: { morale: -12, cashPct: 6 },
        t: 'They pay, eventually. Your own roadmap slips a full quarter and two people burn out.',
      },
    ],
  },

  /* 2. The data leak */
  {
    id: 'dl1',
    arc: ['The leak', 1, 3],
    when: () => S.goal >= 1 && !fl('leak') && S.mi >= 10,
    title: () => 'A stranger found your customer data',
    lines: [
      [
        'priya',
        'A security researcher emailed. One of our databases was open to the internet for six days. Names, phone numbers, order history.',
      ],
      ['you', 'How many customers?'],
      ['priya', 'All of them.'],
    ],
    text: 'Nobody else seems to have found it yet. The researcher is asking for a bug bounty and says they will publish in 30 days.',
    c: [
      {
        l: 'Fix it, pay the bounty, tell every customer',
        fx: { hype: -8, morale: 2, cashPct: -2 },
        flag: { leak: 'open' },
        t: 'An awkward email to every customer. Some leave. Most write back to say thank you for telling them.',
      },
      {
        l: 'Fix it quietly and pay the researcher to stay quiet',
        fx: { cashPct: -3 },
        flag: { leak: 'quiet' },
        t: 'The hole is closed. Nobody outside knows. For now.',
      },
      {
        l: 'Fix it and ignore the researcher',
        fx: {},
        flag: { leak: 'ignore' },
        t: 'The database is closed. The researcher stops replying.',
      },
    ],
  },
  {
    id: 'dl2',
    arc: ['The leak', 2, 3],
    when: () => fl('leak') === 'quiet' && ago('leak') >= 5,
    title: () => 'A journalist is calling about the leak',
    lines: [
      ['kabir', 'Saw the headline about your data leak. Rough week. Our team is happy to welcome your customers.'],
      ['rohan', 'Why am I reading about this in the news? Why did the board not know?'],
    ],
    text: 'The researcher went to the press anyway, with your payment emails. The story is now about the cover-up, not the bug.',
    c: [
      {
        l: 'Apologise publicly and explain everything',
        fx: { hype: -14, usersPct: -6, morale: -4 },
        t: 'A brutal week. Honesty late is still better than never.',
      },
      {
        l: 'Say "no evidence of misuse" and move on',
        odds: 0.35,
        win: { fx: { hype: -6 }, t: 'The story fades faster than you feared.' },
        lose: {
          fx: { hype: -22, usersPct: -12, cashPct: -8 },
          t: 'The regulator opens an inquiry. Customers leave in waves.',
        },
      },
    ],
  },
  {
    id: 'dl3',
    arc: ['The leak', 3, 3],
    when: () => fl('leak') === 'ignore' && ago('leak') >= 4,
    title: () => "Your customers' data is for sale",
    lines: [
      ['priya', 'Someone copied the database before we closed it. It is being sold online.'],
      ['amma', 'A man called me asking for an "OTP to verify my order". Is this your company?'],
    ],
    text: 'Customers are getting scam calls. The regulator wants a full report in 72 hours.',
    c: [
      {
        l: 'Full disclosure, free fraud protection for customers',
        fx: { hype: -16, cashPct: -10, morale: -6 },
        t: 'Expensive and humbling. Trust starts to come back, slowly.',
      },
      {
        l: 'Lawyer up and say as little as possible',
        fx: { hype: -24, usersPct: -15, cashPct: -6 },
        t: 'The fine is smaller than it could have been. The damage to your name is not.',
      },
    ],
  },
  {
    id: 'dl4',
    arc: ['The leak', 3, 3],
    when: () => fl('leak') === 'open' && ago('leak') >= 4,
    title: () => 'The leak you were honest about pays off',
    lines: [
      [
        'meera',
        "A bank's security team picked you because of how you handled that leak. Transparency is a sales pitch now.",
      ],
    ],
    text: 'A security blog wrote up your disclosure as a model for other startups.',
    c: [
      {
        l: 'Publish your security playbook',
        fx: { hype: 12, usersPct: 6 },
        t: 'Founders share it everywhere. Your brand gets a new word attached to it: trustworthy.',
      },
      { l: 'Stay quiet and keep building', fx: { morale: 4 }, t: 'The goodwill stays. You just do not cash it in.' },
    ],
  },

  /* 3. The brilliant jerk */
  {
    id: 'bj1',
    arc: ['The top seller', 1, 2],
    when: () => S.goal >= 1 && !fl('jerk') && S.mi >= 8 && st('rep') > 0,
    title: () => 'Your best salesperson is the problem',
    lines: [
      [
        'priya',
        'Our sales head closed 40% of our revenue last quarter. Three people have now complained about how he treats them. One cried in the stairwell.',
      ],
      ['you', 'He is the reason we hit the target.'],
      ['priya', 'He is also the reason two good people are interviewing elsewhere.'],
    ],
    text: 'HR has written complaints. He says he is "just direct". The quarter ends in three weeks.',
    c: [
      {
        l: 'Let him go now',
        fx: { morale: 10, hype: -4, usersPct: -4 },
        flag: { jerk: 'fired' },
        t: 'Revenue dips. The office feels lighter the next morning.',
      },
      {
        l: 'Final written warning and a coach',
        odds: 0.45,
        win: { fx: { morale: 4 }, flag: { jerk: 'fixed' }, t: 'He actually changes. Mostly.' },
        lose: { fx: { morale: -6 }, flag: { jerk: 'ignored' }, t: 'Two weeks of good behaviour, then back to normal.' },
      },
      {
        l: 'Protect him until the quarter ends',
        fx: { morale: -10 },
        flag: { jerk: 'ignored' },
        t: 'You hit the number. The two good people hand in their notice.',
      },
    ],
  },
  {
    id: 'bj2',
    arc: ['The top seller', 2, 2],
    when: () => fl('jerk') === 'ignored' && ago('jerk') >= 4,
    title: () => 'A legal notice about your workplace',
    lines: [
      [
        'meera',
        'A former employee has filed a harassment complaint, and named you for ignoring it. This is the part where founders learn culture is not a slide.',
      ],
    ],
    text: 'The complaint is public. Candidates are asking about it in interviews.',
    c: [
      {
        l: 'Settle, fire him, and hire an outside investigator',
        fx: { cashPct: -8, morale: 8, hype: -6 },
        t: 'Costly. The team sees you finally act.',
      },
      {
        l: 'Fight the complaint',
        odds: 0.3,
        win: { fx: { hype: -4 }, t: 'It is dismissed on a technicality. Nobody feels good about it.' },
        lose: {
          fx: { cashPct: -14, hype: -18, morale: -12 },
          t: 'You lose, publicly. Hiring becomes very hard for a year.',
        },
      },
    ],
  },

  /* 4. The temptation to inflate numbers */
  {
    id: 'fk1',
    arc: ['The numbers', 1, 2],
    when: () => S.goal >= 1 && S.goal < 4 && !S.listed && !fl('fake'),
    title: () => '"Everyone counts it that way"',
    lines: [
      [
        'rohan',
        'Before the partner meeting: count gross order value as revenue. Everyone does. Your number looks four times bigger.',
      ],
      ['priya', 'That is not our revenue. That is money that passes through us.'],
    ],
    text: 'The deck is due tomorrow. A bigger number could mean a much better valuation.',
    c: [
      {
        l: 'Show real revenue, explain the difference',
        fx: { morale: 4 },
        flag: { fake: 'honest' },
        t: 'The partners push hard on it. You hold the line.',
      },
      {
        l: 'Lead with the bigger number',
        fx: { hype: 8 },
        flag: { fake: 'inflated' },
        t: 'The partners lean forward. Your stomach turns a little.',
      },
    ],
  },
  {
    id: 'fk2',
    arc: ['The numbers', 2, 2],
    when: () =>
      fl('fake') && ago('fake') >= 6 && !S.listed /* auditors for a new round: a listed company has no round */,
    title: () => 'Due diligence on your numbers',
    lines: [['rohan', "The new lead investor's auditors are going line by line through your revenue."]],
    text: 'Every number in every deck you have sent is being checked against your bank statements.',
    c: [
      {
        l: () => (fl('fake') === 'honest' ? 'Hand over everything' : 'Hand over everything and hope'),
        odds: () => (fl('fake') === 'honest' ? 1 : 0.25),
        win: {
          fx: { hype: 8, morale: 4 },
          t: 'The auditors find nothing odd. They say it is rare. Your round closes faster.',
        },
        lose: {
          fx: { hype: -20, own: -4, morale: -8 },
          t: 'They found the gap between the deck and the bank. The round goes ahead at a punishing price, and the story spreads.',
        },
      },
      {
        l: 'Send only the pages they asked for',
        fx: { hype: -5 },
        con: ['the round takes longer, and they wonder what is on the other pages'],
        t: 'They note the gaps politely, in writing. The round goes on, slower.',
      },
    ],
  },

  /* 5. Going viral */
  {
    id: 'vr1',
    arc: ['Gone viral', 1, 2],
    when: () => S.mi >= 4 && !fl('viral'),
    title: () => 'A creator just made you famous',
    lines: [
      [
        'priya',
        'A creator with eight million followers posted a video about us. Traffic is up 30 times. The site is falling over.',
      ],
      ['kabir', 'Nice video. We have already bought ads on your brand name, by the way.'],
    ],
    text: "This could be the best week in your company's life, or the week everyone found out you could not keep up.",
    c: [
      {
        l: 'Spend whatever it takes to stay up',
        fx: { cashPct: -6, usersPct: 18, hype: 12 },
        flag: { viral: 'scaled' },
        t: 'Servers on fire, team on pizza, and a flood of new customers.',
      },
      {
        l: 'Turn on a waitlist',
        fx: { usersPct: 6, hype: 16 },
        flag: { viral: 'wait' },
        t: 'Scarcity makes it even hotter. Some people give up waiting.',
      },
      {
        l: 'Ride it out',
        odds: 0.4,
        win: { fx: { usersPct: 10, hype: 8 }, flag: { viral: 'lucky' }, t: 'The site limps through.' },
        lose: { fx: { hype: -10 }, flag: { viral: 'crash' }, t: '"Site down" becomes the meme instead of you.' },
      },
    ],
  },
  {
    id: 'vr2',
    arc: ['Gone viral', 2, 2],
    when: () => fl('viral') && fl('viral') !== 'crash' && ago('viral') >= 3,
    title: () => 'The viral customers are leaving',
    lines: [
      [
        'priya',
        'Half the people who came from the video have already stopped using us. They came for the video, not for us.',
      ],
    ],
    text: 'Your growth chart is a spike with a cliff after it. The board wants to know which line is real.',
    c: [
      {
        l: 'Win them back with a strong offer',
        fx: { cashPct: -4, usersPct: 6 },
        t: 'Some come back. You learn exactly what that loyalty cost.',
      },
      {
        l: 'Let them go and focus on the ones who stayed',
        fx: { morale: 4, hype: -4 },
        t: 'Smaller, but real. Your retention chart finally makes sense.',
      },
    ],
  },

  /* 6. A family emergency during a crunch */
  {
    id: 'fm1',
    arc: ['Home', 1, 2],
    when: () => false && S.goal >= 1 && S.mi >= 14 && !fl('home') /* family scenes are off */,
    title: () => 'Amma is in hospital',
    lines: [
      [
        'lakshmi',
        'Your mother fainted at the market. She is in hospital and asking for you. Do not panic, but come if you can.',
      ],
      ['rohan', 'The partner meeting is in two days. If you miss it, they will move on.'],
    ],
    text: 'Flights home leave tonight. The meeting is the most important one of the year.',
    c: [
      {
        l: 'Go home tonight',
        fx: { morale: 6, hype: -6 },
        flag: { home: 'went' },
        t: 'You hold her hand while she complains about the hospital food. The meeting gets moved, barely.',
      },
      {
        l: 'Stay for the meeting, go right after',
        odds: 0.5,
        win: {
          fx: { hype: 6 },
          flag: { home: 'stayed' },
          t: 'The meeting goes well. You get home two days later. She is fine, and pretends not to be hurt.',
        },
        lose: {
          fx: { morale: -8 },
          flag: { home: 'stayed' },
          t: 'You are distracted the whole meeting. It goes nowhere, and you missed being there.',
        },
      },
    ],
  },
  {
    id: 'fm2',
    arc: ['Home', 2, 2],
    when: () => fl('home') && ago('home') >= 6,
    title: () => 'A letter from home',
    lines: [
      ['amma', ''],
      ['you', ''],
    ],
    text: '',
    build: () =>
      fl('home') === 'went'
        ? {
            lines: [
              [
                'amma',
                'I told the whole family that my child flew home for me in the middle of a big deal. You are the most famous person in the family now.',
              ],
            ],
            text: 'A small parcel of home food arrives at the office. The team demolishes it in ten minutes.',
            c: [{ l: 'Call her tonight', fx: { morale: 10 }, t: 'An hour on the phone. Best hour of your month.' }],
          }
        : {
            lines: [['amma', 'Do not worry about me. I know how busy you are.']],
            text: 'She says it is fine. It is very clearly not fine.',
            c: [
              {
                l: 'Book a long weekend at home',
                fx: { morale: 8, hype: -2 },
                t: 'You switch your phone off for three days. The company survives.',
              },
              { l: 'Send flowers and keep working', fx: { morale: -4 }, t: 'She thanks you for the flowers.' },
            ],
          },
  },

  /* 7. An acqui-hire offer */
  {
    id: 'aq1',
    arc: ['The offer', 1, 1],
    when: () => S.goal >= 2 && !S.listed && !fl('acqui'),
    title: () => 'Big tech wants your team, not your company',
    lines: [
      [
        'rohan',
        'A giant tech company wants to hire your whole team. They would shut your product down. Everyone gets a big package. You get a fancy title.',
      ],
      ['priya', 'I did not leave my job to go back to one.'],
    ],
    text: 'Your investors would get their money back. Your customers would get a goodbye email.',
    c: [
      {
        l: 'Refuse. We are building something.',
        fx: { morale: 12, hype: 6 },
        flag: { acqui: 'no' },
        t: 'The team cheers. Rohan writes "noted" in the board chat.',
      },
      {
        l: 'Use the offer to raise at a higher price',
        odds: 0.5,
        win: {
          fx: { hype: 12, cashPct: 10, own: -3 },
          flag: { acqui: 'lever' },
          t: 'A rival investor matches the offer as a valuation. You keep your company and get the cash.',
        },
        lose: { fx: { hype: -6 }, flag: { acqui: 'lever' }, t: 'Both sides feel played and walk away.' },
      },
    ],
  },

  /* 8. A product recall (consumer goods) */
  {
    id: 'rc1',
    arc: ['The bad batch', 1, 2],
    grp: 'goods',
    when: () => S.mi >= 6 && !fl('recall'),
    title: () => 'A bad batch reached customers',
    lines: [
      [
        'priya',
        'A supplier changed an ingredient without telling us. We have 14 complaints, and one customer is posting photos.',
      ],
      ['kabir', 'Our products are made in our own facility, just saying.'],
    ],
    text: 'Around 3,000 units from that batch are already in homes and on shelves.',
    c: [
      {
        l: 'Recall everything and tell people why',
        fx: { cashPct: -8, hype: -4, morale: 4 },
        flag: { recall: 'yes' },
        t: 'An expensive weekend of pulling stock. Stores notice how fast you moved.',
      },
      {
        l: 'Replace for anyone who complains',
        fx: { cashPct: -2 },
        flag: { recall: 'quiet' },
        t: 'Cheap and quiet. The photos keep circulating.',
      },
    ],
  },
  {
    id: 'rc2',
    arc: ['The bad batch', 2, 2],
    grp: 'goods',
    when: () => fl('recall') && ago('recall') >= 4,
    title: () =>
      fl('recall') === 'yes' ? 'Your supplier wants a new contract' : 'A food inspector wants your batch records',
    build: () =>
      fl('recall') === 'yes'
        ? {
            lines: [['priya', 'Two big chains asked to stock us because of how we handled the recall.']],
            text: 'Your old supplier wants to keep the business at a discount.',
            c: [
              {
                l: 'Switch to a pricier, audited supplier',
                fx: { cashPct: -3, hype: 8, usersPct: 6 },
                t: 'Better quality and a story stores love.',
              },
              {
                l: 'Stay with the discount',
                odds: 0.6,
                win: { fx: { cashPct: 4 }, t: 'No more problems. For now.' },
                lose: { fx: { hype: -12, usersPct: -8 }, t: 'It happens again. This time nobody forgives you.' },
              },
            ],
          }
        : {
            lines: [['kabir', 'Heard a food inspector visited you. Good luck.']],
            text: 'An inspector traced complaints back to your products and wants your batch records.',
            c: [
              {
                l: 'Open your records and recall now',
                fx: { cashPct: -10, hype: -8 },
                t: 'Late, but done. A fine, and a lesson.',
              },
              {
                l: 'Say the records are incomplete',
                fx: { morale: -4 },
                pro: ['no fine today'],
                later: 'recordsFound',
                t: 'The inspector writes that down, slowly. Your factory team will not meet your eye.',
              },
            ],
          },
  },

  /* 9. The outage (tech) */
  {
    id: 'ou1',
    arc: ['The outage', 1, 2],
    grp: 'tech',
    when: () => S.mi >= 6 && !fl('outage'),
    title: () => 'You have been down for six hours',
    lines: [
      ['priya', 'A config change took everything down. We are restoring from backup. Six hours so far.'],
      ['you', 'How many customers noticed?'],
      ['priya', 'All of them. And Kabir is tweeting about uptime.'],
    ],
    text: "Your biggest customer's CEO is asking for a call. Social media is not kind.",
    c: [
      {
        l: 'Post live updates, then a full public write-up',
        fx: { hype: -4, morale: 4 },
        flag: { outage: 'open' },
        t: 'Engineers around the world read your write-up. Some of them apply for jobs.',
      },
      {
        l: 'Give everyone a month free',
        fx: { cashPct: -5, hype: 2 },
        flag: { outage: 'credit' },
        t: 'The angry emails turn polite.',
      },
      {
        l: 'Stay quiet until it is fixed',
        odds: 0.4,
        win: { fx: { hype: -1 }, flag: { outage: 'quiet' }, t: 'It is fixed before most people notice.' },
        lose: { fx: { hype: -10 }, flag: { outage: 'quiet' }, t: 'People fill the silence with the worst guesses.' },
      },
    ],
  },
  {
    id: 'ou2',
    arc: ['The outage', 2, 2],
    grp: 'tech',
    when: () => fl('outage') && ago('outage') >= 3,
    title: () => 'Customers ask: will it happen again?',
    lines: [
      ['priya', 'I want two engineers for a quarter to fix how we deploy. No new features.'],
      ['rohan', 'The board wants new features. Growth slowed after the outage.'],
    ],
    text: 'You can fix the foundations or chase the growth chart.',
    c: [
      {
        l: 'Give Priya the quarter',
        fx: { morale: 8, hype: -4 },
        t: 'Nothing exciting ships. Nothing breaks either, for a very long time.',
      },
      {
        l: 'Ship features, patch as you go',
        odds: 0.5,
        win: { fx: { usersPct: 6 }, t: 'Growth returns and the patches hold.' },
        lose: {
          fx: { usersPct: -10, hype: -12, morale: -6 },
          t: 'It happens again, worse. Two customers leave the same day.',
        },
      },
    ],
  },
];
/* ---------- real problems founders hit, and what they actually do about them: now in systems/founder-problems.ts ---------- */
import { FAM_WHO, arcDue, arcEvent, famMark, famOK, fits, noFam, setFlags } from './systems/founder-problems.ts';
/* ---------- endless play: public markets, going abroad, investing, future eras, succession, legacy and rankings ---------- */
export const no = (msg: any, c = 'no') => {
  toast(msg);
  return c;
};
function setOwn(v: any) {
  v = Math.round(v * 10) / 10;
  if (S.cap) {
    const me = S.cap.find((x: any) => x.kind === 'founder');
    const d = me!.p - v;
    me!.p = v;
    if (d > 0) {
      let o = S.cap.find((x: any) => x.n === 'Secondary buyers');
      if (!o) S.cap.push((o = { n: 'Secondary buyers', p: 0, kind: 'inv' }));
      o.p = Math.round((o.p + d) * 100) / 100;
    }
  }
  S.own = v;
}
const yearNow = () => (S.sy || CUR_Y) + Math.floor(((S.sm || 0) + (S.mi || 0)) / 12);
const founderAge = () => (S.age0 || 31) + Math.floor(((S.mi || 0) - (S.genAt || 0)) / 12);
const exchName = () => (PK ? PK.exchange : 'NSE and BSE');
const divsValue = () => (S.divs || []).reduce((a: any, d: any) => a + divValue(d), 0);
const coValue = () => (S.listed ? mcapNow() : Math.max(S.val || 0, Math.round(arr() * 6)));
const empireValue = () => coValue() + abroadValue() + divsValue();
const endQ = (e: any) => {
  (S.endQ = S.endQ || []).push(e);
  if (S.endQ.length > 4) S.endQ.shift();
};
export const pickName = (g: any, tag: any, month = S.mi) => {
  const ks = Object.keys(POOL),
    h = hh(tag, month),
    P = POOL[ks[h % ks.length]];
  return `${P[g][(h >>> 4) % P[g].length]} ${P.l[(h >>> 8) % P.l.length]}`;
};
export const surname = () =>
  String(S.name || '')
    .trim()
    .split(/\s+/)
    .slice(1)
    .join(' ') || POOL[Object.keys(POOL)[0]].l[hh('sur') % 8];
const unlockedEmpire = () => S.phase === 'hq' && (S.listed || S.wasListed || S.goal >= 3);

/* --- public markets: analysts, activists, taking the company private and listing again --- */
const analystRating = () =>
  !S.listed ? '' : S.beats >= 2 && S.px >= S.ipoPx ? 'Buy' : S.weak || S.px < S.ipoPx * 0.7 ? 'Sell' : 'Hold';
function afterQuarter(beat: any) {
  S.rating = analystRating();
  if (!beat && S.px < S.ipoPx * 0.8 && (S.qn || 0) - (S.actAt || -99) >= 4 && (S.qn || 0) >= 2) {
    S.actAt = S.qn;
    const fund = [
      'Granite Peak Capital',
      'Slate Wharf Partners',
      'Hornbeam Yard Activist Fund',
      'Sterling Lane Capital',
    ][hh('act', S.qn) % 4];
    endQ({
      title: 'An activist investor buys in',
      text: `${fund} has quietly bought 5% of ${S.co}. Their letter to the board says the stock is badly run and demands changes: cost cuts, a buyback and a seat at the table.`,
      c: [
        {
          l: 'Give them a board seat',
          fx: { pxPct: 6, hype: 3 },
          x: 'seat',
          t: 'The market likes the truce. You now have one more director to win over every quarter.',
        },
        {
          l: 'Adopt their plan: cut costs and buy back shares',
          fx: { pxPct: 9, morale: -12, opsPct: -10 },
          x: 'plan',
          t: 'The stock jumps. The office is quieter after the cuts.',
        },
        {
          l: 'Fight them in a proxy battle',
          odds: 0.5,
          win: { fx: { hype: 8, morale: 6 }, t: 'Shareholders back you. The activist sells and walks away.' },
          lose: {
            fx: { pxPct: -6, morale: -6 },
            x: 'lose',
            t: 'Shareholders side with the activist. They win two board seats.',
          },
        },
      ],
    });
  }
}
const privateValue = () => Math.max(mcapNow() * 1.25, Worth.backing(shareBooks()));
function takePrivateCost() {
  /* shareholders do not hand over a company for less than the cash and profits inside it */
  return Math.round((privateValue() * (100 - S.own)) / 100);
}
function goPrivate() {
  if (!S.listed) return 'not listed';
  const worth = privateValue(),
    cost = takePrivateCost(),
    mine = Math.round(cost * 0.25);
  if (S.cash < mine)
    return no(
      `You need ${money(mine)} in cash, a quarter of the ${money(cost)} buyout. A private equity partner funds the rest.`,
    );
  S.cash -= OUT(mine, 'buyback', 'Taking the company private');
  const pe = Math.round(((cost - mine) / worth) * 1000) / 10;
  S.cap = null;
  S.own = Math.round((100 - pe) * 10) / 10;
  S.val = Math.round(worth);
  S.listed = 0;
  S.sme = 0;
  S.wasListed = 1;
  S.privAt = S.mi;
  S.boardSeats = 2;
  S.weak = 0;
  S.beats = 0;
  S.rating = '';
  S.cap = null;
  log(
    `${S.co} is private again. You paid ${money(mine)} and a private equity partner funded the rest for ${pe}% of the company. You own ${S.own}%.`,
    'good',
  );
  celebrate('priv', 'Taken private', `You bought out the public shareholders. You own ${S.own}%.`);
  save();
  render();
}
function relist() {
  if (S.listed || !S.wasListed) return 'not now';
  if (S.mi - (S.privAt || 0) < 12)
    return no('Investors want at least a year of private results before a second listing');
  S.pop = Math.round(-5 + dice('listing') * 30);
  S.mcap = Math.round(Math.max(S.val || 0, arr() * 8) * (1 + S.pop / 100));
  const raise = Math.round(S.mcap * 0.1);
  S.cash += IN(raise, 'fund', 'Relisting: new shares sold');
  if (S.fin && S.fin.cur) S.fin.cur.raised += raise;
  if (S.cap) {
    dilute(0.1);
    S.cap.push({ n: 'Public shareholders', p: 10, kind: 'public' });
    syncOwn();
  } else S.own = Math.round(S.own * 0.9 * 10) / 10;
  S.relists = (S.relists || 0) + 1;
  goPublic();
  log(`Second listing: you sold 10% of ${S.co} and raised ${money(raise)}.`, 'good');
}
function cashOut() {
  if (S.phase !== 'hq' || !(S.listed || S.goal >= 3)) return 'not now';
  if (S.own <= 10) return no('You would lose control of the company. Keep at least 10%.');
  const v = S.listed ? mcapNow() * 0.98 : coValue() * 0.85,
    amt = Math.round(v / 100);
  setOwn(S.own - 1);
  S.pcash = (S.pcash || 0) + amt;
  if (S.listed) {
    S.px = Math.round(S.px * 0.99 * 100) / 100;
    S.mcap = mcapNow();
  }
  log(`You sold 1% of ${S.co} for ${money(amt)} of your own money. You now own ${S.own}%.`);
  toast(`+${money(amt)} to your own account`);
  snd('coin');
  save();
  render();
}

/* --- going abroad: a subsidiary in another country, set up by that country's rules --- */
const AB_STEPS = ['incorp', 'bank', 'gst', 'tm'];
const homeC = () => CTRY || 'in';
/* Another country's own names (India, its GST, its filings) must not be rewritten by this country's word list
   (which turns India into America for a US company): a word joiner inside each word stops the swap and is invisible. */
const noLT = (t: any) => (CTRY === 'in' ? t : String(t || '').replace(/\b([A-Za-z])([A-Za-z]+)/g, '$1\u2060$2'));
const abName = (id: any) => noLT((COUNTRY_LIST.find((y) => y.id === id) || { name: id }).name);
const abReg = (c: any, id: any) => {
  const b = (BASEC.regs || REGS).find((r: any) => r.id === id) || { name: id, cost: 50000, mo: 1 },
    o = c === 'in' ? {} : (PACKS[c] && PACKS[c].regs && PACKS[c].regs[id]) || {};
  return { ...b, ...o, name: noLT(o.name || b.name), cost: b.cost || 50000, mo: b.mo || 1 };
};
const abMul = (c: any) =>
  c === 'in' ? 1 : META[c].m > 1 ? 1.6 : c === 'us' ? 6 : c === 'uk' || c === 'sg' ? 4 : c === 'ae' ? 3.5 : 3;
const abFit = (c: any) => ((LINEUP[c] || []).some((e) => (typeof e === 'string' ? e : e.id) === S.sector) ? 1.4 : 1);
const abEntry = (c: any) => Math.round(2500000 * abMul(c));
function abroadValue() {
  return (S.abroad || []).reduce((a: any, x: any) => a + (x.live ? Math.round(x.rev * 12 * 5) : 0), 0);
}
/* Starts are India only, but a grown company can open branches abroad (ABROAD_EXPANSION); with it off, a subsidiary a company already has keeps running */
function abroadList() {
  const home = homeC();
  return COUNTRY_LIST.filter(
    (c) => c.id !== home && (ABROAD_EXPANSION || (S.abroad || []).some((y: any) => y.c === c.id)),
  ).map((c) => {
    const x = (S.abroad || []).find((y: any) => y.c === c.id);
    return {
      id: c.id,
      name: abName(c.id),
      flag: c.flag,
      entry: abEntry(c.id),
      fit: abFit(c.id) > 1,
      open: !!x,
      live: !!(x && x.live),
      step: x ? x.step : 0,
      due: x ? x.due : 0,
      rev: x ? Math.round(x.rev) : 0,
      users: x ? Math.round(x.users) : 0,
      steps: AB_STEPS.map((id, i) => {
        const r = abReg(c.id, id);
        return {
          id,
          name: r.name,
          cost: Math.round((r.cost || 50000) * abMul(c.id)),
          done: x ? i < x.step : false,
          busy: !!(x && i === x.step && x.due > S.mi),
        };
      }),
    };
  });
}
function openAbroad(c: any) {
  if (!ABROAD_EXPANSION && !(S.abroad || []).some((y: any) => y.c === c)) return 'not available';
  if (!unlockedEmpire()) return no('Going abroad unlocks after your Series B or a listing');
  if (c === homeC() || !COUNTRY_LIST.some((x) => x.id === c)) return 'bad country';
  S.abroad = S.abroad || [];
  if (S.abroad.some((x: any) => x.c === c)) return 'already open';
  const e = abEntry(c);
  if (S.cash < e) return no(`Opening abroad costs ${money(e)}`);
  S.cash -= OUT(e, 'intl', `Opening in ${abName(c)}`);
  S.abroad.push({ c, at: S.mi, step: 0, due: 0, users: 0, rev: 0, live: 0, push: 0 });
  const cn: any = { ...(COUNTRY_LIST.find((x) => x.id === c) || {}), name: abName(c) };
  log(`${S.co} is going to ${cn.name}. First: ${abReg(c, 'incorp').name}.`, 'good');
  save();
  render();
}
function abFile(c: any) {
  const x = (S.abroad || []).find((y: any) => y.c === c);
  if (!x || x.live) return 'not now';
  if (x.due > S.mi) return no('That filing is still being processed');
  const id = AB_STEPS[x.step],
    r = abReg(c, id),
    cost = Math.round((r.cost || 50000) * abMul(c));
  if (S.cash < cost) return no(`This filing costs ${money(cost)}`);
  S.cash -= OUT(cost, 'filing', 'Filing abroad');
  x.due = S.mi + Math.max(1, Math.min(4, r.mo || 1));
  log(`Filed in ${COUNTRY_LIST.find((y) => y.id === c)!.name}: ${r.name}. Expected ${dstr(x.due)}.`);
  save();
  render();
}
function abPush(c: any) {
  const x = (S.abroad || []).find((y: any) => y.c === c);
  if (!x || !x.live) return 'not now';
  const cost = Math.round(1500000 * abMul(c));
  if (S.cash < cost) return no(`A launch campaign costs ${money(cost)}`);
  S.cash -= OUT(cost, 'intl', 'Launch campaign abroad');
  x.push = (x.push || 0) + 3;
  x.users += Math.round(Math.max(200, x.users * 0.15));
  log(`Launch campaign in ${COUNTRY_LIST.find((y) => y.id === c)!.name}.`);
  save();
  render();
}
function abroadMonth() {
  for (const x of S.abroad || []) {
    const c0 = COUNTRY_LIST.find((y) => y.id === x.c);
    if (!c0) continue;
    const cn = { ...c0, name: abName(x.c) };
    if (!x.live) {
      if (x.due && S.mi >= x.due) {
        x.step++;
        x.due = 0;
        if (x.step >= AB_STEPS.length) {
          x.live = 1;
          x.users = Math.max(300, Math.round(UB() * 0.02));
          log(`${S.co} ${cn.name} is open for business.`, 'good');
          celebrate('abroad', `Live in ${cn.name}`, `${cn.flag} Your ${cn.name} company is trading.`);
          if ((S.abroad || []).filter((y: any) => y.live).length >= COUNTRY_LIST.length - 1 && !S.global) {
            S.global = 1;
            S.hype = clamp(S.hype + 15);
            celebrate(
              'global',
              'A company in every market',
              `${S.co} now trades in all ${COUNTRY_LIST.length} countries.`,
            );
          }
        }
      }
      continue;
    }
    const cap = Math.max(5000, UB() * 1.2 * abMul(x.c)),
      g = (0.05 + (x.push > 0 ? 0.05 : 0)) * abFit(x.c) * macroMul();
    if (x.push > 0) x.push--;
    x.users = Math.min(cap, x.users * (1 + g) + 40);
    const vpu = sec().vpu || 300;
    /* a branch abroad earns in its own currency; converted at this month's rate (every branch currency moves with the dollar for now) */
    x.rev = x.users * vpu * 0.7 * Math.min(2, abMul(x.c) / 2) * (PK ? 1 : SP.rateFor(S) / SP.BASE_RATE);
    const net = x.rev * 0.35 - Math.round(60000 * abMul(x.c));
    S.cash += IN(net, 'abroad', `${cn.name}: sales ${money(x.rev)} minus local costs`);
    if (S.fin && S.fin.cur) {
      S.fin.cur.rev += x.rev;
      S.fin.cur.ops += x.rev - net;
    }
    if ((S.mi - x.at) % 12 === 0 && S.mi > x.at) {
      const a = abReg(x.c, 'annual'),
        fee = Math.round((a.cost || 100000) * abMul(x.c));
      S.cash -= OUT(fee, 'filing', `${cn.name}: ${a.name}`);
      log(`${cn.name}: ${a.name} filed (−${money(fee)}).`);
    }
  }
}

/* --- investing: back other founders with your own money --- */
const GBRANDS = [
  'Northwind',
  'Brightpath',
  'Cobalt',
  'Harbor',
  'Kestrel',
  'Lumen',
  'Meridian',
  'Orbit',
  'Pinecrest',
  'Quill',
  'Redwood',
  'Summit',
  'Tandem',
  'Vela',
  'Willow',
  'Zephyr',
];
const STAGES = ['Pre-seed', 'Seed', 'Series A', 'Series B', 'Series C', 'Pre-IPO'];
function dealFlow(w: any) {
  const out = [],
    home = homeC();
  for (let i = 0; i < 3; i++) {
    const h = hh('deal', w * 10 + i),
      cs = h % 3 === 0 && !INDIA_ONLY_STARTS ? COUNTRY_LIST[(h >>> 3) % COUNTRY_LIST.length].id : home,
      L = (LINEUP[cs] || LINEUP.in).map((e) => (typeof e === 'string' ? e : e)),
      e = L[(h >>> 6) % L.length];
    const sname = typeof e === 'string' ? (SECTORS.find((s) => s.id === e) || {}).name || e : e.name,
      stage = (h >>> 10) % 3,
      q = ((h >>> 13) % 1000) / 1000,
      val = Math.round([3e7, 1.2e8, 5e8][stage] * (0.6 + q * 0.8) * (cs === home ? 1 : abMul(cs) / 2)),
      ask = Math.round(val * [0.1, 0.06, 0.03][stage]);
    const star = (v: any) => Math.max(1, Math.min(5, Math.round(v * 5 + (((h >>> 20) % 7) - 3) * 0.25)));
    const BR = PK ? GBRANDS : BRANDS;
    out.push({
      n: BR[(hh('dealn', w) + i * 5) % BR.length] + (i ? ' ' + ['Labs', 'Works', 'Co', 'HQ'][(h >>> 18) % 4] : ''),
      sec: sname,
      c: cs,
      stage,
      val,
      ask,
      q,
      sig: { team: star(q), traction: star(q * 0.8 + 0.1), market: star(0.5 + (q - 0.5) * 0.6) },
    });
  }
  return out;
}
const dealW = () => Math.floor((S.mi || 0) / 3);
function dealsRaw() {
  const w = dealW(),
    t = S.dealT && S.dealT.w === w ? S.dealT.k : [];
  return dealFlow(w).map((d, i) => ({ ...d, taken: t.includes(i) }));
}
function deals() {
  return dealsRaw().map((d) => ({ ...d, q: undefined }));
}
function invest(k: any) {
  if (!unlockedEmpire()) return no('Angel investing unlocks after your Series B or a listing');
  const d = dealsRaw()[k];
  if (!d || d.taken) return 'bad deal';
  if ((S.port || []).filter((p: any) => p.st === 'live').length >= 12)
    return no('Your portfolio is full. Wait for an exit.');
  if ((S.pcash || 0) < d.ask) return no(`You need ${money(d.ask)} of your own money. Sell a little stock to raise it.`);
  S.pcash -= d.ask;
  {
    const w = dealW();
    if (!S.dealT || S.dealT.w !== w) S.dealT = { w, k: [] };
    S.dealT.k.push(k);
  }
  const own = Math.round((d.ask / d.val) * 1000) / 10;
  (S.port = S.port || []).push({
    n: d.n,
    sec: d.sec,
    c: d.c,
    stage: d.stage,
    val: d.val,
    own,
    cost: d.ask,
    q: d.q,
    st: 'live',
    mi: S.mi,
    nx: S.mi + 8 + (hh('nx', S.port.length) % 8),
    adv: -99,
    note: 'You invested.',
  });
  log(`You invested ${money(d.ask)} in ${d.n} (${STAGES[d.stage]}) for ${own}%.`, 'good');
  stat('angel');
  save();
  render();
}
function advise(i: any) {
  const p = (S.port || [])[i];
  if (!p || p.st !== 'live') return 'bad company';
  if (S.mi - p.adv < 6) return no('You advised them recently. Give them time.');
  p.adv = S.mi;
  p.q = Math.min(0.95, p.q + 0.05);
  mood(-1, 'A day spent advising');
  p.note = 'You spent a day with the founders.';
  log(`You spent a day advising ${p.n}.`);
  save();
  render();
}
function portfolioValue() {
  return (S.port || []).reduce((a: any, p: any) => a + (p.st === 'live' ? Math.round((p.val * p.own) / 100) : 0), 0);
}
function portfolioMonth() {
  for (const p of S.port || []) {
    if (p.st !== 'live' || S.mi < p.nx) continue;
    const r = (hh('pm', p.mi * 31 + S.mi + p.n.length) % 1000) / 1000,
      m = macroMul();
    p.nx = S.mi + 8 + Math.floor(r * 8);
    if (p.stage >= 3 && r < 0.12 + p.q * 0.15) {
      const gain = Math.round((p.val * (1.2 + p.q) * p.own) / 100);
      S.pcash = (S.pcash || 0) + gain;
      p.st = 'exit';
      p.note = `Acquired. You received ${money(gain)}.`;
      S.exits = (S.exits || 0) + 1;
      S.exitGain = (S.exitGain || 0) + gain - p.cost;
      log(`${p.n} was acquired. Your stake paid ${money(gain)}.`, 'good');
      celebrate('exit', `${p.n} exited`, `Your stake paid ${money(gain)}.`);
      continue;
    }
    if (p.stage >= 5 && r < 0.6) {
      const gain = Math.round((p.val * 1.4 * p.own) / 100);
      S.pcash = (S.pcash || 0) + gain;
      p.st = 'exit';
      p.note = `Listed. You sold for ${money(gain)}.`;
      S.exits = (S.exits || 0) + 1;
      S.exitGain = (S.exitGain || 0) + gain - p.cost;
      log(`${p.n} listed on the stock exchange. You sold your stake for ${money(gain)}.`, 'good');
      continue;
    }
    const live = r < (0.35 + p.q * 0.5) * m;
    if (live) {
      p.stage = Math.min(5, p.stage + 1);
      p.val = Math.round(p.val * (1.6 + p.q * 2.2));
      p.own = Math.round(p.own * 0.8 * 100) / 100;
      p.note = `Raised a ${STAGES[p.stage]} round.`;
      log(`${p.n} raised a ${STAGES[p.stage]} round at ${money(p.val)}.`, 'good');
    } else if (r > 0.75 - (p.stage > 2 ? 0.15 : 0) || p.q < 0.2) {
      p.st = 'dead';
      p.val = 0;
      p.note = 'Shut down.';
      log(`${p.n} shut down. You lost ${money(p.cost)}.`, 'bad');
    } else {
      p.val = Math.round(p.val * 0.85);
      p.note = 'A flat year. Still going.';
    }
  }
}

/* --- the years after today: generated eras --- */
const FUT = [
  {
    k: 'rec',
    title: 'A global recession',
    text: 'Banks wobble, layoffs spread and customers cut back everywhere. Analysts expect a long, slow year.',
    gm: 0.8,
    px: -0.004,
    mo: 14,
    c: [
      {
        l: 'Cut costs before you have to',
        fx: { morale: -8, hype: -4, budgetPct: -30, opsPct: -10 },
        x: 'save',
        t: 'Leaner and safer. You will come out of it with money in the bank.',
      },
      {
        l: 'Keep investing while rivals freeze',
        odds: 0.45,
        win: { fx: { usersPct: 12, hype: 8 }, t: 'Rivals pull back and you take their customers.' },
        lose: { fx: { cashPct: -20, morale: -6 }, t: 'The downturn lasts longer than your money.' },
      },
    ],
  },
  {
    k: 'boom',
    title: 'A funding boom',
    text: 'Rates fall, markets rally and investors are chasing growth again. Term sheets arrive in days.',
    gm: 1.12,
    px: 0.004,
    mo: 12,
    c: [
      {
        l: 'Raise a quick top-up round',
        fx: { own: -3, hype: 6 },
        x: 'topup',
        t: 'Fresh money in the bank in two weeks.',
      },
      { l: 'Stay disciplined', fx: { morale: 4 }, t: 'You keep your stake while others overpay.' },
    ],
  },
  {
    k: 'ai',
    title: 'AI agents go mainstream',
    text: 'Software agents can now run whole business processes. Customers expect every product to do the work for them.',
    gm: 1.08,
    px: 0.002,
    mo: 12,
    c: [
      {
        l: 'Rebuild your product around agents',
        fx: { hype: 12, morale: -4 },
        x: 'spend',
        t: 'A hard quarter of rebuilding, and a big jump in what you can sell.',
      },
      {
        l: 'Let agents take over part of support and operations (layoffs)',
        fx: { morale: -12, hype: -3 },
        x: 'automate',
        t: 'Costs fall. The people who stayed wonder if they are next, and a few start interviewing.',
      },
      {
        l: 'Retrain your team to work alongside agents',
        fx: { morale: 6, hype: 3 },
        x: 'reskill',
        t: 'Slower savings, but the team gets faster and nobody loses their job.',
      },
      { l: 'Wait and see', fx: { hype: -6 }, t: 'Two rivals launch agents first.' },
    ],
  },
  {
    k: 'privacy',
    title: 'A strict new data law',
    text: 'A new privacy law gives customers the right to see and delete their data, with big fines for companies that cannot comply.',
    gm: 0.97,
    mo: 6,
    c: [
      { l: 'Hire a compliance team now', fx: { morale: 2 }, x: 'spend', t: 'Expensive, but you are ready on day one.' },
      {
        l: 'Patch it as complaints come in',
        odds: 0.5,
        win: { fx: { hype: -2 }, t: 'You scrape through.' },
        lose: { fx: { cashPct: -12, hype: -10 }, t: 'A regulator makes an example of you.' },
      },
    ],
  },
  {
    k: 'tariff',
    title: 'A trade war',
    text: 'Tariffs jump on imported parts and packaging. Costs rise for anyone who makes physical products.',
    gm: 0.92,
    mo: 10,
    c: [
      {
        l: 'Switch to local suppliers',
        fx: { morale: -2 },
        x: 'spend',
        t: 'Pricier at first, but your supply chain is safe.',
      },
      { l: 'Raise your prices', fx: { usersPct: -6, hype: -3 }, t: 'Some customers leave. Margins hold.' },
    ],
  },
  {
    k: 'rates',
    title: 'Interest rates are cut',
    text: 'The central bank cuts rates sharply. Borrowing is cheap and stock markets rally.',
    gm: 1.05,
    px: 0.005,
    mo: 10,
    c: [
      { l: 'Take a cheap loan to expand', fx: { hype: 5 }, x: 'loan', t: 'Cheap money, put straight to work.' },
      { l: 'Pay down what you owe', fx: { morale: 3 }, t: 'A cleaner balance sheet.' },
    ],
  },
  {
    k: 'robot',
    title: 'Robots in every warehouse',
    text: 'Affordable robots can now pick, pack and deliver. Early adopters are cutting costs fast.',
    gm: 1.04,
    mo: 10,
    c: [
      {
        l: 'Automate your operations',
        fx: { morale: -6, hype: 6 },
        x: 'spend',
        t: 'Costs fall. Some roles change for good.',
      },
      { l: 'Keep people first', fx: { morale: 8 }, t: 'The team loves you for it. Rivals get cheaper.' },
    ],
  },
  {
    k: 'virus',
    title: 'A new virus scare',
    text: 'A fast-spreading virus closes offices for a few weeks. Everyone works and shops from home again.',
    gm: 0.95,
    mo: 5,
    c: [
      {
        l: 'Go remote and protect every job',
        fx: { morale: 10 },
        x: 'spend',
        t: 'Your team remembers how you handled it.',
      },
      {
        l: 'Freeze hiring and cut travel',
        fx: { morale: -4, opsPct: -8 },
        x: 'save',
        t: 'Money lasts longer. Spirits dip.',
      },
    ],
  },
  {
    k: 'climate',
    title: 'Carbon reporting becomes law',
    text: 'Big companies must now publish their carbon footprint, and their suppliers have to report too.',
    gm: 0.98,
    mo: 8,
    c: [
      { l: 'Go carbon-neutral and tell everyone', fx: { hype: 10 }, x: 'spend', t: 'Customers and big buyers notice.' },
      {
        l: 'Publish what the law asks for, and nothing else',
        fx: { hype: -3, morale: 1 },
        t: 'Four pages and a signature. Nobody writes about it, and the team loses no time to it.',
      },
    ],
  },
  {
    k: 'quantum',
    title: 'A quantum computing breakthrough',
    text: 'A working quantum computer breaks some older encryption. Every company scrambles to upgrade its security.',
    gm: 1,
    px: -0.002,
    mo: 6,
    c: [
      { l: 'Upgrade your security now', fx: { hype: 4 }, x: 'spend', t: 'Safe, and first to say so.' },
      {
        l: 'Hope you are not a target',
        odds: 0.6,
        win: { fx: {}, t: 'Nobody comes for you.' },
        lose: { fx: { cashPct: -10, hype: -12 }, t: 'A breach. Customers are furious.' },
      },
    ],
  },
];
/** Profitable in at least half of the last n closed months (what listing bankers look for). */
/** Bankers judge the operating record like a listing on the profit route: profit before one-off hits (a tax notice, a recall) in at least nine of the last twelve months, every one of the last three, and a twelve-month operating margin of at least 12%. */
const opNet = (x: any) => (x.net || 0) - (x.oneoff || 0);
export function listingRecord(months: readonly { rev?: number; net?: number; oneoff?: number }[] = []) {
  const year = months.slice(-12);
  const revenue = year.reduce((sum, m) => sum + (m.rev || 0), 0);
  const profit = year.reduce((sum, m) => sum + opNet(m), 0);
  const profitable = year.filter((m) => opNet(m) > 0).length;
  const recent = year.slice(-3).filter((m) => opNet(m) > 0).length;
  const margin = revenue > 0 ? profit / revenue : null;
  const marginMet = revenue > 0 && profit >= revenue * 0.12;
  return {
    months: year.length,
    profitable,
    recent,
    margin,
    marginMet,
    ready: year.length === 12 && profitable >= 9 && recent === 3 && marginMet,
  };
}
const ipoReady = () => listingRecord(S.fin?.months || []).ready;
const profitRun = (n: any) => {
  const m = ((S.fin && S.fin.months) || []).slice(-n);
  return m.length >= n && m.filter((x: any) => (x.net || 0) > 0).length >= Math.ceil(n / 2);
};
/* Lessons: each way of failing teaches the founder something that carries into the next company. */
const LESSONS = {
  cash: { n: 'Watch the runway', d: 'You get the low-cash warning when runway drops under 6 months, not 2.' },
  rest: { n: 'Pace yourself', d: 'You start every company with +10 morale.' },
  board: { n: 'Manage the board', d: 'You start with the board on your side (+10 board confidence).' },
};
/* Who tells you about money: only people you actually have. A CFO or finance lead once hired,
   otherwise the outside accountant every company has (a CA in India). */
/** What to say when every builder is busy: when the current job ends, and how to get another builder. */
export function buildersBusy() {
  const nx = S.b
    .filter((b: any) => b.up)
    .map((b: any) => Math.max(0, Math.ceil(b.up - S.clock)))
    .sort((a: any, b: any) => a - b)[0];
  const wait = nx != null ? ` The next one is free in ${nx}s.` : '';
  return S.builders >= 3
    ? `All 3 builders are busy.${wait}`
    : `All builders are busy.${wait} Hire another builder (${money(builderCost())}) from the Company panel to build two things at once.`;
}
export const builderCost = () => (S.builders === 1 ? 1600000 : 7200000);
/** 'Hire a hardware engineer', but 'Hire dealer sales staff' for roles named after a team. */
export function hireLabel(r: any) {
  const n0 = rn(r),
    n = n0 === n0.toUpperCase() ? n0 : n0.toLowerCase();
  return /(sales|support|operations)$/i.test(n)
    ? `Hire ${n} staff`
    : `Hire a${/^[aeiou]/i.test(n) && n !== n0.toUpperCase() ? 'n' : ''} ${n}`;
}
const advisor = () =>
  cfoAtWork()
    ? 'Your CFO'
    : st('cfo')
      ? 'Your finance head'
      : st('fin')
        ? 'Your finance lead'
        : CTRY === 'in'
          ? 'Your CA'
          : 'Your accountant';
const LESSON_FOR = { broke: 'cash', burnout: 'rest', ousted: 'board' };
const les = (k: any) => !!(S.les && S.les.includes(k));
/** Words that depend on how the founder started, filled in when an event or outcome is shown. */
const TOKS: any = {
  story: () => ORG().story,
  pitch: () => ORG().pitch,
  layoffEmail: () =>
    S.origin && S.origin !== 'laidoff'
      ? 'It is the hardest email you have sent.'
      : 'You know exactly how that email feels.',
  tellReply: () =>
    S.origin === 'student'
      ? 'Thousands of students write to you.'
      : S.origin && S.origin !== 'laidoff'
        ? 'Thousands of people who want to start something write to you.'
        : 'Thousands of laid-off engineers write to you.',
};
export const tok = (v: any) =>
  typeof v === 'string' && v.includes('{{') ? v.replace(/\{\{(\w+)\}\}/g, (m, k) => (TOKS[k] ? TOKS[k]() : m)) : v;
/** The founder's origin as it reads in this country. */
const ORG = () => originFor((S && S.origin) || 'laidoff', CTRY);
const macroMul = () => (S.macro && S.mi < S.macro.until ? S.macro.gm : 1);
/* Run conditions: every company starts in a funding climate (boom, normal or winter) with its own
   demand tailwind, and the climate changes every 1.5-2.5 years. Same choices, different luck. */
const CLIM: any = {
  boom: {
    fm: 1.3,
    dm: 1.1,
    cf: 6,
    t: 'Funding boom',
    d: 'Investors are writing cheques fast and valuations are high. Customers are spending too.',
  },
  normal: { fm: 1, dm: 1, cf: 0, t: 'Steady market', d: 'Investors are careful but open. Good numbers get funded.' },
  winter: {
    fm: 0.5,
    dm: 0.75,
    cf: -14,
    t: 'Funding winter',
    d: 'VCs have slowed right down. Rounds take longer, valuations are lower, and customers are cutting budgets.',
  },
};
export const climH = (a: any, n = 0) => hash(`${S.climKey || S.seed + '|' + S.co}|clim|${a}|${n}`);
const climK = (n: any) => {
  const r = climH('k', n) % 100;
  return r < 20 ? 'boom' : r < 62 ? 'normal' : 'winter';
};
const clim = () => CLIM[S.clim ? S.clim.k : 'normal'] || CLIM.normal;
/* The country's season right now (economy.ts): festive peaks, year-end budgets, monsoon, Ramadan... */
export const calNow = () => {
  const t = (S.sm || 0) + (S.mi || 0);
  return { m: ((t % 12) + 12) % 12, y: (S.sy || CUR_Y) + Math.floor(t / 12) };
};
export const seasonNow = () => {
  const c = calNow();
  return season(CTRY, ARCH() === 'software', c.m, c.y);
};
const climDm = () => clim().dm * (S.clim ? S.clim.tw * seasonNow().mul : 1);
/* Choices that come back later (consequences.ts), and rare surprises. Only for new games (S.clim). */
/* A choice names its consequence with an id (later: 'id'), so rewording its label no longer cuts the link; older cards
   still match by their exact label. The chance (p) can read the company (a function of the state). The label is kept so
   the consequence can say which choice it came from. */
function laterAdd__(c: any, won: any) {
  const k = c && (c.later || c.l),
    L = k && (LATER as any)[k];
  if (!L || !S.clim || S.phase === 'over' || (L.win && !won)) return;
  let p = L.p;
  if (typeof p === 'function')
    try {
      p = p(S);
    } catch (e) {
      p = 0;
    }
  if (rng() >= p) return;
  (S.later = S.later || []).push({ k, l: c.l, at: (S.mi || 0) + L.in[0] + rnd(L.in[1] - L.in[0] + 1) });
  if (S.later.length > 12) S.later.shift();
}
/* "Because you…" (callbacks.ts): a decision that clearly moved customers or the team is remembered, and months
   later the brain brings it back as a new decision that quotes it. Good news is likelier when the story is tense,
   a reckoning when it is calm; never more than one open at a time, and at most one every two months. */
function cbNote(x: any) {
  if (!S.clim || QUIET || S.phase === 'over') return;
  const k = cbFor(x, Math.max(20, Math.round((S.users || 0) * 0.02)));
  if (!k) return;
  if ((k === 'proud' || k === 'hurt') && !(S.team || heads())) return;
  const D = CALLBACKS[k],
    L = (S.cb = S.cb || []);
  if (L.some((c: any) => c.k === k && Math.abs(c.mi - x.mi) < 6)) return;
  const mi = S.phase === 'garage' && x.k === 'choose' ? Math.max(0, x.mi - 1) : x.mi;
  L.push({ k, mi, q: quoteOf(x.t, TRQ), at: x.mi + D.in[0] + rnd(D.in[1] - D.in[0] + 1) });
  if (L.length > 8) L.shift();
}
function cbStep__() {
  const L = S.cb;
  if (!L || !L.length || S.phase !== 'hq') return;
  const mi = S.mi || 0;
  S.cb = L.filter((c: any) => mi <= c.at + 6);
  if ((S.inbox || []).some((m: any) => m.cb && !m.res) || mi - (S.cbLast ?? -99) < 2) return;
  const team = S.team || heads();
  const due = S.cb.filter((c: any) => c.at <= mi && (team || (c.k !== 'proud' && c.k !== 'hurt')));
  if (!due.length) return;
  const F = B2.featuresOf(brainRaw()),
    lk = S.br && S.br.lastK,
    W = (c: any) => {
      const D = (CALLBACKS as any)[c.k];
      return B2.directorWeight(D.ev, F, lk) * (D.good ? (F.tension >= 50 ? 1.5 : 1) : F.tension <= 30 ? 1.3 : 1);
    };
  const c = due.sort((a: any, b: any) => W(b) - W(a))[0];
  if (rng() > Math.min(1, 0.8 * W(c))) return;
  S.cb = S.cb.filter((x: any) => x !== c);
  S.cbLast = mi;
  const m = Math.max(0, mrr()),
    offer =
      c.k === 'fan'
        ? Math.max(150000, Math.round((m * 0.8) / 1000) * 1000)
        : c.k === 'lost'
          ? Math.max(100000, Math.round((m * 0.3) / 1000) * 1000)
          : Math.max(50000, Math.round((payroll() * 0.1) / 1000) * 1000);
  const e = (CALLBACKS as any)[c.k].make({
    quote: c.q,
    when: dstr(c.mi),
    co: S.co,
    rival: (S.rival && S.rival.n) || '',
    offer,
    money,
    U: U(),
    nth: S.cbN || 0,
  });
  if (c.k === 'fan') S.cbN = (S.cbN || 0) + 1;
  inboxAdd({ cb: 1, title: e.title, text: e.text, learn: e.learn, from: 'Because you…', exp: mi + 2, c: e.c });
}
export function downtimeInfo() {
  const d = asMine('', () => downtime(S));
  return d && twoOfUs()
    ? { ...d, options: d.options.map((o: any) => ({ ...o, detail: ownWords(o.detail), lock: ownWords(o.lock) })) }
    : d;
}
function planTime(a: any) {
  if (M || S.mv || S.cash < 0 || S.morale <= 0) return 'not now';
  return asMine('', () => bookTime(S, a, NOWRT));
}
export function founderTimeInfo() {
  return calendar(S);
}
/* ---------- the founder's fortnight: half-days, booked teams, work that finishes on a day (rules in fortnight.ts, the company's side in systems/fortnight.ts) ---------- */
export { customerTrouble, fortnightInfo };
export { headInfo } from './systems/office-heads.ts';
export { aimInfo } from './systems/ambition.ts';
export { bigInfo } from './systems/big-thing.ts';
/** For tests and the simulated players. */
export const _big = { month: () => bigMonth(), better: (c: any[]) => bigBetter(c) };
export { betweenInfo } from './systems/rivalry.ts';
export { fileInfo } from './systems/rival-file.ts';
export { prioInfo } from './systems/priority.ts';
/* buying a rival: its customers move over across months, and how many stay depends on the company (merger.ts) */
export { mergerInfo };
export { cap as roomNow, fmt as fmtN };
function fortnight(a: any) {
  if (S.phase !== 'hq') return 'not now';
  return fortnightAct(a);
}
function founderTime(a: any) {
  const info = calendar(S);
  if (!info?.scene || M || S.mv || S.morale <= 0 || S.cash < 0) return 'not now';
  /* a founder's own evening is paid for with their own energy, and gives back to it */
  const error = asMine('Your own time', () => spendTime(S, a));
  if (error) return error;
  const choice = info.scene.choices[a.k];
  if (info.person && choice.trust)
    personRemember(
      info.person,
      {},
      {
        m: (
          {
            2: a.k ? 'rehearsed a pitch with me' : 'took a Sunday walk with me',
            3: 'included me in the celebration',
            4: 'made a weekend swap with me',
            5: a.k ? 'broke our weekend agreement' : 'honoured our weekend agreement',
            6: a.k ? 'took the interview alone' : 'shared the interview with me',
            7: a.k ? 'opened for another weekend' : 'protected our time off',
            8: 'trusted me with the evening calls',
            9: a.k ? 'kept the customer meeting to yourself' : 'let me run the customer meeting',
          } as Record<number, string>
        )[info.n],
        trust: choice.trust,
      },
      false,
    );
  recordPage('home-' + info.n, info.scene.title, choice.note);
  log(choice.note);
}
function laterStep() {
  if (!S.clim || S.phase === 'over' || QUIET) return;
  const note = asMine('Your own time', () => homecoming(S));
  if (note && twoOfUs() && S.personalTime.closing) S.personalTime.closing = ownWords(S.personalTime.closing);
  if (note && twoOfUs() && S.personalTime.legacy) S.personalTime.legacy = ownWords(S.personalTime.legacy);
  if (note) {
    const year = !!S.personalTime.legacy,
      title = year ? 'One year later' : 'Six months later';
    recordPage(year ? 'home-legacy' : S.personalTime.closing ? 'home-close' : 'home-return', title, note);
    log(note, 'good');
    if (!year) inboxAdd({ title, from: 'Your notebook', text: note });
  }
  /* random and server-only: the browser's guess skips it, the server's answer brings it */ inboxStep();
  reviewFinanceOrder();
  peopleStep();
  delegateMonth();
  pledgeStep();
  habitMonth();
  cbStep();
  // Capture every deadline now even when only one inbox report can be delivered this month.
  for (const item of S.later || []) {
    if (item.target && !item.result && item.at <= S.mi) item.result = reviewTarget(item.target, investorNumbers());
  }
  const due = (S.later || []).findIndex((x: any) => x.at <= (S.mi || 0));
  if (due >= 0) {
    const x: any = S.later.splice(due, 1)[0];
    const kept = {
      title: 'You kept your promise',
      text: 'The figures met the commitment.',
      from: 'Your lead investor',
      fx: () => ({ boardConf: 3, morale: 2 }),
    };
    const L = x.result?.kept ? kept : (LATER as any)[x.k];
    if (L) {
      const fx = L.fx(arr()),
        c0 = S.cash,
        u0 = S.users,
        m0 = S.morale;
      let text = `Because you chose "${x.l || x.k}": ` + L.text;
      if (x.result) {
        const actual = Number(x.result.actual.toFixed(3));
        const limit = Number(x.target.limit.toFixed(3));
        text += ` Measured ${x.target.metric} ${actual} against ${limit}.`;
      }
      ap(fx, L.title);
      trailPush('It came back: ' + L.title, 'later', S.cash - c0, S.users - u0, S.morale - m0);
      log(`${L.title}: ${text}`, fx.cash < 0 || fx.hype < 0 || fx.usersPct < 0 ? 'bad' : 'good');
      inboxAdd({ title: 'It came back: ' + L.title, text, from: L.from || advisor(), fx, applied: 1 });
    }
  }
  if (S.phase === 'hq') {
    const a = ARCH(),
      x: any = {
        hype: S.hype,
        qual: mQual(),
        consumer: a !== 'software',
        regulated: ['fintech', 'marketplace', 'health', 'food'].includes(a),
        share: mShare(),
        mi: S.mi || 0,
        heads: heads(),
        finLead: st('fin') > 0 || moneyLead(),
        cash: S.cash,
        rivalStr: S.rival ? S.rival.str : 0.5,
        winter: !!(S.clim && S.clim.k === 'winter'),
        goal: S.goal || 0,
        cities: (S.cities || []).length,
      };
    const R = (S.rareSt = S.rareSt || {});
    let fired = false;
    for (const r of RARE) {
      if (R[r.k] === 'done') continue;
      let ok = false;
      try {
        ok = !!r.when(x);
      } catch (e) {}
      R[r.k] = ok ? (R[r.k] || 0) + 1 : 0;
      if (!fired && R[r.k] >= 2 && (S.mi || 0) - (S.rareAt ?? -99) >= 12 && famOK((r.make as any)(arr(), x))) {
        R[r.k] = 'done';
        S.rareAt = S.mi || 0;
        fired = true;
        const e: any = (r.make as any)(arr(), x); /* x: so the words can read the company (how many cities) */
        famMark(e);
        inboxAdd({ ...e, text: `${r.why} ${e.text}`, from: 'Breaking', rare: 1, exp: (S.mi || 0) + 2 });
        if (r.k === 'rivaldown' && S.rival) {
          const o = S.rival.n;
          let n = RIV();
          for (let j = 0; j < 6 && n === o; j++) n = RIV();
          S.rival = { ...rivalS(), n, str: 0.3 };
        }
        log(`Something big: ${e.title}.`, 'good');
      }
    }
  }
}
/* ---------- inbox and people ----------
   Messages that don't need an answer right now. Ones with choices expire after a while; then the
   last choice happens by default ("not deciding is also a decision"). New games only (S.clim). */
export function inboxAdd(m0: any) {
  if (!S.clim) return;
  /* a problem whose cause was fixed stays away; one that keeps coming back says so (systems/mind.ts) */
  const m1 = mindBefore(m0);
  if (!m1) return;
  const m = letterAgain(m1);
  const box = (S.inbox = S.inbox || []);
  const x: any = { ...m, id: 'm' + (S.inN = (S.inN || 0) + 1), mi: S.mi || 0, read: 0 };
  /* every decision has a deadline (3 months unless it set its own), so the inbox cannot pile up */ if (
    x.c &&
    x.c.length &&
    x.exp == null
  )
    x.exp = (S.mi || 0) + 3;
  box.unshift(x);
  while (box.length > 25) {
    const j = box.map((y: any) => !!(y.res || !y.c)).lastIndexOf(true);
    box.splice(j >= 0 ? j : box.length - 1, 1);
  }
  if (x.fx && !x.c && !x.applied) ap(x.fx, x.title);
  mindFiled(x);
  /* the list a founder has not dealt with is never longer than INBOX_OPEN: when a new message would make it so, the
     oldest unread note is filed as read. A decision is never answered or filed for them; it has its own deadline. */
  for (let open = box.filter(inboxOpen).length; open > INBOX_OPEN; open--) {
    const j = box.map((y: any) => !(y.c && y.c.length) && !y.read).lastIndexOf(true);
    if (j < 0) break;
    box[j].read = 1;
  }
  return x;
}
/** Most messages a founder can have waiting at once: unanswered decisions and unread notes together. */
export const INBOX_OPEN = 8;
const inboxOpen = (m: any) => (m.c && m.c.length ? !m.res : !m.read);
/* the result says when an answer worked on what matters most, or went past it (focus.ts) */
function focusSaid(s: number) {
  if (Math.abs(s) < 0.45) return '';
  const n = focusInfo()?.n;
  return !n ? '' : s > 0 ? `This worked on what matters most: ${n}.` : `This went past what matters most: ${n}.`;
}
function msgResolve(m: any, i: any, late: any) {
  letterAnswered(m, m.c[i], late);
  const asked = written(m);
  const c = m.c[i],
    label = choiceLabel(c, m),
    quoted = priceNow(c.fx, c),
    r = pick(c);
  if (m.pid || m.rt || m.c.length > 1) hbNudge('reply', late ? 0 : 1, late ? 0.3 : 0.12);
  const p = (S.ppl || []).find((y: any) => y.id === m.pid);
  const hiring = inboxHire(m, c, p, late);
  if (hiring?.failed) return;
  const effects = { ...(r.fx || {}) };
  if (hiring) delete effects.cash;
  /* a rule answers without you, so it says nothing about how you read the company */
  const point = m.byRule == null ? focusChose(c, m.c, asked.title) : 0,
    street = feedFight(c, r, asked.title, asked.text, m.pid);
  if (m.byRule == null && !late) usualNote(asked.title, c, m);
  setDEED([c.l || '', r.t || c.t || '']);
  const cx = cxFx(effects, c, asked.title, quoted);
  ap(cx.fx, asked.title);
  mindChose(c, m, !!late);
  {
    const ac = r.acct || c.acct;
    if (ac) accountApply(S, KAPI(), ac);
  }
  /* a promise made in words in a message comes due in a known month, as one made on a card does (owed.ts) */
  if (r.owe || c.owe) S.owed = Owed.owe(S.owed, r.owe || c.owe, S.mi || 0);
  {
    const cb = r.cboost || c.cboost;
    if (cb) (S.cityBoost = S.cityBoost || {})[cb] = { until: (S.mi || 0) + 2 };
  }
  if (c.boot && bootOK()) bootstrap();
  if (c.acctAll)
    (S.accts || []).forEach((a: any) => {
      a.sat = Math.min(100, a.sat + c.acctAll);
    });
  if (c.rivalHeat && S.rival) S.rival.str = Math.min(1, (S.rival.str || 0) + 0.05);
  {
    const rv = r.rv ?? c.rv;
    if (rv && S.rival) S.rival.str = Math.max(0, Math.min(0.95, Math.round(((S.rival.str || 0) + rv) * 100) / 100));
  }
  {
    const nx = r.next || c.next;
    if (nx) S.nextMsg = { ...nx, exp: (S.mi || 0) + 2 };
  }
  {
    const fl = r.flag || c.flag;
    if (fl) setFlags(fl);
  }
  if (m.ops) opsApply(c, r, late);
  {
    const lv = r.lev || c.lev;
    if (lv) Object.assign(lev(), lv);
  }
  {
    const pl = r.plan || c.plan;
    if (pl) S.budgetPlan = { ...pl, at: (S.mi || 0) + (pl.months || 2) };
  }
  if (!late && c.playbook) {
    const { name, rival, plan } = c.playbook;
    recordPage(
      'rival-playbook',
      'The answer to ' + rival,
      name + ' wrote down our ' + plan + '. We used it against ' + rival + '.',
    );
  }
  if (m.agenda && c.commitment && !late) Track.commit(S, c.commitment);
  if (c.agendaYes && (AGENDA as any)[c.agendaYes]) (AGENDA as any)[c.agendaYes].fx();
  if (p) p.trust = clamp(p.trust + (r.trust ?? c.trust ?? 0) - (late ? 5 : 0));
  /* a risky choice's outcome can carry its own trust change */ if (p) personRemember(p, m, c, late);
  if (!late && p?.role === 'cofounder' && c.partnerPlan) agree(p, c.partnerPlan, S.mi, mrr());
  if (p?.career && m.career && p.career.stage === 'asked') {
    p.career.stage = c.path;
    if (c.path === 'lead') {
      p.xp = (p.xp || 0) + 3;
      recordPage(
        'lead-' + p.id,
        p.n + ' takes the lead',
        `You gave me time to lead. Send the next hire my way. I’ll take their first shift with them.`,
        'opsl',
        p.n,
      );
    }
    if (c.path === 'rival' && S.rival?.n === m.rival) {
      S.rival.str = Math.min(0.95, (S.rival.str || 0) + 0.04);
      S.lastDefection = { n: p.n, rival: m.rival, mi: S.mi, kept: p.career.kept };
      startHandover(p, m.rival);
      recordPage(
        'left-' + p.id,
        p.n + ' joined ' + m.rival,
        `I waited for ${p.career.what}. At ${m.rival}, they put the offer in writing.`,
        'opsl',
        p.n,
      );
    }
  }
  if (p && (r.act === 'leave' || c.act === 'leave')) {
    personLeave(p);
    if (c.path === 'rival' && S.handover?.stage === 'open' && S.handover.name === p.n && S.handover.at === S.mi + 3) {
      const note = handoverNote(S, S.handover) + ' Up to 2% of customers could leave, capped at 500.';
      log(note);
      inboxAdd({ title: p.n + ' has a list of customers to call', from: 'Sales', text: note });
    }
  }
  if (!late && S.phase === 'garage' && S.gateAt > S.ts && m.c.length > 1) S.gateAt = S.ts;
  if (!late) {
    stat('reply');
    albumAdd(m.learn, m.title);
  }
  m.res =
    (late ? 'You did not reply in time. ' : '') +
    (hiring?.note || r.t || c.t || '') +
    (cx.note ? ' ' + cx.note : '') +
    (focusSaid(point) ? ' ' + focusSaid(point) : '') +
    (street ? ' ' + street : '');
  if (m.world && !late) emit({ t: 'feed', k: 'world', m: `${worldOfWeek(m.world).n}: chose "${c.l}"` });
  if (late) m.late = 1;
  m.pick = label;
  m.read = 1;
  log(`${m.title}: ${m.res}`, late ? 'bad' : '');
  if (S.nextMsg) {
    const nx = S.nextMsg;
    S.nextMsg = null;
    inboxAdd({ acct: m.acct, press: m.press, from: m.from, ...nx });
  }
}
function inboxStep() {
  (S.inbox || []).forEach((m: any) => {
    /* news and notes with nothing to decide are filed after two months */ if (
      !(m.c && m.c.length) &&
      !m.read &&
      (S.mi || 0) - (m.mi || 0) >= 2
    )
      m.read = 1;
    if (m.c && m.c.length && !m.res && m.exp == null) m.exp = (m.mi || 0) + 3;
    if (m.c && !m.res && m.exp != null && (S.mi || 0) >= m.exp) {
      /* in the home office the inbox is easy to miss: an unopened message waits up to two more months before it decides for you */ if (
        S.phase === 'garage' &&
        !m.read &&
        (m.ext || 0) < 2
      ) {
        m.exp++;
        m.ext = (m.ext || 0) + 1;
        return;
      }
      msgResolve(m, m.c.length - 1, true);
    }
  });
}
/* An early hire in the same role, promised more or wanting more, asks who leads now (people.ts PASSED). Once per person. */
function passedOver(nb: any) {
  if (!S.clim || !nb || nb.role === 'cofounder') return;
  const mi = S.mi || 0;
  if ((S.inbox || []).some((m: any) => m.pid && !m.res)) return;
  const old = (S.ppl || []).find(
    (p: any) =>
      p !== nb &&
      p.role === nb.role &&
      mi - p.mi >= 6 &&
      p.passed == null &&
      (p.pr || p.career || p.tr === 'ambitious' || p.tr === 'loyal'),
  );
  if (!old) return;
  old.passed = mi;
  const promised = old.pr ? old.pr.what : old.career && !old.career.kept ? old.career.what : '';
  const e: any = PASSED(old, nb, {
    sal: ROLES[old.role] ? roleSal(old.role) : 0,
    rival: (S.rival && S.rival.n) || '',
    promised,
    role: rn(old.role).toLowerCase(),
  });
  inboxAdd({ ...e, pid: old.id, from: old.n, exp: mi + 2 });
  log(`${old.n} wants to know who ${nb.n} reports to.`);
}
function personJoin(r: any, al: any) {
  if (!S.clim) return;
  const ppl = (S.ppl = S.ppl || []);
  if (ppl.filter((p: any) => p.role !== 'cofounder').length >= 6 && !al) return;
  const n = (S.pplN = (S.pplN || 0) + 1);
  ppl.push(
    al
      ? {
          id: 'p' + n,
          n: al.n,
          role: r,
          tr: TRAIT_KEYS.includes(al.tr) ? al.tr : TRAIT_KEYS[0],
          trust: 70,
          mi: S.mi || 0,
          xp: al.xp || 0,
          from: al.co || '',
        }
      : {
          id: 'p' + n,
          n: pickName(hh('pg', n) % 2 ? 'f' : 'm', 'ppl' + n),
          role: r,
          tr: TRAIT_KEYS[hh('tr', n) % TRAIT_KEYS.length],
          trust: 50,
          mi: S.mi || 0,
          xp: 0,
        },
  );
  return ppl[ppl.length - 1];
}
/* Memory: people keep the last few things you did for (or to) them, and any promise you made. */
function personRemember(p: any, m: any, c: any, late: any) {
  const mi = S.mi || 0;
  if (m.prDue && p.pr) {
    const d = (S.dna = S.dna || {});
    if (c.again && !p.pr.again && !late) {
      p.pr.due = mi + c.again;
      p.pr.again = 1;
    } else {
      const kept = !late && !c.again && (c.trust || 0) > 0;
      hbNudge('promise', kept ? 1 : 0, 0.35);
      if (kept && p.id === S.firstHireId && p.pr.what === 'the lead on our next launch') {
        p.xp = (p.xp || 0) + 3;
        recordPage('first-launch', p.n + ' led the launch', 'I kept that receipt. You kept your word.', 'opsl', p.n);
      }
      p.pledgeReview = { at: mi, kept, what: p.pr.what };
      if (!p.career && p.role !== 'cofounder') p.career = { at: mi, kept, what: p.pr.what, stage: 'waiting' };
      Track.remember(S, 'team', p.n + ' · ' + p.pr.what, kept);
      if (kept) d.kept = (d.kept || 0) + 1;
      else {
        d.broke = (d.broke || 0) + 1;
        if (c.again) p.trust = clamp(p.trust - 20);
        if (S.pledge && S.pledge.k === 'promise' && S.pledge.broke == null) {
          S.pledge.broke = mi;
          S.pledge.why = `You broke a promise to ${p.n}.`;
          log(`Pledge broken: ${PLEDGES.promise.n}. ${S.pledge.why}`, 'bad');
        }
      }
      p.pr = null;
    }
  }
  if (c.promise && !p.pr) p.pr = { at: mi, due: mi + c.promise.in, what: c.promise.what, cost: c.promise.cost || 0 };
  const t = late ? 'did not answer when I came to you' : c.m;
  if (!t) return;
  p.mem = (p.mem || []).concat({ mi, m: t, d: late ? -10 : c.trust || 0 }).slice(-6);
}
/* Founder DNA: how you play, measured from what you actually did. A pledge carries into your next
   company: one rule you promise yourself to keep. Keep it to the end and it becomes a badge. */
const PLEDGES: any = {
  runway: {
    n: 'Keep six months of runway',
    d: 'Never let cash fall under six months of costs, unless you are profitable.',
  },
  promise: { n: 'Keep every promise', d: 'Never break a promise you make to someone on your team.' },
  equity: { n: 'Keep control until Series A', d: 'Keep at least 51% of the company until you have raised a Series A.' },
  bets: { n: 'Fewer gambles', d: 'Pick the risky option no more than one time in three.' },
};
function pledgeStep() {
  const p = S.pledge;
  if (!p || p.broke != null || !PLEDGES[p.k] || (S.phase !== 'garage' && S.phase !== 'hq')) return;
  let why = '';
  const d = S.dna || {};
  try {
    if (p.k === 'runway' && S.phase === 'hq' && netBurn() > 0 && runwayM() < 6) why = 'Runway fell under six months.';
  } catch (e) {}
  if (p.k === 'equity' && (S.goal || 0) < 2 && (S.own || 0) < 51)
    why = `Your stake fell to ${Math.round(S.own)}% before a Series A.`;
  if (p.k === 'bets' && (d.bet || 0) >= 4 && d.bet / (d.bet + (d.safe || 0)) > 0.34)
    why = 'More than one in three of your choices were gambles.';
  if (why) {
    p.broke = S.mi || 0;
    p.why = why;
    log(`Pledge broken: ${PLEDGES[p.k].n}. ${why}`, 'bad');
    emit({ t: 'feed', k: 'pledge', m: `broke their pledge: ${PLEDGES[p.k].n}` });
  }
}
function dnaOf(s: any) {
  const d = s.dna || {},
    ppl = s.ppl || [],
    n = (d.bet || 0) + (d.safe || 0);
  const ax = {
    risk: n ? Math.round((100 * (d.bet || 0)) / n) : 50,
    people: Math.round(
      clamp(
        (ppl.length ? ppl.reduce((a: any, p: any) => a + (p.trust || 0), 0) / ppl.length : 55) +
          8 * (d.kept || 0) -
          15 * (d.broke || 0),
      ),
    ),
    control: Math.round(clamp(s.own || 0)),
    grit: Math.round(clamp((100 * (s.mi || 0)) / 48)),
  };
  const type =
    ax.risk >= 45 && ax.grit >= 50
      ? ['The Gambler who lasts', 'You take big swings and survive them.']
      : ax.risk >= 45
        ? ['The Gambler', 'You take big swings. Some of them land.']
        : ax.people >= 70
          ? ['The Captain', 'People follow you because you look after them.']
          : ax.control >= 60
            ? ['The Owner', 'You give away as little of the company as you can.']
            : ax.grit >= 60
              ? ['The Grinder', 'You keep going long after others would stop.']
              : ['The Operator', 'Careful and steady. You rarely bet the company.'];
  const need = [
    ['bets', ax.risk - 35],
    ['promise', (d.broke || 0) * 30 + (70 - ax.people)],
    ['equity', 50 - ax.control],
    ['runway', ['broke'].includes(s.end) ? 60 : 20],
  ]
    .sort((a: any, b: any) => b[1] - a[1])
    .slice(0, 3)
    .map((x) => x[0]);
  return {
    axes: [
      { k: 'risk', n: 'Risk taking', v: ax.risk },
      { k: 'people', n: 'People first', v: ax.people },
      { k: 'control', n: 'Control kept', v: ax.control },
      { k: 'grit', n: 'Staying power', v: ax.grit },
    ],
    type: { n: type[0], d: type[1] },
    kept: d.kept || 0,
    broke: d.broke || 0,
    pledges: need.map((k) => ({ k, ...PLEDGES[k] })),
    pledge:
      s.pledge && PLEDGES[s.pledge.k]
        ? {
            k: s.pledge.k,
            ...PLEDGES[s.pledge.k],
            broke: s.pledge.broke,
            why: s.pledge.why,
            kept: s.pledge.broke == null && s.phase === 'over' && (s.mi || 0) >= 12,
          }
        : null,
  };
}
export function founderDNA(state?: any) {
  return dnaOf(state || S);
}
/** Founder Wrapped: the run as a short story about you. Your type, your two strongest habits, best and worst
 *  decisions from the company review, your toughest month, and the numbers, for slides and a share card. */
const END_LINE: any = {
  broke: 'Ran out of cash',
  burnout: 'Burned out',
  ipo: 'Listed on the stock exchange',
  acq: 'Sold the company',
  retire: 'Stepped down',
  leader: 'Led its market',
  ousted: 'Pushed out by the board',
  long: 'Still building',
};
export function wrappedInfo(state?: any) {
  const sv = S;
  if (state) setS(state);
  try {
    if (!S || !S.clim) return null;
    const dna = dnaOf(S),
      rv = reviewGame(S.revj || []),
      H = S.cashH || [],
      R = (k: any) => (({ brilliant: 5, great: 4, good: 3, inaccuracy: 2, mistake: 1, blunder: 0 }) as any)[k];
    const js = (S.revj || []).slice().sort((a: any, b: any) => R(b.mark) - R(a.mark)),
      best = js.find((j: any) => R(j.mark) >= 4) || null,
      worst = [...js].reverse().find((j) => R(j.mark) <= 1) || null;
    const hab = Object.keys(HABITS)
      .filter((k) => ((S.hbN || {})[k] || 0) >= 2 && (S.hb || {})[k] != null)
      .sort((a, b) => Math.abs(S.hb[b] - 0.5) - Math.abs(S.hb[a] - 0.5))
      .slice(0, 2)
      .map((k) => ({ k, n: HABITS[k].n, t: S.hb[k] >= 0.5 ? HABITS[k].hi : HABITS[k].lo }));
    let tough = null;
    for (const h of H) {
      const rw = h.x > h.r ? h.c / (h.x - h.r) : 99;
      if (!tough || rw < tough.rw) tough = { mi: h.mi, rw, c: h.c };
    }
    return {
      co: S.co,
      city: S.city,
      months: (S.mi || 0) + 1,
      end: S.phase === 'over' ? END_LINE[S.end] || '' : '',
      type: dna.type,
      habits: hab,
      accuracy: rv ? rv.accuracy : null,
      best: best ? { mi: best.mi, t: best.t, mark: best.mark } : null,
      worst: worst ? { mi: worst.mi, t: worst.t, mark: worst.mark, why: worst.why } : null,
      tough:
        tough && tough.rw < 12
          ? { mi: tough.mi, months: Math.max(0, Math.round(tough.rw * 10) / 10), cash: Math.round(tough.c) }
          : null,
      peak: Math.round(S.peak || 0),
      users: Math.round(S.users || 0),
      own: Math.round(S.own ?? 100),
      rival: (S.rival && S.rival.n) || '',
    };
  } catch (e) {
    return null;
  } finally {
    setS(sv);
  }
}
export function pledgeList() {
  return Object.keys(PLEDGES).map((k) => ({ k, ...PLEDGES[k] }));
}
function rememberMsg(p: any) {
  const mi = S.mi || 0,
    x: any = {
      sal: p.role === 'cofounder' || !ROLES[p.role] ? 0 : roleSal(p.role),
      mi,
      rival: (S.rival && S.rival.n) || '',
    };
  if (p.pr && mi >= p.pr.due) {
    const due = REMEMBERS.due(p, p.pr, x);
    if (p.id === S.firstHireId && p.pr.what === 'the lead on our next launch') {
      due.text = `“I still have the note on receipt #001 from ${S.firstOrder.buyer}. You said I could lead a launch. Is this one mine?”`;
      due.c[0].l = 'Hand over the launch';
      due.c[0].t = p.n + ' takes the lead and earns 3 experience points.';
    }
    return { ...due, prDue: 1 };
  }
  const arc = p.career;
  if (arc?.stage === 'waiting' && mi >= arc.at + 3 && !p.pr) {
    const role = rn(p.role).toLowerCase(),
      rival = S.rival?.n;
    const goal =
      p.tr === 'perfectionist'
        ? 'own the quality review'
        : p.tr === 'loyal'
          ? 'mentor our next hire'
          : p.tr === 'ambitious'
            ? 'run the next launch'
            : 'lead a small team';
    const recent = (p.mem || [])
      .slice()
      .reverse()
      .find((entry: any) =>
        [
          'broke our weekend agreement',
          'honoured our weekend agreement',
          'made time to mentor me',
          'shared the interview with me',
          'took the interview alone',
        ].includes(entry.m),
      );
    const history =
      `In ${dstr(arc.at)} you ${arc.kept ? 'kept' : 'broke'} your promise of ${arc.what}.` +
      (recent ? ' I remember when you ' + recent.m + '.' : '');
    const backed = !rival || p.trust >= 60 || (arc.kept && p.trust >= 40);
    const cost = Math.max(0, Math.round(x.sal * 0.5));
    arc.stage = 'asked';
    p.rmb = mi;
    return {
      career: true,
      rival,
      title: backed ? `${p.n} wants to lead` : `${rival} wants ${p.n} to lead`,
      text: `${history} “I joined as ${aRn(p.role)}. I want to ${goal}. ${backed ? 'Can I have a few days away from client work to get ready?' : rival + ' offered me that job. Can you give me a reason to stay?'}”`,
      learn:
        'Making time for a new lead costs capacity today. Replacing someone can cost both capacity and customer knowledge.',
      c: [
        {
          l: `Fund the handover · ${money(cost)}`,
          path: 'lead',
          /* days away from customers cost every company something, however little the money matters to it */
          fx: { cash: -cost, morale: 3, usersPct: -1 },
          trust: 14,
          m: 'gave me a chance to lead',
          t: `${p.n} gets time to train a backup and earns 3 experience points. The team now has someone else to call.`,
        },
        ...(backed
          ? []
          : [
              {
                l: `Let them join ${rival}`,
                path: 'rival',
                pro: ['one salary less'],
                con: [`${rival} gets someone who knows your customers`],
                act: 'leave',
                fx: { morale: -4 },
                trust: -5,
                m: 'let me go',
                t: `${p.n} joins ${rival} and takes their customer knowledge along. Your competitor gets stronger.`,
              },
            ]),
        {
          l: 'Keep the current role',
          path: 'stay',
          pro: ['they stay for now'],
          fx: { morale: -2 },
          trust: -8,
          m: 'kept me in the same role',
          t: `${p.n} stays in the same job. They stop volunteering for extra shifts.`,
        },
      ],
    };
  }
  if (mi - (p.rmb ?? -99) < 6) return null;
  const e: any = (p.mem || [])
    .filter(
      (e: any) =>
        !e.cb &&
        !(p.cbm || []).includes(e.m) &&
        mi - e.mi >= 6 &&
        Math.abs(e.d) >= 10 &&
        ((e.d > 0 && p.trust >= 70) || (e.d < 0 && p.trust <= 45)),
    )
    .sort((a: any, b: any) => Math.abs(b.d) - Math.abs(a.d))[0];
  if (!e) return null;
  e.cb = 1;
  (p.cbm = p.cbm || []).push(e.m);
  p.rmb = mi;
  x.when = dstr(e.mi);
  return e.d > 0 ? REMEMBERS.good(p, e, x) : REMEMBERS.bad(p, e, x);
}
/* a city office with too few people comes to you as a story: customers there wait, and the city's growth halves */
/* a city asks once a year at most, and no two cities ask within the same quarter: the same message every few months was upkeep, not a decision */
function cityStep() {
  const mi = S.mi || 0;
  if (S.ctyMi === mi) return;
  S.ctyMi = mi;
  const at = (S.ctyAt = S.ctyAt || {});
  if (mi - Math.max(-99, ...(Object.values(at) as number[])) < 3) return;
  const c = S.cities
    .filter(
      (c: any) =>
        c !== homeCity() && officeOf(c) && officeOf(c)!.lvl > 0 && mi - (at[c] ?? -99) >= 12 && cityHealth(c) < 0.5,
    )
    .sort((a: any, b: any) => cityHealth(a) - cityHealth(b))[0];
  if (!c) return;
  at[c] = mi;
  const n = placedIn(c),
    d: any = cityDesks(c),
    lid = S.leads && S.leads[c],
    lead = lid && (S.ppl || []).find((p: any) => p.id === lid);
  inboxAdd({
    from: lead ? lead.n : `${c} office`,
    title: `${c} is short of people`,
    text: `${n ? `Only ${n} of ${d} desks in ${c} are filled` : `Nobody works from your ${c} office yet`}${lead ? `, and ${lead.n} is covering for everyone` : ''}. Customers there wait longer, and a city without its own team brings in about half the growth of a staffed one.`,
    learn:
      'Founders who expand put a local team and a city lead in place before the launch party. A city run from HQ by phone loses to the local rival who answers in person.',
    exp: mi + 2,
    c: [
      {
        l: 'Send two people from HQ for two months',
        fx: { morale: -3 },
        cboost: c,
        t: `Two of your best fly to ${c}. HQ feels the gap, but ${c} steadies.`,
      },
      {
        l: `Pay a recruiter to fill ${c}'s desks (${money(Math.round(120000 * cityMul('sal')))})`,
        fx: { cash: -Math.round(120000 * cityMul('sal')) },
        t: `A recruiter starts on roles in ${c}. Hire the sales, support, operations or marketing people they find from the team screen.`,
      },
      { l: 'Leave it for now', fx: { usersPct: -1.5 }, t: `${c} customers notice. Some leave for a local rival.` },
    ],
  });
}
/* Once a month: a promise that has come due is put in the queue of cards, where it waits its turn like any other. */
function owedMonth() {
  if (!S.owed || !S.owed.length || S.phase !== 'hq') return;
  const d = Owed.due(S.owed, S.mi || 0);
  S.owed = d.later;
  for (const card of d.now) (S.endQ = S.endQ || []).push(JSON.parse(JSON.stringify(card)));
}
/* A card on which the co-founder goes: she goes. She stops working, leaves the people page with a goodbye, and no later
   card speaks as if she were here. (The card used to say she had left and change nothing.) */
function cofGoes() {
  const co = cofPerson();
  if (co) personLeave(co);
  else S.cofLeft = 1;
}
function personLeave(p: any) {
  if (S.phase === 'garage' && p.id === S.firstHireId) {
    detachPerson(p);
    S.team = Math.max(0, S.team - 1);
  } else if (p.role === 'cofounder') {
    detachPerson(p);
    S.cofLeft = 1;
  } else if (p.exec) detachPerson(p);
  else removeStaff(p.role, undefined, p);
  log(`${p.n} has left ${S.co}.`, 'bad');
  /* the moment on screen: for a co-founder, and for anybody who had been here a year */
  const here = Math.max(0, (S.mi || 0) - (p.mi ?? S.mi ?? 0));
  if (S.phase === 'hq' && p.n) {
    if (p.role === 'cofounder') mourn('left', `${p.n} has left`, `You run ${S.co} alone now.`);
    else if (here >= MOURN_AFTER)
      mourn(
        'left',
        `${p.n} has left`,
        `${here >= 24 ? Math.floor(here / 12) + ' years' : here + ' months'} at ${S.co}.`,
      );
  }
  sayGoodbye(p);
}
/* Someone with a name leaving is a letter in the inbox, a page in the company story and a line that stays on the people
   page (rules in farewell.ts). It is written from what the save holds about them: their months here, what they
   remember, the promise kept or broken, the rival they joined. */
export function sayGoodbye(p: any) {
  if (!S.clim || !p || !p.n) return;
  const mi = S.mi || 0,
    left = S.lastDefection && S.lastDefection.n === p.n && S.lastDefection.mi === mi ? S.lastDefection.rival : null;
  const f = Farewell.farewell({
    name: p.n,
    roleName: personTitle(p),
    company: S.co,
    joinedMi: p.mi ?? mi,
    nowMi: mi,
    trust: p.trust ?? 50,
    memories: p.mem || [],
    promise: p.career && p.career.what && p.career.kept != null ? { what: p.career.what, kept: !!p.career.kept } : null,
    rival: left,
    when: dstr,
  });
  inboxAdd({ title: f.title, from: p.n, text: f.text, pid: null, bye: 1 });
  recordPage('bye-' + p.id, p.n + ' left', f.text, 'opsl', p.n);
  S.gone = (S.gone || []).concat(f.gone).slice(-6);
}
import * as Farewell from './farewell.ts';
/* People come to you when something in the company gives them a reason: you just raised money (raise
   asks), a rival is strong or their trust is low (poaching), morale is low (burnout), you are hiring
   (referrals), a good month (credit), growth stalled or you expanded (co-founder pushback). */
function growth3() {
  const h = S.hist || [];
  return h.length > 3 && h[h.length - 4] > 0 ? Math.pow(h[h.length - 1] / h[h.length - 4], 1 / 3) - 1 : null;
}
function personReason(p: any) {
  const mi = S.mi || 0,
    r = S.rival,
    g = growth3(),
    h = S.hist || [],
    g1 = h.length > 1 && h[h.length - 2] > 0 ? h[h.length - 1] / h[h.length - 2] - 1 : 0;
  if ((p.askN || 0) >= 3 || mi - p.mi < 3 || mi - (p.asked ?? -99) < ((p.askN || 0) >= 2 ? 18 : 6))
    return null; /* each person comes to you about their trait at most three times */
  /* two people with the same nature do not come with the same request in the same half year */
  if (p.tr !== 'cofounder' && mi - (S.trAt?.[p.tr] ?? -99) < 5) return null;
  switch (p.tr) {
    case 'ambitious':
      if (S.lastRaise != null && mi - S.lastRaise <= 2)
        return `Word got around that you raised ${money(S.lastRaiseAmt || 0)}.`;
      if (mi - p.mi >= 12 && !p.raise) return `${p.n} has been with you a year without a raise.`;
      return null;
    case 'restless':
      if (r && r.str >= 0.55) return `${r.n} is growing fast and hiring aggressively.`;
      if (p.trust < 45) return `${p.n} has not felt heard lately.`;
      if (S.clim && S.clim.k === 'boom') return 'In a funding boom, every startup is hiring.';
      return null;
    case 'perfectionist':
      if (S.morale < 55) return `Team morale is ${Math.round(S.morale)} out of 100.`;
      if (heads() > 0 && UB() / heads() > 20000) return 'Each person is supporting far more customers than a year ago.';
      return null;
    case 'loyal':
      if ((S.pend || []).length || heads() < seats() - 1) return 'You have open desks to fill.';
      return null;
    case 'steady':
      if (g1 > 0.06) return `Revenue grew ${Math.round(g1 * 100)}% last month.`;
      return null;
    case 'cofounder':
      if (p.plan?.stage === 'active' || p.plan?.stage === 'earned' || p.pr) return null;
      if (S.cities.length > (p.cities || 1)) {
        p.cities = S.cities.length;
        return `You just opened in ${S.cities[S.cities.length - 1]}.`;
      }
      if (g != null && g < 0.02 && mi >= 12) return 'Growth has been flat for three months.';
      return null;
  }
  return null;
}
/* People you collect (crew.ts): a month with you is experience; levels make each person's ability stronger. */
/* The founder's playbook album: every "what real founders do" lesson you meet becomes a card, filed by the
   founder skill it teaches. Cards carry over between companies (profiles.album). */
function albumAdd(learn: any, title: any) {
  if (!S.clim || QUIET || !learn) return;
  let ti: any = title;
  if (typeof ti === 'function') {
    try {
      ti = ti(sec());
    } catch (e) {
      ti = '';
    }
  }
  const t: any = String(learn),
    id = 'L' + (hash(t) >>> 0).toString(36);
  const A = (S.pbook = S.pbook || []);
  if (A.some((x: any) => x.id === id)) return;
  A.push({
    id,
    t: t.slice(0, 300),
    ti: String(ti || '').slice(0, 80),
    a: areaOf('ev', String(ti || '') + ' ' + t) || 'people',
    mi: S.mi || 0,
  });
  if (A.length > 400) A.shift();
  log('New card for your playbook.', 'good');
}
export function albumOf(state?: any) {
  if (state) bindView(state);
  return (S && S.pbook) || [];
}
// One ongoing relationship per person. No hidden random roll or forced decision.
function teamBonds(ppl: any[], mi: number) {
  for (const p of ppl) if (p.peer && !ppl.some((q) => q.id === p.peer.id)) delete p.peer;
  const eligible = ppl.filter((p) => p.role !== 'cofounder' && mi - (p.mi ?? mi) >= 3);
  for (const a of eligible) {
    if (a.peer) {
      if (a.peer.kind !== 'rivals' || mi - a.peer.since < 3) continue;
      const b = eligible.find((p) => p.id === a.peer.id);
      if (!b || Math.min(a.trust ?? 50, b.trust ?? 50) < 65) continue;
      pair(a, b, 'allies', true);
      return;
    }
    const b = eligible.find(
      (b) =>
        b !== a &&
        !b.peer &&
        ((a.tr === 'ambitious' && b.tr === 'ambitious') || Math.min(a.trust ?? 50, b.trust ?? 50) >= 60),
    );
    if (!b) continue;
    pair(a, b, a.tr === 'ambitious' && b.tr === 'ambitious' ? 'rivals' : 'allies', false);
    return;
  }
  function pair(a: any, b: any, kind: string, repaired: boolean) {
    const friends = kind === 'allies';
    a.peer = { id: b.id, kind, since: mi };
    b.peer = { id: a.id, kind, since: mi };
    if (friends) {
      a.xp = (a.xp || 0) + 1;
      b.xp = (b.xp || 0) + 1;
    } else {
      a.trust = clamp((a.trust ?? 50) - 3);
      b.trust = clamp((b.trust ?? 50) - 3);
    }
    const title = repaired
      ? `${a.n} and ${b.n} made peace`
      : friends
        ? `${a.n} and ${b.n} teamed up`
        : `${a.n} and ${b.n} both want the lead`;
    const line = repaired
      ? `I asked ${b.n} to share the next review. I’m tired of finding out about good work after it’s shipped.`
      : friends
        ? `${b.n} stayed late to check my work. I took the morning shift so they could sleep in.`
        : `${b.n} presented our work without me. Next time I want my name on it too.`;
    recordPage('pair-' + a.id + '-' + b.id + '-' + mi, title, line, 'opsl', a.n);
    log(
      title + (friends ? ' · +1 XP each.' : ' · Both lost 3 trust. Rebuild trust with both to resolve it.'),
      friends ? 'good' : 'bad',
    );
  }
}
function crewMonth(ppl: any) {
  const mi = S.mi || 0;
  if (S.crewAt === mi) return;
  S.crewAt = mi;
  teamBonds(ppl, mi);
  for (const p of ppl) {
    const l0 = lvlOf(p.xp || 0);
    p.xp = (p.xp || 0) + learns(monthXP(p.trust ?? 50));
    const l1 = lvlOf(p.xp);
    if (l1 > l0) {
      const A = ABIL[p.role];
      log(`${p.n} reached level ${l1}.`, 'good');
      if (A)
        inboxAdd({
          title: `${p.n} reached level ${l1}`,
          from: p.n,
          text: `${p.n} has grown with ${S.co}. Their ability, ${A.n}, is stronger now: ${A.d(l1)} It recharges every ${abCd(p.role, l1)} months.`,
        });
    }
  }
}
/* People from your last company who offer to join again: one invitation at a time, once you have an HQ. */
function alumniStep() {
  const A = S.alumni;
  if (!A || !A.length || (S.inbox || []).some((m: any) => m.alum && !m.res)) return false;
  /* only invite once there is room: no desk, or still in their waiting months, means not yet */ if (
    (A[0].after || 0) > (S.mi || 0)
  )
    return false;
  try {
    if (!deskFor(A[0].role).ok) return false;
  } catch (e) {}
  const a = A.shift(),
    Ab = ABIL[a.role];
  if (!Ab || !ROLES[a.role] || !rOK(a.role)) return false;
  inboxAdd({
    alum: 1,
    title: `${a.n} wants to work with you again`,
    from: a.n,
    exp: (S.mi || 0) + 3,
    text: `${a.n}, your ${rn(a.role).toLowerCase()} at ${a.co || 'your last company'}, heard about ${S.co}. Level ${lvlOf(a.xp || 0)}, with ${Ab.n}: ${Ab.d(lvlOf(a.xp || 0))}`,
    c: [
      { l: `Welcome ${a.n} back (no hiring fee)`, alumHire: a, t: `${a.n} hands in their notice and joins you soon.` },
      { l: 'Not this time', t: `${a.n} wishes you luck.` },
    ],
  });
  return true;
}
/* Using a person's ability: ready every few months (sooner at higher levels), only if they trust you enough. */
function useAbility(id: any) {
  const p = (S.ppl || []).find((x: any) => x.id === id);
  if (!p) return 'nobody';
  const A = ABIL[p.role];
  if (!A) return 'no ability';
  const mi = S.mi || 0,
    l = lvlOf(p.xp || 0),
    cd = abCd(p.role, l);
  if (p.used != null && mi - p.used < cd)
    return (
      toast(`${p.n} can do this again in ${cd - (mi - p.used)} month${cd - (mi - p.used) === 1 ? '' : 's'}.`) ||
      'cooldown'
    );
  if ((p.trust ?? 50) < 40)
    return toast(`${p.n} is not in the mood to go the extra mile for you right now.`) || 'trust';
  const m = Math.max(0, mrr()),
    oc = Math.max(0, opsCost()),
    r = S.rival,
    fx =
      {
        build: { usersPct: l },
        deal: { cash: Math.round(m * 0.15 * l) },
        viral: { hype: 3 * l },
        save: { usersPct: l },
        rally: { morale: 4 * l },
        polish: { hype: 2 * l, usersPct: Math.ceil(l / 2) },
        focus: { morale: 2 * l, usersPct: Math.ceil(l / 2) },
        books: { cash: Math.round(m * 0.08 * l) },
        sweep: { cash: Math.round(oc * 0.1 * l) },
        terms: { cash: Math.round(oc * 0.12 * l) },
        night: { morale: 3 * l, hype: 2 * l },
        audit: { hype: l },
        shield: {},
      }[A.k] || {};
  if ((A.k === 'shield' || A.k === 'audit') && r)
    r.str = Math.max(0, Math.round((r.str - (A.k === 'shield' ? 0.02 : 0.01) * l) * 100) / 100);
  ap(fx, `${p.n}: ${A.n}`);
  stat('ability');
  p.used = mi;
  p.xp = (p.xp || 0) + 1;
  p.trust = clamp((p.trust ?? 50) + 2);
  log(`${p.n} used ${A.n}. ${A.d(l)}`, 'good');
  trailPush(`${p.n}: ${A.n}`, 'ability', 0, 0, 0);
  save();
  render();
}
export function peopleInfo(state?: any) {
  if (state) bindView(state);
  if (!S || !S.ppl) return [];
  const mi = S.mi || 0;
  return S.ppl.map((p: any) => {
    const l = lvlOf(p.xp || 0),
      A = ABIL[p.role],
      cd = abCd(p.role, l),
      wait = p.used == null ? 0 : Math.max(0, cd - (mi - p.used));
    const peer = p.peer && S.ppl!.find((other: any) => other.id === p.peer.id);
    return {
      peer: peer ? { name: peer.n, kind: p.peer.kind } : null,
      plan: p.plan,
      career: p.career,
      pr: p.pr,
      memory: p.mem?.slice(-2),
      id: p.id,
      n: p.n,
      role: p.role,
      roleName: personTitle(p),
      bond: p.role === 'cofounder' ? Bond.LINE[Bond.stance(p.trust ?? 60)] : '',
      tr: p.tr,
      trust: Math.round(p.trust ?? 50),
      lvl: l,
      xp: p.xp || 0,
      next: nextAt(p.xp || 0),
      from: p.from || '',
      ab: A ? { n: A.n, d: A.d(l), cd, wait, ok: wait === 0 && (p.trust ?? 50) >= 40 } : null,
    };
  });
}
export function crewOf(state?: any) {
  if (state) bindView(state);
  if (!S) return [];
  return crewFrom(S.ppl || [], S.co, new Date().toISOString().slice(0, 10));
}
function peopleStep() {
  if (S.phase === 'garage') return garageCareer();
  if (S.phase !== 'hq') return;
  const ppl = (S.ppl = S.ppl || []);
  crewMonth(ppl);
  cityStep();
  if (alumniStep()) return;
  if (S.flags && S.flags.priya === 'cofounder' && !ppl.some((p: any) => p.role === 'cofounder') && !S.cofLeft)
    ppl.unshift({
      id: 'p0',
      n: castName(S, 'priya'),
      role: 'cofounder',
      tr: 'cofounder',
      trust: 60,
      mi: S.mi || 0,
      cities: S.cities.length,
    });
  {
    /* how much the co-founder carries follows trust: a line in the log when it changes, never a pop-up */
    const co = ppl.find((p: any) => p.role === 'cofounder' && !p.gone);
    if (co) {
      const now = Bond.stance(co.trust ?? 60),
        said = Bond.turn(co.n, co.bond, now);
      if (said) log(said, now === 'back' ? 'bad' : now === 'carries' ? 'good' : '');
      co.bond = now;
    }
  }
  if ((S.inbox || []).some((m: any) => m.pid && !m.res)) return;
  for (const p of ppl) {
    const e: any = rememberMsg(p);
    if (e) {
      inboxAdd({ ...e, pid: p.id, from: p.n, exp: (S.mi || 0) + 2 });
      log(e.title.startsWith(p.n) ? e.title : `${p.n}: ${e.title}`);
      return;
    }
  }
  // Give the first few named hires a concrete ambition even if the founder never made a promise.
  const early = ppl.filter((p: any) => p.role !== 'cofounder').slice(0, 4);
  if (!ppl.some((person: any) => personReason(person)) && S.mi - (S.lastAmbition ?? -9) >= 3) {
    const p = early.find((p: any) => !p.pr && !p.career && !p.ambitionAt && S.mi - p.mi >= 4 && !p.gone);
    if (p) {
      p.ambitionAt = S.mi;
      S.lastAmbition = S.mi;
      const goal =
        p.tr === 'loyal'
          ? 'mentoring our next hire'
          : p.tr === 'ambitious'
            ? 'leading the next launch'
            : 'running the quality review';
      inboxAdd({
        pid: p.id,
        from: p.n,
        title: p.n + ' wants a bigger role',
        exp: S.mi + 3,
        text: '“I joined as a ' + rn(p.role).toLowerCase() + '. Could we talk about ' + goal + ' in six months?”',
        c: [
          {
            l: 'Promise a review in six months',
            trust: 8,
            promise: { what: goal, in: 6 },
            m: 'promised me a career review',
            t: 'The review goes on the calendar.',
          },
          { l: 'Keep the role as it is', trust: -3, m: 'said the role would stay the same', t: 'No commitment made.' },
        ],
      });
      return;
    }
  }
  for (const p of ppl) {
    const why = personReason(p);
    if (!why) continue;
    p.asked = S.mi || 0;
    p.askN = (p.askN || 0) + 1;
    (S.trAt = S.trAt || {})[p.tr] = S.mi || 0;
    if (p.tr === 'ambitious') p.raise = 1;
    const e: any = (ASKS as any)[p.tr](p, {
      sal: p.role === 'cofounder' || !ROLES[p.role] ? 0 : roleSal(p.role),
      rival: (S.rival && S.rival.n) || '',
      why,
    });
    inboxAdd({ ...e, pid: p.id, from: p.n, exp: (S.mi || 0) + 2 });
    return;
  }
}
function awayCheck(now: any) {
  if (!S.clim || !now || (S.phase !== 'garage' && S.phase !== 'hq')) return;
  const last = S.ts || now;
  if (now - last < 6 * 3600e3 || (S.mi || 0) < 2) return;
  if ((S.inbox || []).some((m: any) => m.away && !m.res)) return;
  const pp = S.phase === 'hq' && (S.ppl || []).filter((p: any) => (S.mi || 0) - p.mi >= 3);
  if (pp && pp.length && !(S.inbox || []).some((m: any) => m.pid && !m.res)) {
    for (const p of pp) {
      const e: any = rememberMsg(p);
      if (e) {
        inboxAdd({ ...e, pid: p.id, from: p.n, away: 1, exp: (S.mi || 0) + 1 });
        return;
      }
    }
    for (const p of pp) {
      const why = personReason(p);
      if (!why) continue;
      p.asked = S.mi || 0;
      p.askN = (p.askN || 0) + 1;
      (S.trAt = S.trAt || {})[p.tr] = S.mi || 0;
      if (p.tr === 'ambitious') p.raise = 1;
      const e: any = (ASKS as any)[p.tr](p, {
        sal: p.role === 'cofounder' || !ROLES[p.role] ? 0 : roleSal(p.role),
        rival: (S.rival && S.rival.n) || '',
        why,
      });
      inboxAdd({ ...e, pid: p.id, from: p.n, away: 1, exp: (S.mi || 0) + 1 });
      return;
    }
  }
  const h = S.hist || [],
    r = S.rival,
    x: any = {
      rival: (r && r.n) || '',
      co: S.co,
      users: S.users,
      mrr: mrr(),
      hype: S.hype,
      campus: S.phase === 'hq',
      eng: st('eng'),
      growth: h.length > 1 && h[h.length - 2] > 0 ? h[h.length - 1] / h[h.length - 2] - 1 : 0,
      rivalCheaper: !!(r && r.price < lev().price - 0.05),
    };
  const fit = AWAY.filter((a) => {
    try {
      return a.when(x);
    } catch (e) {
      return false;
    }
  });
  if (!fit.length) return;
  const e: any = fit[hh('away', Math.floor(now / 864e5)) % fit.length].make(x);
  inboxAdd({ ...e, from: 'While you were away', away: 1, exp: (S.mi || 0) + 1 });
  log(`While you were away: ${e.title}.`);
}
/* ---------- rivals that fight back: now in systems/rivals.ts ---------- */
import { RIVP, econStep, rivalBrain__ } from './systems/rivals.ts';
/* ---------- investors with memory, and a board with opinions: now in systems/investor-memory.ts ---------- */
import { AGENDA, boardStep__, deskFor, inboxHire } from './systems/investor-memory.ts';
export { trackInfo } from './systems/investor-memory.ts';
/* ---------- the fight for the city, after HQ level 7: rules in turf.ts, the company's side in systems/turf-war.ts ---------- */
import { raceAnswer, raceHome, raceMonth, raceNews } from './systems/race.ts';
import { becomeAct, becomeMonth, becomeOpen } from './systems/become.ts';
import { aheadMonth, marketMonth__, marketNews__, marketPrep } from './systems/the-market.ts';
import {
  foeReports,
  rivalNow,
  friendCopy,
  friendHere,
  friendMonth,
  friendReal,
  foesFound,
  founderMove__,
  turfAct__,
  turfCopy,
  feedFight,
  fightSides,
  push,
  turfDid,
  turfMonth__,
  turfOpen__,
} from './systems/turf-war.ts';
export { turfOpens, turfStrength, turfView } from './systems/turf-war.ts';
export { campusAt, campusIn, homeView, raceView } from './systems/race.ts';
import { areaAct, areasNow, campusAt as campusAtNow } from './systems/race.ts';
export { becomeView } from './systems/become.ts';
export { marketView } from './systems/the-market.ts';
const turfMonth = () => inStream('turf', turfMonth__),
  turfOpen = () => inStream('turf', turfOpen__),
  turfAct = (a: any) => inStream('turf', () => turfAct__(a)),
  founderMove = (a: any) => inStream('turf', () => founderMove__(a));
/* ---------- operations: the department that keeps your promise to customers: now in systems/operations.ts ---------- */
import { headMakes, headsMonth, officeHead } from './systems/office-heads.ts';
import { aimAct, aimMonth, aimWorth } from './systems/ambition.ts';
import { bigAnswer, bigBetter, bigMonth, bigStop, bigWorth } from './systems/big-thing.ts';
import { answered, cameBack } from './systems/came-back.ts';
import { letterAgain, letterAnswered, written } from './systems/letters-again.ts';
import { learns, prioAct, prioMonth, prioWorth } from './systems/priority.ts';
import { fileMonth } from './systems/rival-file.ts';
import { pactAct, pactMonth, pactWorth, rivalEar, rivalPrice } from './systems/rivalry.ts';
import { succMonth, succOpts, takeOver } from './systems/succession.ts';
import { cfoAtWork, execPay, execs, seat, seatTitle, tableMonth } from './systems/leadership.ts';
export { tableInfo } from './systems/leadership.ts';
import {
  delegate,
  delegateMonth,
  headsOffice,
  inCharge,
  industryClose,
  operate,
  opsCfg,
  storeMind,
  storeMinder,
  storeMove,
  yearAct,
  yearStep,
} from './systems/operations.ts';
export { chargeInfo, industryInfo, mandateInfo, storeInfo, worksInfo, yearInfo } from './systems/operations.ts';
/* ---------- campus service and shift cover ---------- */
import * as Service from './service-recovery.ts';
export function serviceInfo() {
  if (!S?.clim || S.phase !== 'hq') return null;
  const health = opsNow().h;
  const offer = health < 60 ? Service.coverage(S, health, PLOT, S.hist?.at(-1) ?? mrr()) : null;
  const shift = S.service?.shift?.month === S.mi ? S.service.shift : null;
  const outcome = S.service?.outcome?.month === S.mi - 1 ? S.service.outcome : null;
  const risk = Service.pressure(S.service);
  if (!offer && !shift && !outcome && !risk.extraChurn) return null;
  return {
    offer,
    shift,
    outcome,
    health,
    ...risk,
    backlog: Service.backlog(S.service),
    misses: S.service?.misses || 0,
  };
}
function coverService(a: any) {
  const q = serviceInfo()?.offer;
  if (!q || a.t !== String(q.month) || a.i !== q.plot || a.name !== (q.who || '') || typeof a.on !== 'boolean')
    return no('The shift has changed. Review the building again.');
  const paid = a.on,
    fee = paid ? q.fee : 0;
  if (a.budget !== fee) return no('The fee changed. Review the shift again.');
  if (!paid && !q.canAsk) return no('This teammate needs a break.');
  if (paid && (fee > S.cash || !cashKeep(fee))) return no('Keep a month of costs in reserve.');
  if (paid) {
    S.cash -= OUT(fee, 'op', 'Service cover');
    S.fin.cur.ops += fee;
  }
  const person = q.who && S.ppl!.find((p: any) => p.id === q.who);
  if (person) {
    const trust = paid ? 3 : -6;
    person.trust = clamp((person.trust ?? 50) + trust);
    if (!paid) person.restUntil = S.mi + 3;
    personRemember(
      person,
      {},
      { m: paid ? 'paid for backup so I could finish on time' : 'asked me to cover a late shift', trust },
      false,
    );
  }
  const record = S.service || (S.service = {});
  record.shift = { month: q.month, plot: q.plot, who: q.who, name: q.name, paid, fee };
  const line = paid ? 'Backup booked for ' + money(fee) : q.name + ' took the late shift';
  log(line + ' · service +18 until month end.', 'good');
  toast(line);
  snd('ok');
}
function serviceClose() {
  if (!S.clim || S.phase !== 'hq') return;
  const result = Service.closeService(S, opsNow().h);
  if (!result) return;
  const title = result.recovered ? 'Service recovered' : 'Still stretched';
  log(title + ' · ' + result.line, result.recovered ? 'good' : 'bad');
  if (result.name) recordPage('shift-' + S.mi, title, result.line, 'opsl', result.name);
}
function opsNow() {
  const mi = S.mi || 0,
    se = S.clim ? seasonNow().mul : 1,
    c = Math.max(1, cap()),
    load = (S.users * se) / c,
    crewT = S.opsCrew && S.opsCrew.until > mi ? S.opsCrew.n : 0;
  const crew = 1 + st('ops') * rw('ops') * 1.5 + sum('wh') * bw('wh') * 0.5 + sum('hub') * 0.3 + crewT,
    stretch = (UB() * se) / 8000 / crew,
    boost = S.opsBoost && S.opsBoost.until > mi ? S.opsBoost.v : 0;
  const h = clamp(
    Math.round(
      100 -
        Math.max(0, load - 0.7) * 150 -
        Math.max(0, stretch - 1) * 20 -
        (S.morale < 40 ? 10 : 0) -
        (S.opsDebt || 0) +
        boost +
        Service.lift(S.service, mi),
    ),
  );
  return { h, load, stretch, se };
}
const opsChurn = () => {
  if (!S.clim || S.phase !== 'hq') return 1;
  const h = opsNow().h;
  return (
    1 +
    (Math.max(0, 60 - h) / 60) * 0.6 +
    Service.pressure(S.service).extraChurn / 100 +
    exposure(S.sector) * (Turf.pull(S.turf, Object.values(S.fronts || {})) - 1)
  );
};
function opsRaise__(why: any) {
  if (!S.clim || S.phase !== 'hq') return;
  if ((S.inbox || []).some((m: any) => m.ops && !m.res)) return;
  const mi = S.mi || 0,
    o = opsCfg(),
    N = opsNow(),
    se = seasonNow();
  const costShare = mrr() > 0 ? Math.round((opsCost() / mrr()) * 100) : 0,
    goods = ['marketplace', 'food', 'brand', 'hardware'].includes(ARCH());
  const k =
    N.load > 0.85
      ? 'capacity'
      : N.stretch > 1.2
        ? 'stretch'
        : se.mul > 1.1
          ? 'spike'
          : goods && !sum('wh') && S.users > 3000 && rng() < 0.5
            ? 'supply'
            : costShare > 60
              ? 'cost'
              : 'minor';
  /* the same warning (full capacity, a stretched team) at most once every three months */ {
    const ka = (S.opsKAt = S.opsKAt || {});
    if ((k === 'capacity' || k === 'stretch') && mi - (ka[k] ?? -99) < 3) return;
    ka[k] = mi;
  }
  const nb = needs().find((x) => x.k === 'b'),
    x: any = {
      o,
      metric: o.fmt(N.h),
      util: Math.round(N.load * 100),
      stretch: Math.round(N.stretch * 10) / 10,
      season: se.name || 'The rush',
      costShare,
      money,
      co: S.co,
      hire: hireCost('ops'),
      build: nb ? bname(nb.t) : bname(bw('wh') >= bw('farm') ? 'wh' : 'farm'),
    };
  const e: any =
      k === 'minor'
        ? OPS_PROBLEMS.minor[(S.opsN = (S.opsN || 0) + 1) % OPS_PROBLEMS.minor.length](x)
        : OPS_PROBLEMS[k](x),
    minor = k === 'minor' || k === 'spike';
  for (const choice of e.c || []) if (choice.hireOps) choice.fee = x.hire;
  const m = inboxAdd({ ...e, from: 'Operations', ops: k, exp: mi + 1 });
  if (m && minor && st('ops') > 0) {
    msgResolve(m, 0, false);
    m.res = `Your ops lead handled it: ${m.res}`;
    m.read = 0;
  }
}
function opsStep() {
  if (!S.clim || S.phase !== 'hq') return;
  S.opsDebt = Math.max(0, (S.opsDebt || 0) - 2);
  if (opsNow().h < 45) opsRaise('health');
}
function opsDaily(now: any) {
  if (!S.clim || S.phase !== 'hq' || !now || (S.mi || 0) < 1) return;
  const d: any = alDay(now);
  if (S.opsDay === d) return;
  S.opsDay = d;
  opsRaise('day');
}
function opsApply(c: any, r: any, late: any) {
  const mi = S.mi || 0,
    v = r.ops ?? c.ops;
  if (v > 0) S.opsBoost = { v: Math.max(v, S.opsBoost && S.opsBoost.until > mi ? S.opsBoost.v : 0), until: mi + 3 };
  else if (v != null) S.opsDebt = (S.opsDebt || 0) + 6 - v;
  if (late) S.opsDebt = (S.opsDebt || 0) + 4;
  if (c.crew) S.opsCrew = { n: c.crew, until: mi + 3 };
  if (c.opsPct) S.opsTemp = { mul: 1 + c.opsPct / 100, until: mi + 3 };
  const cut = r.opsCut || c.opsCut;
  if (cut) S.opsAdj = Math.max(0.6, (S.opsAdj || 1) * (1 - cut / 100));
  if (c.slow) lev().budget = Math.round(lev().budget * c.slow);
}
function climStep() {
  paidMonth();
  headsMonth();
  aimMonth();
  pactMonth();
  fileMonth();
  prioMonth();
  succMonth();
  tableMonth();
  bigMonth();
  towerStep();
  standingBudget();
  standingStep();
  pipeStep();
  laterStep();
  cxStep();
  nerveStep();
  mindStep();
  smeStep();
  outlookStep();
  econStep();
  boardStep();
  opsStep();
  yearStep();
  if (!QUIET && S.clim) {
    try {
      const shipped = (S.launched || []).length;
      launchStep(S, KAPI());
      for (const x of (S.launched || []).slice(shipped))
        turfDid([{ f: 'product', v: x.ok ? 7 : -4 }], x.ok ? `${x.n} landed` : `${x.n} flopped`);
      const copied = S.rivalCopy?.n;
      accountsStep(S, KAPI());
      if (copied && !S.rivalCopy) push([{ f: 'product', v: 5 }], 'rival', `${S.rival?.n} copied ${copied}`);
      pressStep(S, KAPI());
    } catch (e) {}
  }
  climRoll();
}
/* the funding climate turns: every 18-30 months, a winter for 12-18; a winter is always followed by a thaw */
function climRoll() {
  const c = S.clim;
  if (c && c.k === 'winter' && c.until - (S.mi || 0) > 18) c.until = (S.mi || 0) + 12 + (climH('gap', c.n || 0) % 7);
  if (!c || (S.mi || 0) < c.until) return;
  const n = (c.n || 0) + 1;
  let k = climK(n);
  if (c.k === 'winter' && k === 'winter') k = climH('thaw', n) % 3 ? 'normal' : 'boom';
  c.n = n;
  c.until = (S.mi || 0) + (k === 'winter' ? 12 + (climH('gap', n) % 7) : 18 + (climH('gap', n) % 13));
  if (k === c.k) return;
  c.k = k;
  delete S.ipoWinterOk;
  const C = CLIM[k];
  log(`Market news: ${C.t}. ${C.d}`, k === 'winter' ? 'bad' : k === 'boom' ? 'good' : '');
  toast(C.t);
  inboxAdd({ title: `Market news: ${C.t}`, text: C.d, from: 'The news' });
}
function futureMonth() {
  const y = yearNow();
  if (!invented(y)) return;
  if (!S.futAt) S.futAt = S.mi + 2 + (hh('fut0') % 6);
  if (S.mi < S.futAt) return;
  const n = S.futN || 0;
  let t = FUT[(hh('fut', n) + n * 7) % FUT.length];
  {
    const rec = S.futK || [];
    for (let j = 1; j < FUT.length && (rec.includes(t.k) || (t.k === 'tariff' && !goods())); j++)
      t = FUT[(hh('fut', n) + n * 7 + j) % FUT.length];
    S.futK = [...rec, t.k].slice(-Math.min(5, FUT.length - 1));
  }
  S.futN = n + 1;
  S.futAt = S.mi + 18 + (hh('futgap', n) % 14);
  S.macro = { k: t.k, gm: t.gm, px: t.px || 0, until: S.mi + t.mo };
  /* money does not stay easy in a recession: the two market stories have to agree */
  if (t.k === 'rec' && S.clim?.k === 'boom') {
    S.clim.k = 'normal';
    delete S.ipoWinterOk;
  }
  const sz = Math.max(200000, Math.round(arr() * 0.04));
  endQ({ title: t.title, text: t.text, c: t.c.map((c) => ({ ...c, sz })) });
  log(`${y}: ${t.title}.`);
}

/* --- founder age, succession and retirement --- */
function succeed(k: any) {
  if (S.phase !== 'hq') return 'not now';
  const o = succOpts().find((x) => x.k === k);
  if (!o) return 'bad choice';
  (S.gens = S.gens || []).push({ name: S.name, from: dstr(S.genAt || 0), to: today(), value: empireValue() });
  const prev = S.name;
  S.name = o.name;
  S.age0 = o.age;
  S.genAt = S.mi;
  S.gen = (S.gen || 1) + 1;
  S.succAsk = 0;
  if (o.who === 'child') S.family = (S.family || 0) + 1;
  takeOver(o);
  log(
    `Chapter ${S.gen}: ${prev} hands ${S.co} to ${o.name}, ${o.role.toLowerCase()}. ${prev} stays on as chairman.`,
    'good',
  );
  celebrate('succ', `Chapter ${S.gen}: ${o.name}`, `${prev} hands over ${S.co}.`);
  setM(null);
  save();
  render();
}
function ageMonth() {
  if (S.age0 == null) {
    S.age0 = 29 + (hh('age0') % 5);
    S.genAt = 0;
  }
  const a = founderAge();
  if (a >= 60 && !S.succAsk && S.mi >= (S.succAt || 0) && S.phase === 'hq') {
    S.succAsk = 1;
    endQ({
      title: `${S.name} turns ${a}`,
      text: `The board asks the question nobody likes: who runs ${S.co} after you? You can hand over now, or keep going and decide later.`,
      c: [
        { l: 'Choose a successor now', fx: {}, x: 'succ', t: 'You open the succession plan.' },
        { l: 'Not yet. I have years left.', fx: { morale: 2 }, x: 'later', t: 'The board will ask again.' },
      ],
    });
  }
  if (a >= 72 && !M && S.phase === 'hq' && !S.succForced) {
    S.succForced = 1;
    setM({ k: 'succ', forced: 1, opts: succOpts() });
  }
}
function legacy() {
  const worth = Math.round((coValue() * S.own) / 100 + portfolioValue() + (S.pcash || 0) + divsValue()),
    jobs = Math.max(S.peakTeam || 0, heads() + (S.team || 0)),
    countries = 1 + (S.abroad || []).filter((x: any) => x.live).length,
    gens = S.gen || 1,
    years = Math.floor((S.mi || 0) / 12),
    ranks = (S.rankHit || []).length;
  const score = Math.round(
    Math.sqrt(Math.max(0, worth) / 1e5) * 4 +
      jobs * 2 +
      (countries - 1) * 120 +
      (gens - 1) * 150 +
      (S.qn || 0) * 6 +
      (S.exits || 0) * 40 +
      years * 10 +
      ranks * 80,
  );
  return { score, worth, jobs, countries, gens, years, exits: S.exits || 0, ranks };
}
function retireNow() {
  if (S.phase !== 'hq') return 'not now';
  S.legacy = legacy();
  S.mcap = S.listed ? mcapNow() : S.mcap;
  return end(S.listed ? 'ipo' : 'retire');
}

/* --- long-term goals: most valuable company in the country, then the world --- */
const TOP1: any = { in: 2e13, us: 4.5e12, uk: 2.5e11, sg: 1.5e11, ae: 9e11, ng: 1.5e13 };
const toUnits = (c: any, v: any) => (c === 'in' ? v : v / META[c].m);
const usd = (v: any) => (homeC() === 'in' ? v * 85 : toUnits('us', v));
function ladder() {
  const c = homeC(),
    name = c === 'in' ? 'India' : COUNTRY_LIST.find((x) => x.id === c)!.name,
    top = toUnits(c, TOP1[c]),
    w = usd;
  return [
    { id: 'c100', n: `Top 100 companies in ${name}`, at: top / 20 },
    { id: 'c10', n: `Top 10 in ${name}`, at: top / 3 },
    { id: 'c1', n: `Most valuable company in ${name}`, at: top },
    { id: 'w100', n: 'Top 100 companies in the world', at: w(1.5e11) },
    { id: 'w10', n: 'Top 10 in the world', at: w(1.2e12) },
    { id: 'w1', n: 'Most valuable company in the world', at: w(4.5e12) },
  ].sort((a, b) => a.at - b.at);
}
function rankMonth() {
  const v = empireValue();
  S.rankHit = S.rankHit || [];
  for (const r of ladder())
    if (v >= r.at && !S.rankHit.includes(r.id)) {
      S.rankHit.push(r.id);
      S.hype = clamp(S.hype + 8);
      log(`${S.co} is now one of the ${r.n.replace(/^Most valuable company/, 'most valuable companies')}.`, 'good');
      celebrate('rank', r.n, `${S.co} is worth ${money(v)}.`);
    }
}

function endlessMonth() {
  S.peakTeam = Math.max(S.peakTeam || 0, heads() + (S.team || 0));
  ageMonth();
  if (S.phase !== 'hq') return;
  abroadMonth();
  portfolioMonth();
  futureMonth();
  rankMonth();
}
function endlessChoice(c: any) {
  const sz = c.sz || Math.max(200000, Math.round(arr() * 0.04));
  if (c.x === 'coverShift' || c.x === 'coverTemps') {
    S.supportShift = { until: S.mi + 2, extra: c.x === 'coverShift' ? 2000 : 4000 };
    return;
  }
  if (c.x?.startsWith?.('big:')) return bigAnswer(c.x);
  if (c.x?.startsWith?.('air:')) return recordAir(S, c, cap());
  if (c.x === 'seat') S.boardSeats = (S.boardSeats || 0) + 1;
  else if (c.x === 'lose') S.boardSeats = (S.boardSeats || 0) + 2;
  else if (c.x === 'plan') {
    S.cash = SETC(Math.max(0, S.cash - Math.round(S.cash * 0.08)), 'legal', 'Succession planning (lawyers, trusts)');
  } else if (c.x === 'save') S.cash += IN(sz, 'event', WHY || 'Savings decision');
  else if (c.x === 'spend') S.cash = SETC(Math.max(0, S.cash - sz), 'event', WHY || 'Spending decision');
  else if (c.x === 'topup') S.cash += IN(sz * 4, 'fund', WHY || 'Founder top-up');
  else if (c.x === 'automate') {
    hbNudge('automate', 1, 0.5);
    /* AI agents replace half the support team and a quarter of operations: two months' severance each, and the agents keep covering those customers */ const ns =
        Math.floor(st('sup') * 0.5),
      no = Math.floor(st('ops') * 0.25),
      n = ns + no;
    if (n) {
      /* a company with nobody in operations has no count to take from: it became NaN and the headcount with it */
      S.staff.sup = st('sup') - ns;
      S.staff.ops = st('ops') - no;
      const sev = 2 * (ns * roleSal('sup') + no * roleSal('ops'));
      S.cash = SETC(Math.max(0, S.cash - sev), 'salary', 'Severance: roles taken over by AI agents');
      log(
        `${n} ${n === 1 ? 'person was' : 'people were'} let go as AI agents took over their work. Severance: ${money(sev)}. The rest of the team is watching how you handle it.`,
        'bad',
      );
    }
    S.aiSup = (S.aiSup || 0) + Math.max(4000, ns * 4000);
  } else if (c.x === 'reskill') {
    hbNudge('automate', 0.3, 0.3);
    hbNudge('care', 1, 0.2);
    /* training costs about a month of the team's salary, nobody leaves, and agents make each support person cover more customers */ const cost =
      Math.round((heads() || 1) * 40000);
    S.cash = SETC(Math.max(0, S.cash - cost), 'event', 'Training the team to work with AI agents');
    S.aiSup = (S.aiSup || 0) + st('sup') * 2000 + 2000;
  } else if (typeof c.x === 'string' && c.x.startsWith('chout:')) {
    const cc = S.chain && S.chain[c.x.slice(6)];
    if (cc) cc.out = 1;
  } else if (typeof c.x === 'string' && c.x.startsWith('chdm:')) {
    const cc = S.chain && S.chain[c.x.slice(5)];
    if (cc) {
      cc.dm = Math.max(-0.02, Math.round(((cc.dm || 0) - 0.005) * 1000) / 1000);
      cc.at = S.mi || 0;
      cc.ren = 0;
      chFx();
    }
  } else if (typeof c.x === 'string' && c.x.startsWith('chlk:')) {
    const cc = S.chain && S.chain[c.x.slice(5)];
    if (cc) {
      cc.at = S.mi || 0;
      cc.lk = 12;
      cc.ren = 0;
    }
  } else if (c.x === 'aiback') {
    S.aiSup = (S.aiSup || 0) + 2000;
    S.aiBack = 1;
  } else if (c.x === 'loan') {
    (S.loans = S.loans || []).push({ k: 'debt', ...amort(sz * 3, 0.1, 24), share: 0 });
    S.cash += IN(sz * 3, 'loan', 'Expansion loan received');
    if (S.fin && S.fin.cur) S.fin.cur.raised += sz * 3;
  } else if (c.x === 'later') ((S.succAsk = 0), (S.succAt = S.mi + 36));
  else if (c.x === 'succ') {
    S.endSucc = 1;
  }
}
function empireInfo(state: any) {
  const sv = S;
  setS(state);
  try {
    const listed = !!S.listed;
    return {
      unlocked: unlockedEmpire(),
      value: empireValue(),
      coValue: coValue(),
      pcash: S.pcash || 0,
      age: founderAge(),
      gen: S.gen || 1,
      gens: S.gens || [],
      name: S.name,
      market: {
        listed,
        wasListed: !!S.wasListed,
        rating: analystRating(),
        px: S.px,
        ipoPx: S.ipoPx,
        own: S.own,
        seats: S.boardSeats || 0,
        weak: S.weak || 0,
        privCost: listed ? takePrivateCost() : 0,
        privCash: listed ? Math.round(takePrivateCost() * 0.25) : 0,
        relistIn: S.wasListed && !listed ? Math.max(0, 12 - (S.mi - (S.privAt || 0))) : 0,
        exch: exchName(),
      },
      abroad: abroadList(),
      deals: unlockedEmpire() ? deals() : [],
      port: (S.port || []).map((p: any) => ({
        n: p.n,
        sec: p.sec,
        c: p.c,
        stage: STAGES[p.stage],
        val: p.val,
        own: p.own,
        cost: p.cost,
        st: p.st,
        note: p.note,
        stake: Math.round((p.val * p.own) / 100),
        canAdvise: p.st === 'live' && S.mi - p.adv >= 6,
      })),
      portValue: portfolioValue(),
      exits: S.exits || 0,
      ladder: ladder().map((r) => ({ ...r, hit: (S.rankHit || []).includes(r.id) })),
      legacy: legacy(),
      macro: S.macro && S.mi < S.macro.until ? S.macro.k : '',
      year: yearNow(),
    };
  } finally {
    setS(sv);
  }
}

// One setup decision before month one. Old saves, demos and team starts keep their original opening.
export function workplaceInfo(s: GameState) {
  if (s?.phase !== 'garage' || s.mi !== 0 || s.card !== 'cofounder' || s.out || s.mv || !s.workplace) return null;
  const unit = s.workplace.unit;
  /* the three first addresses follow the trade (first-place.ts); the first is always free */
  const sites = placesFor(String(s.sector), archFor(String(s.sector), sec()?.base), !PK).map((x) => ({
    ...x,
    /* read out: the note once the sign is up, and how the first buyer heard of you */
    cost: x.units * unit,
  }));
  /* the part of the city comes before the room in it (systems/race.ts) */
  const areas = S.seed === s.seed && !S.homeAt && s.workplace.site == null ? areasNow() : null;
  return { sites, site: s.workplace.site, opened: s.workplace.opened, areas };
}
const lcFirst = (t: string) => t.charAt(0).toLowerCase() + t.slice(1);
/** Where the founder began, for the first capacity building at home: what was paid for on day one is not one of its levels. */
export function beganIn(i: number): string {
  const site = S?.phase === 'hq' && S.b.find((b: any) => b.t === 'farm')?.i === i ? S.workplace?.site : null;
  if (site == null || Math.floor(i / PLOT) !== 0) return '';
  return lcFirst(placesFor(String(S.sector), archFor(String(S.sector), sec()?.base), !PK)[site]?.name || '');
}
function workplaceAct(a: any) {
  const info = workplaceInfo(S);
  if (!info || info.site != null || !Number.isInteger(a.i) || !info.sites[a.i]) return 'not now';
  const site = info.sites[a.i];
  if (site.cost && (S.cash < site.cost || !cashKeep(site.cost))) return 'insufficient runway';
  if (site.cost) {
    S.cash -= OUT(site.cost, 'op', 'First workplace · ' + site.name);
    S.fin.cur.ops += site.cost;
  }
  S.workplace.site = a.i;
  mood(site.morale, 'Your first workplace');
  S.hype = clamp(S.hype + site.hype);
  if (site.users) S.users += site.users;
  const area = S.homeAt ? campusAtNow(S.city)?.n : '',
    line = `I put up the first ${S.co} sign in ${area ? area + ', ' : ''}${S.city}. The address: ${lcFirst(site.name)}.`;
  recordPage('workplace', 'Our first workplace', line);
  log(line, 'good');
}
// A single order, separate from the recurring user base. Use the same product pricing and books as later orders.
const firstRequests: Record<string, [string, string, string, string]> = {
  aiglobal: [
    'Our support inbox has three hundred unread emails before Black Friday. Can your agent start tonight?',
    'Set it up yourself overnight',
    'Send the setup guide',
    'By morning in Ohio, the inbox was empty.',
  ],
  insure: [
    'My wife and I have never had insurance. Can someone explain which policy we actually need?',
    'Call them yourself',
    'Send the comparison page',
    'They bought a term plan and asked for a savings plan for their daughter next.',
  ],
  gaming: [
    'My whole family listens to your story every night. Can you release the next episode early?',
    'Record it tonight',
    'Keep the schedule',
    'The episode came out at 9 p.m. and the family group chat went quiet for twenty minutes.',
  ],
  deeptech: [
    'The river is rising near our villages. Can your drone help us map who is cut off before nightfall?',
    'Fly it yourself',
    'Send a pilot from your team',
    'By evening the district team had a map of every flooded lane.',
  ],
  qcom: [
    'Our hostel gate shuts in ten minutes. Can you get milk and bread here?',
    'Deliver it yourself',
    'Send the rider',
    'You made it just before the guard locked up.',
  ],
  food: [
    'I have a night shift. Can you get my dinner to the hospital gate?',
    'Take it to the gate',
    'Use the delivery desk',
    'I got a hot dinner for once.',
  ],
  saas: [
    'My first payroll run is tomorrow. Can we set up one account tonight?',
    'Guide the first setup',
    'Send the setup guide',
    'I ran the preview. Every name is there.',
  ],
  upi: [
    'There’s a queue at my shop. How do I know the payment went through?',
    'Check the first transfer together',
    'Send the receipt link',
    'The speaker just announced it. I heard it!',
  ],
  health: [
    'Can my father join his first video consultation from my phone?',
    'Help them connect',
    'Send joining instructions',
    'He got to speak to the doctor from home.',
  ],
  edtech: [
    'I missed the first lesson. Can I catch up before class?',
    'Plan a catch-up session',
    'Share the recording',
    'I finished the lesson on the bus home.',
  ],
  ev: [
    'I’m picking up my scooter. Can someone show me the charging port?',
    'Do the handover yourself',
    'Share the handover video',
    'I plugged it in myself tonight.',
  ],
  skincare: [
    'This is a birthday gift. Can you include a handwritten note?',
    'Write the note',
    'Include a printed card',
    'She kept the card on her mirror.',
  ],
  chips: [
    'I have a train to catch. Can I pick up a pack on the way?',
    'Meet at the station entrance',
    'Send the shop location',
    'I got to my coach just as they blew the whistle.',
  ],
  coffee: [
    'I only have a filter at home. Which grind should I take?',
    'Grind a bag to order',
    'Send the grind chart',
    'My kitchen smells like the café downstairs.',
  ],
  shoes: [
    'I’m between two sizes and my first race is on Sunday. Can I try both?',
    'Bring both sizes',
    'Share the size guide',
    'The bigger pair fits perfectly.',
  ],
  razor: [
    'I need a kit for a wedding tomorrow. Can I collect it tonight?',
    'Stay late for pickup',
    'Send the pickup code',
    'I got the kit before the last bus home.',
  ],
  logistics: [
    'These samples have to reach the buyer before closing. Can I track them?',
    'Follow the parcel yourself',
    'Send the tracking link',
    'The buyer signed for it ten minutes ago.',
  ],
  agri: [
    'Can I check the produce before I put it on the shop floor?',
    'Unpack the crate together',
    'Send the inspection sheet',
    'The first batch is on display.',
  ],
  prop: [
    'I’m ready to close. Can you take me through the handover?',
    'Meet at the property',
    'Send the handover pack',
    'I have the keys in my hand.',
  ],
  solar: [
    'The panels are up. How will I know how much power we make?',
    'Explain the meter in person',
    'Send the dashboard link',
    'We watched the first units appear.',
  ],
};
// Outside India the same first orders, without the hostel gate and the payment speaker.
const firstRequestsAbroad: Record<string, [string, string, string, string]> = {
  qcom: [
    'Our front desk stops taking deliveries in ten minutes. Can you get milk and bread here?',
    'Deliver it yourself',
    'Send the rider',
    'You made it just before the desk closed.',
  ],
  upi: [
    'There’s a queue at my shop. How do I know the payment went through?',
    'Check the first transfer together',
    'Send the receipt link',
    'The confirmation came up on my screen. It worked!',
  ],
};
// The first buyer has a local name, and never shares a first name with the co-founder or the two people you can interview first.
function firstBuyer() {
  const given = (g: string, tag: string) => {
    const ks = Object.keys(POOL),
      h = hh(tag, 0),
      P = POOL[ks[h % ks.length]];
    return P[g][(h >>> 4) % P[g].length];
  };
  const others = [S.cast?.priya, pickName('f', 'firstAmbition', 1), pickName('m', 'firstLoyalty', 1)].map(
    (n) => String(n || '') + ' ',
  );
  const names = PK
    ? [0, 1, 2, 3, 4, 5].map((i) => given(i % 2 ? 'm' : 'f', 'buyer' + i))
    : ['Nisha', 'Arun', 'Farah', 'Dev', 'Kavya', 'Imran'];
  const start = hh('buyer', S.city) % names.length;
  for (let i = 0; i < names.length; i++) {
    const n = names[(start + i) % names.length];
    if (!others.some((o) => o.startsWith(n + ' '))) return n;
  }
  return names[start];
}
/** Preview a candidate business without replacing the active founder or consuming randomness. */
export function sectorPreview(id: string) {
  const sc = SECTORS.find((x) => x.id === id && !x.hidden);
  if (!sc) return null;
  const kit = KIT(sc);
  const site = kit.must.find((m: any) => B[m.t])?.t || 'farm';
  const roles: string[] = (kit.first || []).filter((r: string) => ROLES[r] && !kit.noR.includes(r));
  /* the business in numbers before you start it (sector-profile.ts): who pays, in what currency, how big the market is */
  const p = SP.profileOf(sc.id, sc.base),
    mk = marketSize(sc.id, CTRY, PK ? PK.m : 1),
    g = sc.g || 1;
  const profile = {
    buyers: p.buyers,
    where: p.where,
    currency: PK
      ? 'Local currency'
      : p.usd >= 0.5
        ? `Mostly dollars (${Math.round(p.usd * 100)}%), converted to rupees each month`
        : p.usd > 0
          ? `Rupees, with ${Math.round(p.usd * 100)}% in dollars`
          : 'Rupees',
    costs:
      !PK && p.usdCost >= 0.1
        ? `${Math.round(p.usdCost * 100)}% of running costs in dollars (${p.usdWhy || 'imports'})`
        : '',
    market: money(mk) + ' a year',
    margin: Math.round(ECON[archFor(sc.id, sc.base)].gm * 100) + '% of each sale kept',
    growth: g >= 1.4 ? 'Fast' : g >= 1.05 ? 'Steady' : 'Slow',
    cycle: p.cycle,
    risks: p.risks.slice(0, 3),
  };
  return {
    site: PlaceNames.place(site, kit.b[site]?.n || B[site].n),
    roles: roles.slice(0, 2).map((r) => kit.r[r]?.n || ROLES[r].n),
    request: ((PK && firstRequestsAbroad[id]) || firstRequests[id])?.[0],
    profile,
  };
}
export function firstOrderInfo() {
  if (!workplaceInfo(S)?.opened || S.firstOrder || !S.workplace.lead) return null;
  const [request, personal, standard, reply] = (PK && firstRequestsAbroad[S.sector]) ||
    firstRequests[S.sector] || [
      'Can you help me get started today?',
      'Help me personally',
      'Send instructions',
      'Everything is working now.',
    ];
  return { buyer: S.workplace.lead, request, personal, standard, reply, price: unitPrice(), unit: PROD().u };
}
function firstOrderAct(a: any) {
  const offer = firstOrderInfo();
  if (!offer || !(a.i === 0 || a.i === 1)) return 'not now';
  if (a.t !== String(offer.price)) return 'price changed';
  const personal = a.i === 0;
  if (personal && S.priorChoice !== 'bootstrap' && S.morale <= 3) return 'not enough energy';
  const { buyer, unit } = offer;
  const paid = sell(1, 'Receipt #001 · ' + buyer);
  if (personal && S.priorChoice !== 'bootstrap') mood(-3, 'Delivered the first order yourself');
  if (S.priorChoice === 'bootstrap' && personal) {
    log('You kept the delivery routine from ' + S.prevCo + '. The first order cost no morale.', 'good');
  }
  const reply = personal
    ? offer.reply + ' I’ll introduce you to my group.'
    : 'Payment sent. Thanks for making that easy.';
  S.firstOrder = { buyer, unit, paid, personal, reply, city: S.city, mi: S.mi };
  S.msd = S.msd || {};
  S.msd.u1 = 1;
  const line = `${buyer} paid ${money(paid)} in ${S.city}. “${reply}”`;
  recordPage('receipt001', 'Receipt #001 · ' + S.co, line);
  log(line, 'good');
  celebrate('users', 'First payment · ' + money(paid), buyer + ' paid ' + S.co + ' in ' + S.city);
}
// The first garage employee uses the same identity, memory and promise clock as campus staff.
/* ---------- receipt 001: the customer's introductions ---------- */
import * as Referrals from './first-referrals.ts';
export function referralInfo() {
  if (!S?.firstOrder || S.phase !== 'hq') return null;
  return Referrals.plan(S, opsNow().h, cap());
}
function startReferral(a: any) {
  const q = referralInfo();
  if (
    !q ||
    q.done ||
    a.t !== String(S.mi) ||
    a.k !== q.stage ||
    a.budget !== q.target ||
    !asMine('Led the referrals yourself', () => Referrals.assign(S, q, a.id))
  )
    return no('The referral plan changed. Check HQ for the current terms.');
  log(S.referrals.name + ' is looking after ' + q.buyer + ' for ' + q.title + '.', 'good');
  toast('Introductions started · first review at month close');
}
function referralClose() {
  if (!S.referrals?.owner) return;
  const result = Referrals.settle(S, opsNow().h, cap());
  if (!result) return;
  if (result.lead)
    personRemember(
      result.lead,
      {},
      { trust: 5, m: 'trusted me to lead introductions for ' + S.firstOrder.buyer },
      false,
    );
  recordPage('referral-' + result.stage, result.title, result.line, result.lead ? 'opsl' : 'you', result.name);
  log(S.referrals.note, 'good');
  celebrate('users', result.title, result.name + ' · +' + fmt(result.users) + ' ' + U().toLowerCase());
}
function foundingEmployee() {
  return S.firstHireId ? (S.ppl || []).find((p: any) => p.id === S.firstHireId) : null;
}
export function firstHireInfo() {
  if (!S?.firstOrder || S.phase !== 'garage' || !S.out || S.mi < 1 || S.cash < 0 || S.morale <= 0 || S.firstHireId)
    return null;
  if (S.team > (S.flags?.priya === 'cofounder' ? 1 : 0)) return null;
  const role = [...(SK().first || []), 'eng', 'rep'].find((r) => ROLES[r] && rOK(r));
  if (!role) return null;
  const pay = hiringPreview();
  if (!pay) return null;
  const buyer = S.firstOrder.buyer;
  const alum = (S.alumni || []).find((x: any) => x.role === role && x.n && x.n !== buyer && !(x.after > S.mi));
  const choices = [
    {
      n: pickName('f', 'firstAmbition', 1),
      tr: 'ambitious',
      label: 'Ambitious',
      quote: `I saw the receipt from ${buyer}. Give me a shot at leading a launch and I’ll find the next ten customers.`,
      strength: 'Wins more customers if you match a rival’s price.',
    },
    {
      n: pickName('m', 'firstLoyalty', 1),
      tr: 'loyal',
      label: 'Loyal',
      quote: `You kept the first receipt. I like that. I want to be the person ${buyer} can call when something goes wrong.`,
      strength: 'Shares customer calls when a rival launches, saving morale.',
    },
  ];
  if (alum && !choices.some((q) => q.n === alum.n))
    choices.push({
      n: alum.n,
      tr: alum.tr,
      label: 'Former teammate',
      quote: 'I remember our days at ' + (alum.co || 'the last company') + '. Want to build this one together?',
      strength: 'Returns with ' + alum.xp + ' XP and a head start on trust.',
    });
  return { role, title: rn(role), pay, choices, alum };
}
function firstHireAct(a: any) {
  const info = firstHireInfo();
  if (!info || !Number.isInteger(a.i) || !info.choices[a.i] || typeof a.on !== 'boolean' || a.t !== String(S.mi))
    return 'not now';
  const candidate = info.choices[a.i];
  if (info.pay.after != null && info.pay.after < 1) return 'insufficient runway';
  const returning = a.i === 2 ? info.alum : null;
  const p = personJoin(info.role, returning);
  if (!p) return 'not now';
  if (returning) S.alumni = S.alumni.filter((x: any) => x !== returning);
  else {
    p.n = candidate.n;
    p.tr = candidate.tr;
  }
  p.trust = returning ? 70 : a.on ? 60 : 50;
  S.firstHireId = p.id;
  S.team++;
  const what = 'the lead on our next launch';
  personRemember(
    p,
    {},
    a.on
      ? { m: 'promised me the next launch', trust: 10, promise: { what, in: 6 } }
      : { m: 'were honest about the role from day one' },
    false,
  );
  const line = a.on
    ? `I wrote it on the back of receipt #001. In six months I get to lead a launch.`
    : `I know where I stand. My first job is to make sure ${S.firstOrder.buyer} comes back.`;
  recordPage('first-hire', p.n + ' · Employee #001', line, 'opsl', p.n);
  log(`${p.n} joined as ${info.title} for ${money(info.pay.salary)} a month. ${line}`, 'good');
  snd('win');
}
function garageCareer() {
  const p = foundingEmployee();
  if (!p) return;
  if (S.team <= (S.flags?.priya === 'cofounder' ? 1 : 0)) {
    detachPerson(p);
    return;
  }
  if (p.lastGarageMonth === S.mi) return;
  p.lastGarageMonth = S.mi;
  p.xp = (p.xp || 0) + monthXP(p.trust);
  if ((S.inbox || []).some((m: any) => m.pid === p.id && !m.res)) return;
  if (!(p.pr && S.mi >= p.pr.due) && !(p.career?.stage === 'waiting' && S.mi >= p.career.at + 3)) return;
  const e = rememberMsg(p);
  if (e) inboxAdd({ ...e, pid: p.id, from: p.n, exp: S.mi + 2 });
}
const ACTIONS = {
  coverService,
  firstHire: firstHireAct,
  firstOrder: firstOrderAct,
  workplace: workplaceAct,
  area: (a: any) => areaAct(a),
  startReferral,
  doors: () => {
    const info = workplaceInfo(S);
    if (!info || info.site == null || info.opened) return 'not now';
    S.workplace.opened = true;
    S.workplace.lead = firstBuyer();
  },
  brand: (a: any) => {
    const c = int(a.c, 0, BRAND_C.length - 1),
      e: any = int(a.e, 0, BRAND_E.length - 1);
    if (c == null || e == null) return 'bad brand';
    S.brand = { c, e };
  },
  choose: (a: any) => {
    if (S.phase !== 'garage' || S.out || S.card === 'ai_wait') return 'not now';
    if (M && M.k === 'evout') setM(null);
    /* a result already shown never lingers past the next choice */ const card = cardById(S.card),
      i = int(a.i, 0, 4);
    if (!card || i == null || !card.c[i]) return 'bad choice';
    if (card.id === 'cofounder') {
      S.flags.priya = i === 0 ? 'cofounder' : 'declined';
    }
    return choose(i);
  },
  launch: (a: any) => {
    const r = launchStart(S, KAPI(), String(a.id || ''));
    if (r === 'cash') toast('Not enough cash to build that yet');
    else if (r === 'busy') toast('Your team is already building something');
    return r;
  },
  bootstrap: (a: any) => bootstrap(),
  msg: (a: any) => {
    const m = (S.inbox || []).find((x: any) => x.id === a.id);
    if (m && m.c && m.late) return toast('Too late: ' + m.res);
    if (!m || m.res || !m.c || m.ans != null) return 'bad message';
    const i = int(a.i, 0, m.c.length - 1);
    if (i == null) return 'bad choice';
    /* a real-time decision: your answer goes out now, their reply comes back in 30 to 90 minutes (never after their deadline) */ if (
      m.rt &&
      NOWRT &&
      !QUIET
    ) {
      const w = Math.min(m.rt, NOWRT + (30 + (hh('reply', m.id) % 61)) * 6e4);
      if (w > NOWRT + 6e4) {
        m.ans = i;
        m.wait = w;
        return;
      }
    }
    if (!validRivalChoice(S, m.c[i])) return 'rival changed';
    rememberPrice(S.rival, S.mi, m, m.c[i]);
    Open.answered(S.rival, S.mi, m, m.c[i]);
    msgResolve(m, i, false);
  },
  inboxRead: () => {
    (S.inbox || []).forEach((m: any) => {
      if (!m.c) m.read = 1;
    });
  },
  /* End this campus month now (held companies). The rest of the month plays out at once, second by second like any
    other stretch of time, so builds and notice periods get every second they were due; then the month closes. */
  endMonth: () => {
    if (S.phase !== 'hq' || !S.hold) return 'not now';
    const mi0 = S.mi || 0;
    let rest = monthEndsAt() - S.clock + 0.001;
    setHOLD_GO(true);
    try {
      while (rest > 0 && S.phase === 'hq' && (S.mi || 0) === mi0) {
        const d = Math.min(1, rest);
        tick(d, 'live');
        rest -= d;
      }
    } finally {
      setHOLD_GO(false);
    }
    if ((S.mi || 0) > mi0) S.closedMi = mi0;
  },
  next: (a: any) => {
    if (S.phase !== 'garage' || !S.out) return 'not now';
    if (!alOk()) {
      toast('That is all for today. More months unlock tomorrow.');
      return 'wait';
    }
    if (S.gateAt && (S.ts || 0) < S.gateAt && S.cash >= 0 && S.morale > 0) {
      toast('The next month is not ready yet');
      return 'wait';
    }
    if (a?.pilot === true && S.mi === 1 && S.flags?.priya && S.cash >= 0 && S.morale > 0) S.flags.pilotStart = true;
    inStream('race', () => raceAnswer(a?.id));
    const r = nextMonth();
    if (PACE() > 1 && S.phase === 'garage') S.gateAt = (S.ts || 0) + gateMs();
    return r;
  },
  build: (a: any) => {
    if (S.phase !== 'hq') return 'not now';
    const i = int(a.i, 0, PLOT * S.cities.length - 1);
    if (i == null || S.b.some((b: any) => b.i === i) || !B[a.t] || a.t === 'hq') return 'bad plot';
    if (blockKind(i)) {
      toast(
        blockKind(i) === 'w' ? 'That is water. Nothing can be built here.' : 'Bare rock. Nothing can be built here.',
      );
      return 'blocked';
    }
    if (!plotOpen(i)) {
      toast('Buy this land first');
      return 'locked';
    }
    const nb = S.b.length,
      r = build(a.t, i, a.on === true);
    if (S.b.length > nb) cameo('build');
    if (M && M.k === 'build') setM(null);
    return r;
  },
  upgrade: (a: any) => {
    const i = int(a.i, 0, PLOT * S.cities.length - 1);
    if (S.phase !== 'hq' || i == null || !S.b.some((b: any) => b.i === i)) return 'bad building';
    return upgrade(i, a.on === true);
  },
  floor: (a: any) => addFloor(a.id),
  keep: (a: any) => {
    /* a keepsake goes up: no money, a small lift for the people who were there (keepsakes.ts) */
    const k = putUp(S, String(a.id), keepsNow());
    if (!k) return 'nothing to put up';
    mood(1, 'A keepsake put up');
    log(`${k.n}: ${k.why}`, 'good');
    toast(`${k.n}: it is up.`);
    snd('ok');
    save();
    render();
  },
  buyRival: () => buyRival(),
  taps: (a: any) => {
    const tc = Array.isArray(a.tc) && a.tc.length === 8 ? a.tc.map((x: any) => int(x, 0, 999) || 0) : null;
    if (!tc) return 'bad taps';
    if (S.tapsV !== 2) {
      S.taps = [0, 0, 0, 0, 0, 0, 0, 0];
      S.tapsV = 2;
    }
    const t = S.taps;
    tc.forEach((x: any, i: any) => (t[i] += x));
    /* what you look at feeds the brain's habits a little: watching money, the market, your people, and learning */
    const n = tc.reduce((a: any, b: any) => a + b, 0);
    if (n >= 5 && S.clim) {
      const sh = (i: any) => tc[i] / n;
      hbNudge('buffer', sh(0) > 0.06 ? 1 : 0, 0.04);
      hbNudge('market', sh(4) > 0.05 ? 1 : 0, 0.04);
      hbNudge('care', sh(2) > 0.08 ? 1 : 0, 0.03);
      hbNudge('curious', sh(5) > 0.04 ? 1 : 0, 0.04);
    }
    return null;
  },
  venture: (a: any) => startVenture(a),
  acquire: (a: any) => acquire(a),
  mergeDiv: (a: any) => mergeDiv(a),
  rebrand: (a: any) => rebrand(a),
  spinoff: (a: any) => spinoff(a),
  divest: (a: any) => divest(a),
  closeDiv: (a: any) => closeDiv(a),
  investDiv: (a: any) => investDiv(a),
  hostile: (a: any) => hostile(a),
  mergeEq: (a: any) => mergeEq(a),
  surprise: (a: any) => {
    if (S.phase !== 'hq') return 'not now';
    return takeSurprise();
  },
  collect: (a: any) => {
    const i = int(a.i, 0, PLOT * S.cities.length - 1);
    if (S.phase !== 'hq' || i == null) return 'bad building';
    return collect(i);
  },
  collectAll: () => {
    if (S.phase !== 'hq') return 'not now';
    collectAll();
  },
  pplUse: (a: any) => useAbility(String(a.id || '')),
  prep: (a: any) => wwAct(a, ACT_NOW),
  chainAsk: (a: any) => chainAct(a),
  chainSign: (a: any) => chainAct(a),
  chainBackup: (a: any) => chainAct(a),
  aiTeam: (a: any) => aiAct(a),
  ev: (a: any) => {
    if (!M || M.k !== 'event') return S.phase === 'over' ? 'done' : 'no event';
    const i = int(a.i, 0, 4);
    if (i == null || !M.e.c[i]) return 'bad choice';
    storyRead(M.e, a.rt);
    if (M.e.c[i].airChallenge) {
      setM({ k: 'event', e: challenge(S, M.e.c[i].target, cap()) });
      render();
      return;
    }
    rememberPrice(S.rival, S.mi, M.e, M.e.c[i]);
    Open.answered(S.rival, S.mi, M.e, M.e.c[i]);
    return evChoose(i);
  },
  attackMenu: () => 'not now',
  attackMenu0: () => {
    if (S.phase !== 'hq' || S.clock < S.cd || M) return 'not now';
    const base = rivalP(),
      pool = LOC() ? LOC().rivals : RIVALS,
      first = hh('rival-list', S.mi) % pool.length;
    setM({
      k: 'attack',
      rv: [0.6, 1, 1.5].map((f, i) => {
        const p = Math.round(base * f * (0.85 + (hh('rival-' + i, S.mi) % 301) / 1000));
        return { n: pool[(first + i) % pool.length], p, cost: Math.round(p * 7200) };
      }),
    });
  },
  attack: (a: any) => {
    if (!M || M.k !== 'attack') return 'not now';
    const k = int(a.k, 0, 2);
    if (k == null || !M.rv?.[k]) return 'bad choice';
    return attack(k);
  },
  cityMenu: () => {
    if (S.phase !== 'hq' || S.clock < S.cd || M) return 'not now';
    setM({ k: 'city', rv: cityOpts() });
  },
  expand: (a: any) => {
    if (!M || M.k !== 'city') return 'not now';
    const k = int(a.k, 0, 3);
    if (k == null || !M.rv[k]) return 'bad choice';
    return expand(k);
  },
  guide: (a: any) => {
    if (!M || M.k !== 'qtr') return 'not now';
    const i = int(a.i, 0, 2);
    if (i == null) return 'bad choice';
    return setGuide(i);
  },
  turf: (a: any) => turfAct(a),
  founderMove: (a: any) => founderMove(a),
  become: (a: any) => becomeAct(a),
  buyback: () => {
    if (S.phase !== 'hq' || !S.listed) return 'not now';
    return buyback();
  },
  retire: () => retireNow(),
  goPriv: () => {
    if (S.phase !== 'hq' || M) return 'not now';
    return goPrivate();
  },
  relist: () => {
    if (S.phase !== 'hq' || M) return 'not now';
    return relist();
  },
  cashOut: () => cashOut(),
  abroad: (a: any) => {
    if (S.phase !== 'hq') return 'not now';
    return openAbroad(String(a.id || ''));
  },
  abFile: (a: any) => {
    if (S.phase !== 'hq') return 'not now';
    return abFile(String(a.id || ''));
  },
  abPush: (a: any) => {
    if (S.phase !== 'hq') return 'not now';
    return abPush(String(a.id || ''));
  },
  invest: (a: any) => {
    if (S.phase !== 'hq') return 'not now';
    const k = int(a.k, 0, 2);
    if (k == null) return 'bad deal';
    return invest(k);
  },
  advise: (a: any) => {
    if (S.phase !== 'hq') return 'not now';
    const i = int(a.i, 0, 99);
    if (i == null) return 'bad company';
    return advise(i);
  },
  succMenu: () => {
    if (S.phase !== 'hq' || M) return 'not now';
    if (founderAge() < 45 && (S.mi || 0) < 60)
      return no('Succession opens once you are 45 or have run the company for five years');
    setM({ k: 'succ', opts: succOpts() });
  },
  succeed: (a: any) => {
    if (!M || M.k !== 'succ') return 'not now';
    const k = int(a.k, 0, 3);
    if (k == null) return 'bad choice';
    return succeed(k);
  },
  land: (a: any) => {
    if (S.phase !== 'hq') return 'not now';
    const c = S.cities[int(a.k, 0, S.cities.length - 1) ?? -1],
      p = String(a.id || '');
    if (!c || !parcels(c).includes(p) || landOwned(c).includes(p)) return 'bad land';
    return buyLand(c, p);
  },
  hire: (a: any) => {
    if (S.phase !== 'hq' || !ROLES[a.r]) return 'bad role';
    const e: any = hire(a.r, a.i != null && a.i > 0 ? S.cities[int(a.i, 1, 99)] : null);
    cameo('hire');
    return e;
  },
  unhire: (a: any) => {
    if (S.phase !== 'hq' || !ROLES[a.r]) return 'bad role';
    return unhire(a.r);
  },
  unbuild: (a: any) => {
    const i = int(a.i, 0, PLOT * S.cities.length - 1);
    if (S.phase !== 'hq' || i == null) return 'bad building';
    return unbuild(i);
  },
  fire: (a: any) => {
    if (S.phase !== 'hq' || !ROLES[a.r]) return 'bad role';
    return fire(a.r, a.i != null && a.i > 0 ? S.cities[int(a.i, 1, 99)] : null);
  },
  cityLead: (a: any) => {
    if (S.phase !== 'hq') return 'not now';
    const c = S.cities[int(a.i, 1, 99) ?? -1];
    if (!c || c === homeCity()) return 'bad city';
    const L = (S.leads = S.leads || {});
    if (!a.id) {
      delete L[c];
      return null;
    }
    const p = (S.ppl || []).find((x: any) => x.id === a.id);
    if (!p) return 'bad person';
    /* Being trusted with a city lifts their trust in the founder once, the first time. It used to lift it every
       time, so making and unmaking a lead over and over bought trust for nothing. */
    if (S.industry?.charge?.pid === p.id || headsOffice(p.id)) return no(p.n + ' already has a job to run.');
    const first = p.led == null && !Object.values(L).includes(p.id);
    for (const k in L) if (L[k] === p.id) delete L[k];
    L[c] = p.id;
    if (p.led == null) p.led = S.mi;
    if (first) p.trust = Math.min(100, (p.trust ?? 50) + 5);
    log(`${p.n} now leads ${c}.`, 'good');
    return null;
  },
  founderYear: yearAct,
  operate,
  storeMove,
  storeMinder,
  inCharge,
  officeHead,
  ambition: (a: any) => aimAct(a),
  bigStop: () => bigStop(),
  pact: (a: any) => pactAct(a),
  prio: (a: any) => prioAct(a),
  seat,
  financeRule,
  orders: setOrders,
  delegate,
  founderTime,
  planTime,
  fortnight,
  shareCapacity,
  campus: campusAct,
  builder: () => {
    if (S.phase !== 'hq' || S.builders >= 3) return 'not now';
    const c = builderCost();
    if (S.cash < c) {
      toast(`Not enough cash: another builder costs ${money(c)}`);
      return 'cash';
    }
    S.cash -= OUT(c, 'hire', 'Another builder crew');
    S.builders++;
    campusStep(0, false);
    log('You hired another builder.', 'good');
  },
  pitch: () => {
    if (S.phase !== 'hq' || M) return 'not now';
    const g = GOALS[S.goal];
    if (g && g.ipo) return S.sme ? mainBoard() : pitchStart();
    return raiseStart();
  },
  deck: (a: any) => {
    if (!M || M.k !== 'deck') return 'not now';
    const i = int(a.i, 0, 2);
    if (i == null) return 'bad choice';
    return raiseDeck(i);
  },
  reach: (a: any) => {
    if (S.phase !== 'hq' || !S.fr || S.fr.dd) return 'not now';
    const k = int(a.k, 0, 9);
    if (k == null) return 'bad investor';
    return reach(k, !!a.on);
  },
  bid: bidAct,
  counter: (a: any) => {
    if (S.phase !== 'hq' || !S.fr || S.fr.dd) return 'not now';
    const k = int(a.k, 0, 9),
      v = int(a.v, 0, 1);
    if (k == null || v == null) return 'bad sheet';
    return counter(k, v);
  },
  sign: (a: any) => {
    if (S.phase !== 'hq' || !S.fr) return 'not now';
    /* a tap on Sign is never lost to a pop-up that opened in the same moment: a notice closes, another investor's meeting is dropped, a decision without a deadline waits its turn */ if (
      M
    ) {
      if (M.k === 'pitch' || INFO.includes(M.k)) setM(null);
      else if (M.k === 'event' && M.e && !S.pendingEv && !M.dl) {
        S.pendingEv = M.e;
        setM(null);
      } else return toast('Answer what is on screen first, then sign.') || 'not now';
    }
    const k = int(a.k, 0, 9);
    if (k == null) return 'bad sheet';
    return signSheet(k);
  },
  exitOpen: () => exitOpen(),
  exitCounter: (a: any) => {
    if (!M || M.k !== 'exit') return 'not now';
    const k = int(a.k, 0, 3),
      l = int(a.v, 1, 2);
    if (k == null || l == null) return 'bad';
    return exitCounter(k, l);
  },
  exitAccept: (a: any) => {
    if (!M || M.k !== 'exit') return 'not now';
    const k = int(a.k, 0, 3);
    if (k == null) return 'bad';
    return exitAccept(k);
  },
  exitClose: () => {
    if (M && M.k === 'exit') setM(null);
  },
  rule: (a: any) => ruleStop(a.id),
  levers: (a: any) => {
    if (S.phase !== 'hq' && S.phase !== 'garage') return 'not now';
    return setLevers(a);
  },
  pa: (a: any) => {
    if (!M || M.k !== 'pitch') return 'not now';
    const i = int(a.i, 0, 3);
    if (i == null || !M.qs[M.step].a[i]) return 'bad answer';
    return pitchAns(i);
  },
  term: (a: any) => {
    if (!M || M.k !== 'term') return 'not now';
    const p = int(a.p, 1, 40);
    if (!(M.g.ipo ? [10, 20] : [12, 20, 30]).includes(p)) return 'bad term';
    const at = a.v == null ? 1 : int(a.v, 0, 2);
    if (at == null) return 'bad price';
    return takeTerm(p, at as Road.Price);
  },
  walk: () => {
    if (M && M.k === 'term' && !M.g.ipo) setM(null);
    else if (M && M.k === 'term' && M.g.ipo && S.clim) {
      /* the founder waits instead of listing into this book */ S.pcd = S.clock + 360;
      log('You held the IPO back. The bankers will try again in three months.');
      setM(null);
    }
  },
  file: (a: any) => {
    const r = RG(a.id);
    if (!r || S.phase === 'intro' || S.phase === 'over') return 'bad filing';
    if (a.id === 'incorp' && !['pvt', 'llp'].includes(a.v)) return 'pick a structure';
    return file(a.id, a.v, a.on !== false);
  },
  ans: (a: any) => {
    if (!M || M.k !== 'quiz') return 'not now';
    const i = int(a.i, 0, 3);
    if (i == null) return 'bad answer';
    return answer(i);
  },
  scene: (a: any) => {
    const i = int(a.i, 0, 3);
    if (i == null) return 'bad choice';
    return sceneChoose(i);
  },
  lastResult: () => {
    if (M || !S.res || !S.res.r) return 'not now';
    setM({ k: 'evout', r: S.res.r, learn: S.res.learn || '' });
  },
  dismiss: (a: any) => {
    if (a && a.t && M && String(M.k).slice(0, 10) !== a.t) return;
    if (
      M &&
      ((M.k === 'succ' && !M.forced) ||
        INFO.includes(M.k) ||
        (M.k === 'scene' && !M.choices) ||
        M.k === 'attack' ||
        M.k === 'become' ||
        M.k === 'city')
    )
      setM(null);
  },
  speed: (a: any) => {
    const v = int(a.v, 1, 3);
    if (v) S.speed = v;
  },
  ai: (a: any) => {
    S.aiOn = !!a.on;
  },
};
function advanceNow(now: any, mode: any) {
  setNOWRT(now);
  alRefill(now);
  if (mode !== 'predict') {
    awayCheck(now);
    opsDaily(now);
    liveStep(now);
    worldStep(now);
    calStep(now);
  }
  if (S.phase !== 'hq') {
    S.ts = now;
    return;
  }
  const completed = mode === 'predict' ? undefined : asMine('Your own time', () => finishTime(S, now));
  if (completed) {
    if (S.lastTimePlan) S.lastTimePlan.note = completed;
    log(completed);
    inboxAdd({ title: 'Time well spent', from: 'Your notebook', text: completed });
  }
  let el = (now - (S.ts || now)) / 1000;
  if (!(el > 0)) return;
  /* Only committed work progresses during long absences. No payroll or month deadlines. */
  const offline = el > 90 && mode !== 'predict';
  /* the campus waits while you are away: no months pass without you */ let dt = offline
    ? 0
    : Math.min(el, 90) * (S.speed || 1);
  const pendingBuilds = offline
    ? S.b.filter((b: any) => b.up || b.queued).map((b: any) => ({ i: b.i, lvl: b.lvl || 0, t: b.t }))
    : [];
  const pendingJobs = offline ? [...(S.campus?.jobs || [])] : [];
  const hq0 = (S.pend || []).length;
  const replies = () => (S.fr?.inv || []).filter((x: any) => x.st === 'asked' || x.st === 'meeting').length;
  const beforeReplies = offline ? replies() : 0,
    diligence = offline && !!S.fr?.dd;
  if (offline) {
    waitShrink(Math.min(el, 8 * 3600));
    tick(0, 'offline');
  }
  const m = mode === 'predict' ? 'predict' : offline ? 'offline' : 'live';
  const c0 = S.cash;
  while (dt > 0) {
    const d: any = Math.min(1, dt);
    tick(d, m);
    dt -= d;
    if (S.phase !== 'hq') break;
  }
  S.ts = now;
  /* game months wait for you, so cash rarely moves while you are away: report what did happen (builds and hires that finished), and stay quiet when nothing did */
  if (offline && el >= 60) {
    const dc = Math.round(S.cash - c0),
      built = pendingBuilds.filter((x: any) => S.b.some((b: any) => b.i === x.i && b.lvl > x.lvl)).length,
      hired = Math.max(0, hq0 - (S.pend || []).length),
      bits = [];
    if (built) bits.push(`${built} building${built > 1 ? 's' : ''} finished`);
    if (hired) bits.push(`${hired} hire${hired > 1 ? 's' : ''} joined`);
    if (dc) bits.push(`${dc > 0 ? '+' : ''}${money(dc)}`);
    if (completed) bits.push(completed.replace(/\.$/, ''));
    for (const j of pendingJobs) if (!S.campus.jobs.includes(j)) bits.push(j.title + ' finished');
    if (replies() < beforeReplies) bits.push('Investor updates ready');
    if (diligence && !S.fr?.dd) bits.push('Due diligence completed');
    if (bits.length) S.returnReport = { at: now, mins: Math.round(el / 60), items: bits.slice(0, 12) };
    if (bits.length) {
      const t = bits.join(', ');
      log(`While you were away (${Math.round(el / 60)} min): ${t}.`, 'good');
      emit({ t: 'away', mins: Math.round(el / 60), cash: dc, text: t });
    }
  }
}
/* ---------- repairs to older saves: now in systems/save-repairs.ts ---------- */
import { migrate, reachMigrate } from './systems/save-repairs.ts';
export { CAMP, RCH, angelMeeting };
/* for ./systems/effect-rules.ts, which carries out what an effect states */
export { SETC, layoff, reachSync, sell, syncOwn };

/* ---------- country packs: swap the game's data tables in place ---------- */
const BASEC: any = {};
export function indOK(e: any) {
  if (e && e.cty) return (Array.isArray(e.cty) ? e.cty : [e.cty]).includes(CTRY);
  if (!PK) return true;
  let m = indC.get(e);
  if (!m) {
    m = {};
    indC.set(e, m);
  }
  if (m[CTRY] === undefined) {
    let t = '';
    try {
      t = locP(PK, JSON.stringify(e));
    } catch (x) {}
    m[CTRY] = !indiaRe(PK).test(t);
  }
  return m[CTRY];
}
const indC = new WeakMap();
function locDeep(v: any): any {
  if (typeof v === 'string') return locP(PK, v);
  if (Array.isArray(v)) return v.map(locDeep);
  if (v && typeof v === 'object') {
    const o: any = {};
    for (const k in v) o[k] = typeof v[k] === 'function' ? v[k] : locDeep(v[k]);
    return o;
  }
  return v;
}
/* Each country has its own startup line-up (countries/sectors.ts). A new sector borrows the mechanics of its base
   sector. The original ten stay in the list, hidden, so old saves, acquisitions and tests can still find them. */
function archOf(id: any, P: any) {
  const a = BASEC.sectors.find((x: any) => x.id === id);
  if (!a) return null;
  const l = P ? locDeep({ ...a }) : { ...a };
  return P && P.sectors[id] ? { ...l, ...P.sectors[id] } : l;
}
function setLineup(id: any, P: any) {
  const out = [],
    seen: any = {};
  for (const e of LINEUP[id] || LINEUP.in) {
    let o;
    if (typeof e === 'string') o = archOf(e, P);
    else {
      const b = archOf(e.base, P) || {};
      o = { ...b, ...e, grp: e.grp || b.grp, base: e.base };
    }
    if (o && !seen[o.id]) {
      seen[o.id] = 1;
      out.push(o);
    }
  }
  for (const a of BASEC.sectors) if (!seen[a.id]) out.push({ ...archOf(a.id, P), hidden: true });
  SECTORS.splice(0, SECTORS.length, ...out);
  for (const x of out)
    if (!P && x.gst) (GSTR as any)[x.id] = x.gst;
    else if (!P && !(GSTR as any)[x.id])
      (GSTR as any)[x.id] = (GSTR as any)[x.base] || [18, 'Most services are taxed at 18%.'];
  if (P)
    for (const x of out)
      (GSTR as any)[x.id] = [x.id === 'food' || x.food || x.base === 'food' ? P.vat.food : P.vat.def, P.vat.note];
}
const LIVE = () => SECTORS.filter((x) => !x.hidden);
const baseOf = (s: any) => {
  const x: any = SECTORS.find((i) => i.id === s);
  return (x && x.base) || s;
};
function applyPack(id: any) {
  if (id === CTRY && BASEC.ok) return;
  if (!BASEC.ok) {
    BASEC.ok = 1;
    BASEC.sectors = SECTORS.map((x) => ({ ...x }));
    BASEC.regs = REGS.map((x) => ({ ...x }));
    BASEC.inv = INV.map((x) => ({ ...x }));
    BASEC.eras = ERAS.map((x) => ({ ...x }));
    BASEC.cities = [...CITIES];
    BASEC.cityp = { ...CITYP };
    BASEC.gstr = { ...GSTR };
    BASEC.pool = { ...POOL };
    BASEC.region = { ...REGION };
    BASEC.invtype = { ...INVTYPE };
    BASEC.acq = [...ACQ];
    BASEC.goals = GOALS.map((x) => ({ ...x }));
    BASEC.taxr = TAXR;
  }
  const restore = (arr: any, base: any) => {
    arr.forEach((o: any, i: any) => {
      for (const k of Object.keys(o)) delete o[k];
      Object.assign(o, base[i]);
    });
  };
  restore(REGS, BASEC.regs);
  restore(INV, BASEC.inv);
  restore(ERAS, BASEC.eras);
  restore(GOALS, BASEC.goals);
  CITIES.splice(0, CITIES.length, ...BASEC.cities);
  for (const k of Object.keys(CITYP)) delete CITYP[k];
  Object.assign(CITYP, BASEC.cityp);
  for (const k of Object.keys(GSTR)) delete (GSTR as any)[k];
  Object.assign(GSTR, BASEC.gstr);
  for (const k of Object.keys(POOL)) delete POOL[k];
  Object.assign(POOL, BASEC.pool);
  for (const k of Object.keys(REGION)) delete REGION[k];
  Object.assign(REGION, BASEC.region);
  for (const k of Object.keys(INVTYPE)) delete (INVTYPE as any)[k];
  Object.assign(INVTYPE, BASEC.invtype);
  ACQ.splice(0, ACQ.length, ...BASEC.acq);
  setTAXR(BASEC.taxr);
  const P = PACKS[id];
  if (!P) {
    setPK(null);
    setCTRY('in');
    setLineup('in', null);
    return;
  }
  setPK(P);
  setCTRY(id);
  CITIES.splice(0, CITIES.length, ...P.cities);
  for (const k of Object.keys(CITYP)) delete CITYP[k];
  Object.assign(CITYP, P.cityp);
  for (const k of Object.keys(POOL)) delete POOL[k];
  Object.assign(POOL, P.pools);
  for (const k of Object.keys(REGION)) delete REGION[k];
  Object.assign(REGION, P.region);
  for (const k of Object.keys(INVTYPE)) delete (INVTYPE as any)[k];
  Object.assign(INVTYPE, P.invtype);
  ACQ.splice(0, ACQ.length, ...P.acq);
  setTAXR(P.tax);
  for (const k of Object.keys(GSTR)) (GSTR as any)[k] = [k === 'food' ? P.vat.food : P.vat.def, P.vat.note];
  setLineup(id, P);
  REGS.forEach((x, i) => {
    const o = P.regs[x.id];
    const l = locDeep({ ...BASEC.regs[i] });
    Object.assign(x, l, o ? locDeep(o) : {});
  });
  INV.forEach((x, i) => {
    const o = P.inv[x.id];
    Object.assign(x, locDeep({ ...BASEC.inv[i] }), o || {});
  });
  ERAS.forEach((x, i) => {
    const o = P.eras[x.id];
    Object.assign(x, locDeep({ ...BASEC.eras[i] }), o ? locDeep(o) : {});
  });
  GOALS.forEach((x, i) => {
    Object.assign(x, locDeep({ ...BASEC.goals[i] }));
  });
}
export function contentStats() {
  return {
    G: [G.length, G.filter(indOK).length],
    H: [H.length, H.filter(indOK).length],
    PUB: [PUB.length, PUB.filter(indOK).length],
    ERAS: [ERAS.length, ERAS.filter(indOK).length],
    dropped: [...G, ...H].filter((e) => !indOK(e)).map((e) => e.id || e.title),
  };
}
export function dumpContent() {
  const o: any = [];
  const w = (v: any, d = 0) => {
    if (d > 8 || v == null) return;
    if (typeof v === 'string') {
      o.push(PK ? locP(PK, v) : v);
      return;
    }
    if (Array.isArray(v)) {
      v.forEach((x) => w(x, d + 1));
      return;
    }
    if (typeof v === 'object') for (const k in v) if (typeof v[k] !== 'function') w(v[k], d + 1);
  };
  [G, H, PUB, ERAS, REGS, SECTORS, INV, STORY].forEach((a) => a.filter(indOK).forEach((e: any) => w(e)));
  try {
    CHAPTERS.forEach((c) => {
      try {
        w(c.scene());
      } catch (e) {}
    });
  } catch (e) {}
  return o;
}
export function setCountry(id: string) {
  applyPack(PACKS[id] ? id : 'in');
}
export const locText = (t: string) => (PK ? locP(PK, t) : t);
export const ALL_CITIES: string[] = [...IN_CITIES, ...Object.values(META).flatMap((x: any) => x.cities)];
export function countryInfo(state?: any) {
  const id = (state && state.country) || CTRY;
  const P = PACKS[id];
  return P
    ? {
        id,
        name: P.name,
        adj: P.adj,
        flag: P.flag,
        geo: P.geo,
        bbox: P.bbox,
        sym: P.sym,
        tv: P.tv,
        exchange: P.exchange,
        legal: P.legal,
        festival: P.festival,
      }
    : {
        id: 'in',
        name: 'India',
        adj: 'Indian',
        flag: '🇮🇳',
        geo: null,
        bbox: [8, 32, 68, 90],
        sym: '₹',
        tv: 'The Big Pitch',
        exchange: 'NSE and BSE',
        legal: { pvt: 'Pvt Ltd', llp: 'LLP' },
        festival: 'Diwali',
      };
}
export const taxRate = () => (PK ? PK.tax : TAXR);
export const legalNames = () => (PK ? PK.legal : { pvt: 'Pvt Ltd', llp: 'LLP' });
export const countryOf = (state: any) => (state && state.country) || 'in';
export { COUNTRY_LIST, PACKS };
/* the trail's per-decision context (TRSC/TRME/TRALT) belongs to one call: never carry it into the next state, or another player's game */
function bind(state: any) {
  applyPack(state.country || 'in');
  setS(state);
  setM(S.pending || null);
  setEV([]);
  setQUIET(false);
  setTRSC(setTRME(setTRALT(null)));
  migrate();
  ensureCast();
}
/** a term sheet only stays while its investor is still in: anyone who passed or pulled out takes theirs with them */
function frClean() {
  const f = S && S.fr;
  if (!f || !f.sheets || !f.inv) return;
  const out = new Set(f.inv.filter((y: any) => y.st === 'pass').map((y: any) => y.id));
  if (out.size) f.sheets = f.sheets.filter((s: any) => !out.has(s.id));
}
/* Every decision pop-up says where it came from. Events the brain picks are tagged when they are drawn (brainTag); this
   covers the rest: the economy, the company's cash, investors, and the business chain. */
function whyAll(e: any) {
  if (!e || e.why || !S || !S.clim) return e;
  const t = String(e.title || ''),
    T = (f: any, d: any) => {
      try {
        return f();
      } catch (x) {
        return d;
      }
    };
  let w = '';
  if (/^\d{4}: /.test(t) || e.y) w = 'Why now: this is happening to the whole economy, not only to you.';
  else if (/Runway check|Payroll is due|Creditors want|Last chance|payment bounces|Tomorrow you pay/.test(t))
    w = `Why now: your cash. ${money(Math.round(S.cash))} in the bank against ${money(T(() => (S.phase === 'hq' ? payroll() + opsCost() : burn()), 0))} of costs a month.`;
  else if (/board meeting|board says|The board/.test(t))
    w = `Why now: you have investors (you own ${S.own}%), and the board meets every quarter.`;
  else if (/wants customer calls|security review|due diligence/i.test(t))
    w = 'Why now: someone is about to put money in or sign a large deal, and they check first.';
  else if (/cuts prices|undercut/i.test(t) && S.rival) w = `Why now: your prices against ${S.rival.n}'s.`;
  if (!w) {
    const b = brainTag(e);
    return b;
  }
  return { ...e, why: w };
}
/* A co-founder you turned down is not in your meetings. On screen her lines are spoken by your head of operations (lineHTML in the
   client); here the scene's own words follow: "Give Priya the quarter" names the person who is actually in the room. Stories about
   her at the rival company are about her, and keep her name. */
function soloNames(m: any) {
  if (!m || m.sn || !S || !S.flags || !S.flags.priya || S.flags.priya === 'cofounder' || !S.cast || !S.cast.opsl)
    return m;
  const e = m.k === 'event' ? m.e : m.k === 'scene' ? m : null;
  if (!e) return m;
  const L = e.lines || [];
  if (
    !L.some((l: any) => l && l[0] === 'priya') ||
    L.some((l: any) => l && l[0] === 'kabir') ||
    (e.arc && /rival/i.test(String(e.arc.name || e.arc[0] || '')))
  )
    return m;
  const full = String(S.cast.priya || 'Priya Nair'),
    first = full.split(' ')[0],
    to = String(S.cast.opsl).split(' ')[0],
    re = new RegExp('\\b(?:' + [full, 'Priya Nair', first, 'Priya'].map(reEsc).join('|') + ')\\b', 'g');
  const fixS = (v: any): any =>
    typeof v === 'string'
      ? v.replace(re, to)
      : Array.isArray(v)
        ? v.map(fixS)
        : v && typeof v === 'object'
          ? Object.fromEntries(Object.keys(v).map((k) => [k, k === 'fx' || k === 'flag' ? v[k] : fixS(v[k])]))
          : v;
  const o = fixS(e);
  if (m.k === 'event') return { ...m, e: { ...o, sn: 1 }, sn: 1 };
  return { ...o, sn: 1 };
}
/* a pop-up you have answered twice before goes to the team, and the inbox says what they did (mind/usual.ts) */
function teamHandles() {
  if (!S || S.phase !== 'hq' || !M || M.k !== 'event' || !M.e?.c || M.dl || M.e.byTeam) return;
  const e = M.e,
    i = usualFor(e.title, e.c);
  if (i < 0) return;
  e.byTeam = 1;
  evChoose(i);
  usualRan(shapeOf(e.title));
  const r = M && (M as any).k === 'evout' ? (M as any).r : null;
  if (r && (r.raise || r.city)) return;
  /* whatever the team did is always written down, result or not */
  if (r) setM(null);
  inboxAdd({
    title: e.title,
    text: `Your team handled this the way you did last time: “${e.c[i].l}”. ${r?.t || ''}`.trim(),
    from: 'Your team',
  });
}
function finish(now: any) {
  if (S && S.phase === 'hq') {
    placeFix();
    reachSync();
    if (S.users > cap()) S.users = cap();
  }
  if (M && (M.k === 'event' || M.k === 'scene')) setM(soloNames(M));
  if (M && M.k === 'scene' && Array.isArray(M.lines) && M.lines.some((l: any) => l && FAM_WHO.includes(l[0]))) {
    const L = noFam(M.lines);
    if (L.length || M.text) setM({ ...M, lines: L });
  }
  if (!M) nextScene();
  teamHandles();
  if (M && M.k === 'event' && M.e && !M.e.why) M.e = whyAll(M.e);
  /* every result gets its own number, so the screen can tell one it has shown from a new one */ if (
    M &&
    M.k === 'evout' &&
    !M.id
  )
    M.id = S.evN = (S.evN || 0) + 1;
  if (S && S.phase && S.phase !== 'intro') ledCheck();
  ensureCast();
  if (S) {
    deepNames(M);
    deepNames(EV);
    if (S.log) for (let i = Math.max(0, S.log.length - 12); i < S.log.length; i++) deepNames(S.log[i]);
    /* a man as co-founder uses he/him/his; 'rather not say' uses they/them */ if (S.cofG === 'm' || S.cofG === 'n') {
      const nm = castName(S, 'priya');
      setM(cofounderLines(M, S.cofG, nm));
      if (S.out) S.out = cofounderLines(S.out, S.cofG, nm);
      if (S.log)
        for (let i = Math.max(0, S.log.length - 12); i < S.log.length; i++)
          S.log[i] = cofounderLines(S.log[i], S.cofG, nm);
    }
  }
  S.pending = M;
  S.ts = now;
  S.v = (S.v || 0) + 1;
  return { state: S, events: EV };
}
/* a deep copy with the same result as JSON.parse(JSON.stringify(o)), about three times as fast (lib/engine/clone.ts) */
const clone = (o: any) => cloneState(o);

export type { GameState } from './game-state.ts';
import type { GameState } from './game-state.ts';
export type GameEvent = { t: string; [k: string]: any };
export type NewGameOptions = {
  best?: number;
  name: string;
  co: string;
  city: string;
  sector: string;
  year: number;
  demo?: boolean;
  aiOn?: boolean;
  seed: number;
  now: number;
  lvl?: number;
  runs?: number;
  country?: string;
  pace?: number;
  daily?: boolean;
  /** the campus month ends when the founder ends it, not on the clock (see HOLD) */ hold?: boolean;
  lessons?: string[];
  climKey?: string;
  origin?: string;
  prevCo?: string;
  /** the last company ended well: sold, listed, or handed on */
  prevWon?: boolean;
  priorAngel?: string;
  priorFunds?: string[];
  priorChoice?: 'counter' | 'bootstrap' | 'service';
  team?: boolean;
  pledge?: string;
  alumni?: any[];
  cofG?: string;
};

/** Start a new company. */
export function newGame(o: NewGameOptions) {
  // a company is created without a month, a funding stage or a country; the lines below give it them before it is returned
  setS(fresh() as unknown as GameState);
  // a new company is born in the current format of a save (lib/engine/save-format.ts)
  S.fmt = SaveFormat.FORMAT;
  setM(null);
  setEV([]);
  setQUIET(false);
  applyPack(PACKS[o.country!] ? o.country : 'in');
  const sc = SECTORS.find((x) => x.id === o.sector) || SECTORS[0],
    lvl = Math.max(1, Math.min(8, Math.floor(o.lvl || 1)));
  S.country = CTRY;
  const city = CITIES.slice(0, lvl >= 3 ? CITIES.length : 6).includes(o.city) ? o.city : CITIES[0];
  const yr = Math.min(CUR_Y, Math.max(2017, Math.floor(o.year) || CUR_Y));
  Object.assign(S, {
    seed: o.seed >>> 0 || 1,
    name: str(o.name, 20) || (PK ? PK.pools.s.m[0] : 'Arjun'),
    co: str(o.co, 24) || sc.co,
    city,
    cities: [city],
    sector: sc.id,
    phase: 'garage',
    sy: yr,
    sm: new Date((o.now || Date.now()) + 19800000).getUTCMonth(),
    aiOn: o.aiOn !== false,
    ch: 0,
    flags: {},
    ts: o.now,
    lvl,
    runs: Math.max(0, Math.floor(o.runs || 0)),
    bestG: Math.max(0, Math.min(6, Math.floor(Number(o.best) || 0))),
    pace: Math.max(1, Math.min(10, Number(o.pace) || 1)),
  });
  if (o.daily) S.al = { b: AL.max, d: alDay(o.now), t: o.now };
  if (o.hold) S.hold = 1;
  S.climKey = str(o.climKey || '', 60) || `${S.seed}|${S.co}`;
  /* who the founder is (origins.ts): decides chapter 1, starting money and buzz, and every line that looks back */
  S.origin = ORIGINS[o.origin!] ? o.origin : 'laidoff';
  S.cofG = o.cofG === 'm' || o.cofG === 'n' ? o.cofG : 'f';
  S.prevCo = str(o.prevCo || '', 24);
  if (o.prevWon) S.prevWon = 1;
  if (o.priorAngel) S.priorAngel = o.priorAngel;
  if (o.priorFunds?.length) S.lastShortlist = o.priorFunds.slice(0, 6);
  if (o.priorChoice && S.prevCo && S.origin === 'serial') S.priorChoice = o.priorChoice;
  {
    const st = ORG().start;
    S.cash = Math.round((S.cash * st.cash) / 1000) * 1000;
    S.hype = clamp(S.hype + st.hype);
    S.morale = clamp(S.morale + st.morale);
  }
  S.les = (o.lessons || []).filter((k) => (LESSONS as any)[k]).slice(0, 8);
  if (o.pledge && PLEDGES[o.pledge]) S.pledge = { k: o.pledge };
  S.alumni = (Array.isArray(o.alumni) ? o.alumni : [])
    .filter((a) => a && ABIL[a.role] && a.role !== 'cofounder')
    .slice(0, 3)
    .map((a) => ({
      n: String(a.n || '').slice(0, 24),
      role: a.role,
      tr: String(a.tr || ''),
      xp: Math.max(0, Math.min(60, +a.xp || 0)),
      co: String(a.co || '').slice(0, 40),
    }));
  if (les('rest')) S.morale = clamp(S.morale + 10);
  if (les('board')) S.boardConf = 10;
  S.clim = {
    k: climK(0),
    n: 0,
    until: climK(0) === 'winter' ? 12 + (climH('gap', 0) % 7) : 18 + (climH('gap', 0) % 13),
    tw: 0.7 + (climH('tw') % 46) / 100,
    rv: 0.75 + (climH('rv') % 61) / 100,
  };
  S.infl = 1;
  S.inflY = calNow().y;
  if (S.clim) {
    S.twists = pickTwists(o.seed, S.origin, CTRY);
    for (const k of S.twists) {
      const t = TWISTS[k].start || {};
      if (t.cashPct) S.cash = Math.round((S.cash * (1 + t.cashPct / 100)) / 1000) * 1000;
      if (t.users) S.users += t.users;
      if (t.hype) S.hype = clamp(S.hype + t.hype);
      if (t.morale) S.morale = clamp(S.morale + t.morale);
    }
  }
  ledInit();
  if (lvl >= 2) S.cash += IN(500000, 'bonus', 'Founder level bonus');
  if (lvl >= 6) S.cash += IN(1500000, 'bonus', 'Veteran founder bonus');
  if (lvl >= 4) S.hype = clamp(S.hype + 15);
  /* the opening: the industry's own first mistake, then its own opportunity, then the city */ S.q = [
    ...(G.some((c) => c.id === 'fm_' + sc.id && indOK(c)) ? ['fm_' + sc.id] : []),
    ...(G.some((c) => c.id === 's_' + sc.id && indOK(c)) ? ['s_' + sc.id] : []),
    ...G.filter((c) => c.city === city && !c.need && indOK(c))
      .slice(0, 1)
      .map((c) => c.id),
  ];
  S.hist = [mrr()];
  S.fin.cur.start = S.cash;
  /* a company founded with real friends has its co-founders already: no made-up co-founder to accept or turn down */
  if (!o.demo && !o.team)
    S.workplace = { unit: Math.max(1000, Math.round((opsG() * 0.15) / 1000) * 1000), site: null, opened: false };
  if (S.origin === 'sidehustle') S.jobPay = startingSalary(opsG());
  if (o.team) {
    S.flags.priya = 'team';
    S.used.push('cofounder');
    S.card = S.q.length ? S.q.shift() : scriptedCard();
  }
  log(
    `${today()}: ${S.name} starts ${S.co} (${sc.name.toLowerCase()}) in ${city} with ${money(S.cash)} in the bank.${S.runs ? ` Founder level ${lvl}: this is company number ${S.runs + 1}.` : ''}`,
  );
  if (!o.demo)
    recordPage(
      'start',
      'Day one in ' + city,
      (
        {
          student: 'I closed the placement portal and opened my project.',
          serial: S.prevWon
            ? 'I kept the notebook from my last company. The first page says: do it sooner.'
            : 'I kept the notebook from my last company. The first page is a list of mistakes.',
          heir: 'I want my first customer to be someone my family doesn’t know.',
          quit: 'I handed back my badge. Tomorrow there’s no salary to fall back on.',
          sidehustle: 'I logged off at six and opened the other laptop. Nobody at work knows.',
          returnee: 'I came home with savings and a lot of assumptions to test.',
        } as any
      )[S.origin] || 'The call took fifteen minutes. Tomorrow I start working for myself.',
    );
  if (o.demo) {
    Object.assign(S, { month: 14, mi: 13, team: 1, own: 60, ch: 5 });
    S.cash += IN(3000000 - S.cash, 'bonus', 'Demo: a year of savings and an angel cheque');
    S.flags.priya = 'cofounder';
    S.flags.meera = 'investor';
    S.users = Math.ceil(GOALS[0].at / (sc.vpu * cityMul('arpu'))) + 50;
    S.hist = [0, mrr()];
    ERAS.forEach((e) => {
      if (eraIdx(e) <= 13) S.eraSeen.push(e.id);
    });
    ['dsc', 'name', 'incorp', 'bank', 'post', 'gst', 'se', 'fssai', 'lm'].forEach((id) => {
      if (rel(RG(id))) S.reg[id] = { ok: 1, at: 1 };
    });
    S.fin.cur.start = S.cash;
    unlockHQ();
    storyCheck();
  } else queueScene(CHAPTERS[0].scene(), S.clim ? CHAPTERS[0].title : 'Chapter 1: ' + CHAPTERS[0].title);
  return finish(o.now);
}

/** Apply one player action. Server-authoritative: always call this on the server with the stored state. */

/* owned: the caller passes a state that act() itself just returned and nobody else holds (the next
   action of a batch), so it is changed in place instead of deep-cloned again */
export function act(state: GameState, action: { type: string; [k: string]: any }, now: number, owned = false) {
  if (!(ACTIONS as any)[action.type]) return { error: 'unknown action', state, events: [] };
  setACT_NOW(now);
  bind(owned ? state : clone(state));
  advanceNow(now, 'live');
  /* the game ended while time caught up (broke, burnout...): the ending is the answer, not "bad building" for the tap that arrived with it */
  if (S.phase === 'over' && state.phase !== 'over') {
    const r = finish(now);
    return { ...r, error: undefined };
  }
  /* a plain result has been on screen by the time you do anything else: never let it come back with the next answer */
  if (M && M.k === 'evout' && M.r && !M.r.raise && !M.r.city && action.type !== 'dismiss') setM(null);
  const f = (ACTIONS as any)[action.type];
  if (!f) return { error: 'unknown action', state, events: [] };
  const tk = (TRAIL_T as any)[action.type] && S.clim ? trailLabel(action) : '',
    _alt = tk ? trailAlts(action) : null,
    _sc = TRSC,
    _me = TRME,
    c0 = S.cash,
    u0 = S.users,
    m0 = S.morale;
  setTRSC(setTRME(null));
  setTRAP({ n: 0, dc: 0, du: 0, dm: 0 });
  let err;
  try {
    err = f(action);
  } finally {
    const tp = TRAP;
    setTRAP(null);
    setTRALT(_alt);
    setTRSC(_sc);
    setTRME(_me);
    if (tk && !(typeof err === 'string' && err)) {
      /* a choice's own effects when it had any; otherwise what the action itself cost */ const own = tp.n > 0;
      trailPush(tk, action.type, own ? tp.dc : S.cash - c0, own ? tp.du : S.users - u0, own ? tp.dm : S.morale - m0);
    }
    setTRALT(null);
  }
  if (typeof err === 'string' && err && !['cash'].includes(err)) {
  }
  storyCheck();
  checkAch();
  cinema();
  const r = finish(now);
  return { ...r, error: typeof err === 'string' ? err : undefined };
}

/** Client-side guess of an action's result, shown instantly while the real action is queued for the server.
    No random events, raids or story: the server's answer replaces this guess when it arrives. */
export function predictAct(state: GameState, action: { type: string; [k: string]: any }, now: number) {
  bind(clone(state));
  setQUIET(true);
  try {
    advanceNow(now, 'predict');
    const f = (ACTIONS as any)[action.type];
    if (!f) return { state, error: 'unknown action', toasts: [], sounds: [] as string[] };
    setEV([]);
    const before = JSON.stringify([S, M]);
    setQUIET(false);
    const err = f(action);
    setQUIET(true);
    const changed = JSON.stringify([S, M]) !== before;
    const toasts = EV.filter((e: any) => e.t === 'toast').map((e: any) => e.m);
    /* the sounds the action asked for, so the browser can play them at the tap instead of when the server answers */
    const sounds: string[] = EV.filter((e: any) => e.t === 'snd').map((e: any) => String(e.k));
    const r = finish(now);
    return { state: r.state, error: typeof err === 'string' ? err : undefined, toasts, sounds, changed };
  } finally {
    setQUIET(false);
  }
}

/** Advance real time (campus phase). mode 'predict' is for client-side display only: no raids, events or randomness. */
export function advance(state: GameState, now: number, mode: 'live' | 'predict' = 'live', mutate = false) {
  bind(mutate ? state : clone(state));
  if (mode === 'predict') setQUIET(true);
  /* a plain result belongs to the answer of the action that caused it: reopening or re-syncing never shows it again */ if (
    mode !== 'predict' &&
    M &&
    M.k === 'evout' &&
    M.r &&
    !M.r.raise &&
    !M.r.city
  )
    setM(null);
  advanceNow(now, mode);
  if (mode !== 'predict') {
    storyCheck();
    checkAch();
    cinema();
  }
  const r = finish(now);
  setQUIET(false);
  return r;
}

/** Daily streak bonus, decided by the server from the player's profile. */
/** A deal between two players: one buys the other's company (lib/game/offers.ts). The buyer pays cash and takes
 *  most of the customers; the seller's game ends with the sale, paid out through their cap table. */
export function friendDeal(
  state: GameState,
  d: { side: 'buy' | 'sell'; other: string; by: string; price: number; users?: number },
  now: number,
) {
  bind(clone(state));
  const price = Math.max(0, Math.round(+d.price || 0)),
    other = str(d.other || 'their company', 24),
    by = str(d.by || 'A friend', 20);
  if (S.phase !== 'hq') return finish(now);
  if (d.side === 'buy') {
    S.cash -= OUT(price, 'acquire', `Bought ${other} from ${by}`);
    const add = Math.max(0, Math.min(Math.round((+d.users! || 0) * 0.8), cap() - S.users));
    S.users += add;
    S.hype = clamp(S.hype + 8);
    log(
      `You bought ${by}'s company ${other} for ${money(price)}. ${fmt(add)} of their ${U()} moved over to ${S.co}.`,
      'good',
    );
    emit({ t: 'deal', side: 'buy', other, price });
  } else {
    S.exitKind = 'friend';
    S.sold = price;
    S.payout = payout(price);
    log(`You sold ${S.co} to ${by} (${other}) for ${money(price)}.`, 'good');
    emit({ t: 'deal', side: 'sell', other, price });
    end('acq');
  }
  return finish(now);
}
/** Weekly demo day result: the top three companies get noticed by investors and customers. */
export function demoWin(state: GameState, rank: number, now: number) {
  bind(clone(state));
  if (S.phase !== 'hq' && S.phase !== 'garage') return finish(now);
  const r = Math.max(1, Math.min(3, Math.floor(rank) || 3)),
    hy = [0, 15, 10, 6][r];
  S.hype = clamp(S.hype + hy);
  mood(5, 'Demo day');
  if (S.phase === 'hq') S.boardConf = Math.min(30, (S.boardConf || 0) + [0, 6, 4, 2][r]);
  log(
    `Demo day: ${S.co} came ${['', 'first', 'second', 'third'][r]} with the founders who backed it. Buzz +${hy}, the team is proud${S.phase === 'hq' ? ', and investors noticed' : ''}.`,
    'good',
  );
  emit({ t: 'demo', rank: r });
  return finish(now);
}
export function grantDaily(state: GameState, n: number, now: number) {
  bind(clone(state));
  if (S.phase !== 'garage' && S.phase !== 'hq') return finish(now);
  S.streak = n;
  const mo = Math.min(8, 2 + n),
    hy = Math.min(6, 1 + n);
  mood(mo, 'The daily stand-up');
  S.hype = clamp(S.hype + hy);
  log(`Daily stand-up, day ${n}: the team is aligned. Morale +${mo}, hype +${hy}.`, 'good');
  if (!M) setM({ k: 'daily', n, bonus: 0, mo, hy });
  return finish(now);
}

/* ---------- your team, in their own words: the people you can ask for advice ---------- */
const ADV: any = {
  cofounder: { id: 'priya', role: 'your co-founder and head of product' },
  investor: { id: 'rohan', role: 'your lead investor' },
  cfo: { id: 'lakshmi', role: 'your finance adviser' },
  mentor: { id: 'meera', role: 'your mentor, an experienced founder' },
};
function advWho(w: any) {
  const a = ADV[w] || ADV.cfo;
  let id = a.id;
  if (w === 'cofounder' && fl('priya') !== 'cofounder') id = 'opsl';
  return { id, name: castName(S, id), role: id === 'opsl' ? 'your head of operations' : a.role };
}
/** The company's numbers, already formatted in the player's currency, for the advisers. */
function advFacts() {
  const r = lastM(),
    rev = r ? r.rev : mrr(),
    rw = runwayM(),
    g = GOALS[S.goal],
    P = PROD(),
    mo = mom() || 0;
  return {
    company: S.co,
    founder: S.name,
    country: PK ? PK.name : 'India',
    city: S.city,
    business: sec().name + ': ' + sec().pitch,
    sells: `${P.us} at ${money(unitPrice())}${P.per ? ' ' + P.per : ' each'}`,
    stage: S.listed
      ? 'listed on the stock market'
      : S.phase === 'hq'
        ? 'has a campus, scaling up'
        : 'early, working from home',
    date: today(),
    cash: money(S.cash),
    revenue_last_month: money(rev),
    units_sold_last_month: fmt(unitsOf(rev)),
    monthly_burn: money(Math.max(0, netBurn())),
    profit_or_loss_per_month: money(-netBurn()),
    runway: rw >= 99 ? 'profitable, no runway limit' : runwayLabel(rw),
    growth_per_month: Math.round(mo * 1000) / 10 + '%',
    customers: fmt(Math.round(S.users || 0)),
    team: S.phase === 'hq' ? heads() + staffN() : (S.team || 0) + 1,
    payroll_per_month: money(S.phase === 'hq' ? payroll() : salG()),
    morale: Math.round(S.morale) + '/100',
    hype: Math.round(S.hype) + '/100',
    you_own: Math.round(S.own || 0) + '%',
    next_round:
      g && !S.listed ? `${g.n} needs ${money(g.at * 12)} a year in revenue (now ${money(mrr() * 12)})` : 'none',
    raising_now: !!S.fr,
    recent: (S.log || [])
      .slice(0, 6)
      .map((l: any) => (typeof l === 'string' ? l : l.m || ''))
      .filter(Boolean),
  };
}
export function advisorContext(state: GameState, who: string) {
  bind(clone(state));
  return { who: advWho(who), facts: advFacts() };
}
/** A reply written by the game itself when the AI is off, out of budget or fails: plain, short, built on the real numbers. */
export function advisorFallback(state: GameState, who: string, q: string) {
  bind(clone(state));
  const W = advWho(who),
    f = advFacts(),
    rw = runwayM(),
    mo = mom() || 0,
    b = netBurn(),
    g = GOALS[S.goal],
    e = econ(),
    L = lev();
  const ql = String(q || '').toLowerCase(),
    tips = [];
  if (S.cash <= 0)
    tips.push(
      'We are out of cash and salaries are late. Cut marketing to zero today, then raise money or find a buyer this week.',
    );
  else if (rw < 3)
    tips.push(`We have ${f.runway} of cash. Cut marketing now and start talking to investors or buyers this week.`);
  else if (rw < 6)
    tips.push(`Runway is ${f.runway}. A round takes three to six months, so start raising now or trim spending.`);
  if (S.fr && g)
    tips.push(
      `We're already raising the ${g.n}. Focus on closing it: answer investors quickly and pick the best term sheet.`,
    );
  else if (g && !S.listed && mrr() >= g.at)
    tips.push(
      `We already qualify for the ${g.n}. Raising now gets a better price while growth is ${f.growth_per_month} a month.`,
    );
  else if (g && !S.listed)
    tips.push(`For the ${g.n} we need ${money(g.at * 12)} a year in revenue. We're at ${money(mrr() * 12)}.`);
  if (mo < 0.01 && S.phase === 'hq' && S.users >= cap() * 0.95)
    tips.push('Growth has stopped because we are full. Build or upgrade capacity before spending more on marketing.');
  else if (mo < 0.01)
    tips.push(
      'Growth has stalled. Try a new city, a price change or more marketing, one at a time, and watch the numbers.',
    );
  if (e && e.ltvcac != null && e.cac > 0 && e.ltvcac < 1)
    tips.push(
      `Each customer costs more than they bring in. Raise prices or cut discounts${L.disc ? ` (we give ${L.disc}% off)` : ''} before spending more.`,
    );
  if (S.morale < 35)
    tips.push(`Team morale is ${f.morale}. People are tired. A break room, a raise or a lighter month would help.`);
  if (/hire|team|people|staff/.test(ql) && S.phase === 'hq')
    tips.unshift(
      `We have ${f.team} people and payroll is ${f.payroll_per_month}. Hire for whatever limits growth most right now.`,
    );
  if (/cut|cost|save|burn|spend/.test(ql)) {
    const pr = S.phase === 'hq' ? payroll() : salG(),
      mk = L.budget || 0,
      ops = Math.max(0, (S.phase === 'hq' ? opsCost() : opsG() + cogs(mrr())) - mk),
      big = [
        ['salaries', pr],
        ['marketing', mk],
        ['running costs', ops],
      ].sort((x, y) => y[1] - x[1])[0];
    tips.unshift(
      `Our biggest cost is ${big[0]} at ${money(big[1])} a month. ${big[0] === 'marketing' ? 'Cut the channels that bring the fewest paying customers first.' : big[0] === 'salaries' ? 'Pause hiring before you let anyone go. Cuts to people should be the last step.' : 'Look at suppliers, servers and rent. A 10% saving there hurts nobody.'}`,
    );
  }
  if (/price|pricing|discount/.test(ql))
    tips.unshift(
      `We sell ${f.sells}. A 10% price rise usually loses fewer customers than people fear. Test it for a month.`,
    );
  if (/sell|exit|acqui/.test(ql))
    tips.unshift(
      rw < 6
        ? 'With little runway, a sale now gets a better price than a sale when cash is nearly gone.'
        : "We don't need to sell. Only sell if the offer beats where we can get on our own.",
    );
  if (!tips.length)
    tips.push(
      b > 0
        ? `We burn ${f.monthly_burn} a month with ${f.runway} left. Keep growth above 5% a month and the next round will come.`
        : `We're profitable, earning ${money(-b)} a month. We can afford to invest in growth.`,
    );
  return { who: W, text: tips.slice(0, 2).join(' '), ai: false };
}

/** What the AI game master needs to know. */
export function aiContext(state: GameState) {
  bind(state);
  return {
    ctx: ctx(),
    limits: LIM(),
    recent: (S.aiT || []).slice(-6),
    today: today(),
    gmRules: GM(),
    fxRule: FXRULE(LIM()),
  };
}

/** Apply a Claude-written event (already validated with cleanCard), or fall back when the call failed. */
export function applyAiCard(state: GameState, raw: any, kind: 'card' | 'event', now: number) {
  bind(clone(state));
  const c = raw ? cleanCard(raw) : null;
  if (c) {
    (S.aiT = S.aiT || []).push(c.title);
    if (S.aiT.length > 12) S.aiT.shift();
  }
  if (kind === 'card') {
    if (S.card === 'ai_wait') {
      if (c) {
        S.aiCard = c;
        S.card = 'ai';
      } else S.card = scriptedCard();
    }
  } else {
    S.aiBusy = 0;
    if (c && S.phase === 'hq') {
      if (!M) setM({ k: 'event', e: c });
      else S.pendingEv = c;
    }
  }
  return finish(now);
}

/** The situation a custom move responds to, or null if there is none. */
/* An inbox decision the founder may answer in their own words: open, with real options, and not one of the timed
   exchanges whose reply comes back later (those keep their own flow). */
function ownReplyMsg(id: any) {
  const m = (S.inbox || []).find((x: any) => x.id === id);
  return m && m.c && m.c.length > 1 && !m.res && m.ans == null && !m.late && !m.rt ? m : null;
}
/** For a held company on its campus: how far the month has run, and whether it is waiting to be closed. null otherwise. */
import * as NextMonth from './next-month.ts';
/** What is already on its way this month (rules in next-month.ts): who joins, what opens, what must be answered. */
export function comingInfo() {
  if (!S || S.phase !== 'hq') return null;
  const mi = S.mi || 0;
  return {
    month: dstr(mi),
    items: NextMonth.coming({
      now: S.clock,
      monthEnd: monthEndsAt(),
      mi,
      hires: (S.pend || []).map((p: any) => ({ role: rn(p.r), at: p.at })),
      builds: (S.b || []).filter((b: any) => b.up).map((b: any) => ({ name: bname(b.t), at: b.up, fresh: !b.lvl })),
      decisions: (S.inbox || [])
        .filter((m: any) => m.c && m.c.length && !m.res && m.ans == null && m.exp != null)
        .map((m: any) => ({ title: String(m.title || ''), exp: m.exp })),
      boardAt: S.goal >= 1 && !S.listed ? S.boardAt : null,
      resultsAt: S.listed ? S.qtrAt : null,
    }),
  };
}
export function holdInfo() {
  if (!S || S.phase !== 'hq' || !S.hold) return null;
  const end = monthEndsAt(),
    left = Math.max(0, end - S.clock);
  return {
    ready: left <= 0.01,
    left: Math.round(left),
    pct: Math.max(0, Math.min(100, Math.round(((120 - left) / 120) * 100))),
    month: dstr(S.mi || 0),
    closed: S.closedMi == null ? null : { mi: S.closedMi, label: dstr(S.closedMi) },
  };
}
export function moveTarget(state: GameState, msgId?: string) {
  bind(state);
  /* an inbox message: the typed reply is read as the closest offered option, which the game then carries out in full */
  if (msgId) {
    const m = ownReplyMsg(msgId);
    return m
      ? {
          where: 'msg',
          id: String(m.id),
          title: String(m.title || ''),
          text: String(m.text || ''),
          ask: 'reply' as const,
          options: m.c.map((c: any) => String(c.l || '')),
        }
      : null;
  }
  if (S.phase === 'garage' && !S.out && S.card !== 'ai_wait') {
    const c = cardById(S.card);
    return c
      ? {
          where: 'card',
          title: c.title,
          text: c.text,
          ...(c.id === 'cofounder' ? { ask: 'cofounder' as const, who: castName(S, 'priya') } : {}),
        }
      : null;
  }
  if (S.phase === 'hq' && M && M.k === 'event' && !M.e.c.some((x: any) => x.sell))
    return { where: 'event', title: M.e.title, text: M.e.text };
  return null;
}

/** Apply Claude's judgement of a custom move. */
/* The judge's text, whole: a reply over the limit ends at its last full sentence instead of mid-word. */
/* ---------- typed move outcomes ---------- */
import { partnerResult, moveText as wholeText } from './move-result.ts';
/** The smallest and largest share a co-founder accepts when the founder writes their own offer (she asks for 40%). */
export const COF_STAKE = { min: 15, max: 40 };
/* A typed move on the co-founder card decides the same two things the buttons do: whether she joins, and for how much.
   The judge says which (joins, stake); the game then does exactly that, so the story and the cap table agree.
   Joining works like "Bring her on" with the agreed share; not joining gives away no equity at all. */
function cofounderMove(card: any, fx: any, res: any) {
  const joins = res.joins === true,
    o: any = { ...fx };
  delete o.own;
  delete o.team;
  if (!joins) {
    S.flags.priya = 'declined';
    return o;
  }
  const base = card.c[0].fx || {},
    stake = Math.max(COF_STAKE.min, Math.min(COF_STAKE.max, Math.round(Number(res.stake) || COF_STAKE.max)));
  S.flags.priya = 'cofounder';
  return {
    ...o,
    team: base.team || 1,
    own: -stake,
    morale: Math.max(-25, Math.min(25, (base.morale || 0) + (o.morale || 0))),
    hype: Math.max(-20, Math.min(20, (base.hype || 0) + (o.hype || 0))),
  };
}
/* A reply typed in the inbox. Every inbox decision carries consequences a free-form outcome would skip (hires, promises,
   customer accounts, follow-up messages), so the typed words never invent an outcome: the judge names the offered option
   they come closest to, and that option is played through act() exactly as a tap on it would be (trail and all). What
   the wording adds comes after, and is small and soft: how it landed (a line of text) and at most 3 points of morale
   and hype either way. A choice the judge could not place, or a message that can no longer be answered, changes nothing. */
function ownReply(state: GameState, msgId: string, mv: string, res: any, verdict: string, now: number) {
  bind(state);
  const m0 = ownReplyMsg(msgId),
    i = m0 ? int(res.choice, 0, m0.c.length - 1) : null;
  if (!m0 || i == null) {
    bind(clone(state));
    return finish(now);
  }
  const tap = act(state, { type: 'msg', id: msgId, i }, now);
  if (tap.error) return tap;
  bind(clone(tap.state));
  const m = (S.inbox || []).find((x: any) => x.id === msgId);
  if (m) {
    m.own = mv;
    S.custom = (S.custom || 0) + 1;
    if (m.hiring !== 'blocked') {
      const n = (v: any) => {
          v = Math.round(Number(v));
          return isFinite(v) ? Math.max(-3, Math.min(3, v)) : 0;
        },
        soft: any = {},
        raw = res.fx || {};
      if (n(raw.morale)) soft.morale = n(raw.morale);
      if (n(raw.hype)) soft.hype = n(raw.hype);
      if (Object.keys(soft).length) ap(soft, `${m.title} (your words)`);
      const note = wholeText(res.t, 160);
      if (note && m.res) m.res = m.res + ' ' + note;
      snd(verdict === 'bad' ? 'bad' : 'ok');
    }
  }
  storyCheck();
  checkAch();
  const f = finish(now);
  return { ...f, events: [...(tap.events || []), ...(f.events || [])] };
}
export function applyAiMove(
  state: GameState,
  move: string,
  res: { t: string; fx: any; verdict: string; joins?: boolean; stake?: number; choice?: number },
  now: number,
  msgId?: string,
) {
  if (msgId)
    return ownReply(state, msgId, str(move, 200), res, (VERD as any)[res.verdict] ? res.verdict : 'mixed', now);
  bind(clone(state));
  let fx = cleanFx(res.fx);
  const verdict = (VERD as any)[res.verdict] ? res.verdict : 'mixed',
    t = wholeText(res.t, 400),
    mv = str(move, 200);
  if (S.phase === 'garage' && !S.out) {
    const card = cardById(S.card);
    if (card) {
      if (card.id === 'cofounder') fx = cofounderMove(card, fx, res);
      S.custom = (S.custom || 0) + 1;
      finishMonth(card, mv, { t, fx, luck: (VERD as any)[verdict], verdict });
    }
  } else if (S.phase === 'hq' && M && M.k === 'event') {
    const e = M.e;
    let r = { t, fx, luck: (VERD as any)[verdict] };
    if (e.covid) r = covidFx(r);
    S.custom = (S.custom || 0) + 1;
    r.fx = ap(r.fx || {}, `${e.title} (your move)`);
    remember(e.title, mv, r.t);
    log(`${e.title}: ${r.t}`, verdict === 'bad' ? 'bad' : 'good');
    snd(verdict === 'bad' ? 'bad' : 'ok');
    setM({ k: 'evout', r });
  }
  storyCheck();
  checkAch();
  cinema();
  return finish(now);
}

/** Server-supplied context: how crowded the player's city and sector is, and their history across runs. */
export function setContext(
  state: GameState,
  ctx: {
    mkt?: { same: number; city: number };
    pl?: { runs: number; best: string | null; streak: number };
    fr?: {
      n: string;
      by: string;
      price: number;
      users: number;
      /** how that friend fights and what they decide (foes.ts), once their own fight has begun */ copy?: any;
      seen?: string;
      /** not a friend: another founder's company from the open market (open-market.ts). Its founder is never named */
      open?: 1;
      /** that company's game id: kept on the server so news can go back to its founder, never sent to a browser */
      gid?: string;
    } | null;
  },
  now: number,
) {
  bind(clone(state));
  /* a league friend running the same kind of company in the same city is your rival (friends as rivals) */
  if (ctx.fr !== undefined)
    S.frRival =
      ctx.fr && ctx.fr.n
        ? {
            n: str(ctx.fr.n, 24),
            by: ctx.fr.open ? Open.STRANGER : str(ctx.fr.by || 'A friend', 20),
            price: Math.max(0.5, Math.min(2, +ctx.fr.price || 1)),
            users: Math.max(0, Math.floor(+ctx.fr.users || 0)),
            ...friendCopy(ctx.fr),
            ...(ctx.fr.open
              ? { open: 1, ...(typeof ctx.fr.gid === 'string' && ctx.fr.gid ? { gid: ctx.fr.gid.slice(0, 64) } : {}) }
              : {}),
          }
        : null;
  if (ctx.mkt) {
    const same = Math.max(0, Math.floor(ctx.mkt.same || 0)),
      city = Math.max(0, Math.floor(ctx.mkt.city || 0));
    S.mkt = { same, city, crowd: Math.round((same / (same + 25)) * 100) / 100 };
  }
  if (ctx.pl)
    S.pl = {
      runs: Math.max(0, Math.floor(ctx.pl.runs || 0)),
      best: ctx.pl.best ? str(ctx.pl.best, 20) : null,
      streak: Math.max(0, Math.floor(ctx.pl.streak || 0)),
    };
  const ts = S.ts;
  const r = finish(now);
  S.ts = ts;
  return r;
}

/** A rewarded boost: the campus runs forward by `secs` seconds in one go, with no raids or events. */
/** Rewarded ad: speeds up everything that is waiting (garage month, builds, hires, due diligence) by `secs`. */
export function grantSkip(state: GameState, secs: number, now: number) {
  bind(clone(state));
  advanceNow(now, 'live');
  let n = 0;
  if (S.phase === 'garage' && S.gateAt && S.gateAt > (S.ts || 0)) {
    S.gateAt = Math.max(S.ts || 0, S.gateAt - secs * 1000);
    n++;
  }
  if (S.phase === 'hq') {
    (S.b || []).forEach((b: any) => {
      if (b.up && b.up > S.clock) {
        b.up = Math.max(S.clock + 1, b.up - secs);
        n++;
      }
    });
    (S.pend || []).forEach((p: any) => {
      if (p.at > S.clock) {
        p.at = Math.max(S.clock + 1, p.at - secs);
        n++;
      }
    });
    if (S.fr && S.fr.dd && S.fr.dd.at > S.clock) {
      S.fr.dd.at = Math.max(S.clock + 1, S.fr.dd.at - secs);
      n++;
    }
  }
  if (S.al && !alOk() && S.al.ad !== alDay(now)) {
    S.al.b += 1;
    S.al.ad = alDay(now);
    n++;
    log('You watched an ad: one more month unlocked for today.', 'good');
  }
  if (!n) return { ...finish(now), error: 'nothing to speed up' };
  log('You watched an ad: everything waiting moved forward.', 'good');
  return finish(now);
}
export function grantBoost(state: GameState, secs: number, now: number) {
  bind(clone(state));
  if (S.phase !== 'hq') return { ...finish(now), error: 'campus only' };
  const c0 = S.cash;
  let dt = Math.max(0, Math.min(600, secs));
  setQUIET(true);
  while (dt > 0) {
    const d = Math.min(1, dt);
    tick(d, 'offline');
    dt -= d;
  }
  setQUIET(false);
  const dc = Math.round(S.cash - c0);
  log(`Investor-day boost: ${Math.round(secs / 60)} minutes of progress instantly (+${money(dc)}).`, 'good');
  toast(`Boost: +${money(dc)}`);
  snd('coin');
  return finish(now);
}

/* running costs move by a percentage for some months, because of news or a scenario */
function tradeHit(n: string, h: { pct: number; months: number } | undefined) {
  if (!h) return;
  S.tradeHits = [
    ...(S.tradeHits || []).filter((x: any) => x.until > (S.mi || 0)),
    { n, pct: h.pct, until: (S.mi || 0) + h.months },
  ];
  log(
    `Running costs ${h.pct > 0 ? 'up' : 'down'} ${Math.abs(h.pct)}% for ${h.months} month${h.months === 1 ? '' : 's'}: ${n}.`,
    h.pct > 0 ? 'bad' : 'good',
  );
}
/** News for a whole trade, sent from the admin page: each campus company it concerns meets it once, as a decision. */
export function injectShock(state: GameState, sh: Shock, now: number) {
  bind(clone(state));
  const ts = S.ts,
    seen = (S.tradeSeen = S.tradeSeen || []);
  const done = () => {
    const r = finish(now);
    S.ts = ts;
    return r;
  };
  const key = sh.key || sh.id,
    campus = S.phase === 'hq';
  /* wait for a quiet moment instead of replacing a decision that is already open */
  if (!S.clim || seen.includes(key) || !concerns(sh, S.sector) || !reaches(sh, S.phase) || M || S.pendingEv)
    return done();
  /* a new founder gets their first months in peace */
  if (!campus && ((S.mi || 0) < 6 || S.q?.includes('live'))) return done();
  const L = lev(),
    e = {
      ...shockCard(sh, {
        co: S.co,
        users: U().toLowerCase(),
        cash: campus ? campaignCash(S) : Math.max(0, S.cash),
        costs: Math.max(20000, campus ? (sh.kind === 'story' ? monthCosts() : opsCost() - L.budget) : burn()),
        runway: runwayM(),
        profitable: !(netBurn() > 0),
        heads: campus ? heads() : S.team || 1,
        price: L.price || 1,
        rival: S.rival?.n || '',
        rivalStr: S.rival?.str || 0,
        money,
      }),
      why:
        sh.kind === 'story'
          ? sh.sectors?.length
            ? `Why now: this is happening to ${lcN(sec().name)} companies everywhere.`
            : 'Why now: every founder is facing this today.'
          : `Why now: this is hitting every ${lcN(sec().name)} company this week.`,
    };
  if (e.c.length < 2) return done();
  seen.push(key);
  if (seen.length > 60) seen.shift();
  if (campus) setM({ k: 'event', e });
  else {
    S.liveCard = { ...e, id: 'live', live: 1, ai: 0 };
    S.q = ['live', ...(S.q || []).filter((x: any) => x !== 'live')];
  }
  return done();
}
/** Events from The Market's desk: the ones running, and the ids of ones taken back (lib/game/the-market.ts). */
export function marketNews(state: GameState, x: { live: any[]; gone: string[] }, now: number) {
  bind(clone(state));
  const ts = S.ts;
  marketNews__(x.live, x.gone);
  const r = finish(now);
  S.ts = ts;
  return r;
}
/** Copies of other players' companies this one could meet, and news of its own copy in other cities (lib/game/foes.ts). */
export function meetFoes(state: GameState, x: { found?: any[]; reports?: any[]; rival?: any }, now: number) {
  bind(clone(state));
  const ts = S.ts;
  if (S.phase === 'hq' && S.turf) {
    if (x.found?.length) foesFound(x.found);
    if (x.reports?.length) foeReports(x.reports);
    if (x.rival) rivalNow(x.rival);
  }
  const r = finish(now);
  S.ts = ts;
  return r;
}
/** On a visit: what this company did in other founders' markets while its founder was away (systems/open-market.ts). */
export function openNews(state: GameState, list: any[], now: number) {
  bind(clone(state));
  const ts = S.ts;
  openMail(list);
  const r = finish(now);
  S.ts = ts;
  return r;
}
/** The trades that are the same kind of business as this one, itself first: they can be each other's rivals. */
export const kin = (sector: string): string[] => {
  const of = (id: string) => archFor(id, SECTORS.find((x) => x.id === id)?.base),
    a = of(sector);
  return [sector, ...SECTORS.map((x) => x.id).filter((id) => id !== sector && of(id) === a)];
};
/** How this company fights, for the server to show to other players' cities; null until it has a fight of its own. */
export function rivalCopy(state: GameState) {
  bindView(state);
  return turfCopy();
}
/** What is moving the running costs from outside, for the Finances screen. */
export const shocksNow = () =>
  (S?.tradeHits || [])
    .filter((x: any) => x.until > (S.mi || 0))
    .map((x: any) => ({ n: x.n, pct: x.pct, left: x.until - (S.mi || 0) }));

/** A weekly live event written from real news. Shown once per company. */
/** This week's real-news event, shown once. The news is from one country (India unless it says otherwise), so only companies there get it. */
export function injectLive(
  state: GameState,
  ev: { id: string; headline?: string; card: any; country?: string },
  now: number,
) {
  bind(clone(state));
  const ts = S.ts;
  S.liveSeen = S.liveSeen || [];
  if (
    !ev ||
    (ev.country || 'in') !== (S.country || 'in') ||
    S.liveSeen.includes(ev.id) ||
    (S.phase !== 'garage' && S.phase !== 'hq')
  ) {
    const r = finish(now);
    S.ts = ts;
    return r;
  }
  const c: any = cleanCard(ev.card);
  if (!c) {
    const r = finish(now);
    S.ts = ts;
    return r;
  }
  c.id = 'live';
  c.live = 1;
  c.ai = 0;
  c.headline = str(ev.headline, 160);
  S.liveSeen.push(ev.id);
  if (S.liveSeen.length > 20) S.liveSeen.shift();
  if (S.phase === 'garage') {
    S.liveCard = c;
    S.q = ['live', ...S.q.filter((x: any) => x !== 'live')];
  } else {
    if (!M) setM({ k: 'event', e: c });
    else S.pendingEv = c;
  }
  const r = finish(now);
  S.ts = ts;
  return r;
}

/** Raid another player's campus. The server supplies the target's public numbers. */
function attackPlayer__(state: GameState, t: { name: string; co: string; defense: number; cash: number }, now: number) {
  bind(clone(state));
  advanceNow(now, 'live');
  if (S.phase !== 'hq') return { ...finish(now), error: 'campus only' };
  if (S.clock < S.cd) return { ...finish(now), error: `your team needs ${Math.ceil(S.cd - S.clock)}s` };
  if (M) return { ...finish(now), error: 'finish what is open first' };
  const def = Math.max(5, Math.floor(t.defense || 0)),
    cost = Math.round(100000 + def * 4000);
  if (campaignCash(S) < cost)
    return {
      ...finish(now),
      error:
        S.ap > 0
          ? `A raid costs ${money(cost)}. Only ${money(campaignCash(S))} remains after overdue bills.`
          : `a raid costs ${money(cost)}`,
    };
  S.cash -= OUT(cost, 'raid', 'Raid on another founder');
  S.cd = S.clock + 25;
  const a = attackP(),
    p = Math.max(0.15, Math.min(0.85, a / (a + def))),
    won = clears(p),
    nm = str(t.co, 24) || 'a rival';
  let loot = 0;
  if (won) {
    loot = Math.max(0, Math.min(Math.round((t.cash || 0) * 0.04), Math.max(200000, mrr() * 1.5)));
    S.cash += IN(loot, 'raid', 'Raid winnings');
    const tr = 12 + Math.min(7, Math.round((7 * def) / Math.max(1, a)));
    S.trophies += tr;
    S.hype = clamp(S.hype + 4);
    stat('pvpWin');
    log(`Your cashback blitz on ${nm} worked: +${money(loot)} and ${tr} trophies.`, 'good');
    snd('win');
    setM({ k: 'evout', r: { t: `You beat ${nm}! +${money(loot)}, +${tr} trophies.`, fx: {} } });
  } else {
    mood(-5, 'A raid that failed');
    S.trophies = Math.max(0, S.trophies - 4);
    log(`${nm} held their ground. Your raid cost ${money(cost)}.`, 'bad');
    snd('bad');
    setM({ k: 'evout', r: { t: `${nm}'s defences held. The ${money(cost)} campaign is gone.`, fx: {} } });
  }
  S.lastPvp = { won, loot };
  return finish(now);
}

/** Apply raids other players made on this campus while the owner was away. */
export function applyRaids(
  state: GameState,
  raids: { id: string; name: string; co: string; won: boolean; loot: number }[],
  now: number,
) {
  bind(clone(state));
  const ts = S.ts;
  if (S.phase !== 'hq' || !raids.length) {
    const r = finish(now);
    S.ts = ts;
    return r;
  }
  let lostCash = 0;
  const cap = Math.round(S.cash * 0.1),
    list: any = [];
  raids.slice(0, 10).forEach((x) => {
    if (x.won) {
      const l = Math.max(0, Math.min(x.loot || 0, cap - lostCash));
      lostCash += l;
      S.trophies = Math.max(0, S.trophies - 6);
      list.push({ id: x.id, co: str(x.co, 24), name: str(x.name, 24), won: true, loot: l });
    } else {
      S.trophies += 5;
      S.blocked = (S.blocked || 0) + 1;
      list.push({ id: x.id, co: str(x.co, 24), name: str(x.name, 24), won: false, loot: 0 });
    }
  });
  S.cash -= OUT(lostCash, 'raid', 'Lost to raids while you were away');
  const hits = list.filter((x: any) => x.won).length;
  log(
    `While you were away, ${list.length} founder${list.length > 1 ? 's' : ''} raided your campus. ${hits ? `You lost ${money(lostCash)}.` : 'Your defences held.'}`,
    hits ? 'bad' : 'good',
  );
  const m = { k: 'raided', list, lost: lostCash };
  cameo('crisis');
  if (!M) setM(m);
  else (S.sceneQ = S.sceneQ || []).push(m);
  const r = finish(now);
  S.ts = ts;
  return r;
}

/** Remove server secrets (the random seed) before sending state to the browser. */
/* the seed and every position derived from it stay on the server: S.dice holds the named streams' positions, and with them the next board vote or listing day could be read in the browser */
export function publicState(state: GameState) {
  /* foes are other players' companies waiting to be met: the browser never learns who, or their ids */
  const { seed, bsm, dice, brainStartedAt, foes, ...rest } = state as any;
  if (rest.plot) rest.plot = plotPublic(rest.plot);
  if (rest.frRival?.copy || rest.frRival?.gid) rest.frRival = { ...rest.frRival, copy: undefined, gid: undefined };
  if (rest.rival?.real) rest.rival = { ...rest.rival, real: { ...rest.rival.real, id: '' } };
  if (rest.turf) rest.turf = Turf.forBrowser(rest.turf);
  if (rest.fronts)
    rest.fronts = Object.fromEntries(Object.entries(rest.fronts).map(([c, t]: any) => [c, Turf.forBrowser(t)]));
  return rest;
}

/** An empty state for the start screen. */
export function introState() {
  return fresh();
}

/** Read-only helpers for the client UI: call bindView(state) first. */
export function bindView(state: GameState) {
  applyPack(state.country || 'in');
  setS(state);
  setM(state.pending || null);
  Turf.heal(state.turf);
  try {
    reachMigrate();
  } catch (e) {}
  ensureCast();
}
export const nm = (t: string) => {
  const o = nameMap(t);
  return S && S.cofG && S.cofG !== 'f' && typeof o === 'string' ? cofLines(o, S.cofG) : o;
};
/** What an employee is called on every screen: the seat they hold, or their job. */
export const personTitle = (p: any): string =>
  p.role === 'cofounder' ? 'Co-founder' : seatTitle(p, rn(p.role)) || p.exec || rn(p.role);
/** What someone is to you, as a label under their name. The co-founder-to-be depends on how your story starts (a classmate, a colleague...). */
export function castRole(state: any, id: any) {
  if (id === 'priya' && state) {
    if (state.flags && state.flags.priya === 'cofounder') return 'Your co-founder';
    return originFor(state.origin || 'laidoff', state.country || 'in').cofRole || CAST.priya.r;
  }
  /* a side hustle: he is still the manager until the job is over */
  if (id === 'vikram' && state && jobSalary(state)) return 'Your manager';
  /* the rival founder in every story is the founder you are really up against */
  if (id === 'kabir' && state?.rival?.n && !state.rival.fr && !state.rival.real) return `Founder, ${state.rival.n}`;
  return (CAST[id] || CAST.you).r;
}
export function castName(state: any, id: any) {
  if (id === 'kabir') return rivalFounder(state) || state?.cast?.kabir || CAST.kabir.n;
  const c = state && state.cast;
  if (!c || !c[id]) return CAST[id] ? CAST[id].n : id;
  return id === 'lakshmi' && !PK ? c[id] + ' Aunty' : c[id];
}
/** the home market for the Finances screen: size, share your cities reach, and how full that is */
export function marketInfo() {
  if (!S || !S.clim) return null;
  try {
    return {
      size: mktSize(),
      reach: mktReach(),
      full: mktFull(),
      cities: (S.cities || []).length,
      abroad: (S.abroad || []).length,
    };
  } catch (e) {
    return null;
  }
}
export {
  dda as ddaLevel,
  ctxFx,
  cxNow as contextNow,
  cxFx as contextApply,
  cxStep as contextStep,
  climRoll as climTickForTest,
  oddsNow,
  choiceDomain,
  ipoBook,
};
export { outlookStep as outlookNow, boardMeeting as boardNow };
/* for tests/story-wording.test.ts: the facts an event is sized with, what this company calls its users, the "Why now" line, and one shock (returns the pop-up it opened) */
export { evX as evFacts, U as unitWord, brainTag as whyNow, aRn as aJob };
export const shockNow = () => (shockStep__(), M);
export { smeOffer as listingOffer, smeList, smeBoard, smeProven, mainBoard };
export {
  explainMonth,
  CATN,
  mQual,
  apply,
  tradeHit,
  mVal,
  mShare,
  supCov,
  mDist,
  rivalS,
  ARCH,
  RCH as reachNow,
  rN as roundN,
};
export {
  needs,
  needSpots,
  evKind,
  evWeight,
  opsNow,
  opsRaise,
  prodInfo,
  unitPrice,
  keyFor,
  bizKPI,
  roleSal,
  bdesc,
  rdesc,
  bizInfo,
  noticeSecs,
  staffN,
  staffCost,
  exitLeverage,
  runwayM,
  runwayInfo,
  netBurn,
  sellOpen,
  SELL_FROM,
  LESSONS,
  LESSON_FOR,
  TRAITS,
  director,
  advisor,
};
/** Why the company failed, in the player's own numbers: up to three causes (worst first), the month it
    became unrecoverable, the single biggest spend, and the lesson this ending teaches. */
/** The founder's trail for the "What happened" chart: cash month by month, every decision on it, and the turning points. */
export function trailInfo(state?: any) {
  const sv = S;
  if (state) setS(state);
  try {
    if (!S || !S.clim) return null;
    const tr = S.trail || [],
      H = S.cashH || [];
    const big = [...tr].filter((x) => x.k !== 'levers').sort((a, b) => a.dc - b.dc);
    const worst = big.filter((x) => x.dc < 0).slice(0, 3),
      best = big
        .filter((x) => x.dc > 0)
        .reverse()
        .slice(0, 3);
    const hires = tr.filter((x: any) => x.k === 'hire').length,
      builds = tr.filter((x: any) => x.k === 'build' || x.k === 'upgrade').length;
    return {
      series: H.map((h: any) => ({ mi: h.mi, cash: h.c, rev: h.r, cost: h.x })),
      trail: tr.slice(-200),
      worst,
      best,
      counts: {
        decisions: tr.length,
        hires,
        builds,
        events: tr.filter((x: any) => x.k === 'ev' || x.k === 'choose' || x.k === 'msg' || x.k === 'scene').length,
      },
    };
  } finally {
    setS(sv);
  }
}
/** The founder's report card: this run's decisions next to what experienced founders do, and the real first steps. */
/** Company review: the run's key decisions marked brilliant to blunder, with what the better option was. */
export function reviewInfo(state?: any) {
  const sv = S;
  if (state) setS(state);
  try {
    if (!S || !S.clim) return null;
    return reviewGame(S.revj || []);
  } catch (e) {
    return null;
  } finally {
    setS(sv);
  }
}
export function reportInfo() {
  if (!S || !S.clim || !S.cashH || S.cashH.length < 3) return null;
  try {
    const L = S.led,
      fines = ((L && L.e) || []).filter((e: any) => e.c === 'fine').reduce((a: any, e: any) => a - e.a, 0);
    return reportCard({
      series: S.cashH.map((h: any) => ({ mi: h.mi, cash: h.c, rev: h.r, cost: h.x, mo: h.mo })),
      trail: S.trail || [],
      accts: S.accts || [],
      lost: S.acctLost || 0,
      launched: S.launched || [],
      own: S.own,
      goal: S.goal || 0,
      end: S.phase === 'over' ? S.end : '',
      fines,
      money,
      regs: REGS.filter((r) => {
        try {
          return rel(r);
        } catch (e) {
          return false;
        }
      }).map((r) => ({ name: r.name, real: r.real, done: done(r.id) })),
      firstHires: (SK().first || []).map((r: any) => (ROLES[r] ? rn(r) : '')).filter(Boolean),
    });
  } catch (e) {
    return null;
  }
}
export function postMortem() {
  if (!S || S.phase !== 'over') return null;
  const end = S.end,
    bad = ['broke', 'burnout', 'ousted'].includes(end);
  const ms = (S.fin && S.fin.months) || [],
    last = ms.slice(-6),
    c = [];
  const sum = (a: any, f: any) => a.reduce((x: any, r: any) => x + (f(r) || 0), 0);
  if (last.length) {
    const rev = sum(last, (r: any) => r.rev),
      cost = sum(last, (r: any) => r.sal + r.ops);
    if (rev <= 0 && cost > 0)
      c.push({ w: 9, t: `You had no revenue in your last ${last.length} months but spent ${money(cost)}.` });
    else if (rev > 0 && cost / rev > 1.5)
      c.push({
        w: cost / rev,
        t: `In your last ${last.length} months you spent ₹${(cost / rev).toFixed(1)} for every ₹1 of revenue.`,
      });
    const g =
      last.length > 1 && last[0].rev > 0
        ? Math.pow(Math.max(1, last[last.length - 1].rev) / last[0].rev, 1 / (last.length - 1)) - 1
        : null;
    if (g != null && g < 0.02)
      c.push({
        w: 3,
        t:
          g < -0.005
            ? `Revenue fell ${(-g * 100).toFixed(1)}% a month over that time. Investors back companies that grow, and lenders want revenue that holds.`
            : g < 0.005
              ? 'Revenue stayed flat over that time. Early startups usually need far faster growth to raise money.'
              : `Revenue grew only ${(g * 100).toFixed(1)}% a month over that time. Early startups usually need far faster growth to raise money.`,
      });
  }
  const L = S.led,
    E2 = (L && L.e) || [],
    fines = E2.filter((e: any) => e.c === 'fine').reduce((a: any, e: any) => a - e.a, 0);
  if (fines > 0)
    c.push({
      w: 2 + fines / 1e6,
      t: `${money(fines)} went on fines and penalties for missed registrations and compliance.`,
    });
  if (end === 'broke' && !(S.goal > 0))
    c.push({ w: 2.5, t: 'You never raised outside money, so your savings had to carry everything.' });
  if (S.clim && S.clim.k === 'winter')
    c.push({ w: 2, t: 'The end came in a funding winter, when investors had slowed right down.' });
  if (end === 'burnout' || S.morale < 30)
    c.push({
      w: end === 'burnout' ? 8 : 2,
      t:
        end === 'burnout' && S.en != null
          ? `You ended with ${Math.round(S.en)} out of 100 in you. A company can outlast a bad month; its founder has to last too.`
          : `Morale ended at ${Math.round(S.morale)} out of 100. Tired teams stop shipping and start leaving.`,
    });
  if (end === 'ousted') c.push({ w: 8, t: 'The board lost confidence after weak results and voted you out.' });
  if ((S.ap || 0) > 0) c.push({ w: 2, t: `You still owed suppliers ${money(S.ap)} in unpaid bills.` });
  let nr = null;
  for (let i = ms.length - 1; i >= 0; i--) {
    const r = ms[i],
      b = r.sal + r.ops - r.rev;
    if (!(b > 0 && r.end < b * 3)) {
      nr = ms[i + 1] ? ms[i + 1].m : null;
      break;
    }
    if (i === 0) nr = ms[0].m;
  }
  const sp = E2.filter((e: any) => e.a < 0 && !['op', 'unrec', 'open', 'sal', 'fine'].includes(e.c)).sort(
    (a: any, b: any) => a.a - b.a,
  )[0];
  return {
    end,
    bad,
    causes: c
      .sort((a, b) => b.w - a.w)
      .slice(0, 3)
      .map((x) => x.t),
    noReturn: bad ? nr : null,
    costliest: sp ? { t: sp.t, amt: -sp.a, m: dstr(sp.m) } : null,
    lesson: (LESSON_FOR as any)[end]
      ? { k: (LESSON_FOR as any)[end], ...(LESSONS as any)[(LESSON_FOR as any)[end]] }
      : null,
    goal: S.goal || 0,
    climate: S.clim ? CLIM[S.clim.k].t : null,
  };
}
/**
 * The CFO's forecast: run this company forward on copies of the game, several times each for a few
 * "what if" settings, and report how often it runs out of cash and where it ends up. Real runs of
 * the engine (growth, churn, payroll, rivals, market), not rules of thumb. Random story events are
 * left out, so it shows where the current course leads. Safe on the client: it never touches the
 * saved game.
 */
export function forecast(state: any, o: { months?: number; runs?: number; plans?: boolean } = {}) {
  const months = Math.max(3, Math.min(24, o.months || 12)),
    runs = Math.max(2, Math.min(12, o.runs || 6)),
    base = state.lev || { price: 1, disc: 0, budget: 0, mix: [40, 30, 30] };
  const SC = [
    { k: 'now', n: 'Stay on course', lev: {} },
    { k: 'cut', n: 'Cut marketing by 30%', lev: { budget: Math.round((base.budget || 0) * 0.7) } },
    { k: 'more', n: 'Spend 30% more on marketing', lev: { budget: Math.round((base.budget || 0) * 1.3) } },
    {
      k: 'price',
      n: 'Raise prices by 10%',
      lev: { price: Math.min(2, Math.round((base.price || 1) * 1.1 * 100) / 100) },
    },
  ].filter((x) => ((x.k !== 'more' && x.k !== 'cut') || base.budget > 0) && (o.plans !== false || x.k === 'now'));
  const prevS = S,
    prevM = M,
    prevQ = QUIET,
    res = [];
  try {
    for (const sc of SC) {
      const fut = [];
      for (let r = 0; r < runs; r++) {
        const st = JSON.parse(JSON.stringify(state));
        st.seed = hash(`fc|${r}|${st.mi}`) | 0;
        st.al = null;
        st.pending = null;
        st.lev = { ...base, ...sc.lev };
        bind(st);
        setQUIET(true);
        setM(null);
        const m0 = S.mi || 0,
          target = m0 + months;
        let g = 0,
          brokeAt = null;
        while ((S.mi || 0) < target && S.phase === 'hq' && g++ < months * 140) {
          setM(null);
          S.pending = null;
          tick(1, 'live');
          if (brokeAt == null && S.cash <= 0) brokeAt = Math.max(1, (S.mi || 0) - m0 + 1);
        }
        if (brokeAt == null && S.phase === 'over' && ['broke', 'burnout', 'ousted'].includes(S.end))
          brokeAt = (S.mi || 0) - m0;
        fut.push({
          broke: brokeAt != null,
          at: brokeAt,
          cash: S.phase === 'over' ? 0 : S.cash,
          arr: S.phase === 'over' ? 0 : arr(),
        });
      }
      const med = (a: any) => {
          const b = [...a].sort((x, y) => x - y);
          return b.length ? b[Math.floor(b.length / 2)] : 0;
        },
        br = fut.filter((f) => f.broke);
      res.push({
        k: sc.k,
        n: sc.n,
        runs,
        months,
        brokeIn: br.length,
        brokeAt: br.length ? med(br.map((f) => f.at)) : null,
        cash: med(fut.map((f) => f.cash)),
        arr: med(fut.map((f) => f.arr)),
      });
    }
  } finally {
    setS(prevS);
    setM(prevM);
    setQUIET(prevQ);
  }
  return res;
}
/** The funding climate this company is in, for the UI. */
/** Operations, for the UI: health, the number to watch, what is stretching you, who handles problems. */
export function opsInfo() {
  if (!S || !S.clim || S.phase !== 'hq') return null;
  const o = opsCfg(),
    N = opsNow();
  return {
    health: N.h,
    metric: o.metric,
    value: o.fmt(N.h),
    good: o.good,
    load: Math.round(N.load * 100),
    stretch: Math.round(N.stretch * 10) / 10,
    season: N.se > 1.05 ? seasonNow().name : '',
    lead: st('ops') > 0,
    crew: o.crew,
    debt: S.opsDebt || 0,
    churnCost: Math.round((opsChurn() - 1) * 100),
    open: (S.inbox || []).filter((m: any) => m.ops && !m.res),
    recent: (S.inbox || []).filter((m: any) => m.ops && m.res).slice(0, 5),
  };
}
const T0 = (f: any) => {
  try {
    return f();
  } catch (e) {
    return null;
  }
};
/** Every department of the company at a glance: who leads it, how many people and buildings it has,
    one number its head would watch, how healthy it is (0-100), what is wrong right now and the one
    thing that would help. Before the campus, you are every department. */
export function deptInfo() {
  if (!S || S.phase === 'intro') return null;
  const hq = S.phase === 'hq',
    out: any = [],
    T = (x: any) => {
      try {
        return x();
      } catch (e) {
        return null;
      }
    };
  const head = (roles: any) => {
    const p = (S.ppl || []).find((x: any) => roles.includes(x.role));
    return p ? p.n : roles.some((r: any) => st(r) > 0) ? rn(roles.find((r: any) => st(r) > 0)) : '';
  };
  const add = (
    k: any,
    n: any,
    what: any,
    roles: any,
    blds: any,
    h: any,
    metric: any,
    value: any,
    note: any,
    fix: any,
  ) =>
    out.push({
      k,
      n,
      what,
      roles,
      blds: hq ? blds.filter((t: any) => B[t]) : [],
      team: roles.reduce((a: any, r: any) => a + (hq ? st(r) : 0), 0),
      built: hq ? blds.reduce((a: any, t: any) => a + count(t), 0) : 0,
      head: hq
        ? head(roles)
        : k === 'prod' && S.flags && S.flags.priya === 'cofounder'
          ? `${String(nameOf('priya')).split(' ')[0]}, your co-founder`
          : '',
      h: Math.max(0, Math.min(100, Math.round(h ?? 50))),
      metric,
      value,
      note,
      fix,
    });
  const q = T(() => mQual()) || 1,
    full = T(() => S.users / cap()) || 0,
    g = T(() => mom()),
    ec = hq ? T(() => econ()) : null,
    ltv = (ec && ec.ltvcac) || 0,
    cov = hq ? T(() => supCov()) : null,
    horizon = T(() => runwayInfo()),
    rw = horizon?.m ?? 99,
    due = T(() => dueList().length) || 0,
    oi = T(() => opsInfo());
  add(
    'prod',
    ARCH() === 'food'
      ? 'Kitchen and product'
      : ARCH() === 'hardware'
        ? 'Engineering and manufacturing'
        : 'Product and engineering',
    'Builds what customers use and keeps it working.',
    ['eng', 'pm', 'des', 'sec'],
    ['lab', 'ai', 'farm'],
    full > 0.9 ? 30 : q * 72,
    'Product quality',
    `${Math.round(q * 100)}`,
    full > 0.9
      ? `Nearly full: ${Math.round(full * 100)}% of capacity used.`
      : q < 1
        ? 'Customers are asking for things you have not built yet.'
        : 'The product is keeping up with customers.',
    full > 0.9 ? ['build', 'farm'] : q < 1 ? ['open', 'roadmap'] : ['build', 'lab'],
  );
  add(
    'sales',
    'Sales',
    'Turns interest into paying customers.',
    ['rep'],
    ['sales'],
    g == null ? 50 : 50 + g * 400,
    'Revenue growth last month',
    g == null ? '–' : `${g >= 0 ? '+' : ''}${Math.round(g * 1000) / 10}%`,
    g == null ? 'Too early to tell.' : g < 0.01 ? 'Revenue is flat.' : 'Revenue is growing.',
    ['hire', 'rep'],
  );
  add(
    'mkt',
    'Marketing',
    'Brings in new customers and keeps the brand known.',
    ['mkt', 'des'],
    ['mkt', 'studio'],
    hq ? (ltv ? ltv * 25 : 40) : S.hype,
    hq ? 'Customer value vs cost to win' : 'Buzz',
    hq ? (ltv ? `${Math.round(ltv * 10) / 10}×` : '–') : `${Math.round(S.hype)}`,
    hq
      ? ltv && ltv < 1.5
        ? 'Customers cost more to win than they are worth.'
        : ltv > 3
          ? 'Every customer is worth well over what it costs to win them.'
          : 'Marketing pays for itself, just.'
      : S.hype < 30
        ? 'Hardly anyone has heard of you yet.'
        : 'People are talking about you.',
    hq ? ['open', 'fin'] : null,
  );
  if (oi)
    add(
      'ops',
      'Operations',
      'Delivers what you promised, every day.',
      ['ops'],
      ['wh', 'hub'],
      oi.health,
      oi.metric,
      oi.value,
      oi.open.length
        ? `${oi.open.length} problem${oi.open.length === 1 ? '' : 's'} waiting for you today.`
        : `Normal is ${oi.good}.`,
      ['open', 'ops'],
    );
  if (hq)
    add(
      'sup',
      'Customer support',
      'Answers customers and stops them leaving.',
      ['sup'],
      ['hub'],
      (cov ?? 1) * 100,
      'Customers covered',
      `${Math.round((cov ?? 1) * 100)}%`,
      (cov ?? 1) < 0.7
        ? 'Too few people answering customers. Some are leaving because of it.'
        : 'Customers get answers quickly.',
      ['hire', 'sup'],
    );
  add(
    'fin',
    'Finance',
    'Keeps the money, the books and the next round in order.',
    ['cfo', 'fin'],
    [],
    horizon?.k === 'thin' ? 50 : rw >= 99 ? 100 : rw * 7,
    'Runway',
    horizon?.k === 'thin' ? THIN_LABEL : horizon?.k === 'profit' ? 'Profitable' : horizon ? runwayLabel(rw) : '—',
    rw < 6
      ? 'Cash runs out soon. See the options in Finances.'
      : horizon?.k === 'thin'
        ? 'You earn more than you spend, but the bank holds less than one month of costs.'
        : rw >= 99
          ? 'You earn more than you spend.'
          : rw < 12
            ? `You have ${runwayLabel(rw)} of cash at this rate. The bills are covered. A raise takes 3 to 6 months of it.`
            : 'Enough cash for the next year at this rate.',
    ['open', 'fin'],
  );
  add(
    'legal',
    'Legal and compliance',
    'Registrations, tax filings, contracts and inspections.',
    ['law'],
    ['shield'],
    100 - due * 18,
    'Filings due',
    `${due}`,
    due ? `${due} filing${due === 1 ? '' : 's'} due. Missing them brings fines.` : 'Everything is filed.',
    ['open', 'playbook'],
  );
  add(
    'people',
    'People',
    'Hiring, morale and keeping the team together.',
    ['hr'],
    ['cafe', 'gym', 'acad'],
    S.morale,
    'Team morale',
    `${Math.round(S.morale)}`,
    S.morale < 40 ? 'The team is worn out. Rest, or hire help.' : 'The team is in good spirits.',
    hq ? ['open', 'team'] : null,
  );
  return { hq, list: out };
}
/** Who your customers are, for the UI. */
export function customerGroups() {
  if (!S || !S.clim || S.phase !== 'hq') return null;
  const m = segMix(),
    pe = lev().price * (1 - lev().disc / 100),
    r = S.rival;
  return {
    mix: m,
    churnMul: segChurn(),
    notes: {
      budget:
        r && r.price < pe - 0.05
          ? `They are leaving for ${r.n}, which is cheaper.`
          : 'They stay while you are the cheapest good option.',
      main: 'They compare price and quality.',
      premium: mQual() >= 1 ? 'Your quality keeps them.' : 'Quality is slipping, and they notice first.',
      business:
        supCov() >= 0.8
          ? 'Contracts and good support keep them for years.'
          : 'They need more support than you give them.',
    },
  };
}
export function climateInfo() {
  if (!S || !S.clim) return null;
  const se = seasonNow(),
    C = clim(),
    tw = S.clim.tw || 1,
    rv = S.clim.rv || 1,
    R = S.rival && S.rival.p && (RIVP as any)[S.rival.p];
  return {
    season: se.name,
    seasonNote: se.note,
    seasonMul: se.mul,
    infl: S.infl || 1,
    rivalName: S.rival ? (S.rival.fr ? Open.label(S.rival) : S.rival.n) : '',
    rivalType: R ? R.n : '',
    rivalTypeText: R ? R.d : '',
    rivalKnows: S.rival && S.rival.knows ? S.rival.knows.slice().reverse() : [],
    k: S.clim.k,
    title: S.macro?.k === 'rec' && (S.mi || 0) < S.macro.until ? 'Recession' : C.t,
    text: C.d,
    tailwind: tw,
    rival: rv,
    demand:
      tw >= 1.05
        ? 'Customers in your space are keen right now.'
        : tw <= 0.85
          ? 'Customers in your space are hard to win right now.'
          : 'Normal customer demand.',
    rivalText:
      rv >= 1.15
        ? 'Your main rival is strong and well funded.'
        : rv <= 0.85
          ? 'Your rivals are weak.'
          : 'Your rivals are about as strong as you.',
  };
}
/** How good the ending was, so failing well still counts for something. */
export function endGrade() {
  if (!S || S.phase !== 'over') return null;
  const e = S.end,
    g = S.goal || 0,
    sold = S.sold || 0;
  if (e === 'acq' && S.exitConcern === 'rescue')
    return {
      g: 'C',
      n: 'Rescue sale',
      d: 'You kept your payout. The buyer took on both a service backlog and an unsteady profit record.',
    };
  if ((e === 'ipo' || (e === 'retire' && S.listed)) && S.exitConcern)
    return {
      g: 'B',
      n: 'Listed, still rebuilding',
      d:
        S.exitConcern === 'service'
          ? 'Service was still hurting demand when you stepped down.'
          : 'Your profit record had fallen below the listing standard.',
    };
  if (e === 'ipo' || (e === 'retire' && S.listed))
    return smeProven()
      ? { g: 'S', n: 'Listed company', d: 'Very few founders get here.' }
      : {
          g: 'B',
          n: 'Listed, still unproven',
          d:
            (S.qn || 0) < LS.SME.provenQuarters
              ? 'You stepped down before reporting four quarters.'
              : 'The shares closed below the target price.',
        };
  if (e === 'leader')
    return {
      g: 'A',
      n: 'Category leader',
      d: 'You built the company everyone in your market measures themselves against.',
    };
  if (e === 'retire')
    return S.lastWin
      ? { g: 'A', n: 'Built to last', d: 'You ran it for years, kept it profitable and handed it on.' }
      : S.lastBacklog
        ? {
            g: 'C',
            n: 'Unfinished handover',
            d: 'Your successor inherited a service backlog. One month closing at 60 service or above would have cleared that hurdle.',
          }
        : S.lastShort
          ? {
              g: 'C',
              n: 'Handed over',
              d: "The company runs at a profit, but after your investors' terms your own stake was not worth enough to change your life.",
            }
          : shortHandover(S.handed);
  if (e === 'ousted' && S.listed)
    return { g: 'B', n: 'Founder of a listed company', d: 'You took it public. The board took it from there.' };
  if (e === 'acq' && (S.payout || 0) < LIFE_PAYOUT())
    return {
      g: 'C',
      n: 'Soft landing',
      d: 'You sold, but after investors and debts, not enough came to you to change your life.',
    };
  if (e === 'acq')
    return sold >= 1e9
      ? { g: 'A', n: 'Big exit', d: 'A sale most founders only dream of.' }
      : sold >= 1e8
        ? { g: 'B', n: 'Good exit', d: 'A real return for you and your investors.' }
        : { g: 'C', n: 'Soft landing', d: 'You sold before it got worse. Your team still has jobs.' };
  if (g >= 2)
    return {
      g: 'C',
      n: 'Went down swinging',
      d: 'You raised real rounds before it ended. Investors will take your call next time.',
    };
  if (g >= 1)
    return { g: 'D', n: 'Raised, then ran out', d: 'You convinced investors once. Next time, make the money last.' };
  return { g: 'E', n: 'First attempt', d: 'Most first startups end here. Most second ones are better for it.' };
}
/** Daily months, for the UI: on, months left today, whether the next month can start, ms until more unlock. */
export function monthsInfo(now: number) {
  if (true) return { on: false, left: 99, free: false, ok: true, inMs: 0, ad: false };
  if (!S || !S.al) return { on: false, left: 99, free: false, ok: true, inMs: 0, ad: false };
  const a = S.al,
    d = alDay(now),
    free = (S.mi || 0) < AL.freeMi;
  /* without changing the state: what the refill would give right now, and when the next month arrives */
  let left = a.b,
    t = a.t == null ? now : a.t;
  if (left < AL.max) {
    const n = Math.max(0, Math.floor((now - t) / AL.every));
    left = Math.min(AL.max, left + n);
    t += n * AL.every;
  }
  const inMs = left >= AL.max ? 0 : Math.max(0, t + AL.every - now);
  return {
    on: true,
    left,
    free,
    freeLeft: Math.max(0, AL.freeMi - (S.mi || 0)),
    ok: free || left >= 1,
    inMs,
    ad: a.ad !== d,
    max: AL.max,
    freeMi: AL.freeMi,
    day: AL.day,
    everyH: AL.every / 36e5,
  };
}
export {
  groupInfo,
  empireInfo,
  founderAge,
  succOpts,
  ladder,
  goalInfo,
  blockKind,
  HQI,
  CEN,
  INV,
  INVD,
  invN,
  LEADS,
  INVTYPE,
  econ,
  lev,
  cacV,
  burnMult,
  payout,
  capInit,
  LEVELS,
  PERKS,
  levelOf,
  repFor,
  mcapNow,
  PUB,
  PLOT,
  GW,
  cityOf,
  plotRC,
  ringOf,
  parcelOf,
  plotOpen,
  parcels,
  landOwned,
  landCost,
  landRing,
  baseR,
  hqOf,
  cityL,
  branchL,
  crowd,
  playStyle,
  SECTORS,
  GROUPS,
  GSTR,
  CITYP,
  CITIES,
  B,
  ROLES,
  GOALS,
  UNICORN,
  REGS,
  QS,
  ERAS,
  ACH,
  CHAPTERS,
  CAST,
  TAXR,
  DISC,
  VERD,
  RG,
  done,
  pend,
  rel,
  isDue,
  dueList,
  regCost,
  missingFor,
  unlockNeeds,
  sec,
  goods,
  cityP,
  aff,
  cityMul,
  U,
  bname,
  bglyph,
  rn,
  sum,
  count,
  hqL,
  st,
  heads,
  seats,
  bOK,
  rOK,
  payroll,
  hireCost,
  mrr,
  arr,
  cap,
  salG,
  opsG,
  burn,
  cost,
  upTime,
  maxL,
  maxN,
  defense,
  attackP,
  rivalP,
  busy,
  prod,
  fmt,
  money,
  clamp,
  esc,
  sgn,
  gstR,
  opsCost,
  fyOf,
  dstr,
  today,
  mom,
  yoy,
  pctS,
  cityOpts,
  cardById,
  chapter,
  epilogue,
  cleanCard,
  cleanFx,
  str,
  CUR_Y,
  CUR_M,
  eraIdx,
  CAST as cast,
};
applyPack('in');
export const _test = {
  finM,
  // the two cards that offer the founder a way out, for tests/no-win-labels.test.ts
  longStep,
  plateauEvent,
  takePrivateCost,
  cashTrend,
  scaleDrag,
  live: (st: any, now: number) => {
    bind(clone(st));
    setNOWRT(now);
    liveAdd();
    return finish(now).state;
  },
  yearEnd: (st: any, name: string) => {
    bind(st);
    setM(null);
    yearEndCard(name, S.fin.fys[name]);
    const r = finish(ACT_NOW || 0);
    return r.state;
  },
  beat: (st: any) => {
    bind(st);
    return brainBeat();
  },
  odds: (st: any, e: any, i: number) => {
    bind(st);
    const m0 = M;
    setM({ k: 'event', e });
    try {
      return oddsNow(e.c[i]);
    } finally {
      setM(m0);
    }
  },
  chal: () => CHAL,
  apply: (st: any, fx: any) => {
    bind(st);
    apply(fx);
    return S;
  },
  opsCost: () => opsCost(),
  netBurn: () => netBurn(),
  exitQual: () => exitQual(),
  pool: (st: any) => {
    bind(st);
    return [...H, ...LEVENTS(), ...PUB];
  },
  sizeEv: (st: any, e: any) => {
    bind(st);
    return sizeEv(e);
  },
  scale: (st: any) => {
    bind(st);
    const hq = S.phase === 'hq',
      u = Math.max(1, S.users || 0),
      m = hq ? mrrMain() : 0;
    return {
      hq,
      mi: S.mi || 0,
      goal: S.goal || 0,
      users: S.users || 0,
      cap: hq ? cap() : 0,
      mrr: m,
      per: m / u,
      list: sec().vpu * PU() * cityMul('arpu'),
      price: priceMul() * (S.vpuX || 1),
      ps: PS(),
      up: CAMP() ? UP() : 1,
      reach: RCH(),
      base: UB(),
      pipe: S.pipeU || 0,
      sup: hq ? supCov() : 1,
      cac: cacV(),
      heads: hq ? heads() : S.team || 0,
      staff: hq ? staffN() : 0,
      payroll: hq ? payroll() : 0,
    };
  },
};
