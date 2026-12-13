/* Runway Daily: the same six-month puzzle for every player each day, seeded by the date in India.
   Pick up to three hours of work a month from a hand of five cards; every threat and opportunity states
   its rule up front, and the month plays out exactly as shown. Ported from the "Runway Daily" sample.
   Pure functions only; the game UI draws it and keeps the day's result on the device. */

const lakh = (n: any) => { const a = Math.abs(n), s = n < 0 ? '−' : ''; return a >= 1e7 ? s + '₹' + (a / 1e7).toFixed(2) + 'Cr' : a >= 1e5 ? s + '₹' + (a / 1e5).toFixed(1) + 'L' : s + '₹' + Math.round(a).toLocaleString('en-IN'); };
const L = (n: any) => (n < 0 ? '−' : '') + '₹' + Math.round(Math.abs(n)).toLocaleString('en-IN');
const clamp = (x: any, a: any, b: any) => Math.max(a, Math.min(b, x));
function rng(seed: any) { let h = seed >>> 0 || 1; return () => ((h = (Math.imul(h ^ (h >>> 15), 2246822507) + 0x9e3779b9) >>> 0) / 4294967296); }
/** the day in India (YYYY-MM-DD), its number since the first Daily, and its seed */
export function dayOf(now: any) { const d = new Date(now + 19800000), ymd = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
  const no = Math.floor((Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - Date.UTC(2026, 11, 8)) / 864e5) + 1;
  const seed = [...ymd].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261); return { ymd, no, seed }; }

const COS = [
  ['Khata Cloud', 'bookkeeping software for kirana shops', 'Hyderabad'], ['Chaipoint Labs', 'ordering software for tea stalls', 'Pune'],
  ['ClinicDesk', 'appointment software for small clinics', 'Bengaluru'], ['Tutorly', 'fee collection for coaching centres', 'Kota'],
  ['FleetBook', 'trip tracking for small truck owners', 'Indore'], ['Salonwise', 'booking software for salons', 'Chennai'],
  ['Mandi Pay', 'payments for wholesale traders', 'Ahmedabad'],
];

// ---------- cards: every effect is exact and shown before you commit ----------
const CARDS: Record<string, any> = {
  hire:    { n: 'Hire an engineer', h: 2, now: 20000, d: 'Recruiter fee now. Each engineer adds +4 product every month, and ₹1.2L a month in salary.' },
  ship:    { n: 'Ship a feature', h: 1, now: 0, d: '+10 product now. A crunch: −6 team.' },
  ads:     { n: 'Run an ad campaign', h: 1, now: 60000, d: 'About 12 extra customers, more if the product is good.' },
  sales:   { n: 'Sales push', h: 2, now: 0, d: 'You call prospects all week: about 6 extra customers, more if the team is fired up.' },
  servers: { n: 'Upgrade servers', h: 1, now: 50000, d: 'Capacity ×2.5. +₹20,000 a month in hosting.' },
  offsite: { n: 'Team offsite', h: 1, now: 30000, d: '+18 team.' },
  cutp:    { n: 'Cut price 20%', h: 0, now: 0, d: 'Price drops for good. 30% more new customers this month, and rivals can\'t undercut you.' },
  raisep:  { n: 'Raise price 15%', h: 0, now: 0, d: 'Price up for good. 4% more customers leave this month.' },
  file:    { n: 'File GST returns', h: 1, now: 5000, d: 'Reconcile the invoices and file on time.' },
  collect: { n: 'Chase unpaid invoices', h: 1, now: 0, d: 'Recover half a month of revenue that customers owe you.' },
  cuts:    { n: 'Cut costs', h: 1, now: 0, d: '−₹30,000 a month in costs for good. −12 team.' },
  angel:   { n: 'Pitch an angel', h: 2, now: 0, d: 'At ₹1.5L a month in revenue or more: ₹30L for 10% of the company. Below that, they pass.' },
};
const KEYS = Object.keys(CARDS);

