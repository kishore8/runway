/*
 * per-game cast, cameos and celebrations
 *
 * A part of the engine that used to be a section of core.ts. It reads the shared state from ../state.ts and calls the
 * rest of the engine through ../core.ts; core.ts imports what it needs back. Nothing here runs when the file loads.
 */
import { S, PK, QUIET } from '../state.ts';
import { loc as locP } from '../countries/base.ts';
import { CAST, INV, LOC, emit, snd, tok } from '../core.ts';

export const POOL: any = {
  s: {
    f: ['Ananya', 'Kavya', 'Divya', 'Lavanya', 'Meenakshi', 'Swathi', 'Anjali', 'Revathi'],
    m: ['Arjun', 'Karthik', 'Vignesh', 'Harish', 'Sudhir', 'Naveen', 'Pranav', 'Ashwin'],
    l: ['Nair', 'Iyer', 'Menon', 'Reddy', 'Rao', 'Pillai', 'Krishnan', 'Shetty'],
  },
  n: {
    f: ['Simran', 'Harleen', 'Ishita', 'Tanya', 'Aarushi', 'Muskan', 'Nisha', 'Riya'],
    m: ['Aman', 'Gurpreet', 'Vikrant', 'Mohit', 'Karan', 'Tarun', 'Yash', 'Shubham'],
    l: ['Sharma', 'Gill', 'Kapoor', 'Khanna', 'Singh', 'Verma', 'Chopra', 'Tandon'],
  },
  w: {
    f: ['Pooja', 'Shruti', 'Mansi', 'Aditi', 'Neha', 'Dhara', 'Kruti', 'Sakshi'],
    m: ['Rahul', 'Jay', 'Siddharth', 'Chirag', 'Nikhil', 'Hardik', 'Omkar', 'Rushabh'],
    l: ['Patel', 'Joshi', 'Desai', 'Kulkarni', 'Shah', 'Mehta', 'Deshmukh', 'Naik'],
  },
  e: {
    f: ['Tanushree', 'Rituparna', 'Sreya', 'Mitali', 'Debjani', 'Anwesha', 'Sohini', 'Ipsita'],
    m: ['Soumya', 'Arnab', 'Debashish', 'Subhajit', 'Anirban', 'Rajib', 'Sayan', 'Tuhin'],
    l: ['Das', 'Bose', 'Sen', 'Banerjee', 'Mukherjee', 'Ghosh', 'Dutta', 'Mishra'],
  },
};
export const REGION: any = {
  Bengaluru: 's',
  Chennai: 's',
  Hyderabad: 's',
  Kochi: 's',
  Coimbatore: 's',
  'Delhi NCR': 'n',
  Delhi: 'n',
  Gurugram: 'n',
  Chandigarh: 'n',
  Lucknow: 'n',
  Noida: 'n',
  Jaipur: 'n',
  Mumbai: 'w',
  Pune: 'w',
  Ahmedabad: 'w',
  Indore: 'w',
  Nagpur: 'w',
  Kolkata: 'e',
  Bhubaneswar: 'e',
};
export const hash = (s: any) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
};
function makeCast() {
  const h0 = hash(`${S.name}|${S.co}|${S.city}`),
    reg = REGION[S.city] || 's',
    keys = ['s', 'n', 'w', 'e'];
  let k = 0;
  const used: any = {};
  const pick = (g: any, id: any) => {
    const h = hash(id + h0),
      r = h % 10 < 7 ? reg : keys[(h >>> 4) % 4],
      P = POOL[r],
      P2 = PK ? P : POOL[keys[(h >>> 8) % 4]];
    /* abroad the pools are communities, so first and last names come from the same one (no "Divya Brown"); India's regional mix stays */ let f =
        P[g][(h >>> 12) % 8],
      n = 0;
    while (used[f] && n++ < 20) f = P[g][((h >>> 12) + n) % 8];
    used[f] = 1;
    let ln = P2.l[(h >>> 16) % 8],
      m = 0;
    while (used['L' + ln] && m++ < 8) ln = P2.l[((h >>> 16) + m) % 8];
    used['L' + ln] = 1;
    return `${f} ${ln}`;
  };
  return {
    priya: pick(S.cofG === 'm' || (S.cofG === 'n' && hash('cofg' + h0) % 2) ? 'm' : 'f', 'priya'),
    meera: pick('f', 'meera'),
    kabir: pick('m', 'kabir'),
    rohan: pick('m', 'rohan'),
    vikram: pick('m', 'vikram'),
    lakshmi: pick('f', 'lakshmi').split(' ')[0],
    amma: (PK ? PK.mother : { s: 'Amma', n: 'Mummy', w: 'Aai', e: 'Maa' })[reg] || (PK ? 'Mom' : 'Amma'),
    dad: (PK && PK.father ? PK.father : { s: 'Appa', n: 'Papa', w: 'Baba', e: 'Baba' })[reg] || (PK ? 'Dad' : 'Papa'),
    partner: pick(h0 % 2 ? 'f' : 'm', 'partner').split(' ')[0],
    friend: pick(h0 % 2 ? 'm' : 'f', 'friend').split(' ')[0],
    doc: 'Dr. ' + pick(h0 % 3 ? 'f' : 'm', 'doc').split(' ')[1],
    opsl: pick('f', 'opsl').split(' ')[0],
    salesl: pick('m', 'salesl').split(' ')[0],
    supl: pick(h0 % 2 ? 'm' : 'f', 'supl').split(' ')[0],
    ...(PK
      ? {
          intern: pick('f', 'intern').split(' ')[0],
          rider: pick('m', 'rider').split(' ')[0],
          hr: pick('f', 'hr').split(' ')[0],
        }
      : {}),
  };
}
export function ensureCast() {
  if (!S.name) return;
  if (!S.cast) {
    S.cast = makeCast();
    return;
  }
  if (!S.cast.vikram && S.country && S.country !== 'in') S.cast.vikram = makeCast().vikram;
  if (!S.cast.partner || !S.cast.opsl) {
    const m: any = makeCast();
    for (const k of ['partner', 'friend', 'doc', 'dad', 'opsl', 'salesl', 'supl']) if (!S.cast[k]) S.cast[k] = m[k];
  }
  if (PK && !S.cast.intern) {
    const m: any = makeCast();
    for (const k of ['intern', 'rider', 'hr']) if (!S.cast[k]) S.cast[k] = m[k];
  }
}
export const reEsc = (s: any) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** The founder you are up against, by the name the first meeting gave them. Another player's company has no invented founder. */
export const rivalFounder = (s: any): string => (s?.rival?.n && !s.rival.fr && !s.rival.real && s.rival.opening?.company === s.rival.n ? String(s.rival.opening.name || '') : '');
export function nameMap(str: any) {
  if (typeof str !== 'string' || !S.cast) return str;
  const c = S.cast;
  let o = str;
  const sw = (a: any, b: any) => {
    if (a !== b) o = o.replace(new RegExp('\\b' + reEsc(a) + '\\b', 'g'), b);
  };
  sw('Priya Nair', c.priya);
  sw('Meera Iyer', c.meera);
  const boss = rivalFounder(S) || c.kabir;
  sw('Kabir Malhotra', boss);
  sw('Rohan Bhatia', c.rohan);
  sw('Priya', c.priya.split(' ')[0]);
  sw('Meera', c.meera.split(' ')[0]);
  sw('Kabir', boss.split(' ')[0]);
  sw('Rohan', c.rohan.split(' ')[0]);
  if (c.vikram) sw('Vikram', c.vikram.split(' ')[0]);
  sw('Lakshmi Aunty', PK ? c.lakshmi : c.lakshmi + ' Aunty');
  sw('Lakshmi', c.lakshmi);
  sw('Amma', c.amma);
  /* one rival: the company in the stories is the one across the street */
  if (S.rival?.n && !S.rival.fr && !S.rival.real) sw('Jhapaak', S.rival.n);
  if (PK) {
    const nv = INV.find((x) => x.id === 'neel');
    if (nv) sw('Neelgiri Capital', nv.n);
    if (LOC()) sw('Jhapaak', LOC().rivals[0]);
  }
  return o;
}
export function deepNames(v: any, d = 0) {
  if (d > 6 || v == null) return v;
  if (typeof v === 'string') return nameMap(PK ? locP(PK, tok(v)) : tok(v));
  if (Array.isArray(v)) {
    for (let i = 0; i < v.length; i++) v[i] = deepNames(v[i], d + 1);
    return v;
  }
  if (typeof v === 'object') {
    for (const k in v) if (k !== 'who' && k !== 'id') v[k] = deepNames(v[k], d + 1);
    return v;
  }
  return v;
}
export const nameOf = (id: any) => {
  const c = S.cast;
  if (id === 'kabir' && rivalFounder(S)) return rivalFounder(S);
  return c && c[id] ? (id === 'lakshmi' && !PK ? c[id] + ' Aunty' : c[id]) : CAST[id] ? CAST[id].n : id;
};
/* Cameos: a face pops up with one line. Never touches the seeded rng, so outcomes stay identical. */
const CAMEO: any = {
  first: [
    ['lakshmi', 'First revenue! Keep the invoice. Your CA will want it.'],
    ['rider', 'Sir, the first order has gone out. The whole hub is cheering.'],
  ],
  hundred: [
    ['intern', 'Boss, 100 customers! I made a banner. It is slightly crooked.'],
    ['customer', 'Honestly? I came for the offer and stayed for the product.'],
  ],
  thousand: [
    ['journalist', 'A short piece on you is going out tomorrow. Smile for the photo.'],
    ['rohan', '1,000 customers is the number I look for. Send me your numbers.'],
    ['priya', '1,000! Remember when we could name every user?'],
  ],
  tenk: [
    ['kabir', 'Ten thousand customers. Fine. I noticed. Do not let it go to your head.'],
    ['meera', 'You are no longer a hobby. Time to think about your next round.'],
    ['journalist', 'Founder, can I get a quote for our Startup Spotlight issue?'],
  ],
  lakh: [
    ['rohan', 'A lakh customers. My partners are asking about you.'],
    ['kabir', 'I never thought I would say this, but well played.'],
  ],
  hire: [
    ['hr', 'Welcome email sent. The new joiner has already asked about the Wi-Fi password.'],
    ['intern', 'New teammate! I will show them where the good chai is.'],
  ],
  build: [
    ['rider', 'New building! The street looks different already.'],
    ['lakshmi', 'Another asset on the books. Depreciation, beta. Remember depreciation.'],
  ],
  raise: [
    ['meera', 'Congratulations on the round. Now do not burn it all on desks.'],
    ['rohan', 'The cheque has cleared. Make me look smart.'],
  ],
  crisis: [
    ['priya', 'Breathe. We have been through worse. What do you need first?'],
    ['lakshmi', 'Stay calm, keep records, call me before you reply to anyone.'],
  ],
  city: [
    ['journalist', 'A new city! The local paper wants to know your story.'],
    ['rider', 'Riders here are already asking when we start.'],
  ],
  profit: [
    ['lakshmi', 'A profitable month! Do you know how rare that is? Frame the statement.'],
    ['meera', 'Profit is the best answer to every investor question.'],
  ],
  group: [
    ['rohan', 'A group of companies. That is how the big ones are built.'],
    ['meera', 'Diversify, but do not lose focus on the core.'],
    ['lakshmi', 'More companies, more compliance. I will handle the paperwork.'],
  ],
  album: [['lakshmi', 'That one goes in the company album.']],
};
const FACES = [
  'you',
  'vikram',
  'priya',
  'amma',
  'lakshmi',
  'meera',
  'kabir',
  'rohan',
  'rider',
  'intern',
  'journalist',
  'customer',
  'hr',
];
export function cameo(k: any, force?: any) {
  if (S.phase === 'intro' || QUIET) return;
  let L = CAMEO[k];
  if (!L) return;
  if (S.flags.priya === 'declined' || !S.flags.priya) L = L.filter((x: any) => x[0] !== 'priya');
  if (!L.length) return;
  if (!force && S.cmAt != null && S.mi - S.cmAt < 1 && S.clock - (S.cmClk || 0) < 60) return;
  S.cmN = (S.cmN || 0) + 1;
  const p = L[hash(k + S.cmN + (S.name || '')) % L.length],
    who = p[0];
  S.cmAt = S.mi;
  S.cmClk = S.clock;
  emit({ t: 'cameo', who, name: nameOf(who), line: nameMap(p[1]), k });
}
export const MS: any[] = [
  [1, 'first', 'Your first customer!'],
  [100, 'hundred', '100 customers!'],
  [1000, 'thousand', '1,000 customers!'],
  [10000, 'tenk', '10,000 customers!'],
  [100000, 'lakh', '1 lakh customers!'],
  [1000000, 'lakh', '10 lakh customers!'],
];
/**
 * A loss has its moment too. Wins took over the screen (a banner, the camera on the office, a show in the sky); a
 * co-founder walking out was one line in the log. This is the same stage with the lights down: the banner and the
 * camera, no show, the other sound. `loss` tells the screen which it is.
 */
export function mourn(k: 'left', title: string, sub: string) {
  emit({ t: 'celebrate', k, title, sub: sub || '', loss: 1 });
  snd('bad');
}
/** Months somebody has to have been here for their leaving to stop the room. A co-founder's always does. */
export const MOURN_AFTER = 12;
export function celebrate(k: any, title: any, sub: any, cm?: any) {
  emit({ t: 'celebrate', k, title, sub: sub || '' });
  if (cm) cameo(cm, true);
  snd('win');
}
