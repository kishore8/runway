/* Country packs. India is the base game. Every other country overlays its own
   money, cities, filings, tax, investors, names and wording on the same engine.
   Game amounts are stored in "game units" (rupee-sized). A pack's `m` converts them
   to local money for display, so balance stays identical in every country. */

export type Pool = { f: string[]; m: string[]; l: string[] };
export type Pack = {
  id: string; name: string; adj: string; flag: string; sym: string; m: number; intl: boolean;
  cities: string[]; cityp: Record<string, any>; geo: Record<string, [number, number]>; bbox: [number, number, number, number];
  pools: Record<string, Pool>; region: Record<string, string>; mother: Record<string, string>; father?: Record<string, string>;
  tax: number; vat: { def: number; food: number; name: string; note: string };
  exchange: string; legal: { pvt: string; llp: string };
  /** month index (0 = Jan) the financial year ends; default March (2) */
  fyEnd?: number;
  invtype: Record<string, string>; inv: Record<string, { n: string; d: string }>; acq: string[];
  sectors: Record<string, { name: string; like: string; pitch: string; co: string; story: string }>;
  regs: Record<string, any>; eras: Record<string, any>; words: [string, string][];
  events: any[]; cards: any[]; tv: string; festival: string; start: string; keep?: string[];
  /* local salary and price levels against the game's base (India = 1) */ salx?: number; arpx?: number;
};

export const COMMON: [string, string][] = [
  // Indian campus and family terms in the student and "Parents found out" story (origins.ts, scenarios.ts x_parents)
  ['Placement interviews start', 'Graduate job interviews start'], ['skipped placement week', 'skipped graduate recruiting week'], ['placement season', 'graduate recruiting season'],
  ['campus placements', 'graduate job offers'], ['skipping placements', 'skipping the job interviews'], ['and a marriage proposal is waiting on hold', 'and your aunt keeps asking about "your plans"'],
  ['First Rain Partners', 'Squall Line Partners'], ['Monsoon', 'Storm'], ['monsoon', 'storm'], ['Goa offsite', 'Beach offsite'], ['Big Billion Days and Great [A-Z][a-z]+ Festival are', 'The big online sales are'], ['Your warehouse in Bhiwandi', 'Your warehouse'], ['saree', 'best outfit'], ['[Aa]unty', 'Mom'], ['\\bmetro\\b', 'big-city'], ['\\bMetro\\b', 'Big-city'], ['housing society', 'residents\' association'], ['Ghats', 'hills'], ['dosa', 'pancake'], ['Biryani', 'Pizza'], ['biryani', 'pizza'], ['Western big-city', 'western'], ['\\bbandh\\b', 'strike'], ['\\bjugaad\\b', 'hack'], ['\\bpuja\\b', 'ceremony'], ['society secretary', 'association president']];
const numUnit: Record<string, number> = { 'lakh crore': 1e12, 'lakh Cr': 1e12, crore: 1e7, Cr: 1e7, lakh: 1e5, L: 1e5, k: 1e3, K: 1e3 };

export function fmtI(n: number): string {
  n = Math.round(n); const a = Math.abs(n), s = n < 0 ? '-' : '';
  const f = (x: number, d: number) => String(parseFloat(x.toFixed(d)));
  if (a >= 1e12) return s + (a >= 1e15 ? Math.round(a / 1e12).toLocaleString('en-US') : f(a / 1e12, a >= 1e13 ? 1 : 2)) + 'T';
  return a >= 1e9 ? s + f(a / 1e9, a >= 1e10 ? 1 : 2) + 'B' : a >= 1e6 ? s + f(a / 1e6, a >= 1e7 ? 1 : 2) + 'M' : a >= 1e3 ? s + f(a / 1e3, a >= 1e5 ? 0 : 1) + 'k' : String(n);
}

const AMT = /(−|-)?₹\s?(\d[\d,]*(?:\.\d+)?)\s?(lakh crore|lakh Cr|crore|lakh|Cr|L|k|K)?(?![A-Za-z])(?:\s?[–-]\s?(\d[\d,]*(?:\.\d+)?)\s?(lakh crore|lakh Cr|crore|lakh|Cr|L|k|K)?(?![A-Za-z]))?/g;

export function money(p: Pick<Pack, 'sym' | 'm'>, v: number): string {
  return (v < 0 ? '−' : '') + p.sym + fmtI(Math.abs(v) * p.m);
}