// ---------- threats and opportunities: the rule is shown, and it is exactly what happens ----------
const THREATS: Record<string, any> = {
  pricewar: { n: 'Price war', d: 'Rival cuts prices at month end. You lose 15% of customers unless product is 60+ or you cut your price.', ok: (s: any, p: any) => s.prod >= 60 || p.has('cutp'), hit: (s: any, out: any) => { const k = Math.round(s.cust * 0.15); s.cust -= k; out.push(`Price war: ${k} customers left for the cheaper rival.`); } },
  overload: { n: 'Server overload', d: 'If you end the month with more customers than capacity, 15% leave and the team takes a hit.', ok: (s: any) => s.cust <= s.cap, hit: (s: any, out: any) => { const k = Math.round(s.cust * 0.15); s.cust -= k; s.team -= 10; out.push(`Servers fell over: ${k} customers left, team −10.`); } },
  burnout: { n: 'Burnout', d: 'If team is under 45 at month end, an engineer quits (or product −10 if you have only one).', ok: (s: any) => s.team >= 45, hit: (s: any, out: any) => { if (s.eng > 1) { s.eng--; out.push('An engineer quit, exhausted.'); } else { s.prod -= 10; out.push('Arjun burned out for two weeks: product −10.'); } s.team -= 8; } },
  gst: { n: 'GST deadline', d: '₹40,000 in fees and interest unless you file your returns this month.', ok: (s: any, p: any) => p.has('file'), hit: (s: any, out: any) => { s.cash -= 40000; out.push('Filed late: ₹40,000 in fees and interest.'); } },
  late: { n: 'Late payers', d: 'Customers are holding back payments: you lose 60% of this month\'s revenue unless you chase them.', ok: (s: any, p: any) => p.has('collect'), hit: (s: any, out: any) => { const k = Math.round(s.mrr() * 0.6); s.cash -= k; out.push(`Nobody chased invoices: ${L(k)} didn't come in.`); } },
  poach: { n: 'Poaching', d: 'A funded rival is calling your engineers. If team is under 55, you lose one (product −6 if only one).', ok: (s: any) => s.team >= 55, hit: (s: any, out: any) => { if (s.eng > 1) { s.eng--; out.push('The rival poached an engineer.'); } else { s.prod -= 6; out.push('Arjun took the rival\'s call. He stayed, but distracted: product −6.'); } } },
};
const OPPS: Record<string, any> = {
  bigclient: { n: 'Big client', d: 'A chain with 40 branches wants a demo. Product 55+ and a sales push this month wins ₹40,000 a month.', ok: (s: any, p: any) => s.prod >= 55 && p.has('sales'), win: (s: any, out: any) => { s.bonus += 40000; out.push('Signed the chain: +₹40,000 a month.'); } },
  press: { n: 'Journalist', d: 'A tech writer is visiting. If team is 65+ at month end, they write about you: +15 customers.', ok: (s: any) => s.team >= 65, win: (s: any, out: any) => { s.cust += 15; out.push('The article ran: 15 new customers.'); } },
  warm: { n: 'Warm intro', d: 'An angel heard about you. Pitch an angel this month and they offer ₹45L instead of ₹30L.', ok: (s: any, p: any) => p.has('angel') && s.mrr() >= 150000, win: () => {} },
};

// ---------- the day's script: two threats a month (one in month 1), an opportunity most months, and a hand of five ----------
const MONTHS = 6, HOURS = 3;
function script(seed: any) {
  const R = rng(seed), co = COS[Math.floor(R() * COS.length)], tk = Object.keys(THREATS), ok = Object.keys(OPPS), plan = [];
  for (let m = 0; m < MONTHS; m++) {
    const t = [...tk].sort(() => R() - 0.5).slice(0, m === 0 ? 1 : 2), o = R() < 0.7 ? ok[Math.floor(R() * ok.length)] : null;
    const hand = [...KEYS].sort(() => R() - 0.5).slice(0, 5);
    plan.push({ t, o, hand });
  }
  return { co, plan };
}

// ---------- the state and the month, in one pure function used for both preview and play ----------
const START = () => ({ cash: 1800000, cust: 40, price: 2000, prod: 45, team: 60, eng: 1, cap: 120, base: 160000, host: 10000, own: 100, bonus: 0, m: 0, hist: [], raised: 0 });
function withMrr(s: any) { s.mrr = () => s.cust * s.price + s.bonus; return s; }
function monthly(s: any) { return s.base + s.host + (s.eng - 1) * 120000; }
function simulate(s0: any, picks: any, month: any) {
  const s = withMrr(JSON.parse(JSON.stringify(s0))), p = new Set(picks), out = [], mp = month;
  let newMul = 1, extra = 0, churnAdd = 0;
  for (const k of picks) {
    const c = CARDS[k]; s.cash -= c.now;
    if (k === 'hire') s.eng++;
    if (k === 'ship') { s.prod += 10; s.team -= 6; }
    if (k === 'ads') extra += Math.round(12 * s.prod / 50);
    if (k === 'sales') extra += Math.round(6 * s.team / 60);
    if (k === 'servers') { s.cap = Math.round(s.cap * 2.5); s.host += 20000; }
    if (k === 'offsite') s.team += 18;
    if (k === 'cutp') { s.price = Math.round(s.price * 0.8); newMul *= 1.3; }
    if (k === 'raisep') { s.price = Math.round(s.price * 1.15); churnAdd += 0.04; }
    if (k === 'cuts') { s.base -= 30000; s.team -= 12; }
    if (k === 'collect') { s.cash += Math.round(s.mrr() * 0.5); }
    if (k === 'angel') { if (s.mrr() >= 150000) { const amt = mp.o === 'warm' ? 4500000 : 3000000; s.cash += amt; s.own = Math.round(s.own * 0.9 * 10) / 10; s.raised += amt; out.push(`Angel round closed: ${lakh(amt)} for 10%.`); } else out.push('The angel passed: "Come back at ₹1.5L a month."'); }
  }
  // engineers build: Arjun +2 a month, each extra engineer +4
  s.prod += 2 + (s.eng - 1) * 4;
  s.prod = clamp(s.prod, 0, 100); s.team = clamp(s.team, 0, 100);
  // customers: word of mouth plus what you did, then some leave
  const organic = Math.round(4 * (s.prod / 50) * (s.team / 60));
  s.cust += Math.round((organic + extra) * newMul);
  const churn = Math.max(0.02, 0.1 - s.prod / 1000) + churnAdd;
  s.cust -= Math.round(s.cust * churn);
  // the month's threats and opportunity, exactly as stated
  const res = [];
  for (const k of mp.t) { const T = THREATS[k], fine = T.ok(s, p); res.push({ k, ok: fine }); if (!fine) T.hit(s, out); }
  if (mp.o) { const O = OPPS[mp.o], won = O.ok(s, p); res.push({ k: mp.o, ok: won, opp: true }); if (won) O.win(s, out); }
  s.cust = Math.max(0, s.cust); s.prod = clamp(s.prod, 0, 100); s.team = clamp(s.team, 0, 100);
  // the books
  s.cash += s.mrr() - monthly(s);
  // a calm month lifts the team a little; a rough one weighs on it
  s.team = clamp(s.team + (res.some((r) => !r.ok && !r.opp) ? -3 : 2), 0, 100);
  s.m++;
  return { s, out, res };
}
// a software company at this size sells for roughly 2 to 4 times a year's revenue, depending on the product, plus its cash
const valuation = (s: any) => Math.max(0, Math.round(s.mrr() * 12 * (1.5 + s.prod / 40) + s.cash));


export { CARDS, KEYS, THREATS, OPPS, MONTHS, HOURS, script, START, withMrr, monthly, simulate, valuation, lakh };