/** Convert every rupee amount and Indian number word in a string to this pack's money. */
export function loc(p: Pack, t: string): string {
  if (!t || typeof t !== 'string') return t;
  let s = t;
  const cw = ((p as any).__w ||= [['Lakshmi Aunty', 'Lakshmi'], ...p.words, ...COMMON].map(([a, b]) => [new RegExp(a, 'g'), b] as [RegExp, string]));
  for (const [a, b] of cw) s = s.replace(a, b);
  s = s.replace(AMT, (_m, neg, n1, u1, n2, u2) => {
    const one = (n: string, u?: string) => Number(n.replace(/,/g, '')) * (u ? numUnit[u] : 1);
    const v1 = one(n1, u1);
    let out = (neg ? '−' : '') + p.sym + fmtI(v1 * p.m);
    if (n2) out += '–' + p.sym + fmtI(one(n2, u2 || u1) * p.m);
    return out;
  });
  s = s.replace(/(\d[\d.,]*)\s?(lakh crore|lakh|crore)s?\b/g, (_m, n, u) => fmtI(Number(n.replace(/,/g, '')) * numUnit[u]));
  // grammar after word swaps: 'an IPL' -> 'an the Pro League', 'the IPL' -> 'the the NPFL', 'a CA' -> 'a accountant', 'north India' -> 'north the UAE'
  s = s.replace(/\b([Aa])n the\b/g, (_m, a) => (a === 'A' ? 'The' : 'the')).replace(/\b([Tt]he) the\b/g, '$1').replace(/\bFinals final\b/g, 'Finals').replace(/\ba accountant\b/g, 'an accountant').replace(/\bin north the ([A-Z]\w*)/g, 'in the north of the $1')
    .replace(/\b(grocery shop|provision store|provision shop|corner shop|corner store) stores\b/g, '$1s');
  s = s.replace(/\bcrores of\b/g, 'millions of').replace(/\blakhs of\b/g, 'hundreds of thousands of').replace(/\bcrores?\b/g, 'millions').replace(/\blakhs?\b/g, 'hundred thousand');
  return s;
}

export const INDIA_SRC = /₹|\blakhs?\b|\bcrores?\b|\bGST\b|\bSEBI\b|\bNSE\b|\bBSE\b|\bUPI\b|Diwali|Aadhaar|\bMCA\b|DPIIT|India|Hindi|Tamil|Telugu|Kannada|Marathi|Bengali|[Kk]irana|\bPAN\b|FEMA|Startup India|\bEPF\b|\bESI\b|MSME|Pvt Ltd|\bRBI\b|\bIPL\b|cricket|Bengaluru|Mumbai|Gurugram|Hyderabad|Chennai|Kolkata|\bPune\b|\bDelhi\b|Ayurved|\bCA\b|tiffin|aunty|rupee|\bINR\b|desi\b|Navratri|Dussehra|Holi\b|Ghats|samosa|\bCCPS\b|\bAIF\b|SIDBI|\bROC\b|\bTAN\b|\bDIN\b|\bCIN\b|Karnataka|Maharashtra|Tamil Nadu|Telangana|Gujarat|chai\b|Zomato|Swiggy|Paytm|PhonePe|Zepto|Blinkit|Flipkart|Zoho|Freshworks|Bharat|[Tt]ier[- ]?[23]\b|[Tt]ier (two|three)|[Vv]ernacular|Bhiwandi|\bGoa\b|Big Billion|FC-GPR|model code of conduct|angel round|Income tax survey|[Ii]ndian languages|regional languages|local languages|jugaad|rickshaw|auto-rickshaw|dhaba|\bthali\b|biryani|\bdosa\b|masala|paneer|\blassi\b|Bollywood|Hinglish|\bji\b|Reliance(?! Health)|Tata\b|Infosys|Wipro|\bTCS\b|Nykaa|\bOla\b|Byju|lockdown in India|Gandhi|Modi\b|IIT\b|IIM\b|JEE\b|NEET\b|UPSC|\bFD\b|\bbhai\b|\bdidi\b|\bkurta|\bsaree|\bghee\b|\broti\b|Sensex|Nifty|\bmandi\b|\bsabzi|D-Mart|\bpaise\b|\bnaukri|Naukri|\bshaadi|\bpuja\b|\bpooja\b|\bmithai|FSSAI|Legal Metrology|INC-20A|Shops and Establishments/;

export const INDIA_RE = new RegExp(INDIA_SRC.source);
const reCache: Record<string, RegExp> = {};
export function indiaRe(p: Pack | null): RegExp {
  if (!p || !p.keep || !p.keep.length) return INDIA_RE;
  if (reCache[p.id]) return reCache[p.id];
  let src = INDIA_SRC.source;
  for (const k of p.keep) src = src.replace('|\\b' + k + '\\b', '').replace('\\b' + k + '\\b|', '');
  return (reCache[p.id] = new RegExp(src));
}
