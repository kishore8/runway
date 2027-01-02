/*
 * Runway: browser client.
 * Renders the 3D world and the UI from the state the server sends, and sends player actions back.
 * The browser never decides outcomes: between server syncs it only predicts the passage of time
 * (money ticking up, buildings finishing) using the engine's no-randomness "predict" mode.
 */
import { founderMood, syncPortrait } from './character';
import { crowd, traffic, frameCost } from './crowds';
import { towerFloors } from './tower-floors';
import { turfBattle, turfMap, turfStrip, turfVote } from './turf-screens';
import { marketPage, marketStrip } from './market-screen';
import { newMoveId } from './move-id';
import { roomOf, fortnightRoom } from './rooms';
import { workplaceOf, stepToWork } from './workplace';
import { fortnightPage, fortnightStrip } from './fortnight-screen';
import { storeLive } from './store-screen';
import { peopleAt, peopleHere } from './people-here';
import { chargeHere, headJob } from './in-charge-here';
import { leadershipTable } from './leadership-screen';
import { biddingRoom, roomKey } from './bidding-room';
import { priceBook } from './roadshow-screen';
import { cast as castFigures, castKey, look, TAGS, TAGS_LOW } from './named-figures';
import { peopleIn as namedIn, staffIn, whoWhere } from '../engine/who-where';
import { aimHere, aimLine } from './aim-here';
import { bigHere, bigLine } from './big-here';
import { betweenHere } from './between-here';
import { rivalFileHere } from './rival-file-here';
import { priorityHere } from './priority-here';
import { facts as milestoneFacts, scene as milestoneScene, tune, type Note } from './milestone-score';
import { customersHere, troubleHere } from './customers-here';
import { didAt, fortnightDone, fortnightHere, homeOf as fnHomeOf, waiting, workAt } from './fortnight-here';
import { raceRoad, streetLine, streetSays } from './race-screen';
import { becomeChoice, becomeLine, becomePage } from './become-screens';
import { CLEAR, landmarkMesh, spotAt, type Spot } from './landmarks';
import { cityMap } from './city-map';
import { VIEW, hasMap, layout, standBack, town } from './city-geo';
import { arrangeLane, driveLane, platformStep } from './street-traffic.ts';
import { campusKeys } from './campus-keys.ts';
import { originalRival, validRivalChoice } from '../engine/systems/first-rival.ts';
import { facility, siteName } from './facilities';
import { LINE, PITCH, plotAt, ringEdge } from '../engine/campus-grid';
import { ASPHALT, aside, streets } from './streets';
import { moralePage } from './morale-screen';
import * as En from './energy-screen';
import { returned, seen } from './visits';
import { markSVG } from '../brand-mark';
import { buildingIcon, mix } from './building-icon';
import { locateDist } from './locate-zoom';
import * as Campus from '@/lib/engine/campus';
import { airReadiness } from '@/lib/engine/on-air';
import { workProgress, deliveryPace, districtRain, shower, stepRain, wetBoulevard } from './district-motion';
import { expressionArt } from './cast-motion';
import { commonSpaces, planting, projects } from './plazas';
import { emptyPlaces, wrapped } from './trade-ground';
import { busy as busyFronts, peopleIn, strangers } from './busy-campus';
import { pose as shotPose, shotOf, type Shot } from './milestone-shot';
import { mood, music } from './music';
import { senderOf } from './sender';
import { roomWindows } from './window-rooms';
import { lightFor, fadeLight } from './daylight';
import { deskFrame } from './desk-frame';
import { cityArt } from './city-art';
import { backWall, sideWall } from './back-wall';
import { GLOSS, GLOSS_RE, termFor, termByKey } from './glossary';
import { arrivePose, ARRIVE_SECONDS } from './arrive';
import * as THREE_ from 'three';
import { RoundedBoxGeometry as RoundedBoxGeometry_ } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment as RoomEnvironment_ } from 'three/addons/environments/RoomEnvironment.js';
/* globals this page sets or reads on window (dev hooks, error reporting, payments, older Safari audio) */
declare global {
  interface Window {
    __money?: any;
    __W?: any;
    __rw?: any;
    __runwayErr?: any;
    Razorpay?: any;
    webkitAudioContext?: any;
  }
}
/* the 3D city is handled loosely typed: three.js's own typings vary from version to version */
const THREE: any = THREE_,
  RoundedBoxGeometry: any = RoundedBoxGeometry_,
  RoomEnvironment: any = RoomEnvironment_;
import * as E from '@/lib/engine/core';
import * as Turf from '@/lib/engine/turf';
import { room, partnerColor, partnerLook, officeDirection } from './partner-room';
import { milestoneSeal, witness } from './milestone-seal';
import { bake } from './bake';
import { runwayLabel, THIN_LABEL, THIN_SHORT } from '@/lib/engine/runway-label';
import { brief, partner, connection, teamReference } from '@/lib/engine/partners';
import { withHistory } from '@/lib/game/history';
import * as RDm from '@/lib/engine/daily-run';
import { careerMap, homeOf } from '@/lib/engine/career';
import { AREAS as SK_AREAS } from '@/lib/engine/skills';
import { ORIGIN_KEYS, originFor } from '@/lib/engine/origins';
import { initAds, adsOn, rewarded, interstitial } from '@/lib/client/ads';
import { money as packMoney } from '@/lib/engine/countries/base';
import { INDIA_ONLY_STARTS, ABROAD_EXPANSION, META, startingMarket } from '@/lib/engine/countries/meta';
import * as FNL from './funnel';
import { openingGoal } from './opening-hud';

const {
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
  TAXR,
  DISC,
  VERD,
  cast,
  nm: castText,
  castName,
  castRole,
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
  payroll,
  hireCost,
  bdesc,
  rdesc,
  bizInfo,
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
  busy: busyB,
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
  str,
  CUR_Y,
  CUR_M,
  INV,
  INVD,
  invN,
  LEADS,
  INVTYPE,
  econ,
  lev,
  cacV,
  burnMult,
  cityOf,
  parcelOf,
  plotOpen,
  parcels,
  landOwned,
  landCost,
  landRing,
  ringOf,
  PLOT,
  GW,
  HQI,
  CEN,
  blockKind,
  goalInfo,
  groupInfo,
  empireInfo,
} = E;
const busy = busyB;
const { locText: LT, countryInfo, setCountry, COUNTRY_LIST } = E;
let CTY = 'in';
try {
  CTY = startingMarket(localStorage.getItem('runway_country'));
} catch (e) {}
const introS = () => {
  setCountry(CTY);
  return { ...E.introState(), country: CTY };
};
const CT0 = () => CITIES[0];
const ENDN = {
  ipo: 'Listed',
  acq: 'Acquired',
  leader: 'Category leader',
  retire: 'Handed over',
  broke: 'Ran out of cash',
  burnout: 'Burned out',
  abandoned: 'Restarted',
  ousted: 'Ousted by the board',
};
const $ = (s: any) => document.querySelector(s);
const rnd = (n: any) => Math.floor(Math.random() * n);

/* The start screen hands a launch to this tab once, across sign-in if needed. */
const HOME_KEY = 'runway-home-setup';
/* Once read, the start details leave the address. The game reloads itself after each new release, and a reload kept
   /play?start=quit in the address bar, which looked like being sent somewhere. Anything else in the address stays. */
function tidyAddress() {
  try {
    const q = new URLSearchParams(location.search),
      ks = ['start', 'launch', 'founder', 'company', 'city', 'sector'];
    if (!ks.some((k) => q.has(k))) return;
    ks.forEach((k) => q.delete(k));
    const rest = q.toString();
    history.replaceState(history.state, '', location.pathname + (rest ? '?' + rest : '') + location.hash);
  } catch {}
}
/* /play?intro=1 keeps the in-game set-up (for testing); everyone else sets up a company on the home page */
const KEEP_INTRO = (() => {
  try {
    return /[?&]intro=1\b/.test(location.search);
  } catch {
    return false;
  }
})();
const HOME_SETUP = (() => {
  const none = {
    start: '',
    founder: '',
    company: '',
    city: '',
    sector: '',
    launch: false,
    again: false,
    retry: false,
    expectedCompany: null as string | null,
  };
  try {
    const q = new URLSearchParams(location.search);
    tidyAddress();
    let saved: any = null;
    try {
      saved = JSON.parse(sessionStorage.getItem(HOME_KEY) || 'null');
      sessionStorage.removeItem(HOME_KEY);
      if (saved) sessionStorage.removeItem('rw-start-draft');
    } catch {}
    const fromAddress = {
      start: q.get('start') || '',
      founder: q.get('founder') || '',
      company: q.get('company') || '',
      city: q.get('city') || '',
      sector: q.get('sector') || '',
      launch: q.get('launch') === '1',
      expectedCompany: null,
      again: false,
      retry: false,
    };
    if (fromAddress.launch) return fromAddress;
    const text = (v: any, n: number) => (typeof v === 'string' ? v.slice(0, n) : '');
    if (
      saved &&
      typeof saved === 'object' &&
      Date.now() - (+saved.at || 0) < 30 * 60e3 &&
      text(saved.founder, 20).trim() &&
      text(saved.company, 24).trim()
    )
      return {
        start: text(saved.start, 12),
        founder: text(saved.founder, 20),
        company: text(saved.company, 24),
        city: text(saved.city, 24),
        sector: text(saved.sector, 16),
        launch: true,
        again: saved.again === true,
        retry: saved.retry === true,
        expectedCompany:
          saved.again === true && typeof saved.expectedCompany === 'string' ? saved.expectedCompany : null,
      };
    return fromAddress;
  } catch {
    return none;
  }
})();
let lastAuto = 0,
  lastExp = 0,
  S: any = null,
  LM: any = null,
  MV: any = null,
  sel = SECTORS.some((x: any) => x.id === HOME_SETUP.sector && !x.hidden) ? HOME_SETUP.sector : 'qcom',
  toastT: any = 0,
  inflight = false,
  aiAvailable = false,
  aiPausedUntil = 0,
  HOF: any = [],
  skew = 0;
let LGS: any = null,
  LGTAB = 'week',
  LGOPEN = 0,
  LGLEAVE: any = null;
let DLM: any = null,
  DLMBUSY = false,
  RETRY = false;
let PAYING = false,
  LEDF = 'all',
  LEDN = 60;
const PHONE = () => typeof innerWidth !== 'undefined' && innerWidth < 641,
  LEDP = () => (PHONE() ? 12 : 60);
let FINTAB = 'dash',
  VC: any = null,
  ME: any = null,
  NEWS: any = [],
  CFG: any = {},
  LEAGUE: any = null,
  months = 0,
  SEASON: any = null,
  rewardShown = false;
const vcity = () => (S && S.cities && S.cities.includes(VC) ? VC : S.city);
const vci = () => Math.max(0, (S.cities || []).indexOf(vcity()));
const isBranch = () => S.phase === 'hq' && vcity() !== S.city;
const stageName = (l: number) => (S.sector === 'qcom' ? Campus.stages[l - 1] : siteName(S.sector, l));
/* A building keeps one name, the one advice uses ("upgrade a Dark Store"). What it has grown into is said beside it. */
const bn = (b: any) => (b.t === 'hq' && b.i >= PLOT ? 'Branch office' : bname(b.t));
const grownInto = (b: any) => {
  const n = b && b.t === 'farm' && b.lvl ? stageName(b.lvl) : '';
  return n && n.toLowerCase() !== String(bname(b.t)).toLowerCase() ? n : '';
};
const wcLeft = () => (ME && ME.wallet ? ME.wallet.wildcards.left : 0);
const GEO = {
  Bengaluru: [12.97, 77.59],
  Mumbai: [19.08, 72.88],
  'Delhi NCR': [28.61, 77.21],
  Hyderabad: [17.39, 78.49],
  Pune: [18.52, 73.86],
  Chennai: [13.08, 80.27],
  Kolkata: [22.57, 88.36],
  Ahmedabad: [23.02, 72.57],
  Jaipur: [26.91, 75.79],
  Lucknow: [26.85, 80.95],
  Kochi: [9.93, 76.27],
  Indore: [22.72, 75.86],
  Chandigarh: [30.73, 76.78],
  Coimbatore: [11.02, 76.96],
  Bhubaneswar: [20.3, 85.82],
  Nagpur: [21.15, 79.09],
};
const LEFTL = ['Ahmedabad', 'Mumbai', 'Bengaluru', 'Kochi'];
const SKIN = {
  classic: { sky: 0xbfe3ff, ground: 0x5cae47, plat: 0xcfc6b0, t1: 0x6cc24a, t2: 0x62b847 },
  monsoon: { sky: 0x9fb1bf, ground: 0x3f7d3a, plat: 0x8f979c, t1: 0x4f9a45, t2: 0x47903e, rain: 1 },
  heritage: { sky: 0xf3dcb8, ground: 0x9fae5a, plat: 0xe2c08f, t1: 0xd8b884, t2: 0xcfae7a },
  diwali: { sky: 0x2a2350, ground: 0x3f7d3a, plat: 0xcfc6b0, t1: 0x5fae45, t2: 0x56a33f, night: 1, lights: 1 },
  neon: { sky: 0x141a30, ground: 0x1c2433, plat: 0x2c3550, t1: 0x2b3a5c, t2: 0x314266, night: 1, lights: 2 },
};
let lastToast = '',
  lastToastAt = 0;
const toast = (m: any) => {
  const t = $('#toast');
  if (!t) return;
  /* never show an empty bar: a blank or translated-away message is dropped */ {
    const s0 = typeof m === 'string' && S && countryInfo(S).id !== 'in' ? LT(m) : m;
    if (s0 == null || !String(s0).trim()) return;
  }
  if (m === lastToast && Date.now() - lastToastAt < 5000) return;
  lastToast = m;
  lastToastAt = Date.now();
  t.textContent = typeof m === 'string' && S && countryInfo(S).id !== 'in' ? LT(m) : m;
  t.classList.add('on');
  clearTimeout(toastT);
  toastT = setTimeout(() => t.classList.remove('on'), 2800);
};
/* news that nobody is waiting for: it lets the result of a decision finish first, instead of sitting on top of it */
const quietToast = (m: any) => {
  const left = (typeof NOTEUNTIL === 'number' ? NOTEUNTIL : 0) - Date.now();
  if (left > 0) setTimeout(() => toast(m), Math.min(left, 7000) + 300);
  else toast(m);
};
const now = () => Date.now() + skew;

/* ---------- 3D world (three.js) ---------- */
/* plots stand in blocks of four with a street round each; SP is from one line of the grid to the next (campus-grid.ts) */
const SP = LINE,
  OFS = ((GW - 10) / 2) * SP,
  VIEWD0 = (24 + OFS * 1.15) * 1.3,
  VIEWP0 = 0.83,
  tilePos = (i: any) => {
    const l = ((i % PLOT) + PLOT) % PLOT;
    return [plotAt(l % GW, GW), plotAt(Math.floor(l / GW), GW)];
  };
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const LOWQ = matchMedia('(max-width: 700px)').matches;
/* the camera frames the land you own plus the next ring you can buy, so a new campus starts close and the view pulls back as you expand */
/* on a desktop the camera starts close on what is built and only goes as wide as that once the buildings fill
 the land (lib/client/desk-frame.ts) */
const landWide = () => {
  const city = S.cities[vci()],
    ring = city ? landRing(city) : 2;
  const aspect = Math.max(0.3, ((W.width || innerWidth) - 2 * Math.abs(W.vo || 0)) / (W.height || innerHeight));
  // Leave the outside boulevard in frame on phones, tighten the first desktop campus.
  const density = innerWidth > 900 && ring <= 3 ? 0.87 : 1;
  return { wide: Math.min(160, (ring + 2) * SP * Math.max(3.62, 4.08 / aspect) * density), aspect };
};
const viewD = () => {
  try {
    if (S.phase === 'garage') return innerWidth < 760 ? 19 : 14;
    const { wide, aspect } = landWide();
    /* on a phone, fit what is built into the strip of scene the bars and panels leave clear */
    if (innerWidth <= 760) {
      const g = builtBox(),
        half = (Math.max(g.w, g.d) * 1.2 * 0.56 + g.h * 0.83) / 2,
        strip = Math.max(0.24, (W.visH || innerHeight * 0.45) / (W.height || innerHeight));
      return Math.min(160, Math.max(15, Math.max((half * 0.95) / strip, (Math.max(g.w, g.d) * 0.62) / aspect) / 0.344));
    }
    return deskFrame(builtBox(), wide, aspect, SP).dist;
  } catch {
    return VIEWD0;
  }
};
/* the block your buildings stand on in the city on screen, and how tall it is */
const builtBox = () => {
  const list = (S.b || []).filter((b: any) => cityOf(b.i) === vcity());
  if (!list.length) return { x: 0, z: 0, w: SP * 2, d: SP * 2, h: 2 };
  const at = list.map((b: any) => tilePos(b.i)),
    xs = at.map((p: any) => p[0]),
    zs = at.map((p: any) => p[1]),
    lo = (a: any) => Math.min(...a) - SP / 2,
    hi = (a: any) => Math.max(...a) + SP / 2;
  return {
    x: (lo(xs) + hi(xs)) / 2,
    z: (lo(zs) + hi(zs)) / 2,
    w: hi(xs) - lo(xs),
    d: hi(zs) - lo(zs),
    h: Math.min(14, Math.max(...list.map((b: any) => bh(b)))),
  };
};
/* where the camera rests: on a phone the middle of what stands on the land; on a desktop the same while the campus
 is young, sliding to the middle of the land as the buildings fill it */
const homeView = (): any => {
  if (S?.phase !== 'hq') return { x: 0, z: 0 };
  try {
    if (innerWidth > 760) {
      const { wide, aspect } = landWide(),
        g = builtBox(),
        { k } = deskFrame(g, wide, aspect, SP);
      return { x: g.x * k, y: g.h * 0.3 * k, z: g.z * k };
    }
    const g = builtBox();
    return { x: g.x, y: g.h * 0.42, z: g.z };
  } catch (e) {
    return { x: 0, z: 0 };
  }
};
/* a lower angle shows fronts and people instead of roofs; it rises as the campus fills (a little higher on a desktop,
 where the screen is wide and short) */
const viewP = () =>
  S?.phase !== 'hq' ? VIEWP0 : Math.min(VIEWP0, (innerWidth <= 760 ? 0.56 : 0.62) + (S.b || []).length * 0.012);
let lightMode = 1;
try {
  const stored = localStorage.getItem('runway-light');
  if (stored && ['0', '1', '2'].includes(stored)) lightMode = Number(stored);
} catch {}
const XG = Array.from({ length: GW + 1 }, (_, k) => (k - GW / 2) * SP),
  ZG = XG;
const LMPOS = { x: -25, z: -32 };
/* No landmark buildings around the campus: filings live in the Playbook, investors in the raise panel, new cities in the company panel. */
const LANDS: any = {};
const ROLECOL = {
  founder: 0xffc928,
  eng: 0x4f8ff7,
  rep: 0xff9f1a,
  mkt: 0xff7ac0,
  sup: 0x3fbf8f,
  law: 0x34495e,
  cfo: 0x1abc9c,
  pm: 0x8a6cf0,
  des: 0xf0629a,
  ops: 0xc28a4a,
  hr: 0xe8a23a,
  fin: 0x2fb5c9,
  sec: 0x2c3e50,
};
let W: any = { on: false };
const C3 = (c: any) => new THREE.Color(c);
const MC: any = {};
/* Shared physically-based materials. Pass `o` to get a private copy (for tiles and animated parts). */
const mat = (c: any, o?: any) => {
  if (o) return new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.85, metalness: 0 }, o));
  const k = c && c.isColor ? '#' + c.getHexString() : String(c);
  return MC[k] || (MC[k] = new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, metalness: 0 }));
};
/* Remove an object and free its GPU memory. Cached materials (mat's MC) and cached textures (W.tex)
 are shared, so they stay; everything else made for this object (geometries, one-off materials,
 label canvases) is disposed, or it stays in GPU memory for the rest of the session. */
function drop(parent: any, o: any) {
  if (!o) return;
  parent.remove(o);
  if (!o.traverse) return;
  try {
    const keepM = new Set(Object.values(MC)),
      keepT = new Set(Object.values(W.tex || {}));
    keepT.forEach((v: any) => {
      if (v && v.isMaterial) keepM.add(v);
    });
    o.traverse((n: any) => {
      if (n.isInstancedMesh) n.dispose();
      if (n.geometry) n.geometry.dispose();
      const ms = n.material ? (Array.isArray(n.material) ? n.material : [n.material]) : [];
      ms.forEach((m: any) => {
        if (!m || keepM.has(m)) return;
        ['map', 'emissiveMap'].forEach((k) => {
          const t = m[k];
          if (t && !keepT.has(t)) t.dispose();
        });
        m.dispose();
      });
    });
  } catch (e) {}
}
function meshAt(geo: any, m: any, x = 0, y = 0, z = 0, cast = true) {
  const o = new THREE.Mesh(geo, m);
  o.position.set(x, y, z);
  o.castShadow = cast;
  o.receiveShadow = true;
  return o;
}
function box(w: any, h: any, d: any, c: any, x = 0, y = 0, z = 0, cast = true) {
  return meshAt(new THREE.BoxGeometry(w, h, d), c && (c.isMaterial || Array.isArray(c)) ? c : mat(c), x, y, z, cast);
}
function rbox(w: any, h: any, d: any, c: any, x = 0, y = 0, z = 0, r = 0.08) {
  return meshAt(
    new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2 - 0.01, h / 2 - 0.01, d / 2 - 0.01)),
    c && c.isMaterial ? c : mat(c),
    x,
    y,
    z,
    true,
  );
}
function cyl(rt: any, rb: any, h: any, c: any, x = 0, y = 0, z = 0, seg = 14) {
  return meshAt(new THREE.CylinderGeometry(rt, rb, h, seg), c && c.isMaterial ? c : mat(c), x, y, z, true);
}
function ctex(w: any, h: any, draw: any) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
function rr(x: any, a: any, b: any, w: any, h: any, r: any) {
  x.beginPath();
  x.moveTo(a + r, b);
  x.arcTo(a + w, b, a + w, b + h, r);
  x.arcTo(a + w, b + h, a, b + h, r);
  x.arcTo(a, b + h, a, b, r);
  x.arcTo(a, b, a + w, b, r);
  x.closePath();
}
function label(text: any, bg = '#1f2a1c', fg = '#ffffff', hgt = 0.55) {
  const s = String(text).slice(0, 30);
  const t = ctex(512, 128, (x: any) => {
    x.fillStyle = 'rgba(0,0,0,.25)';
    rr(x, 12, 16, 492, 108, 44);
    x.fill();
    x.fillStyle = bg;
    rr(x, 8, 8, 496, 108, 44);
    x.fill();
    x.fillStyle = fg;
    x.font = '54px "Atkinson Hyperlegible Next",Impact,sans-serif';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillText(s, 256, 64, 470);
  });
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true }));
  sp.scale.set(hgt * 4, hgt, 1);
  sp.renderOrder = 10;
  return sp;
}
function glyphTex(g: any, col: any) {
  const k = g + col;
  if (W.tex[k]) return W.tex[k];
  return (W.tex[k] = ctex(128, 128, (x: any) => {
    x.fillStyle = 'rgba(0,0,0,.25)';
    x.beginPath();
    x.arc(66, 68, 56, 0, Math.PI * 2);
    x.fill();
    x.fillStyle = '#fff';
    x.beginPath();
    x.arc(64, 64, 56, 0, Math.PI * 2);
    x.fill();
    x.lineWidth = 7;
    x.strokeStyle = col;
    x.stroke();
    x.fillStyle = col;
    x.font = `${g.length > 2 ? 38 : 60}px "Atkinson Hyperlegible Next",Impact,sans-serif`;
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillText(g, 64, 68);
  }));
}
function markTex() {
  return (
    W.tex.mark ||
    (W.tex.mark = ctex(128, 128, (x: any) => {
      x.fillStyle = '#ffc928';
      x.beginPath();
      x.arc(64, 64, 58, 0, Math.PI * 2);
      x.fill();
      x.strokeStyle = '#3b2600';
      x.lineWidth = 6;
      x.stroke();
      x.fillStyle = '#3b2600';
      x.font = '84px "Atkinson Hyperlegible Next",Impact,sans-serif';
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      x.fillText('!', 64, 70);
    }))
  );
}
/* ---- procedural textures ---- */
function noiseTex(base: any, spots: any, n = 2400, size = 256, rep = 1) {
  const t = ctex(size, size, (x: any) => {
    x.fillStyle = base;
    x.fillRect(0, 0, size, size);
    for (let i = 0; i < n; i++) {
      x.fillStyle = spots[i % spots.length];
      x.globalAlpha = 0.25 + Math.random() * 0.35;
      const r = Math.random() * 2.2 + 0.6;
      x.fillRect(Math.random() * size, Math.random() * size, r, r);
    }
    x.globalAlpha = 1;
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rep, rep);
  return t;
}
function winTex(cols: any, rows: any, lit: any, frame: any) {
  const k = `w${cols}x${rows}${lit ? 'L' : ''}${frame}`;
  if (W.tex[k]) return W.tex[k];
  return (W.tex[k] = ctex(cols * 32, rows * 32, (x: any) => {
    x.fillStyle = lit ? '#000' : frame;
    x.fillRect(0, 0, cols * 32, rows * 32);
    let s = cols * 7 + rows * 13;
    const rnd2 = () => (s = (s * 9301 + 49297) % 233280) / 233280;
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols; c++) {
        const on = rnd2() < 0.62;
        if (lit) {
          x.fillStyle = on ? (rnd2() < 0.2 ? '#ffe9b0' : '#ffcf6a') : '#000';
        } else {
          const g = x.createLinearGradient(0, r * 32 + 5, 0, r * 32 + 27);
          g.addColorStop(0, '#bcd9ee');
          g.addColorStop(1, '#5d7f9c');
          x.fillStyle = g;
        }
        x.fillRect(c * 32 + 5, r * 32 + 5, 22, 22);
      }
  }));
}
/* A facade material: windows on the sides, a plain roof on top, glowing windows at night. */
function facade(cols: any, rows: any, frame = '#e9e2d4', roof = 0xb9b3a8) {
  const k = `fac${cols}x${rows}${frame}${roof}`;
  if (W.tex[k]) return W.tex[k];
  const side = new THREE.MeshStandardMaterial({
    map: winTex(cols, rows, false, frame),
    emissiveMap: winTex(cols, rows, true, frame),
    emissive: 0xffffff,
    emissiveIntensity: 0,
    roughness: 0.6,
    metalness: 0.05,
  });
  /* a small room behind every lit window (lib/client/window-rooms.ts) */
  side.userData.room = new THREE.Vector2(cols, rows);
  side.onBeforeCompile = roomWindows;
  W.winMats.push(side);
  const top = mat(roof);
  return (W.tex[k] = [side, side, top, top, side, side]);
}
const tint = (c: any, k: any) => '#' + C3(c).lerp(C3(0xffffff), k).getHexString();
/* the main HQ keeps growing with its tower: every floor shows, and very tall ones slow down so they stay in view */
const towerH = (b: any) => {
  const n = b.i < PLOT ? S.tower?.f?.length || 0 : 0;
  return n <= 12 ? n * 0.5 : 6 + (n - 12) * 0.16;
};
/* a glowing material shared by every tower floor; cached in W.tex so a rebuilt HQ reuses it and drop() keeps it */
const floorGlow = (c: number) =>
  W.tex['fg' + c] || (W.tex['fg' + c] = mat(c, { emissive: c, emissiveIntensity: 0.45, roughness: 0.4 }));
/* the builders are still on the last floor, so the next one cannot start */
const towerBusy = () => (S.tower?.f?.length ? (S.tower.at || 0) > (S.mi || 0) : false);
const bh = (b: any) =>
  b.t === 'hq' ? 1.6 + b.lvl * 0.75 + towerH(b) : b.t === 'mkt' ? 1.2 + b.lvl * 0.5 : 0.8 + b.lvl * 0.32;
function waterTank(g: any, x: any, y: any, z: any) {
  g.add(cyl(0.17, 0.17, 0.32, 0x222428, x, y + 0.16, z, 12));
  g.add(cyl(0.12, 0.17, 0.07, 0x222428, x, y + 0.36, z, 12));
}
function acUnit(g: any, x: any, y: any, z: any) {
  g.add(box(0.28, 0.18, 0.2, 0xdfe3e6, x, y + 0.09, z));
  g.add(cyl(0.06, 0.06, 0.02, 0x667, x, y + 0.09, z + 0.11, 10).rotateX(Math.PI / 2));
}
/* Flags, drawn in a 0.5 x 0.33 area. r(x0,y0,w,h,colour,layer): x0,y0 from the top-left corner. */
function flagParts(f: any, c: any) {
  const W = 0.5,
    H = 0.33,
    r = (x0: any, y0: any, w: any, h: any, col: any, l = 0) =>
      f.add(box(w, h, 0.015, col, x0 + w / 2, 0.055 - (y0 + h / 2), l * 0.004, false));
  if (c === 'us') {
    for (let k = 0; k < 7; k++) r(0, (k * H) / 7, W, H / 7, k % 2 ? 0xffffff : 0xb22234);
    r(0, 0, 0.22, (H * 4) / 7, 0x3c3b6e, 1);
  } else if (c === 'uk') {
    r(0, 0, W, H, 0x012169);
    const d = Math.atan2(H, W),
      L = Math.hypot(W, H);
    [d, -d].forEach((a) => {
      const m = box(L, 0.05, 0.015, 0xffffff, W / 2, 0.055 - H / 2, 0.004, false);
      m.rotation.z = a;
      f.add(m);
      const m2 = box(L, 0.018, 0.015, 0xc8102e, W / 2, 0.055 - H / 2, 0.006, false);
      m2.rotation.z = a;
      f.add(m2);
    });
    r(0, H / 2 - 0.04, W, 0.08, 0xffffff, 2);
    r(W / 2 - 0.04, 0, 0.08, H, 0xffffff, 2);
    r(0, H / 2 - 0.024, W, 0.048, 0xc8102e, 3);
    r(W / 2 - 0.024, 0, 0.048, H, 0xc8102e, 3);
  } else if (c === 'sg') {
    r(0, 0, W, H / 2, 0xef3340);
    r(0, H / 2, W, H / 2, 0xffffff);
    f.add(cyl(0.045, 0.045, 0.02, 0xffffff, 0.1, 0.055 - H / 4, 0.008, 14).rotateX(Math.PI / 2));
    f.add(cyl(0.04, 0.04, 0.02, 0xef3340, 0.115, 0.055 - H / 4, 0.012, 14).rotateX(Math.PI / 2));
  } else if (c === 'ae') {
    r(0.125, 0, W - 0.125, H / 3, 0x00732f);
    r(0.125, H / 3, W - 0.125, H / 3, 0xffffff);
    r(0.125, (2 * H) / 3, W - 0.125, H / 3, 0x000000);
    r(0, 0, 0.125, H, 0xff0000);
  } else if (c === 'ng') {
    r(0, 0, W / 3, H, 0x008751);
    r(W / 3, 0, W / 3, H, 0xffffff);
    r((2 * W) / 3, 0, W / 3, H, 0x008751);
  } else {
    [0xff9933, 0xffffff, 0x138808].forEach((col, k) => r(0, k * 0.11, W, 0.11, col));
    f.add(cyl(0.03, 0.03, 0.02, 0x0a3d91, 0.25, -0.11, 0.012, 10).rotateX(Math.PI / 2));
  }
}
function flag(g: any, x: any, y: any, z: any) {
  g.add(cyl(0.025, 0.025, 1.1, 0x7a6a55, x, y + 0.55, z, 6));
  const f = new THREE.Group();
  flagParts(f, CC());
  f.position.set(x, y + 1.05, z);
  f.userData.flag = 1;
  g.add(f);
}
function awning(col: any) {
  const k = 'awn' + col;
  return (
    W.tex[k] ||
    (W.tex[k] = new THREE.MeshStandardMaterial({
      map: ctex(64, 32, (x: any) => {
        for (let i = 0; i < 8; i++) {
          x.fillStyle = i % 2 ? '#fff7e6' : col;
          x.fillRect(i * 8, 0, 8, 32);
        }
      }),
      roughness: 0.9,
    }))
  );
}
function signTex(text: any, bg: any, fg: any) {
  const k = 'sg' + text + bg;
  return (
    W.tex[k] ||
    (W.tex[k] = ctex(256, 96, (x: any) => {
      x.fillStyle = bg;
      rr(x, 0, 0, 256, 96, 14);
      x.fill();
      x.fillStyle = fg;
      x.font = '58px "Atkinson Hyperlegible Next",Impact,sans-serif';
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      x.fillText(text, 128, 52, 236);
    }))
  );
}
function signBoard(text: any, bg: any, fg: any, w: any, h: any) {
  const m = new THREE.MeshStandardMaterial({
    map: signTex(text, bg, fg),
    emissive: 0xffffff,
    emissiveMap: signTex(text, bg, fg),
    emissiveIntensity: 0.25,
    roughness: 0.5,
  });
  W.signMats.push(m);
  return meshAt(new THREE.PlaneGeometry(w, h), m, 0, 0, 0, false);
}
function scaffold(g: any, w: any, h: any) {
  const y = new THREE.Group(),
    c = 0xe0a526;
  for (let i = 0; i <= 3; i++) {
    const x = -w / 2 + (i * w) / 3;
    [-w / 2, w / 2].forEach((z) => y.add(box(0.05, h, 0.05, c, x, h / 2, z)));
  }
  for (let k = 1; k <= Math.ceil(h / 0.5); k++) {
    [-w / 2, w / 2].forEach((z) => y.add(box(w, 0.04, 0.04, c, 0, k * 0.5, z, false)));
    y.add(box(0.04, 0.04, w, c, -w / 2, k * 0.5, 0, false));
    y.add(box(0.04, 0.04, w, c, w / 2, k * 0.5, 0, false));
  }
  g.add(y);
}
/* Scaffolding round a building that is being extended: poles, rails and boards from the ground up, in one batch, so how
   much of it stands is only how many are drawn. */
function wrapUp(w: number, h: number) {
  const parts: number[][] = [],
    r = w / 2 + 0.05,
    steps = Math.ceil(h / 0.55);
  for (let k = 0; k < steps; k++) {
    const y = 0.14 + k * 0.55;
    for (const u of [-r, -r / 3, r / 3, r])
      for (const v of [-r, r]) {
        parts.push([u, y + 0.275, v, 0.045, 0.55, 0.045, 0xe0a526]);
        if (Math.abs(u) < r) parts.push([v, y + 0.275, u, 0.045, 0.55, 0.045, 0xe0a526]);
      }
    for (const v of [-r, r]) {
      parts.push([0, y + 0.53, v, w + 0.14, 0.035, 0.13, 0xb98a58]);
      parts.push([v, y + 0.53, 0, 0.13, 0.035, w + 0.14, 0xb98a58]);
    }
  }
  const m = new THREE.InstancedMesh(
      new THREE.BoxGeometry(),
      new THREE.MeshStandardMaterial({ roughness: 0.8 }),
      parts.length,
    ),
    at = new THREE.Matrix4();
  parts.forEach(([x, y, z, a, b, c, paint], i) => {
    m.setMatrixAt(i, at.makeScale(a, b, c).setPosition(x, y, z));
    m.setColorAt(i, new THREE.Color(paint));
  });
  m.castShadow = true;
  m.userData.all = parts.length;
  return m;
}
function crane(h: any) {
  const cr = new THREE.Group(),
    c = 0xf2b705;
  cr.add(box(0.14, h, 0.14, c, 0, h / 2, 0));
  cr.add(box(2.2, 0.12, 0.12, c, 0.7, h, 0));
  cr.add(box(0.3, 0.25, 0.25, 0x444, -0.35, h - 0.05, 0));
  cr.add(box(0.02, 0.8, 0.02, 0x333, 1.6, h - 0.4, 0, false));
  cr.position.set(-1, 0, -1);
  cr.userData.spin = 1;
  return cr;
}

/* ---------- city themes: every city looks and feels like itself ---------- */
const CTH: any = {
  Bengaluru: {
    acc: '#f5ad5e',
    sky: [0x6085bb, 0xffdfbc],
    t: [0xc6aa8c, 0xbfa689],
    wall: 0x9cc3d3,
    roof: 'glass',
    tree: 'gulmohar',
    em: '🌳',
    motto: 'Garden City · glass tech parks',
  },
  Mumbai: {
    acc: '#e0457b',
    sky: [0x6a9fd0, 0xd9e6f2],
    t: [0x66b04a, 0x5ca443],
    wall: 0xf2a6a0,
    roof: 'deco',
    tree: 'palm',
    em: '🌊',
    motto: 'City of Dreams · art-deco by the sea',
  },
  'Delhi NCR': {
    acc: '#c2562e',
    sky: [0xd9b78a, 0xf3dcb8],
    t: [0x9fae5a, 0x94a350],
    wall: 0xd98a62,
    roof: 'dome',
    tree: 'neem',
    em: '🕌',
    motto: 'Red sandstone and wide avenues',
  },
  Hyderabad: {
    acc: '#b78a2c',
    sky: [0x7fb0e6, 0xf3e6c8],
    t: [0xa7b45e, 0x9aa955],
    wall: 0xf0e2bf,
    roof: 'minaret',
    tree: 'neem',
    em: '🕌',
    motto: 'City of Pearls · Nizami arches',
  },
  Pune: {
    acc: '#a8552a',
    sky: [0x6fa5da, 0xe6efe3],
    t: [0x70b44e, 0x66a947],
    wall: 0xc98a5a,
    roof: 'wada',
    tree: 'gulmohar',
    em: '🏯',
    motto: 'Maratha wadas and tiled roofs',
  },
  Chennai: {
    acc: '#d68a1c',
    sky: [0x59a8e8, 0xfbe7c2],
    t: [0x78b84e, 0x6cae46],
    wall: 0xf0c36a,
    roof: 'gopuram',
    tree: 'palm',
    em: '🛕',
    motto: 'Temple towers by the Marina',
  },
  Kolkata: {
    acc: '#d9a21b',
    sky: [0x8fa9c4, 0xe9e2cf],
    t: [0x6aa94a, 0x5f9e43],
    wall: 0xe8c44a,
    roof: 'colonial',
    tree: 'neem',
    em: '🚋',
    motto: 'Yellow colonial streets',
  },
  Ahmedabad: {
    acc: '#b86a3a',
    sky: [0xd8c08e, 0xf6e3bc],
    t: [0xb0b265, 0xa5a95b],
    wall: 0xd8a878,
    roof: 'haveli',
    tree: 'neem',
    em: '🪁',
    motto: 'Heritage pols and sandstone',
  },
  Jaipur: {
    acc: '#d4637a',
    sky: [0xe0b690, 0xf8dccb],
    t: [0xb6ae62, 0xaba558],
    wall: 0xe9948a,
    roof: 'haveli',
    tree: 'neem',
    em: '🏰',
    motto: 'The Pink City',
  },
  Lucknow: {
    acc: '#6a9a8a',
    sky: [0xb5c7d6, 0xefe6d2],
    t: [0x7fb050, 0x74a549],
    wall: 0xe9dcb8,
    roof: 'dome',
    tree: 'neem',
    em: '🕌',
    motto: 'Awadhi domes and gardens',
  },
  Kochi: {
    acc: '#2a8fa8',
    sky: [0x5fa9d8, 0xe0f0f2],
    t: [0x58b25a, 0x4ea753],
    wall: 0xf3e6d0,
    roof: 'tile',
    tree: 'palm',
    em: '⛵',
    motto: 'Backwaters and tiled roofs',
  },
  Indore: {
    acc: '#8a7ad1',
    sky: [0x7fb0e6, 0xeaf0f6],
    t: [0x7ab552, 0x6faa4b],
    wall: 0xdcc9a0,
    roof: 'deco',
    tree: 'neem',
    em: '🍲',
    motto: 'Clean streets, busy bazaars',
  },
  Chandigarh: {
    acc: '#7b8ca0',
    sky: [0x6fb1e8, 0xe8f4ff],
    t: [0x76bb55, 0x6bb04e],
    wall: 0xc7c2b8,
    roof: 'modern',
    tree: 'gulmohar',
    em: '🏛️',
    motto: 'Le Corbusier concrete and green sectors',
  },
  Coimbatore: {
    acc: '#4a9a6a',
    sky: [0x66aadf, 0xe6f2ee],
    t: [0x62b54c, 0x58aa45],
    wall: 0xe3d8b8,
    roof: 'tile',
    tree: 'palm',
    em: '🏭',
    motto: 'Manchester of the South',
  },
  Bhubaneswar: {
    acc: '#c0602a',
    sky: [0x6aa9dc, 0xf0e6cf],
    t: [0x74b150, 0x6aa649],
    wall: 0xe0b27a,
    roof: 'gopuram',
    tree: 'palm',
    em: '🛕',
    motto: 'Temple city of Odisha',
  },
  Nagpur: {
    acc: '#e08a2a',
    sky: [0xcdb48a, 0xf4e1c0],
    t: [0x9ab056, 0x8fa54d],
    wall: 0xe8b46a,
    roof: 'dome',
    tree: 'neem',
    em: '🍊',
    motto: 'The Orange City',
  },
};
/* international cities: palette, roof style and trees that match the place */
Object.assign(CTH, {
  'San Francisco': {
    acc: '#d9532f',
    sky: [0x8fb4d6, 0xe6eef4],
    t: [0x7aa65a, 0x6f9b52],
    wall: 0xe8dccb,
    roof: 'deco',
    tree: 'cypress',
    em: '🌉',
    motto: 'Fog, hills and the Golden Gate',
  },
  'New York': {
    acc: '#e0a21b',
    sky: [0x7d9dbf, 0xdfe6ee],
    t: [0x6f9e55, 0x64934d],
    wall: 0xb9a48e,
    roof: 'deco',
    tree: 'oak',
    em: '🗽',
    motto: 'Brownstones and skyscrapers',
  },
  Austin: {
    acc: '#c8642e',
    sky: [0x5aa3e6, 0xf4e7cf],
    t: [0x9aa95a, 0x8f9e50],
    wall: 0xe3cfa8,
    roof: 'modern',
    tree: 'oak',
    em: '🎸',
    motto: 'Live music and limestone',
  },
  Seattle: {
    acc: '#2f8a6a',
    sky: [0x8ea6bb, 0xdde6ea],
    t: [0x4f8a4a, 0x467f42],
    wall: 0xa9b6bd,
    roof: 'glass',
    tree: 'pine',
    em: '🌲',
    motto: 'Evergreens on the Sound',
  },
  Miami: {
    acc: '#ff6f91',
    sky: [0x4fb0e8, 0xe8f7f6],
    t: [0x7cc25a, 0x70b752],
    wall: 0xf6e3d8,
    roof: 'deco',
    tree: 'palm',
    em: '🌴',
    motto: 'Art deco on the beach',
  },
  Boston: {
    acc: '#a8322a',
    sky: [0x7f9fc0, 0xe4e9ee],
    t: [0x6e9d52, 0x63924a],
    wall: 0xb5674e,
    roof: 'colonial',
    tree: 'oak',
    em: '🎓',
    motto: 'Red brick and harbour',
  },
  London: {
    acc: '#c8102e',
    sky: [0x93a7bb, 0xe1e5ea],
    t: [0x6f9f55, 0x65954d],
    wall: 0xcdbfa8,
    roof: 'colonial',
    tree: 'oak',
    em: '🎡',
    motto: 'The Thames and Portland stone',
  },
  Edinburgh: {
    acc: '#5a6aa8',
    sky: [0x8a9cb2, 0xdfe3e8],
    t: [0x6a9658, 0x5f8b4f],
    wall: 0x9a9288,
    roof: 'colonial',
    tree: 'pine',
    em: '🏰',
    motto: 'Castle rock and old stone',
  },
  Manchester: {
    acc: '#d9473c',
    sky: [0x8fa0b3, 0xdfe3e8],
    t: [0x6c9c55, 0x61914d],
    wall: 0xa8553e,
    roof: 'colonial',
    tree: 'oak',
    em: '🐝',
    motto: 'Red-brick mills, new glass',
  },
  Cambridge: {
    acc: '#3a7bbf',
    sky: [0x8fb0cf, 0xe6ebee],
    t: [0x74a85a, 0x69a052],
    wall: 0xe0cfa8,
    roof: 'colonial',
    tree: 'oak',
    em: '🎓',
    motto: 'Colleges along the Cam',
  },
  'Marina Bay': {
    acc: '#ef3340',
    sky: [0x58a8e0, 0xe6f5f4],
    t: [0x5cb85a, 0x52ad52],
    wall: 0xdfe8ec,
    roof: 'glass',
    tree: 'rain',
    em: '🌆',
    motto: 'Gardens by the bay',
  },
  'Raffles Place': {
    acc: '#ef3340',
    sky: [0x58a8e0, 0xe6f5f4],
    t: [0x5cb85a, 0x52ad52],
    wall: 0xd6e0e6,
    roof: 'glass',
    tree: 'rain',
    em: '🏙️',
    motto: 'Towers on the river',
  },
  'one-north': {
    acc: '#2fa38a',
    sky: [0x58a8e0, 0xe6f5f4],
    t: [0x5cb85a, 0x52ad52],
    wall: 0xe6eef0,
    roof: 'glass',
    tree: 'rain',
    em: '🧪',
    motto: 'Science parks in the green',
  },
  Dubai: {
    acc: '#c9a24a',
    sky: [0x6fb3e8, 0xf6e9cf],
    t: [0xd9c08a, 0xcfb57f],
    wall: 0xf0e6d4,
    roof: 'glass',
    tree: 'date',
    em: '🏙️',
    motto: 'Desert towers by the Gulf',
  },
  'Abu Dhabi': {
    acc: '#2d8a6a',
    sky: [0x6fb3e8, 0xf6e9cf],
    t: [0xd6bd88, 0xccb37e],
    wall: 0xf4efe4,
    roof: 'minaret',
    tree: 'date',
    em: '🕌',
    motto: 'White domes on the water',
  },
  'Dubai Marina': {
    acc: '#2f80ed',
    sky: [0x5eaee8, 0xf2ecd8],
    t: [0xd9c08a, 0xcfb57f],
    wall: 0xdde6ea,
    roof: 'glass',
    tree: 'date',
    em: '⛵',
    motto: 'Towers around a marina',
  },
  Lagos: {
    acc: '#008751',
    sky: [0x7fb3d6, 0xf1ead6],
    t: [0x6fb04e, 0x64a546],
    wall: 0xe9d6b0,
    roof: 'tile',
    tree: 'palm',
    em: '🌉',
    motto: 'Lagoon, bridges and hustle',
  },
  Abuja: {
    acc: '#2f8a4a',
    sky: [0x6fb1e0, 0xefe6cf],
    t: [0x8fae56, 0x84a34e],
    wall: 0xe2d2b4,
    roof: 'dome',
    tree: 'neem',
    em: '⛰️',
    motto: 'Planned capital under Aso Rock',
  },
});
const GENT = [
  {
    acc: '#3a86c8',
    sky: [0x6fb1e8, 0xe8f4ff],
    t: [0x76bb55, 0x6bb04e],
    wall: 0xb8c7d6,
    roof: 'glass',
    tree: 'neem',
    em: '🏙️',
  },
  {
    acc: '#d9663a',
    sky: [0xd9b78a, 0xf3dcb8],
    t: [0x9fae5a, 0x94a350],
    wall: 0xd8b08a,
    roof: 'tile',
    tree: 'palm',
    em: '🌆',
  },
  {
    acc: '#2ea66a',
    sky: [0x66aadf, 0xe6f2ee],
    t: [0x62b54c, 0x58aa45],
    wall: 0xcfd8c2,
    roof: 'modern',
    tree: 'gulmohar',
    em: '🌳',
  },
  {
    acc: '#8a5ad9',
    sky: [0x7a9fd6, 0xe9e6f7],
    t: [0x70b050, 0x66a649],
    wall: 0xc9bfd9,
    roof: 'deco',
    tree: 'neem',
    em: '🌇',
  },
  {
    acc: '#c2562e',
    sky: [0xcdb48a, 0xf4e1c0],
    t: [0x9ab056, 0x8fa54d],
    wall: 0xe0b27a,
    roof: 'dome',
    tree: 'palm',
    em: '🏜️',
  },
];
/* What a neighbourhood looks like in each region: building colours and forms, roofs, roads, ground and trees.
   Cities without a look of their own take their country's, varied a little by the city's name. */
const REGV: any = {
  in: {
    pal: ['#f2b6c6', '#f6d86b', '#8fd3c8', '#e8a36a', '#f1e3c4', '#c9e3a5', '#e7c1e6', '#f5efe2'],
    roofs: [0xb9b3a8, 0x9a8f84, 0xa7a29a],
    h: [2.4, 4.5, 6],
    hv: [3, 7, 10],
    form: 'tank',
    road: 0x4a4f57,
    line: 0xffffff,
    t: [
      [0x8fae56, 0x84a34e],
      [0x9fae5a, 0x94a350],
      [0x7ab552, 0x6faa4b],
    ],
    sky: [0x7fb0dc, 0xf1e6cf],
    wall: [0xe8c9a0, 0xf0c36a, 0xe6b8a2],
    tree: ['neem', 'gulmohar', 'palm'],
    roof: ['tile', 'flat', 'tile'],
  },
  us: {
    pal: ['#c9b8a6', '#e8e2d6', '#a8553e', '#d9d2c4', '#9fb3c8', '#cfc4b0', '#7b8a99'],
    roofs: [0x5a5550, 0x6b625a, 0x45484d],
    h: [2.6, 5, 9],
    hv: [2, 9, 18],
    form: 'pitched',
    road: 0x3d4147,
    line: 0xf2c230,
    t: [
      [0x6f9e55, 0x64934d],
      [0x9aa95a, 0x8f9e50],
      [0x7aa85a, 0x6f9d52],
    ],
    sky: [0x6fa8e0, 0xe8eef4],
    wall: [0xb9a48e, 0xe3cfa8, 0xa9b6bd],
    tree: ['oak', 'pine', 'oak'],
    roof: ['modern', 'colonial', 'glass'],
  },
  uk: {
    pal: ['#a8553e', '#b5674e', '#cdbfa8', '#9a6a50', '#d8cbb4', '#8f5a44'],
    roofs: [0x4a4f57, 0x55524e, 0x3f4248],
    h: [2.6, 3.6, 5],
    hv: [1, 2.5, 6],
    form: 'terrace',
    road: 0x45494f,
    line: 0xffffff,
    t: [
      [0x6f9f55, 0x65954d],
      [0x6a9658, 0x5f8b4f],
      [0x74a85a, 0x69a052],
    ],
    sky: [0x93a7bb, 0xe1e5ea],
    wall: [0xcdbfa8, 0xa8553e, 0x9a9288],
    tree: ['oak', 'oak', 'pine'],
    roof: ['colonial', 'colonial', 'colonial'],
  },
  sg: {
    pal: ['#f2f2ee', '#e6eef0', '#f4e9d8', '#dfe8ec', '#eef2e6'],
    roofs: [0xb9c3c9, 0xa7b2b8, 0xc9ced2],
    h: [3, 9, 13],
    hv: [2, 6, 10],
    form: 'slab',
    road: 0x50565e,
    line: 0xffffff,
    t: [
      [0x5cb85a, 0x52ad52],
      [0x58b25a, 0x4ea753],
      [0x62b85c, 0x57ad54],
    ],
    sky: [0x58a8e0, 0xe6f5f4],
    wall: [0xdfe8ec, 0xe6eef0, 0xd6e0e6],
    tree: ['rain', 'rain', 'palm'],
    roof: ['glass', 'glass', 'glass'],
  },
  ae: {
    pal: ['#f0e6d4', '#e8dcc2', '#f4efe4', '#e3d3b4', '#d9e3ea'],
    roofs: [0xd8c8a8, 0xcbb894, 0xe0d2b4],
    h: [2.6, 4, 12],
    hv: [1.5, 4, 22],
    form: 'parapet',
    road: 0x55585c,
    line: 0xffffff,
    t: [
      [0xd9c08a, 0xcfb57f],
      [0xd6bd88, 0xccb37e],
      [0xdcc490, 0xd1b985],
    ],
    sky: [0x6fb3e8, 0xf6e9cf],
    wall: [0xf0e6d4, 0xf4efe4, 0xdde6ea],
    tree: ['date', 'date', 'date'],
    roof: ['minaret', 'glass', 'dome'],
  },
  ng: {
    pal: ['#e9d6b0', '#f2c94c', '#8fd3c8', '#e8a0a0', '#cfe3b0', '#f4e1c1', '#b8d4f0'],
    roofs: [0x8a4b2a, 0x4f7fa8, 0x6b8f4a, 0x9a9a9a],
    h: [2.2, 3.6, 6],
    hv: [1.5, 4, 8],
    form: 'tin',
    road: 0x4f4a45,
    line: 0xffffff,
    t: [
      [0xa8734a, 0x9c6a43],
      [0x8fae56, 0x84a34e],
      [0xb07a4c, 0xa37048],
    ],
    sky: [0x7fb3d6, 0xf1ead6],
    wall: [0xe9d6b0, 0xe2d2b4, 0xf0d9b0],
    tree: ['palm', 'neem', 'palm'],
    roof: ['tile', 'dome', 'tile'],
  },
};
const RGN = () => REGV[CC()] || REGV.in;
const CTHG = (c: any) => {
  let h = 0;
  const k = String(c);
  for (let i = 0; i < k.length; i++) h = (h * 31 + k.charCodeAt(i)) >>> 0;
  const R0 = RGN(),
    v = h % 3,
    b = {
      acc: GENT[h % GENT.length].acc,
      sky: R0.sky,
      t: R0.t[v],
      wall: R0.wall[v],
      roof: R0.roof[v],
      tree: R0.tree[v],
      em: GENT[h % GENT.length].em,
    };
  const mo = (CITYP[c] && CITYP[c].note) || '';
  return { ...b, motto: mo.length > 60 ? mo.slice(0, 57) + '…' : mo };
};
const CTHF = (c: any) => CTH[c] || CTHG(c);
function applyCityTheme(c: any) {
  if (!W.on || W.themeCity === c) return;
  W.themeCity = c;
  const th = CTHF(c);
  W.skyD.setHex(th.sky[0]);
  W.horD.setHex(th.sky[1]);
  W.tkey = '';
  document.documentElement.style.setProperty('--cacc', th.acc);
  document.body.dataset.city = c;
  try {
    buildGeo(c);
  } catch (e) {
    console.warn('geo', e);
  }
}
const mixc = (c: any, o: any, k: any) => {
  const cc = C3(c).lerp(C3(o), k);
  return typeof c === 'string' ? '#' + cc.getHexString() : cc.getHex();
};
function hip(g: any, w: any, d: any, y: any, h: any, col: any) {
  const m = meshAt(new THREE.ConeGeometry(1, h, 4), mat(col), 0, y + h / 2, 0);
  m.rotation.y = Math.PI / 4;
  m.scale.set(w / 1.414, 1, d / 1.414);
  g.add(m);
  return m;
}
function domeAt(g: any, r: any, x: any, y: any, z: any, col: any, tip = 0xffd34d) {
  const T = THREE;
  g.add(meshAt(new T.SphereGeometry(r, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat(col), x, y, z));
  g.add(cyl(r * 0.1, r * 0.1, r * 0.5, tip, x, y + r + 0.12, z, 6));
  g.add(meshAt(new T.SphereGeometry(r * 0.14, 8, 6), mat(tip), x, y + r + 0.4, z, false));
  g.add(cyl(r * 1.05, r * 1.05, r * 0.18, 0xf3ead6, x, y + 0.04, z, 18));
}
function minaret(g: any, x: any, y: any, z: any, col: any) {
  g.add(cyl(0.07, 0.09, 0.75, col, x, y + 0.37, z, 8));
  g.add(cyl(0.12, 0.12, 0.05, 0xf3ead6, x, y + 0.78, z, 8));
  domeAt(g, 0.1, x, y + 0.8, z, 0xe7d08a);
}
function crenel(g: any, w: any, d: any, y: any, col: any) {
  for (let i = 0; i < 7; i++) {
    g.add(box(0.12, 0.1, 0.08, col, -w / 2 + 0.1 + (i * (w - 0.2)) / 6, y + 0.05, d / 2 - 0.03));
  }
}
function stepped(g: any, w: any, d: any, y: any, col: any, n = 4) {
  let cw = w * 0.8,
    cd = d * 0.8,
    yy = y;
  for (let i = 0; i < n; i++) {
    g.add(box(cw, 0.17, cd, i % 2 ? mixc(col, 0xffffff, 0.25) : col, 0, yy + 0.085, 0));
    if (i % 2 === 0) g.add(box(cw * 0.95, 0.04, cd * 0.95, 0xf0dcae, 0, yy + 0.19, 0));
    yy += 0.18;
    cw *= 0.74;
    cd *= 0.74;
  }
  g.add(cyl(0.02, 0.02, 0.3, 0xffd34d, 0, yy + 0.15, 0, 6));
}
function cityTopper(g: any, b: any, a: any) {
  const c = cityOf(b.i) || S.city,
    th = CTHF(c),
    T = THREE,
    h = bh(b),
    hq = b.t === 'hq',
    /* the wall under any tower floors: trims on the facade stop there */
    wallH = hq ? h - towerH(b) : h,
    w = hq ? 1.5 : 1.7,
    d = hq ? 1.5 : 1.5,
    y = hq ? 0.55 + h + 0.08 : 0.62 + h,
    r = th.roof;
  g.add(box(w + 0.12, 0.06, d + 0.12, mixc(a, 0xffffff, 0.55), 0, y - 0.03, 0));
  const roofCol = 0xb5532f;
  if (r === 'glass') {
    g.add(box(w * 0.9, 0.05, d * 0.9, 0x4f7f5a, 0, y + 0.03, 0));
    [
      [-0.4, -0.3],
      [0.35, 0.25],
    ].forEach(([x, z]) => {
      const t = mkTree('gulmohar', 0.38);
      t.position.set((x * w) / 1.5, y + 0.05, z);
      g.add(t);
    });
    const sp = box(0.6, 0.03, 0.45, 0x1f3a5f, hq ? -0.55 : 0.45, y + 0.18, hq ? -0.55 : -0.3);
    sp.rotation.x = -0.5;
    g.add(sp);
    for (let i = 0; i < 5; i++)
      g.add(
        box(0.04, wallH * 0.9, 0.05, 0xbfd9e6, -0.6 + i * 0.3, (hq ? 0.55 : 0.62) + wallH / 2, d / 2 + 0.01, false),
      );
  } else if (r === 'deco') {
    g.add(box(w * 0.8, 0.14, d * 0.8, mixc(a, 0xffffff, 0.3), 0, y + 0.07, 0));
    g.add(box(w * 0.55, 0.14, d * 0.55, mixc(a, 0xffffff, 0.45), 0, y + 0.21, 0));
    g.add(box(0.06, 0.55, 0.06, 0xf3ead6, 0, y + 0.55, 0));
    for (let k = 0; k < Math.floor(wallH / 0.42); k++)
      g.add(box(w + 0.1, 0.04, 0.14, 0xf6efe0, 0, (hq ? 0.55 : 0.62) + 0.2 + k * 0.42, d / 2 + 0.07, false));
  } else if (r === 'dome') {
    if (hq) {
      [
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ].forEach(([sx, sz]) => domeAt(g, 0.16, sx * 0.55, y + 0.02, sz * 0.55, 0xe8d9b8));
    } else domeAt(g, 0.42, 0, y + 0.02, 0, 0xefe4c8);
    crenel(g, w, d, y, mixc(a, 0x6b3a22, 0.2));
  } else if (r === 'minaret') {
    [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ].forEach(([sx, sz]) => minaret(g, sx * (w / 2 - 0.1), y, sz * (d / 2 - 0.1), 0xf0e2bf));
    if (!hq) domeAt(g, 0.3, 0, y + 0.02, 0, 0xf3ead6);
    crenel(g, w, d, y, 0xf0e2bf);
  } else if (r === 'wada' || r === 'tile' || r === 'haveli') {
    if (r === 'haveli') {
      [
        [-1, 0],
        [1, 0],
      ].forEach(([sx]) => {
        g.add(cyl(0.2, 0.2, 0.4, mixc(a, 0xffffff, 0.3), sx * (w / 2 - 0.15), y + 0.2, 0, 12));
        domeAt(g, 0.2, sx * (w / 2 - 0.15), y + 0.38, 0, 0xf2d6b0);
      });
      crenel(g, w, d, y, mixc(a, 0xffffff, 0.4));
    } else {
      hip(g, w + 0.2, d + 0.2, y, hq ? 0.5 : 0.6, roofCol);
      g.add(box(w + 0.3, 0.05, 0.05, 0x5a2d16, 0, y + 0.04, d / 2 + 0.1, false));
    }
  } else if (r === 'gopuram') {
    stepped(g, w, d, y, 0xe0b27a, hq ? 5 : 4);
  } else if (r === 'colonial') {
    g.add(box(w + 0.2, 0.1, d + 0.2, 0xf6efe0, 0, y + 0.04, 0));
    crenel(g, w + 0.1, d + 0.1, y + 0.08, 0xf6efe0);
    hip(g, w * 0.5, d * 0.5, y + 0.1, 0.32, 0x8c3d2a);
  } else if (r === 'modern') {
    g.add(box(w + 0.3, 0.12, d + 0.3, 0xb9b4aa, 0, y + 0.06, 0));
    for (let i = 0; i < 4; i++)
      g.add(
        box(0.12, wallH * 0.6, 0.08, 0xa9a49a, -0.6 + i * 0.4, (hq ? 0.55 : 0.62) + wallH * 0.5, d / 2 + 0.04, false),
      );
  }
}

/* ---------- buildings that look like your kind of business ---------- */
const ARC = () => {
  try {
    return E.bizInfo().arch;
  } catch (e) {
    return 'software';
  }
};
const SIGNS = {
  software: {
    sales: 'SALES',
    farm: 'SERVERS',
    wh: 'OPS',
    hub: 'SUCCESS',
    shield: 'LEGAL',
    ai: 'AI LAB',
    lab: 'DEV LAB',
  },
  fintech: {
    sales: 'MERCHANTS',
    farm: 'DATA',
    wh: 'OPS',
    hub: '24x7',
    shield: 'COMPLIANCE',
    ai: 'RISK AI',
    lab: 'PAYMENTS',
  },
  marketplace: {
    sales: 'PARTNERS',
    farm: 'DARK STORE',
    wh: 'FULFIL',
    hub: 'RIDERS',
    shield: 'LEGAL',
    ai: 'ROUTE AI',
    lab: 'TECH',
  },
  brand: {
    sales: 'RETAIL',
    farm: 'FACTORY',
    wh: 'STOCK',
    hub: 'CARE',
    shield: 'BRAND IP',
    ai: 'INSIGHTS',
    lab: 'DESIGN',
  },
  food: {
    sales: 'DISTRIB',
    farm: 'KITCHEN',
    wh: 'COLD',
    hub: 'CARE',
    shield: 'SAFETY',
    ai: 'FORECAST',
    lab: 'TEST KITCHEN',
  },
  hardware: {
    sales: 'DEALERS',
    farm: 'PLANT',
    wh: 'PARTS',
    hub: 'SERVICE',
    shield: 'CERTIFIED',
    ai: 'BATTERY',
    lab: 'R&D',
  },
  health: {
    sales: 'PARTNERS',
    farm: 'SECURE',
    wh: 'PHARMACY',
    hub: 'CARE',
    shield: 'CLINICAL',
    ai: 'DIAGNOSE',
    lab: 'PRODUCT',
  },
  edu: {
    sales: 'ADMISSIONS',
    farm: 'SERVERS',
    wh: 'CAMPUS',
    hub: 'HELP',
    shield: 'LEGAL',
    ai: 'AI TUTOR',
    lab: 'STUDIO',
  },
  property: {
    sales: 'ADVISORS',
    farm: 'LISTINGS',
    wh: 'FIELD',
    hub: 'TENANTS',
    shield: 'TITLES',
    ai: 'PRICING',
    lab: 'PRODUCT',
  },
};
const SGN = (t: any, d: any) => ((SIGNS as any)[ARC()] || {})[t] || d;
const plotHash = (i: any) => {
  let x = (i * 2654435761) >>> 0;
  x ^= x >>> 13;
  return x;
};
function scooter(g: any, x: any, z: any, col = 0xff7a1a, ry = 0) {
  const T = THREE,
    s = new T.Group();
  s.add(rbox(0.34, 0.14, 0.12, col, 0, 0.17, 0, 0.04));
  s.add(box(0.05, 0.2, 0.05, 0x333, 0.15, 0.28, 0));
  s.add(box(0.16, 0.12, 0.14, 0xf2f2f2, -0.12, 0.31, 0));
  wheel(s, 0.15, 0, 0.06);
  wheel(s, -0.15, 0, 0.06);
  s.position.set(x, 0.12, z);
  s.rotation.y = ry;
  g.add(s);
}
function crossSign(g: any, x: any, y: any, z: any, col: any) {
  g.add(box(0.36, 0.1, 0.04, col, x, y, z, false));
  g.add(box(0.1, 0.36, 0.04, col, x, y, z, false));
}
function chimney(g: any, x: any, z: any, h: any, y = 0.12) {
  g.add(cyl(0.09, 0.11, h, 0x9a8f80, x, y + h / 2, z, 10));
  const st = meshAt(
    new THREE.SphereGeometry(0.13, 8, 6),
    new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.35 }),
    x,
    y + h + 0.15,
    z,
    false,
  );
  st.userData.steam = 1;
  g.add(st);
}
/* Draws a business-specific model for this building, or returns false to use the standard one. */
function archBld(g: any, b: any, a: any, dk: any, l: any) {
  const T = THREE,
    ar = ARC(),
    t = b.t;
  if (t === 'farm' && (ar === 'brand' || ar === 'hardware')) {
    const h = 0.55 + l * 0.14;
    g.add(box(1.95, h, 1.5, 0xb9b3a8, 0, 0.12 + h / 2, 0));
    for (let k = 0; k < 3; k++) {
      const r = box(0.66, 0.06, 1.52, 0x8f979c, -0.65 + k * 0.65, 0.12 + h + 0.16, 0);
      r.rotation.z = 0.55;
      g.add(r);
      g.add(box(0.04, 0.3, 1.5, 0x9fd3ff, -0.4 + k * 0.65, 0.12 + h + 0.14, 0, false));
    }
    chimney(g, 0.75, -0.45, 0.9 + l * 0.12, 0.12 + h);
    g.add(box(0.6, 0.45, 0.05, 0x6f7780, -0.4, 0.35, 0.77));
    const sg = signBoard(SGN(t, 'FACTORY'), dk, '#fff', 1, 0.24);
    sg.position.set(0.35, 0.12 + h - 0.18, 0.76);
    g.add(sg);
    return true;
  }
  if (t === 'farm' && ar === 'food') {
    const h = 0.6 + l * 0.14;
    g.add(rbox(1.8, h, 1.4, 0xf1ece2, 0, 0.12 + h / 2, 0, 0.06));
    g.add(box(1.82, 0.1, 1.42, 0xd9694a, 0, 0.12 + h, 0));
    chimney(g, -0.5, -0.3, 0.5, 0.12 + h);
    chimney(g, 0.1, -0.35, 0.6, 0.12 + h);
    chimney(g, 0.6, -0.3, 0.45, 0.12 + h);
    g.add(box(0.9, 0.5, 0.05, 0x3a4450, -0.35, 0.37, 0.71));
    const aw = box(1.2, 0.05, 0.35, awning('#d9694a'), -0.35, 0.68, 0.86);
    aw.rotation.x = 0.25;
    g.add(aw);
    const sg = signBoard(SGN(t, 'KITCHEN'), dk, '#fff', 0.9, 0.24);
    sg.position.set(0.45, 0.12 + h - 0.2, 0.71);
    g.add(sg);
    return true;
  }
  if (t === 'farm' && ar === 'marketplace') {
    const h = 0.55 + l * 0.12;
    g.add(box(1.9, h, 1.5, mixc(a, 0xffffff, 0.3), 0, 0.12 + h / 2, 0));
    for (let k = 0; k < 3; k++) {
      const sh = box(0.5, 0.48, 0.04, 0x9aa3ad, -0.6 + k * 0.6, 0.37, 0.76);
      g.add(sh);
      for (let j = 1; j < 6; j++) g.add(box(0.5, 0.01, 0.045, 0x7d858e, -0.6 + k * 0.6, 0.13 + j * 0.08, 0.765, false));
    }
    const sg = signBoard(SGN(t, 'STORE'), dk, '#fff', 1.1, 0.24);
    sg.position.set(0, 0.12 + h - 0.15, 0.76);
    g.add(sg);
    scooter(g, -0.6, 1.05, 0xff7a1a, 0.2);
    scooter(g, -0.15, 1.08, 0x2fd17b, -0.1);
    scooter(g, 0.35, 1.04, 0xffc928, 0.15);
    return true;
  }
  if (t === 'farm' && ar === 'property') {
    const h = 0.9 + l * 0.25;
    g.add(box(1.3, h, 1.2, facade(4, Math.round(h / 0.35), '#9fd3ff', 0xdfe3e6), 0, 0.12 + h / 2, 0));
    g.add(box(1.4, 0.06, 1.3, 0xffffff, 0, 0.12 + h, 0));
    const sg = signBoard(SGN(t, 'LISTINGS'), dk, '#fff', 1, 0.24);
    sg.position.set(0, 0.4, 0.62);
    g.add(sg);
    return true;
  }
  if (t === 'wh' && ar === 'food') {
    const h = 0.6 + l * 0.1;
    g.add(rbox(1.9, h, 1.5, 0xf7f9fb, 0, 0.16 + h / 2, 0, 0.08));
    g.add(box(1.92, 0.12, 1.52, 0x3d8bff, 0, 0.16 + h * 0.35, 0, false));
    for (let k = 0; k < 3; k++) {
      g.add(cyl(0.2, 0.2, 0.14, 0xc9ced4, -0.6 + k * 0.6, 0.16 + h + 0.07, -0.2, 14));
      g.add(cyl(0.17, 0.17, 0.02, 0x4a525b, -0.6 + k * 0.6, 0.16 + h + 0.15, -0.2, 14));
    }
    g.add(box(0.5, 0.5, 0.05, 0xd5dbe1, 0.45, 0.41, 0.76));
    const sg = signBoard(SGN(t, 'COLD'), '#3d8bff', '#fff', 0.8, 0.24);
    sg.position.set(-0.45, 0.16 + h - 0.15, 0.76);
    g.add(sg);
    return true;
  }
  if (t === 'wh' && ar === 'health') {
    const h = 0.6 + l * 0.12;
    g.add(box(1.6, h, 1.3, 0xffffff, 0, 0.16 + h / 2, 0));
    g.add(box(1.62, 0.08, 1.32, 0x2fd17b, 0, 0.16 + h, 0));
    g.add(box(1, 0.5, 0.05, 0x9fd3ff, 0, 0.41, 0.66));
    crossSign(g, 0, 0.16 + h + 0.3, 0.4, 0x2fd17b);
    g.add(box(0.04, 0.3, 0.04, 0x888, 0, 0.16 + h + 0.1, 0.4));
    const sg = signBoard(SGN(t, 'PHARMACY'), '#2fd17b', '#fff', 1, 0.22);
    sg.position.set(0, 0.16 + h - 0.12, 0.66);
    g.add(sg);
    return true;
  }
  if (t === 'wh' && (ar === 'software' || ar === 'property' || ar === 'fintech')) {
    const h = 0.7 + l * 0.18;
    g.add(
      rbox(
        1.6,
        h,
        1.3,
        new T.MeshStandardMaterial({ color: mixc(a, 0x9fd3ff, 0.5), roughness: 0.1, metalness: 0.5 }),
        0,
        0.16 + h / 2,
        0,
        0.08,
      ),
    );
    for (let k = 1; k < Math.round(h / 0.3); k++) g.add(box(1.64, 0.03, 1.34, 0xffffff, 0, 0.16 + k * 0.3, 0, false));
    const c1 = mkCar(plotHash(b.i) % 5);
    c1.scale.setScalar(0.8);
    c1.position.set(-0.5, 0, 1.1);
    g.add(c1);
    const sg = signBoard(SGN(t, 'OPS'), dk, '#fff', 0.8, 0.22);
    sg.position.set(0.3, 0.4, 0.66);
    g.add(sg);
    return true;
  }
  if (t === 'wh' && ar === 'edu') {
    const h = 0.55 + l * 0.12;
    g.add(box(1.7, h, 1.2, 0xf2dfa8, 0, 0.16 + h / 2, 0));
    hip(g, 1.8, 1.3, 0.16 + h, 0.4, 0x3d8bff);
    for (let k = 0; k < 4; k++) g.add(box(0.25, 0.3, 0.04, 0x9fd3ff, -0.6 + k * 0.4, 0.16 + h * 0.6, 0.61, false));
    flag(g, 0.75, 0.16 + h + 0.3, 0.5);
    const sg = signBoard(SGN(t, 'CAMPUS'), dk, '#fff', 0.8, 0.22);
    sg.position.set(0, 0.3, 0.62);
    g.add(sg);
    return true;
  }
  if (t === 'hub' && ar === 'health') {
    const h = 0.8 + l * 0.2;
    g.add(box(1.6, h, 1.3, 0xffffff, 0, 0.16 + h / 2, 0));
    g.add(box(1.62, 0.1, 1.32, 0xe8504a, 0, 0.16 + h, 0));
    g.add(box(0.6, 0.55, 0.05, 0x9fd3ff, 0, 0.43, 0.66));
    crossSign(g, 0.5, 0.16 + h - 0.25, 0.67, 0xe8504a);
    const amb = new T.Group();
    amb.add(rbox(0.6, 0.32, 0.3, 0xffffff, 0, 0.28, 0, 0.05));
    amb.add(box(0.62, 0.06, 0.32, 0xe8504a, 0, 0.3, 0, false));
    wheel(amb, 0.2, 0.16);
    wheel(amb, -0.2, 0.16);
    wheel(amb, 0.2, -0.16);
    wheel(amb, -0.2, -0.16);
    amb.position.set(-0.55, 0, 1.05);
    g.add(amb);
    const sg = signBoard(SGN(t, 'CARE'), '#e8504a', '#fff', 0.7, 0.22);
    sg.position.set(-0.35, 0.16 + h - 0.25, 0.67);
    g.add(sg);
    return true;
  }
  if (t === 'hub' && ar === 'marketplace') {
    g.add(box(1.8, 0.06, 1.3, 0x3a4450, 0, 0.95, 0));
    for (const [x, z] of [
      [-0.85, -0.6],
      [0.85, -0.6],
      [-0.85, 0.6],
      [0.85, 0.6],
    ])
      g.add(box(0.06, 0.85, 0.06, 0x6f7780, x, 0.55, z));
    g.add(rbox(0.8, 0.5, 0.6, mixc(a, 0xffffff, 0.2), -0.4, 0.37, -0.3, 0.05));
    for (let k = 0; k < 4; k++)
      scooter(g, -0.6 + k * 0.4, 0.45, [0xff7a1a, 0x2fd17b, 0xffc928, 0x3d8bff][k], Math.PI / 2);
    const sg = signBoard(SGN(t, 'RIDERS'), dk, '#fff', 0.9, 0.24);
    sg.position.set(0, 0.85, 0.66);
    g.add(sg);
    return true;
  }
  if (t === 'hub' && ar === 'hardware') {
    const h = 0.7 + l * 0.15;
    g.add(box(1.8, h, 1.3, 0xd5dbe1, 0, 0.16 + h / 2, 0));
    for (let k = 0; k < 2; k++) {
      g.add(box(0.7, 0.6, 0.04, 0x6f7780, -0.45 + k * 0.9, 0.46, 0.66));
      for (let j = 1; j < 7; j++)
        g.add(box(0.7, 0.01, 0.045, 0x5a626b, -0.45 + k * 0.9, 0.16 + j * 0.085, 0.665, false));
    }
    const sg = signBoard(SGN(t, 'SERVICE'), dk, '#fff', 1, 0.24);
    sg.position.set(0, 0.16 + h - 0.14, 0.66);
    g.add(sg);
    return true;
  }
  if (t === 'lab' && ar === 'food') {
    const h = 0.55 + l * 0.15;
    g.add(rbox(1.6, h, 1.3, 0xfff8ee, 0, 0.12 + h / 2, 0, 0.08));
    g.add(box(1.2, 0.4, 0.05, 0x9fd3ff, 0, 0.42, 0.66));
    chimney(g, 0.5, -0.3, 0.5, 0.12 + h);
    g.add(cyl(0.28, 0.22, 0.18, 0xffffff, -0.3, 0.12 + h + 0.09, -0.1, 16));
    g.add(meshAt(new T.SphereGeometry(0.3, 14, 10), mat(0xffffff), -0.3, 0.12 + h + 0.3, -0.1));
    const sg = signBoard(SGN(t, 'TEST KITCHEN'), dk, '#fff', 1.1, 0.22);
    sg.position.set(0, 0.12 + h - 0.15, 0.66);
    g.add(sg);
    return true;
  }
  if (t === 'lab' && ar === 'brand') {
    const h = 0.6 + l * 0.2;
    g.add(box(1.6, h, 1.3, 0xffffff, 0, 0.12 + h / 2, 0));
    [0xff7ac0, 0xffc928, 0x3d8bff, 0x2fd17b].forEach((c, k) =>
      g.add(box(0.38, h * 0.8, 0.04, c, -0.57 + k * 0.38, 0.12 + h / 2, 0.66, false)),
    );
    const sg = signBoard(SGN(t, 'DESIGN'), dk, '#fff', 0.9, 0.22);
    sg.position.set(0, 0.12 + h + 0.15, 0.5);
    g.add(sg);
    return true;
  }
  if (t === 'lab' && ar === 'edu') {
    const h = 0.6 + l * 0.2;
    g.add(rbox(1.5, h, 1.3, 0x2a3440, 0, 0.12 + h / 2, 0, 0.08));
    const cam = new T.Group();
    cam.add(rbox(0.5, 0.3, 0.3, 0x1c1c1c, 0, 0, 0, 0.05));
    cam.add(cyl(0.12, 0.12, 0.25, 0x333, 0.35, 0, 0, 14).rotateZ(Math.PI / 2));
    cam.position.set(0, 0.12 + h + 0.25, 0);
    g.add(cam);
    g.add(
      meshAt(
        new T.SphereGeometry(0.06, 8, 6),
        new T.MeshStandardMaterial({ color: 0xff3b30, emissive: 0xff3b30, emissiveIntensity: 2 }),
        -0.55,
        0.12 + h - 0.15,
        0.66,
        false,
      ),
    );
    const sg = signBoard(SGN(t, 'STUDIO'), '#ff3b30', '#fff', 0.8, 0.22);
    sg.position.set(0.2, 0.12 + h - 0.18, 0.66);
    g.add(sg);
    return true;
  }
  if (t === 'lab' && ar === 'hardware') {
    const h = 0.6 + l * 0.2;
    g.add(box(1.7, h, 1.4, 0xcfd5db, 0, 0.12 + h / 2, 0));
    const dish = meshAt(
      new T.SphereGeometry(0.35, 16, 8, 0, Math.PI * 2, 0, Math.PI / 3),
      mat(0xffffff),
      0.4,
      0.12 + h + 0.35,
      -0.2,
    );
    dish.rotation.x = -0.9;
    g.add(dish);
    g.add(box(0.05, 0.3, 0.05, 0x888, 0.4, 0.12 + h + 0.15, -0.2));
    g.add(box(1.2, 0.4, 0.05, 0x9fd3ff, 0, 0.4, 0.71));
    const sg = signBoard(SGN(t, 'R&D'), dk, '#fff', 0.6, 0.22);
    sg.position.set(-0.5, 0.12 + h - 0.15, 0.71);
    g.add(sg);
    return true;
  }
  return false;
}
/* The back and the sides of a building: a service door, a window or two and a drainpipe on the back, a window or two
   and a vent on each side, on any building whose body is a plain box (lib/client/back-wall.ts lays them out). Each
   wall is judged on its own: one that already has anything on it (bands, panels, a lean-to) is left as it is, and so
   are buildings with windows all round and glass ones. */
function backOf(g: any, b: any) {
  if (b.t === 'hq') return;
  const T = THREE,
    box3 = new T.Box3();
  let body: any = null,
    size = 0;
  const at = (m: any) => {
    m.geometry.computeBoundingBox();
    return box3.copy(m.geometry.boundingBox).translate(m.position).clone();
  };
  const plain = (m: any) =>
    m.isMesh &&
    !Array.isArray(m.material) &&
    !m.material.transparent &&
    (m.geometry.type === 'BoxGeometry' || m.geometry.type === 'RoundedBoxGeometry') &&
    !m.rotation.x &&
    !m.rotation.y &&
    !m.rotation.z &&
    m.scale.x === 1 &&
    m.scale.y === 1 &&
    m.scale.z === 1;
  for (const m of g.children) {
    if (!plain(m)) continue;
    const bb = at(m),
      vol = (bb.max.x - bb.min.x) * (bb.max.y - bb.min.y) * (bb.max.z - bb.min.z);
    if (vol > size && bb.max.y - bb.min.y >= 0.5 && bb.min.y < 0.5) {
      size = vol;
      body = { m, bb };
    }
  }
  if (!body) return;
  const bb = body.bb,
    y0 = bb.min.y,
    y1 = bb.max.y;
  /* a wall is blank unless something is already drawn on or past it, between knee height and the eaves. For a side
     wall the thing must also run along it: an awning over the front door that is a little wider than the building
     does not count. */
  const others = g.children.filter((m: any) => m !== body.m && m.isMesh).map(at);
  const tall = (o: any) => o.max.y > y0 + 0.15 && o.min.y < y1 - 0.1;
  const blankBack = !others.some(
    (o: any) => o.min.z <= bb.min.z + 0.005 && tall(o) && o.max.x > bb.min.x && o.min.x < bb.max.x,
  );
  const blankSide = (side: number) =>
    !others.some(
      (o: any) =>
        (side > 0 ? o.max.x >= bb.max.x - 0.005 : o.min.x <= bb.min.x + 0.005) &&
        tall(o) &&
        o.max.z > bb.min.z + 0.15 &&
        o.min.z < bb.max.z - 0.15,
    );
  const shape = {
    x: (bb.min.x + bb.max.x) / 2,
    z: bb.min.z,
    y0,
    w: bb.max.x - bb.min.x,
    h: y1 - y0,
    d: bb.max.z - bb.min.z,
  };
  const parts = (blankBack && backWall(shape, plotHash(b.i))) || [];
  const sides = ([-1, 1] as const).map((side) => (blankSide(side) && sideWall(shape, plotHash(b.i), side)) || []);
  if (!parts.length && !sides[0].length && !sides[1].length) return;
  if (!W.tex.backGlass) {
    /* a lit back window glows at night with every other window (it is in W.winMats) */
    W.tex.backGlass = new T.MeshStandardMaterial({
      color: 0x9fd3ff,
      roughness: 0.3,
      emissive: 0xffcf6a,
      emissiveIntensity: 0,
    });
    W.winMats.push(W.tex.backGlass);
  }
  for (const p of parts)
    g.add(
      box(
        p.w,
        p.h,
        0.03,
        p.kind === 'door' ? 0x4f5863 : p.kind === 'pipe' ? 0x8f979c : p.lit ? W.tex.backGlass : 0x7fa3c0,
        p.x,
        p.y,
        p.z,
        false,
      ),
    );
  sides.forEach((list, k) => {
    for (const p of list)
      g.add(
        box(
          0.03,
          p.h,
          p.w,
          p.kind === 'vent' ? 0x8f979c : p.lit ? W.tex.backGlass : 0x7fa3c0,
          (k ? bb.max.x : bb.min.x) + (k ? 0.012 : -0.012),
          p.y,
          p.z,
          false,
        ),
      );
  });
}
/* Small things that make two buildings of the same kind look different: planters, solar panels, a bench, an antenna, a parked car. */
function decor(g: any, b: any) {
  const v = plotHash(b.i),
    T = THREE;
  if (b.t === 'hq' || b.t === 'cafe') return;
  const k = v % 6;
  if (k === 0) {
    for (const x of [-0.85, 0.85]) {
      g.add(box(0.22, 0.16, 0.22, 0x8a5a2b, x, 0.2, 0.95));
      g.add(meshAt(new T.SphereGeometry(0.15, 8, 6), mat(0x3f9a4b), x, 0.38, 0.95));
    }
  } else if (k === 1) {
    const p = box(
      0.8,
      0.03,
      0.5,
      new T.MeshStandardMaterial({ color: 0x1b2a4a, roughness: 0.2, metalness: 0.6 }),
      0.55,
      0.12,
      -0.95,
    );
    p.rotation.x = -0.4;
    g.add(p);
  } else if (k === 2) {
    g.add(box(0.5, 0.05, 0.16, 0x8a5a2b, 0.7, 0.3, 1));
    g.add(box(0.05, 0.18, 0.14, 0x333, 0.5, 0.2, 1));
    g.add(box(0.05, 0.18, 0.14, 0x333, 0.9, 0.2, 1));
  } else if (k === 3) {
    const c = mkCar(v % 5);
    c.scale.setScalar(0.75);
    c.position.set(0.8, 0, 1.15);
    c.rotation.y = Math.PI / 2;
    g.add(c);
  } else if (k === 4) {
    const tr = mkTree(v % 2 ? 'gulmohar' : 'palm', 0.45);
    tr.position.set(-0.9, 0.12, 0.9);
    g.add(tr);
  } else {
    g.add(box(0.6, 0.02, 0.6, 0x5a626b, -0.6, 0.13, -0.9, false));
    g.add(box(0.18, 0.25, 0.18, 0x3d8bff, -0.6, 0.25, -0.9));
  }
}

const brandKey = () => {
  try {
    const b: any = E.brandInfo(S);
    return b.c + '.' + b.e + '.' + S.co + '|' + (S.referrals?.stage || 0);
  } catch (e) {
    return '';
  }
};
// Quick commerce. A street-level loading bay and an open dispatch counter.
function neighbourhoodShop(g: any) {
  g.add(box(1.52, 0.78, 1.22, 0xe6be87, 0, 0.51, -0.16));
  g.add(box(1.64, 0.12, 1.31, 0x934936, 0, 0.95, -0.16));
  g.add(box(1.31, 0.55, 0.05, 0x25344a, 0, 0.42, 0.46));
  for (let i = 0; i < 7; i++)
    g.add(box(0.225, 0.055, 0.57, i % 2 ? 0xffedc2 : 0xdc6544, (i - 3) * 0.225, 0.78, 0.64).rotateX(0.23));
  for (let i = 0; i < 3; i++) {
    g.add(box(0.29, 0.24, 0.28, 0x9b643b, -0.61 + i * 0.32, 0.25, 0.73));
    for (let j = 0; j < 3; j++)
      g.add(cyl(0.047, 0.06, 0.09, [0xeeb444, 0xe57050, 0xa1b248][i], -0.7 + i * 0.32 + j * 0.09, 0.4, 0.73, 6));
  }
  scooter(g, 0.64, 0.75, 0x58bccc, 0.22);
}
function roboticDock(g: any, h: number, level: number) {
  const arm = new THREE.Group();
  arm.position.set(-0.75, 0.35, 0.84);
  arm.add(
    cyl(0.08, 0.09, 0.34, 0xff9b3d, 0, 0.17, 0),
    box(0.44, 0.105, 0.105, 0xffb656, 0.17, 0.34, 0),
    box(0.1, 0.18, 0.12, 0x466283, 0.36, 0.26, 0),
    box(0.17, 0.055, 0.14, 0xffe6ba, 0.36, 0.16, 0),
  );
  arm.userData.robot = true;
  g.add(arm);
  if (level >= 4) {
    g.add(box(1.62, 0.58, 1.17, 0x263953, 0, h + 0.53, -0.17), box(1.66, 0.095, 1.23, 0xe2e8ee, 0, h + 0.85, -0.17));
    for (let j = 0; j < 5; j++) g.add(box(0.23, 0.24, 0.04, 0x86d2e8, -0.6 + j * 0.3, h + 0.54, 0.425));
  }
  if (level >= 5) {
    for (const x of [-0.5, 0.5]) {
      g.add(cyl(0.26, 0.28, 0.23, 0x15243a, x, h + 1, -0.19));
      const fan = new THREE.Group();
      fan.position.set(x, h + 1.13, -0.19);
      for (let j = 0; j < 3; j++) fan.add(box(0.42, 0.035, 0.06, 0x61d7ee).rotateY((j * Math.PI) / 3));
      fan.userData.spin = true;
      g.add(fan);
    }
    g.add(box(1.92, 0.052, 0.04, 0x55ddff, 0, h + 0.18, 0.604));
  }
}

function dispatchHub(g: any, warehouse: boolean, level: number) {
  if (!warehouse && level === 1) {
    neighbourhoodShop(g);
    return;
  }
  const h = (warehouse ? 0.94 : 0.64) + level * 0.11,
    steel = 0x263953,
    trim = warehouse ? 0xd47853 : 0xffba54;
  g.add(box(1.94, h, 1.42, steel, 0, 0.12 + h / 2, -0.17));
  g.add(box(2.02, 0.085, 1.52, 0xc7cbcc, 0, h + 0.16, -0.17));
  g.add(box(1.98, 0.09, 0.27, trim, 0, h + 0.048, 0.64));
  for (const x of [-0.91, 0, 0.91]) g.add(box(0.06, h, 0.06, 0xbfc4c8, x, 0.12 + h / 2, 0.56));
  for (const x of [-0.45, 0.45]) {
    g.add(box(0.76, h * 0.68, 0.045, 0x101d30, x, 0.12 + h * 0.34, 0.56));
    g.add(box(0.76, 0.045, 0.06, 0xffdc8b, x, h * 0.68 + 0.12, 0.58));
  }
  if (warehouse) {
    // Sawtooth roof and raised loading dock read clearly from the default view.
    for (let j = 0; j < 3; j++) {
      const roof = box(0.64, 0.07, 1.39, 0x668199, -0.63 + j * 0.63, h + 0.34, -0.17);
      roof.rotation.z = -0.34;
      g.add(roof);
    }
  } else {
    const canopy = box(1.96, 0.064, 0.58, trim, 0, h + 0.048, 0.64);
    canopy.rotation.x = 0.14;
    g.add(canopy);
    for (let j = 0; j < 4; j++) g.add(box(0.17, 0.07, 0.55, 0xffdfae, -0.78 + j * 0.48, h + 0.057, 0.64).rotateX(0.14));
    if (level < 4)
      for (let j = 0; j < 2; j++) g.add(box(0.48, 0.055, 0.85, 0x446488, -0.57 + j * 0.58, h + 0.23, -0.2));
    if (level < 4) g.add(cyl(0.215, 0.215, 0.2, 0x909ca4, 0.56, h + 0.295, -0.4, 12));
  }
  if (!warehouse && level >= 3) roboticDock(g, h, level);
  if (warehouse || level >= 3) {
    g.add(box(1.8, 0.12, 0.38, 0x687989, 0, 0.19, 0.82));
    for (let j = 0; j < 2; j++) {
      const parcel = box(0.24, 0.21, 0.24, 0xe7a96a, -0.4 + j * 0.8, 0.36, 0.83);
      parcel.userData.belt = j * 0.5;
      parcel.userData.period = level >= 5 ? 1800 : level >= 3 ? 2600 : 3800;
      g.add(parcel);
    }
  } else {
    g.add(box(1.76, 0.26, 0.14, trim, 0, 0.26, 0.63));
    scooter(g, -0.55, 0.89, trim, 0.16);
    scooter(g, 0.29, 0.89, 0xf46844, 0.16);
  }
}
function mkBld(b: any) {
  const T = THREE,
    g = new T.Group(),
    [a0, dk0] = B[b.t].col,
    TH0 = CTHF(cityOf(b.i) || S.city),
    a = mixc(a0, TH0.wall, b.t === 'hq' || b.t === 'sales' ? 0.38 : 0.2),
    dk = mixc(dk0, TH0.wall, 0.18),
    l: any = Math.max(1, b.lvl);
  g.add(rbox(2.15, 0.12, 2.15, 0xd8d2c4, 0, 0.06, 0, 0.04));
  if (b.queued && !b.lvl) {
    for (const z of [-0.72, 0.72]) {
      g.add(box(1.76, 0.14, 0.065, 0xffbb4d, 0, 0.32, z));
      for (const x of [-0.8, 0.8]) g.add(box(0.09, 0.42, 0.09, 0x36435c, x, 0.29, z));
    }
    g.add(box(0.7, 0.19, 0.55, 0xad805a, 0, 0.225, 0));
  } else if (!b.lvl) {
    g.add(box(1.8, 0.12, 1.8, 0x9a8f80, 0, 0.14, 0));
    scaffold(g, 1.7, 1.1);
    g.add(crane(2.4));
    const floors = [];
    for (let i = 0; i < 4; i++) {
      const deck = box(1.58, 0.22, 1.58, i === 3 ? 0xe9c486 : 0x58718e, 0, 0.33 + i * 0.25, 0);
      floors.push(deck);
      g.add(deck);
    }
    g.userData.floors = floors;
  } else if (b.t === 'farm' && facility(g, S.sector, l, { T, box, cyl, signBoard, scooter })) {
  } else if (S.sector === 'qcom' && (b.t === 'farm' || b.t === 'wh')) dispatchHub(g, b.t === 'wh', l);
  else if (
    b.t !== 'hq' &&
    (() => {
      try {
        return archBld(g, b, a, dk, l);
      } catch (e) {
        console.warn('building model', e);
        return false;
      }
    })()
  ) {
  } else if (b.t === 'hq') {
    /* h is the whole height; the glass shaft stops at sh, and the tower's floors stand on it (tower-floors.ts) */
    const h = bh(b),
      sh = h - towerH(b),
      br = b.i >= PLOT;
    g.add(rbox(1.95, 0.45, 1.95, 0xece6da, 0, 0.33, 0, 0.06));
    const fl = Math.max(2, Math.round(sh / 0.48));
    g.add(box(1.46, sh, 1.46, facade(5, fl, br ? '#416582' : '#203e5e', 0x334a63), 0, 0.55 + sh / 2, 0));
    for (let j = 1; j < fl; j++) g.add(box(1.49, 0.045, 1.49, 0x7691a6, 0, 0.55 + (sh * j) / fl, 0));
    for (const x of [-0.72, 0.72])
      for (const z of [-0.72, 0.72]) g.add(box(0.086, sh, 0.086, 0xe0bb85, x, 0.55 + sh / 2, z));
    if (h > sh)
      towerFloors(
        g,
        S.tower.f,
        0.55 + sh,
        (h - sh) / S.tower.f.length,
        { box, cyl, sign: signBoard, glow: floorGlow },
        LOWQ,
      );
    if (!br) {
      const crown = mat(0xffc472, { emissive: 0xff9c36, emissiveIntensity: 0.68, metalness: 0.18, roughness: 0.42 });
      g.userData.crown = crown;
      g.add(box(1.64, 0.067, 1.64, crown, 0, 0.49 + h, 0));
      for (const x of [-0.77, 0.77]) g.add(box(0.05, sh, 0.065, crown, x, 0.55 + sh / 2, 0.76));
    }
    g.add(box(1.62, 0.08, 1.62, C3(a).lerp(C3(0xffffff), 0.15), 0, 0.55 + h, 0));
    if (!br) {
      const bi = E.brandInfo(S);
      g.add(box(1.53, 0.1, 1.53, C3(bi.color), 0, 0.55 + sh - 0.12, 0));
      const sg = signBoard(bi.sign, bi.color, '#fff', 1.2, 0.36);
      sg.position.set(0, 0.55 + Math.min(sh * 0.5, 1.1), 0.77);
      g.add(sg);
    }
    g.add(rbox(1.1, 0.4, 1.1, C3(a).lerp(C3(0x222222), 0.1), 0, 0.75 + h, 0, 0.05));
    g.add(box(0.9, 0.39, 0.06, 0x1c304a, 0, 0.36, 0.99), box(1.26, 0.065, 0.4, 0xeeb661, 0, 0.58, 1.04));
    for (const x of [-0.37, 0, 0.37]) g.add(box(0.027, 0.4, 0.04, 0xffdb9a, x, 0.36, 1.03));
    if (b.lvl >= 4) {
      const hp = cyl(0.45, 0.45, 0.05, 0x3b3f45, 0, 0.98 + h, 0, 24);
      g.add(hp);
      g.add(
        meshAt(
          new T.CircleGeometry(0.3, 20),
          new T.MeshStandardMaterial({ map: signTex('H', '#3b3f45', '#ffd34d') }),
          0,
          1.01 + h,
          0,
          false,
        ).rotateX(-Math.PI / 2),
      );
    } else {
      waterTank(g, -0.3, 0.95 + h, 0.25);
      acUnit(g, 0.3, 0.95 + h, -0.2);
    }
    // Each successful introduction leaves a permanent enamel banner on the HQ facade.
    if (!br)
      for (let n = 0; n < Math.min(3, S.referrals?.stage || 0); n++) {
        const x = (n - 1) * 0.45,
          y = sh + 0.025;
        const enamel = [0x38bdea, 0xd16ca7, 0xffb340][n];
        g.add(box(0.34, 0.74, 0.065, enamel, x, y, 0.79), box(0.39, 0.05, 0.085, 0xffde9e, x, y + 0.38, 0.79));
        const star = box(0.155, 0.155, 0.04, 0xffefc1, x, y, 0.84);
        star.rotation.z = Math.PI / 4;
        g.add(star);
      }
    if (!br && S.listed) {
      const gold = mat(0xffca78, { emissive: 0xff9024, emissiveIntensity: 0.8 });
      for (const x of [-0.67, 0.67]) g.add(cyl(0.015, 0.035, 1.04, gold, x, h + 1.08, -0.63, 8));
      g.add(box(1.43, 0.055, 0.065, gold, 0, h + 1.54, -0.63));
    }
    flag(g, 0.62, 0.95 + h, 0.62);
    const sg = signBoard(br ? 'BRANCH' : 'HQ', a, '#fff', 0.9, 0.32);
    sg.position.set(0, 0.55 + sh - 0.25, 0.76);
    g.add(sg);
  } else if (b.t === 'sales') {
    const fl = 1 + Math.ceil(l / 2),
      h = fl * 0.42;
    g.add(
      box(
        1.7,
        0.5,
        1.5,
        [
          mat(a),
          mat(a),
          mat(0xb9b3a8),
          mat(0xb9b3a8),
          new T.MeshStandardMaterial({ color: 0x2c3e50, roughness: 0.15, metalness: 0.3 }),
          mat(a),
        ],
        0,
        0.37,
        0,
      ),
    );
    g.add(box(1.7, h, 1.5, facade(4, fl, tint(a, 0.45), 0xb9b3a8), 0, 0.62 + h / 2, 0));
    const aw = box(1.8, 0.06, 0.45, awning('#e8504a'), 0, 0.7, 0.95);
    aw.rotation.x = 0.25;
    g.add(aw);
    const sg = signBoard(SGN('sales', goods() ? 'SHOP' : 'SALES'), dk, '#fff', 1.2, 0.32);
    sg.position.set(0, 0.98, 0.76);
    g.add(sg);
    waterTank(g, 0.5, 0.62 + h, -0.3);
    acUnit(g, -0.4, 0.62 + h, 0.2);
  } else if (b.t === 'mkt') {
    const h = bh(b);
    g.add(box(1.2, h, 1.2, facade(3, Math.round(h / 0.45), tint(a, 0.45), 0xc9c2b4), 0, 0.12 + h / 2, 0));
    const bb = new T.Group();
    bb.add(box(0.06, 0.9, 0.06, 0x555, -0.7, 0.45, 0));
    bb.add(box(0.06, 0.9, 0.06, 0x555, 0.7, 0.45, 0));
    const bd = signBoard('ADS', a, '#fff', 1.7, 0.85);
    bd.position.set(0, 1.1, 0.04);
    bb.add(bd);
    bb.add(box(1.8, 0.92, 0.06, 0x333, 0, 1.1, 0));
    bb.position.set(0, 0.12 + h, 0);
    g.add(bb);
  } else if (b.t === 'farm') {
    const h = 0.55 + l * 0.16,
      gd = goods();
    g.add(
      box(
        1.9,
        h,
        1.6,
        [
          mat(0x9aa3ad),
          mat(0x9aa3ad),
          mat(0x7d858e),
          mat(0x7d858e),
          new T.MeshStandardMaterial({
            map: ctex(64, 64, (x: any) => {
              x.fillStyle = '#8f98a3';
              x.fillRect(0, 0, 64, 64);
              for (let i = 0; i < 64; i += 6) {
                x.fillStyle = '#737b85';
                x.fillRect(0, i, 64, 2);
              }
            }),
            roughness: 0.7,
          }),
          mat(0x9aa3ad),
        ],
        0,
        0.12 + h / 2,
        0,
      ),
    );
    if (gd) {
      g.add(box(0.9, 0.6, 0.05, 0x6f7780, 0, 0.42, 0.81));
      const tr = new T.Group();
      tr.add(rbox(0.5, 0.35, 0.35, 0xf2f2f2, 0, 0.32, 0, 0.04));
      tr.add(rbox(0.22, 0.28, 0.33, 0x2f80ed, 0.36, 0.28, 0, 0.04));
      [-0.15, 0.15, 0.38].forEach((x) =>
        [-0.18, 0.18].forEach((z) => tr.add(cyl(0.07, 0.07, 0.05, 0x222, x, 0.1, z, 10).rotateX(Math.PI / 2))),
      );
      tr.position.set(0.4, 0, 1.25);
      tr.rotation.y = Math.PI / 2;
      g.add(tr);
    } else {
      for (let i = 0; i < 3; i++) acUnit(g, -0.55 + i * 0.55, 0.12 + h, -0.3);
      const led = new T.MeshStandardMaterial({ color: 0x2ee6a0, emissive: 0x2ee6a0, emissiveIntensity: 1.5 });
      g.add(box(1.6, 0.04, 0.02, led, 0, 0.3 + h * 0.6, 0.81, false));
    }
  } else if (b.t === 'lab') {
    const h = 0.6 + l * 0.3;
    g.add(rbox(1.7, h, 1.5, 0xf4f6f8, 0, 0.12 + h / 2, 0, 0.12));
    g.add(box(1.72, h * 0.5, 1.2, facade(5, 2, tint(a, 0.55), 0xdfe3e6), 0, 0.12 + h * 0.45, 0));
    const dome = meshAt(
      new T.SphereGeometry(0.55, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2),
      new T.MeshStandardMaterial({ color: 0x9fd3ff, roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.7 }),
      0.3,
      0.12 + h,
      -0.2,
    );
    g.add(dome);
    g.add(box(0.03, 0.9, 0.03, 0x888, -0.55, 0.12 + h + 0.45, 0.4));
    const bl = new T.MeshStandardMaterial({ color: 0xff3b30, emissive: 0xff3b30, emissiveIntensity: 2 });
    const bp = meshAt(new T.SphereGeometry(0.05, 8, 6), bl, -0.55, 0.12 + h + 0.92, 0.4, false);
    bp.userData.blink = 1;
    g.add(bp);
  } else if (b.t === 'cafe') {
    g.add(rbox(1.2, 0.7, 0.9, 0xd98c4a, -0.2, 0.47, -0.3, 0.06));
    const roof = box(
      1.4,
      0.06,
      1.1,
      new T.MeshStandardMaterial({ color: 0x8fa3ad, metalness: 0.4, roughness: 0.5 }),
      -0.2,
      0.86,
      -0.25,
    );
    roof.rotation.x = -0.12;
    g.add(roof);
    const sg = signBoard((STALL as any)[CC()] || 'CAFE', dk, '#fff', 0.8, 0.26);
    sg.position.set(-0.2, 0.62, 0.16);
    g.add(sg);
    g.add(box(1.1, 0.32, 0.25, 0x7b4620, -0.2, 0.28, 0.3));
    const um = new T.Group();
    um.add(cyl(0.02, 0.02, 1, 0x5a3a1a, 0, 0.5, 0, 6));
    um.add(meshAt(new T.ConeGeometry(0.55, 0.3, 10), mat(0xffc928), 0, 1.05, 0));
    um.position.set(0.62, 0.12, 0.55);
    g.add(um);
    [
      [0.35, 0.75],
      [0.85, 0.2],
    ].forEach(([x, z]) => g.add(box(0.5, 0.06, 0.16, 0x8a5a2b, x, 0.32, z)));
    g.add(cyl(0.08, 0.06, 0.12, 0xc0c0c0, -0.4, 0.5, 0.3, 10));
  } else if (b.t === 'shield') {
    const h = 0.55 + l * 0.22;
    g.add(box(1.8, 0.18, 1.4, 0xe9e4da, 0, 0.21, 0));
    g.add(box(1.6, h, 1.1, 0xf6f3ec, 0, 0.3 + h / 2, -0.1));
    for (let i = 0; i < 5; i++) g.add(cyl(0.07, 0.08, h, 0xffffff, -0.64 + i * 0.32, 0.3 + h / 2, 0.55, 10));
    const ped = meshAt(new T.CylinderGeometry(0.01, 1.0, 0.4, 3, 1), mat(0xeee8dc), 0, 0.3 + h + 0.2, 0.2);
    ped.rotation.set(0, Math.PI / 2, 0);
    ped.scale.set(0.5, 1, 1.8);
    g.add(ped);
    g.add(box(1.7, 0.08, 1.25, 0xdcd5c6, 0, 0.3 + h + 0.02, 0));
    const sg = signBoard(SGN('shield', 'LEGAL'), a, '#fff', 0.8, 0.24);
    sg.position.set(0, 0.3 + h - 0.15, 0.62);
    g.add(sg);
  } else if (b.t === 'ai') {
    const h = 0.9 + l * 0.26;
    g.add(
      rbox(
        1.6,
        h,
        1.4,
        new T.MeshStandardMaterial({ color: mixc(a, 0x1a1440, 0.55), roughness: 0.2, metalness: 0.55 }),
        0,
        0.18 + h / 2,
        0,
        0.1,
      ),
    );
    for (let k = 1; k < Math.round(h / 0.3); k++) g.add(box(1.64, 0.04, 1.44, 0xcfc4ff, 0, 0.18 + k * 0.3, 0, false));
    const core = meshAt(
      new T.IcosahedronGeometry(0.3, 1),
      new T.MeshStandardMaterial({ color: 0xcfc4ff, emissive: 0x7a5cff, emissiveIntensity: 1.8 }),
      0,
      0.18 + h + 0.45,
      0,
      false,
    );
    core.userData.spin = 1;
    g.add(core);
    g.add(cyl(0.02, 0.02, 0.4, 0xcccccc, 0.6, 0.18 + h + 0.2, -0.4, 6));
    const sg = signBoard(SGN('ai', 'AI LAB'), a, '#fff', 0.9, 0.26);
    sg.position.set(0, 0.4, 0.72);
    g.add(sg);
  } else if (b.t === 'wh') {
    const h = 0.55 + l * 0.1;
    g.add(rbox(1.95, h, 1.5, 0xcaa56e, 0, 0.16 + h / 2, 0, 0.06));
    for (let k = 0; k < 3; k++) {
      const rf = box(0.7, 0.05, 1.55, 0x8f979c, -0.65 + k * 0.65, 0.2 + h + 0.1, 0);
      rf.rotation.z = -0.35;
      g.add(rf);
    }
    for (let k = 0; k < 3; k++) g.add(box(0.42, h * 0.7, 0.05, 0x5a4632, -0.6 + k * 0.6, 0.2 + h * 0.35, 0.76, false));
    g.add(box(0.5, 0.3, 0.45, 0xb5743f, 0.95, 0.3, 0.9));
    g.add(box(0.4, 0.25, 0.4, 0xd9a066, 0.55, 0.28, 1));
    const tr = new T.Group();
    tr.add(rbox(0.8, 0.35, 0.4, 0xf4f4f4, 0, 0.3, 0, 0.05));
    tr.add(rbox(0.3, 0.28, 0.38, 0x2f80ed, 0.5, 0.26, 0, 0.05));
    tr.position.set(-0.55, 0, 1.15);
    g.add(tr);
    const sg = signBoard(SGN('wh', 'STORE'), a, '#fff', 0.8, 0.22);
    sg.position.set(0, 0.2 + h - 0.12, 0.78);
    g.add(sg);
  } else if (b.t === 'hub') {
    const h = 0.8 + l * 0.24;
    g.add(
      rbox(
        1.5,
        h,
        1.3,
        new T.MeshStandardMaterial({ color: mixc(a, 0xffffff, 0.1), roughness: 0.25, metalness: 0.4 }),
        0,
        0.18 + h / 2,
        0,
        0.1,
      ),
    );
    for (let k = 1; k < Math.round(h / 0.28); k++) g.add(box(1.54, 0.04, 1.34, 0xe6fbff, 0, 0.18 + k * 0.28, 0, false));
    const hs = meshAt(new T.TorusGeometry(0.3, 0.06, 8, 18, Math.PI), mat(0x0f4f5c), 0, 0.18 + h + 0.34, 0);
    g.add(hs);
    g.add(box(0.14, 0.2, 0.14, 0x0f4f5c, -0.3, 0.18 + h + 0.24, 0));
    g.add(box(0.14, 0.2, 0.14, 0x0f4f5c, 0.3, 0.18 + h + 0.24, 0));
    g.add(cyl(0.02, 0.02, 0.5, 0xcccccc, 0.5, 0.18 + h + 0.25, 0.3, 6));
    const sg = signBoard(SGN('hub', '24x7'), dk, '#fff', 0.7, 0.24);
    sg.position.set(0, 0.45, 0.67);
    g.add(sg);
  } else if (b.t === 'acad') {
    const h = 0.55 + l * 0.12;
    g.add(box(1.8, 0.14, 1.4, 0xe9e1cf, 0, 0.21, 0));
    g.add(box(1.6, h, 1.1, 0xf2dfa8, 0, 0.28 + h / 2, -0.1));
    hip(g, 1.7, 1.2, 0.28 + h, 0.45, 0xb5532f);
    for (let i = 0; i < 4; i++) g.add(cyl(0.06, 0.07, h, 0xffffff, -0.5 + i * 0.33, 0.28 + h / 2, 0.5, 8));
    g.add(box(0.4, h + 0.7, 0.4, 0xf2dfa8, 0.6, 0.28 + (h + 0.7) / 2, -0.3));
    hip(g, 0.5, 0.5, 0.28 + h + 0.7, 0.3, 0xb5532f);
    const cl = meshAt(new T.CylinderGeometry(0.11, 0.11, 0.03, 16), mat(0xffffff), 0.6, 0.28 + h + 0.3, -0.08, false);
    cl.rotation.x = Math.PI / 2;
    g.add(cl);
    flag(g, -0.7, 0.28 + h + 0.35, -0.3);
    const sg = signBoard('ACADEMY', dk, '#fff', 0.8, 0.22);
    sg.position.set(-0.2, 0.34, 0.68);
    g.add(sg);
  } else if (b.t === 'gym') {
    g.add(cyl(1.0, 1.05, 0.1, 0x7fcf8a, 0, 0.17, 0, 28));
    g.add(meshAt(new T.TorusGeometry(0.92, 0.05, 6, 32), mat(0xd9694a), 0, 0.24, 0, false).rotateX(Math.PI / 2));
    const dm = meshAt(
      new T.SphereGeometry(0.62 + l * 0.03, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2),
      new T.MeshStandardMaterial({
        color: mixc(a, 0xffffff, 0.35),
        roughness: 0.3,
        metalness: 0.2,
        transparent: true,
        opacity: 0.88,
      }),
      0,
      0.22,
      0,
    );
    g.add(dm);
    for (let k = 0; k < 4; k++) {
      const ri = meshAt(new T.TorusGeometry(0.62 + l * 0.03, 0.012, 4, 20, Math.PI), mat(0xffffff), 0, 0.22, 0, false);
      ri.rotation.y = (k * Math.PI) / 4;
      g.add(ri);
    }
    [
      [0.75, 0.55],
      [-0.7, 0.6],
    ].forEach(([x, z]) => {
      const t = mkTree('palm', 0.4);
      t.position.set(x, 0.2, z);
      g.add(t);
    });
    g.add(box(0.5, 0.04, 0.2, 0x5aa0ff, 0.2, 0.22, 0.8, false));
    const sg = signBoard('FIT', dk, '#fff', 0.5, 0.2);
    sg.position.set(0, 0.3, 0.62);
    g.add(sg);
  } else if (b.t === 'studio') {
    const h = 0.7 + l * 0.18;
    g.add(rbox(1.5, h, 1.3, mat(a), 0, 0.18 + h / 2, 0, 0.08));
    g.add(box(1.6, 0.06, 1.4, 0xffffff, 0, 0.2 + h, 0));
    const bb = signBoard('BRAND', dk, '#fff', 1.4, 0.5);
    bb.position.set(0, 0.2 + h + 0.55, 0.1);
    g.add(bb);
    g.add(box(0.05, 0.5, 0.05, 0x555, -0.6, 0.2 + h + 0.25, 0.1));
    g.add(box(0.05, 0.5, 0.05, 0x555, 0.6, 0.2 + h + 0.25, 0.1));
    [-0.55, 0.55].forEach((x) => {
      const sp = meshAt(
        new T.ConeGeometry(0.18, 0.9, 10, 1, true),
        new T.MeshBasicMaterial({ color: 0xfff2b0, transparent: true, opacity: 0.18, side: T.DoubleSide }),
        x,
        0.9,
        0.9,
        false,
      );
      sp.rotation.x = 0.5;
      g.add(sp);
      g.add(cyl(0.05, 0.07, 0.12, 0x222, x, 0.22, 0.9, 8));
    });
    const sg = signBoard('STUDIO', a, '#fff', 0.8, 0.22);
    sg.position.set(0, 0.4, 0.67);
    g.add(sg);
  }
  if (b.t === 'ai' && b.lvl) {
    // One status light per trained team. Amber means trained, cyan means serving.
    for (const [j, role] of ['eng', 'rep', 'sup'].entries()) {
      if (!S.campus?.['bot' + role]) continue;
      const active = !S.campus.off?.[role] && st(role) > 0;
      const col = active ? 0x6ae9ff : 0xffc067;
      g.add(box(0.32, 0.33, 0.18, 0x162438, -0.44 + j * 0.44, 0.29, 0.87));
      for (let n = 0; n < 3; n++) g.add(box(0.23, 0.026, 0.03, col, -0.44 + j * 0.44, 0.21 + n * 0.08, 0.967));
    }
  }
  if (b.lvl && !g.userData.roof)
    try {
      backOf(g, b);
    } catch (e) {
      console.warn('back wall', e);
    }
  if (b.lvl && !g.userData.roof)
    try {
      decor(g, b);
    } catch (e) {
      console.warn('decor', e);
    }
  if (b.lvl && !b.up && (b.t === 'hq' || b.t === 'sales')) cityTopper(g, b, a);
  if (b.lvl) {
    const top =
      b.t === 'hq'
        ? bh(b) + 1.35
        : b.t === 'mkt'
          ? bh(b) + 1.8
          : b.t === 'farm'
            ? g.userData.roof || (S.sector === 'qcom' ? 1.38 + l * 0.11 + (l >= 4 ? 1.04 : 0) : 1.3)
            : b.t === 'cafe'
              ? 1.4
              : b.t === 'lab'
                ? bh(b) + 1.3
                : bh(b) + 1;
    const sp = new T.Sprite(new T.SpriteMaterial({ map: glyphTex(bglyph(b.t), dk) }));
    sp.scale.set(0.55, 0.55, 1);
    sp.position.set(0, top, 0);
    sp.userData.glyph = 1;
    sp.visible = W.glyphOn !== false;
    g.add(sp);
    if (b.lvl > 1) {
      const lv = new T.Sprite(new T.SpriteMaterial({ map: lvTex(b.lvl), depthTest: false, transparent: true }));
      lv.scale.set(0.36, 0.36, 1);
      lv.position.set(0.32, top + 0.24, 0);
      lv.renderOrder = 11;
      g.add(lv);
    }
  }
  if ((b.up && b.lvl) || (b.t === 'hq' && b.i < PLOT && towerBusy())) g.add(crane(bh(b) + 1.4));
  if (b.up) {
    const progress = new THREE.Group();
    const y = b.lvl ? bh(b) + 1.95 : 2.7;
    progress.add(box(1.84, 0.13, 0.08, 0x132036, 0, 0, 0, false));
    const bar = box(1.76, 0.087, 0.09, 0xffc064, 0, 0, 0, false);
    progress.add(bar);
    progress.position.y = y;
    g.add(progress);
    g.userData.progress = { group: progress, bar };
    if (b.lvl) {
      const wrap = wrapUp(b.t === 'hq' ? 2.02 : 1.96, Math.max(0.9, bh(b) + 0.2));
      g.add(wrap);
      g.userData.wrap = wrap;
    }
  }
  const [x, z] = tilePos(b.i);
  g.position.set(x, 0.22, z);
  g.userData.i = b.i;
  return g;
}
function lvTex(n: any) {
  return (
    W.tex['lv' + n] ||
    (W.tex['lv' + n] = ctex(64, 64, (x: any) => {
      x.fillStyle = '#ffc928';
      x.beginPath();
      x.arc(32, 32, 29, 0, Math.PI * 2);
      x.fill();
      x.strokeStyle = '#3b2600';
      x.lineWidth = 4;
      x.stroke();
      x.fillStyle = '#3b2600';
      x.font = '38px "Atkinson Hyperlegible Next",Impact,sans-serif';
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      x.fillText(String(n), 32, 35);
    }))
  );
}
function neighbourhood(city: string, R: number) {
  const T = THREE,
    station = new T.Group();
  W.wild.add(station);
  const metro = [
    'Bengaluru',
    'Hyderabad',
    'Mumbai',
    'Delhi NCR',
    'Chennai',
    'London',
    'New York',
    'Dubai',
    'Marina Bay',
  ].includes(city);
  const paint: Record<string, number> = {
    Bengaluru: 0x9958c9,
    Hyderabad: 0x3588bd,
    Mumbai: 0x384e82,
    London: 0xd04444,
    'New York': 0xf0ba46,
    Dubai: 0x1496ba,
  };
  const stripe = paint[city] || 0x297b93;
  W.localTrain = null;
  if (metro) {
    const span = 2 * ((GW * SP) / 2 + 2),
      z = R + 1.8;
    // Elevated line behind the boulevard. Keep the landmark forecourt clear.
    station.position.set(-z, 0, 0);
    station.rotation.y = Math.PI / 2;
    station.add(box(span, 0.23, 1.08, 0x98a2b4, 0, 2.28, 0), box(span, 0.07, 0.85, 0x384359, 0, 2.43, 0));
    for (let j = -30; j <= 30; j += 6) station.add(box(0.42, 2, 0.55, 0x9296a1, j, 1.2, 0));
    const train = new T.Group();
    for (let j = -1; j <= 1; j++) {
      const x = j * 2.58;
      train.add(
        rbox(2.51, 0.72, 0.72, 0xe7e9ed, x, 2.85, 0, 0.11),
        box(2.46, 0.27, 0.73, 0x18304c, x, 2.92, 0),
        box(2.45, 0.115, 0.74, stripe, x, 2.69, 0),
      );
      for (const a of [-0.73, 0, 0.73]) train.add(box(0.092, 0.33, 0.75, 0xa7bbca, x + a, 2.9, 0));
    }
    station.add(train);
    W.localTrain = train;
  }
  // Warm pools of light mark the crossings in each city.
  for (const x of [-1, 1])
    for (const z of [-1, 1]) {
      const px = x * (R + 1.2),
        pz = z * (R + 1.2);
      W.wild.add(
        cyl(0.035, 0.06, 1.84, 0x354258, px, 1.1, pz, 6),
        box(0.45, 0.08, 0.12, 0x354258, px - x * 0.19, 2, pz),
        box(0.23, 0.07, 0.15, W.lampMat, px - x * 0.3, 1.95, pz),
        lampPool(px - x * 0.3, pz, 2.1),
      );
    }
}

function studioAnnex(id: string) {
  const g = new THREE.Group(),
    steel = 0x20324a,
    brass = 0xe1a25f;
  g.add(
    box(1.88, 0.12, 1.93, 0xa89e94, 0, 0.06, 0),
    box(1.84, 1.17, 0.11, steel, 0, 0.7, -0.85),
    box(1.9, 0.11, 1.02, steel, 0, 1.35, -0.42),
    box(1.94, 0.042, 0.1, brass, 0, 1.315, 0.1),
  );
  for (const side of [-1, 1]) {
    g.add(
      box(0.09, 1.25, 0.1, steel, side * 0.85, 0.72, 0.03),
      box(0.08, 1.1, 0.78, 0xae6e52, side * 0.85, 0.66, -0.44),
    );
  }
  for (let j = 0; j < 5; j++) g.add(box(0.24, 0.03, 0.78, 0x486586, -0.64 + 0.32 * j, 1.43, -0.4));
  // Keep the equipment below the awning and clear of the upstairs expansion.
  const light = box(1.46, 0.045, 0.09, 0xffdfa6, 0, 1.245, -0.12, false);
  light.material = light.material.clone();
  light.material.emissive.setHex(0xffb85a);
  light.material.emissiveIntensity = 0.65;
  g.add(light);
  if (id === 'coffee') {
    // Copper drum with a rotating cooling tray and bagged beans at the counter.
    const copper = 0xb96536;
    g.add(
      box(1.52, 0.4, 0.44, 0x68432d, 0, 0.32, 0.06),
      box(1.6, 0.07, 0.5, 0xeab879, 0, 0.55, 0.06),
      cyl(0.23, 0.23, 0.42, copper, -0.38, 0.84, -0.18).rotateX(Math.PI / 2),
      cyl(0.175, 0.175, 0.055, steel, -0.38, 0.84, 0.05).rotateX(Math.PI / 2),
      cyl(0.16, 0.066, 0.17, brass, -0.38, 1.13, -0.18),
      cyl(0.2, 0.18, 0.08, copper, -0.38, 0.63, 0.27),
      cyl(0.17, 0.17, 0.015, 0x472519, -0.38, 0.676, 0.27),
    );
    const rake = box(0.32, 0.026, 0.04, 0xffdb95, -0.38, 0.7, 0.27);
    g.userData.rake = rake;
    g.add(rake);
    for (const x of [0.13, 0.36, 0.59])
      g.add(
        box(0.17, 0.28, 0.13, 0xd7a567, x, 0.73, 0.13),
        box(0.12, 0.09, 0.016, steel, x, 0.73, 0.202),
        box(0.17, 0.035, 0.05, 0x92533a, x, 0.88, 0.13),
      );
  } else if (id === 'health') {
    // Examination couch, a privacy screen, a vital-sign monitor and a lit cross.
    g.add(
      box(0.76, 0.9, 0.05, 0xb9e0db, -0.36, 0.59, -0.57),
      box(0.66, 0.22, 0.45, 0x538a9a, -0.37, 0.27, 0.1),
      rbox(0.8, 0.12, 0.48, 0xe3f0eb, -0.37, 0.43, 0.1, 0.035),
      rbox(0.22, 0.115, 0.4, 0x8bbecb, -0.62, 0.53, 0.1, 0.035),
      box(0.15, 0.53, 0.04, 0xef8867, -0.35, 0.81, -0.52),
      box(0.53, 0.15, 0.04, 0xef8867, -0.35, 0.81, -0.52),
      box(0.56, 0.46, 0.46, 0xd4ece8, 0.44, 0.35, 0.06),
      box(0.49, 0.35, 0.08, steel, 0.44, 0.78, 0.04),
    );
    for (let i = 0; i < 6; i++)
      g.add(box(0.045, [0.04, 0.09, 0.23, 0.13, 0.04, 0.05][i], 0.025, 0x66f4c9, 0.27 + i * 0.067, 0.78, 0.1));
  } else if (id === 'solar') {
    const panel = new THREE.Group();
    panel.add(box(1.4, 0.86, 0.07, 0x9bbfda));
    for (let y = -1; y <= 1; y++)
      for (let x = -2; x <= 2; x++) panel.add(box(0.246, 0.247, 0.026, 0x244782, x * 0.27, y * 0.27, 0.05));
    panel.position.set(0, 0.76, -0.08);
    panel.rotation.x = -0.51;
    g.add(panel, box(0.18, 0.51, 0.18, steel, 0, 0.35, -0.17), box(1.19, 0.09, 0.59, brass, 0, 0.17, -0.06));
    for (const x of [-0.55, 0.55])
      g.add(box(0.25, 0.27, 0.22, 0xe8e6d5, x, 0.26, 0.51), box(0.14, 0.065, 0.03, 0x39bcac, x, 0.32, 0.63));
  } else if (id === 'prop') {
    // Architectural maquette, landscaped paths and a model tower under construction.
    g.add(
      box(1.44, 0.3, 0.62, steel, 0, 0.27, 0.04),
      box(1.55, 0.08, 0.79, 0x94ad85, 0, 0.46, 0.04),
      box(1.52, 0.02, 0.085, 0xf9ddba, 0, 0.51, 0.26),
    );
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * 0.35,
        h = [0.32, 0.63, 0.48, 0.22][i];
      g.add(box(0.27, h, 0.31, 0xf3e6cf, x, 0.5 + h / 2, -0.032), box(0.29, 0.04, 0.34, brass, x, 0.5 + h, -0.032));
      for (let y = 0.58; y < 0.48 + h; y += 0.12) g.add(box(0.21, 0.05, 0.024, 0x437692, x, y, 0.129));
    }
  } else if (id === 'edtech') {
    g.add(box(1.42, 0.72, 0.07, brass, 0, 0.81, -0.49), box(1.34, 0.65, 0.05, 0x1c4851, 0, 0.81, -0.44));
    for (let i = 0; i < 4; i++)
      g.add(
        box(0.46 - i * 0.06, 0.024, 0.018, 0xeadfc1, -0.3, 0.98 - i * 0.095, -0.4),
        box(0.084, 0.08 + i * 0.08, 0.02, 0xffc768, 0.14 + i * 0.125, 0.6 + i * 0.04, -0.4),
      );
    for (const x of [-0.41, 0.41])
      g.add(
        box(0.5, 0.3, 0.31, steel, x, 0.27, 0.09),
        box(0.59, 0.07, 0.36, brass, x, 0.45, 0.1),
        box(0.27, 0.032, 0.18, 0xfff5da, x, 0.51, 0.12),
        box(0.32, 0.22, 0.25, 0x568aa1, x, 0.23, 0.51),
      );
  } else if (id === 'agri') {
    for (let j = 0; j < 2; j++)
      for (let i = 0; i < 3; i++) {
        const x = (i - 1) * 0.48,
          z = 0.35 - j * 0.43,
          y = 0.24 + j * 0.22;
        g.add(
          box(0.45, 0.23 + j * 0.44, 0.39, 0xaa703e, x, y, z),
          box(0.46, 0.046, 0.4, 0xd4a06a, x, 0.34 + j * 0.44, z),
        );
        for (let k = -1; k <= 1; k++)
          g.add(
            cyl(0.061, 0.09, 0.13, [0xd95738, 0x81bd60, 0xffcb52][(i + j) % 3], x + k * 0.118, 0.41 + j * 0.44, z, 6),
          );
      }
  } else if (['chips', 'shoes', 'skincare', 'razor'].includes(id)) {
    g.add(box(1.56, 0.38, 0.55, 0x805438, 0, 0.31, 0.04));
    for (const y of [0.53, 0.9]) {
      g.add(box(1.55, 0.065, 0.55, brass, 0, y, 0.04));
      for (let i = 0; i < 5; i++) {
        const x = (i - 2) * 0.29,
          color = [0xfbcd75, 0x9cd4cd, 0xe57453][i % 3];
        if (id === 'shoes')
          g.add(
            rbox(0.246, 0.083, 0.14, color, x, y + 0.1, 0.12, 0.028),
            box(0.24, 0.027, 0.144, 0xfff3e1, x, y + 0.057, 0.12),
            box(0.104, 0.08, 0.138, color, x - 0.065, y + 0.16, 0.12),
          );
        else if (id === 'razor')
          g.add(box(0.048, 0.18, 0.055, steel, x, y + 0.13, 0.13), box(0.16, 0.06, 0.069, 0xc9dfef, x, y + 0.23, 0.13));
        else if (id === 'skincare')
          g.add(cyl(0.07, 0.08, 0.18, color, x, y + 0.13, 0.13), cyl(0.04, 0.04, 0.05, steel, x, y + 0.245, 0.13));
        else
          g.add(
            box(0.214, 0.23, 0.16, color, x, y + 0.15, 0.13).rotateZ(i % 2 ? 0.08 : -0.08),
            box(0.128, 0.068, 0.026, 0xffefc3, x, y + 0.145, 0.217),
          );
      }
    }
  } else if (id === 'ev' || id === 'qcom' || id === 'food' || id === 'logistics') {
    g.add(box(1.45, 0.31, 0.42, steel, 0, 0.27, -0.29), box(1.53, 0.06, 0.45, brass, 0, 0.45, -0.29));
    for (let j = 0; j < 3; j++) {
      const x = j * 0.43 - 0.43;
      if (id === 'ev')
        g.add(
          box(0.3, 0.55, 0.25, 0x455978, x, 0.76, -0.28),
          box(0.19, 0.088, 0.025, 0x84efc8, x, 0.93, -0.145),
          box(0.19, 0.24, 0.03, 0x273a4f, x, 0.68, -0.145),
        );
      else if (id === 'food')
        g.add(
          cyl(0.175, 0.155, 0.18, 0xe5dbbe, x, 0.58, -0.22),
          cyl(0.105, 0.18, 0.075, 0xb5c6cc, x, 0.71, -0.22),
          cyl(0.043, 0.043, 0.05, steel, x, 0.77, -0.22),
        );
      else if (id === 'qcom')
        g.add(
          box(0.33, 0.34, 0.32, [0xffc452, 0x46a5a5, 0xe07145][j], x, 0.66, -0.24),
          box(0.18, 0.045, 0.026, steel, x, 0.74, -0.07),
        );
      else g.add(box(0.31, 0.24, 0.32, 0xdfb26b, x, 0.6, -0.28), box(0.082, 0.25, 0.33, 0xf3d5a5, x, 0.6, -0.28));
    }
    scooter(g, -0.43, 0.55, brass, 0.18);
    scooter(g, 0.27, 0.51, 0xd75f42, 0.18);
  } else if (id === 'upi') {
    g.add(box(1.39, 0.42, 0.48, 0x476689, 0, 0.33, 0.04), box(1.54, 0.07, 0.56, brass, 0, 0.57, 0.04));
    for (const x of [-0.42, 0.42]) {
      g.add(
        box(0.33, 0.52, 0.085, steel, x, 0.878, 0.03),
        box(0.27, 0.39, 0.02, 0xd7f3f3, x, 0.91, 0.08),
        box(0.175, 0.043, 0.014, 0x339b95, x, 0.83, 0.1),
        box(0.049, 0.15, 0.014, 0x339b95, x, 0.89, 0.1),
      );
    }
    g.add(cyl(0.14, 0.15, 0.22, 0xe1eaea, 0, 0.723, 0.1), cyl(0.128, 0.128, 0.044, 0x26a6a8, 0, 0.854, 0.1));
  } else {
    g.add(box(1.48, 0.1, 0.55, brass, 0, 0.55, -0.14));
    for (const x of [-0.42, 0.42])
      g.add(
        box(0.08, 0.44, 0.4, steel, x, 0.33, -0.16),
        box(0.075, 0.25, 0.08, steel, x, 0.68, -0.22),
        box(0.55, 0.36, 0.085, steel, x, 0.86, -0.22),
        box(0.5, 0.3, 0.016, 0x7fb6e6, x, 0.86, -0.17),
        box(0.32, 0.035, 0.13, 0x3a4862, x, 0.63, 0.02),
        rbox(0.34, 0.32, 0.35, 0xa05c48, x, 0.28, 0.46, 0.05),
      );
  }
  g.position.x = 1.84;
  return g;
}
function mkHome() {
  const T = THREE,
    g = new T.Group();
  g.add(
    box(2.1, 0.1, 1.9, 0xb0b2b8, 0, 0.05, 0),
    box(1.7, 0.85, 1.4, 0xb46449, 0, 0.52, -0.1),
    box(1.5, 0.7, 1.2, 0xebcda5, 0, 1.3, -0.15),
  );
  for (const y of [0.53, 1.32]) {
    g.add(box(0.055, 0.49, 1, 0x264059, y < 1 ? 0.86 : 0.76, y, -0.13));
    for (let i = 0; i < 5; i++) g.add(box(0.08, 0.54, 0.04, 0xd69b65, y < 1 ? 0.88 : 0.78, y, -0.6 + i * 0.23));
  }
  g.add(box(1.9, 0.07, 0.36, 0x223048, 0, 0.89, 0.69), box(1.7, 0.032, 0.04, 0xffcd79, 0, 0.85, 0.85));
  g.add(box(1.76, 0.06, 1.46, 0xd9c49c, 0, 0.97, -0.1));
  g.add(box(1.56, 0.06, 1.26, 0xcab389, 0, 1.68, -0.15));
  for (let i = 0; i < 4; i++) g.add(box(0.05, 0.22, 0.05, 0xd9c49c, -0.75 + i * 0.5, 1.82, 0.45));
  g.add(box(1.56, 0.04, 0.04, 0xd9c49c, 0, 1.93, 0.45));
  waterTank(g, 0.5, 1.71, -0.4);
  g.add(box(0.36, 0.6, 0.05, 0x7b4620, -0.4, 0.4, 0.61, false));
  g.add(box(0.42, 0.34, 0.04, 0x253c58, 0.35, 0.62, 0.61, false));
  g.add(box(0.4, 0.3, 0.04, 0x253c58, 0.3, 1.35, 0.46, false));
  for (let i = 0; i < 6; i++) g.add(box(0.095, 0.04, 1.06, 0x8f4e3e, -0.71 + i * 0.21, 1.735, -0.13));
  const sc = new T.Group();
  sc.add(rbox(0.55, 0.2, 0.18, 0xe8504a, 0, 0.32, 0, 0.05));
  sc.add(box(0.06, 0.3, 0.06, 0x333, 0.24, 0.5, 0));
  sc.add(box(0.25, 0.05, 0.05, 0x333, 0.24, 0.66, 0));
  [-0.2, 0.22].forEach((x) => sc.add(cyl(0.1, 0.1, 0.06, 0x222, x, 0.16, 0, 12).rotateX(Math.PI / 2)));
  sc.position.set(1.25, 0, 0.75);
  sc.rotation.y = -0.4;
  g.add(sc);
  [
    [-1.2, 0.75],
    [-0.95, 0.85],
  ].forEach(([x, z]) => {
    g.add(cyl(0.12, 0.09, 0.18, 0xb5743f, x, 0.14, z, 10));
    g.add(meshAt(new T.IcosahedronGeometry(0.17, 0), mat(0x3fa34a), x, 0.36, z));
  });
  /* the founder's first base sits on the HQ plot in the middle of the city (it was a fixed tile from the 14×14 grid, which lands in a far corner now) */ const [
    x,
    z,
  ] = tilePos(E.HQI);
  g.position.set(x + PITCH / 2, 0.22, z + PITCH / 2);
  g.scale.setScalar(1.5);
  g.userData.land = 'home';
  return g;
}
function mkLand(k: any) {
  const T = THREE,
    L = LANDS[k],
    g = new T.Group();
  let top = 3;
  if (k === 'gov') {
    g.add(box(4, 0.3, 3, 0xd9cdb8, 0, 0.15, 0));
    g.add(box(3.4, 2, 2.2, facade(6, 3, '#fbf6ea', 0xe0d6c2), 0, 1.3, -0.1));
    for (let i = 0; i < 6; i++) g.add(cyl(0.12, 0.13, 1.8, 0xffffff, -1.4 + i * 0.56, 1.2, 1.15, 10));
    g.add(box(3.7, 0.25, 2.5, 0xe0d6c2, 0, 2.4, 0));
    g.add(meshAt(new T.SphereGeometry(0.8, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat(0xe9a23b), 0, 2.5, 0));
    flag(g, 1.4, 2.5, 0);
    top = 4.6;
  }
  if (k === 'vc') {
    const glass = new T.MeshStandardMaterial({
      map: winTex(5, 22, false, '#294a66'),
      emissiveMap: winTex(5, 22, true, '#294a66'),
      emissive: 0xffffff,
      emissiveIntensity: 0,
      roughness: 0.12,
      metalness: 0.6,
    });
    W.winMats.push(glass);
    g.add(box(2.6, 10, 2.6, [glass, glass, mat(0x2f3a44), mat(0x2f3a44), glass, glass], 0, 5, 0));
    g.add(box(2.8, 0.3, 2.8, 0xdfefff, 0, 10.1, 0));
    g.add(box(1.4, 0.8, 1.4, 0x2f3a44, 0, 10.6, 0));
    g.add(box(0.05, 1.6, 0.05, 0xcccccc, 0, 11.8, 0));
    top = 12.4;
  }
  if (k === 'rival') {
    const m = facade(5, 14, '#7a1f1c', 0x5a1715);
    g.add(box(2.8, 7, 2.8, m, 0, 3.5, 0));
    g.add(box(3, 0.35, 3, 0x5a1715, 0, 7.15, 0));
    const sg = signBoard('RIVAL', '#e8504a', '#fff', 2, 0.6);
    sg.position.set(0, 6.3, 1.42);
    g.add(sg);
    top = 8.4;
  }
  if (k === 'rail') {
    g.add(box(6, 1.7, 2.2, facade(10, 2, '#f2c48d', 0xb5412d), 0, 0.85, 0));
    g.add(box(6.4, 0.3, 2.6, 0xb5412d, 0, 1.85, 0));
    const cl = meshAt(new T.CylinderGeometry(0.38, 0.38, 0.08, 20), mat(0xffffff), 0, 1.3, 1.13, false);
    cl.rotation.x = Math.PI / 2;
    g.add(cl);
    g.add(box(40, 0.06, 0.14, 0x777777, 0, 0.06, -2.1, false));
    g.add(box(40, 0.06, 0.14, 0x777777, 0, 0.06, -2.7, false));
    for (let i = -19; i <= 19; i += 0.8) g.add(box(0.12, 0.04, 0.9, 0x5a4632, i, 0.03, -2.4, false));
    const tr = new T.Group();
    [0, 1, 2].forEach((n) => {
      tr.add(rbox(2.4, 0.8, 0.7, n ? 0x1f6fd1 : 0xe8504a, n * 2.55, 0.55, 0, 0.12));
      tr.add(box(2.2, 0.22, 0.72, 0xdfefff, n * 2.55, 0.7, 0, false));
    });
    tr.position.set(-30, 0, -2.4);
    tr.userData.train = 1;
    g.add(tr);
    g.userData.train = tr;
    top = 3.2;
  }
  const lb = label(
    k === 'rail'
      ? {
          in: 'Railway Station',
          uk: 'Railway Station',
          us: 'Union Station',
          sg: 'MRT Station',
          ae: 'Metro Station',
          ng: 'Rail Terminal',
        }[CC() as 'in'] || L.n
      : L.n,
  );
  lb.position.set(0, top, 0);
  g.add(lb);
  const mk = new T.Sprite(new T.SpriteMaterial({ map: markTex(), depthTest: false, transparent: true }));
  mk.scale.set(0.9, 0.9, 1);
  mk.position.set(0, top + 1, 0);
  mk.visible = false;
  mk.renderOrder = 11;
  mk.userData.by = top + 1;
  g.add(mk);
  g.userData.mark = mk;
  g.position.set(L.x, 0, L.z);
  g.rotation.y = Math.atan2(-L.x, -L.z);
  g.userData.land = k;
  return g;
}
// The boulevard follows the next purchasable ring. Everything outside is decorative.
function districtRadius(ring: number) {
  return Math.min(14.9 + OFS, (ring + 2) * SP + 1.55);
}
function district(c: string, ring: number) {
  const R = districtRadius(ring),
    T = THREE,
    th = CTHF(c);
  W.roadRadius = R;
  const parts: any[] = [],
    trees: any[] = [],
    lit: any[] = [];
  /* which building a part belongs to, so a plot is cleared whole and never leaves an awning behind */
  let bay: number[] | null = null;
  const block = (x: number, y: number, z: number, w: number, h: number, d: number, color: number) =>
    parts.push([x, y, z, w, h, d, color, bay]);
  const edge = (GW * SP) / 2;
  const real = hasMap(c);
  if (R > edge - 2) {
    W.roadRadius = 14.9 + OFS;
    if (real) realCity(c, W.roadRadius);
    return;
  }
  const stone = 0xaaa9ac,
    asphalt = ASPHALT,
    cream = 0xffe6bb,
    ink = 0x253751;
  /* once the city is fought over, every roof and awning wears the colour of whoever holds that district (turf.ts) */
  const sides = turfSides(),
    held = (x: number, z: number, was: number) => {
      const s = sides && sides[Turf.slice(x, z)];
      return s === 'you' || s === 'rival' ? TURF_PAINT[s] : was;
    };
  const seed = lcg(Array.from(String(c || 'City')).reduce((s, k) => s + k.charCodeAt(0), 31));
  for (const sign of [-1, 1]) {
    for (const swap of [false, true]) {
      const add = (x: number, y: number, z: number, w: number, h: number, d: number, col: number) =>
        swap ? block(z, y, x, d, h, w, col) : block(x, y, z, w, h, d, col);
      add(0, 0.204, sign * R, 2 * R + 1.9, 0.046, 1.9, asphalt);
      add(0, 0.23, sign * (R + 1.23), 2 * R + 3, 0.1, 0.56, stone);
      add(0, 0.23, sign * (R - 1.19), 2 * R - 1.9, 0.1, 0.46, stone);
      for (let j = -R + 2; j < R - 1; j += 1.34) add(j, 0.237, sign * R, 0.65, 0.014, 0.058, cream);
      for (const end of [-1, 1])
        for (let j = -3; j <= 3; j++) add(end * (R - 1.52), 0.24, sign * R + j * 0.24, 0.56, 0.016, 0.115, 0xe8dfcc);
      for (let j = -R + 2.4; j < R - 2; j += 1.48) {
        add(j, 0.285, sign * (R - 1.19), 0.028, 0.01, 0.45, 0x727888);
        add(j, 0.285, sign * (R + 1.23), 0.028, 0.01, 0.54, 0x727888);
      }
      // Two shelters facing the bus lane. Leave the other streets open.
      if (!swap) {
        const z = sign * (R + 1.23);
        add(0, 1.19, z, 1.94, 0.085, 0.64, 0x315679);
        add(0, 0.48, z, 1.34, 0.12, 0.31, 0xd9904a);
        for (const x of [-0.81, 0.81]) add(x, 0.72, z, 0.06, 0.92, 0.06, 0x29415b);
        add(0, 1.09, z - sign * 0.27, 1.67, 0.11, 0.05, 0xffce75);
        if (!RM && !LOWQ && !W.capped) {
          const rider = mkWalker(sign > 0 ? 0xf0b750 : 0x75bcec);
          rider.position.set(0.46 * sign, 0.28, sign * (R + 0.99));
          rider.scale.setScalar(0.9);
          W.wild.add(rider);
          W.platforms.push({ rider, sign, boarding: 0, wait: 0, walk: 1 });
        }
      }
      // Shaded promenades with flowering trees, spaced away from intersections.
      for (let j = -R + 2; j < R - 1; j += 2.7) {
        if (!swap && Math.abs(j) < 1.4) {
          seed();
          seed();
          continue;
        }
        const z = sign * (R + 1.24),
          y = 1.18 + seed() * 0.32;
        add(j, 0.73, z, 0.12, 0.95, 0.12, 0x634841);
        trees.push([swap ? z : j, y, swap ? j : z, 0.58, 0.62, 0.57, seed() < 0.2 ? 0xe58b66 : 0x397366]);
      }
      /* a city with a map of its own has its own houses (city-map.ts) */
      for (let row = R + 3.5; !real && row < edge - 1.55; row += 4.4) {
        for (let j = -row + 1.9; j <= row - 1.8; j += 4.15) {
          if (swap && Math.abs(j) > row - 3.9) continue;
          if (!swap && sign < 0 && Math.abs(j) < 6 && row < R + 8) continue;
          const z = sign * row;
          bay = swap ? [z, j] : [j, z];
          const high = sign < 0 && (swap || j < 0);
          // Leave one bay in six for a pocket park or plaza, away from the tracks.
          if (seed() < 0.17) {
            add(j, 0.22, z, 3.87, 0.08, 3.85, 0x547766);
            for (const a of [-1, 1]) {
              add(j + a, 0.62, z, 0.18, 0.92, 0.18, 0x633c34);
              trees.push([
                swap ? z : j + a,
                1.45,
                swap ? j + a : z,
                0.85,
                0.95,
                0.88,
                a > 0 ? 0x37695e : 0xb96949,
                bay,
              ]);
              add(j, 0.31, z + a, 0.5, 0.12, 0.26, 0xf8d7ae);
            }
            continue;
          }
          const gulf = ['Dubai', 'Abu Dhabi', 'Dubai Marina'].includes(c);
          const brick = ['London', 'Manchester', 'Edinburgh'].includes(c);
          const floors = 1 + Math.floor(seed() * (high ? (gulf ? 8 : brick ? 3 : 5) : 2)),
            h = 0.74 * floors;
          const color = brick
            ? 0x9e5d4e
            : gulf
              ? 0xd6b282
              : mixc([0xb4604b, 0x637896, 0xe2b684, 0x8c91a1][Math.floor(seed() * 4)], th.wall, 0.25);
          add(j, 0.23, z, 3.92, 0.1, 3.88, 0x939399);
          add(j, 0.29 + h / 2, z, 2.95, h, 2.85, color);
          for (let n = 0; n < floors; n++) {
            add(j, 0.65 + n * 0.74, z, 2.98, 0.39, 2.88, seed() < 0.14 ? 0xeeac64 : ink);
            /* about two floors in five have someone home after dark: those window bands go to a batch of their own
               that glows at night (W.bandMat). Chosen from the position, not the seed, so the street keeps its layout. */
            if (Math.abs(Math.round(j * 3 + row * 5) + n * 3 + (swap ? 1 : 0) + (sign > 0 ? 2 : 0)) % 5 < 2)
              lit.push(parts.pop());
          }
          add(j, 0.33 + h, z, 3.13, 0.13, 3.04, swap ? held(z, j, 0xd5ccbb) : held(j, z, 0xd5ccbb));
          if (brick || seed() < 0.34) {
            for (let p = 0; p < 3; p++)
              add(j, 0.5 + h + 0.22 * p, z, 2.9, 0.23, 2.72 - 0.88 * p, brick ? 0x394452 : 0x9d5546);
            add(j + 0.92, 0.99 + h, z, 0.28, 0.62, 0.28, color);
          } else if (gulf || seed() < 0.5) {
            add(j, 0.72 + h, z, 1.99, 0.7, 1.9, ink);
            add(j, 1.11 + h, z, 2.14, 0.09, 2.1, color);
            for (const x of [-1.32, 0, 1.32]) add(j + x, 0.26 + h / 2, z - sign * 1.46, 0.075, h, 0.085, 0xceb999);
          } else {
            add(j - 0.53, 0.59 + h, z, 0.91, 0.42, 0.85, 0x758194);
            add(j + 0.61, 0.48 + h, z, 0.77, 0.18, 1.97, 0x426580);
          }
          {
            const awning = seed() < 0.48 ? 0xdb865b : 0xfac460;
            add(j, 0.96, z - sign * 1.54, 2.18, 0.09, 0.54, swap ? held(z, j, awning) : held(j, z, awning));
          }
        }
      }
    }
  }
  bay = null;
  /* the window bands that light up: by day they look like every other band; at night loop3D turns their glow up
     with the other windows (it is in W.winMats). Kept in W.tex so a rebuilt street reuses it. */
  bandMat();
  if (real) realCity(c, R);
  // Three draw calls for the entire street, including distant facades.
  /* a landmark needs its plot: every house and garden on it goes, whole. The street, its trees and its shelters stay */
  const plots = landmarkSpots().map((s) => spotAt(s.a, R)),
    onPlot = (p: any[]) => p[7] && plots.some(([a, b]) => Math.hypot(p[7][0] - a, p[7][1] - b) < CLEAR);
  for (const all of [parts, trees, lit]) {
    const list = plots.length ? all.filter((p) => !onPlot(p)) : all;
    if (!list.length) continue;
    const batch = new T.InstancedMesh(
      all === trees ? new T.IcosahedronGeometry(1, 0) : new T.BoxGeometry(),
      all === lit ? W.tex.bandMat : new T.MeshStandardMaterial({ roughness: 0.85 }),
      list.length,
    );
    const m = new T.Matrix4();
    list.forEach(([x, y, z, w, h, d, col], i) => {
      batch.setMatrixAt(i, m.makeScale(w, h, d).setPosition(x, y, z));
      batch.setColorAt(i, new T.Color(col));
    });
    batch.castShadow = !LOWQ;
    batch.receiveShadow = true;
    W.wild.add(batch);
  }
}
/* the streets between the blocks of the campus, and on into the town (streets.ts), in two batches */
function layStreets(c: string, owned: number) {
  const T = THREE,
    R = W.roadRadius,
    real = hasMap(c),
    { boxes, lamps, leaves } = streets({
      lawn: mixc(lawnOf(c), 0x8d7f5c, 0.09),
      R,
      owned,
      out: real ? town(R) : 0,
      keep: [[0, -R - 5, 7.5], ...landmarkSpots().map((s) => [...spotAt(s.a, R), CLEAR] as [number, number, number])],
    });
  /* warm light on the four corners round headquarters */
  if (owned >= 1)
    for (const x of [-LINE, LINE])
      for (const z of [-LINE, LINE]) {
        const pool = lampPool(x, z, 1.7);
        pool.position.y = 0.245;
        W.wild.add(pool);
      }
  for (const list of [boxes, lamps, leaves]) {
    if (!list.length) continue;
    const batch = new T.InstancedMesh(
        list === leaves ? new T.IcosahedronGeometry(1, 0) : new T.BoxGeometry(),
        list === lamps ? bandMat() : new T.MeshStandardMaterial({ roughness: 0.9 }),
        list.length,
      ),
      m = new T.Matrix4(),
      col = new T.Color();
    list.forEach(([x, y, z, w, h, d, k], i) => {
      batch.setMatrixAt(i, m.makeScale(w, h, d).setPosition(x, y, z));
      batch.setColorAt(i, col.set(k));
    });
    batch.castShadow = list === leaves;
    batch.receiveShadow = true;
    W.wild.add(batch);
  }
}
/** Land nobody has built on: rough grass in the city's own tone. */
const lawnOf = (c: any) =>
  mixc(W.skin === 'classic' || !W.skin ? 0x7f9762 : (W.skinP || SKIN.classic).ground, CTHF(c).t[0], 0.3);
function bandMat() {
  if (!W.tex.bandMat) {
    W.tex.bandMat = new THREE.MeshStandardMaterial({ roughness: 0.85, emissive: 0x8f5d24, emissiveIntensity: 0 });
    W.winMats.push(W.tex.bandMat);
  }
  return W.tex.bandMat;
}
/* ---------- the real city round the campus (city-geo.ts says where, city-map.ts draws it) ----------
   Close, it is the neighbourhood over the campus wall. Far (W.wide), it is the board the fight is played on. */
function realCity(c: string, R: number) {
  const v = S.phase === 'hq' ? turfNow() : null,
    home = homeNow(),
    /* in the garage the streets are the first few districts, and part of each still belongs to nobody. An online business
       fights over groups of customers: its city is drawn as a city, with nobody's colours on it */
    list =
      home && !home.online && home.city === c
        ? home.list.map((d: any) => ({ ...d, share: d.mine, them: d.theirs, locked: d.in ? 0 : -1 }))
        : v && !v.remote && v.city === c
          ? v.list
          : null;
  /* the water of the last drawing is gone: its ripples are not moved any more */
  W.geoW = W.geoW.filter((m: any) => !(W.realWater || []).includes(m));
  const n = W.geoW.length;
  W.real = cityMap(
    {
      T: THREE,
      low: LOWQ,
      still: RM,
      box,
      cyl,
      mat,
      mix: mixc,
      water: waterMat,
      lit: bandMat(),
      bake: (g: any) => bake(THREE, g),
    },
    c,
    R,
    list &&
      list.map((d: any) => ({
        side: d.side === 'you' || d.side === 'rival' ? d.side : 'open',
        share: d.share,
        them: d.them,
        locked: d.locked,
        next: d.next && (home ? true : v.in <= 2),
        n: d.n,
      })),
    {
      ground: mixc(CTHF(c).t[0], 0xe9dfc8, 0.35),
      wall: CTHF(c).wall,
      you: TURF_PAINT.you,
      rival: TURF_PAINT.rival,
      co: S.co || '',
      home: c === S.city,
    },
    landmarkSpots().map((s) => spotAt(s.a, R)),
    CLEAR,
    E.campusIn(c),
  );
  W.realWater = W.geoW.slice(n);
  W.wild.add(W.real.g);
  W.wide = null;
}
/** The direction of a district from the campus: its real bearing where the city has a map, one of eight otherwise. */
const bearing = (c: any, i: number) => layout(c)?.sites[i]?.a ?? (i * Math.PI) / 4;
/* stand back far enough and the neighbourhood becomes the map: names, flags, the rival's push, and shadows to its edge */
function setWide(on: boolean) {
  W.wide = on;
  W.real?.wide(on);
  const m = W.real?.lm,
    far = on && m;
  (W.nearTags || []).forEach((o: any) => (o.visible = !on));
  if (W.lm) {
    if (far && !W.lm.userData.near) {
      W.lm.userData.near = [W.lm.position.clone(), W.lm.rotation.y, W.lm.scale.x];
      W.lm.position.set(m[0], 0.2, m[1]);
      W.lm.scale.setScalar(vcity() === 'Bengaluru' ? 1.05 : 1.25);
      W.lm.rotation.y = 0.35;
    } else if (!on && W.lm.userData.near) {
      const [p, y, k] = W.lm.userData.near;
      W.lm.position.copy(p);
      W.lm.rotation.y = y;
      W.lm.scale.setScalar(k);
      W.lm.userData.near = null;
    }
    W.lm.children.forEach((o: any) => o.isSprite && (o.visible = !on));
  }
  const s = W.sun.shadow.camera,
    h = on ? 98 : 30 + OFS;
  Object.assign(s, { left: -h, right: h, top: h, bottom: -h, near: on ? -150 : 1, far: on ? 220 : 110 });
  s.updateProjectionMatrix();
  /* one dot of shadow now covers half a metre of roof: without the wider margin every flat street gets stripes */
  W.sun.shadow.normalBias = on ? 0.5 : 0.02;
  W.sun.shadow.bias = on ? -0.002 : -0.0004;
  /* the ground is a few thin sheets on top of each other: from far away they only stay in order when nothing is drawn right in front of the camera */
  W.cam.near = on ? 40 : Math.max(0.1, W.dist * 0.06);
  W.cam.far = on ? 1000 : 600;
  W.cam.updateProjectionMatrix();
  W.ground.scale.setScalar(on ? 4 : 1);
  if (!on) {
    W.sky.position.set(0, 0, 0);
    W.sc.fog.near = W.goalDist * 1.3;
    W.sc.fog.far = W.goalDist * 3.6;
  }
  document
    .querySelectorAll<HTMLElement>('.wctl-city .wctl-lbl')
    .forEach((b) => (b.textContent = !on ? 'City' : S.phase === 'garage' ? 'Garage' : 'Campus'));
  W.clouds.forEach((o: any) => (o.visible = !on));
}
/** From here on the view is the whole city. */
const WIDEFROM = 125;
const cityDist = () => standBack((W.width || 16) / (W.height || 9));
const maxDist = () => (W.real ? cityDist() * 1.2 : 160);
function vidhanaSoudha() {
  const g = new THREE.Group(),
    stone = 0xe3c297,
    trim = 0xffedce,
    shade = 0x604637;
  g.add(box(10, 0.35, 3.4, stone, 0, 0.18, 0), box(9.7, 2.45, 2.7, stone, 0, 1.54, 0));
  for (const side of [-1, 1]) {
    for (let k = 0; k < 6; k++) g.add(box(0.34, 1.68, 0.07, shade, side * (1.91 + k * 0.49), 1.48, 1.36));
    for (const z of [-1, 1]) {
      g.add(cyl(0.64, 0.72, 3, stone, side * 4.56, 1.72, z, 12));
      g.add(cyl(0.76, 0.76, 0.16, trim, side * 4.56, 3.2, z, 12));
      domeAt(g, 0.58, side * 4.56, 3.3, z, trim);
    }
  }
  for (const y of [0.54, 1.45, 2.61, 2.85]) g.add(box(9.74, 0.12, 2.93, trim, 0, y, 0));
  g.add(box(3.45, 3.22, 3.18, stone, 0, 1.94, 0), box(3.31, 2.32, 0.08, shade, 0, 1.94, 1.62));
  for (let i = 0; i < 8; i++) {
    g.add(cyl(0.105, 0.135, 2.4, trim, -1.47 + i * 0.42, 1.95, 1.91, 8));
    g.add(box(3.55, 0.1, 1.34 - i * 0.15, stone, 0, 0.38 + i * 0.098, 2.27 - i * 0.075));
  }
  g.add(box(3.88, 0.23, 3.89, trim, 0, 3.26, 0.19), cyl(1.15, 1.34, 0.8, stone, 0, 3.94, 0, 16));
  domeAt(g, 1.15, 0, 4.36, 0, trim);
  return stonework(g);
}
const landmarkNames: Record<string, string> = {
  Bengaluru: 'Vidhana Soudha',
  Hyderabad: 'Charminar',
  Mumbai: 'Gateway of India',
  'Delhi NCR': 'India Gate',
  Chennai: 'Marina Lighthouse',
  Kolkata: 'Victoria Memorial',
  Jaipur: 'Hawa Mahal',
  London: 'Elizabeth Tower',
  'New York': 'Empire State Building',
  Dubai: 'Burj Khalifa',
  'Marina Bay': 'Marina Bay Sands',
};
// The opening is part of the silhouette, with a real soffit visible from either side.
function archSpan(width: number, height: number, depth: number, rise: number, col: number, pointed = false) {
  const s = new THREE.Shape(),
    r = width / 2;
  s.moveTo(-r, 0);
  if (pointed) {
    s.bezierCurveTo(-r, rise * 0.6, -r * 0.4, rise * 0.75, 0, rise);
    s.bezierCurveTo(r * 0.4, rise * 0.75, r, rise * 0.6, r, 0);
  } else s.bezierCurveTo(-r, rise * 1.333, r, rise * 1.333, r, 0);
  s.lineTo(r, height);
  s.lineTo(-r, height);
  s.closePath();
  return meshAt(
    new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 12 }),
    mat(col),
    0,
    0,
    -depth / 2,
  );
}
// Bake the static stonework by material so the extra detailing costs a handful of draws.
function stonework(group: any) {
  const batches = new Map<any, number[]>();
  for (const part of group.children) {
    const geo = part.geometry,
      attr = geo.attributes.position,
      index = geo.index;
    part.updateMatrix();
    const points = batches.get(part.material) || [],
      v = new THREE.Vector3();
    for (let i = 0; i < (index ? index.count : attr.count); i++) {
      v.fromBufferAttribute(attr, index ? index.getX(i) : i).applyMatrix4(part.matrix);
      points.push(v.x, v.y, v.z);
    }
    batches.set(part.material, points);
    geo.dispose();
  }
  group.clear();
  for (const [material, points] of batches) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
    geo.computeVertexNormals();
    group.add(meshAt(geo, material));
  }
  return group;
}
function charminar() {
  const g = new THREE.Group(),
    stone = 0xe6c997,
    cream = 0xffebc7,
    shadow = 0x63483d,
    brass = 0xd49043;
  for (let side = 0; side < 4; side++) {
    const angle = (side * Math.PI) / 2;
    const front = (m: any, x: number, y: number, z: number) => {
      m.rotation.y = angle;
      m.position.set(x * Math.cos(angle) + z * Math.sin(angle), y, z * Math.cos(angle) - x * Math.sin(angle));
      g.add(m);
    };
    front(archSpan(3.2, 2.1, 0.48, 1.45, stone, true), 0, 1.48, 1.86);
    for (const x of [-1.78, 1.78]) front(box(0.36, 3.58, 0.48, stone), x, 1.79, 1.86);
    for (let j = -3; j <= 3; j++) {
      front(box(0.29, 0.42, 0.06, shadow), j * 0.4, 3.24, 2.11);
      front(archSpan(0.29, 0.21, 0.08, 0.15, cream, true), j * 0.4, 3.29, 2.12);
    }
    front(box(4, 0.16, 0.65, cream), 0, 3.62, 1.87);
    front(box(4, 0.09, 0.58, brass), 0, 2.95, 1.87);
  }
  for (const x of [-1.94, 1.94])
    for (const z of [-1.94, 1.94]) {
      g.add(cyl(0.36, 0.53, 6.31, stone, x, 3.16, z, 12));
      for (const y of [2.9, 3.7, 4.96, 6.16]) {
        g.add(cyl(0.56, 0.42, 0.19, cream, x, y, z, 12), cyl(0.56, 0.56, 0.075, brass, x, y + 0.12, z, 12));
      }
      for (let j = 0; j < 8; j++) {
        const a = (j * Math.PI) / 4;
        g.add(cyl(0.055, 0.055, 0.82, cream, x + 0.44 * Math.cos(a), 5.61, z + 0.44 * Math.sin(a), 6));
      }
      g.add(cyl(0.38, 0.38, 0.34, cream, x, 6.42, z, 12));
      domeAt(g, 0.43, x, 6.58, z, stone, brass);
    }
  return stonework(g);
}
function ceremonialGate(mumbai: boolean) {
  const g = new THREE.Group(),
    stone = mumbai ? 0xc9955d : 0xddab82,
    trim = mumbai ? 0xfad699 : 0xf7d1a3,
    dark = 0x885937;
  const gap = mumbai ? 2.8 : 2.28,
    depth = mumbai ? 2.48 : 1.85,
    width = mumbai ? 5.7 : 5.1;
  const lintel = archSpan(gap, 2.04, depth, 1.59, stone, mumbai);
  lintel.position.y = 3.24;
  g.add(lintel);
  for (const sign of [-1, 1]) {
    const x = (sign * (width + gap)) / 4,
      leg = (width - gap) / 2;
    g.add(box(leg, 5.28, depth, stone, x, 2.64, 0));
    for (const y of [0.16, 0.56, 3.2, 4.95]) g.add(box(leg + 0.13, y < 0.2 ? 0.32 : 0.12, depth + 0.15, trim, x, y, 0));
    if (mumbai) {
      const wing = sign * 3.63,
        side = archSpan(1.56, 1.44, 1.87, 1.12, stone, true);
      side.position.set(wing, 1.75, -0.935);
      g.add(side, box(0.7, 3.2, 2.08, stone, sign * 4.76, 1.6, 0), box(2.4, 0.19, 2.25, trim, sign * 3.99, 3.28, 0));
      for (const z of [-1.12, 1.12]) {
        g.add(cyl(0.34, 0.42, 5.9, stone, x, 2.95, z, 10));
        for (const y of [3.2, 5.1, 5.92]) g.add(cyl(0.49, 0.48, 0.17, trim, x, y, z, 10));
        domeAt(g, 0.41, x, 6.01, z, trim, dark);
      }
    }
  }
  g.add(box(width + 0.32, 0.22, depth + 0.32, trim, 0, 5.39, 0), box(width, 0.62, depth, stone, 0, 5.81, 0));
  if (mumbai) {
    for (const z of [-1.25, 1.25]) for (let j = -5; j <= 5; j++) g.add(box(0.18, 0.39, 0.08, dark, j * 0.31, 5.8, z));
    g.add(box(width + 0.1, 0.15, depth + 0.15, trim, 0, 6.19, 0));
  } else {
    g.add(
      box(5.76, 0.22, 2.41, trim, 0, 6.22, 0),
      box(4.38, 0.44, 1.94, stone, 0, 6.55, 0),
      box(3.12, 0.44, 1.64, stone, 0, 6.99, 0),
      cyl(1.04, 0.78, 0.25, trim, 0, 7.33, 0, 20),
    );
    for (const z of [-0.94, 0.94]) g.add(box(1.8, 0.4, 0.08, dark, 0, 5.81, z));
  }
  return stonework(g);
}
function mkLandmark(type: any) {
  const nm = mkMon(type);
  if (nm) return nm;
  const T = THREE,
    g = new T.Group(),
    stone = 0xe9dcc0,
    red = 0xb5412d;
  if (type === 'charminar') return charminar();
  if (type === 'dome') {
    g.add(box(9, 2.6, 3.4, 0xd9d2c3, 0, 1.3, 0));
    g.add(box(3.4, 2, 3.4, 0xd9d2c3, 0, 3.6, 0));
    g.add(meshAt(new T.SphereGeometry(1.4, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat(0xcfc6b0), 0, 4.6, 0));
    for (let i = 0; i < 6; i++) g.add(cyl(0.15, 0.15, 2.4, 0xffffff, -2.5 + i, 1.2, 1.85, 8));
  }
  if (type === 'gateway' || type === 'arch') return ceremonialGate(type === 'gateway');
  if (type === 'clock') {
    g.add(box(6.5, 2.6, 2.6, red, 0, 1.3, 0));
    g.add(box(1.6, 6.5, 1.6, red, 0, 3.25, 0));
    g.add(box(1.9, 0.5, 1.9, 0xffffff, 0, 6.6, 0));
    const c = meshAt(new T.CylinderGeometry(0.55, 0.55, 0.1, 20), mat(0xffffff), 0, 5.4, 0.82, false);
    c.rotation.x = Math.PI / 2;
    g.add(c);
  }
  if (type === 'fort') {
    g.add(box(9, 2.6, 0.9, 0x8a5a2b, 0, 1.3, 0));
    [-4.5, 4.5].forEach((x) => g.add(cyl(1, 1.1, 3.2, 0x7b4620, x, 1.6, 0, 12)));
    g.add(box(1.6, 2, 1, 0x3b2a1a, 0, 1, 0.1, false));
  }
  return g;
}
function setLandmark(c: any) {
  if (!W.on) return;
  if (c) applyCityTheme(c);
  const p = CITYP[c] || {};
  if (W.lmCity === c) return;
  W.lmCity = c;
  if (W.lm) {
    W.geoFx = W.geoFx.filter((f: any) => !f.o || !W.lm.getObjectById(f.o.id));
    drop(W.sc, W.lm);
  }
  W.lm = null;
  if (!c) return;
  const G = GC[c] || {},
    m = (G.mons && G.mons[0]) || ['arch', LMPOS.x, LMPOS.z, 1.5, 7],
    sc = m[3] || 1.5,
    g = c === 'Bengaluru' ? vidhanaSoudha() : mkLandmark(m[0]);
  g.scale.setScalar(sc);
  const lb = label(landmarkNames[c] || c + (p.st ? ' · ' + p.st : ''), '#101d34', '#ffda92', 0.62);
  lb.position.set(0, (m[4] || 7) + 0.2, 0);
  lb.scale.multiplyScalar((1 / sc) * 1.5);
  g.add(lb);
  g.position.set(m[1], 0, m[2]);
  g.rotation.y = m[5] != null ? m[5] : Math.atan2(-m[1], -m[2]);
  W.sc.add(g);
  W.lm = g;
  g.userData.origin = [...g.position.toArray(), sc, g.rotation.y];
  g.traverse((o: any) => {
    if (o.userData.vane) W.geoFx.push({ k: 'vane', o });
    if (o.userData.wheel) W.geoFx.push({ k: 'wheel', o });
  });
}
/* ---- city geography: every city gets its own sea, river, lake, hills and monuments instead of a plain green square ---- */
const lcg = (s: any) => () => (s = (s * 9301 + 49297) % 233280) / 233280;
const SAND = 0xe6d3a0;
const GC: any = {
  Mumbai: {
    sea: ['b', 'l'],
    D: 48,
    seaC: 0x2b8fb8,
    mons: [
      ['gateway', -36, -32, 1.25, 8],
      ['cst', 28, -38, 1.3],
      ['seaLink', -30, -118, 1, 0, 0],
    ],
    boats: 'sail',
    palms: 1,
    umb: 1,
  },
  Chennai: {
    sea: ['r'],
    D: 48,
    seaC: 0x2f93b5,
    mons: [
      ['lighthouse', 38, -24, 1.5, 9],
      ['gopuram', -14, -44, 1.6],
    ],
    boats: 'fish',
    palms: 1,
    umb: 1,
    wide: 1,
  },
  Kochi: {
    sea: ['b'],
    D: 48,
    seaC: 0x2a9aa8,
    riv: [
      {
        p: [
          [-84, -30],
          [-64, 10],
          [-58, 45],
          [-72, 92],
        ],
        w: 12,
        c: 0x3f8f9a,
        boat: 'house',
      },
    ],
    mons: [
      ['fishnet', -16, -40, 1.5, 6],
      ['fishnet', 10, -41, 1.3],
    ],
    boats: 'sail',
    palms: 1,
  },
  Hyderabad: {
    lake: [{ x: -58, z: -32, rx: 21, rz: 14, c: 0x3a9bb0 }],
    hill: { a: [0, 360], r: [58, 96], n: 34, h: [3, 7], c: 0x8a7766, c2: 0x6f5f52, k: 'dome' },
    mons: [
      ['charminar', 28, -40, 1.6, 8],
      ['buddha', -58, -32, 1.3, 7],
    ],
  },
  Bengaluru: {
    lake: [{ x: 52, z: -34, rx: 16, rz: 11, c: 0x4aa3a0 }],
    mons: [
      ['dome', -32, -38, 1.7, 7],
      ['techpark', 40, 30, 1, 0],
      ['techpark', -46, 28, 0.9, 0],
    ],
  },
  'Delhi NCR': {
    riv: [
      {
        p: [
          [80, -122],
          [70, -52],
          [66, 10],
          [74, 82],
          [86, 132],
        ],
        w: 14,
        c: 0x6f8f82,
      },
    ],
    mons: [
      ['arch', -6, -44, 1.8, 8],
      ['redfort', -48, -26, 1.4],
      ['lotus', 44, -36, 1.2],
    ],
  },
  Pune: {
    hill: { a: [215, 325], r: [78, 98], n: 14, h: [9, 18], c: 0x6e9a4e, c2: 0x8a8a5a },
    riv: [
      {
        p: [
          [-90, 92],
          [-62, 52],
          [-56, 0],
          [-76, -50],
          [-112, -96],
        ],
        w: 9,
        c: 0x5f95a0,
      },
    ],
    mons: [
      ['fort', -30, -40, 1.5, 7],
      ['dome', 34, -38, 1],
    ],
  },
  Kolkata: {
    riv: [
      {
        p: [
          [84, -130],
          [66, -60],
          [58, -10],
          [62, 40],
          [78, 100],
        ],
        w: 18,
        c: 0x7d8f6c,
      },
    ],
    mons: [
      ['victoria', -30, -42, 1.8, 9],
      ['howrah', 60, -8, 1.5, 0, 0],
    ],
  },
  Ahmedabad: {
    riv: [
      {
        p: [
          [-84, -110],
          [-66, -40],
          [-60, 20],
          [-74, 80],
          [-94, 140],
        ],
        w: 16,
        c: 0x6f9aa4,
      },
    ],
    lake: [{ x: 44, z: -38, rx: 14, rz: 14, c: 0x4aa3a8 }],
    mons: [['jali', -26, -40, 1.6, 8]],
  },
  Jaipur: {
    hill: { a: [190, 350], r: [70, 96], n: 18, h: [11, 20], c: 0xb08d58, c2: 0x8f7447 },
    lake: [{ x: 48, z: -38, rx: 12, rz: 8, c: 0x4f9aa6 }],
    mons: [
      ['hawa', -10, -44, 1.7, 9],
      ['fort', -48, -30, 1.3],
    ],
  },
  Lucknow: {
    riv: [
      {
        p: [
          [82, -100],
          [64, -40],
          [62, 20],
          [76, 92],
        ],
        w: 11,
        c: 0x6c9a90,
      },
    ],
    mons: [
      ['rumi', -28, -40, 1.7, 8],
      ['dome', 38, -38, 1.2],
    ],
  },
  Indore: {
    mons: [
      ['rajwada', -26, -40, 1.6, 8],
      ['clock', 32, -38, 1.2],
    ],
  },
  Chandigarh: {
    hill: { a: [225, 315], r: [82, 102], n: 14, h: [16, 26], c: 0x4f7f55, c2: 0x6a9a62 },
    lake: [{ x: 50, z: -34, rx: 18, rz: 10, c: 0x4a9db0 }],
    mons: [
      ['openhand', -28, -40, 1.5, 9],
      ['secretariat', -52, 0, 1.2],
    ],
  },
  Coimbatore: {
    hill: { a: [180, 360], r: [68, 96], n: 22, h: [18, 32], c: 0x3f7d4a, c2: 0x2f6a40 },
    riv: [
      {
        p: [
          [-92, 52],
          [-64, 10],
          [-68, -40],
          [-102, -92],
        ],
        w: 7,
        c: 0x5aa0a0,
      },
    ],
    mons: [['adiyogi', -28, -42, 1.6, 9]],
  },
  Bhubaneswar: {
    lake: [{ x: -54, z: -30, rx: 14, rz: 11, c: 0x3f9fae, rect: 1 }],
    mons: [
      ['lingaraj', 22, -42, 1.7, 9],
      ['lingaraj', -10, -52, 1],
    ],
  },
  Nagpur: {
    lake: [{ x: 50, z: -34, rx: 18, rz: 11, c: 0x48a3a8 }],
    orange: [-58, 16],
    mons: [['stupa', -30, -40, 1.7, 7]],
  },
};
GC['Bengaluru'].orange = null;
Object.assign(GC, {
  'San Francisco': {
    sea: ['b', 'l'],
    D: 48,
    seaC: 0x3a7fa0,
    hill: { a: [300, 400], r: [70, 96], n: 16, h: [8, 15], c: 0x8a9a62, c2: 0x9aa86e },
    mons: [
      ['goldengate', -32, -74, 1.15, 13, 0],
      ['transamerica', 30, -38, 1.3, 11],
    ],
    boats: 'sail',
  },
  'New York': {
    sea: ['b'],
    D: 48,
    seaC: 0x40708a,
    riv: [
      {
        p: [
          [86, -130],
          [70, -60],
          [64, 0],
          [70, 70],
          [84, 130],
        ],
        w: 14,
        c: 0x4f7d92,
      },
    ],
    mons: [
      ['empire', -26, -40, 1.3, 16],
      ['liberty', -40, -70, 1.3, 9],
      ['empire', 36, -36, 1],
    ],
    boats: 'fish',
  },
  Austin: {
    riv: [
      {
        p: [
          [-110, -40],
          [-50, -50],
          [0, -58],
          [60, -52],
          [120, -40],
        ],
        w: 12,
        c: 0x4f8fa0,
      },
    ],
    mons: [['capitol', -24, -40, 1.5, 9]],
  },
  Seattle: {
    sea: ['l'],
    D: 48,
    seaC: 0x3f7895,
    hill: { a: [200, 330], r: [80, 100], n: 12, h: [18, 30], c: 0xe8eef2, c2: 0x8a9aa8 },
    mons: [['needle', -28, -36, 1.4, 14]],
    boats: 'sail',
  },
  Miami: {
    sea: ['r'],
    D: 48,
    seaC: 0x2fb0c0,
    mons: [
      ['decohotel', 30, -38, 1.3, 7],
      ['decohotel', -26, -40, 1.1],
    ],
    boats: 'sail',
    palms: 1,
    umb: 1,
    wide: 1,
  },
  Boston: { sea: ['r'], D: 48, seaC: 0x3f7a92, mons: [['statehouse', -26, -40, 1.4, 8]], boats: 'sail' },
  London: {
    riv: [
      {
        p: [
          [-120, -34],
          [-60, -48],
          [0, -40],
          [50, -56],
          [120, -44],
        ],
        w: 16,
        c: 0x5f7f8a,
        boat: 'fish',
      },
    ],
    mons: [
      ['bigben', -30, -62, 1.4, 15],
      ['eye', 22, -66, 1.2, 12, 0],
    ],
  },
  Edinburgh: {
    hill: { a: [200, 300], r: [70, 90], n: 10, h: [10, 18], c: 0x6a7a5a, c2: 0x7a8a66 },
    mons: [['fort', -28, -42, 1.6, 8]],
  },
  'Marina Bay': {
    sea: ['b'],
    D: 48,
    seaC: 0x2f9ab0,
    mons: [
      ['mbs', -14, -36, 1.2, 12],
      ['supertree', 36, -34, 1.2],
    ],
    boats: 'sail',
    palms: 1,
  },
  'Raffles Place': {
    riv: [
      {
        p: [
          [-110, -60],
          [-50, -52],
          [0, -56],
          [60, -50],
          [120, -62],
        ],
        w: 12,
        c: 0x3f8fa0,
        boat: 'fish',
      },
    ],
    mons: [
      ['empire', -24, -38, 1.1, 13],
      ['mbs', 40, -80, 0.9],
    ],
  },
  Dubai: {
    sea: ['b'],
    D: 48,
    seaC: 0x29a6b8,
    hill: { a: [150, 390], r: [74, 100], n: 22, h: [3, 6], c: 0xe3c78e, c2: 0xd6b77a, k: 'dome' },
    mons: [
      ['burj', -26, -30, 1.3, 22],
      ['sail', 36, -60, 1.2, 10],
    ],
    boats: 'sail',
    palms: 1,
  },
  'Dubai Marina': {
    sea: ['b'],
    D: 48,
    seaC: 0x29a6b8,
    hill: { a: [150, 390], r: [74, 100], n: 22, h: [3, 6], c: 0xe3c78e, c2: 0xd6b77a, k: 'dome' },
    mons: [['burj', -26, -30, 0.9, 15]],
    boats: 'sail',
    palms: 1,
    umb: 1,
  },
  'Abu Dhabi': {
    sea: ['l'],
    D: 48,
    seaC: 0x2fa0b4,
    hill: { a: [150, 390], r: [74, 100], n: 22, h: [3, 6], c: 0xe3c78e, c2: 0xd6b77a, k: 'dome' },
    mons: [['mosque', -24, -40, 1.4, 8]],
    boats: 'sail',
    palms: 1,
  },
  Lagos: {
    sea: ['b'],
    D: 48,
    seaC: 0x3f8f9a,
    riv: [
      {
        p: [
          [-120, 40],
          [-70, 30],
          [-60, -10],
          [-90, -40],
        ],
        w: 20,
        c: 0x4f8f8a,
      },
    ],
    mons: [
      ['longbridge', -62, 0, 1, 0, Math.PI / 2],
      ['empire', 28, -38, 0.9, 10],
    ],
    boats: 'fish',
    palms: 1,
  },
  Chicago: {
    sea: ['r'],
    D: 48,
    seaC: 0x3f7fa8,
    mons: [
      ['willis', -24, -40, 1.2, 16],
      ['empire', 34, -38, 0.9],
    ],
    boats: 'sail',
  },
  'Los Angeles': {
    sea: ['l'],
    D: 48,
    seaC: 0x2f8fb8,
    hill: { a: [240, 330], r: [72, 96], n: 14, h: [8, 16], c: 0xb5a06a, c2: 0x9a8a5a },
    mons: [
      ['observatory', -22, -44, 1.2, 6],
      ['empire', 34, -36, 0.8],
    ],
    palms: 1,
    umb: 1,
    boats: 'sail',
  },
  Denver: {
    hill: { a: [180, 360], r: [78, 100], n: 22, h: [16, 28], c: 0x7a8a96, c2: 0xe9eef2 },
    mons: [['capitol', -24, -40, 1.4, 9]],
  },
  Nashville: {
    riv: [
      {
        p: [
          [90, -120],
          [70, -40],
          [64, 30],
          [80, 120],
        ],
        w: 12,
        c: 0x4f8f88,
      },
    ],
    mons: [['parthenon', -26, -40, 1.3, 6]],
  },
  Pittsburgh: {
    riv: [
      {
        p: [
          [-120, -50],
          [-60, -46],
          [0, -50],
          [60, -46],
          [120, -52],
        ],
        w: 12,
        c: 0x4f7f92,
      },
    ],
    mons: [
      ['longbridge', 0, -48, 0.5, 0, 0],
      ['empire', 30, -34, 0.8],
    ],
  },
  'San Diego': {
    sea: ['l'],
    D: 48,
    seaC: 0x2f9ac0,
    mons: [['lighthouse', -30, -38, 1.4, 9]],
    palms: 1,
    umb: 1,
    boats: 'sail',
  },
  Atlanta: {
    mons: [
      ['empire', -24, -38, 1.1, 14],
      ['capitol', 34, -38, 1],
    ],
  },
  Raleigh: { mons: [['capitol', -24, -40, 1.3, 8]] },
  'Salt Lake City': {
    hill: { a: [200, 340], r: [76, 100], n: 18, h: [18, 30], c: 0x8a8a8a, c2: 0xe9eef2 },
    mons: [['capitol', -24, -40, 1.3, 8]],
  },
  Portland: {
    hill: { a: [250, 290], r: [90, 100], n: 3, h: [28, 34], c: 0xe9eef2, c2: 0x8a9aa8 },
    riv: [
      {
        p: [
          [-40, -130],
          [-30, -60],
          [-34, 0],
          [-28, 70],
          [-36, 130],
        ],
        w: 12,
        c: 0x4f7f92,
      },
    ],
    mons: [['archbridge', -32, -50, 0.6, 0, Math.PI / 2]],
  },
  Manchester: {
    mons: [
      ['bigben', -26, -42, 1, 11],
      ['cranes', 34, -40, 0.8],
    ],
  },
  Cambridge: {
    riv: [
      {
        p: [
          [-120, -30],
          [-60, -38],
          [0, -34],
          [60, -40],
          [120, -32],
        ],
        w: 7,
        c: 0x5f8f88,
        boat: 'fish',
      },
    ],
    mons: [['chapel', -20, -52, 1.3, 8]],
  },
  Oxford: {
    mons: [
      ['capitol', -24, -40, 1.1, 8],
      ['chapel', 30, -42, 0.9],
    ],
  },
  Bristol: {
    riv: [
      {
        p: [
          [-120, -56],
          [-60, -50],
          [0, -54],
          [60, -50],
          [120, -56],
        ],
        w: 10,
        c: 0x5f7f8a,
      },
    ],
    hill: { a: [200, 340], r: [70, 90], n: 12, h: [6, 10], c: 0x6f9a55, c2: 0x5f8a4a, k: 'dome' },
    mons: [['goldengate', 0, -54, 0.6, 9, 0]],
  },
  Birmingham: {
    mons: [
      ['stadium', -26, -40, 1, 5],
      ['empire', 30, -36, 0.8],
    ],
  },
  Glasgow: {
    riv: [
      {
        p: [
          [-120, -48],
          [-60, -52],
          [0, -48],
          [60, -54],
          [120, -48],
        ],
        w: 14,
        c: 0x56707a,
      },
    ],
    mons: [
      ['stadium', -20, -60, 1, 5],
      ['cranes', 30, -58, 0.7],
    ],
  },
  Belfast: { sea: ['b'], D: 48, seaC: 0x4a6f82, mons: [['cranes', -20, -44, 1.2, 14]], boats: 'fish' },
  Liverpool: {
    riv: [
      {
        p: [
          [-60, -130],
          [-56, -60],
          [-60, 0],
          [-54, 70],
          [-60, 130],
        ],
        w: 26,
        c: 0x56707a,
      },
    ],
    mons: [
      ['bigben', -36, -30, 0.9, 10],
      ['bigben', -36, -6, 0.9],
    ],
    boats: 'fish',
  },
  Newcastle: {
    riv: [
      {
        p: [
          [-120, -48],
          [-60, -44],
          [0, -48],
          [60, -44],
          [120, -48],
        ],
        w: 12,
        c: 0x56707a,
      },
    ],
    mons: [['archbridge', 0, -46, 0.8, 0, 0]],
  },
  Brighton: {
    sea: ['b'],
    D: 48,
    seaC: 0x4a8fa8,
    mons: [
      ['pier', 0, -48, 1, 6, 0],
      ['eye', 30, -40, 0.7],
    ],
    umb: 1,
  },
  Cardiff: {
    sea: ['b'],
    D: 48,
    seaC: 0x4a7f98,
    mons: [
      ['fort', -24, -40, 1.4, 8],
      ['stadium', 30, -30, 0.9],
    ],
  },
  Leeds: { mons: [['bigben', -24, -40, 0.9, 10]] },
  Orchard: {
    mons: [
      ['empire', -24, -38, 1, 13],
      ['empire', 30, -36, 0.8],
    ],
    palms: 1,
  },
  Sentosa: {
    sea: ['b', 'r'],
    D: 48,
    seaC: 0x2fa6b8,
    mons: [['lighthouse', -24, -38, 1.3, 9]],
    palms: 1,
    umb: 1,
    boats: 'sail',
  },
  Changi: { sea: ['r'], D: 48, seaC: 0x2f9ab0, mons: [['ctower', -24, -40, 1.2, 13]], palms: 1 },
  Kallang: {
    riv: [
      {
        p: [
          [-120, -50],
          [-60, -46],
          [0, -52],
          [60, -46],
          [120, -50],
        ],
        w: 14,
        c: 0x3f8fa0,
      },
    ],
    mons: [['stadium', -20, -30, 1.2, 5]],
  },
  Jurong: { lake: [{ x: -52, z: -34, rx: 20, rz: 12, c: 0x3f9fae }], mons: [['cranes', 30, -40, 0.8, 12]] },
  DIFC: {
    hill: { a: [150, 390], r: [74, 100], n: 22, h: [3, 6], c: 0xe3c78e, c2: 0xd6b77a, k: 'dome' },
    mons: [
      ['gate', -22, -40, 1.3, 12],
      ['burj', 34, -50, 0.8],
    ],
  },
  'Business Bay': {
    riv: [
      {
        p: [
          [-120, -40],
          [-60, -46],
          [0, -40],
          [60, -46],
          [120, -40],
        ],
        w: 12,
        c: 0x29a6b8,
      },
    ],
    mons: [['burj', -26, -60, 1.1, 20]],
    palms: 1,
  },
  Sharjah: { sea: ['l'], D: 48, seaC: 0x2fa0b4, mons: [['mosque', -24, -40, 1.2, 8]], palms: 1 },
  'Masdar City': {
    hill: { a: [150, 390], r: [74, 100], n: 22, h: [3, 6], c: 0xe3c78e, c2: 0xd6b77a, k: 'dome' },
    mons: [['windtower', -24, -40, 1.3, 6]],
  },
  'Yas Island': { sea: ['b'], D: 48, seaC: 0x2fa6b8, mons: [['stadium', -24, -36, 1.2, 5]], palms: 1, boats: 'sail' },
  'Ras Al Khaimah': {
    hill: { a: [180, 360], r: [70, 96], n: 20, h: [14, 24], c: 0xa88a66, c2: 0x8f7457 },
    sea: ['r'],
    D: 48,
    seaC: 0x2fa0b4,
    mons: [['fort', -24, -40, 1.3, 8]],
    palms: 1,
  },
  'Port Harcourt': {
    riv: [
      {
        p: [
          [-120, -50],
          [-60, -56],
          [0, -50],
          [60, -56],
          [120, -50],
        ],
        w: 18,
        c: 0x4f8f8a,
      },
    ],
    mons: [['cranes', -24, -44, 0.9, 12]],
    palms: 1,
  },
  Ibadan: {
    hill: { a: [200, 340], r: [70, 92], n: 14, h: [6, 10], c: 0x8a7a5a, c2: 0x7a6a4a, k: 'dome' },
    mons: [['cocoa', -24, -40, 1.1, 16]],
  },
  Kano: {
    mons: [
      ['walls', -20, -40, 1.2, 5],
      ['mosque', 34, -40, 0.9],
    ],
  },
  Jos: {
    hill: { a: [180, 360], r: [66, 96], n: 20, h: [5, 9], c: 0x8a8378, c2: 0x77706a, k: 'dome' },
    mons: [['dome', -24, -40, 1.2, 7]],
  },
  Calabar: {
    riv: [
      {
        p: [
          [-60, -130],
          [-56, -60],
          [-60, 0],
          [-54, 70],
          [-60, 130],
        ],
        w: 16,
        c: 0x4f8f8a,
        boat: 'fish',
      },
    ],
    mons: [['fort', -24, -40, 1.1, 7]],
    palms: 1,
  },
  Enugu: {
    hill: { a: [200, 340], r: [70, 94], n: 16, h: [10, 16], c: 0x5f8a4a, c2: 0x4f7a3f },
    mons: [['capitol', -24, -40, 1.1, 8]],
  },
  Abuja: {
    hill: { a: [220, 320], r: [66, 86], n: 5, h: [6, 10], c: 0x9a8572, c2: 0x8a7666, k: 'dome' },
    mons: [
      ['dome', -24, -40, 1.6, 8],
      ['mosque', 36, -40, 1],
    ],
  },
});
function wtex() {
  return (
    W.tex.water ||
    (W.tex.water = ctex(128, 128, (x: any) => {
      x.fillStyle = '#b9dcec';
      x.fillRect(0, 0, 128, 128);
      for (let i = 0; i < 70; i++) {
        x.strokeStyle = 'rgba(255,255,255,' + (0.25 + Math.random() * 0.4) + ')';
        x.lineWidth = 1 + Math.random() * 1.6;
        const y = Math.random() * 128,
          xx = Math.random() * 128;
        x.beginPath();
        x.moveTo(xx, y);
        x.quadraticCurveTo(xx + 12, y - 3, xx + 26, y);
        x.stroke();
      }
    }))
  );
}
function waterMat(col: any, rx: any, rz: any) {
  const t = wtex().clone();
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, rz);
  t.needsUpdate = true;
  const m = new THREE.MeshStandardMaterial({
    color: col,
    map: t,
    roughness: 0.2,
    metalness: 0.12,
    transparent: true,
    opacity: 0.95,
    side: THREE.DoubleSide,
  });
  W.geoW.push(m);
  return m;
}
function planeXZ(x0: any, x1: any, z0: any, z1: any, y: any, m: any) {
  const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0),
    o = new THREE.Mesh(g, m);
  o.rotation.x = -Math.PI / 2;
  o.position.set((x0 + x1) / 2, y, (z0 + z1) / 2);
  o.receiveShadow = true;
  return o;
}
function ribbon(pts: any, w: any, y: any, m: any) {
  const cv = new THREE.CatmullRomCurve3(pts.map((p: any) => new THREE.Vector3(p[0], 0, p[1]))),
    sp = cv.getPoints(pts.length * 14),
    pos = [],
    uv = [],
    idx = [];
  let acc = 0;
  for (let i = 0; i < sp.length; i++) {
    const p = sp[i],
      a = sp[Math.max(0, i - 1)],
      b: any = sp[Math.min(sp.length - 1, i + 1)];
    let dx = b.x - a.x,
      dz = b.z - a.z;
    const L = Math.hypot(dx, dz) || 1;
    dx /= L;
    dz /= L;
    if (i) acc += Math.hypot(p.x - sp[i - 1].x, p.z - sp[i - 1].z);
    pos.push(p.x - (dz * w) / 2, y, p.z + (dx * w) / 2, p.x + (dz * w) / 2, y, p.z - (dx * w) / 2);
    uv.push(acc / 9, 0, acc / 9, 1);
    if (i) {
      const k = i * 2;
      idx.push(k - 2, k - 1, k, k - 1, k + 1, k);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  const o = new THREE.Mesh(g, m);
  o.receiveShadow = true;
  o.userData.curve = cv;
  return o;
}
function mkBoat(kind: any, col: any) {
  const T = THREE,
    g = new T.Group();
  if (kind === 'house') {
    g.add(rbox(3, 0.35, 0.8, 0x6b4a2a, 0, 0.2, 0, 0.1));
    const r = meshAt(new T.CylinderGeometry(0.55, 0.55, 2.3, 10, 1, false, 0, Math.PI), mat(0xd9b87a), 0, 0.38, 0);
    r.rotation.z = Math.PI / 2;
    r.rotation.y = Math.PI / 2;
    g.add(r);
    g.add(box(2.3, 0.35, 0.7, 0xf1e6c8, 0, 0.45, 0, false));
  } else if (kind === 'fish') {
    g.add(rbox(1.7, 0.3, 0.6, col, 0, 0.15, 0, 0.12));
    g.add(box(0.5, 0.5, 0.45, 0xfff2d0, -0.3, 0.5, 0));
    g.add(cyl(0.03, 0.03, 1.3, 0x444, 0.4, 0.85, 0, 5));
  } else {
    g.add(rbox(1.5, 0.3, 0.55, 0xf3efe6, 0, 0.15, 0, 0.12));
    g.add(box(1.5, 0.08, 0.1, col, 0, 0.32, 0.28, false));
    g.add(cyl(0.03, 0.03, 1.9, 0x444, 0, 1.2, 0, 5));
    const s = meshAt(new T.ConeGeometry(0.55, 1.6, 3), mat(col), 0.18, 1.25, 0);
    s.scale.set(1, 1, 0.1);
    g.add(s);
  }
  return g;
}
function victoriaMemorial() {
  const g = new THREE.Group(),
    marble = 0xf2e8d7,
    trim = 0xcabfae,
    shadow = 0x494358;
  g.add(box(10, 0.4, 4.6, trim, 0, 0.2, 0), box(9.4, 2.45, 3.8, marble, 0, 1.57, 0));
  for (const x of [-4.32, 4.32])
    for (const z of [-1.78, 1.78]) {
      g.add(cyl(0.74, 0.81, 3.2, marble, x, 1.72, z, 12), cyl(0.88, 0.88, 0.16, trim, x, 3.32, z));
      for (let j = 0; j < 8; j++) {
        const a = (j * Math.PI) / 4;
        g.add(cyl(0.075, 0.075, 0.85, marble, x + 0.52 * Math.cos(a), 3.81, z + 0.52 * Math.sin(a), 6));
      }
      domeAt(g, 0.67, x, 4.24, z, marble, shadow);
    }
  for (const side of [-1, 1]) {
    g.add(box(3.5, 3.15, 0.65, marble, 0, 1.91, side * 1.94));
    for (let i = -3; i <= 3; i++) g.add(cyl(0.115, 0.14, 2.53, marble, i * 0.51, 1.76, side * 2.53, 10));
    g.add(box(3.86, 0.26, 1.24, trim, 0, 3.17, side * 2.13));
    for (const x of [-3.4, -2.75, -2.1, 2.1, 2.75, 3.4]) {
      g.add(box(0.4, 1.6, 0.09, shadow, x, 1.54, side * 1.9));
    }
  }
  g.add(
    box(9.5, 0.18, 4, trim, 0, 2.86, 0),
    box(4, 1.05, 3.84, marble, 0, 3.21, 0),
    cyl(1.49, 1.66, 1.52, marble, 0, 4.43, 0, 24),
    cyl(1.75, 1.75, 0.2, trim, 0, 5.22, 0, 24),
  );
  for (let i = 0; i < 24; i++) {
    const a = (i * Math.PI) / 12;
    g.add(cyl(0.095, 0.13, 1.42, trim, 1.6 * Math.cos(a), 4.44, 1.6 * Math.sin(a), 8));
  }
  domeAt(g, 1.58, 0, 5.36, 0, marble, shadow);
  return stonework(g);
}
function mkMon(type: any) {
  const T = THREE,
    g = new T.Group();
  if (type === 'victoria') return victoriaMemorial();
  if (type === 'hawa') {
    const p = 0xe9948a,
      l: any = 0xf6dcd2;
    for (let i = 0; i < 5; i++) {
      const w = 5.4 - i * 0.55,
        y = 0.9 + i * 1.2;
      g.add(box(w, 1.15, 1.6, p, 0, y, 0));
      g.add(box(w + 0.2, 0.12, 1.7, l, 0, y + 0.62, 0));
      for (let j = 0; j < Math.round(w / 0.62) - 1; j++)
        g.add(box(0.34, 0.5, 0.1, 0x7a3b32, -w / 2 + 0.55 + j * 0.62, y, 0.82, false));
    }
    [-1.2, 0, 1.2].forEach((x) => domeAt(g, 0.34, x, 6.55, 0, 0xe9948a));
    return g;
  }
  if (type === 'cst') {
    g.add(box(9, 2, 2.6, 0xd9a76b, 0, 1, 0));
    g.add(box(9.2, 0.2, 2.8, 0xf0dcae, 0, 2.1, 0));
    g.add(box(2.6, 2.4, 2.6, 0xcf9a5e, 0, 3.2, 0));
    g.add(cyl(1.3, 1.5, 1, 0xcf9a5e, 0, 5, 0, 12));
    domeAt(g, 1.25, 0, 5.4, 0, 0xe8d6a8);
    g.add(cyl(0.05, 0.05, 1.2, 0x333, 0, 7.6, 0, 6));
    [-4, 4].forEach((x) => {
      g.add(box(1.2, 2.8, 1.4, 0xcf9a5e, x, 1.4, 0.4));
      domeAt(g, 0.5, x, 2.8, 0.4, 0xe8d6a8);
    });
    for (let i = 0; i < 9; i++) g.add(box(0.3, 0.9, 0.06, 0x6b4a2a, -3.6 + i * 0.9, 1, 1.32, false));
    return g;
  }
  if (type === 'seaLink') {
    g.add(box(140, 0.5, 3.2, 0xcfd3d8, 0, 1.6, 0));
    [-22, 22].forEach((px) => {
      g.add(box(0.9, 14, 0.9, 0xe9e6df, px, 7, -1.1));
      g.add(box(0.9, 14, 0.9, 0xe9e6df, px, 7, 1.1));
      g.add(box(0.7, 0.5, 3, 0xe9e6df, px, 10, 0));
      for (let k = 1; k <= 8; k++)
        [-1, 1].forEach((s) => {
          const dx = s * (2 + k * 2.6),
            L = Math.hypot(dx, 12.4),
            c = box(0.06, L, 0.06, 0xd9d0c0, px + dx / 2, 1.8 + 6.2, 0, false);
          c.rotation.z = Math.atan2(dx, 12.4) * -1;
          g.add(c);
        });
    });
    for (let x = -68; x <= 68; x += 17) g.add(box(0.7, 1.6, 0.7, 0x9aa0a6, x, 0.8, 0));
    return g;
  }
  if (type === 'lighthouse') {
    for (let i = 0; i < 5; i++)
      g.add(cyl(0.85 - i * 0.08, 0.95 - i * 0.08, 1.3, i % 2 ? 0xffffff : 0xd9473c, 0, 0.65 + i * 1.3, 0, 14));
    g.add(cyl(1.05, 1.05, 0.15, 0x333, 0, 6.6, 0, 14));
    g.add(cyl(0.55, 0.55, 0.8, W.lampMat, 0, 7.1, 0, 12));
    g.add(meshAt(new T.ConeGeometry(0.7, 0.7, 12), mat(0xd9473c), 0, 7.85, 0));
    g.add(box(2.4, 0.5, 2.4, 0xefe4c8, 0, 0.25, 0));
    return g;
  }
  if (type === 'gopuram') {
    g.add(box(6, 1.2, 3.4, 0xd9b98a, 0, 0.6, 0));
    let w = 4.6,
      d = 2.6,
      y = 1.2;
    for (let i = 0; i < 7; i++) {
      g.add(box(w, 0.8, d, i % 2 ? 0xe0a860 : 0xd9743f, 0, y + 0.4, 0));
      g.add(box(w + 0.2, 0.12, d + 0.2, 0xf4e6c8, 0, y + 0.82, 0));
      for (let j = 0; j < Math.floor(w / 0.7); j++)
        g.add(box(0.22, 0.35, 0.08, 0xfff0c0, -w / 2 + 0.5 + j * 0.7, y + 0.4, d / 2 + 0.03, false));
      y += 0.9;
      w *= 0.84;
      d *= 0.84;
    }
    g.add(box(w, 0.5, d, 0xd9743f, 0, y + 0.25, 0));
    [-0.5, 0, 0.5].forEach((x) => g.add(cyl(0.07, 0.1, 0.5, 0xffd34d, x * w * 0.6, y + 0.75, 0, 6)));
    return g;
  }
  if (type === 'buddha') {
    g.add(cyl(3.4, 3.9, 0.8, 0x8a8578, 0, 0.4, 0, 12));
    g.add(cyl(1.5, 1.9, 1, 0xcfc9b8, 0, 1.3, 0, 10));
    g.add(meshAt(new T.ConeGeometry(1.1, 2.4, 10), mat(0xf3f1ea), 0, 3, 0));
    g.add(meshAt(new T.SphereGeometry(0.55, 12, 10), mat(0xf3f1ea), 0, 4.5, 0));
    g.add(meshAt(new T.ConeGeometry(0.18, 0.3, 8), mat(0xf3f1ea), 0, 5.05, 0));
    return g;
  }
  if (type === 'openhand') {
    g.add(cyl(0.18, 0.24, 7, 0x444, 0, 3.5, 0, 8));
    const h = new T.Group();
    h.add(box(1.5, 1.1, 0.12, 0xd9473c, 0, 0, 0));
    for (let i = 0; i < 5; i++) {
      const f = box(0.28, 1.9, 0.12, 0xd9473c, 0, 0.95, 0);
      f.geometry.translate(0, 0.4, 0);
      const a = (i - 2) * 0.2;
      const pv = new T.Group();
      pv.add(f);
      pv.position.set((i - 2) * 0.3, 0.45, 0);
      pv.rotation.z = -a;
      h.add(pv);
    }
    h.position.y = 7.6;
    h.userData.vane = 1;
    g.add(h);
    g.add(box(2.6, 0.5, 2.6, 0xcfc9bd, 0, 0.25, 0));
    return g;
  }
  if (type === 'stupa') {
    g.add(box(7, 0.5, 7, 0xe8e3d6, 0, 0.25, 0));
    g.add(box(5.6, 0.5, 5.6, 0xf0ece0, 0, 0.75, 0));
    g.add(meshAt(new T.SphereGeometry(2.4, 22, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat(0xf6f3ec), 0, 1, 0));
    g.add(cyl(0.5, 0.5, 0.5, 0xf6f3ec, 0, 3.5, 0, 10));
    g.add(cyl(0.25, 0.5, 0.15, 0xd9c488, 0, 3.85, 0, 10));
    [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ].forEach(([a, b]) => {
      const gx = a * 2.9,
        gz = b * 2.9;
      g.add(box(a ? 0.4 : 1.8, 1.8, a ? 1.8 : 0.4, 0xe8e3d6, gx, 1.6, gz));
    });
    return g;
  }
  if (type === 'lingaraj') {
    const pts = [
      [1.9, 0],
      [1.75, 1.4],
      [1.4, 2.8],
      [1.1, 4.2],
      [0.95, 5.4],
      [1.05, 5.7],
      [0.7, 6],
    ].map(([r, y]) => new T.Vector2(r, y));
    g.add(meshAt(new T.LatheGeometry(pts, 12), mat(0xd9a36a), 0, 0.9, 0));
    g.add(box(4.4, 0.9, 4.4, 0xc98f58, 0, 0.45, 0));
    g.add(cyl(1.15, 1.15, 0.28, 0xf0d9a8, 0, 6.95, 0, 12));
    g.add(meshAt(new T.SphereGeometry(0.35, 8, 6), mat(0xffd34d), 0, 7.4, 0, false));
    g.add(box(3.2, 1.5, 2, 0xd9a36a, 0, 1.65, 3.1));
    const hp = hip(g, 3.4, 2.2, 2.4, 1.2, 0xc98f58);
    hp.position.z = 3.1;
    return g;
  }
  if (type === 'rumi') {
    const c = 0xe3d3a8,
      dk = 0x2b2418;
    g.add(box(7.4, 5.6, 1.6, c, 0, 2.8, 0));
    g.add(box(2.4, 2.6, 1.7, dk, 0, 1.3, 0, false));
    g.add(cyl(1.2, 1.2, 1.7, dk, 0, 2.6, 0, 14).rotateX(Math.PI / 2));
    [-2.8, 2.8].forEach((x) => {
      g.add(box(1.1, 1.9, 1.7, dk, x, 1, 0, false));
      g.add(cyl(0.55, 0.55, 1.7, dk, x, 1.9, 0, 10).rotateX(Math.PI / 2));
    });
    g.add(box(7.6, 0.35, 1.8, 0xf0e6c8, 0, 5.7, 0));
    g.add(cyl(1.5, 1.5, 1, c, 0, 6.3, 0, 8));
    domeAt(g, 1.3, 0, 6.8, 0, c);
    [-3.3, 3.3].forEach((x) => {
      g.add(cyl(0.38, 0.4, 6.2, c, x, 3.1, 0.2, 8));
      domeAt(g, 0.4, x, 6.2, 0.2, c);
    });
    return g;
  }
  if (type === 'rajwada') {
    g.add(box(6.5, 2.2, 3, 0xb9a58a, 0, 1.1, 0));
    g.add(box(2, 1.6, 3.1, 0x2b2418, 0, 0.8, 0.02, false));
    for (let i = 0; i < 4; i++) {
      const w = 6 - i * 0.35,
        y = 2.75 + i * 1.1;
      g.add(box(w, 1.1, 2.6, i % 2 ? 0xa8744a : 0x8a5a3a, 0, y, 0));
      for (let j = 0; j < 5; j++) g.add(box(0.3, 0.6, 0.06, 0xf4e6c8, -2 + j, y, 1.32, false));
    }
    domeAt(g, 0.8, 0, 7.3, 0, 0xcfa56a);
    return g;
  }
  if (type === 'jali') {
    const c = 0xd9a36a;
    g.add(box(1.2, 6, 1.2, c, -2.6, 3, 0));
    g.add(box(1.2, 6, 1.2, c, 2.6, 3, 0));
    g.add(box(6.6, 1, 1.2, c, 0, 5.5, 0));
    for (let i = 0; i < 8; i++) g.add(box(0.08, 3.6, 0.14, 0xf0dcae, -2 + i * 0.57, 2.8, 0, false));
    for (let j = 0; j < 6; j++) g.add(box(4.1, 0.08, 0.14, 0xf0dcae, 0, 1.2 + j * 0.6, 0, false));
    g.add(box(7.6, 0.4, 1.6, 0xc98f58, 0, 0.2, 0));
    return g;
  }
  if (type === 'adiyogi') {
    g.add(cyl(2.6, 3.2, 1, 0x8a8578, 0, 0.5, 0, 12));
    g.add(meshAt(new T.CylinderGeometry(1.5, 2.4, 3.2, 12), mat(0x2f3a44), 0, 2.6, 0));
    g.add(meshAt(new T.SphereGeometry(1.15, 14, 12), mat(0x2f3a44), 0, 5, 0));
    g.add(meshAt(new T.SphereGeometry(0.5, 10, 8), mat(0x1a2128), 0, 6.2, 0));
    g.add(box(0.2, 0.45, 0.3, 0x2a343e, 0, 4.95, 1.1, false));
    return g;
  }
  if (type === 'secretariat') {
    g.add(box(2, 7, 9, 0xc9c4ba, 0, 3.5, 0));
    for (let i = 0; i < 8; i++) g.add(box(0.05, 6.2, 0.6, 0xa9a49a, 1.03, 3.5, -3.8 + i * 1.1, false));
    g.add(box(2.2, 0.4, 9.4, 0xb4afa5, 0, 7.1, 0));
    g.add(box(2.4, 0.3, 2.4, 0xb4afa5, 0, 0.15, 0));
    return g;
  }
  if (type === 'redfort') {
    g.add(box(10, 3.2, 1.2, 0xb5412d, 0, 1.6, 0));
    for (let i = 0; i < 19; i++) g.add(box(0.36, 0.5, 0.5, 0xb5412d, -4.5 + i * 0.5, 3.45, 0));
    g.add(box(2.6, 4.4, 1.8, 0xa63a28, 0, 2.2, 0.2));
    g.add(box(1.3, 2.6, 1.9, 0x2b1a14, 0, 1.3, 0.22, false));
    [-1.1, 1.1].forEach((x) => {
      g.add(cyl(0.18, 0.2, 1, 0x9a3220, x, 4.9, 0.2, 8));
      domeAt(g, 0.34, x, 5.4, 0.2, 0xf0e0c0);
    });
    return g;
  }
  if (type === 'lotus') {
    g.add(cyl(4, 4.2, 0.25, 0xd8d2c4, 0, 0.12, 0, 24));
    g.add(cyl(3.6, 3.6, 0.3, 0x6fb3c9, 0, 0.2, 0, 24));
    for (let r = 0; r < 2; r++)
      for (let k = 0; k < 9; k++) {
        const ph = (k / 9) * Math.PI * 2 + r * 0.35,
          pg = new T.Group();
        pg.position.set(Math.cos(ph) * (1.9 - r * 0.7), 0.3, Math.sin(ph) * (1.9 - r * 0.7));
        pg.rotation.y = -ph;
        const p = box(0.95 - r * 0.2, 4.4 - r * 1.2, 0.22, 0xfaf7f0, 0, (4.4 - r * 1.2) / 2, 0);
        p.rotation.z = 0.3 + r * 0.1;
        pg.add(p);
        g.add(pg);
      }
    return g;
  }
  if (type === 'techpark') {
    const gm = new T.MeshStandardMaterial({
      color: 0x5b8fb3,
      roughness: 0.15,
      metalness: 0.6,
      emissive: 0x2a5a7a,
      emissiveIntensity: 0.15,
    });
    [
      [0, 0, 2.2, 9],
      [2.6, 0.6, 2, 12],
      [-2.4, 0.4, 1.8, 7],
    ].forEach(([x, z, w, h]) => {
      g.add(box(w, h, w, gm, x, h / 2, z));
      for (let k = 1; k < h / 1.4; k++) g.add(box(w + 0.06, 0.08, w + 0.06, 0xdfefff, x, k * 1.4, z, false));
      g.add(box(w * 0.6, 0.3, w * 0.6, 0x3a4650, x, h + 0.15, z));
    });
    g.add(box(7, 0.3, 5, 0xb9b9b0, 0, 0.15, 0));
    return g;
  }
  if (type === 'howrah') {
    const c = 0x8d97a3,
      y0 = 1.4;
    g.add(box(34, 0.5, 3.2, 0x555b63, 0, y0, 0));
    [-8, 8].forEach((x) => {
      [-1.5, 1.5].forEach((z) => g.add(box(0.8, 13, 0.8, c, x, 6.5, z)));
      g.add(box(0.7, 0.7, 3.8, c, x, 12.8, 0));
      g.add(box(0.5, 0.5, 3.2, c, x, 7, 0));
    });
    g.add(box(16, 0.5, 0.5, c, 0, 12.8, -1.5));
    g.add(box(16, 0.5, 0.5, c, 0, 12.8, 1.5));
    [-1, 1].forEach((s) => {
      const a = box(9.5, 0.5, 0.5, c, s * 12.8, 8.2, -1.5);
      a.rotation.z = s * -0.58;
      g.add(a);
      const b: any = box(9.5, 0.5, 0.5, c, s * 12.8, 8.2, 1.5);
      b.rotation.z = s * -0.58;
      g.add(b);
    });
    for (let x = -7; x <= 7; x += 1.4) [-1.5, 1.5].forEach((z) => g.add(box(0.1, 11, 0.1, c, x, 7.2, z, false)));
    return g;
  }
  if (type === 'fishnet') {
    g.add(box(0.45, 0.45, 0.45, 0x6b4a2a, 0, 0.22, 0));
    g.add(box(0.2, 5, 0.2, 0x6b4a2a, 0, 2.5, 0));
    const arm = box(0.16, 0.16, 7.5, 0x6b4a2a, 0, 4.4, 1.6);
    arm.rotation.x = 0.38;
    g.add(arm);
    const net = meshAt(
      new T.ConeGeometry(2, 1.2, 4, 1, true),
      new T.MeshBasicMaterial({ color: 0x35503f, wireframe: true }),
      0,
      2.3,
      4.2,
      false,
    );
    net.rotation.x = Math.PI;
    net.rotation.y = Math.PI / 4;
    g.add(net);
    return g;
  }

  if (type === 'goldengate') {
    const c = 0xc0362c,
      y0 = 3;
    g.add(box(70, 0.5, 3, c, 0, y0, 0));
    [-14, 14].forEach((x) => {
      [-1.3, 1.3].forEach((z) => g.add(box(0.9, 20, 0.9, c, x, 10, z)));
      [6, 12, 18].forEach((y) => g.add(box(0.7, 0.6, 3.2, c, x, y, 0)));
    });
    [-1.4, 1.4].forEach((z) => {
      for (let i = 0; i <= 28; i++) {
        const x = -35 + i * 2.5,
          t = Math.abs(x) <= 14 ? Math.pow(Math.abs(x) / 14, 2) : Math.pow((35 - Math.abs(x)) / 21, 2),
          y = Math.abs(x) <= 14 ? 7 + t * 12.5 : 7 + t * 12.5;
        g.add(box(2.6, 0.12, 0.12, c, x, Math.max(y0 + 0.4, y), z, false));
      }
    });
  }
  if (type === 'transamerica') {
    g.add(meshAt(new T.ConeGeometry(2.2, 12, 4), mat(0xeeeae2), 0, 6, 0));
    g.add(cyl(0.1, 0.1, 2, 0xd9d4c8, 0, 13, 0, 6));
  }
  if (type === 'empire') {
    const c = 0xb9b3a6;
    let w = 4.2,
      y = 0;
    [6, 3, 2.4, 1.6, 1.2].forEach((h, i) => {
      g.add(box(w, h, w, c, 0, y + h / 2, 0));
      for (let k = 0; k < 3; k++) g.add(box(w + 0.04, 0.05, w + 0.04, 0x8a96a3, 0, y + (h * (k + 1)) / 4, 0, false));
      y += h;
      w *= 0.74;
    });
    g.add(cyl(0.08, 0.18, 3, 0xd9d4c8, 0, y + 1.5, 0, 6));
  }
  if (type === 'liberty') {
    g.add(box(4, 2, 4, 0x9a8f7a, 0, 1, 0));
    g.add(box(2.6, 1.6, 2.6, 0xa89d88, 0, 2.8, 0));
    const gr = 0x6fb59a;
    g.add(cyl(0.6, 1, 4, gr, 0, 5.6, 0, 10));
    g.add(meshAt(new T.SphereGeometry(0.5, 10, 8), mat(gr), 0, 8, 0));
    g.add(cyl(0.14, 0.14, 1.8, gr, 0.6, 8.6, 0, 6));
    g.add(
      meshAt(
        new T.ConeGeometry(0.25, 0.5, 8),
        mat(0xffc928, { emissive: 0xffa020, emissiveIntensity: 0.6 }),
        0.6,
        9.7,
        0,
      ),
    );
    for (let i = 0; i < 5; i++) {
      const sp = box(0.08, 0.5, 0.08, gr, Math.cos(i * 1.3) * 0.4, 8.5, Math.sin(i * 1.3) * 0.4, false);
      g.add(sp);
    }
  }
  if (type === 'capitol') {
    g.add(box(9, 2.2, 3.4, 0xe6d6bf, 0, 1.1, 0));
    g.add(cyl(1.7, 1.9, 2, 0xe6d6bf, 0, 3.2, 0, 16));
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      g.add(cyl(0.08, 0.08, 1.8, 0xf6efe2, Math.cos(a) * 1.85, 3.2, Math.sin(a) * 1.85, 6));
    }
    domeAt(g, 1.6, 0, 4.2, 0, 0xe6d6bf, 0xf6efe2);
  }
  if (type === 'needle') {
    g.add(cyl(0.25, 0.6, 10, 0xe9e6df, 0, 5, 0, 8));
    g.add(cyl(2, 1, 0.9, 0xd9a21b, 0, 10.4, 0, 16));
    g.add(cyl(1.4, 2, 0.5, 0xf3f1ea, 0, 11.1, 0, 16));
    g.add(cyl(0.06, 0.1, 2.6, 0xd9d4c8, 0, 12.6, 0, 6));
  }
  if (type === 'decohotel') {
    const cs = [0xf6c6d0, 0xbfe8e0, 0xfbe3a8];
    g.add(box(6, 4.4, 2.6, cs[0], 0, 2.2, 0));
    g.add(box(2, 6.2, 2.7, cs[1], 0, 3.1, 0));
    for (let k = 0; k < 3; k++) g.add(box(6.1, 0.12, 0.3, 0xffffff, 0, 1.2 + k * 1.3, 1.35, false));
    g.add(box(0.3, 1.6, 0.3, cs[2], 0, 7, 0));
  }
  if (type === 'statehouse') {
    g.add(box(7, 3, 3, 0xa8553e, 0, 1.5, 0));
    g.add(box(3, 1.4, 3.2, 0xf3ead6, 0, 3.7, 0));
    domeAt(g, 1.3, 0, 4.4, 0, 0xe0b03a, 0xe0b03a);
  }
  if (type === 'bigben') {
    const c = 0xc9b27a;
    g.add(box(2.2, 11, 2.2, c, 0, 5.5, 0));
    for (let k = 0; k < 5; k++) g.add(box(2.3, 0.1, 2.3, 0xa8925a, 0, 2 + k * 2, 0, false));
    g.add(box(2.6, 2.4, 2.6, c, 0, 12.2, 0));
    [
      [0, 1.32],
      [0, -1.32],
    ].forEach(([x, z]) => {
      const f = meshAt(
        new T.CylinderGeometry(0.9, 0.9, 0.06, 24),
        mat(0xf6f1de, { emissive: 0xffe9a8, emissiveIntensity: 0.25 }),
        x,
        12.2,
        z,
        false,
      );
      f.rotation.x = Math.PI / 2;
      g.add(f);
    });
    [
      [1.32, 0],
      [-1.32, 0],
    ].forEach(([x, z]) => {
      const f = meshAt(
        new T.CylinderGeometry(0.9, 0.9, 0.06, 24),
        mat(0xf6f1de, { emissive: 0xffe9a8, emissiveIntensity: 0.25 }),
        x,
        12.2,
        z,
        false,
      );
      f.rotation.z = Math.PI / 2;
      g.add(f);
    });
    g.add(meshAt(new T.ConeGeometry(1.6, 3.6, 4), mat(0x3f4a46), 0, 15.2, 0));
    g.add(box(16, 4, 2.4, c, -9, 2, 0));
  }
  if (type === 'eye') {
    const r = 7,
      wh = new T.Group();
    wh.add(meshAt(new T.TorusGeometry(r, 0.18, 8, 48), mat(0xe9eef2)));
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2,
        sp = box(0.06, r, 0.06, 0xcfd6dc, (Math.cos(a) * r) / 2, (Math.sin(a) * r) / 2, 0, false);
      sp.rotation.z = a + Math.PI / 2;
      wh.add(sp);
      const pod = meshAt(
        new T.CapsuleGeometry(0.3, 0.4, 4, 8),
        mat(0xdfeaf0, { roughness: 0.2, metalness: 0.2 }),
        Math.cos(a) * r,
        Math.sin(a) * r,
        0,
      );
      pod.rotation.z = Math.PI / 2;
      wh.add(pod);
    }
    wh.position.y = r + 0.8;
    wh.userData.wheel = 1;
    g.add(wh);
    [-1, 1].forEach((s) => {
      const l: any = box(0.25, r + 1.5, 0.25, 0xcfd6dc, s * 1.6, (r + 1) / 2, 0);
      l.rotation.z = -s * 0.2;
      g.add(l);
    });
  }
  if (type === 'mbs') {
    const c = 0xe6ecef;
    [-3, 0, 3].forEach((x) => {
      const t = box(1.6, 11, 2.4, c, x, 5.5, 0);
      t.rotation.z = x ? (x > 0 ? -0.04 : 0.04) : 0;
      g.add(t);
      for (let k = 0; k < 10; k++) g.add(box(1.62, 0.04, 2.42, 0x9ab4c4, x, 1 + k, 0, false));
    });
    const deck = meshAt(new T.CapsuleGeometry(0.6, 8, 4, 8), mat(0xdfe6ea), 0, 11.5, 0);
    deck.rotation.z = Math.PI / 2;
    g.add(deck);
    for (let i = 0; i < 6; i++) {
      const t = mkTree('rain', 0.35);
      t.position.set(-3.5 + i * 1.4, 11.9, 0);
      g.add(t);
    }
  }
  if (type === 'supertree') {
    [
      [0, 0, 1],
      [3, 1, 0.8],
      [-2.6, 1.4, 0.7],
    ].forEach(([x, z, s]) => {
      const h = 9 * s;
      g.add(cyl(0.25 * s, 0.4 * s, h, 0x6a5a7a, x, h / 2, z, 8));
      const cn = meshAt(
        new T.CylinderGeometry(2.2 * s, 0.4 * s, 1.6 * s, 12, 1, true),
        mat(0x7a5aa8, { emissive: 0xb06ad9, emissiveIntensity: 0.35, side: T.DoubleSide }),
        x,
        h + 0.6,
        z,
      );
      g.add(cn);
    });
  }
  if (type === 'burj') {
    const c = 0xd6dee4;
    let w = 2.6,
      y = 0;
    for (let i = 0; i < 8; i++) {
      const h = 3.2 - i * 0.15;
      g.add(
        meshAt(new T.CylinderGeometry(w * 0.82, w, h, 6), mat(c, { roughness: 0.25, metalness: 0.5 }), 0, y + h / 2, 0),
      );
      y += h;
      w *= 0.8;
    }
    g.add(cyl(0.04, 0.2, 5, 0xe6ecef, 0, y + 2.5, 0, 6));
  }
  if (type === 'sail') {
    const sh = new T.Shape();
    sh.moveTo(0, 0);
    sh.quadraticCurveTo(4.5, 4, 0.4, 12);
    sh.lineTo(0, 12);
    sh.lineTo(0, 0);
    const ge = new T.ExtrudeGeometry(sh, { depth: 2, bevelEnabled: false });
    g.add(meshAt(ge, mat(0xf3f6f8, { roughness: 0.3 }), 0, 0, -1));
    g.add(box(0.3, 13, 0.3, 0xe6ecef, -0.1, 6.5, 0));
  }
  if (type === 'mosque') {
    const w = 0xf7f5ef;
    g.add(box(10, 1.8, 6, w, 0, 0.9, 0));
    domeAt(g, 2.2, 0, 1.8, 0, w, 0xe0b03a);
    [
      [-3.2, -1.6],
      [3.2, -1.6],
      [-3.2, 1.6],
      [3.2, 1.6],
    ].forEach(([x, z]) => domeAt(g, 0.9, x, 1.8, z, w, 0xe0b03a));
    [
      [-5, -3],
      [5, -3],
      [-5, 3],
      [5, 3],
    ].forEach(([x, z]) => {
      g.add(cyl(0.28, 0.34, 7, w, x, 3.5, z, 10));
      domeAt(g, 0.36, x, 7, z, w, 0xe0b03a);
    });
  }
  if (type === 'willis') {
    const c = 0x2a2e33;
    [
      [0, 0, 14],
      [1.1, 0, 11],
      [-1.1, 0, 9],
      [0, 1.1, 12],
      [0, -1.1, 8],
      [1.1, 1.1, 6],
    ].forEach(([x, z, h]) => {
      g.add(box(1.1, h, 1.1, mat(c, { roughness: 0.3, metalness: 0.5 }), x, h / 2, z));
      for (let k = 1; k < h; k += 1.2) g.add(box(1.12, 0.04, 1.12, 0x4a5058, x, k, z, false));
    });
    [-0.3, 0.3].forEach((x) => g.add(cyl(0.05, 0.05, 2.4, 0xdddddd, x, 15.2, 0, 6)));
  }
  if (type === 'observatory') {
    const w = 0xf3f1ea;
    g.add(box(8, 2.2, 2.6, w, 0, 1.1, 0));
    domeAt(g, 1.5, 0, 2.2, 0, 0x3f4a46, 0x3f4a46);
    [-3.3, 3.3].forEach((x) => {
      g.add(cyl(0.8, 0.8, 1, w, x, 2.7, 0, 12));
      domeAt(g, 0.8, x, 3.2, 0, 0x3f4a46, 0x3f4a46);
    });
  }
  if (type === 'parthenon') {
    const c = 0xe9e0cc;
    g.add(box(9, 0.6, 5, c, 0, 0.3, 0));
    for (let i = 0; i < 8; i++) [-2.2, 2.2].forEach((z) => g.add(cyl(0.22, 0.25, 3.2, c, -3.9 + i * 1.11, 2.2, z, 10)));
    g.add(box(9.2, 0.6, 5, c, 0, 4.1, 0));
    const r = meshAt(new T.CylinderGeometry(0.01, 2.8, 9.2, 3), mat(c), 0, 4.9, 0);
    r.rotation.z = Math.PI / 2;
    r.scale.set(1, 1, 0.45);
    g.add(r);
  }
  if (type === 'cranes') {
    [-3, 3].forEach((x) => {
      const c = 0xf2c230;
      [-1.6, 1.6].forEach((z) => g.add(box(0.5, 12, 0.5, c, x, 6, z)));
      g.add(box(1, 1, 4.2, c, x, 12.3, 0));
      g.add(box(12, 0.8, 0.9, c, x, 13.2, 0));
    });
  }
  if (type === 'chapel') {
    const c = 0xdccfb0;
    g.add(box(10, 5, 3.2, c, 0, 2.5, 0));
    for (let i = 0; i < 11; i++) g.add(box(0.25, 5.6, 0.25, 0xcfc1a0, -4.8 + i * 0.96, 2.8, 1.65, false));
    [
      [-5, -1.6],
      [5, -1.6],
      [-5, 1.6],
      [5, 1.6],
    ].forEach(([x, z]) => {
      g.add(box(0.7, 7, 0.7, c, x, 3.5, z));
      g.add(meshAt(new T.ConeGeometry(0.45, 1.4, 4), mat(c), x, 7.7, z));
    });
  }
  if (type === 'archbridge') {
    const c = 0x3f7a4a;
    g.add(box(40, 0.5, 2.6, 0x8a8f94, 0, 1.6, 0));
    const a = meshAt(new T.TorusGeometry(9, 0.35, 8, 32, Math.PI), mat(c), 0, 1.6, 0);
    g.add(a);
    for (let i = -7; i <= 7; i += 1.75)
      g.add(
        box(0.08, Math.max(0.3, Math.sqrt(81 - i * i)), 0.08, 0xdddddd, i, 1.6 + Math.sqrt(81 - i * i) / 2, 0, false),
      );
  }
  if (type === 'pier') {
    g.add(box(3, 0.3, 22, 0xd9cbb0, 0, 0.8, -11));
    for (let i = 0; i < 8; i++) [-1.3, 1.3].forEach((x) => g.add(box(0.2, 1, 0.2, 0x6b4a2f, x, 0.4, -i * 2.8)));
    g.add(box(4, 2, 4, 0xf3ead6, 0, 2, -21));
    domeAt(g, 1.4, 0, 3, -21, 0xe8504a, 0xf3ead6);
  }
  if (type === 'gate') {
    const c = 0xe6e9ec;
    g.add(box(2.6, 9, 3, c, -4, 4.5, 0));
    g.add(box(2.6, 9, 3, c, 4, 4.5, 0));
    g.add(box(10.6, 2.6, 3, c, 0, 10.3, 0));
    for (let k = 1; k < 9; k++) [-4, 4].forEach((x) => g.add(box(2.62, 0.05, 3.02, 0x9ab4c4, x, k, 0, false)));
  }
  if (type === 'stadium') {
    const r = meshAt(
      new T.SphereGeometry(6, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2),
      mat(0xe9eef2, { roughness: 0.35, metalness: 0.3 }),
      0,
      0,
      0,
    );
    r.scale.set(1, 0.45, 1);
    g.add(r);
    g.add(meshAt(new T.TorusGeometry(6, 0.25, 8, 40), mat(0xbfc8cf), 0, 0.3, 0).rotateX(Math.PI / 2));
  }
  if (type === 'ctower') {
    g.add(cyl(0.7, 1, 10, 0xe9ece8, 0, 5, 0, 12));
    g.add(cyl(1.9, 1.2, 1.6, 0x2f4a5a, 0, 10.8, 0, 12));
    g.add(cyl(1.3, 1.9, 0.4, 0xe9ece8, 0, 11.8, 0, 12));
    g.add(cyl(0.05, 0.05, 2, 0xdddddd, 0, 13, 0, 6));
  }
  if (type === 'windtower') {
    const c = 0xd9b98a;
    g.add(box(5, 3, 5, c, 0, 1.5, 0));
    [
      [-1.5, -1.5],
      [1.5, 1.5],
    ].forEach(([x, z]) => {
      g.add(box(1.2, 3.2, 1.2, c, x, 4.6, z));
      for (let k = 0; k < 3; k++) g.add(box(1.25, 0.06, 1.25, 0xa8875a, x, 3.6 + k * 0.9, z, false));
    });
    g.add(box(5.2, 0.25, 5.2, 0xa8875a, 0, 3.1, 0));
  }
  if (type === 'cocoa') {
    const c = 0xd9d2c3;
    g.add(box(3.6, 14, 3.6, c, 0, 7, 0));
    for (let k = 1; k < 14; k++) g.add(box(3.62, 0.06, 3.62, 0x8a96a3, 0, k, 0, false));
    g.add(box(1.6, 1.8, 1.6, c, 0, 14.9, 0));
    g.add(cyl(0.05, 0.05, 2, 0xdddddd, 0, 16.6, 0, 6));
  }
  if (type === 'walls') {
    const c = 0xb5703f;
    for (let i = 0; i < 5; i++) {
      g.add(box(4, 3.2, 1.2, c, -8 + i * 4, 1.6, 0));
      for (let k = 0; k < 4; k++) g.add(meshAt(new T.ConeGeometry(0.35, 0.7, 4), mat(c), -9.5 + i * 4 + k, 3.55, 0));
    }
    g.add(box(2.4, 4.2, 1.6, 0x9a5a30, 0, 2.1, 0));
    g.add(box(1.2, 2.2, 1.7, 0x2b1d12, 0, 1.1, 0, false));
  }
  if (type === 'longbridge') {
    g.add(box(90, 0.5, 2.6, 0xbfc3c6, 0, 1.4, 0));
    for (let i = 0; i < 19; i++) g.add(box(0.5, 1.4, 0.5, 0x9a9ea2, -45 + i * 5, 0.7, 0));
  }
  return g.children.length ? g : null;
}
function mkUmbrella(c: any) {
  const g = new THREE.Group();
  g.add(cyl(0.03, 0.03, 1.3, 0x555, 0, 0.65, 0, 5));
  g.add(meshAt(new THREE.ConeGeometry(0.75, 0.4, 8), mat(c), 0, 1.4, 0));
  return g;
}
function buildGeo(c: any) {
  const T = THREE,
    /* a city with its own map brings its own lakes, river and houses (city-map.ts) */
    mapped = hasMap(c),
    G = mapped ? {} : GC[c] || {},
    th = CTHF(c),
    rg = lcg([...c].reduce((a, ch) => a + ch.charCodeAt(0), 7));
  if (W.geo) {
    W.sc.remove(W.geo);
    W.geo.traverse((o: any) => {
      if (o.geometry) o.geometry.dispose();
    });
  }
  W.geoFx = [];
  W.geoW = [];
  const geo = new T.Group();
  W.geo = geo;
  W.sc.add(geo);
  if (W.ring && W.ringKey !== th.tree) {
    W.ringKey = th.tree;
    while (W.ring.children.length) W.ring.remove(W.ring.children[0]);
    const tk = th.tree || 'neem',
      mix = {
        neem: ['gulmohar', 'palm', 'neem'],
        gulmohar: ['gulmohar', 'neem', 'neem'],
        palm: ['palm', 'neem', 'palm'],
        oak: ['oak', 'oak', 'pine'],
        pine: ['pine', 'pine', 'oak'],
        cypress: ['cypress', 'oak', 'pine'],
        rain: ['rain', 'palm', 'rain'],
        date: ['date', 'date', 'palm'],
      }[tk as 'neem'] || [tk, tk, tk];
    const E = 17.1 + OFS;
    let k = 0;
    for (let sd = 0; sd < 4; sd++)
      for (let a = -E + 1; a <= E - 1; a += 3.4) {
        k++;
        const x = sd < 2 ? a : sd === 2 ? E : -E,
          z = sd < 2 ? (sd === 0 ? E : -E) : a;
        if (Object.values(LANDS).some((l: any) => Math.hypot(l.x - x, l.z - z) < 4.5)) continue;
        const t = mkTree(mix[k % 7 === 0 ? 0 : k % 5 === 0 ? 1 : 2], 0.62 + ((k * 37) % 10) / 40);
        t.position.set(x, 0, z);
        t.rotation.y = k;
        W.ring.add(t);
      }
    /* the trees round the campus never move: join them, one mesh per look (lib/client/bake.ts) */
    bake(T, W.ring);
  }
  const b: any = th.t[0];
  const css = (h: any) => '#' + C3(h).getHexString();
  W.ground.material.map = noiseTex(
    css(mixc(b, 0x000000, 0.16)),
    [
      css(mixc(b, 0x000000, 0.26)),
      css(mixc(b, 0xffffff, 0.1)),
      css(mixc(b, 0xffffff, 0.2)),
      css(mixc(b, 0x000000, 0.08)),
    ],
    5000,
    256,
    50,
  );
  W.ground.material.needsUpdate = true;
  const water: any = [],
    D = G.D || 48,
    sand = SAND;
  (G.sea || []).forEach((s: any) => {
    const mm = waterMat(G.seaC || 0x2b8fb8, 40, 40);
    if (s === 'b') {
      geo.add(planeXZ(-200, 200, -200, -D, 0.05, mm));
      geo.add(box(400, 0.06, G.wide ? 8 : 5.5, sand, 0, 0.03, -(D - (G.wide ? 4 : 2.75)), false));
      geo.add(box(400, 0.08, 0.5, 0xffffff, 0, 0.07, -D + 0.3, false));
      if (G.palms)
        for (let x = -84; x <= 84; x += 7.5) {
          const t = mkTree('palm', 0.9 + rg() * 0.3);
          t.position.set(x + rg() * 2, 0, -(D - 7.5));
          geo.add(t);
        }
      if (G.umb)
        for (let i = 0; i < 7; i++) {
          const u = mkUmbrella([0xe8504a, 0xffc928, 0x4f8ff7, 0xffffff][i % 4]);
          u.position.set(-40 + i * 12 + rg() * 4, 0.06, -(D - 3));
          geo.add(u);
        }
    }
    if (s === 'l') {
      geo.add(planeXZ(-200, -D, -D, 200, 0.05, mm));
      geo.add(box(G.wide ? 8 : 5.5, 0.06, 400, sand, -(D - (G.wide ? 4 : 2.75)), 0.03, 0, false));
      geo.add(box(0.5, 0.08, 400, 0xffffff, -D + 0.3, 0.07, 0, false));
      if (G.palms)
        for (let z = -34; z <= 84; z += 7.5) {
          const t = mkTree('palm', 0.9 + rg() * 0.3);
          t.position.set(-(D - 7.5), 0, z + rg() * 2);
          geo.add(t);
        }
      if (G.umb)
        for (let i = 0; i < 6; i++) {
          const u = mkUmbrella([0xe8504a, 0xffc928, 0x4f8ff7, 0xffffff][i % 4]);
          u.position.set(-(D - 3), 0.06, -20 + i * 12 + rg() * 4);
          geo.add(u);
        }
    }
    if (s === 'r') {
      geo.add(planeXZ(D, 200, -D, 200, 0.05, mm));
      geo.add(box(G.wide ? 8 : 5.5, 0.06, 400, sand, D - (G.wide ? 4 : 2.75), 0.03, 0, false));
      geo.add(box(0.5, 0.08, 400, 0xffffff, D - 0.3, 0.07, 0, false));
      if (G.palms)
        for (let z = -40; z <= 84; z += 7.5) {
          const t = mkTree('palm', 0.9 + rg() * 0.3);
          t.position.set(D - 7.5 - (G.wide ? 2 : 0), 0, z + rg() * 2);
          geo.add(t);
        }
      if (G.umb)
        for (let i = 0; i < 7; i++) {
          const u = mkUmbrella([0xe8504a, 0xffc928, 0x4f8ff7, 0xffffff][i % 4]);
          u.position.set(D - 3.5, 0.06, -34 + i * 11 + rg() * 4);
          geo.add(u);
        }
    }
    if (G.boats) {
      for (let i = 0; i < 9; i++) {
        const bt = mkBoat(G.boats, [0xe8504a, 0xffc928, 0x2f80ed, 0xffffff, 0x3fbf8f][i % 5]);
        let x,
          z,
          ax,
          lo,
          hi,
          r = rg();
        if (s === 'b') {
          x = -110 + i * 26 + rg() * 8;
          z = -D - 14 - rg() * 55;
          ax = 'x';
          lo = -130;
          hi = 130;
          bt.rotation.y = Math.PI / 2;
        } else if (s === 'l') {
          x = -D - 14 - rg() * 55;
          z = -30 + i * 14 + rg() * 6;
          ax = 'z';
          lo = -60;
          hi = 130;
          bt.rotation.y = 0;
        } else {
          x = D + 14 + rg() * 55;
          z = -40 + i * 12 + rg() * 6;
          ax = 'z';
          lo = -60;
          hi = 130;
          bt.rotation.y = 0;
        }
        bt.position.set(x, 0.05, z);
        bt.userData.ph = r * 6;
        geo.add(bt);
        W.geoFx.push({ k: 'b', o: bt, ph: r * 6, ax, v: (0.35 + r * 0.3) * (r > 0.5 ? 1 : -1), lo, hi });
      }
    }
    water.push(s);
  });
  const riverPts: any = [];
  (G.riv || []).forEach((r: any) => {
    const bank = ribbon(
      r.p,
      r.w + 4,
      0.035,
      new T.MeshStandardMaterial({ color: mixc(b, 0xd8c48a, 0.55), roughness: 1 }),
    );
    geo.add(bank);
    const rb = ribbon(r.p, r.w, 0.05, waterMat(r.c || 0x4f8fa8, 1, 1));
    geo.add(rb);
    const cv = rb.userData.curve;
    for (let i = 0; i <= 24; i++) {
      const p = cv.getPoint(i / 24);
      riverPts.push([p.x, p.z, r.w]);
    }
    if (r.boat)
      for (let i = 0; i < 4; i++) {
        const t = 0.2 + i * 0.2,
          p = cv.getPoint(t),
          q = cv.getPoint(Math.min(1, t + 0.02)),
          bt = mkBoat(r.boat, 0x8a5a3a);
        bt.position.set(p.x + (i % 2 ? 2 : -2), 0.06, p.z);
        bt.rotation.y = Math.atan2(p.x - q.x, q.z - p.z) + (Math.PI / 2) * 0;
        bt.rotation.y = Math.atan2(q.x - p.x, q.z - p.z) - Math.PI / 2;
        geo.add(bt);
        W.geoFx.push({ k: 'b', o: bt, ph: i, ax: 'x', v: 0, lo: -999, hi: 999 });
      }
    for (let i = 0; i < 14; i++) {
      const t = rg(),
        p = cv.getPoint(t),
        s2 = rg() < 0.5 ? -1 : 1,
        tr = mkTree(rg() < 0.5 ? th.tree || 'neem' : CC() === 'in' ? 'palm' : th.tree || 'neem', 0.9);
      tr.position.set(p.x + s2 * (r.w / 2 + 4.5), 0, p.z);
      geo.add(tr);
    }
  });
  const lakes = G.lake || [];
  lakes.forEach((l: any) => {
    const m2 = waterMat(l.c || 0x3a9bb0, l.rx / 6, l.rz / 6);
    let sh, wt;
    if (l.rect) {
      sh = box(l.rx * 2 + 5, 0.06, l.rz * 2 + 5, sand, l.x, 0.03, l.z, false);
      wt = planeXZ(l.x - l.rx, l.x + l.rx, l.z - l.rz, l.z + l.rz, 0.05, m2);
    } else {
      sh = new T.Mesh(new T.CircleGeometry(1, 40), mat(sand));
      sh.rotation.x = -Math.PI / 2;
      sh.scale.set(l.rx + 3, l.rz + 3, 1);
      sh.position.set(l.x, 0.03, l.z);
      wt = new T.Mesh(new T.CircleGeometry(1, 40), m2);
      wt.rotation.x = -Math.PI / 2;
      wt.scale.set(l.rx, l.rz, 1);
      wt.position.set(l.x, 0.05, l.z);
      wt.receiveShadow = true;
    }
    geo.add(sh);
    geo.add(wt);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + rg() * 0.3,
        tr = mkTree(
          i % 3
            ? th.tree || 'neem'
            : CC() === 'in' || th.tree === 'date' || th.tree === 'rain'
              ? 'palm'
              : th.tree || 'neem',
          0.9,
        );
      tr.position.set(l.x + Math.cos(a) * (l.rx + 5.5), 0, l.z + Math.sin(a) * (l.rz + 5.5));
      geo.add(tr);
    }
    const bt = mkBoat('sail', [0xe8504a, 0xffc928, 0x2f80ed][Math.floor(rg() * 3)]);
    bt.position.set(l.x - l.rx * 0.4, 0.05, l.z + l.rz * 0.3);
    geo.add(bt);
    W.geoFx.push({ k: 'b', o: bt, ph: rg() * 6, ax: 'x', v: 0.12, lo: l.x - l.rx * 0.6, hi: l.x + l.rx * 0.1 });
  });
  if (G.hill) {
    const h = G.hill,
      m1 = new T.MeshStandardMaterial({ color: h.c, roughness: 1, flatShading: true }),
      m2 = new T.MeshStandardMaterial({ color: h.c2 || h.c, roughness: 1, flatShading: true });
    for (let i = 0; i < h.n; i++) {
      const a = ((h.a[0] + ((h.a[1] - h.a[0]) * (i + rg() * 0.7)) / h.n) * Math.PI) / 180,
        r = h.r[0] + rg() * (h.r[1] - h.r[0]),
        hh = h.h[0] + rg() * (h.h[1] - h.h[0]);
      let o;
      if (h.k === 'dome') {
        const rad = 3 + rg() * 4;
        o = new T.Mesh(new T.SphereGeometry(rad, 10, 8), i % 2 ? m1 : m2);
        o.scale.set(1.2, 0.62, 1);
        o.position.set(Math.cos(a) * r, hh * 0.2, Math.sin(a) * r);
      } else {
        const rad = hh * (0.85 + rg() * 0.5);
        o = new T.Mesh(new T.ConeGeometry(rad, hh, 7, 1), i % 2 ? m1 : m2);
        o.position.set(Math.cos(a) * r, hh / 2 - 0.6, Math.sin(a) * r);
        o.rotation.y = rg() * 6;
      }
      o.castShadow = true;
      o.receiveShadow = true;
      geo.add(o);
    }
  }
  if (G.orange) {
    for (let i = 0; i < 5; i++)
      for (let j = 0; j < 4; j++) {
        const t = mkTree('neem', 0.7);
        t.position.set(G.orange[0] - i * 5, 0, G.orange[1] + j * 5);
        geo.add(t);
        for (let k = 0; k < 3; k++)
          geo.add(
            meshAt(
              new T.SphereGeometry(0.2, 8, 6),
              mat(0xff9f1a),
              t.position.x + Math.cos(k * 2.1) * 0.55,
              1.5,
              t.position.z + Math.sin(k * 2.1) * 0.55,
              false,
            ),
          );
      }
  }
  (G.mons || []).slice(1).forEach(([ty, x, z, s, lh, fx]: any) => {
    const m = mkMon(ty) || mkLandmark(ty);
    m.scale.setScalar(s || 1.4);
    m.position.set(x, ty === 'buddha' ? 0.05 : 0, z);
    m.rotation.y = fx != null ? fx : Math.atan2(-x, -z);
    geo.add(m);
    m.traverse((o: any) => {
      if (o.userData.vane) W.geoFx.push({ k: 'vane', o });
      if (o.userData.wheel) W.geoFx.push({ k: 'wheel', o });
    });
  });
  const hiddenSky = (p: any) => {
    const [x, z] = p;
    if (water.includes('b') && z < -D + 1) return 1;
    if (water.includes('l') && x < -D + 1) return 1;
    if (water.includes('r') && x > D - 1) return 1;
    for (const q of riverPts) if (Math.hypot(q[0] - x, q[1] - z) < q[2] / 2 + 8) return 1;
    for (const l of lakes) if (Math.hypot((x - l.x) / (l.rx + 8), (z - l.z) / (l.rz + 8)) < 1) return 1;
    if (G.hill) {
      const an = ((Math.atan2(z, x) * 180) / Math.PI + 360) % 360,
        a0 = G.hill.a[0] % 360,
        a1 = G.hill.a[1] - (G.hill.a[0] - a0);
      if (G.hill.a[1] - G.hill.a[0] >= 360 || (an >= a0 - 6 && an <= a1 + 6)) return 1;
    }
    return 0;
  };

  /* a real neighbourhood around the campus: ring road, blocks of buildings, mixed heights */
  if (!mapped) {
    const RV = RGN(),
      R = 24.5 + OFS,
      roadM = new T.MeshStandardMaterial({ color: RV.road, roughness: 0.95 }),
      rw = CC() === 'us' || CC() === 'ae' ? 3.2 : CC() === 'uk' ? 1.8 : 2.2,
      L = 2 * (R + 8);
    [
      [0, R, L, rw],
      [0, -R, L, rw],
      [R, 0, rw, L],
      [-R, 0, rw, L],
    ].forEach(([x, z, w, d]) => {
      if (
        !(water.includes('b') && z < -D + 1) &&
        !(water.includes('l') && x < -D + 1) &&
        !(water.includes('r') && x > D - 1)
      ) {
        geo.add(box(w, 0.05, d, roadM, x, 0.03, z, false));
        /* centre line: yellow in the US, white elsewhere, dashed */ for (let q = -L / 2; q < L / 2; q += 2.4)
          geo.add(
            box(w > d ? 1.1 : 0.08, 0.055, w > d ? 0.08 : 1.1, RV.line, w > d ? q : x, 0.035, w > d ? z : q, false),
          );
      }
    });
    const pal = RV.pal,
      roofs = RV.roofs;
    let n = 0;
    for (let sd = 0; sd < 4; sd++)
      for (let row = 0; row < 3; row++)
        for (let t = -46; t <= 46; t += row ? 6.4 : 5.2) {
          n++;
          const j = (rg() - 0.5) * 2,
            off = row === 0 ? 19.6 + OFS + rg() * 0.4 : R + (row === 2 ? 9.5 : 4.8) + rg() * 1.2,
            a = t + j,
            x = sd < 2 ? a : sd === 2 ? off : -off,
            z = sd < 2 ? (sd === 0 ? off : -off) : a;
          if (hiddenSky([x, z])) continue;
          if ((G.mons || []).some((m: any) => Math.hypot(m[1] - x, m[2] - z) < 11)) continue;
          if (Object.values(LANDS).some((l: any) => Math.hypot(l.x - x, l.z - z) < (row ? 7 : 6))) continue;
          if (row === 0 && Math.max(Math.abs(x), Math.abs(z)) > R - 2) continue;
          if (rg() < 0.12) continue;
          const w = row ? 3 + rg() * 2.2 : 2.6 + rg() * 1.6,
            d = row ? 3 + rg() * 2 : 2.8 + rg() * 0.8,
            h = RV.h[row] + rg() * RV.hv[row],
            m = facade(
              Math.max(2, Math.round(w / 1.2)),
              Math.max(2, Math.round(h / 1.3)),
              pal[n % pal.length],
              roofs[n % 3],
            );
          const bx = box(w, h, d, m, x, h / 2, z, true);
          geo.add(bx);
          const rc = roofs[n % roofs.length];
          /* the region's building forms */
          if (RV.form === 'tank') {
            if (rg() < 0.65)
              geo.add(
                cyl(0.32, 0.32, 0.55, 0x1f2226, x + (rg() - 0.5) * w * 0.4, h + 0.28, z + (rg() - 0.5) * d * 0.4, 10),
              );
            if (rg() < 0.3)
              geo.add(
                box(
                  w * 0.9,
                  0.06,
                  0.5,
                  [0xe8504a, 0x2f80ed, 0xf2c230][n % 3],
                  x,
                  1.25,
                  z + (sd === 0 ? -d / 2 - 0.26 : sd === 1 ? d / 2 + 0.26 : 0),
                  false,
                ),
              );
          } else if (RV.form === 'pitched' || RV.form === 'terrace' || RV.form === 'tin') {
            if (h < (RV.form === 'pitched' ? 7 : 9)) {
              const gg = new T.Group();
              gg.position.set(x, 0, z);
              hip(
                gg,
                w * 1.04,
                d * 1.04,
                h,
                RV.form === 'tin' ? 0.45 : Math.min(w, d) * 0.42,
                RV.form === 'tin' ? roofs[(n + 1) % roofs.length] : rc,
              );
              geo.add(gg);
              if (RV.form === 'terrace' && rg() < 0.7)
                geo.add(box(0.25, 0.6, 0.25, 0x8a5a44, x + w * 0.25, h + Math.min(w, d) * 0.3, z, false));
            } else geo.add(box(w * 0.5, 0.9, d * 0.5, 0x8f8a82, x, h + 0.45, z, false));
          } else if (RV.form === 'slab') {
            geo.add(
              box(w * 1.01, 0.25, d * 1.01, [0x2f80ed, 0xe8504a, 0x3fbf8f, 0xf2c230][n % 4], x, h * 0.62, z, false),
            );
            geo.add(
              box(w * 1.01, 0.25, d * 1.01, [0x2f80ed, 0xe8504a, 0x3fbf8f, 0xf2c230][n % 4], x, h * 0.3, z, false),
            );
          } else if (RV.form === 'parapet') {
            geo.add(box(w * 1.02, 0.35, d * 1.02, mixc(rc, 0xffffff, 0.2), x, h + 0.17, z, false));
            if (row === 2 && h > 10) geo.add(box(w * 0.3, 2, d * 0.3, 0xcfd8e3, x, h + 1, z, false));
          } else if (rg() < 0.4) geo.add(box(w * 0.5, 0.9, d * 0.5, 0x8f8a82, x, h + 0.45, z, false));
          if (rg() < 0.3) {
            const tr = mkTree(th.tree || 'neem', 0.8);
            tr.position.set(
              x + (sd < 2 ? 0 : sd === 2 ? -w / 2 - 1 : w / 2 + 1),
              0,
              z + (sd < 2 ? (sd === 0 ? -d / 2 - 1 : d / 2 + 1) : 0),
            );
            geo.add(tr);
          }
        }
  }
  (W.skyB || []).forEach((s: any) => {
    s.m.visible = !mapped && !hiddenSky([s.x, s.z]);
  });
  /* The city round the campus is hundreds of separate walls, roofs and trees that never move. Join them, one mesh
     per look, so the graphics card is told about a few dozen things each frame, not a thousand (lib/client/bake.ts).
     Boats and anything else the city moves (W.geoFx) are left as they are. */
  bake(T, geo, new Set(W.geoFx.map((f: any) => f.o).filter(Boolean)));
}
/* ---- people and traffic ---- */
const SKINS_BY: any = {
  in: [0x8d5524, 0xc68642, 0xa0663b, 0x6b4423, 0xd9a066],
  us: [0xf1c9a5, 0xe0ac82, 0xc68642, 0x8d5524, 0x5e3620, 0xf6d5bb],
  uk: [0xf6d5bb, 0xf1c9a5, 0xe0ac82, 0xc68642, 0x6e3f24],
  sg: [0xf3d3b0, 0xeecaa2, 0xe0ac82, 0xd9a066, 0xa86b44],
  ae: [0xecc49c, 0xe0ac82, 0xc68642, 0xa0663b, 0x8d5524],
  ng: [0x8d5524, 0x764528, 0x5e3620, 0x4a2a18, 0xa0663b],
};
const pickSkin = () => {
  const a = SKINS_BY[CC()] || SKINS_BY.in;
  return a[Math.floor(Math.random() * a.length)];
};
function mkWalker(c: any, skin?: string, hair?: string) {
  const T = THREE,
    g = new T.Group(),
    legs = new T.Group(),
    arms = new T.Group();
  for (const x of [-0.06, 0.06]) {
    const hip = new T.Group(),
      arm = new T.Group(),
      knee = new T.Group();
    hip.position.set(x, 0.26, 0);
    knee.position.y = -0.125;
    hip.add(box(0.076, 0.13, 0.085, 0x26344a, 0, -0.063, 0), knee);
    knee.add(box(0.071, 0.11, 0.08, 0x26344a, 0, -0.055, 0), box(0.08, 0.035, 0.127, 0xf4e5ce, 0, -0.107, 0.017));
    arm.position.set(x * 2, 0.49, 0);
    arm.add(box(0.064, 0.21, 0.077, c, 0, -0.092, 0.014));
    legs.add(hip);
    arms.add(arm);
  }
  g.add(legs, arms);
  g.userData = { legs, arms };
  g.add(meshAt(new T.CapsuleGeometry(0.11, 0.18, 4, 8), mat(c), 0, 0.4, 0));
  g.add(meshAt(new T.SphereGeometry(0.095, 10, 8), mat(skin || pickSkin()), 0, 0.64, 0));
  g.add(
    meshAt(new T.SphereGeometry(0.1, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2.2), mat(hair || 0x1b1b1b), 0, 0.66, -0.01),
  );
  const span = W.walkSpan || 2,
    xi = GW / 2 - span + rnd(2 * span + 1),
    zi = GW / 2 - span + rnd(2 * span + 1);
  /* which side of a street they keep to */
  const px = Math.random() < 0.5 ? -1 : 1,
    pz = Math.random() < 0.5 ? -1 : 1;
  g.userData = { ...g.userData, xi, zi, nx: xi, nz: zi, px, pz, t: 1, spd: 0.7 + Math.random() * 0.6 };
  g.position.set(XG[xi], 0.22, ZG[zi]);
  return g;
}
// Stallholders and staff greet nearby walkers, then return to their work.
function greetVisitors(t: number, dt: number) {
  const hosts = W.commons?.userData.hosts;
  if (!hosts?.length) return;
  for (const h of hosts) {
    const u = h.userData,
      arm = u.arms.children[1];
    if (t >= (u.lookAtTime || 0)) {
      u.lookAtTime = t + 260;
      let near = 3.24,
        angle = 0;
      for (const w of W.walkers) {
        const dx = w.position.x - h.position.x,
          dz = w.position.z - h.position.z;
        const d = dx * dx + dz * dz;
        if (dz > 0 && d < near) {
          near = d;
          angle = Math.atan2(dx, dz);
        }
      }
      u.heading = angle;
      if (near < 3.24 && t >= (u.nextWave || 0)) {
        u.wave = t;
        u.nextWave = t + 4600;
      }
    }
    const elapsed = t - (u.wave ?? -2000);
    const lift = elapsed >= 0 && elapsed < 1300 ? Math.min(1, elapsed / 260, (1300 - elapsed) / 260) : 0;
    h.rotation.y += ((u.heading || 0) - h.rotation.y) * Math.min(1, dt * 5);
    arm.rotation.z = lift * (2.45 + 0.27 * Math.sin(elapsed * 0.014));
    arm.rotation.x = -0.14 - 0.22 * lift;
  }
}
// Visitors stay on the street grid. Stop at the nearest corner instead of crossing a building.
function workplace(role: string): { x: number; z: number } | null {
  if (!S || S.phase !== 'hq' || !W.blds) return null;
  const key = vcity() + '|' + S.b.map((b: any) => b.t + b.lvl).join(',');
  if (W.workKey !== key) {
    W.workKey = key;
    W.workAt = {};
  }
  if (role in W.workAt) return W.workAt[role];
  const here = S.b.filter((b: any) => b.lvl > 0 && cityOf(b.i) === vcity() && W.blds[b.i]);
  let works: any = null;
  try {
    works = E.worksInfo();
  } catch {}
  const at = workplaceOf(role, here, works?.i);
  const g = at && W.blds[at.i].g;
  return (W.workAt[role] = g ? { x: g.position.x, z: g.position.z } : null);
}
/* Someone with standing work in a building (in charge of the works, minding the store) walks to that building,
   whatever their own job is (lib/client/named-figures.ts). */
function plotGoal(plot: any): { x: number; z: number } | null {
  const g = plot != null && W.blds && W.blds[plot] && cityOf(plot) === vcity() ? W.blds[plot].g : null;
  return g ? { x: g.position.x, z: g.position.z } : null;
}
/* The named people with standing work, and the building it is in when it has one. */
function standingNow(): Record<string, { plot?: number | null }> {
  const out: Record<string, { plot?: number | null }> = {};
  if (!S || S.phase !== 'hq') return out;
  try {
    const works: any = E.worksInfo();
    for (const m of (E.mandateInfo() || []) as any[])
      if (m.active && m.pid) out[String(m.pid)] = m.minds && works ? { plot: works.i } : {};
    const head = chargeNow();
    if (head) out[head.pid] = { plot: works ? works.i : null };
    for (const t of ['sales', 'mkt']) {
      const h = headNow(t),
        at = h && S.b.find((b: any) => b.t === t && b.lvl > 0 && cityOf(b.i) === vcity());
      if (h) out[h.pid] = { plot: at ? at.i : null };
    }
  } catch {}
  return out;
}
/* The name tag over a named figure: amber for someone with standing work, navy for the rest. Light letters on a
   dark tag both times: at this size dark letters on a light tag fade. */
function nameTag(name: string, standing: boolean, step = 0) {
  const T = THREE,
    tag = new T.Sprite(
      new T.SpriteMaterial({
        map: standing ? signTex(name, '#8a5412', '#fff6e6') : signTex(name, '#10223a', '#fff6e6'),
        depthTest: false,
        transparent: true,
        /* the same size on screen however far the camera is, so a name can be read from the usual view */
        sizeAttenuation: false,
        /* and the same colours by day and by night: the tag is a label, not part of the lit scene */
        toneMapped: false,
        fog: false,
      }),
    );
  tag.scale.set(0.052, 0.0195, 1);
  /* people of one job stand at the same building: tags at three heights, so names stack instead of covering each other */
  tag.position.set(0, 1.0 + 0.36 * (step % 3), 0);
  tag.renderOrder = 6;
  return tag;
}
function visitorStep(u: any, options: number[][]) {
  const stops = W.commons?.userData.stops;
  if (u.partner) {
    const next = officeDirection(u.xi - GW / 2, u.zi - GW / 2);
    if (!next[0] && !next[1]) {
      u.arrived = true;
      u.pause = 3.2;
      u.look = (-3 * Math.PI) / 4;
    }
    return next;
  }
  if (u.role !== 'visitor') {
    // staff go to the building their job is done in (lib/client/workplace.ts)
    const goal = plotGoal(u.plot) || workplace(u.role);
    return goal ? stepToWork(u, options, goal, XG, ZG, rnd) : options[rnd(options.length)];
  }
  if (!stops?.length) return options[rnd(options.length)];
  if (u.wander > 0) {
    u.wander--;
    return options[rnd(options.length)];
  }
  const goal = stops[(u.stop || 0) % stops.length];
  const distance = ([dx, dz]: number[]) => Math.hypot(XG[u.xi + dx] - goal.x, ZG[u.zi + dz] - goal.z);
  const best = options.reduce((a, b) => (distance(a) < distance(b) ? a : b));
  if (distance(best) < distance([0, 0]) - 0.001) return best;
  u.stop = (u.stop || 0) + 1;
  u.pause = W.weather ? 0.7 : 1.6;
  u.look = Math.atan2(goal.x - XG[u.xi], goal.z - ZG[u.zi]);
  u.wander = 2;
  return options[rnd(options.length)];
}
// The first buyer waits at the counter, receives their order and walks away.
// Attach to the house, so rebuilding the annex doesn't restart the visit.
function syncBuyer() {
  const home = W.home,
    u = home.userData;
  const open = S.phase === 'garage' && S.workplace?.opened && S.workplace.lead;
  const key = JSON.stringify([S.co, S.city, S.sector, S.name]);
  if (u.buyer && (!open || u.visitKey !== key || S.mi > 0 || (S.firstOrder && RM))) {
    drop(home, u.buyer);
    u.buyer = null;
  }
  if (!open || S.mi > 0) return;
  if (S.firstOrder) {
    if (u.buyer && u.paidAt == null) u.paidAt = 0;
    return;
  }
  if (u.buyer) return;
  const guest = mkWalker(0x267b82);
  guest.position.set(2.22, 0.12, 1.04);
  guest.rotation.y = Math.PI;
  const goodsOrder = goods();
  const item = goodsOrder ? box(0.17, 0.2, 0.12, 0xe4aa65) : box(0.09, 0.15, 0.024, 0x24364a);
  item.position.set(0, -0.21, 0.035);
  item.add(
    box(
      goodsOrder ? 0.11 : 0.07,
      goodsOrder ? 0.07 : 0.115,
      0.008,
      goodsOrder ? 0xfff1ca : 0x9ae7f0,
      0,
      0,
      goodsOrder ? 0.063 : 0.014,
      false,
    ),
  );
  item.visible = !goodsOrder;
  guest.userData.arms.children[1].add(item);
  guest.userData.item = item;
  guest.userData.arms.children[1].rotation.x = -1;
  home.add(guest);
  u.visitKey = key;
  u.buyer = guest;
  u.paidAt = null;
}
function animateBuyer(dt: number) {
  const home = W.home,
    u = home.userData,
    g = u.buyer;
  if (!g || u.paidAt == null || !home.visible) return;
  const t = (u.paidAt += dt);
  if (t >= 3.1) {
    drop(home, g);
    u.buyer = null;
    return;
  }
  const { arms, legs, item } = g.userData;
  item.visible = true;
  const turn = Math.min(1, Math.max(0, (t - 0.42) / 0.58));
  const walk = Math.max(0, t - 1);
  g.rotation.y = Math.PI - Math.PI * 0.62 * turn * turn * (3 - 2 * turn);
  const swing = Math.sin(walk * 10);
  g.position.set(2.22 + walk * 0.82, 0.12 + Math.abs(swing) * 0.022, 1.04 + walk * 0.32);
  for (let i = 0; i < 2; i++) {
    const step = swing * (i ? 1 : -1);
    legs.children[i].rotation.x = step * 0.47;
    legs.children[i].children[1].rotation.x = Math.max(0, -step) * 0.48;
    arms.children[i].rotation.x = i ? -1 + turn * 0.78 - step * 0.12 : -step * 0.38;
  }
  g.scale.setScalar(1 - Math.max(0, t - 2.8) / 0.3);
}
function stepWalker(w: any, dt: number) {
  const u = w.userData;
  // where someone stands at work is a little off the street corner; they ease out to it and back, never jump
  const standing = u.pause > 0 && u.sx !== undefined,
    ease = Math.min(1, dt * 2.5);
  u.ox = (u.ox || 0) + ((standing ? u.sx : 0) - (u.ox || 0)) * ease;
  u.oz = (u.oz || 0) + ((standing ? u.sz : 0) - (u.oz || 0)) * ease;
  if (u.pause > 0 || u.arrived) {
    u.pause = Math.max(0, u.pause - dt);
    w.position.set(XG[u.xi] + aside(u.xi - GW / 2, u.px) + u.ox, 0.25, ZG[u.zi] + aside(u.zi - GW / 2, u.pz) + u.oz);
    w.rotation.y = u.look;
    for (let i = 0; i < 2; i++) {
      u.legs.children[i].rotation.x = u.legs.children[i].children[1].rotation.x = 0;
      u.arms.children[i].rotation.x = i ? -0.9 - 0.24 * Math.sin(u.pause * 6) : -0.1;
      if (u.partner && i === 1) {
        const wave = Math.min(1, u.pause, 3.2 - u.pause);
        u.arms.children[i].rotation.z = wave * (2.3 + 0.22 * Math.sin(u.pause * 7));
        u.arms.children[i].rotation.x = -0.12 - 0.15 * wave;
      }
    }
    return;
  }
  u.t += (dt * u.spd) / SP;
  if (u.t >= 1) {
    u.xi = u.nx;
    u.zi = u.nz;
    u.t -= 1;
    const span = W.walkSpan || 2;
    const options = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ].filter(([x, z]) => Math.max(Math.abs(u.xi + x - GW / 2), Math.abs(u.zi + z - GW / 2)) <= span);
    const [dx, dz] = visitorStep(u, options);
    u.nx = u.xi + dx;
    u.nz = u.zi + dz;
  }

  const x0 = XG[u.xi] + aside(u.xi - GW / 2, u.px),
    z0 = ZG[u.zi] + aside(u.zi - GW / 2, u.pz),
    x1 = XG[u.nx] + aside(u.nx - GW / 2, u.px),
    z1 = ZG[u.nz] + aside(u.nz - GW / 2, u.pz);
  w.position.x = x0 + (x1 - x0) * u.t + u.ox;
  w.position.z = z0 + (z1 - z0) * u.t + u.oz;
  if (x1 !== x0 || z1 !== z0) w.rotation.y = Math.atan2(x1 - x0, z1 - z0);
  const phase = u.t * Math.PI * 8,
    s = Math.sin(phase);
  w.position.y = 0.25 + 0.024 * s * s;
  for (let i = 0; i < 2; i++) {
    const sign = i ? 1 : -1,
      leg = u.legs.children[i];
    leg.rotation.x = s * sign * 0.57;
    leg.children[1].rotation.x = 0.65 * Math.max(0, -sign * Math.cos(phase));
    u.arms.children[i].rotation.x = -s * sign * 0.46 - 0.12;
  }
}
const CC = () => (S && S.country) || CTY || 'in';
if (typeof document !== 'undefined')
  document.addEventListener(
    'click',
    (e: any) => {
      const m = document.querySelector('#bar details.more[open],#tabbar details.more[open]');
      if (m && (!m.contains(e.target) || e.target.closest('.menu [data-act],.menu a'))) m.removeAttribute('open');
    },
    true,
  );
const fmtLeft = (ms: any) => {
  const t = Math.max(0, Math.ceil(ms / 1000)),
    h = Math.floor(t / 3600),
    m = Math.floor((t % 3600) / 60),
    x = t % 60;
  return h ? `${h}h ${m}m` : m ? `${m}m ${String(x).padStart(2, '0')}s` : `${x}s`;
};
if (typeof window !== 'undefined')
  setInterval(() => {
    const els = document.querySelectorAll('.gate-t[data-at]');
    let due = false;
    els.forEach((e: any) => {
      const l = +e.dataset.at - now();
      if (l <= 0) due = true;
      else e.textContent = fmtLeft(l);
    });
    if (due && S) render();
  }, 1000);
if (typeof window !== 'undefined') window.__money = (v: any) => money(v);
const STALL = { in: 'CHAI', us: 'COFFEE', uk: 'TEA', sg: 'KOPI', ae: 'KARAK', ng: 'SUYA' };
/* taxi colours by country: [body, cabin, roof sign] */
const TAXI: any = {
  us: [0xf2c230, 0x2a3440, 0x222222],
  uk: [0x1b1d22, 0x2a3440, 0xf2c230],
  sg: [0x2f80ed, 0xdde6ef, 0xffffff],
  ae: [0xf3ead8, 0x2a3440, 0xd9473c],
  ng: [0xf2c230, 0xf2c230, 0x1b1d22],
};
/* small SVG flag, 14 x 12, top-left at (x,y) */
function svgFlag(x: any, y: any) {
  const c = CC(),
    R = (a: any, b: any, w: any, h: any, f: any) =>
      `<rect x="${x + a}" y="${y + b}" width="${w}" height="${h}" fill="${f}"/>`;
  if (c === 'us')
    return (
      [0, 1, 2, 3, 4, 5, 6].map((k) => R(0, (k * 12) / 7, 14, 12 / 7, k % 2 ? '#fff' : '#b22234')).join('') +
      R(0, 0, 6, (12 * 4) / 7, '#3c3b6e')
    );
  if (c === 'uk')
    return (
      R(0, 0, 14, 12, '#012169') +
      `<path d="M${x} ${y}L${x + 14} ${y + 12}M${x + 14} ${y}L${x} ${y + 12}" stroke="#fff" stroke-width="2.4"/><path d="M${x} ${y}L${x + 14} ${y + 12}M${x + 14} ${y}L${x} ${y + 12}" stroke="#c8102e" stroke-width="1"/>` +
      R(0, 4.5, 14, 3, '#fff') +
      R(5.5, 0, 3, 12, '#fff') +
      R(0, 5.2, 14, 1.6, '#c8102e') +
      R(6.2, 0, 1.6, 12, '#c8102e')
    );
  if (c === 'sg')
    return (
      R(0, 0, 14, 6, '#ef3340') +
      R(0, 6, 14, 6, '#fff') +
      `<circle cx="${x + 3.5}" cy="${y + 3}" r="1.8" fill="#fff"/><circle cx="${x + 4.2}" cy="${y + 3}" r="1.6" fill="#ef3340"/>`
    );
  if (c === 'ae')
    return (
      R(3.5, 0, 10.5, 4, '#00732f') + R(3.5, 4, 10.5, 4, '#fff') + R(3.5, 8, 10.5, 4, '#000') + R(0, 0, 3.5, 12, '#f00')
    );
  if (c === 'ng') return R(0, 0, 4.67, 12, '#008751') + R(4.67, 0, 4.67, 12, '#fff') + R(9.33, 0, 4.67, 12, '#008751');
  return R(0, 0, 14, 4, '#ff9933') + R(0, 4, 14, 4, '#fff') + R(0, 8, 14, 4, '#138808');
}
function wheel(g: any, x: any, z: any, r = 0.09) {
  g.add(cyl(r, r, 0.06, 0x1c1c1c, x, r, z, 12).rotateX(Math.PI / 2));
}
/* delivery businesses fill the road with their own riders: a scooter in your colour with a delivery box */
const DELIV = ['qcom', 'food', 'logistics', 'pet', 'pharma', 'b2b'];
function mkRider(k: any) {
  const T = THREE,
    g: any = new T.Group();
  let col = 0xff7a1a;
  try {
    col = C3(E.brandInfo(S).color).getHex();
  } catch (e) {}
  g.add(rbox(0.45, 0.16, 0.14, col, 0, 0.24, 0, 0.05));
  g.add(box(0.06, 0.26, 0.06, 0x333, 0.2, 0.4, 0));
  g.add(meshAt(new T.CapsuleGeometry(0.08, 0.14, 4, 8), mat(col), -0.03, 0.5, 0));
  g.add(meshAt(new T.SphereGeometry(0.08, 10, 8), mat(0x222222), -0.03, 0.7, 0));
  g.add(rbox(0.2, 0.2, 0.2, col, -0.22, 0.5, 0, 0.03));
  g.add(box(0.21, 0.04, 0.21, 0xffffff, -0.22, 0.6, 0, false));
  wheel(g, 0.18, 0, 0.08);
  wheel(g, -0.18, 0, 0.08);
  g.userData.p = (k * 0.37) % 1;
  g.userData.v = 0.011 + (k % 3) * 0.002;
  return g;
}
function mkCar(k: any) {
  if (W.depotTier >= 4 && k % 6 === 4) {
    const van = new THREE.Group();
    van.add(
      rbox(0.84, 0.48, 0.48, 0xe8edef, -0.18, 0.37, 0, 0.06),
      rbox(0.36, 0.41, 0.46, 0xffb34a, 0.42, 0.32, 0, 0.05),
      box(0.32, 0.17, 0.465, 0x273d5c, 0.435, 0.43, 0),
      box(0.78, 0.09, 0.49, 0x386e93, -0.18, 0.36, 0),
    );
    for (const x of [-0.4, 0.42]) for (const z of [-0.22, 0.22]) wheel(van, x, z, 0.12);
    van.userData = { p: (k * 0.37) % 1, v: 0.009 };
    return van;
  }
  if (S && S.phase === 'hq' && DELIV.includes(S.sector) && k % 3 === 1) return mkRider(k);
  const T = THREE,
    g: any = new T.Group(),
    kind = k % 5;
  if ((kind === 0 || kind === 3) && CC() !== 'in') {
    /* local taxi (or Lagos danfo bus) */ const tc = TAXI[CC()] || TAXI.us;
    if (CC() === 'ng' && kind === 3) {
      g.add(rbox(1.1, 0.5, 0.48, tc[0], 0, 0.42, 0, 0.08));
      g.add(box(1.02, 0.16, 0.5, 0x1b1d22, 0, 0.52, 0, false));
      g.add(box(1.12, 0.04, 0.5, 0x1b1d22, 0, 0.3, 0, false));
      [-0.34, 0.34].forEach((x) => {
        wheel(g, x, 0.2, 0.09);
        wheel(g, x, -0.2, 0.09);
      });
    } else {
      g.add(rbox(0.84, 0.3, 0.44, tc[0], 0, 0.3, 0, 0.08));
      g.add(rbox(0.5, 0.24, 0.4, tc[1], -0.04, 0.52, 0, 0.06));
      g.add(box(0.18, 0.07, 0.12, tc[2], -0.04, 0.68, 0, false));
      [-0.27, 0.27].forEach((x) => {
        wheel(g, x, 0.2);
        wheel(g, x, -0.2);
      });
    }
  } else if (kind === 0 || kind === 3) {
    /* auto-rickshaw */ g.add(rbox(0.62, 0.34, 0.4, 0x1fa35c, 0, 0.3, 0, 0.08));
    g.add(rbox(0.5, 0.3, 0.42, 0xffd23f, -0.04, 0.6, 0, 0.1));
    g.add(box(0.05, 0.2, 0.38, 0x222, 0.25, 0.5, 0, false));
    wheel(g, 0.24, 0, 0.08);
    wheel(g, -0.2, 0.17, 0.08);
    wheel(g, -0.2, -0.17, 0.08);
  } else if (kind === 1) {
    /* scooter */ g.add(rbox(0.45, 0.16, 0.14, [0xe8504a, 0x4f8ff7, 0xffffff][k % 3], 0, 0.24, 0, 0.05));
    g.add(box(0.06, 0.26, 0.06, 0x333, 0.2, 0.4, 0));
    g.add(meshAt(new T.CapsuleGeometry(0.08, 0.14, 4, 8), mat(ROLECOL.eng), -0.03, 0.5, 0));
    g.add(meshAt(new T.SphereGeometry(0.08, 10, 8), mat(0xe8504a), -0.03, 0.7, 0));
    wheel(g, 0.18, 0, 0.08);
    wheel(g, -0.18, 0, 0.08);
  } else if (kind === 2) {
    g.userData.bus = true;
    /* city bus */ g.add(rbox(1.6, 0.6, 0.5, 0xd9473c, 0, 0.45, 0, 0.08));
    g.add(box(1.5, 0.18, 0.52, 0x2a3440, 0, 0.55, 0, false));
    [-0.5, 0.5].forEach((x) => {
      wheel(g, x, 0.22, 0.1);
      wheel(g, x, -0.22, 0.1);
    });
  } else {
    /* hatchback */ g.add(rbox(0.8, 0.3, 0.44, [0xffffff, 0xc0c4c9, 0x2f80ed, 0xe8504a][k % 4], 0, 0.3, 0, 0.08));
    g.add(rbox(0.48, 0.24, 0.4, 0x2a3440, -0.06, 0.52, 0, 0.06));
    [-0.26, 0.26].forEach((x) => {
      wheel(g, x, 0.2);
      wheel(g, x, -0.2);
    });
  }
  g.userData.p = Math.random();
  g.userData.v = 0.008 + Math.random() * 0.006;
  return g;
}
function platformMotion(dt: number) {
  for (const platform of W.platforms || []) {
    const { rider, sign } = platform;
    // The first straight faces +z and its opposite faces -z.
    const bus = W.lane?.some((car: any) => car.bus && car.pause > 0 && (car.p < 0.5 ? 1 : -1) === sign);
    platformStep(platform, !!bus, dt);
    const { walk, boarding } = platform;
    rider.visible = boarding < 1 && walk > 0;
    if (!rider.visible) continue;
    rider.position.set(
      sign * (0.46 - 1.65 * (1 - walk)),
      0.28 + boarding * 0.08,
      sign * (W.roadRadius + 0.99 - 0.42 * boarding),
    );
    rider.rotation.y = walk < 1 ? (sign * Math.PI) / 2 : sign > 0 ? Math.PI : 0;
    rider.scale.setScalar(0.9 * Math.min(1, walk * 6, (1 - boarding) * 4));
    const stride = Math.sin((walk + boarding) * Math.PI * 6) * 0.48;
    for (let i = 0; i < 2; i++) {
      rider.userData.legs.children[i].rotation.x = i ? stride : -stride;
      rider.userData.arms.children[i].rotation.x = i ? -stride : stride;
    }
  }
}
function roadPt(p: number) {
  const R = (W.roadRadius || 14.9 + OFS) + 0.4,
    r = 1.05,
    len = 2 * (R - r),
    arc = (Math.PI * r) / 2;
  const q = (((p % 1) + 1) % 1) * 4,
    k = Math.floor(q),
    d = (q - k) * (len + arc);
  const theta = Math.max(0, (d - len) / r),
    a = (k * Math.PI) / 2;
  const x = d < len ? d - (R - r) : R - r + r * Math.sin(theta),
    z = R - r + r * Math.cos(theta);
  return [x * Math.cos(a) + z * Math.sin(a), z * Math.cos(a) - x * Math.sin(a), a + theta];
}

/* ---- trees, lamps, wild land ---- */
function mkTree(kind: any, s = 1) {
  const T = THREE,
    g: any = new T.Group();
  if (kind === 'pine' || kind === 'cypress') {
    g.add(cyl(0.07, 0.1, 0.6, 0x5a4030, 0, 0.3, 0, 6));
    const cc = kind === 'pine' ? 0x2f6a3e : 0x3f6a46;
    for (let i = 0; i < 3; i++)
      g.add(
        meshAt(
          new T.ConeGeometry((kind === 'pine' ? 0.62 : 0.42) - i * 0.12, 0.9, 7),
          new T.MeshStandardMaterial({ color: cc, roughness: 0.9, flatShading: true }),
          0,
          0.75 + i * 0.5,
          0,
        ),
      );
  } else if (kind === 'palm' || kind === 'date') {
    for (let i = 0; i < 5; i++) {
      const seg = cyl(0.07, 0.08, 0.45, 0x8a6a45, Math.sin(i * 0.4) * 0.08, 0.22 + i * 0.43, 0, 7);
      g.add(seg);
    }
    for (let i = 0; i < 7; i++) {
      const lf = box(1, 0.03, 0.2, 0x2e8b3e, 0, 0, 0, true);
      lf.position.set(Math.cos((i / 7) * Math.PI * 2) * 0.45, 2.25, Math.sin((i / 7) * Math.PI * 2) * 0.45);
      lf.rotation.set(0, (-i / 7) * Math.PI * 2, -0.35);
      g.add(lf);
    }
  } else {
    g.add(cyl(0.09, 0.13, 0.9, 0x6b4a2f, 0, 0.45, 0, 7));
    const col =
      kind === 'gulmohar'
        ? [0xe2552f, 0xf07a3a]
        : kind === 'oak'
          ? [0x3c7034, 0x47803c, 0x528a44]
          : kind === 'rain'
            ? [0x3f9a48, 0x52b052, 0x62bd5a]
            : [0x2f8a3a, 0x3fa34a, 0x4caf50];
    for (let i = 0; i < 3; i++) {
      const m = new T.MeshStandardMaterial({ color: col[i % col.length], roughness: 0.9, flatShading: true });
      g.add(
        meshAt(new T.IcosahedronGeometry(0.55 - i * 0.08, 0), m, (i - 1) * 0.25, 1.1 + i * 0.22, (i % 2) * 0.2 - 0.1),
      );
    }
  }
  g.scale.setScalar(s);
  return g;
}
function mkLamp() {
  const T = THREE,
    g: any = new T.Group();
  g.add(cyl(0.035, 0.05, 1.6, 0x3b3f45, 0, 0.8, 0, 8));
  g.add(box(0.4, 0.04, 0.05, 0x3b3f45, 0.18, 1.6, 0, false));
  const bulb = meshAt(new T.SphereGeometry(0.07, 10, 8), W.lampMat, 0.36, 1.56, 0, false);
  g.add(bulb, lampPool(0.36, 0, 1.9));
  return g;
}
/* The pool of light a lamp throws on the ground: a soft disc that only adds light, so it costs almost nothing
 (real lamps would light every surface on every frame). loop3D fades it in at dusk (lib/client/daylight.ts). */
function lampPool(x: any, z: any, r: any) {
  const T = THREE;
  if (!W.poolMat) {
    W.tex.pool = ctex(128, 128, (c: any) => {
      const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
      g.addColorStop(0, 'rgba(255,255,255,1)');
      g.addColorStop(0.35, 'rgba(255,255,255,.45)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g;
      c.fillRect(0, 0, 128, 128);
    });
    W.poolMat = new T.MeshBasicMaterial({
      map: W.tex.pool,
      color: 0xffc77a,
      transparent: true,
      opacity: 0,
      blending: T.AdditiveBlending,
      depthWrite: false,
      fog: false,
    });
  }
  const m = new T.Mesh(new T.CircleGeometry(r, 24), W.poolMat);
  m.rotation.x = -Math.PI / 2;
  m.position.set(x, 0.2, z);
  m.renderOrder = 2;
  return m;
}
function roadTex() {
  return ctex(64, 256, (x: any) => {
    x.fillStyle = '#3d4247';
    x.fillRect(0, 0, 64, 256);
    for (let i = 0; i < 400; i++) {
      x.fillStyle = Math.random() < 0.5 ? '#464b51' : '#363a3f';
      x.fillRect(Math.random() * 64, Math.random() * 256, 1.5, 1.5);
    }
    x.fillStyle = '#f4f1e8';
    for (let y = 8; y < 256; y += 40) x.fillRect(30, y, 4, 20);
  });
}
function skyDome() {
  const T = THREE;
  const u = { top: { value: C3(0x5aa9e6) }, bot: { value: C3(0xdff1ff) } };
  const m = new T.ShaderMaterial({
    uniforms: u,
    side: T.BackSide,
    depthWrite: false,
    fog: false,
    vertexShader:
      'varying vec3 vP;void main(){vP=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:
      'uniform vec3 top;uniform vec3 bot;varying vec3 vP;void main(){float h=clamp(vP.y*1.6+.15,0.,1.);gl_FragColor=vec4(mix(bot,top,h),1.);}',
  });
  const s = new T.Mesh(new T.SphereGeometry(240, 24, 12), m);
  s.userData.u = u;
  return s;
}
function init3D(el: any) {
  try {
    const T = THREE;
    W = {
      on: true,
      el,
      tex: {},
      blds: {},
      bub: {},
      lands: {},
      walkers: [],
      wkey: '',
      cars: [],
      fx: [],
      winMats: [],
      signMats: [],
      yaw: 0.78,
      pitch: 1.05,
      dist: 70,
      goalDist: 30,
      goalPitch: 1.08,
      shake: 0,
      tgt: { x: 0, y: 0, z: 0 },
      goal: { x: 0, z: 0 },
      last: 0,
      celeb: 0,
    };
    const r = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    r.setPixelRatio(Math.min(2, devicePixelRatio || 1));
    r.shadowMap.enabled = true;
    /* loop3D says when the shadows are drawn again (every other frame) */
    r.shadowMap.autoUpdate = false;
    r.shadowMap.type = T.PCFSoftShadowMap;
    r.toneMapping = T.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.05;
    r.outputColorSpace = T.SRGBColorSpace;
    el.appendChild(r.domElement);
    W.r = r;
    const sc = new T.Scene();
    W.sc = sc;
    W.skyD = C3(0x5aa9e6);
    W.skyN = C3(0x07090d);
    W.horD = C3(0xdff1ff);
    W.horN = C3(0x1a2130);
    sc.fog = new T.Fog(0xdff1ff, 70, 190);
    W.sky = skyDome();
    /* first, so nothing further away than the dome is painted over by it */
    W.sky.renderOrder = -1;
    sc.add(W.sky);
    try {
      const pm = new T.PMREMGenerator(r);
      sc.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
      sc.environmentIntensity = 0.35;
    } catch (e) {}
    W.cam = new T.PerspectiveCamera(38, 1, 0.1, 600);
    W.hemi = new T.HemisphereLight(0xdfe9ff, 0x6b5530, 0.7);
    sc.add(W.hemi);
    const sun = new T.DirectionalLight(0xffe2b0, 2.6);
    sun.position.set(18, 30, 12);
    sun.castShadow = true;
    sun.shadow.mapSize.set(LOWQ ? 1024 : 2048, LOWQ ? 1024 : 2048);
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.02;
    Object.assign(sun.shadow.camera, {
      left: -30 - OFS,
      right: 30 + OFS,
      top: 30 + OFS,
      bottom: -30 - OFS,
      near: 1,
      far: 110,
    });
    sc.add(sun);
    W.sun = sun;
    W.lampMat = new T.MeshStandardMaterial({ color: 0xfff3c4, emissive: 0xffc76a, emissiveIntensity: 0 });
    const gt = noiseTex('#4e9a37', ['#438c2f', '#5cad42', '#6dbd4c', '#3a7e2c'], 5000, 256, 50);
    const gr = new T.Mesh(
      new T.PlaneGeometry(400, 400),
      new T.MeshStandardMaterial({ color: 0xffffff, map: gt, roughness: 1 }),
    );
    gr.rotation.x = -Math.PI / 2;
    gr.receiveShadow = true;
    sc.add(gr);
    W.ground = gr;
    const pv = noiseTex('#d7d0c2', ['#cbc3b3', '#e2dccf', '#bfb7a6'], 3000, 256, 6);
    W.plat = box(
      27 + 2 * OFS,
      0.18,
      27 + 2 * OFS,
      new T.MeshStandardMaterial({ color: 0xffffff, map: pv, roughness: 0.95 }),
      0,
      0.09,
      0,
      false,
    );
    sc.add(W.plat);
    const rt = roadTex();
    rt.wrapS = rt.wrapT = T.RepeatWrapping;
    const road = (w: any, d: any, x: any, z: any, rot: any) => {
      const t = rt.clone();
      t.needsUpdate = true;
      t.repeat.set(1, Math.max(w, d) / 4);
      const m = box(w, 0.05, d, new T.MeshStandardMaterial({ map: t, roughness: 0.9 }), x, 0.03, z, false);
      m.rotation.y = rot ? Math.PI / 2 : 0;
      sc.add(m);
    };
    {
      const L = 32 + 2 * OFS,
        R = 14.9 + OFS;
      road(1.8, L, -R, 0, 0);
      road(1.8, L, R, 0, 0);
      road(1.8, L, 0, R, 1);
      road(1.8, L, 0, -R, 1);
    }
    [
      [0, 16.2 + OFS, 33 + 2 * OFS, 0.5],
      [0, -16.2 - OFS, 33 + 2 * OFS, 0.5],
      [16.2 + OFS, 0, 0.5, 33 + 2 * OFS],
      [-16.2 - OFS, 0, 0.5, 33 + 2 * OFS],
    ].forEach(([x, z, w, d]) => sc.add(box(w, 0.12, d, 0xc9c2b4, x, 0.06, z, false)));
    W.tiles = [];
    for (let i = 0; i < PLOT; i++) {
      const [x, z] = tilePos(i),
        m = rbox(2.3, 0.1, 2.3, mat(0x6cc24a, {}), x, 0.2, z, 0.04);
      m.castShadow = false;
      m.userData.i = i;
      m.userData.k = i;
      W.tiles.push(m);
      sc.add(m);
    }
    W.signs = [];
    W.skyB = [];
    W.geoFx = [];
    W.geoW = [];
    W.wild = new T.Group();
    sc.add(W.wild);
    W.deco = new T.Group();
    sc.add(W.deco);
    for (let k = 0; k < 54; k++) {
      const ang = (k / 54) * Math.PI * 2 + 0.05,
        rad = 19.5 + OFS + (k % 3) * 2.2,
        x = Math.cos(ang) * rad * 1.08,
        z = Math.sin(ang) * rad * 1.08;
      if (Math.abs(x) < 17.5 + OFS && Math.abs(z) < 17.5 + OFS) continue;
      const kind = k % 7 === 0 ? 'gulmohar' : k % 5 === 0 ? 'palm' : 'neem';
      const t = mkTree(kind, 0.9 + ((k * 37) % 10) / 25);
      t.position.set(x, 0, z);
      t.rotation.y = k;
      (W.ring = W.ring || new T.Group()).add(t);
    }
    sc.add(W.ring);
    bake(T, W.ring);
    for (let k = 0; k < 16; k++) {
      const s = k % 4,
        o = ((-12 + Math.floor(k / 4) * 8) * GW) / 10,
        l = mkLamp();
      const p = [
        [o, 16.2 + OFS],
        [o, -16.2 - OFS],
        [16.2 + OFS, o],
        [-16.2 - OFS, o],
      ][s];
      l.position.set(p[0], 0, p[1]);
      l.rotation.y = [Math.PI / 2, -Math.PI / 2, Math.PI, 0][s];
      (W.lamps = W.lamps || []).push(l);
      sc.add(l);
    }
    const sky = [0x9fb3c8, 0xb7c4d4, 0x8ea3ba, 0xc9b8a6];
    for (let k = 0; k < 40; k++) {
      const ang = (k / 40) * Math.PI * 2 + 0.1,
        rad = 72 + (k % 5) * 7,
        h = 6 + ((k * 7) % 11) * 2.2,
        w = 3 + (k % 3);
      const m = facade(3, Math.round(h / 1.4), '#' + C3(sky[k % 4]).getHexString(), 0x8a96a3);
      const sb = box(w, h, 3, m, Math.cos(ang) * rad, h / 2, Math.sin(ang) * rad, false);
      sc.add(sb);
      W.skyB.push({ m: sb, x: Math.cos(ang) * rad, z: Math.sin(ang) * rad });
    }
    W.clouds = [];
    const cm = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 1, transparent: true, opacity: 0.92 });
    for (let k = 0; k < 9; k++) {
      const c = new T.Group();
      for (let j = 0; j < 4; j++)
        c.add(meshAt(new T.IcosahedronGeometry(2 + (j % 2), 1), cm, j * 2.6 - 4, (j % 2) * 0.6, (j % 3) * 0.8, false));
      c.scale.set(1, 0.45, 0.7);
      c.position.set(-90 + k * 22, 34 + (k % 3) * 5, -60 + ((k * 29) % 120));
      sc.add(c);
      W.clouds.push(c);
    }
    Object.keys(LANDS).forEach((k) => {
      const g: any = mkLand(k);
      sc.add(g);
      W.lands[k] = g;
    });
    W.home = mkHome();
    sc.add(W.home);
    /* contact shadows and glow load after the city first appears (postfx.ts, its own file); until then it renders plainly */
    if (!LOWQ && !RM) {
      const ao = !/[?&]ao=0/.test(location.search);
      import('./postfx')
        .then((m) => {
          if (!W.on || W.r !== r) return;
          try {
            const x = m.makeComposer(r, sc, W.cam, el.clientWidth, el.clientHeight, ao);
            W.cp = x.cp;
            W.bloom = x.bloom;
            W.ao = x.ao;
            W._lk = null;
            if (W.q != null) applyQ(true);
          } catch (e) {
            W.cp = null;
          }
        })
        .catch(() => {});
    }
    W.ray = new T.Raycaster();
    W.mouse = new T.Vector2();
    const cv = r.domElement,
      pts = new Map();
    let down: any = null,
      pinch = 0;
    cv.addEventListener('pointerdown', (e: any) => {
      W.turn = null;
      W.spotlight = 0;
      pts.set(e.pointerId, [e.clientX, e.clientY]);
      down = { x: e.clientX, y: e.clientY, m: 0 };
      W.drag = 1;
      try {
        cv.setPointerCapture(e.pointerId);
      } catch (_) {}
    });
    cv.addEventListener('pointermove', (e: any) => {
      if (pts.has(e.pointerId)) pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (pts.size === 2) {
        const [a, b] = [...pts.values()],
          d = Math.hypot(a[0] - b[0], a[1] - b[1]);
        if (pinch) W.goalDist = W.dist = Math.min(maxDist(), Math.max(12, W.dist * (pinch / d)));
        pinch = d;
        if (down) down.m = 99;
        return;
      }
      if (down) {
        const dx = e.clientX - down.x,
          dy = e.clientY - down.y;
        down.m += Math.abs(dx) + Math.abs(dy);
        W.yaw -= dx * 0.008;
        W.goalPitch = W.pitch = Math.min(1.3, Math.max(0.32, W.pitch + dy * 0.006));
        down.x = e.clientX;
        down.y = e.clientY;
      } else {
        const d = pick3D(e);
        hover3D(d && d.i !== undefined ? d.i : -1);
        cv.style.cursor = d ? 'pointer' : 'grab';
      }
    });
    const up = (e: any) => {
      pts.delete(e.pointerId);
      if (pts.size < 2) pinch = 0;
      const m = down ? down.m : 99;
      down = null;
      W.drag = 0;
      W.lastPt = [e.clientX, e.clientY];
      if (e.type === 'pointerup' && m < 8) onPick(pick3D(e));
    };
    cv.addEventListener('pointerup', up);
    cv.addEventListener('pointercancel', up);
    cv.addEventListener(
      'wheel',
      (e: any) => {
        e.preventDefault();
        W.goalDist = Math.min(maxDist(), Math.max(12, W.goalDist + e.deltaY * 0.03 * Math.max(1, W.goalDist / 70)));
      },
      { passive: false },
    );
    const ctl = document.createElement('div');
    ctl.className = 'wctl';
    ctl.innerHTML =
      '<button class="btn alt" data-act="rot" data-v="-1" aria-label="Rotate left">⟲</button><button class="btn alt" data-act="rot" data-v="1" aria-label="Rotate right">⟳</button><button class="btn alt" data-act="zoom" data-v="-1" aria-label="Zoom in">+</button><button class="btn alt" data-act="zoom" data-v="1" aria-label="Zoom out">−</button><button class="btn alt wctl-home" data-act="view" aria-label="Recenter the camera on your campus" title="Recenter the camera"><span aria-hidden="true">◎</span><span class="wctl-lbl">Recenter</span></button><button class="btn alt wctl-city" data-act="cityView" aria-label="See the whole city, or come back to your campus" title="The whole city" hidden><span aria-hidden="true">⛶</span><span class="wctl-lbl">City</span></button>';
    el.appendChild(ctl);
    W.ro = new ResizeObserver(() => {
      const w = el.clientWidth,
        h = el.clientHeight;
      if (!w || !h || FILM.size) return;
      r.setSize(w, h);
      if (W.cp) W.cp.setSize(w, h);
      W.width = w;
      W.height = h;
      W.cam.aspect = w / h;
      if (S?.phase === 'hq') W.goalDist = W.goal.tour ? tourDistance() : viewD();
      W._vo = null;
      W.cam.updateProjectionMatrix();
    });
    W.ro.observe(el);
    cv.addEventListener(
      'webglcontextlost',
      (event: any) => {
        if (!W.on || W.r !== r) return;
        event.preventDefault();
        dispose3D();
        fallbackWorld();
      },
      { once: true },
    );
    try {
      window.__W = W;
    } catch (e) {}
    requestAnimationFrame(loop3D);
    return true;
  } catch (err) {
    console.warn('3D unavailable', err);
    W = { on: false };
    return false;
  }
}
/* Leaving the game frees the 3D city's GPU context. Each visit to /play builds a new renderer, and
 browsers allow only about 16 live WebGL contexts, so without this every return trip leaked one.
 Losing the context frees every geometry and texture uploaded to it at once. */
function dispose3D() {
  const w: any = W;
  w.on = false;
  try {
    if (w.ro) w.ro.disconnect();
  } catch (e) {}
  try {
    if (w.cp && w.cp.dispose) w.cp.dispose();
  } catch (e) {}
  try {
    if (w.r) {
      w.r.dispose();
      w.r.forceContextLoss();
      w.r.domElement.remove();
    }
  } catch (e) {}
}
function pick3D(e: any) {
  const rc = W.r.domElement.getBoundingClientRect();
  W.mouse.set(((e.clientX - rc.left) / rc.width) * 2 - 1, (-(e.clientY - rc.top) / rc.height) * 2 + 1);
  W.ray.setFromCamera(W.mouse, W.cam);
  if (W.wide) {
    /* from up there a tap is on a district, or on the campus in the middle */
    const h = W.ray.intersectObjects([...W.real.pads, W.plat], false)[0];
    return h ? (h.object === W.plat ? { campus: 1 } : h.object.userData) : null;
  }
  const objs = [
    ...(W.preview?.parent === W.commons && W.preview ? [W.preview] : []),
    ...Object.values(W.bub).map((b: any) => b.m),
    ...Object.values(W.blds).map((b: any) => b.g),
    ...Object.values(W.lands),
    ...W.tiles.filter((t: any) => t.visible),
  ];
  if (W.home.visible) objs.push(W.home);
  if (W.surM && W.surM.visible) objs.push(W.surM);
  const hits = W.ray.intersectObjects(objs, true);
  for (const h of hits) {
    let o = h.object;
    while (
      o &&
      o.userData.i === undefined &&
      o.userData.collect === undefined &&
      o.userData.land === undefined &&
      o.userData.sur === undefined
    )
      o = o.parent;
    if (o && o.visible !== false) return o.userData;
  }
  return null;
}
function hover3D(i: any) {
  if (W.hov === i) return;
  W.hov = i;
  W.tiles.forEach((t: any) =>
    t.material.emissive.setHex(t.userData.i === i ? (t.userData.locked ? 0x332200 : 0x2a4a10) : 0),
  );
}
// Match the camera to the actual model, including its current campus scale.
function tourDistance() {
  const aspect = Math.max(0.25, (W.width - 2 * Math.abs(W.vo || 0)) / W.height);
  return Math.max(12, W.goal.depth / 2 + Math.max(W.goal.height / 0.52, W.goal.width / (0.56 * aspect)));
}
function tourLandmark() {
  if (!W.on || !W.lm || S.phase !== 'hq' || !landmarkNames[vcity()]) return;
  streetView = false;
  LM = null;
  render();
  const lm = W.lm,
    bounds = new THREE.Box3();
  lm.updateMatrixWorld(true);
  lm.traverse((m: any) => {
    if (m.isMesh) bounds.expandByObject(m);
  });
  if (bounds.isEmpty()) return;
  const size = bounds.getSize(new THREE.Vector3()),
    center = bounds.getCenter(new THREE.Vector3());
  W.spotlight = 0;
  W.goal = {
    x: center.x,
    y: center.y,
    z: center.z,
    width: size.x + 0.35 * size.z,
    height: size.y + 0.28 * size.z,
    depth: size.z,
    tour: true,
  };
  W.goalDist = tourDistance();
  W.goalPitch = 0.29;
  const angle = lm.rotation.y + 0.23 - W.yaw;
  W.turn = W.yaw + Math.atan2(Math.sin(angle), Math.cos(angle));
}
function focus(x: any, z: any) {
  if (W.on) {
    if (W.goal.tour) {
      W.goalDist = viewD();
      W.goalPitch = viewP();
      W.turn = 0.56;
    }
    W.spotlight = 0;
    W.shot = null;
    W.goal = { x, z };
  }
}
/* Coins fly from where you tapped to the cash counter. */
function flyCoins(n = 6, emoji = '🪙') {
  if (RM) return;
  const to: any = document.querySelector('#bar .chip .v');
  if (!to || !W.lastPt) return;
  const tr = to.getBoundingClientRect(),
    [sx, sy] = W.lastPt;
  for (let i = 0; i < n; i++) {
    const c = document.createElement('div');
    c.className = 'flycoin';
    c.textContent = emoji;
    c.style.left = sx + 'px';
    c.style.top = sy + 'px';
    document.body.appendChild(c);
    const dx = tr.left + tr.width / 2 - sx + (Math.random() - 0.5) * 20,
      dy = tr.top + tr.height / 2 - sy;
    setTimeout(
      () => {
        c.style.transform = `translate(${dx}px,${dy}px) scale(.6)`;
        c.style.opacity = '.2';
      },
      30 + i * 60,
    );
    setTimeout(
      () => {
        c.remove();
        to.classList.remove('pulse');
        void to.offsetWidth;
        to.classList.add('pulse');
      },
      720 + i * 60,
    );
  }
}
function puff(x: any, z: any, n = 26, col = 0xd9cfbf) {
  if (!W.on || RM) return;
  const T = THREE,
    ps: any = [],
    m = new T.MeshStandardMaterial({ color: col, transparent: true, opacity: 0.8, roughness: 1 });
  for (let i = 0; i < n; i++) {
    const p = meshAt(
      new T.IcosahedronGeometry(0.12 + Math.random() * 0.12, 0),
      m,
      x + (Math.random() - 0.5) * 1.6,
      0.3,
      z + (Math.random() - 0.5) * 1.6,
      false,
    );
    p.userData.v = [(Math.random() - 0.5) * 2, 1 + Math.random() * 1.5, (Math.random() - 0.5) * 2];
    W.sc.add(p);
    ps.push(p);
  }
  let life = 1.4;
  W.fx.push((dt: any) => {
    life -= dt;
    m.opacity = Math.max(0, (life / 1.4) * 0.8);
    ps.forEach((p: any) => {
      const v: any = p.userData.v;
      p.position.x += v[0] * dt;
      p.position.y += v[1] * dt;
      p.position.z += v[2] * dt;
      p.scale.multiplyScalar(1 + dt * 0.8);
    });
    if (life <= 0) {
      ps.forEach((p: any) => drop(W.sc, p));
      return false;
    }
    return true;
  });
}
/* Need pins: small buttons drawn over the canvas at the buildings a need belongs to, so they stay readable at any zoom
   (labels inside the 3D scene shrink with the camera and could not be read from the default view). Tapping one opens the fix. */
const PINV: any = { v: null };
function stepPins() {
  const el = W.el;
  if (!el || !W.cam) return;
  const pins: any[] = (S && S.phase === 'hq' && W.pins) || [],
    key = pins.map((p: any) => p.i + ':' + p.label + ':' + p.why).join('|');
  let host: any = el.querySelector('.need-pins');
  if (!host) {
    if (!pins.length) return;
    host = document.createElement('div');
    host.className = 'need-pins';
    el.appendChild(host);
  }
  if (host._k !== key) {
    host._k = key;
    host.innerHTML = pins
      .map(
        (p: any, n: number) =>
          `<button class="need-pin${p.calm ? ' calm' : ''}" data-act="needPin" data-v="${n}" title="${esc(p.why)}">${esc(p.label)}</button>`,
      )
      .join('');
  }
  if (!pins.length) return;
  const v = PINV.v || (PINV.v = new THREE.Vector3()),
    w = el.clientWidth,
    h = el.clientHeight,
    stack: any = {},
    placed: [number, number][] = [];
  pins.forEach((p: any, n: number) => {
    const b: any = host.children[n],
      g = W.blds[p.i] && W.blds[p.i].g;
    if (!b) return;
    if (!g) {
      b.hidden = true;
      return;
    }
    g.getWorldPosition(v);
    v.y += 2.4;
    v.project(W.cam);
    const off = W.wide || v.z > 1 || v.x < -1.05 || v.x > 1.05 || v.y < -1.05 || v.y > 1.05;
    b.hidden = off;
    if (off) return;
    const k = (stack[p.i] = (stack[p.i] || 0) + 1);
    const x = Math.round(((v.x + 1) / 2) * w);
    let y = Math.round(((1 - v.y) / 2) * h - (k - 1) * 34);
    // signs over neighbouring buildings must not cover each other: the later one moves up a line
    for (let n = 0; n < 6 && placed.some(([px, py]) => Math.abs(px - x) < 190 && Math.abs(py - y) < 30); n++) y -= 34;
    placed.push([x, y]);
    b.style.transform = `translate(-50%,-100%) translate(${x}px,${y}px)`;
  });
}
function onPick(d: any) {
  if (!d) return;
  snd('click');
  if (d.campus) return A.view();
  if (d.turf !== undefined)
    return turfNow() ? A.turf() : toast(streetSays(homeNow(), d.turf) || 'Nobody is fighting over this district yet.');
  if (d.collect !== undefined) {
    const bb = W.bub[d.collect];
    flyCoins(bb && bb.m.userData.coin ? 7 : 5, bb && bb.m.userData.coin ? '🪙' : '👥');
    if (bb) {
      const [x, z] = tilePos(d.collect);
      sparkle(x, bb.m.userData.y, z);
    }
    return A.collect(d.collect);
  }
  if (d.sur) {
    send({ type: 'surprise' });
    return;
  }
  if (d.land) {
    const L = LANDS[d.land];
    if (L) focus(L.x * 0.4, L.z * 0.4);
    return landAct(d.land);
  }
  if (d.i !== undefined) {
    const [x, z] = tilePos(d.i);
    focus(x * 0.75, z * 0.75);
    if (S.phase === 'hq') {
      if (blockKind(d.i)) {
        toast(blockKind(d.i) === 'w' ? 'Water. Nothing can be built here.' : 'Bare rock. Nothing can be built here.');
        return;
      }
      if (!plotOpen(d.i) && !S.b.some((b: any) => b.i === d.i)) {
        LM = { k: 'land', c: cityOf(d.i), p: parcelOf(d.i) };
        return renderModal();
      }
      return A.tile(String(d.i));
    }
    toast(
      S.phase === 'intro'
        ? 'Pick what you will build below, then start your company.'
        : S.phase === 'over'
          ? 'Start a new game to build again.'
          : 'Campus plots unlock at ₹1 crore ARR. For now you work from home.',
    );
  }
}
function sparkle(x: any, y: any, z: any) {
  if (!W.on || RM) return;
  const T = THREE,
    ps: any = [],
    m = new T.MeshBasicMaterial({ color: 0xffe27a });
  for (let i = 0; i < 16; i++) {
    const p = meshAt(new T.OctahedronGeometry(0.07, 0), m, x, y, z, false);
    p.userData.v = [(Math.random() - 0.5) * 4, Math.random() * 4, (Math.random() - 0.5) * 4];
    W.sc.add(p);
    ps.push(p);
  }
  let life = 0.8;
  W.fx.push((dt: any) => {
    life -= dt;
    ps.forEach((p: any) => {
      const v: any = p.userData.v;
      v[1] -= 9 * dt;
      p.position.x += v[0] * dt;
      p.position.y += v[1] * dt;
      p.position.z += v[2] * dt;
      p.rotation.y += dt * 8;
    });
    if (life <= 0) {
      ps.forEach((p: any) => drop(W.sc, p));
      return false;
    }
    return true;
  });
}
function landAct(k: any) {
  const ph = S.phase;
  if (ph === 'intro') return toast('Start your company first. It all begins in the little house.');
  if (ph === 'over') return toast('Start a new game to play again.');
  if (k === 'home') {
    const b = $('#below');
    if (b) b.scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'start' });
    return;
  }
  if (k === 'gov') return A.playbook();
  if (ph !== 'hq')
    return toast(
      {
        vc: 'Investors take meetings once you cross ₹1 crore ARR and finish your paperwork.',
        rival: 'Rivals will notice you once you have a campus.',
        rail: 'Expand to new cities once you have a campus.',
      }[k as 'vc'],
    );
  if (k === 'vc') return S.fr ? A.raise() : A.pitch();
  if (S.clock < S.cd) return toast(`The next big move opens ${clkLeft(S.cd - S.clock)}`);

  if (k === 'rail') return A.cityMenu();
}
/* people passing by: each city has its own, and they look the same when you come back to it */
const COATS = [0xba795c, 0x7f9a8a, 0xc9a15a, 0x8d7fa8, 0xa85f5f, 0x6f8fae, 0xb9a58c];
function stranger(i: number) {
  const h = look(vcity() + '|stranger|' + i),
    l = LOOK[CC()] || LOOK.in;
  return mkWalker(COATS[h % COATS.length], l.sk[(h >>> 4) % l.sk.length], l.hr[(h >>> 9) % l.hr.length]);
}
function roster() {
  const campus = S.phase === 'hq' || (S.phase === 'over' && S.b.length);
  /* each city draws its own people: the founder is at headquarters, and an office has who works there (who-where.ts) */
  const r = !campus || vcity() === S.city ? ['founder'] : [];
  if (campus) {
    const here = staffIn(S, vcity());
    Object.keys(ROLES).forEach((k) => {
      for (let i = 0; i < (here[k] || 0); i++) r.push(k);
    });
  } else for (let i = 0; i < S.team; i++) r.push('eng');
  return r.slice(0, 28);
}
function applySkin(id: any) {
  const k = (SKIN as any)[id] ? id : 'classic';
  if (W.skin === k) return;
  W.skin = k;
  const P = (SKIN as any)[k];
  W.skinP = P;
  W.tkey = '';
  W.ground.material.color.setHex(k === 'classic' ? 0xffffff : P.ground).lerp(C3(0xffffff), k === 'classic' ? 0 : 0.5);
  W.plat.material.color.setHex(k === 'classic' ? 0xffffff : P.plat);
  while (W.deco.children.length) drop(W.deco, W.deco.children[0]);
  if (P.lights) {
    const cols = P.lights === 2 ? [0x00e5ff, 0xff3df2, 0x7c4dff] : [0xffc928, 0xff9933, 0xff5e5e, 0xfff3a0];
    for (let k2 = 0; k2 < 120; k2++) {
      const a = (k2 / 120) * Math.PI * 2,
        x = Math.max(-13.4 - OFS, Math.min(13.4 + OFS, Math.cos(a) * (19 + OFS))),
        z = Math.max(-13.4 - OFS, Math.min(13.4 + OFS, Math.sin(a) * (19 + OFS)));
      W.deco.add(
        meshAt(
          new THREE.SphereGeometry(0.08, 8, 6),
          new THREE.MeshStandardMaterial({
            color: cols[k2 % cols.length],
            emissive: cols[k2 % cols.length],
            emissiveIntensity: 2.5,
          }),
          x,
          0.5,
          z,
          false,
        ),
      );
    }
  }
  W.weatherKey = '';
}
function syncWeather() {
  const wet = (S.phase === 'garage' || S.phase === 'hq') && districtRain(vcity(), (S.sm || 0) + (S.mi || 0), W.skin);
  const key = wet + '|' + W.roadRadius;
  if (W.weatherKey === key) return;
  W.weatherKey = key;
  W._lk = null;
  if (W.weather) drop(W.sc, W.weather);
  W.weather = null;
  W.rain = null;
  W.pavement = null;
  if (!wet) return;
  W.weather = new THREE.Group();
  W.pavement = wetBoulevard(THREE, W.roadRadius, W.roadRadius < 14.9 + OFS ? 0.231 : 0.042);
  W.weather.add(W.pavement);
  if (!RM) {
    W.rain = shower(THREE, LOWQ);
    W.weather.add(W.rain);
  }
  W.sc.add(W.weather);
}
/* keepsakes stand in a row along the front edge of your land, oldest nearest the gate (lib/engine/keepsakes.ts) */
function keepMesh(id: string, n: number, i: number) {
  const g = new THREE.Group(),
    wood = 0xb6784c,
    ink = 0x334962,
    gold = 0xf0b23c,
    brand = E.brandInfo ? T3(() => new THREE.Color((E.brandInfo(S) as any).color).getHex(), 0x4f6fd6) : 0x4f6fd6;
  if (id === 'tree') {
    const h = 0.55 + Math.min(6, n - i) * 0.13; // the first one planted is the tallest
    g.add(cyl(0.05, 0.07, h, wood, 0, h / 2, 0, 7));
    const leaf = new THREE.IcosahedronGeometry(0.24 + h * 0.16, 0);
    g.add(meshAt(leaf, mat([0x5b9f63, 0xe888a3, 0xf0a552, 0x7cb668][i % 4]), 0, h + 0.18, 0, true));
  } else if (id === 'sign') {
    const arms = Math.min(6, n),
      h = 0.7 + arms * 0.2;
    g.add(cyl(0.045, 0.055, h, wood, 0, h / 2, 0, 8));
    for (let k = 0; k < arms; k++) {
      const b = signBoard((S.cities || [])[(S.cities || []).length - 1 - k] || '', '#f3dfb7', '#33291d', 0.86, 0.17);
      b.position.set(k % 2 ? 0.26 : -0.26, h - 0.12 - k * 0.2, 0.06);
      b.material.side = THREE.DoubleSide;
      b.rotation.y = k % 2 ? 0.35 : 0.75;
      g.add(b);
    }
  } else if (id === 'case') {
    g.add(box(0.4, 0.42, 0.4, ink, 0, 0.21, 0));
    g.add(box(0.2, 0.2, 0.2, [brand, 0xf17851, 0x55b5b3, 0xf4c152][i % 4], 0, 0.55, 0));
    const glass = new THREE.MeshStandardMaterial({ color: 0xcfe8f5, transparent: true, opacity: 0.32, roughness: 0.1 });
    g.add(meshAt(new THREE.BoxGeometry(0.36, 0.36, 0.36), glass, 0, 0.61, 0, false));
  } else if (id === 'stone') {
    g.add(cyl(0.26, 0.28, 0.07, 0xd9c7a4, 0, 0.05, 0, 9));
    g.add(cyl(0.12, 0.12, 0.02, gold, 0, 0.1, 0, 12));
  } else if (id === 'bikes') {
    for (let k = 0; k < Math.min(5, n + 1); k++) {
      const x = k * 0.17 - Math.min(5, n + 1) * 0.08;
      for (const z of [-0.14, 0.14]) {
        const w = meshAt(new THREE.TorusGeometry(0.11, 0.018, 6, 14), mat(0x2b3442), x, 0.14, z, true);
        w.rotation.y = Math.PI / 2;
        g.add(w);
      }
      g.add(box(0.03, 0.05, 0.3, [0xd34e51, 0x3f7fd0, 0xf0b23c, 0x4a9d6b, 0x9f5162][k % 5], x, 0.26, 0));
    }
  } else if (id === 'bench') {
    g.add(box(0.8, 0.06, 0.26, 0x8d96a3, 0, 0.26, 0));
    g.add(box(0.8, 0.22, 0.05, 0x8d96a3, 0, 0.44, -0.12));
    g.add(box(0.06, 0.24, 0.24, ink, -0.32, 0.12, 0));
    g.add(box(0.06, 0.24, 0.24, ink, 0.32, 0.12, 0));
  } else if (id === 'bell') {
    for (const x of [-0.26, 0.26]) g.add(box(0.07, 0.9, 0.07, 0x7a2f22, x, 0.45, 0));
    g.add(box(0.7, 0.08, 0.1, 0x7a2f22, 0, 0.92, 0));
    g.add(cyl(0.08, 0.19, 0.26, gold, 0, 0.68, 0, 16));
    g.add(meshAt(new THREE.SphereGeometry(0.05, 8, 6), mat(0x6b4b16), 0, 0.53, 0, true));
  } else if (id === 'horn') {
    const c = 0xc9b8d8;
    g.add(box(0.46, 0.22, 0.2, c, 0, 0.42, 0));
    for (const [x, z] of [
      [-0.17, -0.06],
      [-0.17, 0.06],
      [0.17, -0.06],
      [0.17, 0.06],
    ])
      g.add(box(0.06, 0.32, 0.06, c, x, 0.16, z));
    g.add(box(0.12, 0.3, 0.14, c, 0.24, 0.62, 0));
    g.add(box(0.24, 0.13, 0.14, c, 0.32, 0.78, 0));
    const horn = meshAt(new THREE.ConeGeometry(0.035, 0.26, 7), mat(gold), 0.3, 0.97, 0, true);
    horn.rotation.z = -0.35;
    g.add(horn);
  } else {
    /* the first receipt, framed on a post */
    g.add(box(0.06, 0.5, 0.06, wood, 0, 0.25, 0));
    g.add(box(0.36, 0.46, 0.05, 0x7a4a26, 0, 0.7, 0));
    const p = signBoard('#001', '#fff6e0', '#402215', 0.28, 0.37);
    p.position.set(0, 0.7, 0.031);
    g.add(p);
  }
  return g;
}
const T3 = (f: any, d: any) => {
  try {
    return f() ?? d;
  } catch (e) {
    return d;
  }
};
function syncKeeps() {
  const home = S.phase === 'hq' && vci() === 0,
    list = home ? E.keepsNow().filter((k) => k.up > 0) : [],
    ring = home ? landRing(S.cities[0]) : 0,
    key = home ? ring + '|' + list.map((k) => k.id + k.up).join() + '|' + (S.cities || []).length : '';
  if (W.keepKey === key) return;
  W.keepKey = key;
  if (W.keeps) drop(W.sc, W.keeps);
  W.keeps = null;
  if (!list.length) return;
  const g = (W.keeps = new THREE.Group()),
    edge = ringEdge(ring) - 0.01,
    room = Math.max(4, Math.floor((edge * 2) / 0.95)),
    all: any[] = [];
  /* one of each kind first, then the rest of the trees, cases and stones while there is room */
  for (const k of list) {
    const single = k.id === 'sign' || k.id === 'bikes';
    for (let i = 0; i < (single ? 1 : k.up); i++) all.push({ id: k.id, n: k.up, i, rank: i });
  }
  all.sort((a, b) => a.rank - b.rank);
  all.slice(0, room).forEach((x, j) => {
    const m = keepMesh(x.id, x.n, x.i);
    /* out from the middle of the front edge, left and right in turn */
    const off = (j % 2 ? 1 : -1) * Math.ceil(j / 2) * 0.95;
    m.position.set(off, 0.02, edge);
    g.add(m);
  });
  W.sc.add(g);
}
function syncLand(campus: any) {
  const sides = campus ? turfSides() : null,
    c: any = vcity(),
    key =
      c +
      '|' +
      vci() +
      '|' +
      S.phase +
      '|' +
      campus +
      '|' +
      JSON.stringify(S.land || {}) +
      '|' +
      W.skin +
      (sides ? '|' + sides.join() + E.turfView()?.next : '') +
      /* where the roofs are the score, they are painted again when it has moved */
      (sides && hasMap(c)
        ? (turfNow()?.list || []).map((d: any) => Math.round(d.share / 5) + '.' + d.locked).join() +
          (turfNow()?.in <= 2)
        : '') +
      (homeNow()?.list || [])
        .filter((d: any) => d.in)
        .map((d: any) => Math.round(d.mine / 4) + '.' + Math.round(d.theirs / 4) + d.side + (d.next ? 'n' : ''))
        .join() +
      landmarkSpots()
        .map((s) => s.id + s.a.toFixed(1) + s.done.toFixed(1) + (s.lvl || ''))
        .join();
  if (W.tkey === key) return;
  W.tkey = key;
  const P = W.skinP || SKIN.classic,
    has = (S.cities || []).length > 0,
    T = THREE;
  while (W.wild.children.length) drop(W.wild, W.wild.children[0]);
  const bush = new T.MeshStandardMaterial({ color: 0x3f7d36, roughness: 1, flatShading: true }),
    rock = new T.MeshStandardMaterial({ color: 0x9a9488, roughness: 1, flatShading: true });
  const visR = (() => {
    try {
      const c = S.cities[vci()];
      return c ? landRing(c) + 1 : 99;
    } catch (e) {
      return 99;
    }
  })();
  W.roadRadius = 14.9 + OFS;
  W.walkSpan = campus ? Math.min(GW / 2, visR) : 1;
  W.localTrain = null;
  W.platforms = [];
  W.real = null;
  W.nearTags = [];
  const mapped = hasMap(c) && ((campus && has) || S.phase === 'garage');
  W.ring.visible = !mapped;
  (W.lamps || []).forEach((l: any) => (l.visible = !mapped));
  document
    .querySelectorAll<HTMLElement>('.wctl-city')
    .forEach((b) => (b.hidden = !(mapped && (S.phase === 'hq' || homeNow()))));
  if (campus && has) {
    district(c, visR - 1);
    neighbourhood(c, W.roadRadius);
    if (sides) turfFlags(W.roadRadius);
    cityLandmarks(W.roadRadius);
  } else if (S.phase === 'garage') {
    district(c, 0);
    neighbourhood(c, W.roadRadius);
  }
  if ((campus && has) || S.phase === 'garage') layStreets(c, campus && has ? visR - 1 : 1);
  W.tiles.forEach((t: any) => {
    const k = t.userData.k,
      i = vci() * PLOT + k,
      bk = campus && has ? blockKind(i) : 0;
    t.visible = campus ? ringOf(i) <= visR + 0.01 : S.phase !== 'garage' || ringOf(k) <= 1;
    if (!t.visible) return;
    if (bk) {
      const [bx, bz] = tilePos(k);
      t.userData.i = i;
      t.userData.locked = true;
      t.userData.blocked = 1;
      t.material.color.setHex(bk === 'w' ? ((k + Math.floor(k / GW)) % 2 ? 0x3f9fc4 : 0x3a93b8) : 0x8d8577);
      t.position.y = bk === 'w' ? 0.215 : 0.3;
      t.scale.set(1.14, bk === 'w' ? 1 : 2.2, 1.14);
      if (bk === 'r') {
        let s3 = k * 53 + 7;
        const q = () => (s3 = (s3 * 9301 + 49297) % 233280) / 233280;
        for (let j = 0; j < 3; j++)
          W.wild.add(
            meshAt(
              new T.IcosahedronGeometry(0.35 + q() * 0.3, 0),
              rock,
              bx + (q() - 0.5) * 1.5,
              0.5,
              bz + (q() - 0.5) * 1.5,
              true,
            ),
          );
      }
      return;
    }
    t.scale.set(1, 1, 1);
    t.userData.blocked = 0;
    const open = campus ? (has ? plotOpen(i) : ringOf(k) <= 2) : [HQI, HQI + 1, HQI + GW, HQI + GW + 1].includes(k);
    t.userData.i = i;
    t.userData.locked = !open;
    t.material.color.setHex(
      open
        ? (k + Math.floor(k / GW)) % 2
          ? W.skin === 'classic' || !W.skin
            ? mixc(0xd2cdc1, CTHF(c).t[0], 0.18)
            : P.t1
          : W.skin === 'classic' || !W.skin
            ? mixc(0xc9c4b7, CTHF(c).t[1], 0.18)
            : P.t2
        : /* land you do not own yet is open ground (rough grass in the city's own tone), not paving: a slate slab
             round a young campus read as a car park */
          mixc(lawnOf(c), 0x8d7f5c, 0.06 + ((k * 7) % 3) * 0.03),
    );
    t.position.y = open ? 0.2 : 0.17;
    if (!open) t.scale.set(1.14, 1, 1.14);
    if (!open) {
      let s = k * 97 + 13;
      const r2 = () => (s = (s * 9301 + 49297) % 233280) / 233280;
      const [x, z] = tilePos(k);
      for (let j = 0; j < (r2() < 0.72 ? 1 : 0); j++) {
        const isR = r2() < 0.22;
        W.wild.add(
          meshAt(
            new T.IcosahedronGeometry(isR ? 0.15 + r2() * 0.12 : 0.22 + r2() * 0.2, 0),
            isR ? rock : bush,
            x + (r2() - 0.5) * 1.7,
            0.3,
            z + (r2() - 0.5) * 1.7,
            true,
          ),
        );
      }
      if (r2() < 0.17) {
        const tr = mkTree(CTHF(c).tree || 'neem', 0.55);
        tr.position.set(x + (r2() - 0.5), 0.22, z + (r2() - 0.5));
        W.wild.add(tr);
      }
    }
  });
  W.signs.forEach((s: any) => drop(W.sc, s));
  W.signs = [];
  if (!campus) return;
  parcels(c)
    .filter((p) => !landOwned(c).includes(p) && (parseInt(String(p), 10) || 0) <= landRing(c) + 1)
    .forEach((p) => {
      let x = 0,
        z = 0,
        n = 0;
      for (let k = 0; k < PLOT; k++) {
        const i = vci() * PLOT + k;
        if (parcelOf(i) === p) {
          const [a, b] = tilePos(k);
          x += a;
          z += b;
          n++;
        }
      }
      if (!n) return;
      const g: any = new T.Group();
      g.add(box(0.06, 0.9, 0.06, 0x6b4a2f, -0.35, 0.45, 0));
      g.add(box(0.06, 0.9, 0.06, 0x6b4a2f, 0.35, 0.45, 0));
      const sg = signBoard('FOR SALE', '#ffffff', '#e8504a', 0.95, 0.42);
      sg.position.set(0, 0.9, 0.04);
      g.add(sg);
      g.add(box(1, 0.46, 0.04, 0x6b4a2f, 0, 0.9, 0));
      g.position.set(x / n, 0.2, z / n);
      g.rotation.y = Math.atan2(x, z);
      W.sc.add(g);
      W.signs.push(g);
    });
}
/* A place somebody left and nobody has taken, outside the building they worked in, for the city on screen. */
function desksLeft(): { x: number; z: number }[] {
  const seen: Record<string, number> = {},
    here = S.b.filter((b: any) => b.lvl > 0 && cityOf(b.i) === vcity());
  let works: any = null;
  try {
    works = E.worksInfo();
  } catch {}
  return (
    emptyPlaces(
      S.gone,
      S.ppl || [],
      S.mi || 0,
      (name) => Object.keys(ROLES).find((r) => rn(r) === name || ROLES[r].n === name) || '',
    )
      // from the plots and not from `workplace()`: this runs before the buildings are drawn, and that one remembers
      .map(({ role }) => workplaceOf(role, here, works?.i))
      .filter((at) => !!at)
      .map((at) => {
        const [x, z] = tilePos(at!.i);
        const k = x + ',' + z,
          n = (seen[k] = (seen[k] || 0) + 1);
        return { x: x + 1.4 - 0.7 * n, z: z + 1.16 };
      })
  );
}
/* What stands in front of each building in the city on screen: it follows how many work there (busy-campus.ts). */
function outsideNow() {
  const here = S.b.filter((b: any) => b.lvl > 0 && !b.up && cityOf(b.i) === vcity());
  let works: any = null,
    full = 0;
  try {
    works = E.worksInfo();
    full = (S.users || 0) / Math.max(1, E.roomNow());
  } catch {}
  const staff = staffIn(S, vcity());
  return busyFronts(
    here,
    peopleIn(staff, here, (r) => workplaceOf(r, here, works?.i)),
    full,
    works?.i,
  ).map((x) => {
    const [px, pz] = tilePos(x.i);
    return { ...x, x: px, z: pz };
  });
}
function syncCommons(campus: boolean) {
  const local = campus ? S.b.filter((b: any) => Math.floor(b.i / PLOT) === vci()) : [];
  const slots = local.map((b: any) => b.i);
  const showcase = campus && S.phase === 'hq' && vcity() === S.city && S.mi - S.founderYear?.open < 3;
  const active = projects(local, S.lev?.budget || 0, showcase);
  const upcoming = campus && S.phase === 'hq' ? E.upcomingSites()[0] : null;
  const partner = campus && S.phase === 'hq' && S.sharedUnit && E.capacityPlan().held ? E.capacityPlan().target : '';
  const desks = campus && S.phase === 'hq' ? desksLeft() : [],
    outside = campus && S.phase === 'hq' ? outsideNow() : [];
  const key = [
    W.tkey,
    partner,
    active.join(),
    slots.join(','),
    !!W.weather,
    upcoming?.t,
    upcoming?.left,
    S.sector,
    desks.map((d) => d.x + ',' + d.z).join(';'),
    outside.map((o) => o.i + '.' + o.rides + '.' + o.boxes).join(';'),
  ].join('|');
  if (W.commonsKey === key) return;
  W.commonsKey = key;
  if (W.commons) {
    const old = new Set<any>();
    W.commons.traverse((n: any) => {
      if (n.material) old.add(n.material);
    });
    W.signMats = W.signMats.filter((m: any) => !old.has(m));
    drop(W.sc, W.commons);
  }
  W.commons = null;
  if (!campus) return;
  const free = W.tiles
    .filter((t: any) => t.visible && !t.userData.locked)
    .map((t: any) => {
      const k = t.userData.i,
        [x, z] = tilePos(k);
      return { x, z, k };
    });
  // Reserve no land. A ghost sits on an empty lot only until the player builds there.
  const used = new Set<number>(slots);
  const ghost = upcoming && free.filter((p: any) => !used.has(p.k)).sort((a: any, b: any) => a.z - b.z || a.x - b.x)[0];
  if (ghost) used.add(ghost.k);
  const plan = commonSpaces(free, used, vcity(), active, S.sector, desks);
  const g = planting(THREE, plan, outside);
  const hosts: any[] = [];
  for (const {
    lot: { x, z },
    type,
  } of plan.sites) {
    if (type === 'showcase') {
      const board = signBoard(E.yearInfo()?.place || vcity(), '#172540', '#ffdb83', 1.68, 0.31);
      board.position.set(x, 1.4, z - 0.74);
      g.add(board);
    }
    if (type === 'market') {
      const board = signBoard(S.co, '#192942', '#ffda86', 1.54, 0.3);
      board.position.set(x, 1.3, z + 0.36);
      g.add(board);
    }
    const person = mkWalker(type === 'dispatch' ? 0xeb9956 : plan.style.awning);
    if (type === 'showcase') person.position.set(x, 0.52, z - 0.19);
    else person.position.set(x + (type === 'dispatch' ? 0.72 : 0.29), 0.31, z + (type === 'market' ? -0.51 : 0.74));
    g.add(person);
    hosts.push(person);
  }
  if (plan.stall) {
    const { x, z } = plan.stall,
      paint = plan.style.awning;
    const hut = new THREE.Group();
    hut.add(box(1.4, 0.55, 0.66, 0x293e54, 0, 0.52, 0), box(1.51, 0.09, 0.81, 0xe7b572, 0, 0.84, 0));
    for (const side of [-1, 1]) hut.add(box(0.055, 0.62, 0.055, 0x503f39, side * 0.66, 1.13, -0.25));
    for (let i = -3; i <= 3; i++) hut.add(box(0.237, 0.1, 1.02, i % 2 ? paint : 0xffeac2, i * 0.237, 1.43, 0));
    const board = signBoard(partner || plan.style.shop, '#172540', '#ffe1ac', 1.42, 0.29);
    board.position.set(0, 1.29, 0.52);
    hut.add(board);
    hut.add(cyl(0.09, 0.09, 0.31, 0xb5c5d0, 0.42, 1.04, 0, 8), cyl(0.055, 0.04, 0.11, 0xffedd9, 0.19, 0.94, 0.18, 8));
    hut.position.set(x, 0, z);
    g.add(hut);
    const host = mkWalker(paint);
    host.position.set(x, 0.25, z - 0.55);
    g.add(host);
    hosts.push(host);
  }
  W.preview = null;
  if (upcoming && ghost) {
    const model = mkBld({ t: upcoming.t, i: ghost.k, lvl: 1, s: 0 });
    const glass = new THREE.MeshBasicMaterial({ color: 0x72c9fa, transparent: true, opacity: 0.16, depthWrite: false });
    const wire = new THREE.LineBasicMaterial({ color: 0x9fdfff, transparent: true, opacity: 0.62, depthWrite: false });
    const pieces: any[] = [];
    model.traverse((part: any) => {
      if (part.isSprite || part.isLight) part.visible = false;
      if (part.isMesh) pieces.push(part);
    });
    for (const part of pieces) {
      part.material = glass;
      if (part.geometry.type === 'BoxGeometry' || part === pieces[0])
        part.add(new THREE.LineSegments(new THREE.EdgesGeometry(part.geometry, 30), wire));
    }
    const goal = label(upcoming.name + ' · HQ ' + upcoming.need, '#102840', '#ffcf87', 0.5);
    goal.position.y = bh({ t: upcoming.t, lvl: 1 }) + 0.65;
    model.add(goal);
    model.scale.setScalar(0.85);
    g.add(model);
    W.preview = model;
  }
  g.userData.stops = hosts.map((h) => ({ x: h.position.x, z: h.position.z }));
  g.userData.hosts = hosts;
  W.commons = g;
  W.sc.add(g);
}
function syncSur() {
  if (!W.on) return;
  const T = THREE,
    sr = S.sur,
    show = !!sr && S.phase === 'hq' && cityOf(sr.i) === vcity();
  if (!W.surM) {
    const g: any = new T.Group();
    g.add(box(0.8, 0.7, 0.8, 0xe8504a, 0, 0.35, 0));
    g.add(box(0.86, 0.14, 0.86, 0xffc928, 0, 0.72, 0));
    g.add(box(0.16, 0.7, 0.86, 0xffc928, 0, 0.35, 0));
    g.add(box(0.86, 0.7, 0.16, 0xffc928, 0, 0.35, 0));
    g.add(box(0.3, 0.2, 0.3, 0xffc928, 0, 0.95, 0));
    g.userData.sur = 1;
    g.visible = false;
    W.sc.add(g);
    W.surM = g;
  }
  W.surM.visible = show;
  if (show) {
    const [x, z] = tilePos(sr.i);
    W.surM.userData.bx = x;
    W.surM.userData.bz = z;
    W.surM.position.set(x, 0.25, z);
  }
}
/* Decisions leave a mark on the city: a store you leased, a billboard from a campaign, a partner's flag, a new crew.
   Kept per company and city on this device (localStorage), at most 14, placed on free tiles of your land near HQ. */
const PROPK = 'runway-props';
const PROPRX: any[] = [
  [
    'shop',
    /\b(lease|store|shop|outlet|kiosk|warehouse|branch|caf[eé]|restaurant|office|kitchen|space|premises|stall)\b/i,
  ],
  ['board', /\b(ads?|campaign|billboard|marketing|influencer|brand|launch|promo|press|sponsor|festival|event)\b/i],
  ['flag', /\b(partner|partnership|tie[- ]up|alliance|kirana|deal|contract|pilot|collab|distributor|franchise)\b/i],
  ['crew', /\b(hire|hiring|recruit|intern|team|staff|engineer|salesperson|manager)\b/i],
];
function propsAll() {
  try {
    return JSON.parse(localStorage.getItem(PROPK) || '{}') || {};
  } catch (e) {
    return {};
  }
}
function propsKey(c?: any) {
  return (S.co || '') + '|' + (c || vcity());
}
function propsFor(c?: any) {
  const a = propsAll()[propsKey(c)];
  return Array.isArray(a) ? a : [];
}
function propKind(label: any) {
  const s = String(label || '');
  for (const [k, rx] of PROPRX) if (rx.test(s)) return k;
  return '';
}
function addProp(label: any) {
  try {
    const k = propKind(label);
    if (!k || !S || (S.phase !== 'garage' && S.phase !== 'hq')) return;
    const c = S.city,
      ci = Math.max(0, (S.cities || []).indexOf(c)),
      cur = propsFor(c),
      used = new Set(cur.map((x: any) => x.i)),
      taken = new Set((S.b || []).filter((b: any) => Math.floor(b.i / PLOT) === ci).map((b: any) => b.i % PLOT));
    const R = Math.max(2, landRing(c));
    const cand: any[] = [];
    for (let l = 0; l < PLOT; l++) {
      const r = Math.max(Math.abs(Math.floor(l / GW) - CEN), Math.abs((l % GW) - CEN)) - 0.5;
      if (r < 1 || r > R) continue;
      if (taken.has(l) || used.has(l)) continue;
      let bk = 0;
      try {
        bk = blockKind(ci * PLOT + l);
      } catch (e) {}
      if (bk) continue;
      cand.push([r, (l * 7919) % PLOT, l]);
    }
    if (!cand.length) return;
    cand.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const all = propsAll(),
      nx = [...cur, { k, i: cand[0][2] }].slice(-14);
    all[propsKey(c)] = nx;
    localStorage.setItem(PROPK, JSON.stringify(all));
  } catch (e) {}
}
function propMesh(k: any) {
  const T = THREE,
    g = new T.Group();
  if (k === 'shop') {
    g.add(box(1.7, 0.95, 1.5, 0xf4e3c3, 0, 0.48, 0));
    g.add(box(1.85, 0.08, 0.55, 0xffb21c, 0, 1.02, 0.62));
    g.add(box(0.42, 0.62, 0.05, 0x6b4a2f, -0.35, 0.32, 0.76, false));
    g.add(box(0.6, 0.38, 0.05, 0x9fc5e0, 0.38, 0.55, 0.76, false));
    g.add(box(1.75, 0.1, 1.55, 0xe0cfa8, 0, 1.0, 0));
  } else if (k === 'board') {
    [-0.8, 0.8].forEach((x) => g.add(cyl(0.05, 0.05, 2.1, 0x6b6f78, x, 1.05, 0, 8)));
    g.add(box(2.1, 1.05, 0.12, 0x1e2944, 0, 2.0, 0));
    g.add(box(1.9, 0.86, 0.04, 0xfff8ec, 0, 2.0, 0.08, false));
    g.add(box(1.9, 0.22, 0.05, 0xffb21c, 0, 1.68, 0.09, false));
  } else if (k === 'flag') {
    g.add(cyl(0.04, 0.05, 2.5, 0xd9d4c8, 0, 1.25, 0, 8));
    g.add(box(0.9, 0.55, 0.03, 0x3ddc84, 0.46, 2.2, 0));
    g.add(cyl(0.3, 0.36, 0.12, 0xcfc6b0, 0, 0.06, 0, 14));
  } else {
    [0xff8a3d, 0x7aa7ff, 0x3ddc84].forEach((c, j) => {
      const x = (j - 1) * 0.45;
      g.add(cyl(0.13, 0.15, 0.55, c, x, 0.38, 0, 10));
      g.add(meshAt(new T.SphereGeometry(0.13, 12, 10), mat(0xf1c9a0), x, 0.78, 0));
    });
  }
  return g;
}
function syncProps() {
  if (!W.on || !W.sc) return;
  const list = S && S.co ? propsFor() : [],
    key = vcity() + '|' + JSON.stringify(list);
  if (W.propsKey === key) return;
  const prev = new Set((W.propsList || []).map((x: any) => x.i));
  W.propsKey = key;
  W.propsList = list;
  if (W.propsG) drop(W.sc, W.propsG);
  const g = new THREE.Group();
  list.forEach((p: any) => {
    const m = propMesh(p.k),
      [x, z] = tilePos(p.i);
    m.position.set(x, 0.2, z);
    m.rotation.y = (((p.i * 37) % 4) * Math.PI) / 2;
    g.add(m);
    if (W.synced && !RM && !prev.has(p.i))
      try {
        puff(x, z);
      } catch (e) {}
  });
  W.propsG = g;
  W.sc.add(g);
}
function sync3D() {
  if (!W.on) return;
  syncSur();
  try {
    syncProps();
  } catch (e) {}
  applyCityTheme(vcity());
  const T = THREE,
    ph = S.phase,
    campus = ph === 'hq' || (ph === 'over' && S.b.length > 0);
  applySkin(ME && ME.wallet ? ME.wallet.skin : 'classic');
  syncLand(campus);
  syncKeeps();
  syncWeather();
  syncCommons(campus);
  W.home.visible = !campus;
  setLandmark(ph === 'intro' ? ($('#ct') || {}).value || CT0() : campus ? vcity() : S.city);
  const studioStage =
    ph !== 'garage'
      ? 0
      : S.flags?.pilotClosed === 'expand' || S.flags?.pilotClosed === 'protect'
        ? 2
        : mrr() > 0
          ? 1
          : 0;
  const site = S.workplace?.site;
  const plot = settingUp() && site == null;
  const annexId = JSON.stringify([S.sector, S.co, studioStage, site, !!plot]);
  if (ph === 'garage' && W.annexId !== annexId) {
    const breakingGround = W.annex?.userData.plot && site != null && !RM;
    if (W.annex) drop(W.home, W.annex);
    if (plot) {
      W.annex = new THREE.Group();
      W.annex.position.x = 1.84;
      W.annex.userData.plot = true;
      W.annex.add(box(1.88, 0.05, 1.93, 0x334662, 0, 0.025, 0));
      for (const side of [-1, 1]) {
        W.annex.add(
          box(0.035, 0.025, 1.82, 0xffcb72, 0.88 * side, 0.06, 0),
          box(1.78, 0.025, 0.035, 0xffcb72, 0, 0.06, 0.9 * side),
        );
      }
    } else {
      W.annex = studioAnnex(S.sector);
      if (site === 1) {
        W.annex.add(box(1.85, 0.08, 0.58, 0x389893, 0, 1.25, 0.37));
        for (const x of [-0.83, 0.83]) W.annex.add(box(0.05, 1.2, 0.05, 0x277275, x, 0.64, 0.61));
      }
      if (site === 2)
        for (let i = 0; i < 9; i++)
          W.annex.add(box(0.21, 0.065, 0.58, i % 2 ? 0xffe6bd : 0xcd5837, (i - 4) * 0.21, 1.26, 0.36));
      if (studioStage >= 1 || site != null) {
        const sign = signBoard(String(S.co || '').slice(0, 15), '#12213c', '#ffcd77', 1.57, 0.29);
        sign.position.set(0, 1.5, 0.14);
        W.annex.add(sign);
      }
      if (studioStage === 2) {
        // The first completed contract pays for a lit upstairs workspace.
        const upper = new THREE.Group();
        upper.add(box(1.68, 0.62, 0.87, 0x283954, 0, 1.79, -0.43), box(1.85, 0.07, 1, 0x507397, 0, 2.13, -0.43));
        for (let j = -2; j <= 2; j++)
          upper.add(box(0.274, 0.36, 0.035, j % 2 ? 0x86b4db : 0xffce89, j * 0.314, 1.85, 0.025));
        W.annex.add(upper);
      }
      if (breakingGround) {
        W.annex.userData.elapsed = 0;
        W.annex.children.forEach((part: any) => {
          part.visible = false;
        });
        puff(1.84, 0, 16);
      }
    }
    W.home.add(W.annex);
    W.annexId = annexId;
  }
  if (W.annex) W.annex.visible = ph === 'garage';
  syncBuyer();

  if (W.lm) {
    const [x, y, z, s, r] = W.lm.userData.origin;
    if (
      campus &&
      (W.roadRadius < 26 || hasMap(vcity())) &&
      (hasMap(vcity()) ||
        [
          'Bengaluru',
          'Hyderabad',
          'Mumbai',
          'Delhi NCR',
          'London',
          'Chennai',
          'Kolkata',
          'Jaipur',
          'New York',
          'Dubai',
          'Marina Bay',
        ].includes(vcity()))
    ) {
      W.lm.position.set(0, 0.2, -W.roadRadius - 4.2);
      W.lm.rotation.y = 0;
      W.lm.scale.setScalar(Math.min(s, vcity() === 'Bengaluru' ? 0.84 : 0.74));
    } else {
      W.lm.position.set(x, y, z);
      W.lm.scale.setScalar(s);
      W.lm.rotation.y = r;
    }
    /* seen from far away it stands in its own district: setWide puts it there again */
    W.lm.userData.near = null;
    W.wide = null;
  }
  if (ph === 'hq' && (W.frameCity !== vcity() || W.frameRadius !== W.roadRadius || W.frameSpan !== W.walkSpan)) {
    W.frameCity = vcity();
    W.frameSpan = W.walkSpan;
    W.frameRadius = W.roadRadius;
    W.goalDist = viewD();
    W.goalPitch = viewP();
    if (W.frameStart !== vcity()) {
      W.yaw = 0.56;
      W.turn = null;
      /* the first time a city opens in a session the camera glides in (lib/client/arrive.ts) */
      if (!RM && !FILM.cam && !(W.arrived = W.arrived || new Set()).has(vcity())) {
        W.arrived.add(vcity());
        W.arrive = { s: 0, yaw: 0.56 };
      }
    }
    W.frameStart = vcity();
    W.goal = homeView();
    W.frameBuilt = (S.b || []).length;
    W.frameDist = W.goalDist;
  } else if (ph === 'hq' && W.frameBuilt !== (S.b || []).length) {
    /* something was built or removed: the framing follows what is built, so frame again, unless the player has
       zoomed to a view of their own or the camera is on a tour */
    W.frameBuilt = (S.b || []).length;
    if (!W.goal.tour && !W.spotlight && Math.abs(W.goalDist - (W.frameDist || 0)) < 0.5) {
      W.goalDist = W.frameDist = viewD();
      W.goalPitch = viewP();
      W.goal = homeView();
    } else W.frameDist = viewD();
  }
  if (ph !== 'hq') W.frameCity = null;
  const want = (done('incorp') || site != null) && !campus && ph !== 'intro' ? S.co : '';
  if (W.homeTxt !== want) {
    if (W.homeSign) {
      drop(W.home, W.homeSign);
      W.homeSign = null;
    }
    if (want) {
      W.homeSign = label(want, '#8a5a2b', '#fff8e6', 0.45);
      W.homeSign.position.set(0, 2.8, 0);
      W.home.add(W.homeSign);
    }
    W.homeTxt = want;
  }
  /* what is wrong, on the building it is wrong at: the "Right now" needs as pins over the place that does that job (stepPins) */
  let spots: any[] = [];
  if (campus && ph === 'hq') {
    try {
      spots = E.needSpots() || [];
    } catch (e) {}
  }
  const hqAt = spots.length ? (S.b.find((b: any) => b.t === 'hq' && cityOf(b.i) === vcity()) || {}).i : null;
  W.pins = hqAt == null ? [] : spots.map((x: any) => ({ ...x, i: hqAt, label: '⚠ ' + x.say }));
  /* the works (lib/engine/works.ts): when last month's work went badly, the sign is over the building it is done in,
     and going in there is where the next month's is decided */
  {
    let wk: any = null;
    if (campus && ph === 'hq') {
      try {
        wk = E.worksInfo();
      } catch (e) {}
    }
    if (wk && wk.sign === 'trouble' && cityOf(wk.i) === vcity())
      W.pins.push({ i: wk.i, act: 'works', say: wk.title, why: wk.last?.summary || '', label: '⚠ ' + wk.title });
    /* the dark store today: its shelves are empty or about to be (lib/engine/live-store.ts) */
    if (wk && wk.sign === 'short' && cityOf(wk.i) === vcity())
      W.pins.push({ i: wk.i, act: 'works', say: wk.title, why: wk.now, label: '⚠ ' + wk.now });
    /* fortnight work nobody has placed yet, over the building it is done in (fortnight-here.ts); going in is where it
       is started */
    if (campus && ph === 'hq')
      for (const f of fortnightWaiting(vcity()))
        W.pins.push({ i: f.i, act: 'works', say: f.label, why: f.why, label: f.label, calm: 1 }); // work to do, not a fault
    /* an aim can be chosen and has not been: one calm sign over the first headquarters, when nothing else is there */
    const aim = campus && ph === 'hq' ? aimNow() : null,
      home = aim && !aim.now && aim.open.length ? S.b.find((b: any) => aimHome(b) && cityOf(b.i) === vcity()) : null;
    if (home && !W.pins.some((p: any) => p.i === home.i))
      W.pins.push({ i: home.i, act: 'works', say: aimLine(aim), why: '', label: aimLine(aim), calm: 1 });
  }
  const service = ph === 'hq' && campus ? E.serviceInfo() : null;
  const seen: any = {};
  (campus ? S.b.filter((b: any) => Math.floor(b.i / PLOT) === vci()) : []).forEach((b: any) => {
    seen[b.i] = 1;
    const key =
        b.t +
        '|' +
        b.lvl +
        '|' +
        (b.t === 'ai'
          ? ['eng', 'rep', 'sup']
              .map((r) => (!S.campus?.['bot' + r] ? 0 : S.campus.off?.[r] || !st(r) ? 1 : 2))
              .join('')
          : '') +
        '|' +
        (b.up ? 1 : 0) +
        '|' +
        goods() +
        '|' +
        (b.i >= PLOT) +
        (b.t === 'hq'
          ? '|' + brandKey() + '|' + Number(!!S.listed) + '|' + (S.tower?.f || []).join() + '|' + Number(towerBusy())
          : ''),
      cur = W.blds[b.i];
    if (!cur || cur.key !== key) {
      if (cur) drop(W.sc, cur.g);
      /* levels past 7 come from the tower; the models are drawn for seven */
      const g: any = mkBld(b.lvl > 7 ? { ...b, lvl: 7 } : b);
      if (W.synced && !RM && W.previousCity === vcity()) {
        g.userData.pop = 0;
        g.userData.startScale = cur?.g?.userData?.level > 0 ? 0.82 : 0.05;
        g.scale.y = g.userData.startScale;
        const [x, z] = tilePos(b.i);
        puff(x, z);
      }
      g.userData.level = b.lvl;
      W.sc.add(g);
      W.blds[b.i] = { g, key };
    }
    const detail = W.blds[b.i].g.userData;
    const signal = service?.offer?.plot === b.i ? 'Cover shift' : service?.shift?.plot === b.i ? 'Shift covered' : '';
    if ((detail.signal || '') !== signal) {
      if (detail.beacon) drop(W.blds[b.i].g, detail.beacon);
      detail.signal = signal;
      detail.beacon = null;
      if (signal) {
        const beacon = label(
          signal,
          service?.shift ? '#153953' : '#512918',
          service?.shift ? '#abe5ff' : '#ffdda1',
          0.5,
        );
        beacon.position.y = bh(b) + 0.96;
        beacon.userData.i = b.i;
        W.blds[b.i].g.add(beacon);
        detail.beacon = beacon;
      }
    }
    /* anticipation: above the core facility, what it becomes next and what that takes (a level of HQ, or cash) */
    if (b.t === 'farm' && b.lvl && ph === 'hq') {
      const nx = stageName(b.lvl + 1),
        cap = maxL('farm', cityOf(b.i) || S.city),
        need = b.lvl + 1 > cap ? `Needs HQ level ${b.lvl}` : `Upgrade · ${money(cost('farm', b.lvl + 1))}`;
      const nk = signal || b.up || !nx || nx === stageName(b.lvl) ? '' : `${nx}|${need}`;
      if (detail.nextKey !== nk) {
        if (detail.nextSign) {
          W.blds[b.i].g.remove(detail.nextSign);
          detail.nextSign = null;
        }
        detail.nextKey = nk;
        if (nk) {
          const sg = label(`🔒 ${nx}`.slice(0, 30), '#14203acc', '#ffd889', 0.34),
            sub = label(need, '#14203acc', '#cfe0ff', 0.26),
            grp = new THREE.Group();
          sg.position.y = 0.36;
          grp.add(sg, sub);
          grp.position.y = bh(b) + 1.9;
          grp.userData.nextSign = 1;
          W.blds[b.i].g.add(grp);
          detail.nextSign = grp;
        }
      }
    }
    if (detail.progress) {
      const f = workProgress(S.clock, b.up, upTime(b.lvl + 1));
      detail.progress.bar.scale.x = Math.max(0.001, f);
      detail.progress.bar.position.x = 0.88 * (f - 1);
      /* an upgrade: the scaffolding climbs the building for the first half of the work and comes down in the second */
      if (detail.wrap) detail.wrap.count = wrapped(f, detail.wrap.userData.all);
      detail.floors?.forEach((slab: any, i: number) => {
        slab.visible = f >= (i + 1) * 0.2;
      });
    }
    if (detail.crown) {
      const risk = E.runwayM() < 3;
      detail.crown.color.setHex(risk ? 0xff6454 : 0xffc472);
      detail.crown.emissive.setHex(risk ? 0xe63636 : 0xff9c36);
    }
    const p = ph === 'hq' && b.lvl && !b.up ? prod(b) : null,
      full = p && b.s >= p.c * 0.2,
      bb = W.bub[b.i];
    if (full && !bb) {
      let m;
      if (p.u === '₹') {
        m = meshAt(
          new T.CylinderGeometry(0.5, 0.5, 0.12, 28),
          [
            new T.MeshStandardMaterial({
              color: 0xf5c542,
              metalness: 0.8,
              roughness: 0.25,
              emissive: 0x664400,
              emissiveIntensity: 0.4,
            }),
            coinFace(),
            coinFace(),
          ],
          0,
          0,
          0,
        );
      } else {
        m = meshAt(
          new T.SphereGeometry(0.4, 18, 14),
          new T.MeshStandardMaterial({ color: 0xff7ac0, emissive: 0xcf2b78, emissiveIntensity: 0.6, roughness: 0.3 }),
          0,
          0,
          0,
        );
      }
      const [x, z] = tilePos(b.i),
        y = b.t === 'mkt' ? bh(b) + 2.4 : b.t === 'hq' ? bh(b) + 2 : 2.3;
      m.position.set(x, y, z);
      m.userData = { collect: b.i, y, coin: p.u === '₹' };
      W.sc.add(m);
      W.bub[b.i] = { m };
    } else if (!full && bb) {
      drop(W.sc, bb.m);
      delete W.bub[b.i];
    }
  });
  Object.keys(W.blds).forEach((i) => {
    if (!seen[i]) {
      drop(W.sc, W.blds[i].g);
      delete W.blds[i];
    }
  });
  Object.keys(W.bub).forEach((i) => {
    if (!seen[i]) {
      drop(W.sc, W.bub[i].m);
      delete W.bub[i];
    }
  });
  const localTier =
    ph === 'hq' && stageName(1)
      ? S.b.reduce((n: number, b: any) => (b.t === 'farm' && cityOf(b.i) === vcity() ? Math.max(n, b.lvl) : n), 0)
      : 0;
  let ro = roster();
  if (ph === 'hq' && vcity() === S.city && S.mi - S.founderYear?.open < 3)
    for (let i = 0; i < (LOWQ ? 2 : 6); i++) ro.push('visitor');
  if (localTier)
    for (let i = 0; i < Math.min(LOWQ ? 2 : 5, localTier); i++)
      ro.push(({ saas: 'eng', upi: 'sec', edtech: 'des' } as Record<string, string>)[S.sector] || 'ops');
  const onAirHere = ph === 'hq' && S.broadcast?.city === vcity() && S.broadcast.stage === 'live';
  if (ph === 'hq')
    for (let i = 0; i < strangers(S.users || 0, LOWQ) + (onAirHere ? (LOWQ ? 1 : 4) : 0); i++) ro.push('visitor');
  ro = crowd(ro, LOWQ, !!W.capped);
  // A scheduled partner takes one visitor slot, including on lower-end phones.
  const visit =
    ph === 'hq' &&
    CC() === 'in' &&
    vcity() === S.city &&
    !S.fr?.dd &&
    S.fr?.inv?.find((x: any) => ['meeting', 'partner'].includes(x.st) && partner(x.id));
  if (visit && ro.includes('visitor')) ro[ro.indexOf('visitor')] = 'partner-' + visit.id;
  /* which of these figures are the company's named people (lib/client/named-figures.ts) */
  const who = castFigures(namedIn(S, vcity()), ro, standingNow(), LOWQ ? TAGS_LOW : TAGS);
  const rk = vcity() + '|' + W.walkSpan + '|' + !!W.weather + '|' + ro.join(',') + '|' + castKey(who);
  if (rk !== W.wkey) {
    const same = W.previousCity === vcity() && W.prevSpan === W.walkSpan && W.hadRain === !!W.weather;
    const pool = W.walkers.slice();
    W.walkers = ro.map((role, idxInGroup) => {
      const me = who[idxInGroup],
        tagKey = me ? me.id + (me.standing ? '*' : '') : '';
      const idx = same
        ? pool.findIndex((w: any) => w.userData.role === role && (w.userData.tagKey || '') === tagKey)
        : -1;
      if (idx >= 0) {
        const kept = pool.splice(idx, 1)[0];
        kept.userData.plot = me ? me.plot : null;
        return kept;
      }
      const visiting = role.startsWith('partner-');
      const visitor = visiting ? partner(visit.id) : null;
      const key = visitor ? hsh(role + (visit.id === 'neel' ? castName(S, 'rohan') : visitor.name)) : 0;
      const skin = LOOK.in.sk[key % LOOK.in.sk.length],
        hair = LOOK.in.hr[(key >>> 3) % LOOK.in.hr.length];
      /* a named person looks the same every time they are drawn */
      const mine = me ? look(me.id + me.name) : 0,
        looks = LOOK[CC()] || LOOK.in;
      const w = visitor
        ? mkWalker(partnerLook(visit.id, key, hair).coat, skin, hair)
        : me
          ? mkWalker((ROLECOL as any)[role], looks.sk[mine % looks.sk.length], looks.hr[(mine >>> 4) % looks.hr.length])
          : role === 'visitor'
            ? stranger(idxInGroup)
            : mkWalker((ROLECOL as any)[role]);
      if (me) {
        w.add(nameTag(me.name, me.standing, who.slice(0, idxInGroup).filter(Boolean).length));
        w.userData.pid = me.id;
        w.userData.tagKey = tagKey;
        w.userData.plot = me.plot;
      }
      if (visiting) {
        w.userData.partner = true;
        if (RM) {
          w.position.set(0, 0.25, 0);
          w.rotation.y = (-3 * Math.PI) / 4;
        }
        const caseArm = w.userData.arms.children[0];
        caseArm.add(box(0.075, 0.14, 0.24, 0x9d592f, 0, -0.28, 0), box(0.08, 0.023, 0.06, 0xffcf76, 0, -0.25, 0.02));
        w.add(box(0.07, 0.14, 0.022, 0xffcc7d, 0, 0.44, 0.11));
      }
      if (W.weather && (role === 'visitor' || visiting)) {
        const canopy = cyl(0.045, 0.36, 0.15, idxInGroup % 2 ? 0xf5ad61 : 0x698beb, 0, 0.93, 0, 10);
        w.add(canopy, cyl(0.013, 0.013, 0.45, 0x343943, 0.055, 0.7, 0.08, 6));
      }
      w.userData.role = role;
      w.userData.stop = idxInGroup;
      if ((same || visiting) && !RM && role !== 'visitor') {
        // New hires enter from the south gate and walk towards the centre.
        const xi = GW / 2,
          zi = xi + W.walkSpan;
        Object.assign(w.userData, { xi, zi, nx: xi, nz: zi - 1, t: 0 });
        w.position.set(XG[xi], 0.24, ZG[zi]);
      }
      W.sc.add(w);
      return w;
    });
    pool.forEach((w: any) => drop(W.sc, w));
    W.hadRain = !!W.weather;
    W.prevSpan = W.walkSpan;
    W.wkey = rk;
  }
  W.dispatch = ph === 'hq' && DELIV.includes(S.sector) ? deliveryPace(E.prodInfo().units) : 1;
  if (onAirHere && W.dispatch > 0) W.dispatch *= 1.25;
  W.depotTier = ['chips', 'food', 'qcom'].includes(S.sector) ? localTier : 0;
  const fleet = ph + '|' + localTier + '|' + S.sector + '|' + vcity() + '|' + W.roadRadius;
  if (W.fleet !== fleet) {
    W.laneKey = null;
    while (W.cars.length) drop(W.sc, W.cars.pop());
    W.fleet = fleet;
  }
  const rush = ph === 'hq' && S.city === vcity() && S.industry?.order?.district?.k === 1;
  const nc = traffic(
    ph === 'intro'
      ? 5
      : 5 +
          (rush ? 4 : 0) +
          (onAirHere ? 3 : 0) +
          Math.min(5, localTier) +
          Math.min(14, Math.floor(Math.log10(S.users + 1) * 2.8)),
    LOWQ,
    !!W.capped,
  );
  while (W.cars.length < nc) {
    const c = mkCar(W.cars.length);
    c.userData.delivery = ph === 'hq' && DELIV.includes(S.sector) && W.cars.length % 3 === 1;
    const [x, z, angle] = roadPt(c.userData.p);
    c.position.set(x, W.roadRadius < 14.9 + OFS ? 0.24 : 0.05, z);
    c.rotation.y = angle;
    W.sc.add(c);
    W.cars.push(c);
  }
  while (W.cars.length > nc) drop(W.sc, W.cars.pop());
  for (const car of W.cars) if (car.userData.delivery) car.visible = W.dispatch > 0;
  const laneKey = nc + '|' + (W.dispatch > 0);
  if (W.laneKey !== laneKey) {
    W.laneKey = laneKey;
    W.lane = W.cars.filter((c: any) => c.visible).map((c: any) => c.userData);
    arrangeLane(W.lane);
    for (const c of W.cars) {
      const [x, z, angle] = roadPt(c.userData.p);
      c.position.set(x, W.roadRadius < 14.9 + OFS ? 0.24 : 0.05, z);
      c.rotation.y = angle;
    }
  }
  const g: any = GOALS[S.goal];
  const mk: any = {
    gov: (ph === 'garage' || ph === 'hq') && dueList().length > 0,
    vc: ph === 'hq' && !!g && mrr() >= E.goalAt(g) && (!g.hq || hqL() >= g.hq),
    rival: ph === 'hq' && S.clock >= S.cd,
    rail: ph === 'hq' && S.clock >= S.cd && cityOpts().length > 0,
  };
  Object.keys(mk).forEach((k) => {
    const l = W.lands[k];
    if (l) l.userData.mark.visible = mk[k];
  });
  if (ph === 'intro' && !W.wasIntro) {
    W.goalDist = (innerWidth < 900 ? 44 : 32) + OFS;
    W.goalPitch = innerWidth < 900 ? 0.42 : 0.3;
    W.goal = { x: 0, z: 0 };
  } else if (ph !== 'intro' && W.wasIntro) {
    W.goalDist = viewD();
    W.goalPitch = viewP();
    W.vo = 0;
  }
  if (ph === 'garage' && W.previousPhase !== 'garage') {
    W.goalDist = viewD();
    W.goalPitch = 0.57;
    W.yaw = 0.43;
    W.goal = { x: 1, z: 0 };
  }
  W.previousPhase = ph;
  W.previousCity = vcity();
  W.wasIntro = ph === 'intro';
  W.night = ph === 'over' && (S.end === 'broke' || S.end === 'burnout');
  W.auto = ph === 'intro' || ph === 'over';
  W.celeb = ph === 'over' && E.endWin(S);
  W.synced = true;
}
function coinFace() {
  return (
    W.tex.coinM ||
    (W.tex.coinM = new THREE.MeshStandardMaterial({
      map: ctex(128, 128, (x: any) => {
        const g: any = x.createRadialGradient(64, 64, 10, 64, 64, 64);
        g.addColorStop(0, '#ffe58a');
        g.addColorStop(1, '#d9a520');
        x.fillStyle = g;
        x.fillRect(0, 0, 128, 128);
        x.strokeStyle = '#b8860b';
        x.lineWidth = 8;
        x.beginPath();
        x.arc(64, 64, 52, 0, Math.PI * 2);
        x.stroke();
        x.fillStyle = '#8a5a00';
        x.font = 'bold 70px sans-serif';
        x.textAlign = 'center';
        x.textBaseline = 'middle';
        x.fillText('₹', 64, 70);
      }),
      metalness: 0.7,
      roughness: 0.3,
      emissive: 0x664400,
      emissiveIntensity: 0.35,
    }))
  );
}
function skyShow(x: number, z: number) {
  if (!W.on || RM) return;
  const T = THREE,
    count = LOWQ ? 18 : 42;
  for (let j = 0; j < (LOWQ ? 1 : 3); j++) {
    const geo = new T.BufferGeometry();
    const pos = new T.BufferAttribute(new Float32Array(count * 3), 3);
    geo.setAttribute('position', pos);
    const mat = new T.PointsMaterial({
      color: [0xffc057, 0x68d7ff, 0xff7899][j],
      size: 0.16,
      transparent: true,
      depthWrite: false,
    });
    const stars = new T.Points(geo, mat);
    stars.position.set(x + [0, -2, 2][j], 5 + j * 0.4, z);
    stars.frustumCulled = false;
    stars.visible = false;
    W.sc.add(stars);
    let time = -j * 0.42;
    W.fx.push((dt: number) => {
      time += dt;
      if (time < 0) return true;
      if (time >= 1.5) {
        drop(W.sc, stars);
        return false;
      }
      stars.visible = true;
      mat.opacity = 1 - time / 1.5;
      for (let i = 0; i < count; i++) {
        const a = i * 2.4,
          r = time * (1.5 + (i % 4) * 0.5);
        pos.setXYZ(i, Math.cos(a) * r, Math.sin(a) * r + time * (2 - 2 * time), r * Math.sin(i * 1.7));
      }
      pos.needsUpdate = true;
      return true;
    });
  }
}
function confetti(x = 0, z = 0, n = 110) {
  if (!W.on || RM) return;
  const T = THREE,
    cols = [0xff9933, 0xffffff, 0x138808, 0xffc928, 0xff7ac0, 0x4f8ff7],
    geo = new T.BoxGeometry(0.14, 0.14, 0.03),
    ps: any = [];
  for (let i = 0; i < n; i++) {
    const m = new T.Mesh(geo, new T.MeshBasicMaterial({ color: cols[i % cols.length] }));
    m.position.set(x + (Math.random() - 0.5) * 2, 2 + Math.random() * 2, z + (Math.random() - 0.5) * 2);
    m.userData.v = [(Math.random() - 0.5) * 7, 5 + Math.random() * 7, (Math.random() - 0.5) * 7];
    W.sc.add(m);
    ps.push(m);
  }
  let life = 4.5;
  W.fx.push((dt: any) => {
    life -= dt;
    ps.forEach((m: any) => {
      const v: any = m.userData.v;
      v[1] -= 9 * dt;
      v[0] *= 0.99;
      v[2] *= 0.99;
      m.position.x += v[0] * dt;
      m.position.y = Math.max(0.25, m.position.y + v[1] * dt);
      m.position.z += v[2] * dt;
      m.rotation.x += dt * 5;
      m.rotation.y += dt * 3;
    });
    if (life <= 0) {
      ps.forEach((m: any) => drop(W.sc, m));
      return false;
    }
    return true;
  });
}
function raidFx(ok: any, name: any) {
  if (!W.on || RM) return;
  const T = THREE,
    g: any = new T.Group(),
    b = meshAt(new T.SphereGeometry(1, 20, 14), mat(0xe8504a), 0, 0, 0);
  b.scale.set(2.6, 1, 1);
  g.add(b);
  g.add(box(1.2, 0.35, 0.5, 0x333333, 0, -1.1, 0));
  const lb = label(name + ': cashback!', '#e8504a', '#ffffff', 0.6);
  lb.position.set(0, 1.7, 0);
  g.add(lb);
  g.position.set(-40, 11, -4);
  W.sc.add(g);
  let t = 0,
    dome: any = null,
    fl = false;
  W.fx.push((dt: any) => {
    t += dt;
    g.position.x = -40 + t * (RM ? 22 : 13);
    g.position.y = 11 + Math.sin(t * 2) * 0.3;
    if (!fl && t > 3.1) {
      fl = true;
      dome = meshAt(
        new T.SphereGeometry(15, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2),
        new T.MeshBasicMaterial({
          color: ok ? 0x4fb3ff : 0xff4d4d,
          transparent: true,
          opacity: 0.3,
          depthWrite: false,
          side: T.DoubleSide,
        }),
        0,
        0,
        0,
        false,
      );
      W.sc.add(dome);
      if (!ok && !RM) W.shake = 1;
    }
    if (dome) {
      dome.material.opacity -= dt * 0.2;
      if (dome.material.opacity <= 0) {
        drop(W.sc, dome);
        dome = null;
      }
    }
    if (t > 7) {
      drop(W.sc, g);
      if (dome) drop(W.sc, dome);
      return false;
    }
    return true;
  });
}
/* fixed colours the frame loop blends towards: made once, not two new THREE.Color objects every frame */
const TINT3 = C3(0);
/* a building's moving parts (fans, flags, beacons, steam), found once: groups are rebuilt, never changed, when a building changes (sync3D), so the list stays right */
const animParts = (g: any) => {
  const a: any = [];
  g.traverse((c: any) => {
    const d = c.userData;
    if (d.robot || d.belt != null || d.spin || d.flag || d.blink || d.steam) a.push(c);
  });
  return a;
};
/* Smoothness first: the city starts sharp, and if frames take too long it steps down the sharpness (and drops the
   soft contact shadows) until it keeps up; after a long smooth stretch it steps back up, never above where it started. */
/* phones used to top out at 1.5 (their screens are 2.5 to 3): the city looked soft and the roads shimmered */
const QSTEPS = () => {
  const top = Math.min(2, devicePixelRatio || 1);
  return [1, Math.min(1.25, top), Math.min(1.5, top), top].filter((v, i, a) => a.indexOf(v) === i);
};
function applyQ(force?: any) {
  if (FILM.size) return;
  const L = QSTEPS(),
    q = Math.max(0, Math.min(L.length - 1, W.q));
  W.q = q;
  const p = L[q];
  if (force || W.r.getPixelRatio() !== p) {
    W.r.setPixelRatio(p);
    const w = W.el.clientWidth,
      h = W.el.clientHeight;
    if (w && h) {
      W.r.setSize(w, h);
      if (W.cp) {
        if (W.cp.setPixelRatio) W.cp.setPixelRatio(p);
        W.cp.setSize(w, h);
      }
    }
  }
  if (W.ao) W.ao.enabled = q === L.length - 1 && !W.noAO;
}
function qWatch(ms: any) {
  if (W.q == null) {
    W.q = QSTEPS().length - 1;
    W.ft = 16;
    W.qT = 0;
    W.good = 0;
  }
  W.hitches = ms > 250 && !document.hidden ? (W.hitches || 0) + 1 : 0;
  ms = frameCost(ms, W.hitches, document.hidden);
  if (!ms) return;
  W.ft = W.ft * 0.92 + ms * 0.08;
  W.qT += ms;
  if (W.qT < 1500) return;
  W.qT = 0;
  if (W.ft > 21 && W.q > 0) {
    W.q--;
    W.good = 0;
    applyQ();
  } else if (W.ft < 12.5) {
    if (++W.good >= 6 && W.q < QSTEPS().length - 1 && !W.capped) {
      W.q++;
      W.good = 0;
      applyQ();
    }
  } else W.good = 0;
  /* stepped down three times in a row: stay put rather than see-saw */ if (W.ft > 21) W.downs = (W.downs || 0) + 1;
  else W.downs = 0;
  if (W.downs >= 3 && !W.capped) {
    W.capped = 1;
    /* a slow phone drops shadows, not sharpness: below 1 pixel per screen pixel the city turns grainy */
    if (LOWQ) W.r.shadowMap.enabled = false;
  }
}
function loop3D(t: any) {
  if (!W.on) return;
  if (!RM && W.surM && W.surM.visible) {
    W.surM.position.y = 0.45 + Math.abs(Math.sin(t / 260)) * 0.45;
    W.surM.rotation.y = t / 700;
  }
  if (!W.el.isConnected) {
    W.on = false;
    try {
      W.ro.disconnect();
      W.r.dispose();
    } catch (e) {}
    return;
  }
  requestAnimationFrame(loop3D);
  if (W.noir) {
    W.last = t;
    return;
  }
  const raw = W.last ? t - W.last : 16,
    dt = Math.min(0.1, raw / 1000);
  W.last = t;
  qWatch(raw);
  if (!RM && W.home?.userData.buyer) animateBuyer(dt);
  if (!RM && W.annex?.visible && W.annex.userData.rake) W.annex.userData.rake.rotation.y = t / 820;
  if (W.annex?.visible && W.annex.userData.elapsed != null) {
    const elapsed = (W.annex.userData.elapsed += dt);
    W.annex.children.forEach((part: any) => {
      const start = Math.max(0, part.position.y) * 0.55;
      part.visible = elapsed >= start;
    });
    if (elapsed >= 1.4) {
      W.annex.children.forEach((part: any) => {
        part.visible = true;
      });
      delete W.annex.userData.elapsed;
    }
  }
  /* easing that feels the same at 30, 60 or 120 frames a second */ const ease = (k: any) => 1 - Math.exp(-k * dt);
  {
    const mood = S.phase === 'hq' || S.phase === 'garage' ? lightMode : 0,
      lk =
        mood +
        '|' +
        (W.skinP && W.skinP.night ? 1 : 0) +
        (W.night ? 2 : 0) +
        '|' +
        W.winMats.length +
        '|' +
        W.signMats.length;
    if (W._lk !== lk || W.blending) {
      W._lk = lk;
      /* what the light should be (lib/client/daylight.ts), and one eased step towards it */
      const to = lightFor(W.skinP && W.skinP.night ? 2 : mood, { weather: !!W.weather, lightsOut: !!W.night });
      const fade = (W.fade = fadeLight(RM ? null : W.fade, to, ease(5))),
        L = fade.now;
      W.blending = fade.p < 1;
      W.daylight = L.day;
      const a = L.angle * Math.PI * 2;
      W.sun.intensity = L.sun;
      W.sun.color.setHex(L.sunCol);
      W.hemi.intensity = L.fill;
      W.hemi.color.setHex(L.skyCol);
      W.hemi.groundColor.setHex(L.groundCol);
      W.sc.environmentIntensity = L.env;
      W.sun.position.set(Math.cos(a) * 30, 8 + Math.max(0, Math.sin(a)) * 26, 14);
      const u = W.sky.userData.u;
      u.top.value.copy(W.skyN).lerp(W.skyD, L.day).lerp(TINT3.setHex(L.topCol), L.topMix);
      u.bot.value.copy(W.horN).lerp(W.horD, L.day).lerp(TINT3.setHex(L.horCol), L.horMix);
      W.sc.fog.color.copy(u.bot.value);
      /* haze starts behind the city, wherever the camera is: the land you own stays crisp and saturated */ if (
        W.dist
      ) {
        W.sc.fog.near = W.dist * 1.3;
        W.sc.fog.far = W.dist * 3.6;
      }
      W.winMats.forEach((m: any) => (m.emissiveIntensity = L.win));
      W.signMats.forEach((m: any) => (m.emissiveIntensity = L.sign));
      W.lampMat.emissiveIntensity = L.lamp;
      if (W.poolMat) W.poolMat.opacity = L.pool;
      if (W.bloom) W.bloom.strength = L.bloom;
    }
  }
  if (W.auto && !W.drag && !RM) W.yaw += dt * 0.06;
  if (W.spotlight > 0) {
    W.spotlight = Math.max(0, W.spotlight - dt);
    if (!W.spotlight && !W.drag) W.goal = homeView();
  }
  if (W.turn != null && !W.drag) {
    W.yaw += (W.turn - W.yaw) * (RM ? 1 : ease(9));
    if (Math.abs(W.turn - W.yaw) < 0.001) {
      W.yaw = W.turn;
      W.turn = null;
    }
  }
  if (W.localTrain && !RM) {
    const phase = (t % 28000) / 28000;
    W.localTrain.position.x =
      phase < 0.46 ? -38 * (1 - phase / 0.46) ** 2 : phase < 0.54 ? 0 : 38 * ((phase - 0.54) / 0.46) ** 2;
  }

  /* the camera's arrival in a city: it follows a set path to where it will rest. Anything the player or the game does
     with the camera ends it at once, and the usual easing takes over from wherever the camera is. */
  if (W.arrive) {
    if (W.drag || W.turn != null || W.spotlight > 0 || W.goal.tour || FILM.cam || S.phase !== 'hq') W.arrive = null;
    else {
      W.arrive.s += dt;
      const pose = arrivePose({ yaw: W.arrive.yaw, pitch: W.goalPitch, dist: W.goalDist }, W.arrive.s);
      W.yaw = pose.yaw;
      W.pitch = pose.pitch;
      W.dist = pose.dist;
      if (W.arrive.s >= ARRIVE_SECONDS) W.arrive = null;
    }
  }
  if (!W.arrive) W.dist += (W.goalDist - W.dist) * (RM ? 1 : ease(5.4));
  if (!!W.wide !== (!!W.real && W.dist > WIDEFROM) || W.wide === null) setWide(!!W.real && W.dist > WIDEFROM);
  if (W.wide) W.real?.step(t / 1000);
  {
    /* building badges only when zoomed in: the wide view stays clean */ const gv = W.dist < viewD() * 0.8;
    if (gv !== W.glyphOn) {
      W.glyphOn = gv;
      W.sc &&
        W.sc.traverse((o: any) => {
          if (o.userData && o.userData.glyph) o.visible = gv;
        });
    }
  }
  if (!W.drag && !W.arrive) W.pitch += (W.goalPitch - W.pitch) * (RM ? 1 : ease(5.4));
  {
    const e = RM ? 1 : ease(6);
    W.tgt.x += (W.goal.x - W.tgt.x) * e;
    W.tgt.z += (W.goal.z - W.tgt.z) * e;
    W.tgt.y += ((W.goal.y || 0) - W.tgt.y) * e;
  }
  Object.values(W.bub).forEach(({ m }: any) => {
    m.position.y = m.userData.y + (RM ? 0 : Math.sin(t / 330 + m.userData.collect) * 0.18);
    if (m.userData.coin) m.rotation.set(Math.PI / 2, 0, RM ? 0 : t / 300);
  });
  Object.values(W.blds).forEach(({ g }: any) => {
    const u2 = g.userData;
    if (u2.progress) u2.progress.group.quaternion.copy(W.cam.quaternion);
    if (u2.pop !== undefined && u2.pop < 1) {
      u2.pop = Math.min(1, u2.pop + dt * 1.6);
      const p = u2.pop,
        start = u2.startScale || 0.05;
      g.scale.y = start + (1 - start) * p * p * (3 - 2 * p);
    }
    if (!RM)
      for (const c of u2.anim || (u2.anim = animParts(g))) {
        if (c.userData.belt != null) {
          const u = (t / (c.userData.period || 3800) + c.userData.belt) % 1;
          c.position.x = 1.52 * (u - 0.5);
          c.position.z = 0.84 - 0.45 * Math.pow(2 * u - 1, 8);
        }
        if (c.userData.robot) c.rotation.y = 0.75 * Math.sin(t / 520);
        if (c.userData.spin) c.rotation.y = t / 1250;
        if (c.userData.flag) c.rotation.y = Math.sin(t / 450) * 0.25;
        if (c.userData.blink) c.visible = ((t / 600) | 0) % 2 === 0;
        if (c.userData.steam) {
          const q = (t / 900 + c.position.x * 3) % 1;
          c.scale.setScalar(0.6 + q);
          c.material.opacity = 0.4 * (1 - q);
        }
      }
  });
  Object.values(W.lands).forEach((g: any) => {
    const mk = g.userData.mark;
    if (mk.visible) mk.position.y = mk.userData.by + (RM ? 0 : Math.sin(t / 250) * 0.25);
    if (g.userData.train && !RM) {
      const tr = g.userData.train;
      tr.position.x += dt * 4;
      if (tr.position.x > 30) tr.position.x = -38;
    }
  });
  if (!RM) {
    greetVisitors(t, dt);
    W.walkers.forEach((w: any) => stepWalker(w, dt * (W.weather ? 1.19 : 1)));
    driveLane(W.lane || [], W.roadRadius || 14.9 + OFS, dt, !!W.weather, W.dispatch);
    platformMotion(dt);
    W.cars.forEach((c: any) => {
      if (!c.visible) return;
      const [x, z, an] = roadPt(c.userData.p);
      c.position.set(x, W.roadRadius < 14.9 + OFS ? 0.24 : 0.05, z);
      c.rotation.y = an;
    });
    /* a cloud between the camera and the city would fill the screen: hide it until it has drifted past */
    const eye = W.cam.position,
      dx = W.tgt.x - eye.x,
      dy = W.tgt.y - eye.y,
      dz = W.tgt.z - eye.z,
      len = dx * dx + dy * dy + dz * dz || 1;
    W.clouds.forEach((c: any) => {
      c.position.x += dt * 0.8;
      if (c.position.x > 110) c.position.x = -110;
      const p = c.position,
        k = ((p.x - eye.x) * dx + (p.y - eye.y) * dy + (p.z - eye.z) * dz) / len,
        off = Math.hypot(eye.x + dx * k - p.x, eye.y + dy * k - p.y, eye.z + dz * k - p.z);
      /* k is how far along the view it is (0 the camera, 1 what it looks at); the view widens as it goes */
      c.visible = !W.wide && (k <= 0 || k >= 1 || off > 12 + 0.72 * k * Math.sqrt(len));
    });
    W.geoW.forEach((m: any) => {
      m.map.offset.x += dt * 0.012;
      m.map.offset.y += dt * 0.005;
    });
    W.geoFx.forEach((f: any) => {
      if (f.k === 'b') {
        const o = f.o;
        o.position.y = 0.05 + Math.sin(t / 800 + f.ph) * 0.035;
        o.rotation.z = Math.sin(t / 900 + f.ph) * 0.05;
        if (f.v) {
          o.position[f.ax] += dt * f.v;
          if (o.position[f.ax] > f.hi) o.position[f.ax] = f.lo;
          if (o.position[f.ax] < f.lo) o.position[f.ax] = f.hi;
        }
      } else if (f.k === 'vane') f.o.rotation.y = Math.sin(t / 1800) * 0.55;
      else if (f.k === 'wheel') f.o.rotation.z = t / 9000;
    });
  }
  if (W.celeb) {
    W.celeb += dt;
    if (W.celeb > 3.5) {
      W.celeb = 1;
      confetti((Math.random() - 0.5) * 8, (Math.random() - 0.5) * 6, 60);
    }
  }
  W.fx = W.fx.filter((f: any) => f(dt));
  stepPins();
  if (W.rain) stepRain(W.rain, dt);
  if (W.pavement) W.pavement.material.uniforms.night.value = 1 - W.daylight;
  if (FILM.cam) {
    /* film mode: the page says where the camera is this frame */
    const c = FILM.cam(t);
    if (c) {
      W.yaw = c.yaw;
      W.pitch = W.goalPitch = c.pitch;
      W.dist = W.goalDist = c.dist;
      W.tgt.x = c.x;
      W.tgt.y = c.y || 0;
      W.tgt.z = c.z;
      W.goal = { x: c.x, y: c.y || 0, z: c.z };
      W.turn = null;
      W.spotlight = 0;
      W.shake = 0;
      W.vo = W.vy = 0;
      /* the haze is normally reset only when the light changes: a film camera moves far in one shot, so reset it here */
      if (W.sc.fog) {
        W.sc.fog.near = c.dist * 1.3 * (FILM.haze || 1);
        W.sc.fog.far = c.dist * 3.6 * (FILM.haze || 1);
      }
    }
  }
  {
    const vo = W.vo || 0,
      vy = W.vy || 0;
    if (W._vo !== vo || W._vy !== vy) {
      W._vo = vo;
      W._vy = vy;
      const w = W.el.clientWidth,
        h = W.el.clientHeight;
      if ((vo || vy) && w && h) W.cam.setViewOffset(w, h, -vo, vy, w, h);
      else W.cam.clearViewOffset();
    }
  }
  const sh = W.shake > 0 ? ((W.shake = Math.max(0, W.shake - dt * 1.4)), (Math.random() - 0.5) * W.shake) : 0;
  /* a milestone's own shot (milestone-shot.ts), or the small push the other moments have; it ends where it began */
  const look =
      W.spotlight > 0
        ? W.shot
          ? shotPose(W.shot, W.spotlight)
          : { near: 0.19 * Math.sin((Math.PI * W.spotlight) / 2.5) ** 2, round: 0, tilt: 0 }
        : { near: 0, round: 0, tilt: 0 },
    range = W.dist * (1 - look.near),
    yaw = W.yaw + look.round,
    pitch = Math.max(0.16, Math.min(1.45, W.pitch + look.tilt));
  W.cam.position.set(
    W.tgt.x + range * Math.cos(pitch) * Math.sin(yaw) + sh,
    W.tgt.y + range * Math.sin(pitch),
    W.tgt.z + range * Math.cos(pitch) * Math.cos(yaw) + sh,
  );
  W.cam.lookAt(W.tgt.x, W.tgt.y, W.tgt.z);
  /* the ground is thin sheets a few millimetres apart: drawn from far back with the nearest thing allowed a hand's width
     from the lens, a phone cannot tell which is on top, and they break up into black stripes */
  if (!W.wide) {
    const near = Math.max(0.1, range * 0.06);
    if (Math.abs(W.cam.near - near) > near * 0.05) {
      W.cam.near = near;
      W.cam.updateProjectionMatrix();
    }
  }
  if (W.wide) {
    W.sky.position.copy(W.cam.position);
    /* from this far the whole board has to stay clear: the haze begins behind its last house */
    W.sc.fog.near = W.dist * 1.7;
    W.sc.fog.far = W.dist * 5;
  }
  if (!FILM.cam && innerWidth <= 760 && document.body.classList.contains('sheet-open') && (W.half = !W.half)) return;
  /* film mode, clean picture: no badges, name signs or markers over the buildings */
  if (FILM.clean)
    W.sc.traverse((o: any) => {
      if (o.isSprite && o.visible) {
        o.userData.filmHid = 1;
        o.visible = false;
      }
    });
  /* Shadows are drawn again every other frame. Almost everything that casts one stands still, people and traffic
     move slowly, and the shadow pass is about two fifths of the work in a frame (measured on a grown campus). While
     the light is changing, and in film mode, they are drawn every frame. */
  W.r.shadowMap.needsUpdate = !!(W.blending || FILM.cam) || (W.shadowTurn = !W.shadowTurn);
  if (W.cp) W.cp.render();
  else W.r.render(W.sc, W.cam);
}

/* ---------- drawing ---------- */
/* The small picture of a building in lists and sheets. It is drawn from the same parts as the 3D model
   (lib/client/building-icon.ts), so the icon in the list looks like the building in the city. */
function sprite(t: any, l: any) {
  let art = '';
  if (l > 0)
    try {
      const [a0, dk0] = B[t].col,
        wall = CTHF(vcity()).wall,
        bi: any = t === 'hq' ? E.brandInfo(S) : null;
      art = buildingIcon({
        t,
        lvl: l,
        a: mix(a0, wall, t === 'hq' || t === 'sales' ? 0.38 : 0.2),
        dk: mix(dk0, wall, 0.18),
        arch: ARC(),
        sector: S.sector,
        goods: !!goods(),
        brand: bi ? bi.color : undefined,
        sign: SGN,
        stall: (STALL as any)[CC()] || 'CAFE',
      });
    } catch (e) {
      art = '';
    }
  return `<svg viewBox="0 0 100 100" aria-hidden="true"><ellipse cx="50" cy="91" rx="38" ry="7" fill="#000" opacity=".22"/>${
    art ||
    (l === 0
      ? '<path d="M20 80h60M26 80V50M74 80V50M20 56h60" stroke="#c98a3e" stroke-width="4" fill="none"/>'
      : `<path d="M62 44L80 36V72L62 80Z" fill="${B[t].col[1]}"/><rect x="18" y="44" width="44" height="36" rx="2" fill="${B[t].col[0]}"/><path d="M18 44L36 36H80L62 44Z" fill="${B[t].col[0]}"/>`)
  }</svg>`;
}

/* ---------- sound ---------- */
const SND: any = { on: true, ctx: null };
try {
  SND.on = localStorage.getItem('pinkslip-sound') !== 'off';
} catch (e) {}
const MUS = { on: false };
try {
  MUS.on = localStorage.getItem('runway-music') === 'on';
} catch (e) {}
const MUSIC = music(
  () => (SND.ctx = SND.ctx || new (window.AudioContext || window.webkitAudioContext)()),
  () => {
    const h = S?.hist || [],
      a = h[h.length - 4] || 0;
    let runway = 99;
    try {
      runway = E.runwayM();
    } catch {}
    return mood({ runway, cash: S?.cash || 0, growth: a > 0 ? Math.pow(h[h.length - 1] / a, 1 / 3) - 1 : 0 });
  },
  () => MUS.on && !!S,
);
/* Notes that can sound together, for a milestone (milestone-score.ts). */
function playNotes(notes: Note[]) {
  if (!SND.on) return;
  try {
    SND.ctx = SND.ctx || new (window.AudioContext || window.webkitAudioContext)();
    const c: any = SND.ctx;
    let t = c.currentTime + 0.02;
    for (const [pitches, d] of notes) {
      for (const f of pitches) {
        const o = c.createOscillator(),
          g = c.createGain();
        o.type = 'triangle';
        o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.12 / Math.sqrt(pitches.length), t + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, t + d * 1.25);
        o.connect(g);
        g.connect(c.destination);
        o.start(t);
        o.stop(t + d * 1.25 + 0.02);
      }
      t += d * 0.9;
    }
  } catch (e) {}
}
function snd(kind: any) {
  if (!SND.on) return;
  try {
    SND.ctx = SND.ctx || new (window.AudioContext || window.webkitAudioContext)();
    const c: any = SND.ctx,
      seq =
        {
          openingBell: [
            [1047, 0.16],
            [1568, 0.32],
            [2093, 0.52],
          ],
          wired: [
            [392, 0.09],
            [587, 0.12],
            [784, 0.28],
          ],
          handover: [
            [523, 0.15],
            [659, 0.16],
            [587, 0.32],
          ],
          lightsOut: [
            [294, 0.18],
            [220, 0.22],
            [147, 0.48],
          ],
          click: [[660, 0.04]],
          coin: [
            [988, 0.07],
            [1319, 0.12],
          ],
          build: [
            [523, 0.08],
            [659, 0.08],
            [784, 0.14],
          ],
          /* work paid for and begun (a building or an upgrade): two low notes, answered an octave up by "build" when it is done */
          start: [
            [262, 0.07],
            [392, 0.13],
          ],
          bad: [
            [220, 0.16],
            [165, 0.22],
          ],
          raid: [
            [330, 0.12],
            [247, 0.12],
            [330, 0.12],
            [247, 0.2],
          ],
          win: [
            [523, 0.1],
            [659, 0.1],
            [784, 0.1],
            [1047, 0.3],
          ],
          ok: [
            [784, 0.08],
            [1047, 0.12],
          ],
        }[kind as 'click'] || [];
    let t = c.currentTime;
    seq.forEach(([f, d]: any) => {
      const o = c.createOscillator(),
        g = c.createGain();
      o.type = kind === 'raid' || kind === 'bad' ? 'sawtooth' : 'triangle';
      o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(kind === 'click' ? 0.05 : 0.12, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g);
      g.connect(c.destination);
      o.start(t);
      o.stop(t + d + 0.02);
      t += d * 0.9;
    });
  } catch (e) {}
}

function fxChips(fx: any, side?: any) {
  fx = fx || {};
  /* whose morale it was, once the founder's energy is a number of its own */
  const own = En.whose(fx, E.energyInfo());
  if (own) {
    fx = { ...fx, morale: undefined, you: undefined };
    side = [...own, ...(side || [])];
  }
  const L: any = {
    cash: (v: any) => (v > 0 ? '+' : '') + money(v),
    users: (v: any) => sgn(fmt(v)) + ' ' + U(),
    usersPct: (v: any) => sgn(v) + '% ' + U(),
    cashPct: (v: any) => sgn(v) + '% cash',
    hype: (v: any) => sgn(v) + ' hype',
    morale: (v: any) => sgn(v) + ' morale',
    team: (v: any) => '+' + v + ' teammate',
    own: (v: any) => v + '% ownership',
    llp: () => 'Registered as LLP',
    layoff: (v: any) => `${v === 1 ? 10 : v}% of staff let go`,
    sale: (v: any) => {
      const P = E.prodInfo();
      return `${fmt(v)} ${v === 1 ? P.u : P.us} sold: +${money(v * P.price)}`;
    },
    fund: (v: any) => `+${money(v)} put in`,
    budgetPct: (v: any) => `Marketing budget ${sgn(v)}%`,
    salPct: (v: any) => `Salaries ${sgn(v)}% for 6 months`,
    opsPct: (v: any) => `Running costs ${sgn(v)}%`,
  };
  return (
    '<div class="fx">' +
    Object.keys(fx)
      .filter((k) => L[k] && fx[k] !== undefined)
      .map(
        (k) =>
          `<span class="${(fx[k] < 0 && !/Pct$/.test(k)) || k === 'layoff' || (k === 'usersPct' && fx[k] < 0) ? 'neg' : ''}">${L[k](fx[k])}</span>`,
      )
      .join('') +
    (side || []).map(([t, neg]: any) => `<span class="${neg ? 'neg' : 'pos'}">${esc(t)}</span>`).join('') +
    '</div>'
  );
}

/* --- Where the company stands for a founder thinking of stepping down ---
   Facts only: quarters reported, the share against its target, the profit record. It used to open by saying whether
   retiring now would win the game, and list what to do about it. Whether to step down is the founder's to judge. */
function retirementNote() {
  const price = (n: number) => esc(countryInfo(S).sym) + n.toFixed(2);
  /* full sentences: this read "…without a win. · Q1 · ₹15.68 vs ₹33.87 target Report 3 more quarters." */
  const target = S.sme
    ? ` The share is at ${price(S.px || 0)}; it listed with a target of ${price(S.smeTarget ?? S.ipoPx ?? 0)}.`
    : '';
  return `<p class="muted">${esc(S.listed ? E.listedFacts() : E.handoverFacts())}${target}</p>`;
}
function pxChart() {
  const h = (S.pxHist || []).slice(-60);
  if (h.length < 2) return '';
  const W2 = 300,
    H2 = 60,
    mx = Math.max(...h),
    mn = Math.min(...h),
    rg = Math.max(1e-6, mx - mn),
    pts = h
      .map(
        (v: any, i: any) =>
          `${((i / (h.length - 1)) * W2).toFixed(1)},${(H2 - 4 - ((v - mn) / rg) * (H2 - 10)).toFixed(1)}`,
      )
      .join(' '),
    up = h[h.length - 1] >= h[0];
  return `<svg class="spark" viewBox="0 0 ${W2} ${H2}" preserveAspectRatio="none" role="img" aria-label="Share price trend"><polyline points="${pts}" fill="none" stroke="${up ? '#2e9e5b' : '#e8504a'}" stroke-width="3" vector-effect="non-scaling-stroke" stroke-linejoin="round"/></svg>`;
}
function spark() {
  const h = (S.hist || []).slice(-24).map((v: any) => v * 12);
  if (h.length < 2) return '<div class="fc-empty">Your growth chart starts after month one.</div>';
  const W2 = 300,
    H2 = 64,
    lo = Math.min(...h),
    hi = Math.max(...h),
    rg = hi - lo || Math.max(1, hi * 0.1),
    y = (v: any) => H2 - 6 - ((v - lo) / rg) * (H2 - 14),
    x = (i: any) => (i / (h.length - 1)) * W2,
    pts = h.map((v: any, i: any) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');

  return `<div class="spark-box"><div class="spark-h"><span class="muted">ARR, last ${h.length} months</span><b>${money(h[h.length - 1])}</b></div><svg class="spark" viewBox="0 0 ${W2} ${H2}" preserveAspectRatio="none" role="img" aria-label="ARR over the last ${h.length} months"><polygon points="0,${H2} ${pts} ${W2},${H2}" class="fc-area"/><polyline points="${pts}" class="fc-line"/></svg></div>
 <div class="stat2"><div><span class="muted">MoM growth</span><b>${pctS(mom())}</b></div><div><span class="muted">YoY growth</span><b>${growS(yoy())}</b></div></div>`;
}

function hofHTML() {
  const l = HOF || [];
  if (!l.length) return `<h3>Hall of fame</h3><p class="muted">No finished runs yet. Yours could be the first.</p>`;
  return `<h3>Hall of fame</h3><table class="hof"><thead><tr><th>Founder</th><th>Result</th><th class="num">Stake value</th><th class="num">Peak ARR</th></tr></thead><tbody>${l
    .slice(0, 10)
    .map(
      (r: any) =>
        `<tr><td><b>${esc(str(r.display_name, 24))}</b><br><span class="muted">${esc(str(r.company, 24))} · ${esc(str(r.city, 20))}</span></td><td>${esc((ENDN as any)[r.ending] || '')}</td><td class="num">${money(+r.worth || 0)}</td><td class="num">${money(+r.peak_arr || 0)}</td></tr>`,
    )
    .join('')}</tbody></table>`;
}
function badgesHTML(own: any) {
  const all = new Set(S.ach || []);
  return `<div class="badges">${ACH.map((a) => {
    const got = own ? (S.ach || []).includes(a.id) : all.has(a.id);
    return `<div class="badge ${got ? 'got' : ''}"><b>${esc(a.n)}</b><span>${esc(a.d)}</span></div>`;
  }).join('')}</div>`;
}

/* ---------- cities ---------- */
function cityInfoHTML(c: any) {
  const p = CITYP[c] || {},
    pc = (v: any) => (v >= 1 ? '+' : '−') + Math.round(Math.abs(v - 1) * 100) + '%',
    af = Object.entries(p.aff || {}).map(
      ([k, v]: any) => `${(SECTORS.find((x) => x.id === k) || {}).name} +${Math.round(v * 100)}% growth`,
    );
  return `<b class="lil" style="font-size:18px">${esc(c)}${p.st ? ', ' + esc(p.st) : ''}</b><p>${esc(p.note || '')}</p><div class="fx">${p.sal ? `<span class="${p.sal > 1 ? 'neg' : ''}">Salaries ${pc(p.sal)}</span><span class="${p.ops > 1 ? 'neg' : ''}">Rent and operations ${pc(p.ops)}</span><span class="${p.arpu < 1 ? 'neg' : ''}">Customer spend ${pc(p.arpu)}</span>${p.pitch ? `<span>Investor access +${p.pitch}</span>` : ''}` : ''}${p.lang && p.lang !== 'English' ? `<span>Language: ${esc(p.lang)}</span>` : ''}${countryInfo(S).id === 'in' ? `<span>Professional tax: ${p.pt ? 'yes' : 'no'}</span>` : ''}${af.map((a) => `<span>${esc(a)}</span>`).join('')}</div>${p.prog ? `<p class="muted">State support: ${esc(p.prog)}</p>` : ''}`;
}
/* ---------- finances ---------- */
const lastRec = () => S.fin.months[S.fin.months.length - 1];
const nm = (v: any) => `<span class="${v < 0 ? 'neg' : ''}">${money(v)}</span>`;
function liveRec() {
  const c = S.fin.cur,
    o = Math.round(S.cash - c.start - c.raised - (c.rev - c.sal - c.ops)),
    rev = Math.round(c.rev),
    sal = Math.round(c.sal),
    ops = Math.round(c.ops);
  return {
    m: today() + ' so far',
    rev,
    sal,
    ops,
    other: o,
    ebitda: rev - sal - ops,
    pbt: rev - sal - ops + o,
    tax: 0,
    net: rev - sal - ops + o,
  };
}
function cashFlowHTML(r: any) {
  if (!r || r.start == null) return '';
  const L = [
    ['Cash at the start', r.start, 1],
    ['Revenue', r.rev],
    ['Salaries', -r.sal],
    ['Running costs', -r.ops],
    ['Buildings and land bought', -(r.capex || 0)],
    ['Customers yet to pay, stock and overdue bills', r.bs || 0],
    ['One-offs', (r.other || 0) + (r.capex || 0) - (r.bs || 0)],
    ['Income tax', -(r.tax || 0)],
    ['Funding raised or borrowed', r.fund || 0],
    ['Loan repayments', -(r.debt || 0)],
    ['Cash at the end', r.end, 2],
  ].filter(([, v, b]) => b || v);
  const chk = r.start + r.rev - r.sal - r.ops + (r.other || 0) - (r.tax || 0) + (r.fund || 0) - (r.debt || 0);
  return `<table class="pl"><caption>Where the cash went in ${esc(r.m)}</caption><tbody>${L.map(([k, v, b]) => `<tr class="${b === 2 ? 'tot' : b ? 'sub' : ''}"><td>${k}</td><td class="num">${nm(v)}</td></tr>`).join('')}</tbody></table>${Math.abs(chk - r.end) > Math.max(1000, Math.abs(r.end) * 0.001) ? '<p class="muted small">Some cash moved after the month closed.</p>' : ''}`;
}
function plTable(r: any) {
  const rows = [
    ['Revenue', r.rev],
    ['Salaries', -r.sal],
    ['Operations (rent, servers, delivery, tools)', -r.ops],
    ['Operating profit (EBITDA)', r.ebitda, 1],
    ['One-off items (events, hiring, filings, fines)', r.oneoff != null ? r.oneoff : r.other],
    ...(r.dep ? [['Depreciation (buildings and land, spread over 5 years)', -r.dep]] : []),
    ['Profit before tax', r.pbt, 1],
    ['Income tax', -r.tax],
    ['Net profit', r.net, 2],
  ];
  return `<table class="pl"><caption>${esc(r.m)}</caption><tbody>${rows.map(([k, v, b]) => `<tr class="${b === 2 ? 'tot' : b ? 'sub' : ''}"><td>${k}</td><td class="num">${nm(v)}</td></tr>`).join('')}</tbody></table>`;
}
function finMini() {
  const r = lastRec();
  if (!r) return '';
  return `<div class="finmini"><div><span class="muted">${esc(r.m)} revenue</span><b>${money(r.rev)}</b></div><div><span class="muted">Net profit</span><b class="${r.net < 0 ? 'neg' : ''}">${money(r.net)}</b></div><button class="btn alt sm" data-act="fin">Finances</button></div>`;
}
function finHTML() {
  const f = S.fin,
    ms = f.months.slice(-12).reverse(),
    r = S.phase === 'hq' ? liveRec() : lastRec(),
    last = lastRec(),
    [gr, gn] = (GSTR as any)[S.sector] || [18, ''],
    burn = last && last.net < 0 ? -last.net : 0,
    run = fnRunway().t,
    fys = Object.keys(f.fys).sort().reverse(),
    curFy = fyOf(S.mi),
    fyc = f.fys[curFy] || { rev: 0, pbt: 0, gst: 0 },
    inputCr = Math.round((fyc.gst || 0) * 0.35);
  return `<h2>Finances</h2><p class="muted">${esc(S.co)} · founded ${esc(dstr(0))}${countryInfo(S).id === 'in' ? " · India's financial year runs April to March." : ''}</p>
 <div class="stat2"><div><span class="muted">Cash in bank</span><b>${money(S.cash)}</b></div><div><span class="muted">${burn ? 'Monthly burn' : 'Last month'}</span><b class="${burn ? 'neg' : ''}">${burn ? money(burn) : last ? money(last.net) + ' profit' : '—'}</b></div>
  <div><span class="muted">Runway</span><b>${esc(run)}</b></div><div><span class="muted">Losses carried forward</span><b>${money(f.loss)}</b></div></div>
 ${r ? plTable(r) : '<p>Your first month is still running. The P&amp;L appears after month one.</p>'}${cashFlowHTML(last)}
 ${ms.length ? `<h3 style="margin-top:14px">Last ${ms.length} months</h3><div class="scroll"><table class="pl wide books mtab"><thead><tr><th>Month</th><th class="num" title="Units sold that month. Units × price = revenue">${esc((E.prodInfo().us || 'units').replace(/^./, (c) => c.toUpperCase()))} sold</th><th class="num">Revenue</th><th class="num">Running costs</th><th class="num" title="Events, hiring fees, filings and fines, plus depreciation of buildings and land. Buying a building is spread over 5 years, not counted all at once.">One-offs</th><th class="num">Tax</th><th class="num">Net profit</th><th class="num">Margin</th><th class="num" title="Money raised or borrowed, minus loan repayments. Not profit.">Funding</th><th class="num">Cash at end</th></tr></thead><tbody>${ms.map((x: any) => `<tr><td>${esc(x.m)}</td><td class="num">${x.units != null ? fmt(x.units) : '—'}</td><td class="num">${money(x.rev)}</td><td class="num">${money(x.sal + x.ops)}</td><td class="num">${(x.oneoff != null ? x.oneoff - (x.dep || 0) : x.other) ? nm(x.oneoff != null ? x.oneoff - (x.dep || 0) : x.other) : '—'}</td><td class="num">${x.tax ? money(x.tax) : '—'}</td><td class="num">${nm(x.net)}</td><td class="num">${x.rev > 0 ? Math.round((x.net / x.rev) * 100) + '%' : '—'}</td><td class="num">${(x.fund || 0) - (x.debt || 0) ? nm((x.fund || 0) - (x.debt || 0)) : '—'}</td><td class="num">${x.end != null ? money(x.end) : '—'}</td></tr>`).join('')}</tbody></table></div><p class="muted small">Net profit is revenue minus running costs, one-offs, depreciation and tax. Buildings and land are assets: their cost is spread over 5 years in profit, but the cash leaves when you buy them. Funding is money raised or borrowed, minus loan repayments. It adds to cash but is not profit.</p>` : ''}
 ${
   fys.length
     ? `<h3 style="margin-top:14px">By financial year</h3><div class="scroll"><table class="pl wide books fytab"><thead><tr><th>Year</th><th class="num">Revenue</th><th class="num">Profit before tax</th><th class="num">Income tax</th><th class="num">GST collected</th></tr></thead><tbody>${fys
         .map((k) => {
           const y = f.fys[k];
           return `<tr><td>${k}${y.closed ? '' : ' <span class="muted">(so far)</span>'}</td><td class="num">${money(y.rev)}</td><td class="num">${nm(y.pbt)}</td><td class="num">${y.closed ? money(y.tax) : '—'}</td><td class="num">${money(y.gst)}</td></tr>`;
         })
         .join('')}</tbody></table></div>`
     : ''
 }
 <h3 style="margin-top:14px">How tax works here</h3>
 <dl class="reg"><dt>GST: ${gr}% on your sales</dt><dd>${esc(gn)} You add GST to customer bills and pay it to the government in your GST returns, minus the input tax credit on GST you paid to suppliers. It passes through you, so it is not your revenue. This ${esc(curFy)}: about ${money(fyc.gst || 0)} collected; if roughly ${money(inputCr)} comes back as input credit, about ${money((fyc.gst || 0) - inputCr)} goes to the government.</dd>
 <dt>Income tax: about 25.17% of profit</dt><dd>Most companies choose the 22% regime: section 200 of the Income-tax Act, 2025, which replaced section 115BAA from 1 April 2026. Add the 10% surcharge and 4% cess, and the effective rate is about 25.17%. The game charges it when each financial year closes in March, after setting off losses carried forward from earlier years. In real life companies also pay advance tax in instalments during the year.</dd>
 <dt>Startup tax holiday</dt><dd>A DPIIT-recognised startup with an Inter-Ministerial Board certificate can claim the Section 80-IAC deduction: 100% of profits for 3 consecutive years out of its first 10. That deduction isn't available under the 22% regime, so founders compare the two with their CA.</dd></dl>
 <p class="muted">Simplified for the game: rates as of November 2026 apply to every year you play, and GST is shown as pass-through. Check with a CA before relying on any figure.</p>
 <button class="btn alt" data-act="close">Close</button>`;
}
/* ---------- page ---------- */
const LTC = new Map();
let LTK = '';
function LH(h: any) {
  if (!h || !S) return h;
  const inI = countryInfo(S).id === 'in',
    ck = (S.country || 'in') + '|' + (S.cast ? S.cast.priya + S.cast.vikram : '');
  if (ck !== LTK) {
    LTC.clear();
    LTK = ck;
  }
  let r = LTC.get(h);
  if (r != null) return r;
  r = h
    .split(/(<!--nolt-->[\s\S]*?<!--\/nolt-->)/)
    .map((x: any) => (x.startsWith('<!--nolt-->') ? x : castText(inI ? x : LT(x))))
    .join('');
  if (LTC.size > 200) LTC.clear();
  LTC.set(h, r);
  return r;
}
/* a missing value must never reach the screen as the word "undefined" or "NaN": text between tags only */
const noUndef = (h: any) =>
  typeof h === 'string' && /undefined|NaN/.test(h)
    ? h.replace(/>([^<]*)</g, (m, t) => '>' + t.replace(/\s*\bundefined\b/g, '').replace(/\bNaN\b/g, '–') + '<')
    : h;
function setHTML(el: any, h: any) {
  h = noUndef(LH(h));
  {
    const ci = S ? countryInfo(S) : null,
      tt = S && S.co && S.phase !== 'intro' ? `${S.co} · Runway` : 'Runway';
    if (tt && document.title !== tt) document.title = tt;
  }
  if (!el || el._h === h) return;
  const keep: any = {};
  el.querySelectorAll('input[id],select[id]').forEach((i: any) => (keep[i.id] = i.value));
  const expanded = el.id === 'side' && el.querySelector('details.hq-report[open]');
  const custom = el.querySelector('details.custom-move[open]')?.dataset.card,
    customShut = el.querySelector('details.custom-move:not([open])')?.dataset.card;
  const lessons = new Set(Array.from(el.querySelectorAll('details[data-lesson][open]'), (d: any) => d.dataset.lesson));
  // A live payroll or desk update must not collapse an office or swallow a tap.
  const team = el.id === 'sheet' && el.dataset.room === 'team' && el.querySelector('.cteams');
  if (team && el.querySelector('.cteams :active')) return;
  const offices = new Set<string>();
  const top = el.scrollTop;
  const active =
    document.activeElement instanceof HTMLElement && team && el.contains(document.activeElement)
      ? document.activeElement
      : null;
  const focused = active?.closest<HTMLElement>('details[data-office]')?.dataset.office;
  if (team) el.querySelectorAll('details[data-office][open]').forEach((d: any) => offices.add(d.dataset.office));
  // Live updates redraw this panel every few seconds. Remember every section the player opened or closed,
  // keyed by its heading (numbers removed, since they tick), and put it back after the redraw.
  const detKey = (d: any, seen: Map<string, number>) => {
    const s = (d.querySelector(':scope>summary')?.textContent || '')
        .replace(/[\d.,₹$£%+−-]+/g, '#')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 80),
      n = seen.get(s) || 0;
    seen.set(s, n + 1);
    return s + '|' + n;
  };
  const detState = new Map<string, boolean>();
  {
    const seen = new Map<string, number>();
    el.querySelectorAll('details').forEach((d: any) => detState.set(detKey(d, seen), d.open));
  }
  el.innerHTML = h;
  if (detState.size) {
    const seen = new Map<string, number>();
    el.querySelectorAll('details').forEach((d: any) => {
      const k = detKey(d, seen);
      if (detState.has(k)) d.open = detState.get(k);
    });
  }
  if (team) {
    el.querySelectorAll('details[data-office]').forEach((d: HTMLDetailsElement) => {
      d.open = offices.has(d.dataset.office || '');
      if (d.dataset.office !== focused) return;
      const target =
        active instanceof HTMLButtonElement
          ? Array.from(d.querySelectorAll('button')).find(
              (b) => b.dataset.act === active.dataset.act && b.dataset.v === active.dataset.v && !b.disabled,
            )
          : null;
      const control = target || d.querySelector('summary');
      control?.focus({ preventScroll: true });
    });
    el.scrollTop = top;
  }
  if (lessons.size)
    el.querySelectorAll('details[data-lesson]').forEach((d: any) => {
      if (lessons.has(d.dataset.lesson)) d.open = true;
    });
  if (expanded) el.querySelector('details.hq-report')?.setAttribute('open', '');
  const drawer = el.querySelector('details.custom-move');
  if (drawer && custom && drawer.dataset.card === custom) drawer.open = true;
  /* it starts open for a new founder: one they folded away stays folded on this card */ if (
    drawer &&
    customShut &&
    drawer.dataset.card === customShut
  )
    drawer.open = false;
  el._h = h;
  if (el.id === 'sheet' || el.id === 'below') {
    fit(el);
    /* the room under the top bar is only known after the stage is laid out */
    if (el.querySelector('.decide')) requestAnimationFrame(() => requestAnimationFrame(() => fit(el)));
  }
  if (el.id === 'side' || el.id === 'below' || el.id === 'sheet' || el.id === 'sh') linkify(el);
  for (const id in keep) {
    const i = el.querySelector('#' + id);
    if (i && keep[id] && i.value !== keep[id]) {
      i.value = keep[id];
      if (id.startsWith('lv-')) {
        const amount = i.parentNode.querySelector('label b');
        if (amount) amount.textContent = id === 'lv-budget' ? money(+i.value) : i.value + '%';
        if (id === 'lv-budget') el.querySelector('#budget-impact').textContent = planPreview(+i.value);
      }
    }
  }
}
const chip = (k: any, v: any, cls = '') =>
  `<span class="chip ${cls}"><small>${k}</small><span class="v">${v}</span></span>`;
const GLK: any = {
  Cash: 'cash',
  ARR: 'arr',
  MoM: 'mom',
  Users: 'users',
  Customers: 'users',
  'Net profit': 'netprofit',
  'Cash flow': 'cashflow',
};
const SVGI: any = {
  '📬': '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
  '⚙️': '<path d="M4 21V9l8-5 8 5v12"/><path d="M9 21v-6h6v6M8 11h.01M12 11h.01M16 11h.01"/>',
  '🗂': '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M8 9h8M8 13h8M8 17h5"/>',
  '⏳': '<path d="M7 3h10M7 21h10M8 3c0 5 8 5 8 9s-8 4-8 9M16 3c0 5-8 5-8 9"/>',
  '🧭': '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>',
  '💰': '<rect x="3" y="6" width="18" height="13" rx="2.5"/><path d="M3 10.5h18M16 15h2"/>',
  '📈': '<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
  '🚀': '<path d="M7 17L17 7M9 7h8v8"/>',
  '🛒': '<circle cx="9" cy="20" r="1.4"/><circle cx="18" cy="20" r="1.4"/><path d="M3 4h2.2l2.3 11h11l2-8H6.3"/>',
  '👥': '<circle cx="9" cy="8" r="3.2"/><path d="M3 20a6 6 0 0112 0"/><path d="M16 4.8a3.2 3.2 0 010 6.4M21 20a6 6 0 00-3.5-5.4"/>',
  '⚡': '<path d="M13 2L4 14h6l-1 8 9-12h-6z"/>',
  '❤️': '<path d="M12 20s-7.5-4.6-9.3-9.4A4.6 4.6 0 0112 7.3a4.6 4.6 0 019.3 3.3C19.5 15.4 12 20 12 20z"/>',
  '🔥': '<path d="M12 3c1 3 5 5 5 10a5 5 0 01-10 0c0-2.2 1.1-3.8 2.3-4.8.1 1.9 1 3 2.2 3.3C11 8.8 10.8 6 12 3z"/>',
  '🧾': '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>',
  '📅': '<rect x="3" y="5" width="18" height="16" rx="2.5"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  '⭐': '<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.8l-5.2 2.8 1-5.8-4.3-4.1 5.9-.8z"/>',
  '🃏': '<rect x="4" y="6" width="11" height="15" rx="2"/><path d="M9 3h9a2 2 0 012 2v12"/>',
  '📘': '<path d="M5 4h9a4 4 0 014 4v12H9a4 4 0 01-4-4z"/><path d="M5 16a4 4 0 014-4h9"/>',
  '📊': '<path d="M5 20V11M11 20V4M17 20v-6M3 20h18"/>',
  '📖': '<path d="M2.5 5h6.5a3 3 0 013 3v12a2 2 0 00-2-2h-7.5zM21.5 5H15a3 3 0 00-3 3v12a2 2 0 012-2h7.5z"/>',
  '🏅': '<circle cx="12" cy="15" r="5"/><path d="M8.5 3l2.5 7M15.5 3L13 10"/>',
  '🏢': '<rect x="4" y="3" width="11" height="18" rx="1.5"/><path d="M15 9h5v12h-5M8 7h3M8 11h3M8 15h3"/>',
  '🌍': '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.8 3 2.8 15 0 18M12 3c-2.8 3-2.8 15 0 18"/>',
  '🎯': '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.2"/>',
  '💎': '<path d="M6 4h12l3 5-9 11L3 9z"/><path d="M3 9h18M9 4l3 16 3-16"/>',
  '🤖': '<rect x="4" y="8" width="16" height="12" rx="3"/><path d="M12 4v4M9 13h.01M15 13h.01M9.5 17h5"/>',
  '👤': '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0116 0"/>',
  '🔊': '<path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M17 9a4 4 0 010 6M19.5 6.5a8 8 0 010 11"/>',
  '🔇': '<path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M17 9l5 6M22 9l-5 6"/>',
  '⋯': '<circle cx="5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="12" r="1.4"/>',
  '🌗': '<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5a8.5 8.5 0 010 17z" fill="currentColor"/>',
  '🏠': '<path d="M4 11l8-7 8 7M6 9.5V20h12V9.5M10 20v-6h4v6"/>',
  '🗺️': '<path d="M3 6l6-2.5 6 2.5 6-2.5V18l-6 2.5L9 18l-6 2.5zM9 3.5V18M15 6v14.5"/>',
  '🏙️': '<path d="M3 20h18M5 20V9h5v11M10 20V4h6v16M16 20v-9h4v9M12.5 7.5h1M12.5 11h1M12.5 14.5h1"/>',
  '🌧️': '<path d="M7 15a4 4 0 01-.4-8A5.5 5.5 0 0117 8.2 3.5 3.5 0 0117 15zM8 18l-1 2.5M12.5 18l-1 2.5M17 18l-1 2.5"/>',
  '🏆': '<path d="M7 4h10v5a5 5 0 01-10 0zM7 6H3.5a3.5 3.5 0 003.7 4M17 6h3.5a3.5 3.5 0 01-3.7 4M12 14v4M8 20.5h8"/>',
  '🌤️': '<circle cx="9" cy="9" r="3.5"/><path d="M9 2.5v1.2M2.5 9h1.2M4.4 4.4l.9.9M13.6 4.4l-.9.9M10 19.5a3 3 0 01.2-6 4.3 4.3 0 018 1 2.6 2.6 0 01-.4 5z"/>',
  '⛈️': '<path d="M7 14a4 4 0 01-.4-8A5.5 5.5 0 0117 7.2 3.5 3.5 0 0117 14M12.5 11l-3 5h4l-2.5 5"/>',
  '🔄': '<path d="M4 12a8 8 0 0114-5.3L20 9M20 4v5h-5"/><path d="M20 12a8 8 0 01-14 5.3L4 15M4 20v-5h5"/>',
};
const svgI = (e: any) =>
  SVGI[e]
    ? `<svg class="si" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${SVGI[e]}</svg>`
    : e;
/* growth over a year: a percentage while that means something, a multiple once it is ten times or more (+9,691% reads as noise; 98× does not) */
const growS = (v: any) => (v != null && Number.isFinite(v) && v >= 9 ? `${fmt(Math.round(v + 1))}×` : pctS(v));
const res = (ic: any, k: any, v: any, cls = '') =>
  `<span class="chip res ${cls}" data-key="${esc(k)}" title="${k}${GLK[k] ? ': tap to learn what this means' : ''}" ${GLK[k] ? `data-gl="${GLK[k]}" tabindex="0" role="button"` : ''}><i class="ic" aria-hidden="true">${svgI(ic)}</i><span class="lbl"><small>${k}</small><span class="v" data-k="${k}">${v}</span></span></span>`;
/* The desktop stats row never scrolls. When it is too narrow for every chip, data-fit goes up one step at a time and the stylesheet
   hides the least important chip for each step (Founder level first, the date last). A new window width starts again from all chips. */
let FITW = 0;
function fitBar(bar: any) {
  const r = bar && bar.querySelector('.resrow');
  if (!r || typeof window === 'undefined') return;
  if (PHONE()) {
    if (r.dataset.fit != null) delete r.dataset.fit;
    FITW = 0;
    return;
  }
  const w = window.innerWidth;
  if (w !== FITW || r.dataset.fit == null) {
    FITW = w;
    r.dataset.fit = '0';
  }
  let n = +(r.dataset.fit || 0);
  /* a few pixels spare, so a number counting up does not push the last chip out */ while (
    n < 8 &&
    r.scrollWidth > r.clientWidth - 6
  ) {
    n++;
    r.dataset.fit = String(n);
  }
}
const meterRes = (ic: any, k: any, v: any) =>
  `<span class="chip res" data-key="${k}" title="${k} ${Math.round(v)}%"><i class="ic" aria-hidden="true">${svgI(ic)}</i><span class="lbl"><small>${k}</small><span class="meter ${v < 30 ? 'low' : ''}"><i style="width:${Math.round(v)}%"></i></span></span></span>`;
const energyStrip = () => {
  const e = E.energyInfo();
  return e ? En.strip(e) : '';
};
/** One bar in the garage, two on the campus; one called Morale while the switch is off. */
const moraleMeters = () => {
  const e = E.energyInfo();
  return !e
    ? meterRes('❤️', 'Morale', S.morale)
    : meterRes('⚡', En.YOU, e.you) + (e.two ? meterRes('❤️', En.TEAM, e.team) : '');
};
/* Big changes in cash count up or down with a short flash, so a payment or a round feels like it landed.
   Small ticks (money coming in second by second) just update. */
/* Rolling numbers: when a top-bar number changes, only the digits that changed roll to their new value, upward when it
   grows and downward when it falls, with a little spring at the end. Same-width digits keep everything still around them. */
const RPREV: any = {},
  RAT: any = {};
function rollNums(bar: any) {
  /* on the campus the bar is rebuilt every second as the clock runs, so an animation would start and be cut off again and again: numbers simply change there. They roll only in the month-by-month phase. */ if (
    !S ||
    S.phase !== 'garage'
  ) {
    bar.querySelectorAll('.v[data-k]').forEach((el: any) => {
      RPREV[el.dataset.k] = el.textContent || '';
    });
    return;
  }
  bar.querySelectorAll('.v[data-k]').forEach((el: any) => {
    if (el.children.length) return;
    const k = el.dataset.k,
      txt = el.textContent || '',
      prev = RPREV[k];
    if (prev == null) {
      RPREV[k] = txt;
      return;
    }
    if (prev === txt) return;
    /* on the campus the clock moves cash and customers every second: only a real move (2% or more, or a change of unit) rolls, and at most once every few seconds per number */
    const P = (t: any) => {
        const m = String(t).match(/(-?[\d,]*\.?\d+)\s*([A-Za-z%]*)/);
        return m ? { v: parseFloat(m[1].replace(/,/g, '')), u: m[2] || '' } : null;
      },
      a = P(prev),
      b = P(txt),
      up = !a || !b ? true : b.v >= a.v;
    if (a && b && a.u === b.u && Math.abs(b.v - a.v) < Math.max(Math.abs(a.v) * 0.02, 1e-9)) return;
    const nowT = performance.now();
    if (nowT - (RAT[k] || 0) < 4000) {
      RPREV[k] = txt;
      return;
    }
    RAT[k] = nowT;
    RPREV[k] = txt;
    const chip = el.closest('.chip');
    if (chip) {
      chip.classList.remove('bump-up', 'bump-down');
      void chip.offsetWidth;
      chip.classList.add(up ? 'bump-up' : 'bump-down');
    }
    if (RM) return;
    const n = [...txt],
      o = [...prev];
    let pre = 0;
    while (pre < n.length && pre < o.length && n[pre] === o[pre]) pre++;
    let suf = 0;
    while (suf < n.length - pre && suf < o.length - pre && n[n.length - 1 - suf] === o[o.length - 1 - suf]) suf++;
    const sp = (c: any) => `<span aria-hidden="true">${esc(c)}</span>`,
      mid = n.slice(pre, n.length - suf),
      om = o.slice(pre, o.length - suf);
    el.setAttribute('aria-label', txt);
    el.innerHTML =
      n.slice(0, pre).map(sp).join('') +
      mid
        .map((c: any, i: any) => {
          const was = om[i] != null && /\d/.test(om[i]) ? om[i] : '';
          if (!/\d/.test(c)) return sp(c);
          return `<span class="od ${up ? 'up' : 'dn'}" aria-hidden="true" style="--d:${i * 40}ms"><b>${up ? `<i>${esc(was)}</i><i>${esc(c)}</i>` : `<i>${esc(c)}</i><i>${esc(was)}</i>`}</b></span>`;
        })
        .join('') +
      n
        .slice(n.length - suf)
        .map(sp)
        .join('');
    setTimeout(() => {
      if (el.isConnected && RPREV[k] === txt && el.querySelector('.od')) {
        el.textContent = txt;
        el.removeAttribute('aria-label');
      }
    }, 1100);
  });
}
let CU: any = {};
function countUp(bar: any) {
  if (RM) return;
  for (const k of ['Cash', 'ARR']) {
    const el = bar.querySelector(`.v[data-k="${k}"]`);
    if (!el) continue;
    const to = k === 'Cash' ? S.cash : arr(),
      c = CU[k];
    if (!c) {
      CU[k] = { v: to };
      continue;
    }
    if (!Number.isFinite(to)) continue;
    const from = c.anim && Number.isFinite(c.shown) ? c.shown : c.v,
      d = to - from;
    if (Math.abs(d) < Math.max(Math.abs(from) * 0.03, k === 'Cash' ? 20000 : 50000)) {
      if (!c.anim) c.v = to;
      continue;
    }
    c.v = to;
    c.anim = 1;
    c.from = from;
    c.shown = from;
    c.t0 = performance.now();
    const chip = el.closest('.chip');
    if (chip) {
      chip.classList.remove('bump-up', 'bump-down');
      void chip.offsetWidth;
      chip.classList.add(d > 0 ? 'bump-up' : 'bump-down');
    }
    const step = (t: any) => {
      const q = Math.min(1, (t - c.t0) / 600),
        e: any = 1 - Math.pow(1 - q, 3);
      c.shown = c.from + (c.v - c.from) * e;
      const el2 = document.querySelector(`#bar .v[data-k="${k}"]`);
      if (el2) el2.textContent = money(Math.round(c.shown));
      if (q < 1) requestAnimationFrame(step);
      else c.anim = 0;
    };
    requestAnimationFrame(step);
  }
}
let fullOpeningStats = false;
function renderBar() {
  const ph = S.phase,
    inGame = ph === 'garage' || ph === 'hq' || ph === 'over';
  let h = '';
  /* middle: stats. This zone scrolls sideways when it does not fit, so it never pushes into the buttons. */
  if (ph === 'garage' || ph === 'hq') {
    const mo = mom(),
      lr = lastRec();
    const rwm = (() => {
      try {
        return E.runwayM();
      } catch (e) {
        return 99;
      }
    })();
    h += `${res('💰', 'Cash', money(S.cash), S.cash < 0 ? 'down' : '')}${(() => {
      /* profitable is not the same as safe: with less cash than one month of costs, one bad month can sink you */ const ri =
        (() => {
          try {
            return E.runwayInfo();
          } catch (e) {
            return { k: 'burn', m: rwm };
          }
        })();
      return ri.k === 'thin'
        ? res('⏳', 'Runway', `<span class="dsk">${THIN_LABEL}</span><span class="mob">${THIN_SHORT}</span>`)
        : ri.k === 'profit'
          ? res('⏳', 'Runway', '<span class="dsk">Profitable</span><span class="mob">In profit</span>', 'up')
          : res('⏳', 'Runway', runwayLabel(ri.m, true), ri.m < 6 ? 'down' : ri.m >= 18 ? 'up' : '');
    })()}${(() => {
      let mi;
      try {
        mi = E.milestoneInfo();
      } catch (e) {}
      /* the next unlock, as what is left to do: "₹92L to go" reads as a goal, "8%" read as a score */ if (!mi)
        return '';
      const v =
        mi.left > 0
          ? `${money(mi.left * 12)} to go`
          : mi.filings
            ? `${mi.filings} filing${mi.filings === 1 ? '' : 's'} to go`
            : mi.hq
              ? `HQ level ${mi.hq}`
              : mi.wait
                ? `in ${mi.wait} month${mi.wait === 1 ? '' : 's'}`
                : 'Ready';
      return mi
        ? `<span class="chip res ms-chip"${v === 'Ready' ? ` data-act="${S.fr ? 'raise' : 'pitch'}" role="button" tabindex="0"` : ''} title="${esc(mi.d)}${mi.left > 0 ? ` You need ${money(mi.left * 12)} more a year in revenue (${money(mi.left)} a month).` : ''}"><i class="ic" aria-hidden="true">${svgI('🎯')}</i><span class="lbl"><small>Next: ${esc(mi.n)}</small><span class="v ms-v">${v}</span><span class="meter"><i style="width:${mi.pct}%"></i></span></span></span>`
        : '';
    })()}${
      S.pledge && !S.pledge.no
        ? (() => {
            const d = E.founderDNA().pledge;
            return d
              ? `<span class="chip res ${d.broke != null ? 'down' : 'up'}" data-act="pledgeWhy" role="button" tabindex="0" title="${esc(d.broke != null ? `Pledge broken: ${d.n}. ${d.why || ''}` : `Pledge: ${d.n}. Holding so far.`)}"><i class="ic" aria-hidden="true">${svgI('🤝')}</i><span class="lbl"><small>Pledge</small><span class="v">${d.broke != null ? 'Broken' : 'Holding'}</span></span></span>`
              : '';
          })()
        : ''
    }${res('📈', 'ARR', money(arr()))}${res('🚀', 'MoM', pctS(mo), mo == null ? '' : mo >= 0 ? 'up' : 'down')}${res(goods() ? '🛒' : '👥', goods() ? 'Customers' : 'Users', fmt(S.users) + (ph === 'hq' ? '<small> / ' + fmt(cap()) + '</small>' : ''))}${moraleMeters()}${meterRes('🔥', 'Hype', S.hype)}${
      lr
        ? (() => {
            /* cash, not accounting profit, is what keeps you alive: buildings, land and loan repayments use cash but are not costs in profit */ const ms =
                S.fin.months,
              pv = ms.length > 1 ? ms[ms.length - 2] : null,
              cf = pv && lr.end != null && pv.end != null ? lr.end - pv.end : null;
            const tip = `Last month: net profit ${money(lr.net)}${cf != null ? `, cash ${cf >= 0 ? 'up' : 'down'} ${money(Math.abs(cf))}` : ''}. Profit is not cash: buying buildings or land, repaying loans and tax are paid in cash but are not counted as costs in profit (buildings are spread over 5 years).`;
            return `<span class="cfwrap" title="${esc(tip)}">${cf != null ? res('🧾', 'Cash flow', (cf >= 0 ? '+' : '−') + money(Math.abs(cf)), cf >= 0 ? 'up' : 'down') : res('🧾', 'Net profit', money(lr.net), lr.net >= 0 ? 'up' : 'down')}</span>`;
          })()
        : ''
    }${res('📅', 'Date', today())}${ME && ME.founder ? res('⭐', 'Founder', 'Lv ' + ME.founder.level) : ''}${aiAvailable && S.aiOn && ME ? res('🃏', 'Wildcards', wcLeft()) : ''}`;
  }
  // Keep the complete dashboard one click away throughout the opening.
  const goal = openingGoal(S);
  if (goal && !fullOpeningStats) {
    h = res('💰', 'Cash', money(S.cash), S.cash < 0 ? 'down' : '') + res('🎯', 'Next', goal);
    if (S.firstOrder) h += res('👥', goods() ? 'Customers' : 'Users', fmt(S.users));
    if (S.mi > 0 || S.morale <= 30) h += moraleMeters();
    if (S.firstHireId || S.mi > 1 || S.cash < 0) {
      const ri = E.runwayInfo();
      h += res(
        '⏳',
        'Runway',
        ri.k === 'thin' ? THIN_LABEL : ri.k === 'profit' ? 'Profitable' : runwayLabel(ri.m, true),
      );
    }
    if (S.flags?.rivalMet) h += res('📈', 'ARR', money(arr()));
  }
  /* right: a fixed set of main buttons, then everything else in a More menu */
  const B1 = (act: any, ic: any, label: any, extra = '', cls = 'alt') =>
    `<button class="btn ${cls} sm" data-act="${act}" title="${label}">${svgI(ic)}<span class="bl">${label}</span>${extra}</button>`;
  let main = '',
    more = '';
  const M1b = (act: any, ic: any, label: any, n: any) =>
    `<button role="menuitem" data-act="${act}">${svgI(ic)}<span>${label}</span>${n ? `<span class="bn">${n}</span>` : ''}</button>`;
  const G: any = { today: '', co: '', prog: '', help: '', set: '' };
  if (ph === 'garage' || ph === 'hq') {
    const d = dueList().length;
    {
      const nf = ph === 'hq' && (S.mi || 0) >= 4 ? featNew().length : 0;
      G.help += M1b('featGuide', '🧭', 'Guide', nf);
    }
    if (S.clim) {
      const u = inboxUnread();
      main += B1('inbox', '📬', 'Inbox', u ? `<span class="bn">${u}</span>` : '', u ? '' : 'alt');
    }
    {
      const di = E.deptInfo(),
        n = di ? di.list.filter((d: any) => d.h < 45).length : 0;
      main += B1('depts', '⚙️', 'Company', n ? `<span class="bn">${n}</span>` : '', n ? '' : 'alt');
    }
    G.co += M1b('playbook', '📘', 'Playbook', d);
    main += B1('fin', '📊', 'Finances');
    featToast();
  }
  if (ME && ph !== 'intro') {
    const cl = (ME.missions || []).filter((m: any) => m.done && !m.claimed).length;
    if (ph === 'hq') G.co += M1b('group', '🏢', 'Group', 0) + M1b('empire', '🌍', 'Empire', 0);
    if (cl) G.today += M1b('missions', '🎯', 'Claim rewards', cl);
  }
  const M1 = (act: any, ic: any, label: any, attrs = '') =>
    `<button role="menuitem" data-act="${act}" ${attrs}>${svgI(ic)}<span>${label}</span></button>`;
  /* the More menu in five labelled groups, so 15 links read as a map instead of a pile */
  if (ph === 'garage' || ph === 'hq') {
    G.set += M1('extras', '🏆', 'Challenges and extras');

    G.help += M1('tourGo', '🧭', 'How to play') + M1('gloss', '📖', 'Glossary of terms');
  }
  G.prog += M1('career', '🗺️', 'Your career and life');
  if (ME && ph === 'over') G.prog += M1('extras', '🏆', 'Challenges and extras');
  if (aiAvailable && ph !== 'intro')
    G.set += M1('aitoggle', '🤖', `AI game master: ${S.aiOn ? 'on' : 'off'}`, `aria-pressed="${!!S.aiOn}"`);
  G.set +=
    M1('mute', SND.on ? '🔊' : '🔇', `Sound: ${SND.on ? 'on' : 'off'}`, `aria-pressed="${SND.on}"`) +
    M1('music', '🎵', `Music: ${MUS.on ? 'on' : 'off'}`, `aria-pressed="${MUS.on}"`) +
    `<a role="menuitem" href="/account">${svgI('👤')}<span>Account</span></a>`;
  /* phones keep the city clear: these sit on the map on wider screens, and here on a phone (class "phone", theme-v4.css) */
  if (ph === 'garage' || ph === 'hq') {
    const P = 'class="phone"';
    G.city =
      (ph === 'hq' ? M1('world', '🗺️', `${esc(countryInfo(S).name)} map`, P) : '') +
      M1('cityinfo', '🏙️', 'City profile', P);
    if (noirScene() !== 'founder') {
      if (noirScene() !== 'campus') G.city += M1('lightCycle', '🌗', `Lighting: ${lightLabels[lightMode]}`, P);
      if (ph === 'hq' && vcity() === 'Bengaluru')
        G.city += M1('noir', '🌧️', streetView ? 'Back to map' : 'Monsoon Noir view', P);
    }
  }
  if (S.clim && (ph === 'hq' || (ph === 'garage' && S.firstOrder)))
    G.today += M1('personalOpen', '🏠', S.timePlan ? 'Activity in progress' : 'Life outside work');
  if (goal)
    G.co =
      M1(
        'openingStats',
        '📊',
        fullOpeningStats ? 'Show opening essentials' : 'Show all stats',
        `aria-pressed="${fullOpeningStats}"`,
      ) + G.co;
  const sec2 = G.today + G.co + G.prog + G.help;
  (
    [
      ['today', 'Today'],
      ['co', 'Your company'],
      ['city', 'City'],
      ['prog', 'Progress'],
      ['help', 'Help'],
      ['set', 'Settings'],
    ] as any[]
  ).forEach(([k, l]) => {
    if (G[k]) more += `<div class="mgrp${k === 'city' ? ' phone' : ''}" role="presentation">${l}</div>${G[k]}`;
  });
  if (inGame) more += `<hr>` + M1('askReset', '🔄', 'Start a new game');
  const moreN = (sec2.match(/class="bn"/g) || []).length;
  const bt = `${main}<details class="more"><summary class="btn alt sm" aria-label="More" title="More">${svgI('⋯')}<span class="bl">More</span>${moreN ? `<span class="bn">${moreN}</span>` : ''}</summary><div class="menu" role="menu">${more}</div></details>`;
  const bar = $('#bar');
  if (!bar) return;
  if (!bar.querySelector('.resrow'))
    bar.innerHTML = `<span class="logo">${markSVG()}Runway</span><span class="resrow" role="group" aria-label="Company stats"></span><span class="bbtns"></span>`;
  setHTML(bar.querySelector('.resrow'), h);
  rollNums(bar);
  fitBar(bar);
  noteGuard();
  let tb = $('#tabbar');
  if (!tb) {
    tb = document.createElement('nav');
    tb.id = 'tabbar';
    tb.setAttribute('aria-label', 'Main');
    /* inside the game root, where clicks are handled */ (bar.parentElement || document.body).appendChild(tb);
  }
  const ph2 = PHONE() && inGame;
  document.body.classList.toggle('has-tabs', ph2);
  const bb = ph2 ? tb : bar.querySelector('.bbtns'),
    other = ph2 ? bar.querySelector('.bbtns') : tb;
  if (other.innerHTML) other.innerHTML = '';
  const wasOpen = !!bb.querySelector('details.more[open]');
  setHTML(bb, bt);
  if (wasOpen) {
    const d = bb.querySelector('details.more');
    if (d) d.setAttribute('open', '');
  }
}
/* the same line several times in a row (eight people joining on one day) is one line with a count */
/* the log tidied for reading: repeats folded, a run of plan changes shown as the newest plan (lib/client/feed-rows.ts) */
const feed = () =>
  `<ul class="feed">${
    feedRows(S.log)
      .map(
        (l) =>
          `<li class="${l.k}">${esc(l.m)}${l.n > 1 ? ` <b>× ${l.n}</b>` : ''}${l.changes > 1 ? ` <small class="muted">Latest of ${l.changes} changes.</small>` : ''}</li>`,
      )
      .join('') || '<li>Your story starts here.</li>'
  }</ul>`;
let COFG: 'f' | 'm' | 'n' = (() => {
  try {
    const v = localStorage.getItem('runway-cofg');
    return v === 'm' || v === 'n' ? v : 'f';
  } catch (e) {
    return 'f';
  }
})();
const lightLabels = ['Day', 'Dusk', 'Night'];
let streetView = false;
function noirScene() {
  if (settingUp() || (E.workplaceInfo(S)?.opened && S.workplace.lead && !S.firstOrder)) return '';
  if (S.phase === 'garage' && S.city === 'Bengaluru' && S.card === 'cofounder' && !S.mv && (!S.cofG || S.cofG === 'f'))
    return 'founder';
  if (S.phase === 'hq' && vcity() === 'Bengaluru' && streetView) return 'campus';
  return '';
}
function sceneButton() {
  return `<button class="btn alt sm noir-toggle" data-act="noir" aria-pressed="${streetView}">${streetView ? 'Back to map' : 'Monsoon Noir'}</button>`;
}
/* three buttons side by side; on a phone one button that steps through the speeds */
/* Held companies (the campus month ends when the founder ends it): the button that ends it, beside the speed buttons.
   It fills as the month runs and turns solid when the month is waiting. Progress moves in tenths so the button is not
   redrawn under a finger every second. */
function holdHTML() {
  let h: any = null;
  try {
    h = E.holdInfo();
  } catch (e) {}
  if (!h) return '';
  const p = Math.min(100, Math.floor(h.pct / 10) * 10);
  return `<button class="btn sm month-end ${h.ready ? 'ready' : 'alt'}" data-act="endMonth" style="--p:${p}%" title="${h.ready ? 'This month is waiting for you. Close it to start the next one.' : 'End the month now. Builds and hires get the rest of the month at once.'}">${h.ready ? 'Close ' : 'End '}${esc(String(h.month).replace(/ \d{4}$/, ''))}<span class="yr">${esc((/ \d{4}$/.exec(String(h.month)) || [''])[0])}</span></button>`;
}
/* The month just closed, in three numbers, above what needs doing now. It stays until the next month closes. */
function closedHTML() {
  let h: any = null;
  try {
    h = E.holdInfo();
  } catch (e) {}
  if (!h || !h.closed) return '';
  const r = lastRec();
  if (!r) return '';
  const d = r.end - r.start;
  return `<div class="month-closed" role="status"><b>${esc(h.closed.label)} closed</b><span>Revenue <b>${money(r.rev)}</b>${r.usd ? ` <small class="muted">($${fmt(r.usd)} at ₹${r.fx})</small>` : ''}</span><span>Net <b class="${r.net < 0 ? 'neg' : ''}">${money(r.net)}</b></span><span>Cash <b class="${d < 0 ? 'neg' : ''}">${d > 0 ? '+' : ''}${money(d)}</b></span><button class="btn alt sm" data-act="fin">Open finances</button>${S.service?.outcome?.month === S.mi - 1 ? `<button class="btn alt sm" data-act="ops">${S.service.outcome.recovered ? 'Service recovered' : 'Service still strained'} · Read report</button>` : ''}</div>${comingHTML()}`;
}
/* Under the closed month: what the month now running already holds (engine: next-month.ts). A decision that lapses
   is a button to the inbox; the rest is read, not tapped. */
function comingHTML() {
  let c: any = null;
  try {
    c = E.comingInfo();
  } catch (e) {}
  if (!c || !c.items.length) return '';
  return `<div class="month-coming" tabindex="0"><b>Coming in ${esc(c.month.split(' ')[0])}</b>${c.items.map((x: any) => (x.k === 'decide' ? `<button class="btn alt sm" data-act="inbox">${esc(x.t)}</button>` : `<span class="mc-${x.k}">${esc(x.t)}</span>`)).join('')}</div>`;
}
function speedHTML() {
  const n = ((S.speed || 1) % 3) + 1;
  return `<div class="speed" role="group" aria-label="Game speed">${[1, 2, 3].map((x) => `<button class="btn ${S.speed === x ? '' : 'alt'} sm" data-act="speed" data-v="${x}" aria-pressed="${S.speed === x}">${x}×</button>`).join('')}</div><button class="btn alt sm speed-one phone" data-act="speed" data-v="${n}" aria-label="Game speed ${S.speed || 1}×. Switch to ${n}×">Speed ${S.speed || 1}×</button>`;
}
function lightButton() {
  const scene = noirScene();
  if (scene === 'founder') return '';
  if (scene === 'campus') return sceneButton();
  const toggle = S.phase === 'hq' && vcity() === 'Bengaluru' ? sceneButton() : '';

  const next = lightLabels[(lightMode + 1) % 3];
  return `${toggle}<button class="btn alt sm light-switch" data-act="lightCycle" aria-label="Switch to ${next.toLowerCase()} lighting" title="Switch to ${next.toLowerCase()}"><i aria-hidden="true"></i>${lightLabels[lightMode]}</button>`;
}
function ventureScene(listing: boolean, level = 0) {
  // Use the player's city illustration, with local SVG IDs so it can share the screen with the skyline.
  const city = cityArt(
    S.city,
    listing || level === 2 ? 2 : 1,
    listing ? 5 : S.b?.find((b: any) => b.t === 'hq')?.lvl || 1,
    false,
    [],
  ).replaceAll('rw-', 'stage-');
  return `<figure class="venture-scene">${city}
 ${
   listing
     ? `<svg class="exchange-bell" viewBox="0 0 640 210" aria-hidden="true">
 <defs><linearGradient id="brass-bell"><stop stop-color="#995420"/><stop offset=".24" stop-color="#ffe3a2"/><stop offset=".67" stop-color="#ffa53f"/><stop offset="1" stop-color="#8a4017"/></linearGradient></defs>
 <path d="M253 45H387M320 0V45" stroke="#c69967" stroke-width="9"/>
 <g class="bell"><circle cx="320" cy="52" r="10" fill="none" stroke="#ffdc8b" stroke-width="6"/>
 <circle cx="320" cy="134" r="12" fill="#ffdb83"/><path fill="url(#brass-bell)" stroke="#fdd489" stroke-width="2" d="M273 132Q287 116 287 96Q288 60 320 60Q352 60 353 96Q353 116 367 132Z"/>
 <path d="M273 133H367" stroke="#ffdc90" stroke-width="6" stroke-linecap="round"/></g></svg>`
     : ''
 }
 ${launchLights(listing ? 2 : level)}</figure>`;
}
// The scene occupies the existing focus trap. No new pause, timer or dismissal.
/* ---------- the company in three frames ---------- */
function founderReel() {
  const pages = S.storyPages || [];
  const start = pages.find((p: any) => p.id === 'receipt001') || pages[0];
  if (!start || start.mi >= S.mi) return '';
  const middle = pages
    .slice()
    .reverse()
    .find(
      (p: any) =>
        p.mi > start.mi && p.mi < S.mi && /^(shift-|lead-|first-launch|left-|campus|partner|stage-)/.test(p.id),
    );
  const frames = [
    { mi: start.mi, label: start.id === 'receipt001' ? 'Receipt #001' : S.co },
    ...(middle ? [{ mi: middle.mi, label: middle.title }] : []),
    { mi: S.mi, label: fmt(S.users || 0) + ' ' + U().toLowerCase() },
  ];
  return `<ol class="rw-reel" aria-label="Company timeline">${frames.map((f) => `<li><time>${esc(dstr(f.mi))}</time><strong>${esc(f.label)}</strong></li>`).join('')}</ol>`;
}
/* ---------- Company history on milestone screens ---------- */
import { addAward, awardBatch, chapters } from './award-story.ts';
function awardTrail() {
  return (
    '<ol class="rw-trail">' +
    chapters(S)
      .map((t) => '<li>' + esc(t) + '</li>')
      .join('') +
    '</ol>'
  );
}
function milestoneStage(m: any, content: string) {
  const listing = m.k === 'listed',
    level = m.k === 'goal' ? (m.raise >= 1e9 ? 2 : 1) : 0;
  const chapter = listing ? 'Opening bell' : level ? m.g.n : 'First campus';
  const headline = listing ? esc(S.sme || countryInfo(S).exchange) : level ? money(m.raise) : esc(S.city);
  const receipt = S.firstOrder;
  const memory =
    (listing || level ? witness(S, listing ? 'listing' : 'funding') : '') ||
    (receipt?.paid && listing
      ? 'Receipt #001 · ' +
        receipt.buyer +
        ' paid ' +
        money(receipt.paid) +
        ' in ' +
        receipt.city +
        '. Today the company opens for trading.'
      : receipt?.paid && level && m.raise >= receipt.paid
        ? 'From ' +
          money(receipt.paid) +
          ' on receipt #001 to a round worth ' +
          fmt(Math.round(m.raise / receipt.paid)) +
          ' first orders.'
        : chapterMemory());
  const sub = listing ? 'First day of trading' : level ? 'Capital raised' : 'Headquarters open';
  return `<div class="rw-film">
   ${ventureScene(listing, level)}
   <div class="rw-film-top"><span>${esc(S.co)} <i>·</i> ${esc(today())}</span><button type="button" data-act="filmSkip">Skip animation</button><button type="button" data-act="filmReplay">Replay scene</button></div>
   <div class="rw-film-copy">
    <div class="rw-chapter">${esc(chapter)}${listing || level ? ` <i></i> ${esc(S.city)}` : ''}</div>
    ${listing || level ? milestoneSeal(listing ? 'listing' : 'funding') : ''}
    <div class="rw-headline">${headline}</div><div class="rw-caption">${sub}</div>
    ${memory ? '<p class="rw-film-memory">' + esc(memory) + '</p>' : ''}
    ${founderReel()}<div class="rw-report">${content}</div>
   </div></div>`;
}
function launchLights(level: number) {
  if (!level) return '';
  const bursts =
    level === 2
      ? [
          [76, 30],
          [55, 58],
          [92, 69],
          [33, 20],
        ]
      : [[80, 45]];
  return `<svg class="rw-bursts" aria-hidden="true" viewBox="0 0 400 150" preserveAspectRatio="xMidYMid meet">${bursts
    .map(
      ([x, y], i) =>
        `<g transform="translate(${x * 4} ${y * 1.5})" stroke="${i % 2 ? '#81e4ff' : '#ffcf87'}"><g class="rw-star" style="animation-delay:${0.15 + i * 0.28}s">${Array.from({ length: 18 }, (_, k) => `<path transform="rotate(${k * 20})" d="M0 11V${k % 2 ? 24 : 37}" stroke-width="${k % 2 ? 1 : 2}" stroke-linecap="round"/>`).join('')}</g></g>`,
    )
    .join('')}</svg>`;
}
import { highlights, memoryFacts, cue, streetScene } from './founder-film.ts';
import { hireBrief } from './brief';
function filmLink() {
  return highlights(S.storyPages || []).length
    ? '<button type="button" class="btn alt rw-recap-link" data-act="recapStart">Replay your story</button>'
    : '';
}
function stepMemory(delta: number) {
  if (LM?.k !== 'recap') return;
  const pages = highlights(S.storyPages || []);
  LM.i = Math.max(0, Math.min(pages.length - 1, LM.i + delta));
  const tone = pages[LM.i] && cue(pages[LM.i]);
  if (tone) snd(tone);
  renderModal();
  const sheet = $('#sheet');
  if (sheet) {
    sheet.scrollTop = 0;
    sheet
      .querySelector(delta > 0 ? '.rw-recap footer button:last-child' : '.rw-recap footer button:first-child')
      ?.focus({ preventScroll: true });
  }
}
function memoryFilmHTML(index: number) {
  const pages = highlights(S.storyPages || []);
  const n = Math.max(0, Math.min(index, pages.length - 1)),
    p = pages[n];
  if (!p) return '<button class="btn" data-act="close">Close</button>';
  const last = n === pages.length - 1;
  const ending = p.id === 'end' ? p.scene?.kind || S.end : '';
  const night =
    cue(p) === 'lightsOut' || ['broke', 'burnout', 'ousted'].includes(ending) || /^(left-|handover-lost)/.test(p.id);
  const place = p.city || S.city,
    facts = memoryFacts(p, money);
  const sky = cityArt(
    place,
    night ? 2 : 1,
    p.level ?? (p.id === 'receipt001' ? 0 : Math.min(5, n + 1)),
    night,
    [],
  ).replaceAll('rw-', 'recap-city-');
  const festive = p.id === 'ipo' || cue(p) === 'wired' || cue(p) === 'handover';
  return `<section class="rw-recap" aria-label="Company memories">
 <header><b>${esc(p.company || S.co)}</b><span>${n + 1} / ${pages.length}</span></header>
 <div class="rw-frames" aria-hidden="true">${pages.map((_, i) => '<i class="' + (i <= n ? 'lit' : '') + '"></i>').join('')}</div>
 <div class="rw-recap-art ${night ? 'rw-evening' : ''}" aria-hidden="true">${sky}${festive ? launchLights(p.id === 'ipo' ? 2 : 1) : ''}${streetScene(night, festive)}</div>
 <div aria-live="polite" aria-atomic="true"><small>${esc(place)} · ${esc(dstr(p.mi))}</small><h2>${esc(p.title)}</h2>
 ${facts.length ? '<div class="rw-memory-facts">' + facts.map((t) => '<b>' + esc(t) + '</b>').join('') + '</div>' : ''}
 <div class="rw-voice">${pagePortrait(p)}<div><b>${esc(p.name)}</b><p>“${esc(p.line)}”</p></div></div>
 <p class="muted">${fmt(p.users)} ${esc(U())} · ${money(p.cash)} cash · ${Math.round(p.own * 10) / 10}% yours</p></div>
 <footer><button type="button" class="btn alt" data-act="${n ? 'recapPrev' : 'close'}">${n ? 'Back' : 'Close'}</button>
 ${last ? '<button type="button" class="btn alt" data-act="recapRestart">Restart</button>' : ''}
 <button type="button" class="btn" data-act="${last ? 'close' : 'recapNext'}">${last ? 'Finish' : 'Next memory'}</button></footer></section>`;
}
function founderKeepsake() {
  const entries = S.personalTime?.entries;
  if (!entries?.length) return '';
  const entry = entries[entries.length - 1];
  return `<aside class="rw-keepsake"><small>From my notebook · ${esc(dstr(entry.month))}</small><p>${esc(S.personalTime.legacy || (entries.length === 8 && S.personalTime.closing) || entry.note)}</p><b>— ${esc(S.name)}, ${esc(S.co)}</b></aside>`;
}
function chapterMemory() {
  const shift = S.service?.outcome;
  if (shift?.name && S.mi - shift.month <= 4) return shift.name + ' · “' + shift.line + '”';
  const p = (S.ppl || []).find((q: any) => q.id === S.firstHireId);
  const reply = S.storyPages?.find((entry: any) => entry.id === 'rival-playbook');
  if (reply && (S.phase === 'over' || S.mi - reply.mi < 4)) return reply.line;
  if (p?.career?.rescue) return p.n + ' saved a difficult month after you gave them the lead.';
  if (S.handover?.stage === 'held' || S.handover?.stage === 'recovered') return S.handover.line;
  if (S.lastDefection) return S.lastDefection.n + ' left for ' + S.lastDefection.rival + '.';
  if (p && S.personalTime?.coveredBy === p.id) return p.n + ' ran the weekend shift. You got to go home.';
  if (p?.career?.kept) return 'You kept the promise you made to ' + p.n + '.';
  if (p && S.firstOrder?.buyer) return p.n + ' joined after ' + S.firstOrder.buyer + ' paid your first invoice.';
  if (S.firstOrder?.buyer && S.firstOrder.paid)
    return (
      S.firstOrder.buyer +
      ' paid ' +
      money(S.firstOrder.paid) +
      ' for the first ' +
      S.firstOrder.unit +
      ' in ' +
      (S.firstOrder.city || S.city) +
      '.'
    );
  if (S.firstOrder?.buyer) return 'It began with ' + S.firstOrder.buyer + ' in ' + (S.firstOrder.city || S.city) + '.';
  return '';
}
// Echo the fascia from setup. A final shutter falls only when trading actually stops.
function closingSign(kind: string) {
  if (!['broke', 'burnout', 'retire', 'acq', 'leader', 'ipo', 'ousted'].includes(kind)) return '';
  const closed = kind === 'broke' || kind === 'burnout';
  const handover = ['acq', 'retire', 'ousted'].includes(kind);
  return `<div aria-hidden="true" class="rw-last-door ${closed ? 'rw-shut' : handover ? 'rw-handover' : 'rw-trading'}">
  <div class="rw-fascia"><strong>${esc(S.co)}</strong></div>
  <div class="rw-workspace"><i></i><i></i><i></i></div>
  <div class="rw-door-label">${closed ? 'Closed' : handover ? 'Change of leadership' : esc(S.city)}</div></div>`;
}
function turningPoint(kind: string, amount = 0) {
  const captions: Record<string, string> = {
    round: 'Funds received',
    acq: 'Sale agreed',
    broke: 'Last day of operations',
    burnout: 'Closing time',
    leader: 'A year in the lead',
    retire: 'Passing the keys',
    ousted: 'The board decides',
    ipo: S.listed ? 'Final quarter' : 'Listed',
  };
  if (!captions[kind]) return '';
  const sale = kind === 'acq' && E.endWin(S);
  const seal = sale ? milestoneSeal('acquisition') : kind === 'round' ? milestoneSeal('funding') : '';
  const dark = ['broke', 'burnout', 'ousted'].includes(kind) || (kind === 'acq' && S.payout === 0);
  const scale = kind === 'round' ? (amount >= 1e9 ? 2 : amount >= 1e7 ? 1 : 0) : 0;
  if (kind === 'round') captions.round = ['Funds received', 'Round closed', 'The city lights up'][scale];
  const memory =
    dark && S.handover?.stage === 'closed' && S.handover.lost
      ? S.handover.name + ' took ' + fmt(S.handover.lost) + ' customers to ' + S.handover.rival + '.'
      : (sale ? witness(S, 'acquisition') : '') || chapterMemory();
  const image = cityArt(
    S.city,
    scale === 2 || dark ? 2 : 1,
    S.b?.find((b: any) => b.t === 'hq')?.lvl || 0,
    dark,
    [],
  ).replaceAll('rw-', 'turn-');
  const metric =
    kind === 'round'
      ? money(amount)
      : kind === 'acq'
        ? money(S.payout ?? ((S.sold || 0) * S.own) / 100)
        : kind === 'broke'
          ? money(Math.abs(S.cash))
          : 'Month ' + fmt((S.mi || 0) + 1);
  return `<figure class="turning-point ${dark ? 'night' : 'dawn'} funding-${scale}">${image}${launchLights(scale)}${closingSign(kind)}
 <figcaption>${seal}<span>${esc(S.city)} · ${esc(today())}</span><b>${esc(captions[kind])}</b>
 <strong>${esc(metric)}${kind === 'acq' ? ' to you' : kind === 'broke' ? (S.cash < 0 ? ' cash shortfall' : ' cash remaining') : ''}</strong>${memory ? `<span class="chapter-memory">${esc(memory)}</span>` : ''}</figcaption></figure>${kind === 'round' ? '' : founderReel()}`;
}
function contractMemory() {
  const f = S.flags;
  if (!f?.pilot) return '';
  const start =
    f.pilot === 'split'
      ? `You and the buyer split the cost of ${launchCost(S.sector)}.`
      : f.pilot === 'paid'
        ? `You paid for ${launchCost(S.sector)} to win a larger first order.`
        : 'You took a smaller order and ran support yourself.';
  const follow =
    f.contractTeam === 'nights'
      ? 'Later, your team covered the night shift.'
      : f.contractTeam === 'cover'
        ? 'Later, you paid for extra cover.'
        : f.contractTeam === 'limits'
          ? 'You kept normal hours for your regular customers.'
          : '';
  const lesson =
    f.contractEnd === 'volume'
      ? 'You took more orders at the cost of team morale. Try protecting the team next time.'
      : f.contractEnd === 'team'
        ? 'You gave up some volume to protect the team. Try prioritising orders next time.'
        : f.pilot === 'split'
          ? 'Compare the cash you saved with the smaller first order.'
          : f.pilot === 'paid'
            ? 'On your next run, try the smaller pilot and compare your cash balance.'
            : `Try paying for ${launchCost(S.sector)} next time and compare how fast you grow.`;
  return `<section class="story"><b>The first contract · ${esc(S.city)}</b><p>${start} ${follow}</p><p>${lesson}</p></section>`;
}
/* The founder on the launch offer stays with that company, never a league friend. */
function rivalSpeaker(quote: boolean) {
  const founder = originalRival(S);
  if (!founder) return '';
  return `<div class="story-lead rival-speaker"><div class="story-face" aria-hidden="true">${faceSVG(founder.face, 48, founder.quote, '', founder.name)}</div>
    <div><b>${esc(founder.name)} · ${esc(founder.company)}</b><span>${quote ? '“' + esc(founder.quote) + '”' : 'Rival founder'}</span></div></div>`;
}
/* after a preview, bring the button that confirms it into view: on a phone it used to sit below the fold */
function showNext(q: string) {
  requestAnimationFrame(() => {
    const box = $('#below'),
      b: HTMLElement | null = box?.querySelector(q) || null;
    if (!box || !b) return;
    const over = b.getBoundingClientRect().bottom + 14 - box.getBoundingClientRect().bottom;
    if (over > 0) box.scrollBy({ top: over, behavior: RM ? 'auto' : 'smooth' });
  });
}
function storyLead() {
  if (S.card === 'arc' && S.arcCard?.beat === 'rival' && originalRival(S)) return rivalSpeaker(true);
  const founder = S.card === 'cofounder',
    who = founder ? 'priya' : 'you';
  /* the customer who writes tonight is the one speaking, not you */
  if (S.card === 'arc' && S.arcCard?.beat === 'crisis' && S.firstOrder?.buyer)
    return `<div class="story-lead"><div class="story-face" aria-hidden="true">${faceSVG('kabir', 52)}</div><div><b>${esc(S.firstOrder.buyer)}</b><span>Your first customer · ${esc(today())}</span></div></div>`;
  /* your own moments are labelled "You", not your founder's name: a name there read like a stranger writing to you */
  const by = founder ? castName(S, who) : 'You';
  return `<div class="story-lead">${noirScene() === 'founder' ? '' : `<div class="story-face" aria-hidden="true">${faceSVG(who, 52)}</div>`}
  <div><b>${esc(by || 'You')}</b><span>${founder ? 'Co-founder proposal' : esc(S.co)} · ${esc(today())}</span></div></div>`;
}
// The same actions and server-owned building IDs are used by both renderers.
function illustratedCity() {
  const host = $('#world');
  if (!host) return;
  let art: any = host.querySelector('.illustration');
  if (!art) {
    art = document.createElement('div');
    art.className = 'illustration';
    host.prepend(art);
  }
  const city = (S.phase === 'intro' ? $('#ct')?.value || CT0() : vcity() || S.city) || 'Runway';
  const hq = S.phase === 'hq',
    level = hq ? hqL() : 0;
  const failed = S.phase === 'over' && ['broke', 'burnout'].includes(S.end);
  const props = S && S.co && S.phase !== 'intro' ? propsFor(city).map((p: any) => p.k) : [];
  const key = [city, level, lightMode, failed, props.join(',')].join('|');
  if (art.dataset.scene !== key) {
    art.innerHTML = cityArt(city, failed ? 2 : lightMode, level, failed, props);
    art.dataset.scene = key;
  }
  let nav: any = host.querySelector('.sky-nav');
  if (!nav) {
    nav = document.createElement('div');
    nav.className = 'sky-nav';
    host.appendChild(nav);
  }
  nav.hidden = !hq;
  if (!hq) return;
  const ci = vci(),
    mine = S.b.filter((b: any) => Math.floor(b.i / PLOT) === ci);
  const free = Array.from({ length: PLOT }, (_, k) => ci * PLOT + k).find(
    (i) => plotOpen(i) && !mine.some((b: any) => b.i === i),
  );
  const wk: any = E.worksInfo();
  /* buildings with fortnight work waiting are worth a chip while it waits (fortnight-here.ts) */
  const fnAt = new Set(fortnightWaiting(vcity()).map((f) => f.i));
  /* a works building with a warning on it is never pushed off the row by fortnight work elsewhere */
  const warned = (b: any) => wk && b.i === wk.i && (wk.sign === 'trouble' || wk.sign === 'short');
  const first = (b: any) =>
    (b.t === 'hq' ? 2 : wk && b.i === wk.i ? 1 : 0) + (fnAt.has(b.i) ? 3 : 0) + (warned(b) ? 4 : 0);
  const actions = mine
    .slice()
    .sort((a: any, b: any) => first(b) - first(a))
    .slice(0, 3);
  const html =
    actions
      .map(
        (b: any) =>
          `<button class="btn alt sm${wk && b.i === wk.i && (wk.sign === 'trouble' || wk.sign === 'short') ? ' works-chip' : ''}" data-act="tile" data-v="${b.i}">${wk && b.i === wk.i && (wk.sign === 'trouble' || wk.sign === 'short') ? '⚠ ' : ''}${esc(bname(b.t))} · ${b.lvl ? 'L' + b.lvl : 'Building'}${fnAt.has(b.i) ? ' <span class="fh-dot">Fortnight</span>' : ''}</button>`,
      )
      .join('') +
    (free != null ? `<button class="btn sm" data-act="tile" data-v="${free}">Build here</button>` : '') +
    '<button class="btn alt sm" data-act="bldList">All buildings</button>';
  if (nav._last !== html) {
    nav.innerHTML = html;
    nav._last = html;
  }
}
function fallbackWorld() {
  const host = $('#world');
  if (!host) return;
  host.classList.add('no3d');
  host.querySelectorAll('canvas,.wctl').forEach((node: any) => node.remove());
  illustratedCity();
}
function updateCityView() {
  const host = $('#world');
  if (!host) return;
  const scene = noirScene();
  if (host.dataset.noir !== scene) host.dataset.noir = scene;
  syncPortrait(host, scene === 'founder' ? founderMood(S.out && S.flags?.priya) : null, RM);
  if (W.on) W.noir = !!scene;
  host.dataset.light = lightLabels[lightMode].toLowerCase();
  if (!W.on) {
    fallbackWorld();
    return;
  }
  try {
    sync3D();
  } catch (err) {
    console.warn('Switching to illustrated view', err);
    dispose3D();
    fallbackWorld();
  }
}
/* ---------- the frame of the page: shell, next step, needs, the bar over the city ---------- */
function shell() {
  if ($('#shell') || !$('#app')) return;
  $('#app').innerHTML =
    `<div class="ticker" id="ticker" aria-live="polite"></div><div id="shell" class="shell"><div class="main"><div id="sh" class="sh"></div><div class="world" id="world"><div class="hud" id="hud"></div><div class="hud2" id="hud2"></div><button class="coach" id="coach" data-act="coach" hidden></button><button class="seecity" id="seecity" data-act="seeCity" aria-pressed="false">Lower card</button></div><div id="below"></div></div><aside class="panel side" id="side"></aside><button class="sidetog" id="sidetog" data-act="sideTog" aria-controls="side" aria-label="Show or hide the overview panel">☰</button><button class="peek" id="peek" data-act="sideTog" hidden></button></div>`;
  if (!init3D($('#world'))) $('#world').classList.add('no3d');
  {
    const sd = $('#side');
    if (sd)
      sd.addEventListener(
        'click',
        (e: any) => {
          if (SIDEOFF && innerWidth <= 760 && S && S.phase === 'hq') {
            e.preventDefault();
            e.stopPropagation();
            A.sideTog();
          }
        },
        true,
      );
  }
}
/* soonest deadline first; messages with no deadline last. The banner's "Next: answer…" and the inbox use the same order */
const byExp = (a: any, b: any) => (a.exp ?? Infinity) - (b.exp ?? Infinity);
function nextStep() {
  const ph = S.phase;
  if (ph !== 'garage' && ph !== 'hq') return null;
  const due = dueList();
  {
    const lv = (S.inbox || []).find((m: any) => m.rt && m.c && !m.res && m.ans == null);
    if (lv) return [`⏰ Decide by ${backAt({ inMs: Math.max(0, lv.rt - now()) })}: ${lv.title}`, 'inbox'];
  }
  if (SLOT === 'team' && S.vote)
    return [
      TEAMINFO && TEAMINFO.voted
        ? `Waiting for your co-founders to vote: ${S.vote.label}`
        : `Vote: ${S.vote.byName} proposes to ${S.vote.label.charAt(0).toLowerCase() + S.vote.label.slice(1)}`,
      'vote',
    ];
  {
    const m = E.monthsInfo(now());
    if ((ph === 'hq' || (ph === 'garage' && S.out)) && m.on && !m.ok) {
      const W = wwInfo(),
        n = W ? W.left : 0;
      return n
        ? [
            `Next month at ${backAt(m)}. ${W.prep && W.prep.opts.length && !W.prep.mine ? 'Get ready for what is coming' : `${n} thing${n > 1 ? 's' : ''} waiting: team chat and your call`}`,
            'dayOpen',
          ]
        : [`Next month at ${backAt(m)}. Meanwhile: your inbox`, 'wait'];
    }
  }
  if (ph === 'garage') {
    if (
      S.card === 'ai_wait' ||
      S.mv ||
      S.card === 'cofounder' ||
      (S.card === 'arc' && (S.arcCard?.pilotStep || S.arcCard?.beat))
    )
      return null;
    if (S.out) return null;
    if (due.length) {
      const d0 = due.find((r: any) => !(r.req || []).some((x: any) => !done(x)));
      if (d0) return ['File it: ' + d0.name + ' is due', 'reg:' + d0.id];
      const need = firstMissing(due[0].id),
        nr = RG(need);
      if (nr && !pend(need) && need !== due[0].id) return ['File it: ' + nr.name + ' comes first', 'reg:' + need];
    }
    return null;
  }
  const ready = S.b.filter((b: any) => b.lvl && !b.up && prod(b) && b.s >= prod(b).c * 0.2).length;
  {
    const wait = (S.inbox || []).filter((m: any) => !m.res && m.c && m.c.length && m.ans == null).sort(byExp)[0];
    if (wait) return ['Next: answer “' + String(wait.title).slice(0, 60) + '” in your inbox', 'inbox'];
  }
  if (due.length) return ['Next: ' + due[0].name + ' is due (tap to file it)', 'reg:' + due[0].id];
  const airPlan = airReadiness(S, cap());
  if (airPlan && airPlan.served < airPlan.target) {
    const progress = 'Podcast • ' + airPlan.served + '/' + airPlan.target + ' ready · ';
    if (airPlan.free < airPlan.target) return [progress + 'Build or upgrade a ' + bname('farm'), 'build'];
    if (!st(S.broadcast.role)) return [progress + 'Hire a ' + rn(S.broadcast.role), 'team'];
    return [progress + 'Upgrade ' + bname(S.broadcast.facility), 'build'];
  }
  if (heads() === 0 && !S.pend.length) return ['Next: build your team. Hire your first person', 'team'];
  const g = GOALS[S.goal];
  if (g && !S.fr && mrr() >= E.goalAt(g) && (!g.hq || hqL() >= g.hq))
    return [
      E.bootInfo && E.bootInfo()
        ? 'Next: ' + g.n + ' level reached. Raise, or pass it on your own profits'
        : g.ipo
          ? 'Next: file for your IPO (tap here)'
          : 'Next: pitch investors for your ' + g.n + ' (tap here)',
      E.bootInfo && E.bootInfo() ? 'depts' : 'pitch',
    ];
  {
    const v = turfNow();
    if (v && v.low > 1)
      return [
        `Service is failing and ${v.voteIn ? 'the board is watching' : 'the board has had enough'}. See your departments`,
        'depts',
      ];
    if (v && v.in <= 1) return [`${v.rival} comes for ${v.next} next month. See the map`, 'turf'];
    const b = becomeNow();
    if (b && !b.path && b.ready) return ['Decide what ' + S.co + ' will become', 'become'];
    if (b?.path && b.houseReady && b.houseOk) return [`${b.house} is ready for its next floor`, 'become'];
    if (b?.path && b.marks.some((m: any) => !m.d && !m.bar)) return [`${b.city} has room for a landmark`, 'become'];
  }
  if (S.users >= cap() * 0.9) return ['You are almost full. New customers will be turned away', 'depts'];
  {
    let h: any = null;
    try {
      h = E.holdInfo();
    } catch (e) {}
    if (h && h.ready) return [h.month + ' is done. Close the month when you are ready', 'endMonth'];
  }
  if (ready) return ['Coins collect themselves, or tap them now', 'collectAll'];
  if (S.clock >= S.cd && cityOpts().length) {
    const n = (S.cities || []).length;
    return [
      `Next: you can open in ${n <= 1 ? 'a second' : n === 2 ? 'a third' : n === 3 ? 'a fourth' : 'another'} city. Tap to choose one`,
      'cityMenu',
    ];
  }
  return ['Next: upgrade your HQ to unlock more buildings and desks', 'hqup'];
}

/* What is wrong on the campus right now, in words, one tap from the fix. The company already knows what it is short of
   (E.needs()); it used to say so only inside the hiring and building sheets. At most two at a time, the most pressing first. */
/* The city says what is wrong, never what to do about it: a need shows its symptom, and leads to the departments, where the
   figures are. Working out the cause is the founder's job (docs/hard-choices.md). All of them stand at the HQ, because a
   sign on the lab would give the answer away. */
function needsHereHTML(i: number) {
  const b = S.b.find((x: any) => x.i === i);
  if (b?.t !== 'hq' || cityOf(i) !== S.city) return '';
  let sp: any[] = [];
  try {
    sp = E.needSpots() || [];
  } catch (e) {}
  if (!sp.length) return '';
  return `<div class="need-here" role="status">${sp.map((x: any) => `<p><b>${esc(x.say)}.</b> <span>${esc(x.why)}</span></p>`).join('')}<button class="btn sm" data-act="depts">Find out why</button></div>`;
}
/* ================================================================================================================
   THE BUILDINGS SCREEN
   It used to be one card per building with "Open", under four unrelated boxes, and a company with three sales
   offices got buttons called #1 #2 #3. Nothing said what a building does, which one to work on, or what was
   still to build.

   Now it answers three questions in order: what needs you, what you have, what you can add.
   - One row for each KIND of building, never one per building, so the list is as long with sixty buildings as with
     six. Copies of a kind are chips that show their level (the least developed first), not a running number.
   - Each row says what the building does, how far its levels can go right now, and carries the one useful next
     step with its price: upgrade the least developed one, build another, or what is holding it back.
   - "Show in city" closes the sheet and moves the camera to that building.
   - Kinds you do not have yet are listed with their price, or with the HQ level that opens them.
   - A company in several cities switches city at the top; each tab carries its count.
   ================================================================================================================ */
function bldShort(t: string) {
  const d = String(bdesc(t) || ''),
    m = d.match(/^.*?[.!?](?=\s|$)/);
  return m ? m[0] : d;
}
function buildingsHTML(M: any) {
  const c = vcity(),
    ci = vci(),
    mine = S.b.filter((b: any) => Math.floor(b.i / PLOT) === ci),
    free = Array.from({ length: PLOT }, (_, k) => ci * PLOT + k).filter(
      (i) => plotOpen(i) && !S.b.some((b: any) => b.i === i),
    ).length,
    office = c === S.city ? 'HQ' : 'office',
    crews = Math.max(0, S.builders - busy());
  const kinds = Object.keys(B).filter((t) => t === 'hq' || E.bOK(t)),
    order = (t: string) =>
      (t === M.first ? -9 : t === 'hq' ? -4 : 0) + (M.capacity && ['farm', 'wh'].includes(t) ? -2 : 0),
    have = kinds.filter((t) => mine.some((b: any) => b.t === t)).sort((a, b) => order(a) - order(b)),
    lack = kinds.filter((t) => t !== 'hq' && !mine.some((b: any) => b.t === t)).sort((a, b) => order(a) - order(b));
  const lvlWord = (b: any) => (b.lvl ? 'L' + b.lvl : 'New');
  const nameOf = (t: string, b?: any) => bn(b && b.lvl ? b : { t, lvl: 1, i: ci * PLOT });
  /* how far the bank is from a spend: not enough cash, or enough but it would eat the month of costs the game keeps */
  let reserve = -1;
  const shortOf = (kind: 'build' | 'upgrade', id: any, price: number) => {
    if (S.cash < price) return `${money(price - S.cash)} short`;
    const x: any = spendOf(kind, id);
    if (!x?.blocked) return '';
    reserve = Math.max(0, Math.round(x.blocked + S.cash - price)); /* said once, at the top */
    return `${money(x.blocked)} short`;
  };
  const shortHTML = (t: string) => (t ? `<small class="bk-short">${esc(t)}</small>` : '');
  let cappedN = 0;
  /* fortnight work waiting in a building of this kind: a line that goes into that building (fortnight-here.ts) */
  const fnWait = fortnightWaiting(vcity()),
    fnRows = (t: string) =>
      fnWait
        .filter((f) => S.b.find((b: any) => b.i === f.i)?.t === t)
        .map(
          (f) =>
            `<button type="button" class="btn alt sm fh-go" data-act="tile" data-v="${f.i}">${esc(f.label)} →</button>`,
        )
        .join('') + (t === 'hq' ? aimRow() : '');
  /* what the company is for, under the first headquarters (aim-here.ts) */
  const aimRow = () => {
    const at = mine.find(aimHome),
      line = at ? bigLine(bigNow()) || aimLine(aimNow()) : '';
    return line
      ? `<button type="button" class="btn alt sm fh-go" data-act="tile" data-v="${at.i}">${esc(line)} →</button>`
      : '';
  };
  const row = (t: string) => {
    const l = mine.filter((b: any) => b.t === t).sort((a: any, b: any) => a.lvl - b.lvl || a.i - b.i),
      n = l.length,
      cap = maxL(t, c),
      top = l[n - 1],
      work = l.filter((b: any) => b.up || b.queued),
      next = l.find((b: any) => !b.up && !b.queued && b.lvl > 0 && b.lvl < cap),
      more = t !== 'hq' && count(t, c) < maxN(t, c),
      price = next ? cost(t, next.lvl + 1) : more ? cost(t, 1) : 0,
      full = queueFull();
    /* the one next step for this kind */
    let step = '';
    if (next) {
      const k = 'upgrade:' + next.i,
        can = !full && S.cash >= price,
        sp = can ? spendOf('upgrade', next.i) : null,
        go = can && !sp?.blocked;
      step = `<button class="btn sm bk-go alt${go ? spendCls(k, sp) : ''}" data-act="upgrade" data-v="${next.i}" ${go ? '' : 'disabled'}>${full ? 'Queue full' : go ? spendLabel(k, `${crews ? 'Upgrade' : 'Queue'} to L${next.lvl + 1} · ${money(price)}`, sp, 'Upgrade') : `Upgrade to L${next.lvl + 1} · ${money(price)}`}</button>${t === 'hq' && E.turfOpens(next.lvl + 1).length ? `<small class="bk-opens">Opens ${esc(E.turfOpens(next.lvl + 1).join(' and '))} to the fight</small>` : ''}${full ? '' : shortHTML(shortOf('upgrade', next.i, price))}`;
    } else if (more)
      step = `<button class="btn sm bk-go alt" data-act="needBuild" data-v="${t}" ${!full && !shortOf('build', t, price) ? '' : 'disabled'}>Build another · ${money(price)}</button>${full ? '' : shortHTML(shortOf('build', t, price))}`;
    const held = work.length
      ? `${work.length === n ? (n > 1 ? 'All' : top.lvl ? 'Upgrade' : 'Building') : work.length} ${work.every((b: any) => b.queued) ? 'waiting for a crew' : 'in progress'}`
      : !next && !more
        ? t === 'hq'
          ? c === S.city
            ? 'As high as it goes for now'
            : 'As high as your main HQ allows'
          : ''
        : '';
    /* as high as this HQ lets it go: said in the level row, and explained once above the list, not on every card */
    const capped = !work.length && !next && !more && t !== 'hq',
      capNote = capped ? `<span class="bk-top">Top for this ${office}</span>` : '';
    if (capped) cappedN++;
    /* copies of one kind: a chip for each level they stand at, with how many, the least developed first. Seven
       offices at level 7 are one chip, not seven. */
    const sets: any[] = [];
    l.forEach((b: any) => {
      const key = b.lvl + (b.up ? 'u' : b.queued ? 'q' : ''),
        g = sets.find((x) => x.key === key);
      if (g) g.n++;
      else sets.push({ key, b, n: 1 });
    });
    const map = `<button class="bk-map" data-act="locate" data-v="${(next || top).i}">Show in city</button>`;
    const lv =
      n > 1
        ? `<div class="bk-copies" role="group" aria-label="${esc(nameOf(t, top))}: ${n} buildings">${sets
            .map(
              ({ b, n: k }: any) =>
                `<button class="bk-chip${b.up || b.queued ? ' busy' : b.lvl >= cap ? ' top' : ''}" data-act="tile" data-v="${b.i}" aria-label="${k} at ${b.lvl ? 'level ' + b.lvl : 'the start'}${b.up ? ', work in progress' : b.queued ? ', waiting for a crew' : ''}. Open one">${k > 1 ? k + ' at ' : ''}${lvlWord(b)}${b.up || b.queued ? ' ↑' : ''}</button>`,
            )
            .join(
              '',
            )}${l.some((b: any) => b.lvl < cap) ? `<span class="muted">can go to L${cap}</span>` : ''}${capNote}${map}</div>`
        : `<div class="bk-lvl"><span class="bk-bar" aria-hidden="true"><i style="width:${Math.round((Math.min(top.lvl, cap) / Math.max(1, cap)) * 100)}%"></i></span><span>${top.lvl ? `Level ${top.lvl} of ${cap}` : 'Being built'}</span>${capNote}${map}</div>`;
    return `<div class="bk"><button class="bk-main" data-act="tile" data-v="${(next || top).i}" aria-label="Open ${esc(nameOf(t, top))}">${sprite(t, top.lvl)}<span class="bk-txt"><b>${esc(nameOf(t, top))}${n > 1 ? ` <span class="bk-n">×${n}</span>` : ''}${grownInto(top) ? ` <span class="bk-n">· ${esc(grownInto(top))}</span>` : ''}</b><span class="muted">${esc(bldShort(t))}</span></span></button>${lv}${step || held ? `<div class="bk-foot">${step || ''}${held ? `<span class="muted bk-held">${esc(held)}</span>` : ''}</div>` : ''}${fnRows(t)}</div>`;
  };
  const todo = (t: string) => {
    const need = B[t].need || 0,
      lock = hqL() < need,
      room = count(t, c) < maxN(t, c),
      price = cost(t, 1);
    const can = !lock && room && !!free && !shortOf('build', t, price) && !queueFull();
    return `<div class="bk new">${sprite(t, 1)}<span class="bk-txt"><b>${esc(nameOf(t))}</b><span class="muted">${esc(bldShort(t))}</span></span><span class="bk-act">${lock ? `<span class="muted bk-held">HQ level ${need}</span>` : !room ? `<span class="muted bk-held">Upgrade the ${office} first</span>` : `<button class="btn sm bk-go alt" data-act="needBuild" data-v="${t}" ${can ? '' : 'disabled'}>Build · ${money(price)}</button>${shortHTML(shortOf('build', t, price))}`}</span></div>`;
  };
  const tabs =
    (S.cities || []).length > 1
      ? `<div class="bk-tabs" role="tablist" aria-label="Your cities">${S.cities
          .map((x: any) => {
            const k = S.cities.indexOf(x),
              n = S.b.filter((b: any) => Math.floor(b.i / PLOT) === k).length;
            return `<button class="ctab ${x === c ? 'on' : ''}" role="tab" aria-selected="${x === c}" data-act="bldCity" data-v="${esc(x)}">${esc(x)} · ${n}</button>`;
          })
          .join('')}</div>`
      : '';
  const lot = !free ? parcels(c).filter((p: any) => !landOwned(c).includes(p))[0] : null,
    open = lack.filter((t) => hqL() >= (B[t].need || 0)),
    later = lack.filter((t) => hqL() < (B[t].need || 0)),
    report = S.returnReport;
  /* the rows are made first, so the heading can say once how many of them have reached this HQ's limit */
  const haveHTML = have.map(row).join('');
  const body = `${M.want && B[M.want] ? stuckHTML(M.want, M.stuck, free) : ''}${queuePanel()}
  <h3 class="bk-h">What you have</h3>${cappedN ? `<p class="muted bk-cap">${cappedN === 1 ? 'One is' : cappedN + ' are'} at the top level this ${office} allows. Upgrade the ${office} to take ${cappedN === 1 ? 'it' : 'them'} further.</p>` : ''}<div class="bks">${haveHTML}</div>
  ${open.length ? `<h3 class="bk-h">Not built yet</h3>${!free ? `<p class="muted">No free plot in ${esc(c)}.${lot ? ` <button class="btn sm" data-act="landFor" data-v="${esc(lot)}">Buy land · ${money(landCost(c, lot))}</button>` : ''}</p>` : ''}<div class="bks">${open.map(todo).join('')}</div>` : ''}
  ${later.length ? `<h3 class="bk-h">Opens later</h3><div class="bks">${later.map(todo).join('')}</div>` : ''}
  <div class="bk-more">${campusLink()}${E.industryInfo() ? '<button class="btn alt sm" data-act="ops" style="min-height:44px">Operations</button>' : ''}${S.clim ? '<button class="btn alt sm" style="min-height:44px" data-act="yearOpen">Founder year</button>' : ''}</div>
  ${report ? `<details class="lesson"><summary>Last time away · ${report.mins} min</summary><ul>${report.items.map((x: string) => `<li>${esc(x)}</li>`).join('')}</ul><p>Company months paused. Your decisions are still yours.</p></details>` : ''}
  <button class="btn alt" data-act="close">Close</button>`;
  return `<h2>Buildings</h2><p class="muted bk-sum">${esc(c)} · ${mine.length} built · ${free} free plot${free === 1 ? '' : 's'} · ${crews} of ${S.builders} crew${S.builders === 1 ? '' : 's'} free</p>${tabs}${reserve >= 0 ? `<p class="bk-note">${S.cash > reserve ? `${money(S.cash - reserve)} is` : 'Nothing is'} free to build with${S.cash > reserve ? '' : ' right now'}. One month of costs (${money(reserve)}) always stays in the bank.</p>` : ''}${body}`;
}
/* A needed building with nowhere to go: say what is in the way and offer the way out. */
function stuckHTML(t: string, why: string, free: number) {
  const c = vcity(),
    lot = why === 'land' && !free ? parcels(c).filter((p: any) => !landOwned(c).includes(p))[0] : null,
    hq = S.b.find((b: any) => b.t === 'hq' && cityOf(b.i) === c);
  return `<div class="need-here" role="status"><p><b>${
    why === 'land'
      ? `There is no free plot in ${esc(c)} for a ${esc(bname(t))}.`
      : `${esc(c)} already has as many ${esc(bname(t))} buildings as its ${c === S.city ? 'HQ' : 'office'} allows.`
  }</b>${
    why === 'land'
      ? lot
        ? `<button class="btn sm" data-act="landFor" data-v="${esc(lot)}">Buy land · ${money(landCost(c, lot))}</button>`
        : '<span class="muted">All the land here is yours and built on. Upgrade what you have.</span>'
      : hq
        ? `<button class="btn sm" data-act="tile" data-v="${hq.i}">Open the ${c === S.city ? 'HQ' : 'office'}</button>`
        : ''
  }</p></div>`;
}
/* ---------- One live priority on the campus and its opening screen ---------- */
import { founderFocus, cashReview, filingQueue, handOver, quickFiling } from './founder-focus.ts';
function campusFocus() {
  let first;
  try {
    first = E.needSpots()?.[0];
  } catch {}
  return founderFocus(S, E.runwayM(), first, E.energyInfo());
}
function nowHTML() {
  if (!S || S.phase !== 'hq') return '';
  const focus = campusFocus();
  /* the works, when last month's work there went badly: its own line, beside whatever else is pressing. On a phone the
     building chips and the signs over the buildings are not shown, so this is the way in. */
  let w: any = null;
  try {
    w = E.worksInfo();
  } catch {}
  const works =
    w && w.sign === 'trouble'
      ? `<button class="now-item" data-act="tile" data-v="${w.i}"><b>${esc(bname(w.t))} · ${esc(w.title)}</b><span class="now-two">Last month · ${esc(w.last?.summary || '')}</span><span>Go in →</span></button>`
      : w && w.sign === 'short'
        ? `<button class="now-item" data-act="tile" data-v="${w.i}"><b>${esc(bname(w.t))}</b><span class="now-two">Today · ${esc(w.now)}</span><span>Go in →</span></button>`
        : '';
  if (!focus) return works ? `<div class="now-strip" role="status">${works}</div>` : '';
  /* the same two needs come back every month in a grown company: offer to hand them over, where they are read */
  const O = E.ordersInfo(),
    hand =
      !O.hire && !O.build && hqL() >= 5 && S.clim
        ? '<button class="now-item" data-act="ordersOn"><span>The same upkeep, every month. Your team can do it and keep nine months of cash.</span><b>Let the team handle hiring and upgrades</b></button>'
        : '';
  const target = esc(focus.messageId || focus.page || '');
  /* the store's sign lasts a few days, so it comes first; last month's trouble can wait its turn */
  const first = w && w.sign === 'short';
  return `<div class="now-strip" role="status">${first ? works : ''}<button class="now-item" data-act="${focus.action}" data-v="${target}"><b>${esc(focus.title)}</b><span>${esc(focus.detail)}</span><span>${focus.link} →</span></button>${first ? '' : works}${hand}</div>`;
}
function hudHTML() {
  const ph = S.phase;
  if (ph === 'intro')
    return ''; /* every founder starts from their own background now (laid off, quit, student...), so the start screen does not assume a layoff */
  if (ph === 'over') return '';
  const chp = chapter(),
    vc = ph === 'hq' ? vcity() : S.city,
    vp = CITYP[vc] || {};
  const gi = ph === 'hq' ? goalInfo(S) : null,
    gpill = gi
      ? `<span class="pill ${gi.done ? 'good' : ''}" title="Goal of the month: reward ${esc(money(gi.rw))}">${esc(gi.text)} · ${gi.done ? 'done' : Math.round(gi.p * 100) + '%'}</span>`
      : '';
  const extra = climPill() + gpill,
    nx = (extra.match(/class="pill/g) || []).length;
  return `${SLOT !== 'main' ? `<span class="pill slot-pill" data-act="compete" role="button" tabindex="0" title="Tap: switch company">${SLOT === 'season' ? '🏁' : '🤝'} ${(SLOT_NAME as any)[SLOT]}</span>` : ''}${monthsPill()}${nx ? `<span class="hud-more${HUDALL ? ' open' : ''}">${extra}</span><button class="pill hud-tog" data-act="hudAll" aria-expanded="${HUDALL}">${HUDALL ? 'Show less' : `${nx} more status${nx === 1 ? '' : 'es'}`}</button>` : ''}`;
}
let HUDALL = false;
/** Small moments (first revenue, payday...) shown as messages above the month's decision, not as pop-ups. */
function notesHTML() {
  const n = (S.notes || []).slice(-2);
  if (!n.length) return '';
  return `<div class="notes">${n.map((x: any) => `<div class="note"><span class="muted">${esc(x.title)}</span>${(x.lines || []).map(([w, t]: any) => `<p><b><!--nolt-->${esc(w === 'you' ? S.name || 'You' : castName(S, w))}<!--/nolt-->:</b> ${esc(t)}</p>`).join('')}</div>`).join('')}</div>`;
}
/* Daily months (engine: AL). A pill in the header, and a "that's today" panel when they run out. */
function climPill() {
  const c = E.climateInfo();
  if (!c || S.phase === 'over') return '';
  return `${c.season ? `<span class="pill" title="${esc(c.seasonNote)}">${esc(c.season)}</span>` : ''}<span class="pill clim-${c.k}" title="${esc(c.text + ' ' + c.demand + ' ' + c.rivalText + (c.rivalType ? ` ${c.rivalName} is a ${c.rivalType}: ${c.rivalTypeText}` : ''))}">${esc(c.title)}</span>`;
}
/* when today's months come back, in the player's own clock */
const backAt = (m: any) => {
  try {
    return new Date(now() + m.inMs).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  } catch (e) {
    return 'tomorrow';
  }
};
function monthsPill() {
  const m = E.monthsInfo(now());
  if (!m.on || S.phase === 'over') return '';
  const A = `data-act="monthsHelp" role="button" tabindex="0"`;
  if (m.free)
    return `<span class="pill" ${A} title="Tap: how game months work">🗓 ${m.freeLeft} starter month${m.freeLeft === 1 ? '' : 's'} left</span>`;
  return m.ok
    ? `<span class="pill" ${A} title="Tap: how game months work">🗓 ${m.left} month${m.left === 1 ? '' : 's'} ready</span>`
    : `<span class="pill warn-pill" ${A} title="Tap: what to do while you wait">🗓 Next month at ${esc(backAt(m))}</span>`;
}
let DJ: any = null,
  EVSEEN: any = null,
  CHO: any = null;
const INR = (v: any) => money(v);
/* The between-months mini-games (negotiation, sprint, project team, city visits, skill games) were switched off with the month limit and have been removed. This notice is what is left of that screen. */
function playHTML(_v?: any) {
  return '<h2>While you wait</h2><p class="muted">Nothing is waiting right now. Your next month arrives on its own.</p><div class="row"><button class="btn alt" data-act="close">Close</button></div>';
}
function dayHTML() {
  return playHTML(DJ?.v || 'rdaily');
}
const cap1 = (t: any) =>
  String(t || '')
    .charAt(0)
    .toUpperCase() + String(t || '').slice(1);

function wwInfo(): any {
  return null;
} /* the waiting screen is gone with the daily month limit */
/* The commitment belongs on the card. Explain how it played out afterwards. */
function prepTerms(o: any) {
  return o.id === 'none' ? '' : esc(wwCost(o.cost));
}
function wwCost(c: any) {
  const p = [];
  if (c.cash) p.push(`Costs ${INR(-c.cash)}`);
  if (c.morale) p.push(`Team morale ${c.morale > 0 ? '+' : '−'}${Math.abs(c.morale)}`);
  return p.length ? p.join(' · ') : 'Free';
}
/* The year in review: the numbers for the financial year that just closed, how they compare, and what to get ready for. */
function yearEndHTML(M: any) {
  const yr = (v: any) => (M.months >= 12 ? v : Math.round((v / M.months) * 12)),
    up = (a: any, b: any) => (b > 0 ? Math.round(((a - b) / b) * 100) : null),
    g = M.prev ? up(yr(M.rev), M.prev.rev) : null,
    du = M.users - M.users0;
  const row = (l: any, v: any, cls = '', sub = '') =>
    `<div><span class="muted">${l}</span><b class="${cls}">${v}</b>${sub ? `<small class="muted">${sub}</small>` : ''}</div>`;
  const H = M.hook,
    pr = S.prep,
    mine = H && pr && pr.at === (S.hook && S.hook.at) ? pr.k : null,
    bad = H && H.kind === 'threat';
  const hook = !H
    ? ''
    : `<section class="ww-card ww-prep ${bad ? 'bad' : 'good'}"><h3>The year ahead</h3><p class="ww-hook">${esc(cap1(String(H.t).replace(/^Coming up: /, '')))}</p>${
        !H.opts.length
          ? ''
          : mine && mine !== 'none'
            ? `<p class="ww-done">✓ Prepared: ${esc((H.opts.find((o: any) => o.id === mine) || {}).l || '')}</p><p class="muted small">${bad ? 'It may not come at all now. If it does, ' : 'When it comes, '}your risky calls in it are likelier to work.</p>`
            : mine === 'none'
              ? `<p class="muted small">You chose to wait and see.</p>`
              : `<p class="muted small">How do you get ready?</p><div class="ww-opts">${H.opts.map((o: any) => `<button class="ww-opt" data-act="prepGo" data-v="${o.id}"><b>${esc(o.l)}</b><small>${prepTerms(o)}</small></button>`).join('')}</div>`
      }</section>`;
  return `<h2>${esc(String(M.fy).replace('-', '\u2011'))} in review</h2><p class="muted">${M.months >= 12 ? 'A full year' : `${M.months} months`} of ${esc(S.co)}. Your company is saved, so this is a good place to stop for today, or keep going.</p>
 <div class="stat2 ye-stats">${row('Revenue', money(M.rev), '', g != null ? `${g >= 0 ? 'up' : 'down'} ${Math.abs(g)}% on last year` : '')}${row(M.pbt >= 0 ? 'Profit' : 'Loss', money(Math.abs(M.pbt)), M.pbt >= 0 ? 'pos' : 'neg', M.tax ? `income tax ${money(M.tax)}` : '')}${row('Cash in bank', money(M.cash), M.cash < 0 ? 'neg' : '', M.runway >= 99 ? 'paying for itself' : `${runwayLabel(M.runway)} of runway`)}${row(goods() ? 'Customers' : 'Users', fmt(M.users), '', `${du >= 0 ? '+' : '−'}${fmt(Math.abs(du))} this year`)}${row('Team', fmt(M.heads))}${M.best ? row('Best month', money(M.best.rev), '', esc(M.best.m)) : ''}</div>
 ${hook}<div class="row"><button class="btn" data-act="close">Start the next year</button><button class="btn alt" data-act="fin">Open Finances</button></div>`;
}
/* The business chain (lib/engine/chain.ts): every kind of company has its own. Tap a stage, question the partners, sign one. */
let CHV: any = {};
function chainCardHTML() {
  let c: any = null;
  try {
    c = E.chainInfo(S);
  } catch (e) {}
  if (!c) return '';
  const n = c.stages.length;
  return `<section class="ch-teaser"><div><b>Your business chain</b><p class="muted">${c.done < n ? `${c.done} of ${n} set up. The rest runs on ad hoc deals.` : `All ${n} stages signed.`}</p></div><button class="btn sm ${c.done < n ? '' : 'alt'}" data-act="chain">${c.done < n ? 'Set it up' : 'Review'}</button></section>`;
}
function chainHTML() {
  let c: any = null;
  try {
    c = E.chainInfo(S);
  } catch (e) {}
  if (!c)
    return '<h2>Your business chain</h2><p class="muted">Available from your third month, once the company is running.</p><div class="row"><button class="btn alt" data-act="close">Close</button></div>';
  const pct = (v: any) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v)}`;
  if (CHV.st) {
    const st = c.stages.find((x: any) => x.id === CHV.st);
    if (st) {
      return `<h2>${esc(st.t)}</h2><p class="case-story">${esc(st.q)}</p><p class="muted">Their pitch is what they want you to hear. Ask to find out the rest: <b>${st.left}</b> question${st.left === 1 ? '' : 's'} left for this stage.</p>
  ${st.o
    .map((o: any, i: any) => {
      const mine = st.signed === i,
        cost = o.cost + (st.signed != null && !mine ? st.brk : 0);
      return `<section class="ch-opt ${mine ? 'on' : ''}"><h3>${esc(o.n)}${mine ? ' <span class="tag">Signed</span>' : ''}</h3><p class="ch-pitch">“${esc(o.d)}”</p>
   ${
     Object.keys(o.known).length
       ? `<dl class="ch-qa">${Object.entries(o.known)
           .map(([q, a]: any) => `<dt>${esc(c.qs[+q])}</dt><dd>“${esc(a)}”</dd>`)
           .join('')}</dl>`
       : ''
   }
   ${mine && o.real ? `<p class="ch-real">What you got: margin ${pct(o.real.m)} points, growth ${pct(o.real.g)}%.${st.fails ? ` Let you down ${st.fails} time${st.fails === 1 ? '' : 's'}.` : ''}${st.lock ? ` Contract runs ${st.lock} more month${st.lock === 1 ? '' : 's'}.` : ''}</p>` : ''}
   ${st.left > 0 && c.qs.some((_: any, q: any) => o.known[q] == null) ? `<div class="ch-ask">${c.qs.map((t: any, q: any) => (o.known[q] != null ? '' : `<button class="btn alt sm" data-act="chainAsk" data-v="${st.id}:${i}:${q}">${esc(t)}</button>`)).join('')}</div>` : ''}
   ${
     mine
       ? `<div class="row"><button class="btn alt sm" data-act="chainBackup" data-v="${st.id}" aria-pressed="${st.bk}">${st.bk ? '✓ Backup partner kept warm' : 'Keep a backup partner warm'}<small>${st.bk ? `Costs 1 point of margin. Covered you ${st.saved} time${st.saved === 1 ? '' : 's'}. Tap to drop.` : 'Costs 1 point of margin. If they fail, the backup steps in.'}</small></button></div>`
       : `<p class="ch-deal-h">${st.signed != null ? 'Switch to them' : 'Sign them'}${cost ? ` for ${money(cost)}` : ''}, on which terms?</p><div class="ch-deals">${c.deals.map((d: any, k: any) => `<button class="btn ${k ? 'alt' : ''} sm" data-act="chainSign" data-v="${st.id}:${i}:${k}" ${S.cash < cost ? 'disabled' : ''}>${esc(d.n)}<small>${esc(d.d)}</small></button>`).join('')}</div>${S.cash < cost ? `<p class="muted small">You need ${money(cost)} in the bank.</p>` : ''}${st.signed != null && st.brk ? `<p class="muted small">Includes ${money(st.brk)} for breaking your current contract early.</p>` : ''}`
   }</section>`;
    })
    .join('')}
  <div class="row sheet-foot"><button class="btn alt" data-act="chain">Back to the chain</button><button class="btn alt" data-act="close">Close</button></div>`;
    }
  }
  const fx = c.fx,
    m = Math.round(fx.m * 100),
    g = Math.round((fx.g - 1) * 100);
  const ai = c.ai
    .map((a: any) => {
      const ask = CHV.cut === a.r;
      return `<section class="ch-ai"><h3>${esc(a.n)} <span class="tag ${a.fit}">AI fit here: ${a.fit}</span></h3><p class="muted">${a.people} ${a.people === 1 ? 'person' : 'people'}${a.agents ? ` · agents doing the work of ${a.agents}` : ''}${a.tools ? ' · team uses AI tools' : ''}. ${esc(a.why)}</p>
  ${
    ask
      ? `<div class="story warn"><b>Let ${a.half} ${a.half === 1 ? 'person' : 'people'} go?</b><p>Severance ${money(a.sev)} now. You save about ${money(a.save)} a month. Morale drops, and the team remembers how you did it.</p><div class="row"><button class="btn sm" data-act="aiCutYes" data-v="${a.r}">Yes, replace them with agents</button><button class="btn alt sm" data-act="chain">Keep the team</button></div></div>`
      : `<div class="row">${a.tools ? '' : `<button class="btn alt sm" data-act="aiTools" data-v="${a.r}" ${a.people < 1 || S.cash < a.train ? 'disabled' : ''}>Train the team on AI tools (${money(a.train)})<small>Nobody leaves. Each person gets more done.</small></button>`}<button class="btn alt sm" data-act="aiCut" data-v="${a.r}" ${a.half < 1 ? 'disabled' : ''}>Replace half with AI agents<small>${a.half < 1 ? 'Needs at least two people' : `${a.half} ${a.half === 1 ? 'person leaves' : 'people leave'} · saves ${money(a.save)} a month`}</small></button></div>`
  }</section>`;
    })
    .join('');
  return `<h2>Your business chain</h2><p class="muted">How a ${esc(String(c.sector).toLowerCase())} company really runs: who you depend on at each step. ${c.done ? `So far: margin <b>${pct(m)} points</b>, growth <b>${pct(g)}%</b>.` : 'Each choice moves your margin and growth every month.'}</p>
 <ol class="ch-line">${c.stages
   .map((st: any, i: any) => {
     const o = st.signed != null ? st.o[st.signed] : null;
     return `<li class="${o ? 'on' : ''}${st.fails ? ' warn' : ''}"><button data-act="chainSt" data-v="${st.id}"><span class="ch-n">${i + 1}</span><span class="ch-b"><b>${esc(st.t)}</b><span>${o ? esc(o.n) : 'Not set up: ad hoc deals'}</span>${o ? `<small>${o.real ? `margin ${pct(o.real.m)} · growth ${pct(o.real.g)}%` : ''}${st.fails ? ` · let you down ${st.fails}×` : ''}${st.bk ? ' · backup ready' : ''}${st.lock ? ` · ${st.lock} mo left on contract` : ''}</small>` : `<small>${esc(st.q)}</small>`}</span><span class="ch-go" aria-hidden="true">›</span></button></li>`;
   })
   .join('')}</ol>
 ${c.phase === 'hq' ? `<h3>People and AI agents</h3><p class="muted">AI agents can now do much of this work. Where they fit depends on your kind of business.${c.aiCost ? ` You pay ${money(c.aiCost)} a month for AI.` : ''}</p>${ai}` : ''}
 <div class="row sheet-foot"><button class="btn alt" data-act="close">Close</button></div>`;
}
/* While months refill: the useful things that still work, so a player is never stuck staring at a stopped game. */
/* This week on Runway: the same event for everyone, until Monday. */
function worldRowHTML() {
  let w;
  try {
    w = E.worldInfo(now());
  } catch (e) {
    return '';
  }
  if (!w || (!w.pick && !w.mid)) return '';
  const d = Math.max(1, Math.ceil((w.ends - now()) / 864e5));
  return `<div class="cmp-row world-row"><div><b>🌍 This week: ${esc(w.n)}</b><br><span class="muted">${w.pick ? `You chose: ${esc(w.pick)}. ` : 'Every founder on Runway faces this one. '}A new one in ${d} day${d > 1 ? 's' : ''}.</span></div>${w.mid ? `<button class="btn sm" data-act="inbox">Decide</button>` : ''}</div>`;
}
/* How the game reads you: habits learned from what you do, and what each one is making likelier. */
function habitsHTML() {
  let h;
  try {
    h = E.habitsInfo();
  } catch (e) {
    return '';
  }
  if (!h || !h.length)
    return `<section class="brainr reads"><b>How the game reads you</b><p class="muted small">Play a few months and the game starts learning your habits: how you treat cash, people, risk and promises. They will shape what happens to you.</p>${tapsHTML()}</section>`;
  const EVN: any = {
    money: 'money trouble',
    rival: 'rival attacks',
    people: 'resignations',
    support: 'customer complaints',
    media: 'press attention',
  };
  const good = h.filter((x) => x.tone === 'good'),
    bad = h.filter((x) => x.tone === 'bad'),
    mixed = h.filter((x) => x.tone === 'mixed'),
    flat = h.filter((x) => !x.tone);
  const lc = (t: any) => t.charAt(0).toLowerCase() + t.slice(1),
    join = (a: any) => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]);
  const head =
    good.length || bad.length
      ? `${good.length ? join(good.slice(0, 2).map((x) => lc(x.says))) : ''}${good.length && bad.length ? ', but ' : ''}${bad.length ? join(bad.slice(0, 2).map((x) => lc(x.says))) : ''}.`
      : mixed.length
        ? `${join(mixed.slice(0, 2).map((x) => lc(x.says)))}.`
        : 'No strong habits yet. The game is still watching.';
  /* radar of every learned habit */
  const R = 72,
    cx = 130,
    cy = 100,
    N = h.length,
    pt = (i: any, r: any) => {
      const a = -Math.PI / 2 + (i * 2 * Math.PI) / N;
      return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
    };
  const radar =
    N >= 3
      ? `<svg class="reads-radar" viewBox="0 0 260 200" role="img" aria-label="Your habits as a shape: ${h.map((x) => `${x.n} ${x.v} out of 100`).join(', ')}">
  ${[0.35, 0.68, 1].map((f) => `<polygon class="ring ${f === 0.35 ? 'lo' : f === 0.68 ? 'hi' : ''}" points="${h.map((_, i) => pt(i, R * f).join(',')).join(' ')}"/>`).join('')}
  ${h.map((_, i) => `<line class="spoke" x1="${cx}" y1="${cy}" x2="${pt(i, R)[0]}" y2="${pt(i, R)[1]}"/>`).join('')}
  <polygon class="you" points="${h.map((x, i) => pt(i, R * Math.max(0.06, x.v / 100)).join(',')).join(' ')}"/>
  ${h
    .map((x, i) => {
      const [px, py] = pt(i, R * Math.max(0.06, x.v / 100));
      return `<circle class="dot t-${x.tone || 'flat'}" cx="${px}" cy="${py}" r="3.5"/>`;
    })
    .join('')}
  ${h
    .map((x, i) => {
      const [lx, ly] = pt(i, R + 14);
      return `<text x="${lx}" y="${ly}" text-anchor="${Math.abs(lx - cx) < 8 ? 'middle' : lx > cx ? 'start' : 'end'}" dominant-baseline="middle">${esc(x.short)}</text>`;
    })
    .join('')}</svg>`
      : '';
  const tr = (x: any) =>
    x.trend >= 6
      ? '<span class="tr up" title="Rising">▲</span>'
      : x.trend <= -6
        ? '<span class="tr down" title="Falling">▼</span>'
        : '';
  const card = (
    x: any,
  ) => `<div class="read t-${x.tone || 'flat'}"><div class="read-top"><b>${esc(x.says)}</b>${tr(x)}</div><div class="read-bar"><i style="width:${x.v}%"></i></div>
  ${x.effect.length ? `<p class="read-fx">${x.effect.map((f: any) => `<span class="fx ${f.more ? 'more' : 'less'}">${f.more ? 'More' : 'Fewer'} ${EVN[f.ev] || f.ev}</span>`).join('')}</p>` : ''}${x.tip ? `<p class="read-tip">${x.tone === 'bad' ? 'To change it: ' : ''}${esc(x.tip)}</p>` : ''}</div>`;
  const shaping = [...bad, ...good, ...mixed];
  const H2 = head.charAt(0).toUpperCase() + head.slice(1);
  return `<section class="brainr reads"><b>How the game reads you</b><p class="reads-head">${esc(H2)}</p>
  <div class="reads-grid">${radar}<div class="reads-list">${shaping.length ? `<p class="muted small">Shaping your game right now</p>${shaping.map(card).join('')}` : ''}</div></div>
  ${flat.length ? `<p class="muted small reads-flat">Still forming: ${flat.map((x) => `<span class="chip-s">${esc(x.n)}</span>`).join(' ')}</p>` : ''}
  <p class="muted small">Learned from what you actually do in the game, the calls and the work while you wait. Recent moves count more, so you can change how the game sees you.</p>${tapsHTML()}</section>`;
}
function tapsHTML() {
  const t = S && S.tapsV === 2 && S.taps;
  if (!t) return '';
  const n = t.reduce((a: any, b: any) => a + b, 0);
  if (n < 20) return '';
  const L = [
    'Money',
    'Inbox',
    'Team and people',
    'Buildings',
    'Market and rivals',
    'Learning',
    'Advice and desk',
    'Stories and next month',
  ];
  const rows = t
    .map((v: any, i: any) => ({ n: L[i], p: Math.round((v / n) * 100) }))
    .filter((x: any) => x.p > 0)
    .sort((a: any, b: any) => b.p - a.p);
  return `<div class="taps"><b>Where your attention goes</b><p class="muted small">From your last ${fmt(n)} taps. What you never look at, the game notices too.</p>${rows.map((x: any) => `<div class="tap-r"><span>${esc(x.n)}</span><span class="tap-b"><i style="width:${x.p}%"></i></span><span>${x.p}%</span></div>`).join('')}</div>`;
}
function waitHTML(m: any) {
  return `<h2>Next month at ${esc(backAt(m))}</h2>${S.hook && S.hook.t ? `<p class="case-story">${esc(S.hook.t)}</p>` : ''}<p>Your company waits for you: one new month arrives every ${m.everyH || 3} hours, and up to ${m.max} save up. Meanwhile:</p>
 <div class="cmp-list">${(S.inbox || [])
   .filter((x: any) => x.rt && x.c && !x.res)
   .map((x: any) =>
     x.ans != null
       ? `<div class="cmp-row live-row"><div><b>📨 ${esc(x.title)}</b><br><span class="muted">You answered: ${esc(x.c[x.ans].l)}. Their reply comes by ${esc(backAt({ inMs: Math.max(0, (x.wait || 0) - now()) }))}.</span></div></div>`
       : `<div class="cmp-row live-row"><div><b>⏰ ${esc(x.title)}</b><br><span class="muted">Decide by ${esc(backAt({ inMs: Math.max(0, x.rt - now()) }))}. If you don't answer: ${esc(x.c[x.def != null ? x.def : x.c.length - 1].l)}.</span></div><button class="btn sm" data-act="inbox">Decide</button></div>`,
   )
   .join('')}${worldRowHTML()}
 ${SLOT !== 'season' ? `<div class="cmp-row"><div><b>Season run</b><br><span class="muted">A second company with its own months, racing everyone this season.</span></div><button class="btn alt sm" data-act="slotGo" data-v="season">Open</button></div>` : ''}
 ${SLOT !== 'main' ? `<div class="cmp-row"><div><b>Your own company</b><br><span class="muted">It has its own months.</span></div><button class="btn alt sm" data-act="slotGo" data-v="main">Open</button></div>` : ''}
 <div class="cmp-row"><div><b>Demo day and leagues</b><br><span class="muted">Back other founders' companies, see your league table.</span></div><button class="btn alt sm" data-act="compete">Compete</button></div>
 <div class="cmp-row"><div><b>Inbox</b><br><span class="muted">Replies and filings don't need a new month. Building and hiring finish in real time.</span></div><button class="btn alt sm" data-act="close">OK</button></div></div>`;
}
/* One clear explanation of the daily months, from the pill, the coach and the first time the day runs out. */
function monthsHTML() {
  const m = E.monthsInfo(now());
  if (!m.on)
    return `<h2>Game months</h2><p>Play as many months as you like.</p><div class="row"><button class="btn" data-act="close">Got it</button></div>`;
  const now0 = m.free
    ? `You have <b>${m.freeLeft} starter month${m.freeLeft === 1 ? '' : 's'}</b> left, free of the daily count.`
    : m.ok
      ? `You have <b>${m.left} month${m.left === 1 ? '' : 's'}</b> ready to play${m.inMs ? `; the next arrives at ${esc(backAt(m))}` : ''}.`
      : `<b>Your months are used up for now.</b> The next one arrives at <b>${esc(backAt(m))}</b> (in <b class="gate-t" data-at="${now() + m.inMs}">${fmtLeft(m.inMs)}</b>).`;
  return `<h2>How game months work</h2><p>${now0}</p>
 <ul><li>Your first ${m.freeMi || 5} months are free to play straight through.</li><li>After that you have a bank of up to <b>${m.max} months</b>. <b>One new month arrives every ${m.everyH || 3} hours</b>, about ${m.day} a day if you drop in a few times.</li><li>Today's <b>founder case</b> (three quick questions) earns a bonus month.</li><li>Cash, revenue and customers change <b>only when a month passes</b>. When the day's months are done, the numbers wait for you.</li></ul>
 <p><b>What keeps going in the meantime:</b> buildings under construction, new hires serving their notice, filings and investor due diligence all finish in real time. You can also answer your inbox, do the Desk jobs, hire, build and set prices for next month.</p>
 <p class="muted">Why: real companies don't move a year in an evening. A few months a day gives you time to think about each decision, like a founder would.</p>
 <div class="row"><button class="btn" data-act="close">Got it</button></div>`;
}
/* Things worth doing while the clock is paused: real work, not filler. */
/* game time left, in words: the clock only runs while months are being played, so seconds would look frozen */
function clkLeft(dt: any) {
  if (!(dt > 0)) return 'any moment now';
  const m = E.monthsInfo(now()),
    locked = m && m.on && !m.ok;
  if (locked) {
    /* waits keep running in real time while months are paused */ const sec = Math.ceil(dt / (S.speed || 1));
    return sec < 90 ? `in about ${sec} seconds` : `in about ${Math.ceil(sec / 60)} minutes`;
  }
  const mo = Math.ceil(dt / 120);
  return mo <= 1 ? 'within this month' : `in about ${mo} months`;
}
function waitDoHTML() {
  const o = E.opsInfo(),
    u = inboxUnread(),
    items = [];
  if (o && o.open.length) items.push(['ops', "⚙️ Solve today's operations problem"]);
  if (u) items.push(['inbox', `📬 Answer ${u} message${u === 1 ? '' : 's'}`]);
  if (DLM && DLM.dilemma && DLM.mine == null) items.push(['dlmGo', "🤔 Today's founder dilemma"]);
  if (S.phase === 'hq') items.push(['fin', '📈 Run the forecast and plan next month']);
  {
    const W = wwInfo();
    if (W && W.left)
      items.unshift([
        'dayOpen',
        W.prep && W.prep.opts.length && !W.prep.mine
          ? '🔮 Get ready for what is coming next month'
          : `💬 ${W.left} thing${W.left > 1 ? 's' : ''} waiting for you: team chat and your next-month call`,
      ]);
  }
  {
    let w = null;
    try {
      w = E.worldInfo(now());
    } catch (e) {}
    if (w && w.mid) items.unshift(['inbox', `🌍 This week: ${w.n}`]);
  }
  if (S.phase === 'hq') items.push(['team', '🧑‍💼 Line up your next hires']);
  items.push(['compete', '⚔️ Compete: friends, season run, team']);
  items.push(['playbook', "📘 Founder's Playbook"]);
  return `<div class="wait-do"><b>While you wait</b>${items
    .slice(0, 5)
    .map(([a, t]) => `<button class="btn alt sm" data-act="${a}">${t}</button>`)
    .join('')}</div>`;
}
function dayDoneHTML(m: any) {
  return `<div class="gate day-done"><div><span class="muted">Next month arrives in</span><b class="gate-t" data-at="${now() + m.inMs}">${fmtLeft(m.inMs)}</b></div>${(() => {
    const W = wwInfo();
    return W && W.left ? `<button class="btn" data-act="dayOpen">While you wait (${W.left})</button>` : '';
  })()}<button class="btn ${wwInfo() && wwInfo().left ? 'alt' : ''}" data-act="monthsHelp">What can I do meanwhile?</button>${adsOn() && m.ad && ME && ME.wallet && ME.wallet.ads && ME.wallet.ads.skip > 0 ? `<button class="btn alt" data-act="ad" data-v="skip">Watch an ad for one more month</button>` : ''}</div>
${waitDoHTML()}
 <p class="muted gate-note">Real companies don't move a year in an evening. ${m.day} new months unlock every day, and days you miss are saved (up to ${m.max} months). Meanwhile, check your Finances or the Playbook.</p>
 <div class="row"><button class="btn alt sm" data-act="fin">Open Finances</button><button class="btn alt sm" data-act="playbook">Founder's Playbook</button></div>`;
}
/* ---------- the early months: co-founder terms, month result, decision card, your own move ---------- */
import { launchCost } from '../engine/launch-cost.ts';
import { contractTerms } from './choice-terms.ts';
import { fit, readAll } from './decide-fit.ts';
import { feedRows } from './feed-rows.ts';
function partnerTerms(join: boolean) {
  const p = E.hiringPreview();
  if (!p) return join ? 'Give up 40% equity' : 'Keep all equity';
  const time = join ? p.after : p.before;
  const runway = time === null ? 'Profitable' : time < 1 ? 'Under 1 month left' : runwayLabel(time, true) + ' left';
  /* Each option names what it gives as well as what it costs. The card used to show only the price of a co-founder
    (40%, a salary, months of runway) and nothing she brings, so going solo looked like the only sane answer. */
  const gives = join ? 'One of you sells while the other builds' : 'You sell and build alone';
  return (
    (join ? '60% yours · you pay ' + money(p.monthly) + '/mo' : '100% yours · no new pay') +
    '<br>~ ' +
    runway +
    (gives ? '<br>' + gives : '')
  );
}
function inspectionNotice() {
  const list = E.garageInspections();
  if (!list.length) return '';
  return (
    '<div class="rw-inspections">' +
    list
      .map((r) => {
        const id = firstMissing(r.id),
          waiting = pend(id);
        return `<button class="filing-next" data-act="reg" data-v="${esc(id)}"><b>${esc(r.name)}</b>
   <small>${r.active ? 'Risk this close' : 'No fine this close'} · ${money(r.amount)} possible fine</small>
   <span>${waiting ? 'Waiting for ' : 'Next step · '}${esc(RG(id).name)}${waiting ? '' : ' · ' + money(regCost(RG(id)))}</span></button>`;
      })
      .join('') +
    '</div>'
  );
}
function payPreview(role?: string, about = '') {
  const x = E.hiringPreview(role);
  if (!x) return '';
  const months = (n: number | null) => (n === null ? 'Cash covers costs' : n < 1 ? 'Under 1 month' : runwayLabel(n));
  return `<details class="lesson pay-preview" data-lesson="pay-${role || 'founder'}">
  <summary>${role ? 'What changes if they join?' : 'What does a co-founder cost, and bring?'}</summary>
  ${about ? `<p class="pay-about">${about}</p>` : ''}
  <dl class="lesson-ledger">
   ${role ? `<dt>One-time fee if accepted</dt><dd>${money(x.fee)}</dd>` : ''}
   <dt>Change in payroll / month</dt><dd>${money(x.monthly)}</dd>
   ${x.notice ? `<dt>Joining soon / month</dt><dd>${money(x.notice)}</dd>` : ''}
   <dt>${x.notice ? 'Runway after pending hires join' : 'Runway now'}</dt><dd>${months(x.before)}</dd>
   <dt>Runway with hire</dt><dd>${x.cash < 0 ? 'Fee exceeds cash' : months(x.after)}</dd>
  </dl>
  ${
    role
      ? ''
      : `<p>A second founder sells and builds while you do the other: more ${esc(U().toLowerCase())} every month, on top of your own growth. The team starts with more energy and a little more attention.</p>`
  }
  ${Math.abs(x.salary - x.monthly) > 1 ? '<p>Total payroll also reflects changes in support staffing and tool costs.</p>' : ''}
  <p>${role ? 'Pay starts after notice. The estimate deducts the fee and uses a full month of payroll at today’s rates.' : 'Equity changes your ownership. Salary changes how long your cash lasts.'} Revenue and other costs stay fixed in this estimate.</p>
 </details>`;
}
function cashLesson(r: any) {
  if (!r) return '';
  const change = r.end - r.start;
  const explain =
    r.net > 0 && change < 0
      ? 'The company made a profit, but cash fell. Check debt repayments and other cash movements.'
      : r.fund > 0
        ? 'Funding adds cash without counting as sales.'
        : r.sal > r.rev
          ? 'Sales didn’t cover payroll this month, even before operating costs.'
          : r.net < 0
            ? 'Revenue is what you earned from sales. Profit is what remains after costs.'
            : 'Compare profit with the change in cash. Financing, timing and non-cash costs can make them differ.';
  return `<details class="lesson" data-lesson="cash-${esc(r.m)}">
  <summary>Where did the cash go?</summary>
  <dl class="lesson-ledger">
   <dt>Opening cash</dt><dd>${money(r.start)}</dd>
   <dt>Revenue</dt><dd>${money(r.rev)}</dd>
   <dt>Payroll</dt><dd>${money(-r.sal)}</dd>
   <dt>Operating costs</dt><dd>${money(-r.ops)}</dd>
   ${r.fund ? `<dt>Funding received</dt><dd>${money(r.fund)}</dd>` : ''}
   <dt>Other cash movements</dt><dd>${money(change - r.rev + r.sal + r.ops - (r.fund || 0))}</dd>
   <dt>Closing cash</dt><dd>${money(r.end)}</dd>
  </dl>
  <p>${explain}</p><button class="btn alt sm" data-act="fin">Open finances</button>
 </details>`;
}
function garageTeam() {
  if (!S.firstOrder || S.phase !== 'garage') return '';
  const p = S.firstHireId && (S.ppl || []).find((x: any) => x.id === S.firstHireId);
  if (p) {
    const waiting = (S.inbox || []).find((m: any) => m.pid === p.id && !m.res);
    if (waiting)
      return `<button class="filing-next" data-act="inbox">${String(waiting.title || '').startsWith(p.n) ? '' : esc(p.n) + ' · '}${esc(waiting.title)}</button>`; /* their own messages already open with their name */
    const memory = p.mem?.[p.mem.length - 1];
    const line =
      S.mi === p.mi
        ? p.pr
          ? '“I wrote it on the back of receipt #001. In six months I get to lead a launch.”'
          : '“Thanks for being straight with me. Let’s get that first customer back.”'
        : null;
    return `<details class="lesson" data-lesson="garage-employee" ${line ? 'open' : ''}>
   <summary>${esc(p.n)} · Employee #001 · Trust ${p.trust}/100${p.pr ? ' · ' + (p.pr.due > S.mi ? 'Promise due in ' + (p.pr.due - S.mi) + ' mo' : 'Promise due') : ''}</summary>
   ${line ? '<p>' + esc(line) + '</p>' : ''}
   <p>At 55 trust, ${esc(p.n)} can lead introductions from ${esc(S.firstOrder.buyer)} when HQ opens.</p>
   <p>${esc(rn(p.role))} · ${esc(p.tr)} · ${p.xp || 0} XP</p>
   ${p.pr ? `<p>Promised ${esc(p.pr.what)} · ${esc(dstr(p.pr.due))}</p>` : memory ? `<p>“You ${esc(memory.m)}.”</p>` : ''}
  </details>`;
  }
  const info = E.firstHireInfo();
  if (!info) return '';
  const runway = (n: number | null) => (n === null ? 'costs covered' : runwayLabel(n, true));
  const { pay } = info,
    blocked = pay.after != null && pay.after < 1;
  return `<details class="lesson pay-preview" data-lesson="garage-interview">
  <summary>${info.choices.length > 2 ? 'A former teammate applied · ' : ''}Interview your first ${esc(info.title.toLowerCase())} · ${money(pay.salary)}/mo</summary>
  <p>Garage runway ${runway(pay.before)} → ${runway(pay.after)}. Salary starts next month.</p>
  ${blocked ? '<p>Hiring would leave less than a month of runway. You can revisit this after the next sale.</p>' : ''}
  ${info.choices
    .map(
      (q: any, i: number) => `<div class="story"><b>${esc(q.n)} · ${esc(q.label)}</b>
    <p>“${esc(q.quote)}”</p>${q.label === 'Former teammate' ? `<p class="muted">${esc(q.strength)}</p>` : ''}
    ${
      blocked
        ? ''
        : `<div class="choices">
     <button class="btn" data-act="firstHire" data-v="${i}|1|${S.mi}">Hire · Promise a launch lead role in six months</button>
     <button class="btn alt" data-act="firstHire" data-v="${i}|0|${S.mi}">Hire without a promise</button></div>`
    }
  </div>`,
    )
    .join('')}
 </details>`;
}
/* ---------- One ready filing, using the same fee and action as the full form ---------- */
function nextFiling(playbook = false) {
  const due = dueList();
  if (!due.length || (S.phase !== 'garage' && S.phase !== 'hq')) return '';
  const shown = playbook ? [] : E.garageInspections().map((r) => firstMissing(r.id));
  const { ready, waiting } = filingQueue(due, firstMissing, pend, shown);
  const id = ready[0] || waiting[0];
  const task = id && RG(id);
  if (!task) return '';
  const cost = regCost(task);
  const available = !done(id) && !pend(id) && (task.req || []).every(done);
  const name = id === 'dsc' ? 'Digital signature' : id === 'name' ? 'Company name approval' : task.name;
  /* several routine forms at once are the CA's work, not the founder's: the same fees, one tap, and no quiz to learn from */
  const all = handOver(
    S.country,
    ready,
    S.cash,
    (x) => regCost(RG(x)),
    (x) => !done(x) && !pend(x) && (RG(x).req || []).every(done),
  );
  if (all)
    return `<div class="story"><b>${all.ids.length} forms are ready</b>
   <p>${esc(all.ids.map((x) => RG(x).name).join(', '))}.</p>
   <p>Your CA can file them together. Cash after filing · ${money(S.cash - all.bill)}</p>
   <div class="row"><button class="btn sm" data-act="fileAll" data-v="${esc(all.ids.join(','))}">Hand them to your CA · ${all.bill ? money(all.bill) : 'free'}</button>
   <button class="btn alt sm" data-act="reg" data-v="${esc(all.ids[0])}">Do them yourself, with the quizzes</button></div></div>`;
  if (quickFiling(S.country, id, S.cash, cost, available)) {
    const wait = task.mo ? ` · Approval in ${task.mo} game month${task.mo === 1 ? '' : 's'}` : '';
    return `<div class="story"><b>${esc(name)}</b>
   <p>${esc(task.game)} Cash after filing · ${money(S.cash - cost)}${wait}</p>
   <div class="row"><button class="btn sm" data-act="file" data-v="${esc(id)}">${task.mo ? 'Apply' : 'File'} · ${cost ? money(cost) : 'free'}</button>
   <button class="btn alt sm" data-act="reg" data-v="${esc(id)}">Details &amp; quiz</button></div></div>`;
  }
  const label = pend(id)
    ? regStatus(task)[0]
    : id === 'incorp'
      ? 'Choose a structure'
      : isDue(task)
        ? 'Due now'
        : 'Required first';
  const gap = available && id !== 'incorp' && S.cash < cost ? ' · Short by ' + money(cost - S.cash) : '';
  return `<button class="filing-next" data-act="reg" data-v="${esc(id)}">${esc(label)} · ${esc(name)}${gap}</button>`;
}
/* a dollar business's month: how much was invoiced in dollars and at what rate (sector-profile.ts) */
function fxNote(r: any) {
  if (!r || !r.usd || !r.fx) return '';
  const d = Math.round((r.fx / 85 - 1) * 1000) / 10;
  return `Of which $${fmt(r.usd)} at ₹${r.fx} to the dollar${Math.abs(d) >= 0.5 ? ` (rupee ${d > 0 ? 'weaker' : 'stronger'} than ₹85: ${d > 0 ? '+' : ''}${d}% on dollar sales)` : ''}`;
}
function monthResult(o: any, action: string) {
  const r = lastRec(),
    delta = r ? r.end - r.start : null;
  const filing = nextFiling();
  const n = o.rep.nu - (o.rep.churn || 0);
  /* Show the commercial result alongside the month that produced it. */
  const race = raceHere();
  if (race)
    return `<div class="panel decision-card rc-panel">${decide(
      'race' + S.mi,
      `<div class="result-kicker muted">${esc(dstr(S.mi - 1))} · ${esc(o.pick)}</div><h2>${esc(o.t)}</h2>${o.luck ? `<p class="story-copy">${esc(o.luck)}</p>` : ''}${streetLine(homeNow(), turfKit)}${raceRoad(race, S.co, turfKit, !!homeNow())}<p class="rc-facts">Revenue ${money(o.rep.rev)} · cash ${delta == null ? '—' : (delta > 0 ? '+' : delta < 0 ? '−' : '') + money(Math.abs(delta))} this month</p>${energyStrip()}`,
      `<p class="rc-facts">${esc(race.review)}</p>${action}`,
    )}${inspectionNotice()}${o.rep.pen?.length ? `<div class="story warn"><b>Compliance costs</b>${o.rep.pen.map((p: any) => `<p>${esc(p)}</p>`).join('')}</div>` : ''}
    ${filing}
    <details class="lesson rc-more" data-lesson="race-${S.mi}"><summary>More about this month</summary>${moralePage(E.moraleBook(), esc, false, E.energyInfo() ? En.YOU : '')}${o.read ? `<section class="signs ${o.read.ok ? 'ok' : 'miss'}"><b>${esc(o.read.title)}</b><p>${esc(o.read.text)}</p>${fxChips(o.read.fx)}</section>` : ''}${fxChips(o.fx)}<p>${fmt(o.rep.nu)} new ${esc(U().toLowerCase())} · ${fmt(o.rep.churn || 0)} lost. Net profit ${r ? money(r.net) : '—'}.</p>${o.learn ? `<p class="takeaway">${esc(o.learn)}</p>` : ''}${garageTeam()}${cashLesson(r)}</details>
  </div>`;
  return `<div class="panel month-result">
  <div class="result-kicker">${esc(dstr(S.mi - 1))} · ${esc(o.pick)}</div>
  <h2>${esc(o.t)}</h2>
  ${streetLine(homeNow(), turfKit)}
  ${S.mi === 1 ? `<div class="result-next">${action}</div>` : ''}
  ${o.luck ? `<p>${esc(o.luck)}</p>` : ''}
  ${o.read ? `<section class="signs ${o.read.ok ? 'ok' : 'miss'}"><b>${esc(o.read.title)}</b><p>${esc(o.read.text)}</p>${fxChips(o.read.fx)}</section>` : ''}
  <div class="result-facts">
   <div>Revenue<b>${money(o.rep.rev)}</b></div>
   <div>Net profit<b class="${r?.net < 0 ? 'neg' : ''}">${r ? money(r.net) : '—'}</b></div>
   <div>Cash change<b class="${delta != null && delta < 0 ? 'neg' : ''}">${delta == null ? '—' : (delta > 0 ? '+' : '') + money(delta)}</b></div>
  </div>
  ${energyStrip()}
  ${o.rep.pay ? `<p class="muted small">Includes your ${money(o.rep.pay)} salary. You had only the evenings, so growth was slower.</p>` : ''}
  ${fxNote(r) ? `<p class="muted small">${esc(fxNote(r))}</p>` : ''}
  ${o.rep.pen?.length ? `<div class="story warn"><b>Compliance costs</b>${o.rep.pen.map((p: any) => `<p>${esc(p)}</p>`).join('')}</div>` : ''}
  ${S.cash < 0 ? '<p class="red">You are out of cash.</p>' : S.morale <= 0 ? '<p class="red">You have run out of energy.</p>' : ''}
  ${inspectionNotice()}
  ${garageTeam()}
  ${filing}
  ${S.mi !== 1 ? `<div class="result-next">${action}</div>` : ''}
  ${o.learn ? `<p class="takeaway">${esc(o.learn)}</p>` : ''}
  ${cashLesson(r)}
  ${moralePage(E.moraleBook(), esc, true, E.energyInfo() ? En.YOU : '')}
  <details class="lesson" data-lesson="growth-${S.mi}"><summary>Growth and decision effects</summary>
   ${fxChips(o.fx)}<p>${fmt(o.rep.nu)} new ${esc(U().toLowerCase())} · ${fmt(o.rep.churn || 0)} lost · ${n > 0 ? '+' : ''}${fmt(n)} net from monthly activity</p>
   <p>Monthly growth ${pctS(mom())}${yoy() != null ? ' · Annual growth ' + growS(yoy()) : ''}</p>
  </details>
  ${nudgeHTML()}
 </div>`;
}
function betweenMonths() {
  const messages = (S.inbox || []).filter((m: any) => m.c?.length > 1 && !m.res && m.ans == null);
  return `<p class="muted gate-note">File a registration or answer an open decision in your inbox to unlock the next month early.</p>
 <div class="row">${messages.length ? `<button class="btn sm" data-act="inbox">Reply in inbox · ${messages.length}</button>` : ''}
 <button class="btn alt sm" data-act="playbook">Review filings</button>
 <button class="btn alt sm" data-act="guideGo" data-v="fin:plan">Test a marketing budget</button></div>`;
}
// Inspect terms without spending cash. Only the existing choose action signs.
let draftDeal: { key: string; index: number } | null = null;
function dealKey() {
  return [S.co, S.mi, S.arcCard?.title, S.flags?.pilot].join('|');
}
/* ---------- next month cash preview ---------- */
function nextClose(change: number) {
  const { afterBills, debt } = E.fundingPreview(change);
  return `<small role="status">At current rates, estimated ${afterBills < 0 ? 'shortfall' : 'cash left'} after one month <b>${money(Math.abs(afterBills))}</b>${debt ? ' including ' + money(debt) + ' in repayments' : ''}.</small>`;
}
function angelPanel(card: any) {
  const selected = draftDeal?.key === dealKey() ? draftDeal.index : -1;
  const bid = card.c[selected];
  const labels = ['Original offer', 'Counter for less equity', 'Keep bootstrapping'];
  const cash = bid?.fx.fund || 0;
  const { months } = E.fundingPreview(cash);
  const share = (stake: number) => Math.round((S.own * (100 - stake)) / 10) / 10;
  return `<section class="rw-deal">
  <header>${card.angel ? faceSVG('partner-' + card.angel.id, 60, '', card.angel.name) : ''}<div><small>${card.angel ? esc(card.angel.name) + ' · Angel investor' : 'Angel investor · ' + esc(S.city)}</small><h2>${esc(card.title)}</h2></div></header>
  ${card.angel?.prompt ? '<p class="partner-quote">“' + esc(card.angel.prompt) + '”</p>' : ''}
  <p>${esc(card.text)}</p>
  <details class="lesson" data-lesson="angel-terms"><summary>How the investor priced this offer</summary>
   <p>Starting stake · 10%</p>${card.evidence.map((s: string) => `<p>${esc(s)}</p>`).join('')}
  </details>
  <div class="rw-bids">${card.c.map((c: any, i: number) => `<button type="button" data-act="bidPreview" data-v="${i}" aria-pressed="${selected === i}"><b>${labels[i]}</b><small>${esc(c.l)}</small></button>`).join('')}</div>
  ${
    bid
      ? `<div role="status">
    <p>${selected === 1 ? 'You ask for ' + money(cash) + ' for ' + bid.stake + '%. ' + (bid.odds ? 'This counter replaces the original offer.' : '“Those are my revised terms.”') : selected === 2 ? 'Your cash and ownership stay unchanged at signing.' : 'The funds arrive at signing.'}</p>
    <div class="result-facts"><div>Your stake<b>${S.own}% → ${share(bid.stake)}%</b></div><div>Cash at signing<b>${money(S.cash + cash)}</b></div><div>Est. runway<b>${months === null ? 'Costs covered' : runwayLabel(months, true)}</b></div></div>
    ${nextClose(cash)}
    <div class="rw-sign"><span>${cash ? 'Post-money value · ' + money(Math.round((cash * 100) / bid.stake)) : 'No new shares'}</span><button class="btn" data-act="choose" data-v="${selected}">${bid.odds ? 'Send the counteroffer' : cash ? 'Sign for ' + money(cash) : 'Decline funding'}</button></div>
   </div>`
      : '<small>Tap an offer to see its terms. Nothing is final until you sign.</small>'
  }
 </section>`;
}
function offerCard(card: any) {
  const selected = draftDeal?.key === dealKey() ? draftDeal.index : -1;
  const bid = card.c[selected];
  const labels: Record<string, string> = { paid: 'Cover it', small: 'Go small', split: 'Split costs' };
  const pitch: Record<string, string> = {
    paid: `“You cover ${launchCost(S.sector)} and we’ll bring the whole group.”`,
    small: '“We can start with a test group if you handle support.”',
    split: '“Half each? We can bring a smaller group and review the costs together.”',
  };
  const quote = bid
    ? pitch[bid.flag?.pilot] ||
      (bid.flag?.pilotClosed === 'expand'
        ? '“We can move ahead with the larger rollout.”'
        : '“We’ll revise the size of the order.”')
    : null;
  /* the money is exact, the rest is named: how much each brings is the month's news */
  const terms = (c: any) => `<span>${c.fx?.cash ? esc(money(c.fx.cash)) : 'No upfront cost'}</span>`;
  return `<section class="rw-deal">
  <header>${faceSVG('kabir', 46)}<div><small>Buyer · ${esc(S.city)} · ${card.pilotStep} of 2</small><h2>${esc(card.title)}</h2></div></header>
  <p aria-live="polite">${esc(quote || card.text)}</p>
  <div class="rw-bids">${card.c
    .map(
      (c: any, i: number) =>
        `<button type="button" data-act="bidPreview" data-v="${i}" aria-pressed="${selected === i}"><b>${esc(labels[c.flag?.pilot] || c.l)}</b><small>${terms(c)}</small></button>`,
    )
    .join('')}</div>
  ${bid ? `${nextClose(bid.fx?.cash || 0)}<div class="rw-sign"><span>Cash after this offer, before monthly costs <b>${money(S.cash + (bid.fx?.cash || 0))}</b></span><button class="btn" data-act="choose" data-v="${selected}">Confirm · ${esc(bid.l)}</button></div>` : `<small>Preview an offer before signing.</small>`}
 </section>`;
}
let sitePreview: any = null;
function settingUp() {
  const info = E.workplaceInfo(S);
  return info && !info.opened ? info : null;
}
function workplacePanel(info: any) {
  const { sites, site, areas } = info;
  /* the part of the city first; what it is like is said, never which one suits (systems/race.ts) */
  if (areas)
    return `<section class="panel decision-card rw-deal">
  <small>${esc(S.city)} · Day one</small><h2>${areas[0].n === areas[0].at ? `Where in ${esc(S.city)}?` : `Who will ${esc(S.co)} start with?`}</h2>
  <p>This is home: the city opens up from here as you grow.</p>
  <div class="choices">${areas.map((x: any, i: number) => `<button type="button" class="btn alt" data-act="area" data-v="${i}"><span>${esc(x.n)}<small>${esc(x.line)}${x.n === x.at ? '' : ` Your desk is in ${esc(x.at)}.`}</small></span></button>`).join('')}</div></section>`;
  const start = sitePreview?.company === S.co ? sitePreview.i : null;
  const selected = sites[start];
  const price = (s: any) => (s.cost ? money(s.cost) : 'Free');
  const blocked = selected?.cost > 0 && S.cash - selected.cost < Math.round(Math.max(0, burn()));
  if (site != null)
    return `<section class="panel decision-card rw-deal">
  <small>${esc(S.city)} · ${sites[site].name}</small>
  <h2>${esc(S.co)} is on the sign.</h2>
  <p>${esc(sites[site].opened)}</p>
  <div class="rw-sign"><span>Cash after setup <b>${money(S.cash)}</b></span>
  <button class="btn" data-act="doors">Open the doors</button></div></section>`;
  return `<section class="panel decision-card rw-deal">
  <small>${esc(S.city)} · Day one</small><h2>Where will ${esc(S.co)} start?</h2>
  <p aria-live="polite">${selected ? selected.detail : 'Choose your first location. Setup is a one-time cost.'}</p>
  <div class="rw-bids">${sites.map((s: any, i: number) => `<button type="button" data-act="sitePreview" data-v="${i}" aria-pressed="${start === i}"><b>${s.name}</b><span>${price(s)}</span></button>`).join('')}</div>
  ${
    selected
      ? `<div class="rw-sign"><span>${blocked ? 'One month of costs must stay in reserve.' : 'Cash after setup <b>' + money(S.cash - selected.cost) + '</b>'}</span>
   <button class="btn" data-act="workplace" data-v="${start}" ${blocked ? 'disabled' : ''}>Open here · ${price(selected)}</button></div>`
      : '<small>Pick a location to preview your remaining cash.</small>'
  }
 </section>`;
}
function orderPanel(offer: any) {
  const source = E.workplaceInfo(S)?.sites[S.workplace.site]?.source || 'A neighbour shared your number';
  return `<section class="panel decision-card rw-deal">
  <small>${esc(S.city)} · ${esc(source)}</small>
  <h2>${esc(offer.buyer)} wants to buy</h2>
  <p>“${esc(offer.request)}”</p>
  <div class="rw-sign"><span>1 ${esc(offer.unit)}</span><b>${money(offer.price)}</b></div>
  <div class="choices">
   <button class="btn alt" data-act="firstOrder" data-v="0|${offer.price}" ${S.morale <= 3 && S.priorChoice !== 'bootstrap' ? 'disabled' : ''}><span>${esc(offer.personal)}${S.morale <= 3 && S.priorChoice !== 'bootstrap' ? '<small>Too tired to help in person</small>' : ''}</span></button>
   <button class="btn alt" data-act="firstOrder" data-v="1|${offer.price}"><span>${esc(offer.standard)}</span></button>
  </div></section>`;
}
function firstReceipt() {
  const r = S.firstOrder;
  if (!r || S.mi !== 0) return '';
  return `<div class="story rw-receipt" role="status"><small>RECEIPT #001 · ${esc(S.co)} · ${esc(r.city)}</small>
  <p><b>${esc(r.buyer)} paid ${money(r.paid)}</b> · 1 ${esc(r.unit)}</p>
  <p>“${esc(r.reply)}”</p></div>`;
}
/* Keep special story transitions clear of the monthly race summary. */
function raceHere(): any {
  if (
    S.phase !== 'garage' ||
    !S.out ||
    (S.card === 'arc' && ['rival', 'crisis', 'angel'].includes(S.arcCard?.beat)) ||
    (mrr() >= GOALS[0].at && !unlockNeeds().length)
  )
    return null;
  try {
    return E.raceView();
  } catch {
    return null;
  }
}
function cardPanel() {
  const o = S.out;
  const setup = settingUp();
  if (setup) return workplacePanel(setup);
  const order = E.firstOrderInfo();
  if (order) return orderPanel(order);
  if (S.card === 'ai_wait')
    return `<div class="panel"><span class="tag pend">The game master is writing</span><h2 style="margin-top:6px">Something is brewing…</h2><p class="muted">This month's event is being written from your company's situation, your city and your past decisions.</p><div class="dots"><i></i><i></i><i></i></div></div>`;
  if (S.mv)
    return `<div class="panel"><span class="tag pend">Your move</span><h2 style="margin-top:6px">Playing it out…</h2><p>"${esc(S.mv)}"</p><div class="dots"><i></i><i></i><i></i></div></div>`;
  if (o)
    return monthResult(
      o,
      (() => {
        const md = E.monthsInfo(now());
        if (md.on && !md.ok && S.cash >= 0 && S.morale > 0) return dayDoneHTML(md);
        const gl = (S.gateAt || 0) - now();
        if (gl > 0 && S.cash >= 0 && S.morale > 0)
          return `<div class="gate"><div><span class="muted">Next month opens in</span><b class="gate-t" data-at="${S.gateAt}">${fmtLeft(gl)}</b></div>${adsOn() && ME && ME.wallet && ME.wallet.ads && ME.wallet.ads.skip > 0 ? `<button class="btn alt" data-act="ad" data-v="skip">Watch an ad to skip</button>` : ''}</div>${betweenMonths()}`;
        if (S.mi === 1 && S.flags?.priya && S.cash >= 0 && S.morale > 0)
          return `<p>${S.firstOrder?.personal ? esc(S.firstOrder.buyer) + ' referred a buyer. Three extra people are interested.' : 'A buyer in ' + esc(S.city) + ' wants a quote.'} Who pays for ${esc(launchCost(S.sector))}?</p><div class="referral-actions"><button class="btn alt" data-act="next" data-v="pilot">Pursue a contract</button><button class="btn alt" data-act="next">Skip the lead</button></div>`;
        return `<button class="btn" data-act="next">${S.cash < 0 || S.morale <= 0 ? 'See what happened' : mrr() >= GOALS[0].at && !unlockNeeds().length ? 'Unlock your campus' : S.card === 'arc' && S.arcCard?.beat === 'rival' && S.firstOrder ? 'Read ' + esc(S.firstOrder.buyer) + '’s message' : S.card === 'arc' && S.arcCard?.beat === 'crisis' ? 'Meet the investor' : 'Next month'}</button>`;
      })(),
    );
  const card = cardById(S.card);
  if (!card) return '';
  return `<div class="panel decision-card ${S.card === 'cofounder' ? 'rw-partner' : ''}">${firstReceipt()}${
    card.beat === 'angel' && card.evidence
      ? angelPanel(card)
      : card.pilotStep
        ? offerCard(card)
        : decide(
            (card.title || '') + '|' + ((S && S.mi) || 0),
            `${storyLead()}${card.live ? ' <span class="tag live">Live this week</span>' : card.ai ? ' <span class="tag pend">Written for your company</span>' : card.y ? ' <span class="tag">Real event</span>' : ''}${card.live && card.headline ? `<p class="muted">In the news: ${esc(card.headline)}</p>` : ''}<h2>${esc(card.title)}</h2>${arcHTML(card)}<p class="story-copy">${esc(card.text)}</p>${card.signs?.length ? `<div class="signs"><b>Three things you noticed. One means nothing.</b><ul>${card.signs.map((x: string) => `<li>${esc(x)}</li>`).join('')}</ul></div>` : ''}${S.cardWhy && !card.ai && !card.live && S.card !== 'arc' ? `<p class="why">${esc(S.cardWhy)}</p>` : ''}`,
            `<div class="choices">${shuf(card.c, (card.title || '') + '|' + ((S && S.mi) || 0))
              .map(([c, i]: any) => {
                const lock = c.need && !done(c.need),
                  first = card.c.findIndex((x: any) => !(x.need && !done(x.need)));
                return lock
                  ? `<button class="btn locked" data-act="reg" data-v="${esc(firstMissing(c.need))}">🔒 ${esc(c.l)}<small>Locked: needs ${esc(RG(c.need).name)}. Tap to see how to get it, or pick another option.</small></button>`
                  : `<button class="btn alt" data-act="choose" data-v="${i}"><span>${esc(E.choiceLabel(c))}${S.card === 'cofounder' ? `<small>${partnerTerms(c.fx?.own < 0)}</small>` : ''}</span>${gist(c, card.c)}${lock ? '' : choiceTag(c, undefined, card.c)}${(() => {
                      /* the surest cost of this choice against the bank balance */ const fs =
                          c.odds && c.win && c.lose ? [c.win.fx, c.lose.fx] : [c.fx],
                        cost = c.odds
                          ? Math.min(...fs.map((f: any) => (f && f.cash < 0 ? -f.cash : 0)))
                          : E.choiceSpend(c),
                        short = cost - Math.max(0, S.cash);
                      return cost > 0 && short > 0
                        ? `<small class="ev-short">More than you have in the bank: this would leave you ${money(short)} short.</small>`
                        : '';
                    })()}</button>`;
              })
              .join('')}</div>`,
          )
  }  ${S.card === 'cofounder' ? '<small>Estimated runway at current sales and costs. Choosing closes the month.</small>' : inspectionNotice()}
  ${
    /* The founder's own move sits right under the offered choices, and starts open until they have written one: it is the
        one thing here no other game has, and it was folded away at the bottom of the panel where new players never found it. */ aiAvailable &&
    S.aiOn
      ? `<details class="custom-move" data-card="${esc(String(S.card))}" ${!S.custom && wcLeft() > 0 ? 'open' : ''}><summary>${S.card === 'cofounder' ? 'Make a counteroffer' : 'Write your own move'} · ${wcLeft()} left</summary>${wildcardBox('mv', 'move', S.card === 'cofounder' ? 'Offer 25% and split customer calls' : wcExample())}</details>`
      : ''
  }
  ${S.card === 'cofounder' ? payPreview() : ''}
  ${S.mi === 0 ? '<button class="tour-link" data-act="tourGo">Show me around</button>' : ''}
  ${notesHTML()}</div>`;
}
/* a different, country-neutral example each month, so the box reads as an invitation, not a fixed suggestion */
function wcExample() {
  const X = [
    'Ask our first 50 customers what they would pay',
    'Run a referral week: a free month for each friend',
    'Pitch a local chain for a one-month pilot',
    'Freeze hiring for a quarter to stretch runway',
    'Hire a part-time growth marketer on commission',
    'Cut the smallest product line and double down',
  ];
  if (countryInfo(S).id === 'in') X.push('Partner with a college fest for free sampling');
  return 'e.g. ' + X[(S.mi || 0) % X.length];
}
/* An inbox decision answered in the founder's own words. The game reads the reply as the closest offered option and
   carries that option out in full, so nothing the words say can go missing; good wording lands a little better.
   Not on timed exchanges (their reply comes back later), and only while there is a Wildcard to spend. */
function ownReplyBox(m: any) {
  if (!(aiAvailable && S.aiOn) || m.rt || !m.c || m.c.length < 2 || wcLeft() <= 0) return '';
  const busy = MV && MVID === m.id;
  return `<details class="lesson own-reply" data-lesson="own-${esc(String(m.id))}"><summary>Or reply in your own words · ${wcLeft()} left</summary>
  <div class="row"><input id="mm-${esc(String(m.id))}" type="text" maxlength="200" placeholder="Say it your way" ${busy ? 'disabled' : ''}><button class="btn alt sm" data-act="moveMsg" data-v="${esc(String(m.id))}" ${busy ? 'disabled' : ''}>${busy ? 'Reading…' : 'Send'}</button></div>
  <p class="muted">Your reply is read as the closest option above, and that option happens in full. Well-chosen words land a little better.</p></details>`;
}
function wildcardBox(id: any, act: any, ph: any) {
  const n = wcLeft();
  if (ME && n <= 0)
    return `<div class="mymove"><b>Wildcards</b><p class="muted">You've played all your Wildcards today. They refill tomorrow.</p><div class="row">${adsOn() && ME.wallet.ads.wildcard > 0 ? `<button class="btn alt" data-act="ad" data-v="wildcard">Watch an ad for a Wildcard</button>` : ''}${ME.wallet.gems >= ME.prices.wildcard ? `<button class="btn alt" data-act="buyWc">Buy one · ${ME.prices.wildcard} gems</button>` : ''}</div></div>`;
  return `<div class="mymove"><label for="${id}">Your proposal${ME ? ` <span class="tag pend">${n} left today</span>` : ''}</label><div class="row"><input id="${id}" type="text" maxlength="200" placeholder="${esc(ph)}"><button class="btn alt" data-act="${act}">${id === 'mv' && S.card === 'cofounder' ? 'Send offer' : 'Play move'}</button></div><p class="muted">${id === 'mv' && S.card === 'cofounder' ? 'Negotiate ' + E.COF_STAKE.min + '–' + E.COF_STAKE.max + '% equity. Pay stays fixed. A rejected offer means going solo.' : 'AI weighs your company, city and previous decisions.'}</p></div>`;
}
function tickerHTML() {
  if (S?.phase === 'garage' || S?.phase === 'intro') return '';
  const seen: any = {},
    co = (t: any) =>
      String(t || '')
        .split(/ (?:launched|listed|raised|crossed|was|is|has|opened|hit|\()/)[0]
        .trim();
  const mine = NEWS.filter(
    (n: any) =>
      CITIES.includes(n.city) &&
      !/^(qa\b|test\b|testing\b|asdf|dummy\b)|\b(test co|qa test)\b/i.test(String(n.text || '')),
  ).filter((n: any) => {
    const k = co(n.text);
    if (seen[k]) return false;
    seen[k] = 1;
    return true;
  });
  if (!mine.length) return '';
  return `<b>Live</b>${mine
    .slice(0, 6)
    .map((n: any) => `<span>${esc(n.text)}</span>`)
    .join('')}`;
}
function cityTabs() {
  const cs = S.cities || [];
  return `<div class="cities maps" role="tablist" aria-label="Your city maps">${cs.map((c: any) => `<button class="ctab ${c === vcity() ? 'on' : ''}" role="tab" aria-selected="${c === vcity()}" data-act="goCity" data-v="${esc(c)}">${esc(c)}${c === S.city ? ' · HQ' : ''}</button>`).join('')}<button class="btn alt sm" data-act="world">${esc(countryInfo(S).name)} map</button></div>`;
}
function worldHTML() {
  const ci = countryInfo(S),
    bb = ci.bbox,
    GE = ci.geo || GEO,
    W2 = 360,
    H2 = 400,
    pt = (c: any) => {
      const g = GE[c] || [(bb[0] + bb[1]) / 2, (bb[2] + bb[3]) / 2];
      return [30 + ((g[1] - bb[2]) / (bb[3] - bb[2])) * (W2 - 60), 20 + ((bb[1] - g[0]) / (bb[1] - bb[0])) * (H2 - 40)];
    },
    hq = pt(S.city),
    live = S.cities || [];
  return `<h2>Your cities</h2><p class="muted">Tap a city you're live in to travel to its map. Launch a new city with the New city button in the company panel.</p>
 <svg viewBox="0 0 ${W2} ${H2}" class="world-map" role="img" aria-label="Your cities, by rough location"><rect x="0" y="0" width="${W2}" height="${H2}" rx="18" fill="#e8f3e2"/>
 ${live
   .filter((c: any) => c !== S.city)
   .map((c: any) => {
     const [x, y] = pt(c);
     return `<path d="M${hq[0]} ${hq[1]} Q ${(hq[0] + x) / 2} ${Math.min(hq[1], y) - 30} ${x} ${y}" stroke="#e8504a" stroke-width="2" stroke-dasharray="5 4" fill="none"/>`;
   })
   .join('')}
 ${CITIES.map((c) => {
   const [x, y] = pt(c),
     on = live.includes(c),
     me = c === S.city;
   return `<g ${on ? `data-act="goCity" data-v="${esc(c)}" role="button" tabindex="0" aria-label="Go to ${esc(c)}" style="cursor:pointer"` : ''}><circle cx="${x}" cy="${y}" r="${me ? 10 : on ? 8 : 5}" fill="${me ? '#ffc928' : on ? '#e8504a' : '#b9c6b1'}" stroke="#2f2a26" stroke-width="${on ? 2 : 1}"/><text x="${LEFTL.includes(c) ? x - 12 : x + 12}" y="${y + 4}" text-anchor="${LEFTL.includes(c) ? 'end' : 'start'}" font-size="${on ? 13 : 11}" font-weight="${on ? 800 : 500}" fill="${on ? '#2f2a26' : '#6b7a66'}">${esc(c)}${me ? ' (HQ)' : ''}</text></g>`;
 }).join('')}</svg>
 <p class="muted">Positions are approximate. Each city you launch gets its own map, office and land to build on.</p><button class="btn alt" data-act="close">Close</button>`;
}
/* ---------- seasons, gem packs, leagues, team companies, the daily run, careers, offers, rivals, the feed, duels ---------- */
function seasonHTML() {
  const c = vcity(),
    b = SEASON && SEASON.city === c ? SEASON : null;
  if (!b) return "<p>Loading this week's season…</p>";
  const hrs = Math.floor(b.endsIn / 3600),
    d = Math.floor(hrs / 24);
  const me = ME && ME.season && ME.season.rank && ME.season.rank.city === c ? ME.season.rank : null;
  return `<h2>${esc(c)} season · ${esc(b.season)}</h2><p class="muted">Ends in ${d ? d + 'd ' : ''}${hrs % 24}h. Points come from months played, rounds, city launches and quarterly beats. The board resets every Monday.</p>${me ? `<p><b>You: #${me.rank} with ${me.points} points</b></p>` : ''}
 ${b.board.length ? `<table class="hof"><thead><tr><th>#</th><th>Founder</th><th class="num">Points</th></tr></thead><tbody>${b.board.map((r: any, i: any) => `<tr><td>${i + 1}</td><td><b>${esc(str(r.display_name, 24))}</b><br><span class="muted">${esc(str(r.company, 24))}</span></td><td class="num">${r.points}</td></tr>`).join('')}</tbody></table>` : '<p>No points yet this week. Be first.</p>'}`;
}
function loadRzp() {
  return new Promise((res, rej) => {
    if (window.Razorpay) return res(window.Razorpay);
    const sc = document.createElement('script');
    sc.src = 'https://checkout.razorpay.com/v1/checkout.js';
    sc.async = true;
    sc.onload = () => res(window.Razorpay);
    sc.onerror = () => rej(new Error('load'));
    document.head.appendChild(sc);
  });
}
async function buyPack(sku: any) {
  if (PAYING) return;
  PAYING = true;
  renderModal();
  try {
    const o = await api('/api/payments/order', { sku });
    if (!o || !o.ok) return;
    let R: any;
    try {
      R = await loadRzp();
    } catch (e) {
      toast('Could not open the payment window. Check your connection and try again.');
      return;
    }
    await new Promise<void>((done) => {
      const rz = new R({
        key: o.key,
        order_id: o.orderId,
        amount: o.amount,
        currency: o.currency,
        name: 'Runway',
        description: `${o.gems} gems`,
        prefill: { email: o.email || '' },
        theme: { color: '#3d8bff' },
        handler: async (r: any) => {
          const v = await api('/api/payments/verify', r);
          if (v && v.ok) {
            if (ME && v.wallet) ME.wallet = v.wallet;
            toast(
              v.gems > 0 ? `+${v.gems} gems. Thank you for supporting Runway!` : 'Payment already added to your gems.',
            );
            snd('ok');
          } else loadMe();
          done();
        },
        modal: { ondismiss: () => done() },
      });
      rz.on('payment.failed', (f: any) => {
        toast((f && f.error && f.error.description) || 'Payment failed. You were not charged.');
      });
      rz.open();
    });
  } finally {
    PAYING = false;
    if (LM && LM.k === 'shop') renderModal();
  }
}
async function loadLeagues() {
  try {
    const r = await fetch('/api/leagues', { cache: 'no-store' });
    const j = await r.json().catch(() => ({}));
    LGS = r.ok ? j : { leagues: [], err: j.error || 'Leagues are not available right now.' };
  } catch (e) {
    LGS = { leagues: [], err: 'You seem to be offline.' };
  }
  if (LM && (LM.k === 'leagues' || LM.k === 'compete')) renderModal();
}
async function joinCode(c: any) {
  const j = await api('/api/leagues', { op: 'join', code: c });
  if (j && j.ok) {
    LGS = j;
    const i = (j.leagues || []).findIndex((l: any) => l.name === j.joined);
    LGOPEN = Math.max(0, i);
    LM = { k: 'leagues' };
    renderModal();
    toast(j.already ? `You're already in ${j.joined}.` : `You joined ${j.joined}.`);
    if (!j.already) snd('ok');
  }
}
async function shareLeague(code: any) {
  const l = ((LGS && LGS.leagues) || []).find((x: any) => x.code === code);
  const url = `${location.origin}/join/${code}`,
    text = `Join my startup league "${l ? l.name : 'Runway'}" on Runway. Who grows fastest this week? Code ${code}`;
  try {
    if (navigator.share) {
      await navigator.share({ title: 'Runway league', text, url });
      return;
    }
  } catch (e: any) {
    if (e && e.name === 'AbortError') return;
  }
  try {
    await navigator.clipboard.writeText(`${text}\n${url}`);
    toast('Invite link copied. Paste it in your group chat.');
  } catch (e) {
    toast(`Share this link: ${url}`);
  }
}
function pendingJoin() {
  let c = null,
    t = null;
  try {
    c = localStorage.getItem('runway_join');
    if (c) localStorage.removeItem('runway_join');
    t = localStorage.getItem('runway_team');
    if (t) localStorage.removeItem('runway_team');
  } catch (e) {}
  if (c) joinCode(c);
  if (t) {
    TMCODE = t;
    CMPTAB = 'team';
    A.compete();
  }
}
const lgMoney = (r: any) =>
  r.value == null
    ? '<span class="muted">Not started yet</span>'
    : esc(META[r.country] ? packMoney(META[r.country], r.value) : money(r.value));
const lgPct = (g: any) =>
  g == null
    ? '<span class="muted">–</span>'
    : `<span class="${g > 0 ? 'up' : g < 0 ? 'down' : 'muted'}">${g > 0 ? '+' : ''}${(g * 100).toFixed(g !== 0 && Math.abs(g) < 0.1 ? 1 : 0)}%</span>`;
const lgLeft = (ms: any) => {
  const d = Math.floor(ms / 864e5),
    h = Math.floor((ms % 864e5) / 36e5);
  return d > 0 ? `${d}d ${h}h` : `${h}h`;
};
/* Season runs: a fair race. Everyone who starts in a season shares one economy; growth in value decides it. */
function seasonRunHTML() {
  const R = SRUN;
  if (!R) return '<h3>Season run</h3><p class="muted">Loading the season…</p>';
  if (!R.available) return '';
  const end = lgLeft(R.endsIn || 0),
    me = R.me,
    top = (R.top || []).slice(0, 5);
  const btn =
    SLOT === 'season'
      ? `<button class="btn alt sm" data-act="slotGo" data-v="main">Back to my own company</button>`
      : me
        ? `<button class="btn sm" data-act="slotGo" data-v="season">Play my season company</button>`
        : `<button class="btn sm" data-act="slotGo" data-v="season">Start a season company</button>`;
  return `<h3>Season run</h3><p class="muted">${R.players || 0} founder${R.players === 1 ? '' : 's'} this season, ends in <b>${end}</b>. Everyone shares one economy; the biggest growth in company value wins.${R.lastChampion ? ` Last season: <b>${esc(R.lastChampion.name)}</b> (${esc(str(R.lastChampion.company || '', 22))}) grew ${lgPct(R.lastChampion.growth)}.` : ''}</p>
 ${me ? `<p>You are <b>#${me.rank}</b> of ${R.players} with ${lgPct(me.growth)}.</p>` : ''}${R.myLast ? `<p class="muted">Last season you finished #${R.myLast.rank} of ${R.myLast.of}.</p>` : ''}
 ${top.length ? `<table class="hof lg"><thead><tr><th>#</th><th>Founder</th><th class="num">Growth</th></tr></thead><tbody>${top.map((r: any, k: any) => `<tr class="${r.me ? 'me' : ''}"><td>${k + 1}</td><td><b>${esc(str(r.name, 20))}</b>${r.me ? ' <span class="tag">You</span>' : ''}<br><span class="muted">${esc(str(r.company || '', 22))}${r.ended ? ` · ${esc(r.ended === 'broke' ? 'went bankrupt' : r.ended === 'burnout' ? 'burned out' : r.ended === 'abandoned' ? 'gave up' : 'ended')}` : ''}</span></td><td class="num">${lgPct(r.growth)}</td></tr>`).join('')}</tbody></table>` : '<p class="muted">Nobody has started this season yet. Be first.</p>'}
 <div class="row">${btn}</div>`;
}
/* Co-founder mode: one company, two or three friends. */
const ROLE_N: any = { ceo: 'CEO', cto: 'CTO', coo: 'COO' },
  ROLE_D = {
    ceo: 'strategy, fundraising and the final say',
    cto: 'product, building and engineers',
    coo: 'money, hiring, prices and operations',
  };
function teamHTML() {
  const T = TEAM;
  if (T)
    return `<h3>Team company</h3><p><b>${esc(T.company || 'Your team company')}</b> · code <b>${esc(T.code || '')}</b></p><ul class="crew">${(T.crew || []).map((m: any) => `<li><b>${esc(m.n)}</b>${m.me ? ' <span class="tag">You</span>' : ''} · ${ROLE_N[m.r] || m.r} · ${Math.round(m.share)}% of the founders' shares</li>`).join('')}</ul>
  <div class="row">${SLOT === 'team' ? `<button class="btn alt sm" data-act="slotGo" data-v="main">Back to my own company</button>` : `<button class="btn sm" data-act="slotGo" data-v="team">Play the team company</button>`}${(T.crew || []).length < 3 ? `<button class="btn alt sm" data-act="teamShare">Invite a co-founder</button>` : ''}<button class="linkbtn" data-act="teamLeave">Leave</button></div>`;
  return `<h3>Build with friends</h3><p class="muted">Start a company together: you are the CEO, up to two friends join as CTO (${ROLE_D.cto}) and COO (${ROLE_D.coo}). You share the months and vote on the big decisions.</p>
 <div class="row"><button class="btn sm" data-act="slotGo" data-v="team">Start a team company</button></div>
 <div class="lg-forms"><div><label for="tmcode">Join a friend's company</label><div class="row"><input id="tmcode" maxlength="7" autocomplete="off" autocapitalize="characters" placeholder="Company code" value="${esc(TMCODE)}"><select id="tmrole"><option value="cto">as CTO</option><option value="coo">as COO</option></select><button class="btn alt sm" data-act="teamJoin">Join</button></div></div></div>`;
}
function teamModalHTML() {
  const T = TEAM || {},
    code = T.code || (TEAMINFO && TEAMINFO.code) || '';
  return `<h2>Your team company is ready</h2><p>Invite up to two friends to run it with you. They join from <b>Compete</b> with this code and pick a role:</p><p class="team-code">${esc(code)}</p><ul><li><b>CTO</b>: ${ROLE_D.cto}.</li><li><b>COO</b>: ${ROLE_D.coo}.</li></ul><p class="muted">Founders split the founders' shares equally. Big decisions (selling the company, going public, closing it) need a majority vote.</p><div class="row"><button class="btn" data-act="teamShare">Invite a co-founder</button><button class="btn alt" data-act="close">Later</button></div>`;
}
async function teamShare() {
  let code = (TEAM && TEAM.code) || (TEAMINFO && TEAMINFO.code);
  if (!code) {
    await loadTeam();
    code = TEAM && TEAM.code;
  }
  if (!code) {
    toast('Start a team company first, then invite your co-founders.');
    CMPTAB = 'team';
    LM = { k: 'compete' };
    renderModal();
    return;
  }
  const url = `${location.origin}/team/${code}`,
    text = `Start a company with me on Runway. Join as my co-founder: code ${code}`;
  try {
    if (navigator.share) {
      await navigator.share({ title: 'Runway co-founder', text, url });
      return;
    }
  } catch (e: any) {
    if (e && e.name === 'AbortError') return;
  }
  try {
    await navigator.clipboard.writeText(`${text}\n${url}`);
    toast('Invite copied. Paste it in a chat with your friend.');
  } catch (e) {
    toast(`Share this code: ${code}`);
  }
}
async function teamJoin(code: any, role: any) {
  const name = (ME && ME.founder && ME.founder.name) || (S && S.name) || 'Founder';
  const j = await api('/api/team', { op: 'join', code, role, name });
  if (j && j.ok) {
    toast(j.already ? 'You are already in this company.' : 'You joined as ' + (ROLE_N[role] || role) + '!');
    await loadTeam();
    switchSlot('team');
  } else if (j && j.error) toast(j.error);
}
/* Offers between friends: buying a league mate's company, or answering an offer for yours. */
/* An offer for your company: a small bar under the top bar (until you hide it), and a card at the top of the Inbox. */
let OFFHIDE = (() => {
  try {
    return JSON.parse(localStorage.getItem('offhide') || '[]');
  } catch (e) {
    return [];
  }
})();
/* Threat forecast: the real odds of the next event's kind, why, and one way to prepare. */
let FCOPEN = false;
/* What other founders did with the story you just answered: everyone's split, and how often each choice went well. */
function othersHTML() {
  const c = CHO;
  if (!c) return '';
  if (c.data == null) {
    if (!c.loading) {
      c.loading = 1;
      fetch('/api/choices?ev=' + encodeURIComponent(c.ev), { cache: 'no-store' })
        .then((r) => (r.ok ? r.json() : null))
        .then((j) => {
          c.data = j || { total: 0, rows: [] };
          const P = (S && S.pending) || LM;
          if (P && P.k === 'evout') render();
        })
        .catch(() => {
          c.data = { total: 0, rows: [] };
        });
    }
    return '';
  }
  const d = c.data;
  if (!d || d.total < 10)
    return d && d.total > 0
      ? `<p class="muted others-few">Only ${d.total} founder${d.total === 1 ? ' has' : 's have'} faced this so far. Check back later to see how everyone chose.</p>`
      : '';
  return `<div class="others"><b>What other founders did</b> <span class="muted">${d.total} founders faced this</span>${d.rows
    .slice(0, 4)
    .map(
      (r: any) =>
        `<div class="dlm-bar"><i style="width:${r.share}%"></i><span>${esc(r.c)}</span><b>${r.share}%</b></div>${r.wentWell > 0 && r.wentWell < 100 ? `<small class="muted">Went well for ${r.wentWell}% of them</small>` : ''}`,
    )
    .join('')}</div>`;
}
/* Live now: a real calendar moment every founder in the country is facing this week. */

/* after level 7 the HQ grows by the floor: three plans, each with what it gives and what it takes (lib/engine/tower.ts) */
/* what the company has earned to put on its campus: free, and only by doing things (lib/engine/keepsakes.ts) */
function keepsHTML() {
  const list = E.keepsNow();
  if (!list.length) return '';
  const open = list.filter((k) => k.up < k.have),
    done = list.filter((k) => k.up >= k.have);
  return `<section class="keeps"><h3>On your campus</h3>${open
    .map(
      (k) =>
        `<div class="keep new"><div><b>${esc(k.n)}${k.have > 1 ? ` <span class="muted">${k.up} of ${k.have} up</span>` : ''}</b><p>${esc(k.why)}</p></div><button class="btn sm" data-act="keep" data-v="${k.id}">Put it up</button></div>`,
    )
    .join('')}${done
    .map(
      (k) =>
        `<div class="keep"><div><b>${esc(k.n)}${k.have > 1 ? ` <span class="muted">× ${k.have}</span>` : ''}</b><p>${esc(k.next || k.why)}</p></div></div>`,
    )
    .join('')}</section>`;
}
function towerPanel() {
  const t = E.towerInfo();
  if (!t) return '';
  return `<section class="tower"><h3>${t.n ? `Your tower: ${t.n} floor${t.n === 1 ? '' : 's'}` : 'Build your tower'}</h3>
  <p class="muted">${t.n ? '' : 'Your HQ is complete, and the architects are not. '}There is no top floor. ${t.toLift} more floor${t.toLift === 1 ? '' : 's'} and your other buildings here can go to level ${8 + t.lift}.</p>
  ${t.n ? `<p><b>From the top down:</b> ${esc(t.built.slice(-8).reverse().join(', '))}${t.n > 8 ? `, and ${t.n - 8} more below` : ''}.</p>` : ''}
  ${
    t.wait
      ? `<p>The builders finish the last floor in <b>${t.wait} month${t.wait === 1 ? '' : 's'}</b>.</p>`
      : `<p>Floor ${t.n + 1} costs <b>${money(t.price)}</b>. Pick a plan:</p><div class="choices">${t.plans.map((p) => `<button class="btn alt" data-act="floor" data-v="${p.id}" ${t.can ? '' : 'disabled'}><span>${esc(p.l)}</span>${p.have ? `<small>${p.have} already built</small>` : ''}</button>`).join('')}</div>${t.can ? '' : `<p class="muted">You need ${money(t.price - S.cash)} more.</p>`}`
  }</section>`;
}
/* news that hit the whole trade and is still moving the running costs: what, how much, how long */
function tradeHTML() {
  const l = E.shocksNow();
  return l.length
    ? `<div class="calbar trade">${l.map((x: any) => `<span><b>${esc(x.n)}</b> <span class="muted">running costs ${x.pct > 0 ? '+' : '−'}${Math.abs(x.pct)}% · ${x.left} month${x.left === 1 ? '' : 's'} left</span></span>`).join('')}</div>`
    : '';
}
function calHTML() {
  let c = null;
  try {
    c = E.calInfo(now());
  } catch (e) {}
  if (!c) return '';
  return `<div class="calbar"><span>${c.icon} <b>Live now: ${esc(c.n)}</b> <span class="muted">${c.left <= 0 ? 'last day' : `${c.left} day${c.left === 1 ? '' : 's'} left`}</span></span>${c.msg && !c.msg.done ? `<button class="btn sm" data-act="inbox">Decide</button>` : ''}</div>`;
}
/* Runway Daily in the game: the same six-month puzzle for every player today (daily-run.ts). Up to three hours of
   work a month; every threat and opportunity shows its rule and whether your plan beats it, before you commit. */
let RD: any = null;
function rdKey() {
  return 'runway-daily-' + RDm.dayOf(Date.now()).ymd;
}
function rdStart(practice: any) {
  const d = RDm.dayOf(Date.now()),
    seed = practice ? (Math.random() * 4294967296) >>> 0 : d.seed;
  RD = {
    d,
    practice,
    sc: RDm.script(seed),
    s: RDm.withMrr(RDm.START()),
    picks: [],
    hist: [],
    log: [],
    done: false,
    saved: null,
  };
}
function rdSaved() {
  try {
    return JSON.parse(localStorage.getItem(rdKey()) || 'null');
  } catch (e) {
    return null;
  }
}
function rdHTML() {
  const back =
    '<div class="row sheet-foot"><button class="btn alt" data-act="dayOpen">Back</button><button class="btn alt" data-act="close">Close</button></div>';
  if (!RD) {
    const sv = rdSaved();
    if (sv)
      return `<h2>📅 Runway Daily #${RDm.dayOf(Date.now()).no}</h2><p>You played today. A new company tomorrow.</p><div class="rd-grid">${sv.hist.join('')}</div><pre class="rd-share">${esc(sv.share)}</pre><div class="row"><button class="btn" data-act="rdCopy">Copy result</button><button class="btn alt" data-act="rdPractice">Practice with a random company</button></div>${back}`;
    rdStart(false);
  }
  const R = RD,
    L = RDm.lakh;
  if (R.done) return rdEndHTML(back);
  const mp = R.sc.plan[R.s.m],
    pv = RDm.simulate(R.s, R.picks, mp),
    used = R.picks.reduce((a: any, k: any) => a + RDm.CARDS[k].h, 0),
    left = RDm.HOURS - used,
    run = (x: any) => {
      const n = RDm.monthly(x) - x.mrr();
      return n <= 0 ? 'Profitable' : (x.cash / n).toFixed(1) + ' mo';
    };
  const mt = (k: any, a: any, b: any, f: any) =>
    `<div class="rd-m"><small>${k}</small><b>${f(a)}</b>${Math.round(a) !== Math.round(b) ? `<i class="${b > a ? 'up' : 'dn'}">→ ${f(b)}</i>` : ''}</div>`;
  return `<h2>📅 ${R.practice ? 'Runway practice' : `Runway Daily #${R.d.no}`}</h2><p class="muted">${esc(R.sc.co[0])}: ${esc(R.sc.co[1])}, ${esc(R.sc.co[2])} · Month ${R.s.m + 1} of ${RDm.MONTHS}</p>
 <div class="rd-ms">${mt('Cash', R.s.cash, pv.s.cash, L)}${mt('Revenue a month', R.s.mrr(), pv.s.mrr(), L)}${mt('Customers', R.s.cust, pv.s.cust, (x: any) => Math.round(x))}${mt('Product', R.s.prod, pv.s.prod, (x: any) => Math.round(x))}${mt('Team', R.s.team, pv.s.team, (x: any) => Math.round(x))}<div class="rd-m"><small>Runway</small><b>${run(R.s)}</b><i>→ ${run(pv.s)}</i></div></div>
 <h3>This month</h3>${pv.res
   .map((r) => {
     const X = r.opp ? RDm.OPPS[r.k] : RDm.THREATS[r.k];
     return `<div class="rd-t ${r.opp ? 'opp' : ''} ${r.ok ? 'ok' : 'hit'}"><b>${r.opp ? '⭐' : '⚠️'} ${esc(X.n)}</b> <span class="rd-stamp">${r.opp ? (r.ok ? 'Will win' : 'Not taken') : r.ok ? 'Blocked' : 'Will hit'}</span><p>${esc(X.d)}</p></div>`;
   })
   .join('')}
 <h3>Your hand <span class="muted">${left} of ${RDm.HOURS} hours left</span></h3><div class="rd-hand">${mp.hand
   .map((k: any) => {
     const c = RDm.CARDS[k],
       on = R.picks.includes(k),
       dis = !on && c.h > left;
     return `<button class="rd-card ${on ? 'on' : ''}" data-act="rdPick" data-v="${k}" aria-pressed="${on}" ${dis ? 'disabled' : ''}><b>${esc(c.n)}</b><small>${c.h}h${c.now ? ` · ${L(c.now)}` : ''}</small><span>${esc(c.d)}</span></button>`;
   })
   .join('')}</div>
 <div class="row"><button class="btn" data-act="rdGo">End month ${R.s.m + 1}</button></div>${R.log.length ? `<ul class="rd-log">${R.log.map((x: any) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}${back}`;
}
function rdEndHTML(back: any) {
  const R = RD,
    L = RDm.lakh,
    dead = R.s.cash < 0,
    v = dead ? 0 : RDm.valuation(R.s),
    mine = Math.round((v * R.s.own) / 100);
  const share = `Runway ${R.practice ? 'practice' : 'Daily #' + R.d.no}: ${R.sc.co[0]}\n${R.hist.join('')}\n${dead ? 'Ran out of cash in month ' + R.s.m : `${L(v)} valuation, I own ${R.s.own}%`}\nrunwaygame.app`;
  if (!R.practice && !R.saved) {
    R.saved = 1;
    try {
      localStorage.setItem(rdKey(), JSON.stringify({ hist: R.hist, share }));
    } catch (e) {}
  }
  R.share = share;
  return `<h2>${dead ? 'Out of cash' : 'Six months done'}</h2><p>${dead ? `${esc(R.sc.co[0])} ran out of money in month ${R.s.m}.` : `${esc(R.sc.co[0])} has ${R.s.cust} customers and ${L(R.s.mrr())} a month in revenue.`}</p><p class="rd-big">${dead ? '₹0' : L(mine)}</p><p class="muted">${dead ? '' : `your ${R.s.own}% of a ${L(v)} company`}</p><div class="rd-grid">${R.hist.join('')}</div><pre class="rd-share">${esc(share)}</pre><div class="row"><button class="btn" data-act="rdCopy">Copy result</button><button class="btn alt" data-act="rdPractice">Practice with a random company</button></div><p class="muted">🛡️ every threat blocked, ⭐ opportunity won, 🔥 a threat hit, 💀 out of cash. A new company tomorrow.</p>${back}`;
}
/* Your career: the map across companies, where you live, and your playbook album. */
let CTAB = 'map';
function careerHTML() {
  const F = (ME && ME.founder) || {},
    inGame = S && (S.phase === 'garage' || S.phase === 'hq');
  const cur = inGame ? withFull(() => E.albumOf()) || [] : [],
    seen = new Set(),
    cards = [...(F.album || []), ...cur].filter((c) => c && !seen.has(c.id) && seen.add(c.id));
  const cm: any = careerMap({
    badges: F.badges || [],
    bestGoal: F.bestGoal || 0,
    best: F.best || null,
    level: F.level || 1,
    runs: F.runs || 0,
    cards: cards.length,
    crew: (F.crew || []).length,
    earned: F.earned || 0,
    now: inGame ? { badges: S.ach || [], goal: S.goal || 0 } : null,
  });
  const paper = inGame ? Math.max(0, ((S.val || 0) * (S.own || 0)) / 100) : 0,
    h = homeOf(F.earned || 0, paper);
  const tabs = `<div class="ctabs" role="tablist">${[
    ['map', 'Career map'],
    ['life', 'Your life'],
    ['album', `Playbook (${cards.length})`],
  ]
    .map(
      ([k, n]) =>
        `<button class="ctab ${CTAB === k ? 'on' : ''}" role="tab" aria-selected="${CTAB === k}" data-act="ctab" data-v="${k}">${n}</button>`,
    )
    .join('')}</div>`;
  let body = '';
  if (CTAB === 'map')
    body = `<p class="muted">${cm.done} of ${cm.total} stops, across every company you have run.${cm.next ? ' Your next stop is highlighted.' : ' You have done it all.'}</p>${cm.chapters.map((c: any, ci: any) => `<div class="cm-ch"><b>Chapter ${ci + 1}: ${esc(c.n)}</b><ol class="cm-stops">${c.stops.map((st: any) => `<li class="${st.done ? 'done' : cm.next && cm.next.id === st.id ? 'next' : ''}"><span class="cm-dot" aria-hidden="true">${st.done ? '✓' : cm.next && cm.next.id === st.id ? '➜' : ''}</span><span><b>${esc(st.n)}</b><br><span class="muted">${esc(st.d)}</span></span></li>`).join('')}</ol></div>`).join('')}`;
  else if (CTAB === 'life')
    body = `<div class="life"><div class="life-ic" aria-hidden="true">${h.icon}</div><div><b>You live in ${esc(h.n.charAt(0).toLowerCase() + h.n.slice(1))}</b><p>${esc(h.d)}</p><p class="muted">Taken home from exits: <b>${money(F.earned || 0)}</b>${paper ? ` · your shares today: ${money(paper)} on paper` : ''}.</p>${h.next ? `<p>Next: ${h.next.icon} <b>${esc(h.next.n)}</b>, about ${money(h.next.need)} more.</p>` : '<p>You have everything you need. What will you build next?</p>'}</div></div><p class="muted">Where you live follows what you take home when a company is sold or lists, plus a little of what your shares are worth while you run one.</p>`;
  else {
    const by: any = {};
    for (const c of cards) (by[c.a] = by[c.a] || []).push(c);
    body = cards.length
      ? SK_AREAS.filter((a) => by[a.k])
          .map(
            (a) =>
              `<div class="pb-area"><b>${esc(a.n)}</b> <span class="muted">${by[a.k].length} card${by[a.k].length === 1 ? '' : 's'}</span><div class="pb-cards">${by[
                a.k
              ]
                .slice(-12)
                .reverse()
                .map((c: any) => `<div class="pb-card"><small>${esc(c.ti || '')}</small><p>${esc(c.t)}</p></div>`)
                .join('')}</div></div>`,
          )
          .join('')
      : '<p>Every time a story ends with "What real founders do", the lesson becomes a card here. They stay with you across companies.</p>';
  }
  return `<h2>Your career</h2>${tabs}${body}<div class="row"><button class="btn alt" data-act="close">Close</button></div>`;
}
function threatHTML() {
  const f: any = E.forecastInfo();
  if (!f) return '';
  const a: any = f.list[0];
  let ss = 0;
  try {
    ss = (E.brainInfo() || {}).stress || 0;
  } catch (e) {}
  const easy =
    ss >= 70
      ? `<p class="fc-note fc-easy">🫂 Rough patch: the game is easing off on shocks for a while. Use it to steady the company.</p>`
      : '';
  return `<div class="fcast ${a.good ? 'good' : ''}"><button class="fc-head" data-act="fcTog" aria-expanded="${FCOPEN}"><span>${svgI(a.good ? '🌤️' : '⛈️')} Current outlook · <b>${esc(a.what)}</b> <span class="muted">(${chanceWord(a.pct)})</span></span><span class="muted">${FCOPEN ? 'Less' : 'Why?'}</span></button>${FCOPEN ? `<p class="fc-note">Based on ordinary events at current conditions. Scheduled stories can come first.</p><ul>${f.list.map((x: any) => `<li><b>${esc(x.what)}</b> <span class="muted">(${chanceWord(x.pct)})</span>${x.why ? ` because ${esc(x.why)}` : ''}. <span class="muted">${esc(x.prep)}</span></li>`).join('')}</ul><p class="muted fc-note">These are the real odds the game uses when it picks your next event. Change the company and the odds change.</p>` : ''}${easy}</div>`;
}
function offerBarHTML() {
  const o: any = OFFERS && (OFFERS.incoming || [])[0];
  if (!o || OFFHIDE.includes(o.id) || !S || S.phase === 'over') return '';
  return `<div class="offer-bar" role="status"><span>💼 <b>${esc(o.by)}</b> offers <b>${money(o.price)}</b> for ${esc(S.co)}</span><button class="btn sm" data-act="inbox">See offer</button><button class="btn alt sm offer-x" data-act="offHide" data-v="${esc(o.id)}" aria-label="Hide this offer">×</button></div>`;
}
function offersHTML() {
  const O = OFFERS;
  if (!O) return '';
  const inc = O.incoming || [],
    out = O.outgoing || [];
  if (!inc.length && !out.length) return '';
  return `<h3>Offers</h3><div class="cmp-list">${inc.map((o: any) => `<div class="cmp-row"><div><b>${esc(o.by)}</b> (${esc(str(o.company, 22))}) offers <b>${money(o.price)}</b> for your company.<br><span class="muted">${OFFACC === o.id ? 'Accepting ends this company: you sell it and your shares are paid out. Tap Accept again to confirm.' : 'Accepting sells your company and ends this game.'}</span></div><div class="row"><button class="btn ${OFFACC === o.id ? 'bad' : 'sellb'} sm" data-act="offerDo" data-v="accept:${esc(o.id)}">${OFFACC === o.id ? 'Yes, sell' : `Sell for ${money(o.price)}`}</button><button class="btn alt sm" data-act="offerDo" data-v="decline:${esc(o.id)}">Decline</button></div></div>`).join('')}${out.map((o: any) => `<div class="cmp-row"><div>You offered <b>${money(o.price)}</b> for ${esc(o.to)}'s ${esc(str(o.company, 22))}.<br><span class="muted">Waiting for their answer.</span></div><button class="btn alt sm" data-act="offerDo" data-v="withdraw:${esc(o.id)}">Withdraw</button></div>`).join('')}</div>`;
}
function offerHTML(m: any) {
  const v = m.value || 0,
    opts = [0.6, 0.8, 1, 1.25].map((f) => Math.round((v * f) / 1000) * 1000).filter((p) => p > 0);
  return `<h2>Make an offer</h2><p>Buy <b>${esc(m.name)}</b>'s company <b>${esc(m.company || '')}</b>. It is worth about <b>${money(v)}</b>; you have <b>${money(S.cash)}</b> in cash.</p><p class="muted">If they accept, you pay in cash and most of their customers move to ${esc(S.co)}. Their game ends with the sale. Offers below half or above three times the value are not allowed.</p>
 <div class="row">${opts.map((p) => `<button class="btn ${p <= S.cash ? 'alt' : 'alt dis'} sm" data-act="offerSend" data-v="${p}" ${p > S.cash ? 'disabled' : ''}>${money(p)}</button>`).join('')}</div>${opts[0] > S.cash ? `<p class="bad">You need at least ${money(opts[0])} in cash to make an offer. Grow, raise a round, or come back later.</p>` : ''}<div class="row" style="margin-top:10px"><button class="btn alt" data-act="close">Cancel</button></div>`;
}
/* Demo day: put your company up, back up to three others with 100 pretend points. */
function demoHTML() {
  const D = DEMO;
  if (!D) return '<h3>Demo day</h3><p class="muted">Loading demo day…</p>';
  if (!D.available) return '';
  const mineOk = S && SLOT === 'main' && (S.phase === 'hq' || (S.phase === 'garage' && E.arr() > 0)),
    t = D.table || [];
  return `<h3>Demo day</h3><p class="muted">Every week founders put their company up, and everyone backs up to three companies with 100 pretend points. The top three get a boost when the week ends (in ${lgLeft(D.endsIn || 0)}). You have <b>${D.left}</b> points left.${(D.lastWinners || []).length ? ` Last week: ${D.lastWinners.map((w: any, i: any) => `${['🥇', '🥈', '🥉'][i]} ${esc(w.name)} (${esc(str(w.company, 18))})`).join(', ')}.` : ''}</p>
 ${D.entered ? '<p>Your company is in this week.</p>' : mineOk ? '<div class="row"><button class="btn sm" data-act="demoEnter">Put my company up</button></div>' : ''}
 ${
   t.length
     ? `<div class="cmp-list">${t
         .slice(0, 10)
         .map(
           (r: any) =>
             `<div class="cmp-row"><div><b>${esc(str(r.company, 24))}</b>${r.me ? ' <span class="tag">You</span>' : ''}<br><span class="muted">${esc(r.name)} · ${esc(str(r.city, 16))} · ${esc(demoLine(r.pitch, r.country))}</span><br><span class="muted">${r.backing} points from ${r.backers} founder${r.backers === 1 ? '' : 's'}${r.mine ? ` · you: ${r.mine}` : ''}</span></div>${r.me ? '' : `<div class="row">${[10, 25, 50].map((a) => `<button class="btn alt sm" data-act="demoBack" data-v="${esc(r.key)}:${a}" ${a > D.left + (r.mine || 0) ? 'disabled' : ''}>+${a}</button>`).join('')}</div>`}</div>`,
         )
         .join('')}</div>`
     : '<p class="muted">No companies yet this week. Be the first to put yours up.</p>'
 }`;
}
function demoLine(p: any, c: any) {
  if (!p) return '';
  const m = (x: any) => (META[c] ? packMoney(META[c], x) : money(x));
  return `${p.stage || ''} · ${m(p.arr || 0)} a year · ${(p.growth || 0) >= 0 ? '+' : ''}${Math.round((p.growth || 0) * 100)}% a month · ${fmt(p.users || 0)} customers`;
}
/* Compete: one place for racing friends (leagues), the city's weekly board, and inviting people. */
import { handoverNote } from '../engine/customer-loyalty.ts';
import { pagesOf, pick, type Page } from './company-pages.ts';
function handoverHTML() {
  const h = S.handover;
  if (!h || S.phase !== 'hq') return '';
  const active = h.stage === 'open' || h.stage === 'lost';
  const title =
    h.stage === 'open' ? 'Customer handover' : h.stage === 'lost' ? 'Win them back' : 'How the handover ended';
  return `<div class="crew-promise"><b>${title}</b><p>${esc(handoverNote(S, h))}</p>${active ? '<small>' + esc(dstr(h.at)) + ' · ' + (h.stage === 'open' ? 'Up to 2% of customers at risk, capped at 500.' : 'Recover up to ' + Math.ceil(h.lost / 2) + ' with spare capacity.') + '</small>' : ''}</div>`;
}
function rivalKnowsHTML() {
  const c = E.climateInfo();
  if (!c || !c.rivalName) return '';
  const k = c.rivalKnows || [];
  return `<div class="rvknow">${handoverHTML()}${rivalSpeaker(false)}<h3>What ${esc(c.rivalName)} knows about you</h3>${c.rivalType ? `<p class="muted">${esc(c.rivalName)} is a ${esc(c.rivalType)}. ${esc(c.rivalTypeText)}</p>` : ''}${k.length ? `<ul>${k.map((x: any) => `<li>${esc(x.t)} <span class="muted">(learned in month ${x.mi + 1})</span></li>`).join('')}</ul><p class="muted">Rivals study your habits about twice a year. Change the habit and the counter stops working.</p>` : `<p class="muted">Nothing yet. About twice a year they study how you play and plan around your strongest habit.</p>`}</div>${betweenHere(E.betweenInfo && E.betweenInfo(), { esc })}${rivalFileHere(E.fileInfo && E.fileInfo(), { esc })}${buyRivalHTML()}`;
}
function buyRivalHTML() {
  const b = E.buyRivalInfo && E.buyRivalInfo();
  if (!b) return '';
  const mv = E.mergerInfo && E.mergerInfo();
  // a purchase under way has its own block: it is about the company already bought, not the rival on offer now
  const moving =
    mv && !mv.over
      ? `<div class="rvbuy rvmove"><h3>${esc(mv.name)} is moving over</h3><p>${fmt(mv.came)} of ${fmt(mv.pool)} have moved over and ${fmt(mv.stayed)} stayed. ${mv.left} month${mv.left === 1 ? '' : 's'} to go.${mv.why ? ' ' + esc(mv.why) : ''}</p></div>`
      : '';
  return `${moving}<div class="rvbuy"><h3>Buy ${esc(b.name)}</h3><p>Price <b>${money(b.ask)}</b> in cash. Their board can say no.</p><p>${fmt(b.brings)} ${esc(E.unitWord())} would be new to you: about ${b.shared}% of theirs already buy from you. They move over across ${b.months} months. Each month, the ones who stay are the ones your support answers, your service holds for and you have room for.</p><p class="muted">If their board says no, the bankers still charge ${money(b.fee)}. One offer a year.</p>
 <button class="btn" data-act="buyRival" ${b.ok ? '' : 'disabled'}>Make an offer${b.needRound ? '<small>Raise your Series A first</small>' : b.wait ? `<small>Their board will listen again in ${b.wait} month${b.wait === 1 ? '' : 's'}</small>` : S.cash < b.ask ? `<small>Need ${money(b.ask - S.cash)} more</small>` : ''}</button></div>`;
}
function competeHTML() {
  const L = LGS,
    ls = (L && L.leagues) || [],
    end = L && L.seasonEndsIn ? lgLeft(L.seasonEndsIn) : null;
  const rankIn = (l: any) => {
    const rows = (l.season || []).slice();
    const k = rows.findIndex((r: any) => r.me);
    return k < 0 ? null : k + 1;
  };
  const leagues = !L
    ? '<p class="muted">Loading your leagues…</p>'
    : ls.length
      ? `<div class="cmp-list">${ls
          .map((l: any, k: any) => {
            const r = rankIn(l);
            return `<div class="cmp-row"><div><b>${esc(str(l.name, 26))}</b><br><span class="muted">${l.members} founder${l.members === 1 ? '' : 's'}${r ? ` · you are <b>#${r}</b> this season` : ''}</span></div><div class="row"><button class="btn alt sm" data-act="cmpOpen" data-v="${k}">Table</button><button class="btn sm" data-act="lg_share" data-v="${esc(l.code)}">Invite</button></div></div>`;
          })
          .join('')}</div>`
      : `<p>Start a league and send the link to friends, classmates or colleagues. Everyone runs their own company; whoever grows their company's value the most wins the season.</p><div class="row"><button class="btn" data-act="leagues">Start or join a league</button></div>`;
  const cr = ME && ME.season && ME.season.rank;
  return `<h2>Compete</h2><p class="muted">Seasons last four weeks${end ? `; this one ends in <b>${end}</b>` : ''}. The winner is whoever grows their company's value the most, so small and late companies can win too.</p>
 ${rivalKnowsHTML()}
 ${duelHTML()}
 ${offersHTML()}
 <div class="tabs cmp-tabs" role="tablist">${[
   ['friends', 'Friends'],
   ['news', 'News'],
   ['season', 'Season'],
   ['team', 'Team'],
   ['demo', 'Demo day'],
 ]
   .map(
     ([k, t]) =>
       `<button class="ctab ${CMPTAB === k ? 'on' : ''}" role="tab" aria-selected="${CMPTAB === k}" data-act="cmpTab" data-v="${k}">${t}</button>`,
   )
   .join('')}</div>
 ${
   CMPTAB === 'news'
     ? feedHTML()
     : CMPTAB === 'season'
       ? seasonRunHTML()
       : CMPTAB === 'team'
         ? teamHTML()
         : CMPTAB === 'demo'
           ? demoHTML()
           : `<h3>Your leagues</h3>${leagues}<p class="muted">A league friend running the same kind of business in your city becomes your real rival: their price cuts and growth hit your customers.</p>
 <h3>${esc(S.city || 'Your city')} this week</h3><p class="muted">${cr ? `You are <b>#${cr.rank}</b> in ${esc(cr.city)} with ${cr.points} points.` : "Every month you play, every round you raise and every city you open earns points on your city's weekly board."}</p><div class="row"><button class="btn alt sm" data-act="league">See the ${esc(S.city || 'city')} board</button>${S.phase === 'hq' || S.phase === 'garage' ? `<button class="btn alt sm" data-act="share">Share my company</button>` : ''}</div>`
 }
 <div class="row" style="margin-top:14px"><button class="btn alt" data-act="close">Close</button></div>`;
}
/* News from league friends' companies: rounds, listings, endings, the weekly event, pledges. */
let FEED: any = null;
async function loadFeed() {
  try {
    const r = await fetch('/api/feed', { cache: 'no-store' });
    FEED = r.ok ? await r.json() : { items: [], off: true };
  } catch (e) {
    FEED = { items: [], off: true };
  }
  if (LM && LM.k === 'compete') renderModal();
}
const REACT: any = { clap: '👏', fire: '🔥', oof: '😬', idea: '💡' };
function agoTxt(iso: any) {
  const m = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 6e4));
  return m < 60 ? m + ' min ago' : m < 1440 ? Math.round(m / 60) + ' h ago' : Math.round(m / 1440) + ' d ago';
}
function feedHTML() {
  if (!FEED) return '<p class="muted">Loading news…</p>';
  const it = FEED.items || [];
  if (!it.length)
    return `<p class="muted">${FEED.off ? 'News from friends is not switched on yet.' : FEED.friends ? 'No news from your league friends in the last two weeks. Raise a round and you will be the first.' : "Join or start a league to see what your friends' companies are doing, and cheer them on."}</p>${FEED.friends ? '' : '<div class="row"><button class="btn" data-act="leagues">Start or join a league</button></div>'}`;
  return `<div class="feed">${it
    .map(
      (x: any) =>
        `<div class="feed-it ${x.me ? 'me' : ''}"><p><b>${esc(x.me ? 'You' : x.name)}</b> <span class="muted">· ${esc(x.company)} · ${esc(agoTxt(x.at))}</span></p><p>${esc(x.text)}</p><div class="feed-rx">${Object.keys(
          REACT,
        )
          .map(
            (k) =>
              `<button class="rx ${x.my === k ? 'on' : ''}" data-act="feedReact" data-v="${x.id}:${k}" aria-pressed="${x.my === k}" aria-label="${k}">${REACT[k]}${x.counts[k] ? ` <small>${x.counts[k]}</small>` : ''}</button>`,
          )
          .join('')}</div></div>`,
    )
    .join('')}</div>`;
}
function pubHTML() {
  const P = (LGS && LGS.publicLeagues) || [];
  if (!P.length) return '';
  const mine = new Set(((LGS && LGS.leagues) || []).map((l: any) => l.code));
  return `<details class="lg-more"><summary>Browse public leagues</summary><div class="cmp-list">${P.map((p: any) => `<div class="cmp-row"><div><b>${esc(str(p.name, 30))}</b><br><span class="muted">${p.members} founder${p.members === 1 ? '' : 's'}</span></div>${mine.has(p.code) ? '<span class="tag">Joined</span>' : `<button class="btn alt sm" data-act="lg_joincode" data-v="${esc(p.code)}">Join</button>`}</div>`).join('')}</div></details>`;
}
/* Rivalry: one friend from your leagues, head to head every week on how much each company grew.
   The pick and the running record live on this device; the numbers come from the league tables. */
const DUEL = () => {
  try {
    return JSON.parse(localStorage.getItem('runway-duel') || 'null');
  } catch (e) {
    return null;
  }
};
const duelSave = (d: any) => {
  try {
    localStorage.setItem('runway-duel', JSON.stringify(d));
  } catch (e) {}
};
const weekId = () => {
  const d = new Date(Date.now() + 19800000),
    k = (d.getUTCDay() + 6) % 7;
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - k)).toISOString().slice(0, 10);
};
function duelRows() {
  const D = DUEL();
  if (!D || !LGS || !LGS.leagues) return null;
  for (const l of LGS.leagues) {
    const them = (l.week || []).find((r: any) => r.key === D.key),
      me = (l.week || []).find((r: any) => r.me);
    if (them && me) return { D, me, them };
  }
  return null;
}
function duelHTML() {
  const x = duelRows();
  if (!x) {
    const D = DUEL();
    return D
      ? `<div class="duel"><b>⚔️ Your rival: ${esc(D.name)}</b><p class="muted">Their numbers show once your leagues load.</p></div>`
      : '';
  }
  const { D, me, them } = x,
    wk = weekId(),
    rec = D.rec || { w: 0, l: 0, d: 0 };
  if (D.settled !== wk && me.last != null && them.last != null && D.since && D.since < wk) {
    const a: any = me.last,
      b = them.last;
    if (Math.abs(a - b) < 0.0005) rec.d++;
    else if (a > b) rec.w++;
    else rec.l++;
    D.rec = rec;
    D.settled = wk;
    D.lastRes = a > b ? 'won' : a < b ? 'lost' : 'drew';
    duelSave(D);
  }
  const p = (v: any) => (v == null ? '–' : `${v >= 0 ? '+' : ''}${(v * 100).toFixed(1)}%`),
    a: any = me.week || 0,
    b = them.week || 0,
    lead = a > b ? 'You are ahead' : a < b ? `${esc(them.name)} is ahead` : 'Level';
  return `<div class="duel"><div class="duel-h"><b>⚔️ You vs ${esc(them.name)}</b><span class="muted">${esc(them.company || '')}</span></div>
 <div class="duel-row"><span>You</span><span class="duel-bar"><i style="width:${Math.min(100, Math.max(4, 50 + a * 250))}%"></i></span><b>${p(me.week)}</b></div>
 <div class="duel-row"><span>${esc(str(them.name, 14))}</span><span class="duel-bar them"><i style="width:${Math.min(100, Math.max(4, 50 + b * 250))}%"></i></span><b>${p(them.week)}</b></div>
 <p class="muted">${lead} this week (company value growth since Monday). ${D.lastRes ? `Last week you ${D.lastRes}. ` : ''}Your record: <b>${rec.w} won, ${rec.l} lost${rec.d ? `, ${rec.d} drawn` : ''}</b>.</p></div>`;
}
/* ---------- Private league head-to-head ---------- */
import { chase } from './league-chase.ts';
function leaguesHTML() {
  const L = LGS;
  const forms = `<div class="lg-forms"><div><label for="lgcode">Join with a code</label><div class="row"><input id="lgcode" maxlength="7" autocomplete="off" autocapitalize="characters" placeholder="e.g. K7M2QX"><button class="btn sm" data-act="lg_join">Join</button></div></div><div><label for="lgname">Start a league</label><div class="row"><input id="lgname" maxlength="30" placeholder="e.g. Office founders"><button class="btn alt sm" data-act="lg_create">Create</button></div><label class="chk"><input type="checkbox" id="lgpub"> Public: anyone can find and join it (good for a college or a company)</label></div></div>${pubHTML()}`;
  if (!L) return `<h2>Private leagues</h2><p>Loading…</p>`;
  const ls = L.leagues || [];
  if (!ls.length)
    return `<h2>Private leagues</h2>${L.err ? `<p class="bad">${esc(L.err)}</p>` : ''}<p>Compete with friends or colleagues. Everyone runs their own company; each week, the founder who grows their company's value the most wins. Every four weeks the season resets, so anyone can win the next one.</p>${forms}<button class="btn alt" data-act="close">Close</button>`;
  const i = Math.min(LGOPEN, ls.length - 1),
    l = ls[i],
    rows = (LGTAB === 'season' ? l.season : l.week) || [];
  const duel = DUEL(),
    match = chase(rows, LGTAB === 'season', duel?.key);
  const comparison = match
    ? `<section class="story" aria-label="Growth comparison"><b>${match.pinned ? 'Your rival' : 'Closest rank'} · ${esc(str(match.name, 24))}</b><p>${esc(match.label)} ${LGTAB === 'week' ? 'this week' : 'this season'}.</p>${!duel ? `<button class="btn alt sm" data-act="duelSet" data-v="${esc(match.key)}">Make your rival</button>` : ''}</section>`
    : '';

  const tabs =
    ls.length > 1
      ? `<div class="tabs lg-pick">${ls.map((x: any, k: any) => `<button class="ctab ${k === i ? 'on' : ''}" data-act="lg_open" data-v="${k}">${esc(str(x.name, 18))}</button>`).join('')}</div>`
      : '';
  const head = `<div class="lg-head"><div><h2>${esc(l.name)}</h2><p class="muted">${l.members} founder${l.members === 1 ? '' : 's'} · code <b>${esc(l.code)}</b> · week ends in ${lgLeft(L.endsIn || 0)}${L.seasonEndsIn ? ` · season ends in ${lgLeft(L.seasonEndsIn)}` : ''}</p></div><button class="btn sm" data-act="lg_share" data-v="${esc(l.code)}">Invite friends</button></div>`;
  const win =
    LGTAB === 'season' && l.lastSeasonWinner
      ? `<p class="lg-win">Last season's champion: <b>${esc(l.lastSeasonWinner.name)}</b> (${esc(str(l.lastSeasonWinner.company || '', 24))}) grew ${lgPct(l.lastSeasonWinner.growth)} in four weeks.</p>`
      : l.lastWinner
        ? `<p class="lg-win">Last week's winner: <b>${esc(l.lastWinner.name)}</b> (${esc(str(l.lastWinner.company || '', 24))}) grew ${lgPct(l.lastWinner.growth)}.</p>`
        : '';
  const sw = `<div class="tabs"><button class="ctab ${LGTAB === 'week' ? 'on' : ''}" data-act="lg_tab" data-v="week">This week</button><button class="ctab ${LGTAB === 'season' ? 'on' : ''}" data-act="lg_tab" data-v="season">Season (4 weeks)</button></div>`;
  const tbl = `<table class="hof lg"><thead><tr><th>#</th><th>Founder</th><th class="num">Growth</th><th class="num">${LGTAB === 'week' ? 'Value' : 'This week'}</th></tr></thead><tbody>${rows.map((r: any, k: any) => `<tr class="${r.me ? 'me' : ''}"><td>${k + 1}</td><td><b>${esc(str(r.name, 24))}</b>${r.me ? ' <span class="tag">You</span>' : ''}<br><span class="muted">${esc(str(r.company || 'No company yet', 24))}${r.city ? ' · ' + esc(str(r.city, 20)) : ''}</span></td><td class="num">${LGTAB === 'week' ? lgPct(r.week) : lgPct(r.seasonGrowth)}</td><td class="num">${LGTAB === 'week' ? lgMoney(r) : lgPct(r.week)}${!r.me && r.key && r.value && S && S.phase === 'hq' && SLOT === 'main' && (r.country || 'in') === (S.country || 'in') ? `<br><button class="linkbtn" data-act="offerOpen" data-v="${esc(r.key)}">Make an offer</button>` : ''}${!r.me && r.key && (duel || match?.key !== r.key) ? `<br><button class="linkbtn" data-act="duelSet" data-v="${esc(r.key)}">${DUEL() && DUEL().key === r.key ? 'Your rival' : 'Make your rival'}</button>` : ''}</td></tr>`).join('')}</tbody></table>`;
  const note = `<p class="muted">${LGTAB === 'week' ? 'Ranked by how much each company’s value grew since Monday, so small companies can beat big ones. New companies count from their first month, while still in the garage.' : 'Ranked by how much each company’s value grew since this four-week season started. Everyone starts again when the season resets.'}</p>`;
  const leave =
    LGLEAVE === l.id
      ? `<div class="lg-confirm"><p>Leave ${esc(l.name)}?${l.mine && l.members > 1 ? ' The longest-standing member will run it.' : ''}</p><button class="btn bad sm" data-act="lg_leave_yes">Leave</button> <button class="btn alt sm" data-act="lg_leave_no">Stay</button></div>`
      : `<button class="linkbtn" data-act="lg_leave" data-v="${esc(l.id)}">Leave this league</button>`;
  return `${tabs}${head}${win}${sw}${comparison}${tbl}${note}<details class="lg-more"><summary>Join or start another league</summary>${forms}</details><div class="lg-foot">${leave}<button class="btn alt" data-act="close">Close</button></div>`;
}
function leagueHTML() {
  const c = vcity(),
    l = LEAGUE && LEAGUE.city === c ? LEAGUE.rows : null;
  return `${seasonHTML()}<h2 style="margin-top:16px">Biggest live companies in ${esc(c)}</h2>${l == null ? '<p>Loading…</p>' : l.length ? `<table class="hof"><thead><tr><th>#</th><th>Founder</th><th class="num">Peak ARR</th></tr></thead><tbody>${l.map((r: any, i: any) => `<tr><td>${i + 1}</td><td><b>${esc(str(r.display_name, 24))}</b><br><span class="muted">${esc(str(r.company, 24))} · ${esc((SECTORS.find((x) => x.id === r.sector) || {}).name || '')}</span></td><td class="num">${money(+r.peak_arr || 0)}</td></tr>`).join('')}</tbody></table>` : '<p>No one else is here yet. Claim the city.</p>'}
 ${S.mkt ? `<p class="muted">${S.mkt.same} other ${esc(sec().name.toLowerCase())} ${S.mkt.same === 1 ? 'company is' : 'companies are'} live in ${esc(S.city)}. ${S.mkt.crowd >= 0.3 ? 'The market is crowded: rivals compete harder and growth is slower.' : 'The market is still open.'}</p>` : ''}<button class="btn alt" data-act="close">Close</button>`;
}

/* ---------- daily reset timer and share card ---------- */
function resetIn() {
  const IST = 5.5 * 3600e3,
    n = Date.now() + skew,
    next = Math.floor((n + IST) / 864e5 + 1) * 864e5 - IST,
    ms = Math.max(0, next - n),
    h = Math.floor(ms / 36e5),
    m = Math.floor((ms % 36e5) / 6e4);
  return h ? `${h}h ${m}m` : `${m}m`;
}
/* The ending as a newspaper front page, with your founder DNA: an image to share. */
/* Phones only allow sharing straight from a tap, and drawing the image takes a moment, so the
   image opens first in a preview; its Share button then shares it from a fresh tap. Long-press
   the picture to save it, or use Save image. */
let SHARE: any = null;
function showShare(blob: any, file: any, head: any, title: any, text: any) {
  if (SHARE && SHARE.url) URL.revokeObjectURL(SHARE.url);
  SHARE = { blob, file, title, text, url: URL.createObjectURL(blob), head };
  LM = { k: 'shareimg' };
  renderModal();
}
function shareImgHTML() {
  const X = SHARE;
  if (!X) return '<p>Nothing to share.</p>';
  let can = false;
  try {
    can = !!(navigator.canShare && navigator.canShare({ files: [X.file] }));
  } catch (e) {}
  return `<h2>${esc(X.head)}</h2><img class="share-img" src="${X.url}" alt="${esc(X.title)}"><p class="muted">Long-press the picture to save it, or:</p><div class="row">${can || (navigator as any).share ? `<button class="btn" data-act="shareImgGo">Share</button>` : ''}<a class="btn alt" href="${X.url}" download="${esc(X.file.name)}">Save image</a><button class="btn alt" data-act="close">Close</button></div>`;
}
async function shareImgGo() {
  const X = SHARE;
  if (!X) return;
  try {
    if (navigator.canShare && navigator.canShare({ files: [X.file] })) {
      await navigator.share({ files: [X.file], title: X.title, text: X.text });
      return;
    }
    if (navigator.share) {
      await navigator.share({ title: X.title, text: X.text });
      return;
    }
  } catch (e: any) {
    if (e && e.name === 'AbortError') return;
  }
  try {
    await navigator.clipboard.writeText(X.text);
    toast('Link copied. Save the picture and send both.');
  } catch (e) {
    toast('Long-press the picture to save it.');
  }
}
/* The line under a shared card: the founder's story, which differs for a team, a season run and a second (or tenth) company. */
function shareLine() {
  const nm = S.name || 'Founder',
    who = SLOT === 'team' ? `${nm.split(' ')[0]} and co-founders` : nm,
    runs = (ME && ME.founder && ME.founder.runs) || 0;
  if (SLOT === 'season') return `${who} built this in this season's run. Can you beat it?`;
  if (runs >= 1 || S.origin === 'serial') {
    const n = Math.max(2, runs + 1),
      ord = ['', 'first', 'second', 'third', 'fourth', 'fifth'][n] || `#${n}`;
    return `${who}${who.endsWith('s') ? "'" : "'s"} ${ord.startsWith('#') ? 'company ' + ord : ord + ' company'}. Can you?`;
  }
  const from =
    {
      laidoff: 'a pink slip',
      quit: 'a resignation letter',
      sidehustle: 'the hours after a day job',
      student: 'a hostel room',
      heir: 'outside the family business',
      returnee: CTY === 'in' ? 'a flight home' : 'a one-way ticket',
    }[(S.origin || 'laidoff') as 'laidoff'] || 'nothing';
  return `${who} built this from ${from}. Can you?`;
}
async function frontPage() {
  try {
    const w = 1080,
      h = 1350,
      cv = document.createElement('canvas');
    cv.width = w;
    cv.height = h;
    const g: any = cv.getContext('2d'),
      d = E.founderDNA(),
      b = E.brandInfo(S),
      co = S.co || 'My startup';
    const wrap = (t: any, x: any, y: any, mw: any, lh: any, max = 3) => {
      const ws = String(t).split(' ');
      let l = '',
        n = 0;
      for (const wd of ws) {
        const tt = l ? l + ' ' + wd : wd;
        if (g.measureText(tt).width > mw && l) {
          g.fillText(l, x, y + n * lh);
          n++;
          l = wd;
          if (n >= max) return n;
        } else l = tt;
      }
      if (l) {
        g.fillText(l, x, y + n * lh);
        n++;
      }
      return n;
    };
    g.fillStyle = '#f4efe4';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#1b1b1b';
    g.font = "bold 86px Georgia,'Times New Roman',serif";
    g.textAlign = 'center';
    g.fillText('The Runway Times', w / 2, 120);
    g.font = '26px Georgia,serif';
    g.fillText(`${dstr(S.mi || 0)} · ${S.city || ''}`, w / 2, 170);
    g.fillRect(60, 192, w - 120, 4);
    g.fillRect(60, 202, w - 120, 1);
    g.textAlign = 'left';
    const H =
      {
        ipo: `${co} lists on the stock exchange`,
        acq: `${co} is sold`,
        retire: `${S.name || 'Founder'} retires on top`,
        broke: `${co} runs out of money`,
        burnout: `${co} founder steps away, burned out`,
        ousted: `Board removes ${co} founder`,
      }[S.end as 'ipo'] || `${co}: the story so far`;
    g.font = 'bold 78px Georgia,serif';
    const hl = wrap(H.toUpperCase(), 60, 300, w - 120, 86, 3);
    let y = 300 + hl * 86 + 10;
    g.font = 'italic 34px Georgia,serif';
    g.fillStyle = '#444';
    y +=
      wrap(
        `${S.mi || 0} months, ${fmt(S.users || 0)} customers at the end, ${money(Math.round((S.peak || 0) * 12))} peak annual revenue.`,
        60,
        y,
        w - 120,
        44,
        2,
      ) *
        44 +
      20;
    g.fillStyle = '#1b1b1b';
    g.fillRect(60, y, w - 120, 2);
    y += 56;
    g.fillStyle = b.color;
    g.beginPath();
    g.roundRect(60, y - 40, 200, 200, 20);
    g.fill();
    g.fillStyle = '#fff';
    g.font = 'bold 110px system-ui,sans-serif';
    g.textAlign = 'center';
    g.fillText(b.mark, 160, y + 100);
    g.textAlign = 'left';
    g.fillStyle = '#1b1b1b';
    g.font = 'bold 40px Georgia,serif';
    g.fillText('Founder DNA: ' + d.type.n, 300, y);
    g.font = '30px Georgia,serif';
    g.fillStyle = '#444';
    wrap(d.type.d, 300, y + 44, w - 360, 38, 2);
    y += 200;
    d.axes.forEach((a, i) => {
      const yy = y + i * 70;
      g.fillStyle = '#1b1b1b';
      g.font = '30px Georgia,serif';
      g.fillText(a.n, 60, yy);
      g.fillStyle = '#ddd5c4';
      g.fillRect(380, yy - 24, 520, 26);
      g.fillStyle = b.color;
      g.fillRect(380, yy - 24, (520 * a.v) / 100, 26);
      g.fillStyle = '#1b1b1b';
      g.font = 'bold 30px Georgia,serif';
      g.fillText(String(a.v), 920, yy);
    });
    y += d.axes.length * 70 + 20;
    if (d.pledge) {
      g.font = 'italic 30px Georgia,serif';
      g.fillStyle = d.pledge.kept ? '#1f7a45' : d.pledge.broke != null ? '#a33' : '#444';
      wrap(
        d.pledge.kept
          ? `Pledge kept: ${d.pledge.n}.`
          : d.pledge.broke != null
            ? `Pledge broken: ${d.pledge.n}.`
            : `Pledge: ${d.pledge.n}.`,
        60,
        y,
        w - 120,
        38,
        2,
      );
    }
    const lg = ((LGS && LGS.leagues) || [])[0],
      inv = lg ? `${location.origin}/join/${lg.code}` : location.origin;
    g.fillStyle = '#1b1b1b';
    g.fillRect(0, h - 120, w, 120);
    g.fillStyle = '#f4efe4';
    g.font = 'bold 38px system-ui,sans-serif';
    g.fillText(lg ? 'Race me in my league:' : 'Can you do better?', 60, h - 48);
    g.font = '36px system-ui,sans-serif';
    g.textAlign = 'right';
    g.fillText(inv.replace(/^https?:\/\//, ''), w - 60, h - 48);
    g.textAlign = 'left';
    const blob = await new Promise<any>((r) => cv.toBlob(r, 'image/png')),
      f: any = new File([blob], 'runway-front-page.png', { type: 'image/png' });
    showShare(blob, f, 'Your front page', 'My Runway front page', `${H}. My founder DNA: ${d.type.n}. ${inv}`);
  } catch (e) {
    toast('Could not make the front page');
  }
}
async function shareCard() {
  try {
    const w = 1080,
      h = 1350,
      cv = document.createElement('canvas');
    cv.width = w;
    cv.height = h;
    const g: any = cv.getContext('2d'),
      th = CTHF(S.city || CT0()),
      acc = th.acc || '#3d8bff';
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#14233a');
    gr.addColorStop(1, '#0b1424');
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
    g.fillStyle = acc;
    g.fillRect(0, 0, w, 18);
    g.fillStyle = '#ffffff';
    g.font = "64px 'Barlow Condensed',Impact,sans-serif";
    g.fillText('RUNWAY', 70, 130);
    g.fillStyle = '#ffffff';
    g.font = "92px 'Barlow Condensed',Impact,sans-serif";
    const co = S.co || 'My startup';
    g.fillText(co.length > 16 ? co.slice(0, 15) + '…' : co, 70, 330);
    g.fillStyle = acc;
    g.font = 'bold 38px system-ui,sans-serif';
    g.fillText(`${sec().name} · ${S.city}`, 70, 392);
    const rows = [
      ['Customers', fmt(S.users)],
      ['Annual revenue', money(arr())],
      ['Team', String(S.team || 0)],
      ['Valuation', S.val ? money(S.val) : 'Not raised yet'],
      ['Cities', String((S.cities || []).length || 1)],
      ['Founded', dstr(0)],
    ];
    rows.forEach((r, i) => {
      const x = 70 + (i % 2) * 470,
        y = 500 + Math.floor(i / 2) * 190;
      g.fillStyle = 'rgba(255,255,255,.07)';
      g.beginPath();
      g.roundRect(x, y, 430, 150, 22);
      g.fill();
      g.fillStyle = '#9fb3c8';
      g.font = '28px system-ui,sans-serif';
      g.fillText(r[0], x + 28, y + 50);
      g.fillStyle = '#fff';
      g.font = "56px 'Barlow Condensed',Impact,sans-serif";
      g.fillText(r[1], x + 28, y + 116);
    });

    g.fillStyle = '#9fb3c8';
    g.font = '28px system-ui,sans-serif';
    g.fillText(shareLine(), 70, 1200);
    g.fillText(location.origin.replace(/^https?:\/\//, ''), 70, 1260);
    /* every card invites: to the player's league when they have one, otherwise to the game */ const lg = ((LGS &&
        LGS.leagues) ||
        [])[0],
      inv = lg ? `${location.origin}/join/${lg.code}` : location.origin,
      hostTxt = inv.replace(/^https?:\/\//, '');
    g.fillStyle = acc;
    g.fillRect(0, h - 120, w, 120);
    g.fillStyle = '#0b1424';
    g.font = 'bold 40px system-ui,sans-serif';
    g.fillText(lg ? 'Race me in my league:' : 'Play free:', 70, h - 48);
    g.font = '40px system-ui,sans-serif';
    g.fillText(hostTxt, lg ? 520 : 290, h - 48);
    const blob = await new Promise<any>((r) => cv.toBlob(r, 'image/png')),
      f: any = new File([blob], 'my-runway-company.png', { type: 'image/png' });
    showShare(
      blob,
      f,
      'Your company card',
      'My company on Runway',
      `${co} has ${fmt(S.users)} customers on Runway. Can you beat it? ${inv}`,
    );
  } catch (e) {
    toast('Could not make the card');
  }
}

function downtimeHTML() {
  const d = E.downtimeInfo();
  if (!d) return '';
  const job = d.current;
  const left = job ? Math.ceil((job.until - now()) / 60000) : 0;
  return `<section class="rw-journal"><h3>Between sessions</h3>
 ${
   job
     ? `<p role="status">${esc(job.label)} · ${left > 0 ? left + ' min left' : 'Finishing…'}</p>`
     : `<p>Pick one activity. Real time counts even when the game is closed.</p>
 ${d.options.map((o) => `<button class="btn alt" data-act="planTime" data-v="${o.id}|${S.mi}|${o.id === 'mentor' ? esc(d.mentor?.id || '') : ''}" ${o.lock || S.pending || S.mv || S.cash < 0 ? 'disabled' : ''}>${esc(o.label)} · ${o.minutes} min<small>${esc(o.lock || o.detail)}</small></button>`).join('')}`
 }
 ${d.last ? `<p>${esc(d.last.note)}</p>` : ''}</section>`;
}
function calendarHTML() {
  const info = E.founderTimeInfo();
  if (!info) return '<h2>Life outside work</h2><button class="btn" data-act="close">Close</button>';
  const { life, n, wait, scene } = info;

  return `<h2>Life outside work</h2><section class="rw-journal">
 <small>YOUR NOTEBOOK · ${n} / ${info.total} · ${life.bond >= 4 ? 'Close to home' : life.bond < 0 ? 'Drifting apart' : 'Finding time'}</small>
 ${
   life.legacy
     ? '<h3>One year later</h3><p>' + esc(life.legacy) + '</p>'
     : wait || !scene
       ? '<p>' +
         (scene || (n === 8 && life.closing)
           ? 'Next invitation'
           : n === 11
             ? 'Annual reflection'
             : 'A call back home') +
         ' in ' +
         wait +
         ' game month' +
         (wait === 1 ? '' : 's') +
         '.</p>'
       : `<h3>${esc(scene.title)}</h3><p>${esc(scene.text)}</p>
 ${scene.choices
   .map((c, k) => {
     const reason =
       (E.energyInfo()?.you ?? S.morale) + c.energy <= 0
         ? E.energyInfo()
           ? 'You are too tired for this'
           : 'Needs more morale'
         : S.hype + c.buzz < 0
           ? 'Needs more hype'
           : S.cash < 0
             ? 'Recover your cash first'
             : S.pending || S.mv
               ? 'Finish the current decision first'
               : '';
     return `<button class="btn alt" data-act="personalPick" data-v="${n}|${k}" ${reason ? 'disabled' : ''}>${esc(c.label)}${reason ? `<small>${esc(reason)}</small>` : ''}</button>`;
   })
   .join('')}`
 }
 ${life.closing ? '<p><small>THE WEEKEND ROTA</small><br>' + esc(life.closing) + '</p>' : ''}
 ${life.payoff ? '<p><small>SIX MONTHS LATER</small><br>' + esc(life.payoff) + '</p>' : ''}
 ${life.entries
   .slice()
   .reverse()
   .map((e) => `<p><small>MONTH ${e.month + 1}</small><br>${esc(e.note)}</p>`)
   .join('')}
 </section>${downtimeHTML()}<button class="btn alt" data-act="close">Close</button>`;
}
function groupHTML() {
  const plan = E.capacityPlan();
  const G = groupInfo(S),
    sc = E.SECTORS || SECTORS;
  const unit = (
    u: any,
  ) => `<div class="bitem" style="grid-template-columns:minmax(0,1fr)"><div><b>${esc(u.name)}</b> <span class="muted">${esc(u.sname)} · level ${u.lvl}${u.from === 'acquired' ? ' · acquired' : ''}${u.listed ? ' · listed' : ''}</span><br><span class="muted">${fmt(u.users)} of ${fmt(u.cap)} ${U()} · ${money(u.rev)}/month · you own ${u.own}% · worth ${money(Math.round((u.value * u.own) / 100))}</span></div>
  <div class="rw-alloc">${plan.options.map(({ slots, p }) => `<button class="btn alt sm" data-act="groupShare" data-v="${u.id}|${p}" ${u.users >= u.cap || slots > plan.free + plan.held || (S.sharedUnit?.id === u.id && plan.limit === slots) ? 'disabled' : ''}>${plan.target && S.sharedUnit?.id !== u.id ? 'Switch here · ' : ''}Reserve ${p}% · up to +${fmt(Math.floor(slots * (u.fit ? 0.02 : 0.01)))}/mo</button>`).join('')}${u.sharedWins ? '<small>' + fmt(Math.floor(u.sharedWins)) + ' customers from shared capacity</small>' : ''}</div>
  <div class="row" style="flex-wrap:wrap;gap:6px;margin-top:6px"><button class="btn alt sm" data-act="g_invest" data-v="${u.id}">Invest ${money(u.up)}</button><button class="btn alt sm" data-act="g_merge" data-v="${u.id}">Merge into ${esc(S.main || S.co)} · ${money(u.merge)}</button><button class="btn alt sm" data-act="g_spin" data-v="${u.id}">List 25%</button><button class="btn alt sm" data-act="g_sell" data-v="${u.id}">Sell</button><button class="btn alt sm" data-act="g_close" data-v="${u.id}">Close</button></div></div>`;
  return `<h2>${esc(S.hold || S.co)}${S.hold ? ' <span class="muted" style="font-size:16px">group</span>' : ''}</h2>
 <p class="muted">Run more than one company. Start one, buy one, merge it into your core, list it, sell it, or put them all under one name, like Zomato became Eternal. Companies in different sectors add a ${Math.round((G.syn - 1) * 100)}% bonus to the group's revenue.</p>
 <div class="stat2"><div><span class="muted">Group revenue</span><b>${money(G.total)}/mo</b></div><div><span class="muted">Companies</span><b>${G.units.length + 1} of ${G.max + 1}</b></div></div>
 ${G.units.length ? `<section class="rw-journal"><b>Share core capacity</b><p>${fmt(plan.free)} of ${fmt(plan.gross)} slots free. Reserve spare slots for one company at a time. Reservations pause when that company fills up.</p>${plan.target ? `<b>${esc(plan.target)} · ${fmt(plan.held)} of ${fmt(plan.limit)} reserved slots in use</b><button class="btn alt sm" data-act="groupShare" data-v="stop|0">Release reservation</button>` : ''}</section>` : ''}
 <h3 class="pbh">Your companies</h3><div class="blist"><div class="bitem" style="grid-template-columns:minmax(0,1fr)"><div><b>${esc(G.main || S.co)}</b> <span class="muted">${esc(sec().name)} · your core business</span><br><span class="muted">${fmt(S.users)} ${U()}</span></div></div>${G.units.map(unit).join('') || '<p class="muted">No other companies yet.</p>'}</div>
 <h3 class="pbh">Start a new company</h3><p class="muted">Costs ${money(G.ventureCost)}. It starts small and grows on its own.</p>${(() => {
   const F = E.ventureFits ? E.ventureFits() : [];
   return F.length
     ? `<div class="vfit"><b>Ideas that fit ${esc(S.co)}</b><p class="muted">These share your customers, shelves or fleet, so they grow about 30% faster.</p>${F.map((f: any) => `<div class="vfit-i"><div><b>${esc(f.name)}</b><p class="muted">${esc(f.why)}</p></div><button class="btn sm" data-act="g_fit" data-v="${esc(f.id)}" ${S.cash < G.ventureCost ? 'disabled' : ''}>Start it</button></div>`).join('')}</div>`
     : '';
 })()}<div class="row" style="gap:8px;flex-wrap:wrap"><select id="vsec">${SECTORS.filter((x) => !x.hidden)
   .map((x) => `<option value="${x.id}">${esc(x.name)}</option>`)
   .join(
     '',
   )}</select><input id="vnm" placeholder="Name (optional)" maxlength="22"><button class="btn sm" data-act="g_venture">Start it</button></div>
 <h3 class="pbh">Companies for sale</h3>${G.offers.length ? `<div class="blist">${G.offers.map((o) => `<div class="bitem" style="grid-template-columns:minmax(0,1fr) auto"><div><b>${esc(o.name)}</b> <span class="muted">${esc(o.sname)}</span><br><span class="muted">${fmt(o.users)} ${U()} · asking ${money(o.ask)}</span></div><div class="row" style="gap:6px"><button class="btn alt sm" data-act="g_buy" data-v="${o.k}|cash">Pay cash</button><button class="btn alt sm" data-act="g_buy" data-v="${o.k}|stock">Pay in shares</button></div></div>`).join('')}</div><p class="muted">New offers every few months.</p>` : '<p class="muted">Nothing for sale right now. New offers every few months.</p>'}
 <h3 class="pbh">Hostile takeover</h3>${G.targets && G.targets.length ? `<p class="muted">Bid for a bigger rival without asking. It can fail, and a failed bid costs you 10% of the price in fees. Needs cash up front and a funded company.</p><div class="blist">${G.targets.map((o) => `<div class="bitem" style="grid-template-columns:minmax(0,1fr) auto"><div><b>${esc(o.name)}</b> <span class="muted">${esc(o.sname)}</span><br><span class="muted">${fmt(o.users)} ${U()} · bid ${money(o.ask)} cash</span></div><button class="btn alt sm" data-act="g_hostile" data-v="${o.k}">Launch bid</button></div>`).join('')}</div>` : '<p class="muted">No targets right now.</p>'}
 <h3 class="pbh">Put it all under one name</h3><p class="muted">${G.units.length ? `Rename the group. ${esc(G.main || S.co)} becomes one of its brands. Costs ₹5 lakh.` : 'Needs a second company first.'}</p><div class="row" style="gap:8px;flex-wrap:wrap"><input id="rbn" placeholder="Group name" maxlength="24" ${G.units.length ? '' : 'disabled'}><button class="btn sm" data-act="g_rebrand" ${G.units.length ? '' : 'disabled'}>Rebrand</button></div>
 <button class="btn alt" data-act="close" style="margin-top:12px">Close</button>`;
}
const STAR = (n: any) => '★'.repeat(n) + '☆'.repeat(5 - n);
const FLAG = (c: any) => (COUNTRY_LIST.find((x) => x.id === c) || {}).flag || '';
function empireHTML(tab: any) {
  const I = empireInfo(S),
    m = I.market,
    tabs = [
      ['market', 'Stock market'],
      ...(I.abroad.length ? [['abroad', 'Go abroad']] : []),
      ['invest', 'Invest'],
      ['legacy', 'Legacy'],
      ['ranks', 'Rankings'],
    ];
  let b = '';
  if (tab === 'market') {
    b = m.listed
      ? `<div class="stat2"><div><span class="muted">Share price</span><b>${money(m.px)}</b></div><div><span class="muted">vs IPO price</span><b class="${m.px >= m.ipoPx ? '' : 'red'}">${m.px >= m.ipoPx ? '+' : ''}${Math.round((m.px / m.ipoPx - 1) * 100)}%</b></div><div><span class="muted">Analysts say</span><b>${m.rating}</b></div><div><span class="muted">Board seats held by outsiders</span><b>${m.seats}</b></div></div>
   <p class="muted">Every quarter you report results against the growth you promised. Beat it and the stock jumps; miss it and the stock falls, analysts turn on you and activist investors start buying in. ${m.weak ? '<b class="red">The stock is far below your IPO price. One more bad quarter and the board may replace you.</b>' : ''}</p>
   <h3 class="pbh">Take the company private</h3><p class="muted">Buy out every public shareholder at a 25% premium: ${money(m.privCost)}. You put in ${money(m.privCash)} of company cash and a private equity partner funds the rest for a stake. No more quarterly results, but you can list again after a year.</p><button class="btn alt sm" data-act="e_priv">Take ${esc(S.co)} private</button>`
      : m.wasListed
        ? `<p>${esc(S.co)} is private again.</p><p class="muted">${m.relistIn ? `You can list again in ${m.relistIn} month${m.relistIn === 1 ? '' : 's'}.` : `You can list on the ${esc(m.exch)} again and sell 10% of the company.`}</p><button class="btn sm" data-act="e_relist" ${m.relistIn ? 'disabled' : ''}>List again</button>`
        : `<p class="muted">Quarterly results, analysts and activist investors start once you list on the ${esc(m.exch)}. Raise your rounds to get there.</p>`;
    b += `<h3 class="pbh">Your own money</h3><p>You personally hold <b>${money(I.pcash)}</b> and own <b>${m.own}%</b> of ${esc(S.co)}.</p><p class="muted">Sell 1% of your stake to fund your angel investments. Owning less makes it easier for a board to replace you.</p><button class="btn alt sm" data-act="e_cash" ${I.unlocked ? '' : 'disabled'}>Sell 1% of my stake</button>${I.unlocked ? '' : '<p class="muted">Unlocks after your Series B or a listing.</p>'}`;
  } else if (tab === 'abroad') {
    const n = I.abroad.filter((x) => x.live).length;
    b = `<p class="muted">Open your company in another country. Each one has its own filings, taxes and customers. Get all ${I.abroad.length} live for <b>a company in every market</b>. ${n} of ${I.abroad.length} live.</p>${I.unlocked ? '' : '<p class="red">Unlocks after your Series B or a listing.</p>'}<div class="blist">${I.abroad
      .map(
        (
          x,
        ) => `<div class="bitem" style="grid-template-columns:minmax(0,1fr)"><div><b><!--nolt-->${x.flag} ${esc(x.name)}<!--/nolt--></b>${x.fit ? ' <span class="tag ok">Your sector is hot here</span>' : ''}<br>
   ${x.live ? `<span class="muted">${fmt(x.users)} ${U()} · ${money(x.rev)}/month</span>` : x.open ? `<span class="muted">Setting up: step ${Math.min(4, x.step + 1)} of 4</span>` : `<span class="muted">Entry costs ${money(x.entry)}</span>`}</div>
   ${x.open && !x.live ? `<ol class="muted" style="margin:6px 0 0 18px">${x.steps.map((st) => `<li>${st.done ? '✓ ' : ''}<!--nolt-->${esc(st.name)}<!--/nolt--> · ${money(st.cost)}${st.busy ? ' · being processed' : ''}</li>`).join('')}</ol>` : ''}
   <div class="row" style="gap:6px;margin-top:6px">${!x.open ? `<button class="btn alt sm" data-act="e_open" data-v="${x.id}" ${I.unlocked ? '' : 'disabled'}><!--nolt-->Expand to ${esc(x.name)}<!--/nolt--></button>` : !x.live ? `<button class="btn sm" data-act="e_file" data-v="${x.id}" ${x.steps.some((st) => st.busy) ? 'disabled' : ''}><!--nolt-->File: ${esc((x.steps.find((st) => !st.done) || {}).name || '')}<!--/nolt--></button>` : `<button class="btn alt sm" data-act="e_push" data-v="${x.id}">Launch campaign</button>`}</div></div>`,
      )
      .join('')}</div>`;
  } else if (tab === 'invest') {
    const live = I.port.filter((p: any) => p.st === 'live');
    b = `<p class="muted">Back other founders with your own money. Most startups fail, a few return many times what you put in. You have <b>${money(I.pcash)}</b>. Portfolio worth ${money(I.portValue)} · ${I.exits} exit${I.exits === 1 ? '' : 's'}.</p>${I.unlocked ? '' : '<p class="red">Unlocks after your Series B or a listing.</p>'}
   <h3 class="pbh">This quarter's pitches</h3><div class="blist">${I.deals.map((d, k) => `<div class="bitem" style="grid-template-columns:minmax(0,1fr) auto"><div><b>${FLAG(d.c)} ${esc(d.n)}</b> <span class="muted">${esc(d.sec)} · ${['Pre-seed', 'Seed', 'Series A'][d.stage]}</span><br><span class="muted">Team ${STAR(d.sig.team)} · Traction ${STAR(d.sig.traction)} · Market ${STAR(d.sig.market)}</span><br><span class="muted">${money(d.ask)} for ${Math.round((d.ask / d.val) * 1000) / 10}% (valued at ${money(d.val)})</span></div>${d.taken ? '<span class="tag ok">Invested</span>' : `<button class="btn sm" data-act="e_inv" data-v="${k}" ${I.unlocked && I.pcash >= d.ask ? '' : 'disabled'}>Invest</button>`}</div>`).join('')}</div>
   <h3 class="pbh">Your portfolio</h3>${I.port.length ? `<div class="blist">${I.port.map((p: any, i: any) => `<div class="bitem" style="grid-template-columns:minmax(0,1fr) auto"><div><b>${FLAG(p.c)} ${esc(p.n)}</b> <span class="muted">${esc(p.sec)} · ${esc(p.stage)}</span><br><span class="muted">${p.st === 'live' ? `Your ${p.own}% is worth ${money(p.stake)} (you put in ${money(p.cost)})` : esc(p.note)}</span>${p.st === 'live' ? `<br><span class="muted">${esc(p.note)}</span>` : ''}</div>${p.st === 'live' ? `<button class="btn alt sm" data-act="e_adv" data-v="${i}" ${p.canAdvise ? '' : 'disabled'}>Advise</button>` : `<span class="tag ${p.st === 'exit' ? 'ok' : ''}">${p.st === 'exit' ? 'Exited' : 'Shut down'}</span>`}</div>`).join('')}</div>` : '<p class="muted">No investments yet.</p>'}`;
  } else if (tab === 'legacy') {
    const L = I.legacy;
    b = `<p>${esc(I.name)} is <b>${I.age}</b>${I.gen > 1 ? `, the ${['', '', 'second', 'third', 'fourth', 'fifth', 'sixth'][I.gen] || I.gen + 'th'} person to run ${esc(S.co)}` : ''}.</p>
   <div class="stat2"><div><span class="muted">Legacy score</span><b>${fmt(L.score)}</b></div><div><span class="muted">Net worth</span><b>${money(L.worth)}</b></div><div><span class="muted">Jobs created</span><b>${fmt(L.jobs)}</b></div><div><span class="muted">Countries</span><b>${L.countries}</b></div><div><span class="muted">Years</span><b>${L.years}</b></div><div><span class="muted">Generations</span><b>${L.gens}</b></div></div>
   ${I.gens.length ? `<h3 class="pbh">Who ran ${esc(S.co)}</h3><ul class="muted">${I.gens.map((g: any) => `<li>${esc(g.name)}: ${esc(g.from)} to ${esc(g.to)}, handed over at ${money(g.value)}</li>`).join('')}<li>${esc(I.name)}: now</li></ul>` : ''}
   <h3 class="pbh">Hand over the company</h3><p class="muted">Pick a successor and keep playing as them: your child, your partner in the business, an outside chief executive, or one of the people who built it. Opens at 45 or after five years. At 60 the board starts asking.</p>${(() => {
     const yrs = Math.max(0, Math.min(45 - I.age, 5 - Math.floor((S.mi || 0) / 12)));
     return yrs > 0
       ? `<button class="btn alt sm" disabled>Choose a successor</button><p class="muted">Opens in ${yrs} year${yrs === 1 ? '' : 's'}.</p>`
       : '<button class="btn alt sm" data-act="e_succ">Choose a successor</button>';
   })()}
   <h3 class="pbh">Retire</h3><p class="muted">End the run whenever you like. Your legacy score goes into the Hall of Fame and earns reputation for your next company.</p><button class="btn red sm" data-act="askRetire">Retire</button>`;
  } else {
    b = `<p class="muted">How ${esc(S.co)} compares, by total value (company, foreign companies and group). Worth ${money(I.value)} today.</p><div class="blist">${I.ladder.map((r) => `<div class="bitem" style="grid-template-columns:minmax(0,1fr) auto"><div><b>${esc(r.n)}</b><div class="prog"><i style="width:${Math.min(100, Math.round((I.value / r.at) * 100))}%"></i></div><span class="muted">about ${money(r.at)}</span></div>${r.hit ? '<span class="tag ok">Reached</span>' : '<span></span>'}</div>`).join('')}</div><p class="muted">Thresholds are rough 2026 values of the companies at each spot.</p>`;
  }
  return `<h2>Empire${I.macro ? ` <span class="tag">${esc(I.year)}</span>` : ''}</h2><div class="row tabrow" style="gap:6px;flex-wrap:wrap;margin-bottom:8px">${tabs.map(([k, t]) => `<button class="btn ${k === tab ? '' : 'alt'} sm" data-act="e_tab" data-v="${k}" aria-pressed="${k === tab}">${t}</button>`).join('')}</div><div class="emp-body">${b}</div><button class="btn alt" data-act="close" style="margin-top:12px">Close</button>`;
}
function succHTML(M: any) {
  return `<h2>${M.forced ? 'Time to hand over' : 'Choose a successor'}</h2><p class="muted">${M.forced ? `<!--nolt-->${esc(S.name)}<!--/nolt--> is past 70. The board needs a successor now.` : 'Whoever you pick runs the company from now on, and you play as them.'}</p><div class="choices">${M.opts.map((o: any) => `<button class="btn alt" data-act="succeed" data-v="${o.k}"><b>${esc(o.name)}, ${o.age}</b><small>${esc(o.role)}. ${esc(o.d)}</small></button>`).join('')}</div>${M.forced ? '' : '<button class="btn alt" data-act="close" style="margin-top:8px">Not now</button>'}`;
}
function lineHTML([w, t]: any) {
  if (!t) return '';
  /* turned down (or lost) as co-founder: your head of operations speaks instead */ if (
    w === 'priya' &&
    S &&
    S.flags &&
    S.flags.priya &&
    S.flags.priya !== 'cofounder'
  )
    w = 'opsl';
  return `<div class="line ${w === 'you' ? 'me' : ''}"><span class="av">${faceSVG(w, 40, t)}</span><div><b><!--nolt-->${esc(w === 'you' ? 'You' : castName(S, w))}<!--/nolt--></b>${w === 'you' ? '' : ` <span class="muted">${esc(castRole(S, w))}</span>`}<p>${esc(t)}</p></div></div>`;
}
function arcHTML(e: any) {
  return `${e.arc ? `<span class="tag arc">📖 ${esc(e.arc.name)}: part ${e.arc.step} of ${e.arc.of}</span>` : ''}${e.lines && e.lines.length ? `<div class="dlg dlg-sm">${e.lines.map(lineHTML).join('')}</div>` : ''}`;
}
function missionsHTML() {
  if (!ME) return "<h2>Today's founder goals</h2><p>Loading…</p>";
  const ms = ME.missions || [];
  return `<h2>Today's founder goals</h2><p class="muted">Three goals a day, one picked to train your weakest founder skill. New goals at midnight IST. <b>Next reset in ${resetIn()}.</b> Gems buy extra Wildcards.</p><div class="blist">${ms.map((m: any) => `<div class="bitem" style="grid-template-columns:minmax(0,1fr) auto"><div><b>${esc(m.label)}</b><div class="prog"><i style="width:${Math.round((m.progress / m.goal) * 100)}%"></i></div><span class="muted">${m.progress} / ${m.goal} · ${m.gems} gems${m.why ? ` · ${esc(m.why)}` : ''}</span></div>${m.claimed ? '<span class="tag ok">Claimed</span>' : `<button class="btn" data-act="claim" data-v="${esc(m.id)}" ${m.done ? '' : 'disabled'}>Claim</button>`}</div>`).join('') || '<p>Start a company to get goals.</p>'}</div>
 <p class="muted">Days in a row: ${ME.wallet.streak}. A day off pauses the count; it never resets.</p><button class="btn alt" data-act="close">Close</button>`;
}
function shopHTML() {
  if (!ME) return '<h2>Shop</h2><p>Loading…</p>';
  const w = ME.wallet;
  return `<h2>Shop</h2><p>You have <b>${w.gems} gems</b>.</p>${(ME.skins || []).length ? '<h3>Campus skins</h3>' : ''}<div class="blist">${(
    ME.skins || []
  )
    .map((k: any) => {
      const own = w.skins.includes(k.id),
        on = w.skin === k.id;
      return `<div class="bitem" style="grid-template-columns:minmax(0,1fr) auto"><div><b class="lil" style="font-size:17px">${esc(k.name)}</b><div class="muted">${esc(k.note)}</div></div>${on ? '<span class="tag ok">Equipped</span>' : own ? `<button class="btn alt" data-act="equip" data-v="${k.id}">Use</button>` : `<button class="btn" data-act="buySkin" data-v="${k.id}" ${w.gems < k.gems ? 'disabled' : ''}>${k.gems} gems</button>`}</div>`;
    })
    .join('')}</div>
 <h3 style="margin-top:12px">Wildcards</h3><div class="row"><button class="btn alt" data-act="buyWc" ${w.gems < ME.prices.wildcard ? 'disabled' : ''}>+1 Wildcard · ${ME.prices.wildcard} gems</button>${adsOn() && w.ads.wildcard > 0 ? `<button class="btn alt" data-act="ad" data-v="wildcard">Free Wildcard · watch an ad</button>` : ''}</div>
 <h3 style="margin-top:12px">Free gems</h3><div class="row">${adsOn() ? `<button class="btn alt" data-act="ad" data-v="gems" ${w.ads.gems > 0 ? '' : 'disabled'}>Watch an ad · +3 gems (${Math.max(0, w.ads.gems)} left today)</button>` : ''}<button class="btn alt" data-act="missions">Daily missions</button></div>
 ${w.payments && (w.packs || []).length ? `<h3 style="margin-top:12px">Gem packs</h3><div class="packs">${w.packs.map((k: any) => `<button class="pack" data-act="buyPack" data-v="${esc(k.sku)}" ${PAYING ? 'disabled' : ''}>${k.tag ? `<span class="tag">${esc(k.tag)}</span>` : ''}<b>${k.gems} gems</b><span class="muted">${esc(k.label)}</span><span class="price">${esc(k.price)}</span></button>`).join('')}</div><p class="muted small">Paid securely with Razorpay (UPI, cards, net banking). Gems are a virtual item with no cash value. <a href="/refunds" target="_blank" rel="noopener">Refunds</a></p>` : ''}<button class="btn alt" data-act="close">Close</button>`;
}
const ST: any = {
  new: ['Not contacted', ''],
  asked: ['Waiting for a reply…', 'pend'],
  meeting: ['First meeting scheduled', 'pend'],
  partner: ['Partner meeting', 'pend'],
  sheet: ['Term sheet', 'ok'],
  pass: ['Passed', 'due'],
};
const LIQ = (v: any) => (v ? `${v}x ${''}` : 'none');
function deckHTML(M: any) {
  const g = GOALS[M.g];
  return `<span class="muted">${esc(g.n)} · step 1 of 5</span><h2>Build your pitch deck</h2><p>Every investor reads slide 2 first. These three are true for ${esc(S.co)} today. Investors who care about the same thing lean in, and a weak story costs you with everyone.</p>
 <div class="choices">${E.deckInfo()
   .map(
     (l, i) =>
       `<button class="btn alt" data-act="deck" data-v="${i}"><span>${esc(l.l)}</span><small class="pv"><span>${esc(l.d)}</span></small></button>`,
   )
   .join('')}</div>
 <p class="muted" style="margin-top:10px">Then you'll reach out to investors, take meetings, pitch partners, compare term sheets, and close after due diligence.</p>`;
}
/* --- Partner introductions and live feedback --- */
function partnerCard(id: string, meeting?: any, snapshot?: any) {
  if (CC() !== 'in' || (meeting && !meeting.partner)) return '';
  const p = meeting?.partner || snapshot || brief(S, id);
  if (!p) return '';
  const change = meeting?.notes?.at(-1) || '';
  const reaction = meeting?.step
    ? change.startsWith('-')
      ? 'worried'
      : change.startsWith('+0 ')
        ? ''
        : 'great'
    : p.line;
  const name = id === 'neel' ? castName(S, 'rohan') : p.name;
  const focus = (
    { customers: 'Customer loyalty', margin: 'Profitability', team: 'Team morale', growth: 'Growth' } as Record<
      string,
      string
    >
  )[p.focus];
  const points = p.points && !meeting?.step ? `${p.points > 0 ? '+' : ''}${p.points} confidence` : '';
  const color = partnerColor[p.focus as keyof typeof partnerColor];
  const delivery = S.partnerResults?.[id];
  const evidence =
    delivery?.need && S.promise?.inv !== id
      ? ` ${money(delivery.actual)} a month against ${money(delivery.need)} promised.`
      : '';
  const memory = !meeting?.step && p.memory ? `<div class="partner-memory">${esc(p.memory + evidence)}</div>` : '';
  const link = !meeting && connection(S, id);
  const subtitle = [focus, link || '', points].filter(Boolean).join(' · ');
  return `<div class="partner-head${meeting ? ' partner-room' : ''}" style="--partner:${color}">
    ${meeting ? room(S.city) : ''}${faceSVG('partner-' + id, meeting ? 124 : 53, reaction, name)}
    <span><strong>${esc(name)}</strong><small>${esc(invN(id))}</small><em>${esc(subtitle)}</em></span>
  </div>${memory}${!meeting && !snapshot ? `<div class="partner-quote">“${esc(p.line)}”</div>` : ''}`;
}
function raiseHTML() {
  const f: any = S.fr;
  if (!f) return `<h2>No fundraise running</h2><button class="btn alt" data-act="close">Close</button>`;
  const g = GOALS[f.g],
    lead = LEADS.find((l) => l[0] === f.lead);
  const invRow = (x: any, k: any) => {
    const d: any = INVD(x.id),
      [t, c] = ST[x.st] || ['', ''];
    const card = x.st === 'pass' ? '' : partnerCard(x.id, undefined, x.met);
    const status =
      x.st === 'new'
        ? ''
        : `<div><span class="tag ${c}">${x.st === 'pass' ? 'Passed · ' + esc(x.why || '') : t}</span>${x.warm ? ' <span class="muted">warm intro</span>' : ''}</div>`;
    const actions =
      x.st === 'new' && !f.dd
        ? `<div class="partner-outreach">${f.intros ? `<button class="btn sm" data-act="reach" data-v="${k}|1">Warm intro</button>` : ''}<button class="btn alt sm" data-act="reach" data-v="${k}|0">Cold email</button></div>`
        : '';
    return `<div class="bitem" style="grid-template-columns:minmax(0,1fr);gap:10px;overflow-wrap:anywhere">
    ${card || `<div><b class="lil">${esc(d.n)}</b> · ${esc((INVTYPE as any)[d.t] || '')}</div>`}
    ${card ? `<details class="partner-info"><summary class="muted">${esc((INVTYPE as any)[d.t] || '')} · ${d.likes === f.lead ? 'Deck matches' : 'Prefers ' + esc(d.likes)}</summary>${esc(d.d)}</details>` : x.st === 'pass' ? '' : `<div class="muted">${esc(d.d)} Prefers ${esc(d.likes)}.</div>`}
    ${status}${actions}</div>`;
  };
  const terms = f.sheets.length
    ? `<h3 style="margin-top:14px">Term sheets</h3><div class="scroll"><table class="pl wide terms"><thead><tr><th></th>${f.sheets.map((sh: any) => `<th>${esc(invN(sh.id))}${CC() === 'in' && partner(sh.id) ? `<br><small>${esc(sh.id === 'neel' ? castName(S, 'rohan') : partner(sh.id)?.name)}</small>` : ''}</th>`).join('')}</tr></thead><tbody>
  ${[
    ['Instrument', (sh: any) => esc(sh.inst)],
    ...(f.sheets.some((sh: any) => sh.commitment) ? [['Commitments', (sh: any) => esc(sh.commitment || '—')]] : []),
    ...(f.sheets.some((sh: any) => sh.episode) ? [['Podcast', (sh: any) => esc(sh.episode || '—')]] : []),
    ['Pre-money valuation', (sh: any) => (sh.govt ? '—' : money(sh.pre))],
    ['Amount', (sh: any) => money(sh.amt) + (sh.cut ? ' <span class="neg">cut, sales fell</span>' : '')],
    ['Good until', (sh: any) => 'end of ' + E.dstr(E.offerEnds(sh))],
    [
      'Your dilution',
      (sh: any) => (sh.govt ? 'none now' : Math.round((sh.amt / (sh.pre + sh.amt)) * 1000) / 10 + '% + ESOP top-up'),
    ],
    [
      'Liquidation preference',
      (sh: any) =>
        sh.govt
          ? '—'
          : `<span class="term-sheet-liquidation-preference">${sh.liq}x ${sh.part ? 'participating' : 'non-participating'}</span>`,
    ],
    [
      'Anti-dilution',
      (sh: any) =>
        sh.govt
          ? '—'
          : `<span class="term-sheet-anti-dilution">${sh.ratchet === 'full' ? 'Full ratchet' : 'Broad-based weighted average'}</span>`,
    ],
    ['Board seat', (sh: any) => (sh.board ? 'Yes, 1' : 'No')],
    ['ESOP pool (pre-money)', (sh: any) => (sh.esop ? sh.esop + '%' : '—')],
    ['Pro-rata rights', (sh: any) => (sh.proRata ? 'Yes' : 'No')],
    [
      'Foreign money (FEMA)',
      (sh: any) =>
        sh.foreign
          ? countryInfo(S).id === 'in'
            ? 'Yes: valuation report + FC-GPR'
            : 'Yes: valuation report and filings'
          : 'No',
    ],
  ]
    .map(([k, fn]: any) => `<tr><td>${k}</td>${f.sheets.map((sh: any) => `<td>${fn(sh)}</td>`).join('')}</tr>`)
    .join('')}
  ${f.dd ? '' : `<tr><td></td>${f.sheets.map((sh: any, k: any) => `<td><div class="row" style="flex-direction:column;gap:6px">${dealTag(sh)}${!sh.govt && !sh.countered ? `<button class="btn alt sm" data-act="counter" data-v="${k}|0">Ask for 12% more cash at the same stake</button><button class="btn alt sm" data-act="counter" data-v="${k}|1">Request 1× non-participating, broad-based protection and ${Math.max(5, (sh.esop || 5) - 5)}% ESOP</button>` : ''}<button class="btn sm" data-act="sign" data-v="${k}">Sign</button></div></td>`).join('')}</tr>`}</tbody></table></div>
  <p class="muted">${f.sheets.length} active ${f.sheets.length === 1 ? 'offer' : 'offers'} · One counter per offer.</p>${(() => {
    const n = f.inv.filter((x: any) => x.st === 'asked' || x.st === 'meeting' || x.st === 'partner').length;
    return !f.dd && n
      ? `<p class="muted">${n} more investor${n > 1 ? 's are' : ' is'} still talking to you. Their answers keep coming in real time, even while you wait for the next month. Sign now, or wait: another term sheet adds leverage, but some investors pass.</p>`
      : '';
  })()}`
    : '';
  const dd = f.dd
    ? `<div class="story"><b>Due diligence with ${esc(invN(f.dd.sheet.id))}</b><p>Lawyers are checking your filings, contracts and cap table. Closes ${esc(clkLeft(f.dd.at - S.clock))}.</p><div class="prog"><i style="width:${Math.round(clamp(100 - ((f.dd.at - S.clock) / (f.dd.len || 45)) * 100))}%"></i></div></div>`
    : '';
  return `<span class="muted">Deck leads with ${esc(lead ? lead[0] : '')} · ${f.intros} warm intro${f.intros === 1 ? '' : 's'} left</span><h2>Your ${esc(g.n)}</h2>${dd}
  ${(() => {
    const cur = f.dd ? 5 : f.sheets.length ? 4 : f.inv.some((x: any) => x.st === 'partner' || x.st === 'sheet') ? 3 : 2,
      L = ['Deck', 'Outreach', 'Partner meetings', 'Term sheets', 'Due diligence'],
      nx = [
        'Reach out to investors below',
        f.inv.some((x: any) => x.st === 'new')
          ? f.intros
            ? 'Choose who gets a warm intro'
            : 'Send cold emails to reach more investors'
          : 'Wait for replies, then pitch partners',
        'Win a partner meeting to get a term sheet',
        'Compare, counter or sign a term sheet',
        'Lawyers are checking everything',
      ];
    return `<ol class="stepper" aria-label="Round progress">${L.map((l, i) => `<li class="${i + 1 < cur ? 'done' : i + 1 === cur ? 'cur' : ''}" ${i + 1 === cur ? 'aria-current="step"' : ''}><i>${i + 1 < cur ? '✓' : i + 1}</i>${l}</li>`).join('')}</ol><p class="muted step-now">Step ${cur} of 5: ${nx[cur - 1]}.</p>`;
  })()}
  ${biddingRoom(E.bidInfo(), { esc, money })}${terms}${founderRecordHTML()}<h3 style="margin-top:14px">Investors</h3><div class="blist">${f.inv.map(invRow).join('')}</div>
  <details class="gloss"><summary>What do these terms mean?</summary><dl class="reg">
  <dt>Liquidation preference</dt><dd>If the company is sold, this investor gets their money back first (1x), or double (2x). "Participating" means they also share in what's left. Harsh preferences can leave founders with little from a modest sale.</dd>
  <dt>Anti-dilution</dt><dd>Protects the investor if a later round is priced lower (a down round). Full ratchet re-prices their shares completely, at your expense. Broad-based weighted average is the founder-friendly standard.</dd>
  <dt>ESOP pool</dt><dd>Shares set aside for employees, usually created before the new money comes in, so it dilutes you, not the investor. A bigger pool makes hiring cheaper in the game.</dd>
  <dt>Pro-rata rights</dt><dd>The right to invest again in future rounds to keep their percentage.</dd>
${
  countryInfo(S).id === 'in'
    ? `  <dt>iSAFE and CCPS</dt><dd>Indian angels often use iSAFE notes, which are issued as CCPS (compulsorily convertible preference shares) to fit company law. Priced VC rounds in India also use CCPS, which convert to equity later, for example at an IPO.</dd>
  <dt>Foreign money</dt><dd>${countryInfo(S).id === 'in' ? 'Under FEMA, shares issued to foreign investors must be priced at or above fair value, backed by a valuation report, and reported to the RBI on Form FC-GPR within 30 days of allotment.' : 'Shares issued to foreign investors need a valuation report and the local filings for money from abroad.'}</dd>
  <dt>Startup India Seed Fund</dt><dd>A government scheme for DPIIT-recognised startups, given through incubators as grants, convertible debentures or debt.</dd>`
    : `<dt>SAFE and convertible notes</dt><dd>Early angels often invest through a SAFE or a convertible note: money now, turned into shares at the next priced round, usually at a discount or capped valuation.</dd>`
}</dl><p class="muted">${DISC}</p></details>
  <button class="btn alt" style="margin-top:10px" data-act="close">Close</button>`;
}
function donut(parts: any) {
  let a: any = 0;
  const C = 2 * Math.PI * 40,
    cols = ['#3d8bff', '#22d3ee', '#8b7bff', '#2fd17b', '#f5b83d', '#ff7a9a', '#94a3b8', '#5eead4', '#64748b'];
  return `<svg viewBox="0 0 100 100" class="donut" role="img" aria-label="Cap table chart">${parts
    .map((p: any, i: any) => {
      const len = (C * p.p) / 100,
        el = `<circle r="40" cx="50" cy="50" fill="none" stroke="${cols[i % cols.length]}" stroke-width="16" stroke-dasharray="${len} ${C - len}" stroke-dashoffset="${-a}" transform="rotate(-90 50 50)"/>`;
      a += len;
      return el;
    })
    .join(
      '',
    )}<text x="50" y="47" text-anchor="middle" font-size="9" fill="currentColor">You own</text><text x="50" y="60" text-anchor="middle" font-size="14" font-weight="800" fill="currentColor">${S.own}%</text></svg>
  <div class="legend">${parts.map((p: any, i: any) => `<span><i style="background:${cols[i % cols.length]}"></i>${esc(p.n)} · ${p.p.toFixed(1)}%</span>`).join('')}</div>`;
}
function capHTML() {
  const cap = S.cap || [
      { n: 'You', p: S.own, kind: 'founder' },
      ...(S.own < 100 ? [{ n: 'Others', p: 100 - S.own, kind: 'common' }] : []),
    ],
    parts = cap.filter((x: any) => x.p > 0);
  return `<h2>Cap table</h2><p class="muted">Who owns ${esc(S.co)}. Every round dilutes everyone a little.</p><div class="capwrap">${donut(parts)}</div>
 <div class="scroll"><table class="pl wide own"><thead><tr><th>Holder</th><th class="num">Stake</th><th>Instrument and terms</th></tr></thead><tbody>${cap.map((x: any) => `<tr><td><b>${esc(x.n)}</b>${x.round ? `<br><span class="muted">${esc(x.round)}</span>` : ''}</td><td class="num">${x.kind === 'note' ? 'converts later' : x.p.toFixed(2) + '%'}</td><td class="muted">${x.kind === 'inv' ? `${esc(x.inst || '')} · invested ${money(x.amt)} · ${x.liq ? x.liq + 'x ' + (x.part ? 'participating' : 'non-participating') : 'converted'}${x.ratchet === 'full' ? ' · full ratchet' : ''}${x.board ? ' · board seat' : ''}` : x.kind === 'note' ? `${esc(x.inst || '')} · ${money(x.amt)}` : x.kind === 'esop' ? 'Reserved for employees' : x.kind === 'public' ? 'Listed shares' : x.kind === 'founder' ? 'Common shares' : 'Common shares'}</td></tr>`).join('')}</tbody></table></div>
 ${S.boardSeats ? `<p class="muted">Investors hold ${S.boardSeats} board seat${S.boardSeats > 1 ? 's' : ''}. With 3 or more, the board can replace you as CEO.</p>` : ''}`;
}
function bars() {
  const ms = S.fin.months.slice(-12);
  if (ms.length < 2) return '<p class="muted">Charts appear after two months of numbers.</p>';
  const mx = Math.max(1, ...ms.map((m: any) => Math.max(m.rev, m.sal + m.ops))),
    W2 = 320,
    H2 = 120,
    bw = W2 / ms.length;
  return `<svg viewBox="0 0 ${W2} ${H2 + 16}" class="bars" role="img" aria-label="Revenue and costs, last ${ms.length} months">${ms
    .map((m: any, i: any) => {
      const rh = (m.rev / mx) * H2,
        ch = ((m.sal + m.ops) / mx) * H2;
      return `<rect x="${i * bw + bw * 0.12}" y="${H2 - rh}" width="${bw * 0.36}" height="${rh}" rx="2" fill="#3fbf8f"><animate attributeName="height" from="0" to="${rh}" dur=".6s"/><animate attributeName="y" from="${H2}" to="${H2 - rh}" dur=".6s"/></rect><rect x="${i * bw + bw * 0.52}" y="${H2 - ch}" width="${bw * 0.36}" height="${ch}" rx="2" fill="#e8504a" opacity=".85"><animate attributeName="height" from="0" to="${ch}" dur=".6s"/><animate attributeName="y" from="${H2}" to="${H2 - ch}" dur=".6s"/></rect>`;
    })
    .join('')}
 <text x="0" y="${H2 + 13}" font-size="9" fill="currentColor" opacity=".7">${esc(ms[0].m)}</text><text x="${W2}" y="${H2 + 13}" font-size="9" fill="currentColor" opacity=".7" text-anchor="end">${esc(ms[ms.length - 1].m)}</text></svg><div class="legend"><span><i style="background:#3fbf8f"></i>Revenue</span><span><i style="background:#e8504a"></i>Costs</span></div>`;
}

function booksHTML() {
  const f: any = S.fin,
    ms = (f.months || []).slice(-6),
    c = f.cur,
    gd = goods(),
    infL = gd ? 'Distributors & logistics' : 'Servers & hosting';
  const pc = (a: any, b: any) => (b > 0 ? `${a >= b ? '▲' : '▼'} ${Math.abs(Math.round((a / b - 1) * 100))}%` : '');
  const rows = [
    ['Revenue', 'rev', 1],
    ['Payroll', 'sal'],
    ['Marketing', 'mk'],
    [infL, 'inf'],
    ['Office & rent', 'off'],
    ['Admin, tools & compliance', 'adm'],
  ];
  const tot = (m: any) => m.sal + m.mk + m.inf + m.off + m.adm,
    net = (m: any) => m.rev - tot(m) + (m.other || 0);
  const live = { rev: Math.round(c.rev), sal: Math.round(c.sal), mk: Math.round(c.mk || 0) };
  const head = ms.length ? `<tr><th></th>${ms.map((m: any) => `<th>${esc(m.m)}</th>`).join('')}</tr>` : '';
  const body = ms.length
    ? rows
        .map(
          ([n, k, g]) =>
            `<tr class="${g ? 'g' : ''}"><td>${n}</td>${ms
              .map((m: any, i: any) => {
                const v = m[k] || 0,
                  prev = i ? ms[i - 1][k] || 0 : 0;
                return `<td>${money(v)}${i && prev ? `<small class="${(k === 'rev') === v >= prev ? 'up' : 'down'}">${pc(v, prev)}</small>` : ''}</td>`;
              })
              .join('')}</tr>`,
        )
        .join('') +
      `<tr class="tot"><td>Net result</td>${ms.map((m: any) => `<td class="${net(m) >= 0 ? 'up' : 'down'}">${money(net(m))}</td>`).join('')}</tr>`
    : '';
  const fys = Object.keys(f.fys || {}).slice(-3),
    F = f.fys || {};
  const fyBody = fys.length
    ? `<h3>Year on year</h3><div class="tscroll"><table class="ledger"><tr><th></th>${fys.map((y) => `<th>${esc(y)}</th>`).join('')}</tr>${[
        ['Revenue', 'rev'],
        ['Payroll', 'sal'],
        ['Marketing', 'mk'],
        [infL, 'inf'],
        ['Office & rent', 'off'],
        ['Admin, tools & compliance', 'adm'],
        ['Income tax', 'tax'],
      ]
        .map(
          ([n, k]) =>
            `<tr><td>${n}</td>${fys
              .map((y, i) => {
                const v = F[y][k] || 0,
                  pv = i ? F[fys[i - 1]][k] || 0 : 0;
                return `<td>${money(v)}${i && pv ? `<small class="${(k === 'rev') === v >= pv ? 'up' : 'down'}">${pc(v, pv)}</small>` : ''}</td>`;
              })
              .join('')}</tr>`,
        )
        .join('')}</table></div>`
    : '<p class="muted">Year-on-year columns appear once your first financial year closes (31 March).</p>';
  let pay = '';
  const PI: any = S.phase === 'hq' ? E.payrollInfo() : null;
  if (PI) {
    pay = `<h3>Payroll this month</h3><div class="tscroll"><table class="ledger">${PI.rows.map((x: any) => `<tr><td>${esc(x.n)} × ${x.k}</td><td>${money(x.amt)}</td></tr>`).join('') || (PI.staff.k ? '' : '<tr><td>No hires yet</td><td>' + money(0) + '</td></tr>')}${PI.staff.k ? `<tr><td>Everyone else × ${PI.staff.k.toLocaleString('en-US')}</td><td>${money(PI.staff.amt)}</td></tr>` : ''}${PI.ai ? `<tr><td>AI agents</td><td>${money(PI.ai)}</td></tr>` : ''}<tr class="tot"><td>Total for ${PI.people.toLocaleString('en-US')} ${PI.people === 1 ? 'person' : 'people'}</td><td>${money(PI.total)}</td></tr></table></div><p class="muted">Salaries, PF and benefits come out of cash on the last day of every month. A pending hire is not paid until they join.</p>`;
  }
  return `<p class="muted">Every rupee, month by month. Green and red arrows compare with the month before.</p>${ms.length ? `<div class="tscroll"><table class="ledger">${head}${body}</table></div>` : '<p class="muted">Your first month closes soon. Then you will see the full breakdown here.</p>'}
 <h3>This month so far</h3><p>Revenue ${money(live.rev)} · payroll ${money(live.sal)}${live.mk ? ` · marketing ${money(live.mk)}` : ''}</p>${pay}${fyBody}<p class="muted">Costs are split into categories from your real spend: payroll, the marketing budget you set, and operations (servers or distributors, office and admin). Tap a word like <span class="gl" data-gl="burn">burn</span> or <span class="gl" data-gl="runway">runway</span> if you want it explained.</p>`;
}

/* ---------- feature guide: everything you can do, where it is, and how to unlock the rest ---------- */
const GSEEN = (() => {
  try {
    return new Set(JSON.parse(localStorage.getItem('runway-feat') || '[]'));
  } catch (e) {
    return new Set();
  }
})();
const gsave = () => {
  try {
    localStorage.setItem('runway-feat', JSON.stringify([...GSEEN]));
  } catch (e) {}
};
function features(): any {
  const ph = S.phase,
    hq = ph === 'hq',
    live = ph === 'garage' || ph === 'hq',
    rev = mrr() > 0,
    me = !!ME,
    campus = 'Opens when you move into your campus: hit the revenue goal with your paperwork in order.';
  return [
    [
      'Run the company',
      [
        {
          id: 'playbook',
          n: 'Playbook',
          d: 'Paperwork that is due, what each filing does, and founder guides.',
          act: 'playbook',
          ok: live,
        },
        { id: 'fin', n: 'Finances', d: 'Cash, runway, money advice, your books and taxes.', act: 'fin', ok: live },
        {
          id: 'ask',
          n: 'Ask your team',
          d: 'Ask your co-founder, investor, finance adviser or mentor anything. They answer using your numbers.',
          act: 'ask',
          ok: live && me,
          lock: 'Sign in to unlock.',
        },
        {
          id: 'plan',
          n: 'Pricing and marketing',
          d: 'Set your price, discounts and marketing budget.',
          act: 'guideGo',
          v: 'fin:plan',
          ok: live,
        },
        {
          id: 'econ',
          n: 'Unit economics',
          d: 'What each customer costs to win, and what they are worth.',
          act: 'guideGo',
          v: 'fin:econ',
          ok: live,
        },
        {
          id: 'team',
          n: 'Hire your team',
          d: 'Engineers, sales, support and more. Each role changes your numbers.',
          act: 'team',
          ok: hq,
          lock: campus,
        },
        {
          id: 'bld',
          n: 'Buildings',
          d: 'Everything you have built and what each one does.',
          act: 'bldList',
          ok: hq,
          lock: campus,
        },
      ],
    ],
    [
      'Money and ownership',
      [
        {
          id: 'raise',
          n: 'Raise money',
          d: 'Pitch investors for your next round from the side panel.',
          act: S.fr ? 'raise' : 'guideGo',
          v: 'side',
          ok: hq,
          lock: campus,
        },
        { id: 'cap', n: 'Cap table', d: 'Who owns how much of your company.', act: 'captable', ok: hq, lock: campus },
        {
          id: 'exit',
          n: 'Sell the company',
          d: 'See what buyers would pay, then negotiate or walk away.',
          act: 'exitOpen',
          ok: live && rev && E.sellOpen(),
          lock: S.listed
            ? 'Listed companies are sold through a takeover offer.'
            : !rev
              ? 'Opens once you have revenue.'
              : `Buyers want a track record. Opens in month ${E.SELL_FROM}, or sooner if cash runs low.`,
        },
      ],
    ],
    [
      'Grow',
      [
        {
          id: 'city',
          n: 'New city',
          d: 'Open in another city with its own costs and customers.',
          act: 'cityMenu',
          ok: hq,
          lock: campus,
        },
        { id: 'map', n: 'Country map', d: 'Every city, and where you are live.', act: 'world', ok: hq, lock: campus },
        {
          id: 'group',
          n: 'Group and new businesses',
          d: 'Start or buy more companies under one group.',
          act: 'group',
          ok: hq && me,
          lock: me ? campus : 'Sign in to unlock.',
        },
        {
          id: 'empire',
          n: 'Empire',
          d: !ABROAD_EXPANSION
            ? 'Invest in other startups and see your rankings.'
            : 'Go abroad, invest in other startups, and see your rankings.',
          act: 'empire',
          ok: hq && me,
          lock: me ? campus : 'Sign in to unlock.',
        },
      ],
    ],
    [
      'Compete and learn',
      [
        {
          id: 'leagues',
          n: 'Private leagues',
          d: 'Start a league with friends or colleagues and see who grows their company fastest each week.',
          act: 'leagues',
          ok: me,
          lock: 'Sign in to unlock.',
        },
        {
          id: 'league',
          n: 'City league',
          d: 'How you rank against other founders in your city.',
          act: 'league',
          ok: hq && me,
          lock: me ? campus : 'Sign in to unlock.',
        },
        {
          id: 'missions',
          n: 'Missions',
          d: 'Daily and weekly goals with rewards.',
          act: 'missions',
          ok: me && ph !== 'intro',
          lock: 'Sign in to unlock.',
        },
        {
          id: 'badges',
          n: 'Badges',
          d: 'Achievements you have earned and the ones still to get.',
          act: 'badges',
          ok: live,
        },
        {
          id: 'gloss',
          n: 'Glossary',
          d: 'Plain-language meaning of every startup and finance term.',
          act: 'gloss',
          ok: live,
        },
      ],
    ],
  ];
}
function featNew() {
  if (!S || (S.phase !== 'garage' && S.phase !== 'hq')) return [];
  return features()
    .flatMap((g: any) => g[1])
    .filter((f: any) => f.ok && !GSEEN.has(f.id));
}
function guideHTML() {
  const fs = features(),
    nw = new Set(featNew().map((f: any) => f.id));
  const h =
    `<h2>Everything you can do</h2><p class="muted">Every screen in the game, in one place. Locked ones say how to open them.</p>` +
    fs
      .map(
        ([t, list]: any) =>
          `<section class="gd-sec"><h3>${t}</h3><ul class="gd">${list.map((f: any) => `<li class="${f.ok ? '' : 'locked'}"><div><b>${esc(f.n)}</b>${nw.has(f.id) ? ' <span class="tag new">New</span>' : ''}<p>${esc(f.ok ? f.d : f.lock || 'Not open yet.')}</p></div>${f.ok ? `<button class="btn alt sm" data-act="${f.act}"${f.v ? ` data-v="${f.v}"` : ''}>Open</button>` : '<span class="muted gd-lock">Locked</span>'}</li>`).join('')}</ul></section>`,
      )
      .join('');
  fs.forEach((g: any) =>
    g[1].forEach((f: any) => {
      if (f.ok) GSEEN.add(f.id);
    }),
  );
  gsave();
  return h;
}
let GTOLD: any = null;
function featToast() {
  if (LM || S?.pending || activeMilestone || !S || S.phase !== 'hq' || (S.mi || 0) < 4) return;
  const nw = featNew();
  if (!nw.length) return;
  const key = nw.map((f: any) => f.id).join();
  if (GTOLD === key) return;
  if (GTOLD === null && GSEEN.size === 0) {
    GTOLD = key;
    return;
  } /* first visit: the guide button's dot is enough */
  GTOLD = key;
  const f: any = nw[nw.length - 1];
  quietToast(`New: ${f.n} is open. Find it in the Guide.`);
}

/* a nudge in the month report when cash is getting short or growth has stalled */
function nudgeHTML() {
  if (S.cash < 0 || S.morale <= 0 || S.listed) return '';
  const rw = E.runwayM(),
    mo = mom() || 0,
    m = mrr();
  /* a company in its first months has nothing to sell yet: talk about the cash, not about a buyer */
  const buyer = m > 0 && E.sellOpen() && !(S.phase === 'garage' && (S.mi || 0) < 6);
  if (rw < 6)
    return `<div class="story warn"><b>${rw < 3 ? 'Under 3 months of cash left' : runwayLabel(rw) + ' of cash left'}</b><p>Closing a round takes months, and every other way out costs something too.${buyer ? ' There may be a buyer.' : ''}</p><div class="row"><button class="btn alt sm" data-act="fin">Open Finances</button>${buyer ? '<button class="btn alt sm" data-act="exitOpen">Explore a sale</button>' : ''}</div></div>`;
  if (rw < 12 && m > 0 && mo < 0.01 && (S.mi || 0) > 6)
    return `<div class="story"><b>Growth has stalled</b><p>Fewer new customers are coming than a while ago, and the cash runs out within a year.</p><div class="row"><button class="btn alt sm" data-act="fin">Open Finances</button>${E.sellOpen() ? '<button class="btn alt sm" data-act="exitOpen">Explore a sale</button>' : ''}</div></div>`;
  return '';
}

/* ---------- ask your team: advice in character, built on your real numbers ---------- */
const ASK: any = { who: 'cofounder', log: [], busy: false };
const ASKW = [
  ['cofounder', 'priya', 'Co-founder'],
  ['cfo', 'lakshmi', 'Finance'],
  ['investor', 'rohan', 'Investor'],
  ['mentor', 'meera', 'Mentor'],
];
const askLeft = () => (ME && ME.wallet && ME.wallet.asks ? ME.wallet.asks.left : null);
function askHTML() {
  const left = askLeft(),
    adLeft = ME && ME.wallet && ME.wallet.ads ? ME.wallet.ads.ask : 0,
    per = ME && ME.wallet && ME.wallet.asks ? ME.wallet.asks.perAd : 5;
  const opsOK = st('ops') > 0,
    coOK = S.flags && S.flags.priya === 'cofounder',
    invOK = (S.own ?? 100) < 100;
  const WHO = ASKW.filter(([w]) => (w === 'cofounder' ? coOK || opsOK : w === 'investor' ? invOK : true));
  if (!WHO.some(([w]) => w === ASK.who)) ASK.who = WHO[0][0];
  const chip = ([w, id, lbl]: any) =>
    `<button class="ask-who${ASK.who === w ? ' on' : ''}" data-act="askWho" data-v="${w}"><b>${esc(E.castName(S, w === 'cofounder' && !coOK ? 'opsl' : id))}</b><small>${w === 'cofounder' && !coOK ? 'Operations' : lbl}</small></button>`;
  const sug = ['Should we raise money now?', 'How do we grow faster?', 'What should we cut?', 'Are we ready to hire?'];
  return `<h2>Ask your team</h2><p class="muted">They know your numbers. Ask anything about the company and they will tell you what they think. Advice only: nothing changes until you act.</p>
  <div class="ask-whos">${WHO.map(chip).join('')}</div>
  <div class="row ask-in"><input id="askq" type="text" maxlength="300" placeholder="Type a question" ${ASK.busy ? 'disabled' : ''}><button class="btn" data-act="askGo" ${ASK.busy ? 'disabled' : ''}>${ASK.busy ? 'Thinking…' : 'Ask'}</button></div>
  <div class="ask-sug">${sug.map((q) => `<button class="linkbtn" data-act="askSug" data-v="${esc(q)}">${esc(q)}</button>`).join('')}</div>
  <p class="muted small">${left == null ? '' : left > 0 ? `${left} question${left === 1 ? '' : 's'} left today.` : 'No questions left today.'}${left != null && left < 2 && adLeft > 0 ? ` <button class="linkbtn" data-act="watchAdAsk">Watch an ad for ${per} more</button>` : ''}</p>
  <div class="ask-log">${ASK.log.map((a: any) => `<div class="ask-a"><div class="ask-q">${esc(a.q)}</div><div class="ask-r"><b>${esc(a.name)}</b> <span class="muted">${esc(a.role)}</span><p>${esc(a.text)}</p>${a.ai ? '' : '<small class="muted">Quick answer from the game</small>'}</div></div>`).join('')}</div>`;
}
if (typeof document !== 'undefined')
  document.addEventListener('keydown', (e) => {
    const t: any = e.target;
    if (e.key === 'Enter' && t && t.id === 'askq') {
      e.preventDefault();
      askGo();
    }
  });
async function askGo(q?: any) {
  q = String(q || ($('#askq') || {}).value || '').trim();
  if (q.length < 3) {
    toast('Type a question first');
    return;
  }
  if (ASK.busy) return;
  ASK.busy = true;
  renderModal();
  try {
    const r = await fetch('/api/ai/ask', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ who: ASK.who, q }),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) {
      toast(j.error || 'Could not ask right now');
      if (ME && ME.wallet && ME.wallet.asks && j.left != null) ME.wallet.asks.left = j.left;
      return;
    }
    if (!j.text) {
      toast('No answer this time. Try again in a moment.');
      return;
    }
    ASK.log.unshift({
      q,
      name: (j.who && j.who.name) || 'Your advisor',
      role: (j.who && j.who.role) || '',
      text: j.text,
      ai: !!j.ai,
    });
    ASK.log = ASK.log.slice(0, 8);
    if (ME && ME.wallet && ME.wallet.asks && j.left != null) ME.wallet.asks.left = j.left;
    const el = $('#askq');
    if (el) el.value = '';
  } finally {
    ASK.busy = false;
    renderModal();
  }
}

/* ---------- selling the company ---------- */
const EXK: any = { strategic: 'Strategic buyer', pe: 'Private equity', acqhire: 'Acqui-hire' };
function exitHTML() {
  const ex = S.exit || { offers: [] },
    L = E.exitLeverage(),
    rw = E.runwayM(),
    lv = L > 0.55 ? ['Strong', 'up'] : L > 0.35 ? ['Fair', ''] : ['Weak', 'down'];
  const liveN = ex.offers.filter((o: any) => o.st === 'open' || o.st === 'raised').length;
  const why = [
    rw >= 99 ? 'you are not burning cash' : `${runwayLabel(rw)} of runway`,
    `growth ${pctS(mom())} a month`,
    `hype ${Math.round(S.hype || 0)}`,
    liveN === 1 ? 'one live offer' : `${liveN} live offers`,
  ];
  return `<h2>Offers for ${esc(S.co)}</h2><p class="muted">Bankers took your company to buyers. You can counter each offer once. Pushing harder gets more when you have leverage, and makes buyers walk away when you don't.</p>
  <p class="exit-warn"><b>Accepting an offer ends this company's story.</b> Compare your own payout after investors are paid. You can also keep building.</p>
  <div class="exit-lev"><div><span class="muted">Your negotiating leverage</span> <b class="${lv[1]}">${lv[0]}</b></div><div class="meter"><i style="width:${Math.round(L * 100)}%"></i></div><small class="muted">${why.map(esc).join(', ')}</small></div>
  <div class="exit-list">${ex.offers
    .map((o: any, k: any) => {
      const up = Math.round(o.val * (1 - (o.earn || 0))),
        eo = o.val - up,
        live = o.st === 'open' || o.st === 'raised',
        floor = E.payout(up),
        best = E.payout(o.val);
      return `<div class="exit-o ${o.st}"><div class="exit-top"><div><span class="tag">${EXK[o.kind] || esc(o.kind)}</span> <b>${esc(o.buyer)}</b></div><b class="exit-val">${money(o.val)}</b></div>
    ${o.d ? `<p class="muted">${esc(o.d)}</p>` : ''}<p class="exit-terms">${eo > 0 ? `${money(up)} upfront, plus up to ${money(eo)} if you hit targets` : 'All cash at closing'}. ${best === 0 ? `<b class="down">You receive ${money(0)}.</b> Investor preferences absorb the sale price.` : eo > 0 ? `Your payout is <b class="${floor === 0 ? 'down' : ''}">${money(floor)}</b> if targets are missed or <b>${money(best)}</b> if met.` : `Your payout is <b>${money(best)}</b>.`}</p>
    <div class="row">${o.st === 'open' ? `<button class="btn alt sm" data-act="exitCounter" data-v="${k}|1">Counter +10%</button><button class="btn alt sm" data-act="exitCounter" data-v="${k}|2">Counter +25%</button>` : ''}${live ? `<button class="btn sm" data-act="exitAccept" data-v="${k}">Accept ${money(o.val)}</button>` : ''}${o.st === 'raised' ? '<span class="tag pend">Final offer</span>' : ''}${o.st === 'walked' ? '<span class="tag bad">Walked away</span>' : ''}${o.st === 'expired' ? '<span class="tag">Expired</span>' : ''}</div></div>`;
    })
    .join('')}</div>
  <div class="row" style="margin-top:14px"><button class="btn alt" data-act="close">Keep building</button></div><p class="muted" style="font-size:12px">Offers expire after about three months. You can test the market once every six months.</p>`;
}

function kpiHTML() {
  const k = E.bizKPI();
  if (!k.length || !(mrr() > 0)) return '';
  return `<section class="cfo-sec"><h3>${esc(bizInfo().label)} at a glance <small>the numbers founders in your business watch</small></h3><div class="kpi-grid">${k.map(([l, v, n]) => `<div class="kpi"><span>${esc(l)}</span><b>${esc(v)}</b><small>${esc(n)}</small></div>`).join('')}</div></section>`;
}
/* "What changed last month": the engine's breakdown of the change in profit, plus warnings. */
function explainHTML() {
  let x = null;
  try {
    x = E.explainMonth();
  } catch (e) {
    return '';
  }
  if (!x) return '';
  const top = x.lines.slice(0, 6),
    max = Math.max(1, ...top.map((l: any) => Math.abs(l.v))),
    W = { danger: 'due', warn: 'pend', good: 'ok', '': '' };
  const head =
    x.dNet == null
      ? `<p>${esc(x.m)} was your first full month: net ${x.net < 0 ? 'loss' : 'profit'} of ${money(Math.abs(x.net))}.</p>`
      : `<p>Net ${x.net < 0 ? 'loss' : 'profit'} in ${esc(x.m)} was <b>${money(Math.abs(x.net))}</b>, ${x.dNet === 0 ? 'the same as' : x.dNet > 0 ? `${money(x.dNet)} better than` : `${money(-x.dNet)} worse than`} ${esc(x.prev)}. Here's why:</p>`;
  const bars = top.length
    ? `<ul class="why">${top.map((l: any) => `<li><span>${esc(l.t)}</span><i class="${l.v < 0 ? 'neg' : 'pos'}" style="width:${Math.max(3, Math.round((Math.abs(l.v) / max) * 100))}%"></i><b class="${l.v < 0 ? 'neg' : ''}">${l.v > 0 ? '+' : ''}${money(l.v)}</b></li>`).join('')}</ul>`
    : '';
  const cash = x.cash.length
    ? `<p class="muted small">Cash ${x.cashChange < 0 ? 'fell' : 'rose'} by ${money(Math.abs(x.cashChange))}. Beyond profit: ${x.cash.map((c: any) => `${esc(c.t.toLowerCase())} ${c.v > 0 ? '+' : ''}${money(c.v)}`).join('; ')}.</p>`
    : '';
  const warn = x.warn
    .map((w: any) => `<div class="tip ${w.lvl || ''}"><b>${esc(w.t)}</b><p>${esc(w.d)}</p></div>`)
    .join('');
  const one =
    x.dNet == null
      ? `Net ${x.net < 0 ? 'loss' : 'profit'} ${money(Math.abs(x.net))}`
      : `Net ${x.net < 0 ? 'loss' : 'profit'} ${money(Math.abs(x.net))}, ${x.dNet === 0 ? 'the same as' : money(Math.abs(x.dNet)) + (x.dNet > 0 ? ' better than' : ' worse than')} ${x.prev}${top[0] ? `: mostly ${esc(top[0].t.charAt(0).toLowerCase() + top[0].t.slice(1))}` : ''}`;
  return `<details class="fold" data-lesson="change-${esc(x.m)}"><summary><b>What changed in ${esc(x.m)}</b><span>${one}${x.warn.length ? ` · ${x.warn.length} warning${x.warn.length > 1 ? 's' : ''}` : ''}</span></summary>${head}${bars}${cash}${warn ? `<div class="cfo-tips">${warn}</div>` : ''}</details>`;
}
function groupsHTML() {
  const g = E.customerGroups();
  if (!g) return '';
  const N: any = { budget: 'Budget', main: 'Mainstream', premium: 'Premium', business: 'Business' };
  return `<div class="seg">${Object.entries(g.mix)
    .filter(([, v]) => v > 0.01)
    .map(
      ([k, v]) =>
        `<div class="seg-row"><span>${N[k]}</span><div class="meter"><i style="width:${Math.round(v * 100)}%"></i></div><b>${Math.round(v * 100)}%</b><small class="muted">${esc((g.notes as any)[k])}</small></div>`,
    )
    .join(
      '',
    )}</div><p class="muted">Your price and quality decide who you win. ${g.churnMul > 1.1 ? 'This mix leaves faster than average: cheap customers are the first to go.' : g.churnMul < 0.9 ? 'This mix is loyal: customers stay longer than average.' : ''}</p>`;
}
/* The CFO's forecast: the engine runs your company forward on copies (E.forecast) and reports. */
let FC: any = null,
  FCBUSY = false;
/* how good the forecast is depends on who you have: an accountant gives a rough 6-month look at your current course;
   a finance lead compares plans over 12 months; a finance head or a CFO looks 24 months ahead with more runs */
const fcDepth = () =>
  E.financeOrder().active
    ? { months: 24, runs: 8, plans: true, who: E.advisor() }
    : S.staff && S.staff.fin
      ? { months: 12, runs: 6, plans: true, who: 'Your finance lead' }
      : { months: 6, runs: 3, plans: false, who: E.advisor() };
function runForecast() {
  if (FCBUSY || S.phase !== 'hq') return;
  FCBUSY = true;
  renderModal();
  setTimeout(() => {
    try {
      const d = fcDepth();
      FC = { at: S.mi, d, r: E.forecast(E.publicState(S), { months: d.months, runs: d.runs, plans: d.plans }) };
    } catch (e) {
      FC = { at: S.mi, err: 1 };
    } finally {
      FCBUSY = false;
      renderModal();
    }
  }, 30);
}
function forecastHTML() {
  if (S.phase !== 'hq') return '';
  const f = FC && FC.at === S.mi ? FC : null;
  const D = fcDepth();
  if (!f)
    return `<section class="cfo-sec fc"><h3>The next ${D.months} months</h3><p class="muted">${esc(D.who)} runs ${esc(S.co)} forward ${D.runs} times${D.plans ? ' on each of a few plans' : ' on your current course'} and shows how often it runs out of cash. Story events are left out, so this is where your current course leads.${D.plans ? '' : ' Hire a finance lead to compare plans over a full year; a finance head looks two years ahead.'}</p><button class="btn sm" data-act="forecast" ${FCBUSY ? 'disabled' : ''}>${FCBUSY ? 'Running the numbers…' : 'Run the forecast'}</button></section>`;
  if (f.err)
    return `<section class="cfo-sec fc"><h3>The next ${D.months} months</h3><p class="muted">The forecast could not run this time.</p><button class="btn sm alt" data-act="forecast">Try again</button></section>`;
  const now = f.r[0];
  const line = now.brokeIn
    ? `On your current course, you run out of cash in <b>${now.brokeIn} of ${now.runs}</b> futures, usually around month ${now.brokeAt}.`
    : `On your current course, you have cash at the end of every future we ran.`;
  const fm = f.d ? f.d.months : 12;
  return `<section class="cfo-sec fc"><h3>The next ${fm} months</h3><p>${line}</p><table class="pl wide"><thead><tr><th>Plan</th><th class="num">Runs out of cash</th><th class="num">Cash in ${fm} months</th><th class="num">ARR in ${fm} months</th></tr></thead><tbody>${f.r.map((x: any) => `<tr><td>${esc(x.n)}</td><td class="num ${x.brokeIn ? 'red' : ''}">${x.brokeIn ? `${x.brokeIn} of ${x.runs}` : 'Never'}</td><td class="num">${money(x.cash)}</td><td class="num">${money(x.arr)}</td></tr>`).join('')}</tbody></table><p class="muted">Middle result of ${now.runs} runs each. Forecasts are not promises: events, rivals and the market can change everything.</p><button class="btn alt sm" data-act="forecast">Run again</button></section>`;
}
/* What the numbers say, and nothing about what to do: which lever to pull is the game (docs/hard-choices.md). */
function cfoTips() {
  const e: any = econ(),
    L = lev(),
    rw = E.runwayM(),
    m = mrr(),
    mo = mom() || 0,
    net = E.netBurn(),
    seen: [string, string, string][] = [];
  let ri: any = null;
  try {
    ri = E.runwayInfo();
  } catch (x) {}
  if (ri?.k === 'thin')
    seen.push([
      'warn',
      'In profit, but the cash cushion is thin',
      `You have ${money(S.cash)} in the bank and spend about ${money(ri.costs)} a month. One slow month, a late customer or a big bill could leave you short.`,
    ]);
  if (rw < 3)
    seen.push([
      'danger',
      'Cash runs out in under 3 months',
      `You lose about ${money(net)} a month. A round takes 3 to 6 months to close.`,
    ]);
  else if (rw < 6)
    seen.push([
      'warn',
      'Less than 6 months of cash',
      `You lose about ${money(net)} a month. Most rounds take 3 to 6 months to close.`,
    ]);
  else if (rw < 12 && !S.listed)
    seen.push([
      '',
      'The bills are covered; the next raise is the question',
      `Cash lasts about ${runwayLabel(rw)} at this rate. Most rounds take 3 to 6 months to close, and investors ask about it first.`,
    ]);
  if (rw < 12 && mo < 0.02 && m > 0 && !S.listed)
    seen.push([
      'warn',
      'Growth has stalled',
      'Sales are where they were, and the cash is limited. A buyer pays less for a company that is nearly out of money.',
    ]);
  if (e.bm != null && e.bm > 2 && rw < 99)
    seen.push(['warn', `You burn ${e.bm}x for every unit of new revenue`, 'Investors look for a number under 2.']);
  if (e.cac > 0 && e.ltvcac < 1)
    seen.push([
      'warn',
      'Each customer costs more than they bring in',
      `A customer is worth ${e.ltvcac}x what it costs to win them.`,
    ]);
  else if (e.cac > 0 && e.payback > 18)
    seen.push([
      '',
      'Customers take a long time to pay back',
      `It takes about ${e.payback} months to earn back what a customer costs. Under 12 months is healthy.`,
    ]);
  if (L.disc >= 15 && mo > 0.05)
    seen.push(['', 'You are discounting while growing well', `Everybody gets ${L.disc}% off, and sales are growing.`]);
  if (e.churn > 8)
    seen.push([
      'warn',
      `You lose ${e.churn}% of customers every month`,
      'That is faster than most businesses can replace them.',
    ]);
  if (rw >= 99 && mo < 0.02 && m > 0)
    seen.push([
      'good',
      'You are profitable, but growth has slowed',
      `${money(S.cash)} is in the bank, and sales are where they were.`,
    ]);
  if (!seen.length)
    seen.push([
      'good',
      'Your numbers look healthy',
      `Runway ${rw >= 99 ? 'is not a worry' : runwayLabel(rw)}, burn multiple ${e.bm == null ? 'not applicable' : e.bm}, customer value ${e.ltvcac}x its cost.`,
    ]);
  const one = ([k, t, d]: string[]) => `<div class="tip ${k}"><b>${esc(t)}</b><p>${esc(d)}</p></div>`,
    rest = seen.slice(1, 3);
  return `<section class="cfo-sec cfo-tips"><h3>What ${esc(E.advisor().replace(/^Your /, 'your '))} sees <small>in your latest numbers</small></h3>${one(seen[0])}${rw < 6 || ri?.k === 'thin' ? cashReview(S.phase === 'hq', !!S.fr, !!S.listed).buttons : ''}${
    rest.length
      ? `<details class="fold"><summary><b>${rest.length} more</b><span>${esc(rest.map((x) => x[1]).join(' · '))}</span></summary>${rest.map(one).join('')}</details>`
      : ''
  }</section>`;
}

/* ---------- finance charts (dashboard style) ---------- */
const nice = (v: any) => {
  if (v <= 0) return 1;
  const e: any = Math.pow(10, Math.floor(Math.log10(v))),
    f = v / e;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * e;
};
function finChart() {
  const ms = S.fin.months.slice(-12);
  if (ms.length < 2) return `<div class="fc-empty">Your monthly chart appears after two months of numbers.</div>`;
  const W2 = PHONE() ? 380 : 680,
    H2 = PHONE() ? 220 : 220,
    L = PHONE() ? 52 : 64,
    R = 8,
    T = 12,
    B = 26,
    cw = W2 - L - R,
    ch = H2 - T - B,
    mx = nice(Math.max(1, ...ms.map((m: any) => Math.max(m.rev, m.sal + m.ops)))),
    bw = cw / Math.max(ms.length, 4),
    y = (v: any) => T + ch - (v / mx) * ch;
  const grid = [0, 0.25, 0.5, 0.75, 1]
    .map(
      (f) =>
        `<line x1="${L}" x2="${W2 - R}" y1="${y(mx * f)}" y2="${y(mx * f)}" class="fc-grid"/><text x="${L - 8}" y="${y(mx * f) + 4}" text-anchor="end" class="fc-ax">${money(mx * f)}</text>`,
    )
    .join('');
  const bars = ms
    .map((m: any, i: any) => {
      const x = L + i * bw,
        c = m.sal + m.ops;
      return `<g><title>${esc(m.m)}: revenue ${money(m.rev)}, costs ${money(c)}, net ${money(m.rev - c)}</title><rect x="${x + bw * 0.14}" y="${y(m.rev)}" width="${bw * 0.34}" height="${Math.max(0, y(0) - y(m.rev))}" class="fc-rev"/><rect x="${x + bw * 0.52}" y="${y(c)}" width="${bw * 0.34}" height="${Math.max(0, y(0) - y(c))}" class="fc-cost"/></g>`;
    })
    .join('');
  const lk = Math.ceil(ms.length / 6),
    lab = ms
      .map((m: any, i: any) =>
        (i % lk === 0 && ms.length - 1 - i >= lk) || i === ms.length - 1
          ? `<text x="${L + i * bw + bw / 2}" y="${H2 - 6}" text-anchor="middle" class="fc-ax">${esc(String(m.m).replace(/ \d{2}(\d{2})$/, ' ’$1'))}</text>`
          : '',
      )
      .join('');
  return `<svg viewBox="0 0 ${W2} ${H2}" class="fchart" role="img" aria-label="Revenue and costs for the last ${ms.length} months">${grid}${bars}${lab}</svg><div class="legend"><span><i class="lg-rev"></i>Revenue</span><span><i class="lg-cost"></i>Costs</span></div>`;
}
function arrChart() {
  const h = (S.hist || []).slice(-24).map((v: any) => v * 12);
  if (h.length < 2) return `<div class="fc-empty">Your growth chart starts after month one.</div>`;
  const W2 = 360,
    H2 = 150,
    L = 58,
    R = 8,
    T = 10,
    B = 10,
    cw = W2 - L - R,
    ch = H2 - T - B,
    mx = nice(Math.max(...h, 1)),
    x = (i: any) => L + (i / (h.length - 1)) * cw,
    y = (v: any) => T + ch - (v / mx) * ch,
    pts = h.map((v: any, i: any) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
  return `<svg viewBox="0 0 ${W2} ${H2}" class="fchart" role="img" aria-label="ARR over the last ${h.length} months">${[0, 0.5, 1].map((f) => `<line x1="${L}" x2="${W2 - R}" y1="${y(mx * f)}" y2="${y(mx * f)}" class="fc-grid"/><text x="${L - 8}" y="${y(mx * f) + 4}" text-anchor="end" class="fc-ax">${money(mx * f)}</text>`).join('')}<polygon points="${L},${y(0)} ${pts} ${x(h.length - 1)},${y(0)}" class="fc-area"/><polyline points="${pts}" class="fc-line"/><circle cx="${x(h.length - 1)}" cy="${y(h[h.length - 1])}" r="4" class="fc-dot"/></svg>`;
}
function costMix(r: any) {
  if (!r) return '';
  const parts = [
      ['Salaries', r.sal, '#3d8bff'],
      ['Marketing', r.mk || 0, '#8b7bff'],
      [goods() ? 'Making and shipping' : 'Servers and tools', r.inf || 0, '#22d3ee'],
      ['Office', r.off || 0, '#f5b83d'],
      ['Admin and fees', (r.adm || 0) + (r.pr || 0), '#94a3b8'],
    ].filter((p) => p[1] > 0),
    tot = parts.reduce((a, p) => a + p[1], 0) || 1;
  return `<div class="cmix"><div class="cmix-bar">${parts.map((p) => `<i style="width:${((p[1] / tot) * 100).toFixed(1)}%;background:${p[2]}" title="${p[0]}: ${money(p[1])}"></i>`).join('')}</div><ul>${parts.map((p) => `<li><i style="background:${p[2]}"></i>${p[0]}<b>${money(p[1])}</b><span>${Math.round((p[1] / tot) * 100)}%</span></li>`).join('')}</ul></div>`;
}
/* Money history: every change to cash from the engine's ledger, newest first, with a check that the balances chain. */
const LEDC: any = {
  op: 'Operations',
  sale: 'Orders',
  collect: 'Collected',
  abroad: 'Abroad',
  fund: 'Funding',
  loan: 'Loans',
  assets: 'Asset sales',
  debt: 'Loan repayments',
  tax: 'Tax',
  build: 'Buildings',
  land: 'Land',
  hire: 'Hiring',
  filing: 'Filings',
  fine: 'Fines',
  legal: 'Legal',
  event: 'Events',
  bonus: 'Bonuses',
  raid: 'Raids',
  intl: 'Expansion abroad',
  venture: 'Ventures',
  acquire: 'Acquisitions',
  buyback: 'Buybacks',
  turf: 'The fight for the city',
  brand: 'Brand',
  short: 'Unpaid bills',
  wc: 'Working capital',
  ap: 'Overdue bills',
  unrec: 'Unrecorded',
  open: 'Opening',
};
const LEDG = {
  all: 'All',
  in: 'Money in',
  out: 'Money out',
  ops: 'Operations',
  funding: 'Funding, loans and bills',
  assets: 'Buildings and land',
  oneoff: 'One-offs',
};
function ledMatch(e: any, f: any) {
  if (f === 'all') return true;
  if (f === 'in') return e.a > 0;
  if (f === 'out') return e.a < 0;
  if (f === 'ops') return ['op', 'sale', 'collect', 'abroad'].includes(e.c);
  if (f === 'funding') return ['fund', 'loan', 'assets', 'debt', 'wc', 'ap', 'short'].includes(e.c);
  if (f === 'assets') return e.c === 'build' || e.c === 'land';
  return ![
    'op',
    'sale',
    'collect',
    'abroad',
    'fund',
    'loan',
    'assets',
    'debt',
    'build',
    'land',
    'open',
    'tax',
    'wc',
    'ap',
    'short',
  ].includes(e.c);
}
function moneyHTML() {
  const L = fullS().led;
  if (!L || !L.e || !L.e.length) return '<p>Your money history starts with the next change to your cash.</p>';
  const x = L.acc || { rev: 0, sal: 0, ops: 0, un: 0 },
    pend = x.rev - x.sal - x.ops + (x.un || 0);
  let ok = true,
    bad = -1;
  for (let i = 1; i < L.e.length; i++) {
    if (Math.abs(L.e[i - 1].b + L.e[i].a - L.e[i].b) > 1) {
      ok = false;
      bad = i;
      break;
    }
  }
  const endOk = Math.abs(L.bal + pend - S.cash) < 1,
    sumIn = L.e.filter((e: any) => e.a > 0).reduce((a: any, e: any) => a + e.a, 0),
    sumOut = L.e.filter((e: any) => e.a < 0).reduce((a: any, e: any) => a - e.a, 0),
    first = L.e[0];
  /* old saves wrote an Operations line every time any money moved: show one per month and hide lines that round to nothing */
  const opSum: any = {},
    opLast: any = {};
  L.e.forEach((e: any, i: number) => {
    if (e.c !== 'op') return;
    const o = opSum[e.m] || (opSum[e.m] = { a: 0, x: { rev: 0, sal: 0, ops: 0, un: 0 } });
    o.a += e.a;
    if (e.x) {
      o.x.rev += e.x.rev || 0;
      o.x.sal += e.x.sal || 0;
      o.x.ops += e.x.ops || 0;
      o.x.un += e.x.un || 0;
    }
    opLast[e.m] = i;
  });
  const tidy: any[] = L.e.flatMap((e: any, i: number) => {
    if (e.c !== 'op') return [e];
    if (opLast[e.m] !== i) return [];
    const o = opSum[e.m];
    return Math.abs(o.a) < 0.5 && Math.abs(o.x.rev) < 0.5 ? [] : [{ ...e, a: o.a, x: o.x }];
  });
  const rows = tidy
    .filter((e: any) => ledMatch(e, LEDF))
    .reverse()
    .slice(0, LEDN);
  const desc = (e: any) =>
    e.c === 'op' && e.x
      ? `Sales and running costs<small>Sales ${money(e.x.rev)} · salaries ${money(e.x.sal)} · running costs ${money(e.x.ops)}${e.x.un ? ` · unpaid bills ${money(e.x.un)}` : ''}</small>`
      : esc(e.t) + (e.k > 1 ? ` <span class="muted">(${e.k}×)</span>` : '');
  const sum = `<section class="fn-metrics">${fnMet('Started with', money(first.b - first.a))}${fnMet('Money in', money(sumIn), '', 'good')}${fnMet('Money out', money(sumOut), '', 'bad')}${fnMet('Cash now', money(S.cash))}</section>`;
  const chk = `<p class="fn-check ${ok && endOk ? 'ok' : 'bad'}">${ok && endOk ? `<b>✓ The balances add up.</b> ${money(first.b - first.a)} + ${money(sumIn)} − ${money(sumOut)}${Math.abs(pend) >= 1 ? ` ${pend < 0 ? '−' : '+'} ${money(Math.abs(pend))} since the last line` : ''} = ${money(S.cash)}` : `Something doesn't add up${bad > 0 ? ` at line ${bad}` : ''}. Please report it from the Guide.`}</p>`;
  /* grouped by month like a bank statement: a header with the month's money in and out, then its lines */
  const groups: any[] = [];
  for (const e of rows) {
    const g = groups[groups.length - 1];
    if (g && g.m === e.m) g.r.push(e);
    else groups.push({ m: e.m, r: [e] });
  }
  const line = (e: any) =>
    `<li><div class="fn-lw"><span class="fn-lt">${desc(e)}</span><span class="fn-lm">${esc(LEDC[e.c] || e.c)}</span></div><div class="fn-la"><b class="${e.a < 0 ? 'neg' : e.a > 0 ? 'pos' : ''}">${e.a ? (e.a > 0 ? '+' : '') + money(e.a) : '—'}</b><span>${money(e.b)}</span></div></li>`;
  const list = groups.length
    ? groups
        .map((g) => {
          const i = g.r.filter((e: any) => e.a > 0).reduce((a: any, e: any) => a + e.a, 0),
            o = g.r.filter((e: any) => e.a < 0).reduce((a: any, e: any) => a - e.a, 0);
          return `<div class="fn-lg"><h4><span>${esc(dstr(g.m))}</span><small>${i ? `<b class="pos">+${money(i)}</b>` : ''}${o ? `<b class="neg">−${money(o)}</b>` : ''}</small></h4><ul class="fn-led">${g.r.map(line).join('')}</ul></div>`;
        })
        .join('')
    : '<ul class="fn-led"><li class="fn-nil">Nothing here yet.</li></ul>';
  return `${fnCard(
    'Money history',
    `${sum}${chk}${L.n > L.e.length ? `<p class="fn-note">Showing the latest ${L.e.length} of ${fmt(L.n)} entries.</p>` : ''}<div class="fn-chips">${Object.entries(
      LEDG,
    )
      .map(([k, n]) => `<button class="fn-chip ${LEDF === k ? 'on' : ''}" data-act="ledF" data-v="${k}">${n}</button>`)
      .join(
        '',
      )}</div>${list}${tidy.filter((e: any) => ledMatch(e, LEDF)).length > LEDN ? '<div class="fn-actions"><button class="btn alt sm" data-act="ledMore">Show older</button></div>' : ''}`,
    { sub: 'Every change to your cash, newest first' },
  )}`;
}
/* ---------- Finances: one visual system for every money screen ----------
   Five tabs (Overview, P&L, Cash, Growth, Ownership), cards with one header style, statements that read like real
   accounts (label left, figure right, subtotals ruled), and tables that scroll sideways with the first column pinned. */
const FN_TABS = [
    ['dash', 'Overview'],
    ['pl', 'P&L'],
    ['money', 'Cash'],
    ['plan', 'Plan'],
    ['cap', 'Owners'],
  ],
  FN_ALIAS: any = { books: 'pl', econ: 'plan' };
const fnDelta = (a: any, b: any, goodUp = true) => {
  if (!(b > 0) || a == null) return '';
  const p = Math.round((a / b - 1) * 100),
    up = a >= b;
  return `<span class="fn-d ${p === 0 ? 'flat' : up === goodUp ? 'good' : 'bad'}">${p === 0 ? '0%' : (up ? '▲' : '▼') + ' ' + Math.abs(p) + '%'}</span>`;
};
const fnCard = (title: any, body: any, o: any = {}) =>
  `<section class="fn-card${o.cls ? ' ' + o.cls : ''}">${title ? `<header class="fn-ch"><h3>${title}</h3>${o.sub ? `<span class="fn-sub">${o.sub}</span>` : ''}${o.right ? `<div class="fn-right">${o.right}</div>` : ''}</header>` : ''}${body}</section>`;
const fnFold = (title: any, sub: any, body: any, open = false) =>
  `<details class="fn-fold" data-lesson="section-${esc(title)}"${open ? ' open' : ''}><summary><span class="fn-ft">${title}</span>${sub ? `<span class="fn-fs">${sub}</span>` : ''}</summary><div class="fn-fb">${body}</div></details>`;
const fnEmpty = (t: any) => `<p class="fn-empty">${t}</p>`;
/* a statement with one or more columns: rows are [label, [values], kind (1 subtotal, 2 total, 3 opening), note] */
function fnStmt(cols: any, rows: any) {
  return `<div class="fn-stmt-wrap"><table class="fn-stmt">${cols.length > 1 ? `<thead><tr><th></th>${cols.map((c: any) => `<th>${c}</th>`).join('')}</tr></thead>` : ''}<tbody>${rows.map(([k, vs, b, note]: any) => `<tr class="${b === 2 ? 'tot' : b === 1 ? 'sub' : b === 3 ? 'open' : ''}"><th scope="row">${k}${note ? `<small>${note}</small>` : ''}</th>${vs.map((v: any) => `<td class="${v < 0 ? 'neg' : b === 2 && v > 0 ? 'pos' : ''}">${v == null ? '—' : money(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}
/* the same runway the top bar shows: burning, profitable, or profitable with less than a month of costs in the bank */
function fnRunway() {
  let ri = null;
  try {
    ri = E.runwayInfo();
  } catch (e) {}
  if (!ri) return { t: '—', k: '', p: 0, d: 'Runway is unavailable.' };
  /* last month can show a loss (one-off costs, a slow start) while this month's rates are already profitable: say which is which so the two numbers don't contradict */ const lr =
      lastRec(),
    was = lr && lr.net < 0 ? `Last month ended ${money(Math.abs(lr.net))} down, but at this month's rates ` : '';
  if (ri.k === 'profit')
    return {
      t: 'Profitable',
      k: 'good',
      p: 100,
      d: was ? `${was}you earn more than you spend.` : 'You earn more than you spend each month.',
    };
  if (ri.k === 'thin')
    return {
      t: THIN_LABEL,
      k: 'warn',
      p: 25,
      d: `${was || "At this month's rates "}you earn more than you spend, but cash covers less than one month of costs (${money(ri.costs)}).`,
    };
  const m = ri.m;
  if (ri.debt > 0)
    return {
      t: runwayLabel(m),
      k: m < 3 ? 'bad' : m < 6 ? 'warn' : 'good',
      p: Math.min(100, (m / 24) * 100),
      d: `Includes ${money(ri.debt)} due next month. Payments fall as loans are repaid.`,
    };
  return {
    t: runwayLabel(m),
    k: m < 3 ? 'bad' : m < 6 ? 'warn' : 'good',
    p: Math.min(100, (m / 24) * 100),
    d:
      m < 3
        ? `Under 3 months at a burn of ${money(E.netBurn())} a month. Act now.`
        : m < 6
          ? `Burning ${money(E.netBurn())} a month. Start raising.`
          : `At today's burn of ${money(E.netBurn())} a month.`,
  };
}
const fnMet = (l: any, v: any, d = '', c = '') =>
  `<div class="fn-m ${c}"><span class="fn-lbl">${l}</span><b>${v}</b>${d}</div>`;
// Keep the selection on a closed month while the live game clock advances.
let financeMonth: { company: string; month: string } | null = null;
function financeHistory(ms: any[]) {
  const recent = ms.slice(-12);
  if (!recent.length) return fnEmpty('Your first statement will appear when the month closes.');
  const chosen =
    recent.find((m: any) => financeMonth?.company === S.co && financeMonth?.month === m.m) || recent[recent.length - 1];
  const change = chosen.end - chosen.start;
  const scale = Math.max(1, ...recent.map((m: any) => Math.abs(m.end - m.start)));
  const signed = (v: number) => (v > 0 ? '+' : '') + money(v);
  const bars = recent
    .map((m: any, i: number) => {
      const v = m.end - m.start,
        amount = signed(v);
      return `<button type="button" data-act="financeMonth" data-v="${i}" aria-pressed="${m === chosen}" aria-label="${esc(m.m)} cash change ${esc(amount)}" title="${esc(m.m)} · ${esc(amount)}"><i style="height:${Math.max(1, Math.round((Math.abs(v) * 42) / scale))}%" class="${v < 0 ? 'out' : v === 0 ? 'flat' : 'in'}"></i></button>`;
    })
    .join('');
  const difference = change - chosen.net;
  const why =
    chosen.net > 0 && change < 0
      ? 'You earned a profit but spent more cash than came in.'
      : chosen.net < 0 && change > 0
        ? 'Cash rose despite a loss.'
        : difference === 0
          ? 'Net profit and cash change matched this month.'
          : 'Cash and profit differed by ' + money(Math.abs(difference)) + '.';
  const item = (label: string, v: number) =>
    `<div><span>${label}</span><strong class="${v < 0 ? 'neg' : ''}">${money(v)}</strong></div>`;
  return `<section class="balance-history"><header><div><span>Cash change · ${esc(chosen.m)}</span><strong class="${change < 0 ? 'neg' : ''}">${signed(change)}</strong></div>
 <button class="fn-jump" data-act="finTab" data-v="money">Open ledger</button></header>
 ${
   recent.length > 1
     ? `<div class="cash-bars" role="group" aria-label="Select a month to inspect">${bars}</div>
 <div class="cash-axis"><span>${esc(recent[0].m)}</span><span>Choose a month</span><span>${esc(recent[recent.length - 1].m)}</span></div>`
     : ''
 }
 <div class="closing-figures">${item('Revenue', chosen.rev)}${item('Net profit', chosen.net)}${item('Closing cash', chosen.end)}</div>
 <p>${esc(why)}</p>${cashLesson(chosen)}</section>`;
}
function fnOverview() {
  const ms = S.fin.months,
    rw = fnRunway(),
    burn = E.netBurn();
  const hero = `<section class="bank-now"><div><span>Cash available</span><strong>${money(S.cash)}</strong></div>
 <div><span>Runway</span><strong class="${rw.k === 'bad' ? 'neg' : ''}">${rw.t}</strong></div>
 <p>${!ms.length && S.phase === 'garage' && rw.t !== '—' ? 'Estimate before the first close. ' : ''}${esc(rw.d)}</p>
 ${rw.t === '—' ? '' : `<div class="bank-pace"><span>${burn > 0 ? 'Monthly burn' : 'Monthly surplus'} <b>${money(Math.abs(burn))}</b></span><span>ARR <b>${money(arr())}</b></span></div>`}
 </section>`;
  const more = [explainHTML()];
  {
    const g = groupsHTML();
    if (g) more.push(fnFold('Who your customers are', 'Price and quality decide who you win', g));
  }
  {
    const fc = forecastHTML();
    if (fc)
      more.push(
        fnFold(
          `The next ${fcDepth().months} months`,
          FC && FC.at === S.mi ? 'Forecast ready' : 'Run a forecast of your cash',
          fc,
          !!(FC && FC.at === S.mi),
        ),
      );
  }
  const mi = E.marketInfo && E.marketInfo(),
    mkt =
      mi && mi.size > 0 && mi.full >= 0.2
        ? fnCard(
            'Your market',
            `<div class="fn-mk"><div class="fn-bar ${mi.full >= 0.85 ? 'bad' : mi.full >= 0.6 ? 'warn' : ''}"><i style="width:${Math.min(100, Math.round(mi.full * 100))}%"></i></div><p><b>${Math.round(mi.full * 100)}%</b> of what your ${mi.cities === 1 ? 'city reaches' : mi.cities + ' cities reach'}: ${money(arr())} a year out of about ${money(mi.size * mi.reach)}. The whole ${esc(countryInfo(S).name || 'country')} market for this business is about ${money(mi.size)} a year.</p><p class="fn-note">${mi.full >= 0.6 ? (mi.reach < 1 ? 'Growth slows as the market fills. A new city opens more of the country.' : 'You reach the whole country. Grow abroad or start a second business.') : 'Plenty of room to grow here.'}</p></div>`,
            { sub: 'How much of it you have won' },
          )
        : '';
  return `<div class="overview-top">${hero}${ms.length || S.phase === 'hq' ? cfoTips() : ''}${financeHistory(ms)}</div>
  <div class="fn-folds">
  ${fnFold('Sales and spending', 'Revenue, costs and customer growth', finChart() + arrChart() + kpiHTML())}
  ${mkt ? fnFold('Market share', fmt(S.users) + ' ' + esc(U()), mkt) : ''}
  ${more.filter(Boolean).join('')}</div>
  ${(S.loans || []).length ? fnCard('Debt', `<ul class="fn-list">${S.loans.map((l: any) => `<li><span>${l.k === 'debt' ? 'Venture debt' : 'Revenue-based financing'}<small>${l.k === 'debt' ? `${money(l.emi)} a month` : `${Math.round(l.share * 100)}% of revenue`}</small></span><b>${money(l.left)}</b></li>`).join('')}</ul>`, { sub: 'Left to repay' }) : ''}
  ${mrr() > 0 && E.sellOpen() ? `<p class="fn-foot">Not working out? <button class="linkbtn" data-act="exitOpen">See what buyers would pay</button>. Bankers will ask around, and you can say no.</p>` : ''}`;
}
function fnPL() {
  const f = S.fin,
    last = lastRec(),
    live = S.phase === 'hq' ? liveRec() : null,
    ms = f.months.slice(-12).reverse(),
    fys = Object.keys(f.fys).sort().reverse(),
    curFy = fyOf(S.mi),
    fyc = f.fys[curFy] || { rev: 0, pbt: 0, gst: 0 },
    [gr, gn] = (GSTR as any)[S.sector] || [18, ''],
    inputCr = Math.round((fyc.gst || 0) * 0.35),
    gd = goods(),
    infL = gd ? 'Distributors and logistics' : 'Servers and hosting';
  const recs = [live, last].filter(Boolean),
    one = (x: any) => (x.oneoff != null ? x.oneoff : x.other),
    anyDep = recs.some((x) => x.dep);
  const stmt = recs.length
    ? fnStmt(
        recs.map((x) => (x === live ? 'This month' : esc(x.m))),
        [
          ['Revenue', recs.map((x) => x.rev)],
          ['Salaries', recs.map((x) => -x.sal)],
          ['Operations', recs.map((x) => -x.ops), 0, 'Rent, servers, delivery, tools'],
          ['Operating profit', recs.map((x) => x.ebitda), 1, 'EBITDA'],
          ['One-off items', recs.map(one), 0, 'Events, hiring, filings, fines'],
          ...(anyDep ? [['Depreciation', recs.map((x) => -(x.dep || 0)), 0, 'Buildings and land, over 5 years']] : []),
          ['Profit before tax', recs.map((x) => x.pbt), 1],
          ['Income tax', recs.map((x) => -x.tax)],
          ['Net profit', recs.map((x) => x.net), 2],
        ],
      )
    : fnEmpty('Your first month is still running. The P&amp;L appears after month one.');
  const th = (a: any, t = '') => `<th${t ? ` title="${t}"` : ''}>${a}</th>`,
    dash = (v: any) => (v ? `<span class="${v < 0 ? 'neg' : ''}">${money(v)}</span>` : '<span class="fn-nil">—</span>');
  const monthly = ms.length
    ? `<div class="fn-table fn-stack"><table><thead><tr>${th('Month')}${th('Revenue')}${th('Costs', 'Salaries and running costs')}${th('One-offs', 'Events, hiring fees, filings and fines. Buildings are spread over 5 years.')}${th('Net profit')}${th('Op. margin', 'Operating profit as a share of revenue: before one-offs, depreciation and tax')}${th('Funding', 'Money raised or borrowed, minus loan repayments. Not profit.')}${th('Cash at end')}</tr></thead><tbody>${ms
        .map((x: any) => {
          const o = x.oneoff != null ? x.oneoff - (x.dep || 0) : x.other,
            fd = (x.fund || 0) - (x.debt || 0);
          return `<tr><th scope="row">${esc(x.m)}</th><td data-l="Revenue">${money(x.rev)}</td><td data-l="Costs">${money(x.sal + x.ops)}</td><td data-l="One-offs" class="${o ? '' : 'fn-opt'}">${dash(o)}</td><td data-l="Net profit" class="fn-key ${x.net < 0 ? 'neg' : 'pos'}">${money(x.net)}</td><td data-l="Operating margin" class="fn-opt">${x.rev > 0 ? Math.max(-100, Math.round(((x.ebitda != null ? x.ebitda : x.rev - x.sal - x.ops) / x.rev) * 100)) + '%' : '—'}</td><td data-l="Funding" class="${fd ? '' : 'fn-opt'}">${dash(fd)}</td><td data-l="Cash at end">${x.end != null ? money(x.end) : '—'}</td></tr>`;
        })
        .join('')}</tbody></table></div>`
    : fnEmpty('Your first month closes soon.');
  const bm = (f.months || []).slice(PHONE() ? -3 : -6).reverse(),
    cats = [
      ['Payroll', 'sal'],
      ['Marketing', 'mk'],
      [infL, 'inf'],
      ['Office and rent', 'off'],
      ['Admin, tools and compliance', 'adm'],
    ];
  const byCat = bm.length
    ? `<div class="fn-table"><table><thead><tr><th></th>${bm
        .slice(0, PHONE() ? 2 : 6)
        .map((m: any) => `<th>${esc(m.m)}</th>`)
        .join('')}</tr></thead><tbody>${cats
        .map(
          ([n, k]) =>
            `<tr><th scope="row">${n}</th>${bm
              .slice(0, PHONE() ? 2 : 6)
              .map((m: any, i: any) => {
                const v = m[k] || 0,
                  p = bm[i + 1] ? bm[i + 1][k] || 0 : 0;
                return `<td>${v ? money(v) : '<span class="fn-nil">—</span>'}${p && v ? fnDelta(v, p, false) : ''}</td>`;
              })
              .join('')}</tr>`,
        )
        .join('')}<tr class="tot"><th scope="row">Total costs</th>${bm
        .slice(0, PHONE() ? 2 : 6)
        .map((m: any) => `<td>${money(m.sal + (m.mk || 0) + (m.inf || 0) + (m.off || 0) + (m.adm || 0))}</td>`)
        .join('')}</tr></tbody></table></div>`
    : '';
  let pay = '';
  const PI: any = S.phase === 'hq' ? E.payrollInfo() : null;
  if (PI) {
    pay = fnCard(
      'Payroll this month',
      `<ul class="fn-list">${PI.rows.map((x: any) => `<li><span>${esc(x.n)} <small>× ${x.k}</small></span><b>${money(x.amt)}</b></li>`).join('') || (PI.staff.k ? '' : '<li><span>No hires yet</span><b>—</b></li>')}${PI.staff.k ? `<li><span>Everyone else <small>× ${PI.staff.k.toLocaleString('en-US')}</small></span><b>${money(PI.staff.amt)}</b></li>` : ''}${PI.ai ? `<li><span>AI agents</span><b>${money(PI.ai)}</b></li>` : ''}<li class="tot"><span>${PI.people ? `Total for ${PI.people.toLocaleString('en-US')} ${PI.people === 1 ? 'person' : 'people'}` : 'Total, including founder pay'}</span><b>${money(PI.total)}</b></li></ul><p class="fn-note">Salaries and benefits leave your account on the last day of every month. A pending hire is paid from the day they join.${PI.staff.k ? ` You hire the leads by name; as revenue grows, their teams grow under them. That is "everyone else".` : ''}</p>`,
      { sub: 'Paid on the last day of the month' },
    );
  }
  const fy = fys.length
    ? `<div class="fn-table fn-stack"><table><thead><tr><th>Year</th><th>Revenue</th><th>Profit before tax</th><th>Income tax</th><th>GST collected</th></tr></thead><tbody>${fys
        .map((k) => {
          const y = f.fys[k];
          return `<tr><th scope="row">${k}${y.closed ? '' : ' <small>so far</small>'}</th><td data-l="Revenue">${money(y.rev)}</td><td data-l="Profit before tax" class="fn-key ${y.pbt < 0 ? 'neg' : ''}">${money(y.pbt)}</td><td data-l="Income tax" class="${y.closed ? '' : 'fn-opt'}">${y.closed ? money(y.tax) : '—'}</td><td data-l="GST collected">${money(y.gst)}</td></tr>`;
        })
        .join('')}</tbody></table></div>`
    : fnEmpty('Appears when your first financial year is under way.');
  const tax = `<dl class="fn-dl"><div><dt>Losses carried forward</dt><dd><b>${money(f.loss)}</b> of past losses will be set off against future profit before tax is charged.</dd></div><div><dt>GST: ${gr}% on your sales</dt><dd>${esc(gn)} You add GST to customer bills and pay it to the government in your GST returns, minus the input tax credit on GST you paid to suppliers. It passes through you, so it is not your revenue. This ${esc(curFy)}: about ${money(fyc.gst || 0)} collected; if roughly ${money(inputCr)} comes back as input credit, about ${money((fyc.gst || 0) - inputCr)} goes to the government.</dd></div><div><dt>Income tax: about 25.17% of profit</dt><dd>Most companies choose the 22% regime: section 200 of the Income-tax Act, 2025, which replaced section 115BAA from 1 April 2026. Add the 10% surcharge and 4% cess, and the effective rate is about 25.17%. The game charges it when each financial year closes in March, after setting off losses carried forward from earlier years. In real life companies also pay advance tax in instalments during the year.</dd></div><div><dt>Startup tax holiday</dt><dd>A DPIIT-recognised startup with an Inter-Ministerial Board certificate can claim the Section 80-IAC deduction: 100% of profits for 3 consecutive years out of its first 10. That deduction isn't available under the 22% regime, so founders compare the two with their CA.</dd></div></dl><p class="fn-note">Simplified for the game: rates as of November 2026 apply to every year you play, and GST is shown as pass-through. Check with a CA before relying on any figure.</p>`;
  return `${fnCard('Profit and loss', stmt, { sub: live ? `${esc(today())} so far${last ? ' and ' + esc(last.m) : ''}` : last ? esc(last.m) : '' })}
  ${fnFold('Monthly statements', 'Compare up to 12 months', monthly + `<p class="fn-note">Net profit is revenue minus running costs, one-offs, depreciation and tax. Funding adds to cash but is not profit.</p>`)}
  ${byCat ? fnFold('Costs by category', 'Compare spending over time', byCat) : ''}
  ${pay}
  ${fnFold('By financial year', countryInfo(S).id === 'in' ? 'April to March' : 'Annual results', fy)}
  <div class="fn-folds">${fnFold('How tax works here', `Losses carried forward: ${money(f.loss)}`, tax)}</div>`;
}
function fnCash() {
  const last = lastRec();
  let flow = '';
  if (last && last.start != null) {
    const r = last,
      L = [
        ['Cash at the start', r.start, 3],
        ['Revenue', r.rev],
        ['Salaries', -r.sal],
        ['Running costs', -r.ops],
        ['Buildings and land bought', -(r.capex || 0)],
        ['Customers yet to pay, stock and overdue bills', r.bs || 0],
        ['One-offs', (r.other || 0) + (r.capex || 0) - (r.bs || 0)],
        ['Income tax', -(r.tax || 0)],
        ['Funding raised or borrowed', r.fund || 0],
        ['Loan repayments', -(r.debt || 0)],
        ['Cash at the end', r.end, 2],
      ].filter(([, v, b]) => b || v);
    flow = fnCard(
      'Where the cash went',
      fnStmt(
        [esc(r.m)],
        L.map(([k, v, b]) => [k, [v], b]),
      ),
      { sub: esc(r.m) },
    );
  }
  return `${flow ? fnFold('Last month’s cash flow', esc(last.m), flow) : ''}${moneyHTML()}`;
}
function planPreview(amount: number) {
  const delta = amount - lev().budget,
    plan = E.marketingPlan(amount);
  const runway =
    plan.months == null
      ? 'Sales cover costs and debt payments.'
      : 'Estimated runway ' + runwayLabel(plan.months) + ' after bills and debt payments.';
  const context =
    amount > 0
      ? ' Paid reach ' +
        Math.round(plan.factor * 100) +
        '% of baseline at current mix. ' +
        plan.notes.slice(0, 2).join(' · ')
      : '';
  const last =
    S.lastAds?.mi === S.mi
      ? ' Last month: about ' + fmt(S.lastAds.customers) + ' customers from ' + money(S.lastAds.spent) + ' in ads.'
      : '';
  return (
    (delta === 0 ? 'Current budget' : money(Math.abs(delta)) + (delta > 0 ? ' more per month' : ' less per month')) +
    '. ' +
    runway +
    context +
    last
  );
}
/* the founder's own standing orders for hiring and upgrades (lib/engine/standing.ts): decide the rule once, read what was done in the feed */
function ownOrders() {
  const o = E.ordersInfo(),
    row = (id: string, label: string, now: number, note: string) =>
      `<p class="fn-note"><b>${label}</b> ${note}</p><div class="fn-actions" style="flex-wrap:wrap">${o.floors.map((n: number) => `<button class="btn sm ${n === now ? '' : 'alt'}" data-act="orders" data-v="${id}:${n}" aria-pressed="${now === n}">${n ? 'Keep ' + n + ' months of cash' : 'Off'}</button>`).join('')}</div>`;
  return fnCard(
    'Your standing orders',
    `<p class="fn-note">Decide the rule once. Each month one hire and one upgrade can go through under it, and the feed says what was done and why.</p>
  ${row('hire', 'Hiring.', o.hire, 'Fill the role the company says it is short of. Growth hires stay with you.')}
  ${row('build', 'Upgrades.', o.build, 'Upgrade what the company has outgrown, then whatever is furthest behind when that is a modest spend. New buildings stay with you.')}`,
  );
}
function standingOrders() {
  if (S.phase !== 'hq') return '';
  const rule = E.financeOrder(),
    own = S.clim ? ownOrders() : '';
  if (!rule.active && !rule.months)
    return own + '<p class="fn-note">Hire a finance head to delegate monthly marketing limits.</p>';
  return (
    own +
    fnCard(
      'Standing order on marketing',
      `
  <p class="fn-note">${rule.active ? 'Trim marketing now, on plan changes and each month if projected runway falls below your target. Spending is never increased.' : 'Paused until a finance head or a CFO is at work.'} Switching off leaves the current budget in place.</p>
  <div class="fn-actions" style="flex-wrap:wrap">${[0, 6, 12, 18].map((n) => `<button class="btn sm ${n === rule.months ? '' : 'alt'}" data-act="financeRule" data-v="${n}" aria-pressed="${rule.months === n}" ${n && !rule.active ? 'disabled' : ''}>${n ? n + ' months' : 'Off'}</button>`).join('')}</div>
  ${rule.active && rule.short ? '<p class="red">Even zero marketing spend cannot meet this target.</p>' : ''}
  ${S.financeNote ? `<p class="fn-note">${esc(S.financeNote)}</p>` : ''}`,
    )
  );
}
function fnGrowth() {
  const e: any = econ(),
    L = lev(),
    who = goods() ? 'customer' : 'user',
    hint = (t: any) => `<small>${t}</small>`;
  const lever = (id: any, lbl: any, val: any, inp: any, h: any) =>
      `<div class="fn-lever"><label for="${id}"><span>${lbl}</span><b>${val}</b></label>${inp}${hint(h)}</div>`,
    upd = "this.parentNode.querySelector('b').textContent";
  const levers = fnCard(
    'Pricing and marketing',
    `<p class="fn-note">Try a budget before committing. Only saved changes affect your company.</p>
  ${lever('lv-price', 'Price, % of list', `${Math.round(L.price * 100)}%`, `<input type="range" id="lv-price" min="70" max="150" step="5" value="${Math.round(L.price * 100)}" oninput="${upd}=this.value+'%'">`, `Higher prices raise revenue per ${who} but slow growth.`)}
  ${lever('lv-disc', 'Discount', `${L.disc}%`, `<input type="range" id="lv-disc" min="0" max="40" step="5" value="${L.disc}" oninput="${upd}=this.value+'%'">`, 'Discounts speed up growth and cut revenue on every order.')}
  ${lever('lv-budget', 'Marketing budget a month', money(L.budget), `<input type="range" id="lv-budget" min="0" max="${Math.min(1e9, Math.max(2000000, Math.round((mrr() * 0.8) / 100000) * 100000))}" step="${L.budget % 50000 === 0 ? 50000 : L.budget % 5000 === 0 ? 5000 : 1000}" value="${L.budget}" oninput="${upd}=window.__money(+this.value)">`, `At about ${money(cacV())} per new ${who}, your saved plan brings in about ${fmt(e.mktUsers)} a month.`)}
  <p class="plan-preview" id="budget-impact" aria-live="polite">${esc(planPreview(L.budget))}</p>
  <label class="lv-share">Keep marketing at <select id="lv-share">${[0, 5, 10, 15, 20, 25, 30].map((v) => `<option value="${v}"${(L.share || 0) === v ? ' selected' : ''}>${v ? v + '% of last month’s revenue' : 'a fixed amount'}</option>`).join('')}</select></label>
  <p class="fn-note">${L.share ? `A standing plan: the budget is reset from revenue each month, so it is ${money(L.budget)} now.` : 'With a share of revenue, the budget grows with the company and you do not need to come back to raise it.'} A season plan or your CFO’s runway target still comes first.</p>
  <h4 class="fn-h4">Channel mix</h4>
  ${[
    ['Instagram and Google ads', 0],
    ['Influencers and creators', 1],
    ['Offline: posters, events, local shop tie-ups', 2],
  ]
    .map(([n, i]) =>
      lever(
        'lv-m' + i,
        n,
        `${L.mix[i]}%`,
        `<input type="range" id="lv-m${i}" min="0" max="100" step="5" value="${L.mix[i]}" oninput="${upd}=this.value+'%'">`,
        '',
      ),
    )
    .join('')}
  <p class="fn-note">${sec().grp === 'goods' ? 'Consumer brands usually get the most from creators and offline retail.' : 'Apps and software usually get the most from performance ads.'} Shares are normalised to 100%.</p>
  <div class="fn-actions"><button class="btn" data-act="levers">Save plan</button></div>`,
  );
  const ue = `<section class="fn-metrics fn-m8">${fnMet(`Revenue per ${who} a month`, money(e.arpu))}${fnMet('Contribution margin', money(e.margin))}${fnMet('Monthly churn', e.churn + '%', '', e.churn > 8 ? 'bad' : '')}${fnMet('Cost to acquire (CAC)', money(e.cac))}${fnMet('Lifetime value (LTV)', money(e.ltv))}${fnMet('LTV : CAC', e.ltvcac + 'x', '', e.ltvcac >= 3 ? 'good' : e.ltvcac < 1 ? 'bad' : '')}${fnMet('CAC payback', e.payback + ' months', '', e.payback > 18 ? 'bad' : '')}${fnMet('Burn multiple', e.bm == null ? '—' : e.bm === 0 ? 'Profitable' : e.bm + 'x', '', e.bm > 2 ? 'bad' : '')}</section>`;
  return `${standingOrders()}${levers}${fnCard('Unit economics', ue + `<p class="fn-note">Each new ${who} costs about ${money(e.cac)} to win and brings in ${money(e.margin)} a month after direct costs, so it takes about ${e.payback} months to earn the money back. Investors like LTV at least 3x CAC and a burn multiple under 2. Support agents reduce churn, and lower churn makes every ${who} worth more.</p>${e.ps > 1 ? `<p class="fn-note">Product strength is ${e.ps}x, from your labs and the people who build the product. Each ${who} pays ${e.up}x the list price of ${money(e.list)} a month (a stronger product can take this to 2x, never more), and the same servers, support team and marketing money reach ${e.reach}x as many ${who}s.</p>` : ''}`, { sub: 'What each ' + who + ' costs and earns' })}`;
}
function cfoHTML() {
  const tab = FN_ALIAS[FINTAB] || FINTAB;
  const tabs = `<nav class="fn-tabs" aria-label="Finance sections">${FN_TABS.map(([k, n]) => `<button class="fn-tab ${tab === k ? 'on' : ''}" aria-pressed="${tab === k}" data-act="finTab" data-v="${k}">${n}</button>`).join('')}</nav>`;
  const body =
    tab === 'pl'
      ? fnPL()
      : tab === 'money'
        ? fnCash()
        : tab === 'plan'
          ? fnGrowth()
          : tab === 'cap'
            ? fnCard(
                'Who owns ' + esc(S.co),
                capHTML()
                  .replace(/<h2>Cap table<\/h2>/, '')
                  .replace(/<p class="muted">Who owns [^<]*<\/p>/, '')
                  .replace(
                    '<div class="scroll"><table class="pl wide own">',
                    '<div class="fn-table fn-own"><table class="own">',
                  ),
                { sub: 'Issuing new shares can reduce your percentage even as the company grows.' },
              )
            : fnOverview();
  return `<div class="cfo fn finance"><div class="fn-top"><header class="fn-head"><h2>Finances</h2><p>${esc(S.co)} · ${esc(today())}</p></header>${tabs}</div><div class="fn-body">${body}</div></div>`;
}
function landHTML() {
  const c = LM.c,
    p = LM.p,
    cost = landCost(c, p),
    n = Array.from({ length: PLOT }, (_, k) => k).filter((k) => parcelOf(vci() * PLOT + k) === p).length;
  return `<h2>Land for sale in ${esc(c)}</h2><p>A ${n}-plot parcel on the ${{ N: 'north', S: 'south', E: 'east', W: 'west' }[p[1] as 'N']} side of your ${c === S.city ? 'campus' : 'branch'}.</p><p class="muted">Each parcel you buy makes the next one pricier. Land near the edge costs more.</p><div class="row"><button class="btn" data-act="landBuy" ${S.cash < cost ? 'disabled' : ''}>Buy for ${money(cost)}</button><button class="btn alt" data-act="close">Not now</button></div>`;
}
const founderLvl = () => (ME && ME.founder ? ME.founder.level : 1);
function founderHTML() {
  const f = ME && ME.founder;
  if (!f) return '';
  return `<div class="story"><b class="lil" style="font-size:18px">Founder level ${f.level}${f.runs ? ` · ${f.runs} compan${f.runs === 1 ? 'y' : 'ies'} so far` : ''}</b><p>${f.runs ? 'Every company you finish earns reputation, and your next one starts stronger.' : 'Finish a company (any ending) to earn reputation. Higher levels start with more money, more hype and more cities.'}${f.next ? ` ${f.next - f.rep} reputation to level ${f.level + 1}.` : ''}</p><div class="fx">${f.perks.map((p: any) => `<span class="${p.on ? '' : 'neg'}" title="${esc(p.d)}">${p.on ? '✓' : 'Lv ' + p.lvl}: ${esc(p.n)}</span>`).join('')}</div>${serialHTML(f)}</div>`;
}
/* the serial founder: what carries into company #N, said plainly when you start it */
function serialHTML(f: any) {
  if (!f || !f.runs) return '';
  const crew = (f.crew || [])
      .slice()
      .sort((a: any, b: any) => (b.xp || 0) - (a.xp || 0))
      .slice(0, 3),
    cards = (f.album || []).length;
  const lines = [
    crew.length
      ? `<li><b>Coming with you:</b> ${crew.map((p: any) => `${esc(p.n)}${ROLES[p.role] ? ` (${esc(lcN(ROLES[p.role].n))})` : ''}`).join(', ')}. They join in your first months and remember how you treated them.</li>`
      : '',
    cards ? `<li><b>Your playbook:</b> ${cards} lesson card${cards === 1 ? '' : 's'} from earlier companies.</li>` : '',
    f.earned > 0 ? `<li><b>Cashed out so far:</b> ${money(f.earned)}.</li>` : '',
  ].filter(Boolean);
  return `<div class="serial"><b>Company #${f.runs + 1}</b>${lines.length ? `<ul>${lines.join('')}</ul>` : ''}<p class="muted">Every company you finish makes the next one start faster: more money, more buzz, and your best people.</p></div>`;
}
const ICO: any = {
  qcom: '🛵',
  upi: '💳',
  saas: '🧾',
  edtech: '📚',
  food: '🍱',
  razor: '🪒',
  chips: '🥔',
  skincare: '🧴',
  coffee: '☕',
  shoes: '👟',
  health: '🩺',
  ev: '🛴',
  aiapp: '🤖',
  fintech: '💳',
  cyber: '🛡️',
  bev: '🥤',
  pet: '🐶',
  solar: '☀️',
  climate: '🌱',
  prop: '🏠',
  active: '🏋️',
  regtech: '📋',
  logistics: '📦',
  altprotein: '🌿',
  bnpl: '🛍️',
  scent: '🌹',
  modest: '👗',
  dates: '🌴',
  remit: '💸',
  mobility: '🏍️',
  b2b: '🏪',
  agri: '🌾',
  fashion: '👗',
  aiglobal: '🌍',
  insure: '🛡️',
  gaming: '🎮',
  deeptech: '🛸',
};
const SYM: any = { in: '₹', us: '$', uk: '£', sg: 'S$', ae: 'AED', ng: '₦' };
const icoOf = (i: any) => ICO[i.id] || ICO[i.base] || '💡';
/* the business in numbers before you pick it: who pays and where, the currency, market size, margin, growth, sales time, risks */
function profileHTML(p: any) {
  const row = (k: string, v: string) => (v ? `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>` : '');
  return `<dl class="venture-preview sector-profile">${row('Customers', p.buyers + ' · ' + p.where)}${row('Paid in', p.currency)}${row('Costs abroad', p.costs)}${row('Market', p.market)}${row('Margin', p.margin)}${row('Growth', p.growth)}${row('First sale takes', p.cycle)}${row('Watch out for', p.risks.join(' · '))}</dl>`;
}
function pitchHTML(sc: any) {
  const preview = E.sectorPreview(sc.id);
  return `<div class="pk-body">
  <b class="lil">${esc(sc.name)}</b> <span class="tag">${esc(sc.tag)}</span>
  <p class="pk-pitch">${esc(sc.pitch)}</p>
  ${preview?.request && SLOT !== 'team' ? `<blockquote id="storyt"><small>First customer enquiry</small>“${esc(preview.request)}”</blockquote>` : `<p id="storyt">${esc(sc.story)}</p>`}
  ${preview ? `<dl class="venture-preview"><div><dt>Campus</dt><dd>${esc(preview.site)}</dd></div>${preview.roles.length ? `<div><dt>Early hires</dt><dd>${esc(preview.roles.join(' · '))}</dd></div>` : ''}</dl>` : ''}
  ${preview?.profile ? profileHTML(preview.profile) : ''}
 </div>`;
}
let INSTEP = 1;
/* Three short steps, story first: who you are and how it starts, what you will build, then name it and pick the city.
   Founding year and the co-founder question wait under "More options" on the last step. */
const IN_YOU = 1,
  IN_LAUNCH = 3;
const INSTEPS = [
  ['Founder', 'Name and story'],
  ['Business', 'Your idea'],
  ['Launch', INDIA_ONLY_STARTS ? 'Name and city' : 'Name and place'],
];
/* who the founder is: picked in step 3, decides chapter 1 and the starting money (origins.ts).
   A returning founder is offered "second-time founder" first. */
let ORIG: any = null,
  IDEA_SET = false;
/* the home page can open the set-up with a start already picked: /play?start=student (read into HOME_SETUP, then cleared from the address) */ try {
  const q = HOME_SETUP.start || null;
  if (q && ORIGIN_KEYS.includes(q) && q !== 'serial') ORIG = q;
} catch (e) {}
const origNow = () => ORIG || (ME && ME.founder && ME.founder.runs > 0 ? 'serial' : null);
/* nothing is assumed about the founder: a first company has no background until the player picks one, and the savings follow that pick */
const startCash = (k: any) => {
  const L = founderLvl();
  return Math.round((1e6 * originFor(k, CTY).start.cash) / 1e4) * 1e4 + (L >= 2 ? 5e5 : 0) + (L >= 6 ? 15e5 : 0);
};
const inVal = (id: any) => String((($('#' + id) as any) || {}).value || '').trim();
/* the choices so far, in the header: each one jumps back to its step */
function sumHTML() {
  const c: any = COUNTRY_LIST.find((x: any) => x.id === CTY) || {},
    city = inVal('ct'),
    o = origNow(),
    sc = SECTORS.find((x) => x.id === sel);
  const pill = (st: any, t: any, on: any) =>
    `<button class="in-pill${on ? '' : ' off'}" data-act="inStep" data-v="${st}">${t}</button>`;
  return (
    pill(IN_LAUNCH, `<!--nolt-->${c.flag || ''} ${esc(city || c.name || '')}<!--/nolt-->`, 1) +
    pill(IN_YOU, o ? `${esc(originFor(o, CTY).n)}, ${money(startCash(o))}` : 'Your story', o) +
    pill(2, IDEA_SET && sc ? esc(sc.name) : 'Your idea', IDEA_SET)
  );
}
/* the last look before starting: who, what, where, and the money it starts with */
function recapHTML() {
  const c: any = COUNTRY_LIST.find((x: any) => x.id === CTY) || {},
    o = origNow(),
    sc: any = SECTORS.find((x) => x.id === sel) || {},
    nm = inVal('nm'),
    co = inVal('co'),
    g = ME && ME.founder && ME.founder.engine;
  const need = (st: any, t: any) => `<button class="in-need" data-act="inStep" data-v="${st}">${t}</button>`;
  return `<dl class="in-recap"><div><dt>Founder</dt><dd>${nm ? esc(nm) : need(IN_YOU, 'Add your name')}</dd></div><div><dt>Your story</dt><dd>${o ? esc(originFor(o, CTY).n) : need(IN_YOU, 'Pick how it starts')}</dd></div><div><dt>Idea</dt><dd>${esc(sc.name || '')}</dd></div><div><dt>Where</dt><dd><!--nolt-->${esc(inVal('ct'))}${c.name ? ', ' + esc(c.name) : ''}<!--/nolt--></dd></div></dl>
 <dl class="in-stats"><div><dt>You start with</dt><dd id="in-savings">${o ? money(startCash(o)) : '<small>Depends on your story</small>'}</dd></div><div><dt>First goal</dt><dd>${money(1e7)} <small>a year</small></dd></div><div><dt>The odds</dt><dd>${g && g.ended >= 20 ? `${Math.max(1, Math.round((g.listed / g.ended) * 100))}% <small>ever list</small>` : 'Most fail'}</dd></div></dl>`;
}
function syncSign() {
  const sign = $('#founder-sign');
  if (!sign) return;
  const sector = SECTORS.find((x) => x.id === sel);
  const name = inVal('co'),
    founder = inVal('nm');
  const fields = [
    name || 'Your company',
    [inVal('ct'), sector?.name, founder ? 'Founded by ' + founder : ''].filter(Boolean).join('  /  '),
  ];
  sign.classList.toggle('unsigned', !name);
  sign.classList.toggle('long-name', name.length > 15);
  sign.querySelectorAll('[data-lettering]').forEach((node: HTMLElement, i: number) => {
    if (node.textContent !== fields[i]) node.textContent = fields[i];
  });
}
function inSync() {
  const caption = $('#venture-next');
  if (caption) caption.textContent = SECTORS.find((x) => x.id === sel)?.name || 'Your idea';
  syncSign();
  const a = $('#in-sum'),
    b = $('#in-recap');
  if (a) setHTML(a, sumHTML());
  if (b) setHTML(b, recapHTML());
}
/* what a step needs before moving on: says what is missing and marks it */
function inCheck(st: any) {
  const bad = (el: any, on: any) => {
    if (el) el.classList.toggle('in-miss', !!on);
  };
  if (st === IN_YOU) {
    const nm: any = $('#nm'),
      og = $('.in-origins'),
      noN = !inVal('nm'),
      noO = !origNow();
    bad(nm, noN);
    bad(og, noO);
    if (noN || noO) {
      if (INSTEP !== IN_YOU) setInStep(IN_YOU);
      const t: any = noN ? nm : og;
      if (t) {
        t.scrollIntoView({ block: 'center' });
        if (noN) t.focus();
      }
      toast(
        noN && noO
          ? 'Add your name and pick how your story starts.'
          : noN
            ? 'Type your name, or tap a suggestion.'
            : 'Pick how your story starts. It decides your savings and your first chapter.',
      );
      return false;
    }
  }
  if (st === IN_LAUNCH) {
    const co: any = $('#co'),
      no = !inVal('co');
    bad(co, no);
    if (no) {
      if (INSTEP !== IN_LAUNCH) setInStep(IN_LAUNCH);
      if (co) {
        co.scrollIntoView({ block: 'center' });
        co.focus();
      }
      toast('Name your company, or tap a suggestion, to start.');
      return false;
    }
  }
  return true;
}
/* Names are needed to start, and they sit at the top of the last step with a few to pick from: one tap fills the box. */
const NAME_SUG = () => {
  const d = META[CTY] ? META[CTY].nm : 'Arjun',
    pool = CTY === 'in' ? ['Arjun', 'Ananya', 'Kabir', 'Meera'] : ['Alex', 'Maya', 'Sam', 'Zara'];
  return [d, ...pool.filter((x) => x !== d)].slice(0, 4);
};
const CO_SUG = (sc: any) => {
  const pool = ['Northwind', 'Brightpath', 'Kestrel', 'Lumen', 'Meridian', 'Tandem', 'Willow', 'Zephyr'],
    k = sc && sc.id ? sc.id.length * 7 + sc.id.charCodeAt(0) : 0;
  return [sc && sc.co, pool[k % pool.length], pool[(k + 3) % pool.length]].filter(Boolean);
};
const sugHTML = (id: any, L: any) =>
  `<div class="in-sug" data-for="${id}"><span>Suggestions</span>${L.map((n: any) => `<button type="button" class="in-chip" data-act="nmPick" data-v="${id}|${esc(n)}">${esc(n)}</button>`).join('')}</div>`;
function originsHTML() {
  const cur = origNow();
  return `<h3 class="in-lbl in-olbl">Your backstory and savings</h3><div class="in-origins" role="radiogroup" aria-label="How your story starts">${ORIGIN_KEYS.map(
    (k) => {
      const o = originFor(k, CTY);
      return `<button class="in-origin" role="radio" data-act="origin" data-v="${k}" aria-checked="${k === cur}"><b>${esc(o.n)}</b><em>${money(startCash(k))}</em><span>${esc(o.d)}</span></button>`;
    },
  ).join('')}</div>`;
}
function introHTML() {
  if (!SECTORS.some((x) => x.id === sel && !x.hidden)) sel = SECTORS[0].id;
  const ci = countryInfo(S),
    sc = SECTORS.find((x) => x.id === sel),
    yrs = [];
  for (let y = CUR_Y; y >= 2017; y--) yrs.push(y);
  const L = founderLvl();
  const h = `<div class="in-panel rw-setup" data-step="${INSTEP}">
  <header class="in-top">
   <div class="in-brand"><h1>${markSVG()}Runway</h1>${SLOT === 'season' ? `<p class="in-slot">🏁 <b>Season run.</b> Everyone who starts this season shares one economy: the same booms and funding winters. Whoever grows their company's value the most by the end of the season wins. <button class="linkbtn" data-act="slotGo" data-v="main">Back to my own company</button></p>` : SLOT === 'team' ? `<p class="in-slot">🤝 <b>Team company.</b> You will be the CEO. After you start, invite up to two friends as CTO and COO; you run it together and vote on the big decisions. <button class="linkbtn" data-act="slotGo" data-v="main">Back to my own company</button></p>` : ''}</div>
   <nav class="in-steps" aria-label="Setup steps">${INSTEPS.map(([k, t], i) => `<button data-act="inStep" data-v="${i + 1}" ${INSTEP === i + 1 ? 'aria-current="step"' : ''}><i>${i + 1}</i><span><b>${k}</b><small>${t}</small></span></button>`).join('')}</nav>
   <details class="rw-choices"><summary>Your choices</summary><div class="in-sum" id="in-sum" aria-label="Your choices so far"></div></details>
  </header>
  <section class="in-step" data-s="1">
   <h2 class="in-h">Who’s starting this company?</h2>
   <div class="in-form in-names">
    <div><label class="in-lbl" for="nm">Founder name</label><input id="nm" type="text" maxlength="20" autocomplete="given-name" value="${esc(HOME_SETUP.founder)}" placeholder="Type your name">${sugHTML('nm', NAME_SUG())}</div>
   </div>
   ${originsHTML()}
  </section>
  <section class="in-step" data-s="2">
   <h2 class="in-h">Pick your business</h2>
   <label class="venture-filter">Find a business<input id="venture-search" type="search" placeholder="Try scooters or coffee" autocomplete="off"></label>
   <small id="venture-count" role="status"></small>
   <div class="in-pitch" id="pitch" aria-live="polite" aria-atomic="true">${pitchHTML(sc)}</div>
   ${GROUPS.map(
     ([g, t]) =>
       `<h3 class="in-g">${t}</h3><div class="ideas in-ideas">${SECTORS.filter((i) => i.grp === g && !i.hidden)
         .map(
           (i) =>
             `<button class="idea" data-act="idea" data-v="${i.id}" aria-pressed="${sel === i.id}"><b>${esc(i.name)}</b></button>`,
         )
         .join('')}</div>`,
   ).join('')}
  </section>
  <section class="in-step" data-s="3">
   <h2 class="in-h">What goes on the sign?</h2>
   <div class="founder-sign unsigned" id="founder-sign">
    <div class="rw-fascia"><strong data-lettering></strong></div>
    <div class="rw-workspace" aria-hidden="true"><i></i><i></i><i></i></div>
    <span data-lettering></span>
   </div>
   <div class="in-form in-names">
    <div><label class="in-lbl" for="co">Company name</label><input id="co" type="text" maxlength="24" autocomplete="off" value="${esc(HOME_SETUP.company)}" placeholder="Name your company">${sugHTML('co', CO_SUG(sc))}</div>
   </div>
   ${INDIA_ONLY_STARTS ? '' : '<div class="in-ctys" role="radiogroup" aria-label="Country">@@CTYOPTS@@</div>'}
   <label class="in-lbl" for="ct">Home city</label>
   <select id="ct">${CITIES.map((c, i) => `<option ${c === HOME_SETUP.city ? 'selected ' : ''}${i >= 6 && L < 3 ? 'disabled' : ''}>${c}${i >= 6 && L < 3 ? ' (founder level 3)' : ''}</option>`).join('')}</select>
   <div class="story in-city" id="cityinfo"></div>
   <details class="in-more"><summary>More options</summary>
    ${SLOT === 'season' ? '' : `<div><label class="in-lbl" for="yr">Founding year</label><select id="yr">${yrs.map((y) => `<option value="${y}">${y}${y === CUR_Y ? ' (today)' : ''}</option>`).join('')}</select><small class="muted">Earlier years replay real events</small></div>`}
   <div class="in-cof"><span class="in-lbl" id="cof-l">Your co-founder, if you take one on</span><div class="in-cof-row" role="radiogroup" aria-labelledby="cof-l">${[
     ['f', 'A woman'],
     ['m', 'A man'],
     ['n', 'Rather not say'],
   ]
     .map(
       ([v, l]) =>
         `<button type="button" role="radio" class="btn alt sm" data-act="cofG" data-v="${v}" aria-checked="${COFG === v}">${l}</button>`,
     )
     .join('')}</div></div>
   </details>
   <div id="in-recap"></div>
   <div id="aiopt"></div>
   <div id="founderbox"></div>
  </section>
  <footer class="in-nav">
   <span id="venture-next" aria-live="polite"></span>
   <button class="btn alt in-back" data-act="inStep" data-v="prev">Back</button>
   <button class="btn in-next" data-act="inStep" data-v="next"><span class="n1">Choose a business</span><span class="n2">Name your company</span></button>
   <button class="btn in-start" data-act="start">Start your company</button>
  </footer>
  <div class="in-extra">
   ${SLOT === 'main' ? '<button class="in-link" data-act="demo">Skip to the 3D campus</button>' : ''}
   <details class="in-hof"><summary>Hall of fame</summary><div id="hof"></div></details>
  </div>
 </div>`;
  if (INDIA_ONLY_STARTS) return h;
  return h.replace(
    '@@CTYOPTS@@',
    '<!--nolt-->' +
      COUNTRY_LIST.map(
        (c) =>
          `<button class="in-cty" data-act="ctyPick" data-v="${c.id}" title="${esc(c.name)}" role="radio" aria-checked="${c.id === CTY}"><span class="in-sym">${SYM[c.id] || '¤'}</span><span><i class="in-flag">${c.flag} </i>${{ us: 'USA', uk: 'UK', ae: 'UAE', sg: 'Singapore' }[c.id] || c.name}</span></button>`,
      ).join('') +
      '<!--/nolt-->',
  );
}
function setInStep(n: any) {
  INSTEP = Math.max(1, Math.min(INSTEPS.length, n));
  if (INSTEP === 2) fnHit('intro_idea');
  if (INSTEP === IN_LAUNCH) fnHit('intro_name');
  if (INSTEP >= IN_LAUNCH) IDEA_SET = true;
  const p = $('.in-panel');
  if (!p) return;
  p.dataset.step = String(INSTEP);
  p.querySelectorAll('.in-steps button').forEach((b: any, i: any) => {
    if (i + 1 === INSTEP) b.setAttribute('aria-current', 'step');
    else b.removeAttribute('aria-current');
  });
  inSync();
  const box = $('#below');
  if (box) box.scrollTop = 0;
  const f = p.querySelector(`.in-step[data-s="${INSTEP}"] h2`);
  if (f) {
    f.setAttribute('tabindex', '-1');
    try {
      f.focus({ preventScroll: true });
    } catch (e) {}
  }
}
// Full-screen stage: measure the floating pieces and publish their sizes as CSS variables,
// so the HUD, coach button and panels stack without covering each other at any screen size.
function layoutStage() {
  const de = document.documentElement.style,
    h = (q: any) => {
      const e: any = $(q);
      if (!e || getComputedStyle(e).display === 'none') return 0;
      return Math.round(e.getBoundingClientRect().height);
    };
  de.setProperty('--barh', h('#bar') + 'px');
  const t = $('#ticker');
  de.setProperty('--tickh', (t && t.innerHTML.trim() ? h('#ticker') : 0) + 'px');
  {
    /* phones: a tall card leaves no room for the Overview button, which then sat on top of "Lower card" */
    const card = $('#below'),
      low = $('#seecity')?.getBoundingClientRect().bottom || 0;
    $('#shell')?.classList.toggle('tall', innerWidth <= 900 && !!card && card.getBoundingClientRect().top - low < 64);
  }
  if (W.on) {
    const b: any = $('#below');
    const side = $('#side');
    const inset =
      S?.phase === 'hq' && !SIDEOFF && innerWidth > 900 && side
        ? Math.round(side.getBoundingClientRect().width / 2)
        : 0;
    const oldOffset = W.vo;
    W.vo =
      document.body.classList.contains('intro') && innerWidth > 900 && b
        ? Math.round(b.getBoundingClientRect().right / 2)
        : S?.phase === 'garage' && innerWidth > 900 && SIDEOFF && b
          ? Math.round(b.getBoundingClientRect().width * 0.34)
          : -inset;
    /* phones: centre the city in the strip between the top bar and the card, not behind the card */
    W.vy = 0;
    if (innerWidth <= 900 && b && W.el && !document.body.classList.contains('intro')) {
      const er = W.el.getBoundingClientRect(),
        br = b.getBoundingClientRect(),
        tb = Math.max(
          0,
          ...['#bar'].map((q) => {
            const e: any = $(q);
            return e && getComputedStyle(e).display !== 'none' ? e.getBoundingClientRect().bottom : 0;
          }),
        ),
        top = Math.max(0, tb - er.top),
        bot = Math.min(er.height, br.top - er.top);
      if (bot - top > 120) W.vy = Math.round(Math.max(0, er.height / 2 - (top + bot) / 2) * 0.85);
      if (S?.phase === 'hq' && innerWidth <= 760) {
        /* the campus: the notes under the bar and the Overview panel (or its folded button) cover the scene too */
        const seen = (q: string) =>
          [...document.querySelectorAll(q)]
            .filter((e: any) => e.offsetParent !== null || getComputedStyle(e).position === 'fixed')
            .map((e: any) => e.getBoundingClientRect())
            .filter((r) => r.width > 60 && r.height > 8);
        const notes = seen('#sh, #ticker, [data-act="coach"], [data-act="speed"]')
            .filter((r) => r.top < er.top + er.height * 0.35)
            .map((r) => r.bottom - er.top),
          panels = seen('#side, #below, [data-act="sideTog"]')
            .filter((r) => r.top > er.top + er.height * 0.2)
            .map((r) => r.top - er.top);
        const t2 = Math.max(top, ...notes.filter((v) => v < er.height * 0.4)),
          b2 = Math.min(er.height, ...panels);
        if (b2 - t2 > 90) {
          const was = W.visH || 0;
          W.vy = Math.round(er.height / 2 - (t2 + b2) / 2);
          W.visH = b2 - t2;
          if (Math.abs(was - W.visH) > 24 && !W.goal.tour) W.goalDist = viewD();
        }
      }
    }
    if (S?.phase === 'hq' && (W.frameWidth !== innerWidth || W.frameHeight !== innerHeight || oldOffset !== W.vo)) {
      W.frameWidth = innerWidth;
      W.frameHeight = innerHeight;
      W.goalDist = W.goal.tour ? tourDistance() : viewD();
    }
  }
  de.setProperty('--shh', h('#sh') + 'px');
  de.setProperty('--belowh', h('#below') + 'px');
  de.setProperty('--hudh', h('#hud') + 'px');
}
if (typeof window !== 'undefined') {
  addEventListener('resize', () =>
    requestAnimationFrame(() => {
      layoutStage();
      fit($('#sheet'));
      fit($('#below'));
    }),
  );
  if (typeof ResizeObserver !== 'undefined')
    setTimeout(() => {
      const ro = new ResizeObserver(() => layoutStage());
      ['#bar', '#sh', '#below', '#ticker', '#hud', '#side'].forEach((q) => {
        const e: any = document.querySelector(q);
        if (e) ro.observe(e);
      });
    }, 1500);
}
let SIDEOFF = (() => {
  try {
    /* phones always start with the city in view; the panel is one tap away */ if (innerWidth <= 760) return true;
    const v = localStorage.getItem('pinkslip-side');
    return v ? v === 'off' : true;
  } catch (e) {
    return false;
  }
})();
/* Requests, timers and fetches can finish after the player has left the game page (for example, tapped
   the logo to go home). Drawing then would crash on missing elements, so only draw while mounted. */
let MOUNTED = false;
/* ---- the welcome tour ----
   A first-time founder gets a short walk round the screen before the first story: each step lights up one part and
   says in a sentence what it is for. It runs once, can be skipped, and can be replayed from More > How to play. */
const TOUR = [
  {
    t: 'Welcome to Runway',
    d: () =>
      `You’re starting ${S.co || 'your company'}. Before the first decision, here is what is on your screen. It takes about thirty seconds.`,
  },
  {
    sel: '.bar .resrow',
    t: 'Your numbers',
    d: () =>
      "Cash is the money in the bank. The yellow bar is your next goal. ARR is a year of revenue at today's pace, and customers are the people who pay you. Tap any number to see where it comes from.",
  },
  {
    sel: '.sh',
    t: 'Your company and city',
    d: () =>
      'This is your company in its home city. Tap City profile to see the market here. As you grow, you will build offices and open new cities.',
  },
  {
    sel: '[data-act=next]',
    t: 'Time moves when you say so',
    d: () =>
      'Each press of Next month runs a month: revenue comes in, salaries go out, and something happens that needs you. Nothing moves while you think.',
  },
  {
    sel: '#tabbar [data-act=inbox]',
    t: 'Inbox',
    d: () =>
      'Customers, staff and investors write to you here. Some messages expire, and if you do not answer, the default choice happens.',
  },
  {
    sel: '#tabbar [data-act=depts]',
    t: 'Company',
    d: () =>
      'How your company is doing: your next goal, how much you own, your team, and every department with what needs fixing.',
  },
  {
    sel: '#tabbar [data-act=fin]',
    t: 'Finances',
    d: () => 'Revenue, costs, how many months of cash you have left, and raising money from investors.',
  },
  {
    sel: '#tabbar > :last-child',
    t: 'More',
    d: () =>
      'Your playbook of lessons, the product roadmap, competing with friends, your career and settings. This tour is here too, under How to play.',
  },
  {
    t: 'The big moments are stories',
    d: () =>
      "Hiring your first person, a customer threatening to leave, an investor's offer: they come as stories with a few choices. There is no single right answer. Your choices shape the company, and people remember them.",
  },
];
let TOURI = -1;
const tourDone = () => {
  try {
    return localStorage.getItem('runway-tour') === '1';
  } catch (e) {
    return true;
  }
};
function tourEnd() {
  TOURI = -1;
  try {
    localStorage.setItem('runway-tour', '1');
  } catch (e) {}
  const o = document.getElementById('tour');
  if (o) o.remove();
}
function tourShow() {
  let o = document.getElementById('tour');
  if (!o) {
    o = document.createElement('div');
    o.id = 'tour';
    document.body.appendChild(o);
    o.addEventListener('click', (e: any) => {
      const b: any = e.target.closest('[data-tour]');
      if (!b) return;
      e.stopPropagation();
      const k = b.dataset.tour;
      if (k === 'skip' || (k === 'next' && TOURI >= TOUR.length - 1)) return tourEnd();
      TOURI += k === 'next' ? 1 : -1;
      tourShow();
    });
  }
  let st = TOUR[TOURI],
    el: any = st.sel ? document.querySelector(st.sel) : null;
  while (st.sel && (!el || !el.offsetParent) && TOURI < TOUR.length - 1) {
    TOURI++;
    st = TOUR[TOURI];
    el = st.sel ? document.querySelector(st.sel) : null;
  }
  const r = el && el.offsetParent ? el.getBoundingClientRect() : null,
    last = TOURI >= TOUR.length - 1,
    pad = 6;
  const ring = r
    ? `<div class="tour-ring" style="left:${r.left - pad}px;top:${r.top - pad}px;width:${r.width + pad * 2}px;height:${r.height + pad * 2}px"></div>`
    : '<div class="tour-dim"></div>';
  const below = r && r.top + r.height / 2 < innerHeight / 2,
    pos = r
      ? below
        ? `top:${Math.min(innerHeight - 220, r.bottom + 14)}px`
        : `bottom:${Math.min(innerHeight - 220, innerHeight - r.top + 14)}px`
      : /* centred: the inline transform replaces the card's translateX(-50%), so it must carry both */ 'top:50%;transform:translate(-50%,-50%)';
  o.innerHTML = `${ring}<div class="tour-card" role="dialog" aria-live="polite" style="${pos}"><p class="tour-n">${TOURI + 1} of ${TOUR.length}</p><h3>${esc(st.t)}</h3><p>${esc(st.d())}</p><div class="tour-b"><button class="btn alt sm" data-tour="skip">${last ? 'Close' : 'Skip the tour'}</button>${TOURI > 0 ? '<button class="btn alt sm" data-tour="back">Back</button>' : ''}<button class="btn sm" data-tour="next">${last ? 'Start playing' : TOURI === 0 ? 'Show me' : 'Next'}</button></div></div>`;
  const nb: any = o.querySelector('[data-tour=next]');
  if (nb) nb.focus();
}
/* ---------- render: draws the whole page for the current phase (start here for any screen) ---------- */
let LASTMI: any = null;
let SENT_HOME = false;
/* A company is set up on the start screen (the home page), never here. Until the saved company has loaded, and while
   a company handed over from the start screen is being opened, /play shows a plain cover that says what is happening.
   Without it the old three-step set-up drew itself for as long as the load took, and stayed if the load failed. */
let COVER: any = null,
  COVER_AT = 0,
  LAUNCHING = false;
function cover(on: boolean) {
  /* what is under the cover is not read out or tabbed into either */
  document.body.classList.toggle('covered', on);
  if (!on) {
    if (COVER) COVER.remove();
    COVER = null;
    return;
  }
  if (!COVER) {
    COVER = document.createElement('div');
    COVER.className = 'boot';
    COVER.setAttribute('role', 'status');
    COVER_AT = Date.now();
    document.body.appendChild(COVER);
    /* a slow or failed load says so and offers a way out, instead of a bar that slides forever */
    setTimeout(() => COVER && cover(true), 9000);
  }
  const late = Date.now() - COVER_AT >= 9000,
    h = late
      ? `<b>${markSVG()}Runway</b><span>Still trying to reach your company. Check your connection.</span><button type="button" class="btn" data-cover="reload">Try again</button><a class="boot-out" href="/">Back to the start screen</a>`
      : `<b>${markSVG()}Runway</b><div class="boot-bar"><i></i></div><span>Opening your office…</span>`;
  if (COVER.dataset.late !== String(late)) {
    COVER.dataset.late = String(late);
    COVER.innerHTML = h;
    const b = COVER.querySelector('[data-cover=reload]');
    if (b) b.addEventListener('click', () => location.reload());
  }
}
function render() {
  if (!S || !MOUNTED || !$('#app')) return;
  const noCompany = SLOT === 'main' && S.phase === 'intro' && !KEEP_INTRO;
  cover(noCompany || LAUNCHING);
  /* no company and nothing handed over from the start screen: that is where a company is set up */
  if (!SENT_HOME && noCompany && LOADED === 'main' && !HOME_SETUP.launch) {
    SENT_HOME = true;
    location.replace('/');
    return;
  }
  if (countryWait()) return;
  /* a new card, and its result, start at the top */
  const at = `${S.mi}|${S.card || ''}|${S.arcCard?.title || ''}|${S.out?.t || ''}`;
  if (S.phase === 'garage' && LASTMI !== at) {
    LASTMI = at;
    requestAnimationFrame(() => {
      const b = $('#below');
      if (b) b.scrollTop = 0;
    });
  }
  E.bindView(S);
  setTimeout(watchStreets, 0);
  guestNudge();
  resultNote();
  if (RESN >= 0 && !S.pending) awayNote();
  renderBar();
  shell();
  const ph = S.phase;
  $('#shell').className = 'shell ph-' + ph + (SIDEOFF || PHONE() ? ' side-off' : '');
  {
    /* the first time a player runs out of months, explain it once instead of leaving them wondering */ const md =
      E.monthsInfo(now());
    if (md.on && !md.ok && (ph === 'hq' || ph === 'garage') && !LM && !S.pending) {
      let seen: any = '1';
      try {
        seen = localStorage.getItem('runway-months-seen') || '';
      } catch (e) {}
      if (!seen) {
        try {
          localStorage.setItem('runway-months-seen', '1');
        } catch (e) {}
        LM = { k: 'wait' };
        setTimeout(renderModal, 0);
      }
    }
  }
  {
    const pk = $('#peek');
    if (pk) {
      const on = SIDEOFF && ph === 'hq' && innerWidth <= 760 && !PHONE();
      pk.hidden = !on;
      if (on) {
        const h = peekHTML();
        if (pk.innerHTML !== h) pk.innerHTML = h;
      }
    }
  }
  requestAnimationFrame(layoutStage);
  document.body.classList.toggle('stage', ph === 'hq' || ph === 'garage' || ph === 'intro');
  document.body.classList.toggle('intro', ph === 'intro');
  {
    const t = $('#sidetog');
    if (t) {
      t.textContent = SIDEOFF ? 'Overview' : '✕';
      t.setAttribute('aria-expanded', SIDEOFF ? 'false' : 'true');
    }
  }
  setHTML($('#ticker'), tickerHTML());
  updateCityView();
  setHTML($('#hud'), hudHTML());
  const st = nextStep(),
    cb = $('#coach');
  if (st) {
    cb.hidden = false;
    if (cb.textContent !== st[0]) cb.textContent = st[0];
    cb.dataset.v = st[1];
  } else cb.hidden = true;
  if (ph === 'intro') {
    setHTML($('#sh'), '');
    setHTML($('#hud2'), '');
    setHTML($('#below'), introHTML());
    setHTML($('#side'), '');
    {
      const ct = $('#ct');
      if (ct && ct.selectedIndex < 0) ct.selectedIndex = 0;
      setHTML($('#cityinfo'), cityInfoHTML(ct ? ct.value : 'Bengaluru'));
    }
    setHTML($('#founderbox'), founderHTML());
    inSync();
    setHTML(
      $('#aiopt'),
      aiAvailable
        ? `<label class="toggle"><input type="checkbox" id="aion" checked> Turn on the AI game master: events react to your city and decisions, and you can play Wildcards (your own moves)</label>`
        : '',
    );
    setHTML($('#hof'), hofHTML());
  } else if (ph === 'garage') {
    setHTML($('#hud2'), lightButton());
    setHTML(
      $('#sh'),
      `<h2>${esc(S.co)}</h2><span class="muted">${esc(sec().name)} · ${esc(S.city)}, ${esc(cityP().st)} · founded ${esc(dstr(0))}</span><button class="btn alt sm" data-act="cityinfo">City profile</button>`,
    );
    setHTML($('#below'), cardPanel());
    setHTML(
      $('#side'),
      `${progressHTML()}${checklist()}${finMini()}<h3 style="margin-top:16px">First revenue milestone</h3><div class="prog"><i style="width:${Math.round(clamp((mrr() / GOALS[0].at) * 100))}%"></i></div><p class="muted">${money(arr())} of ${money(GOALS[0].at * 12)} ARR · costs ${money(burn())} a month · team of ${S.team + 1} · you own ${S.own}%</p>${spark()}
   <div class="story" style="margin-top:12px"><b>Why you started</b><p>${esc(sec().story)}</p></div><h3 style="margin-top:14px">Founder's journal</h3>${feed()}`,
    );
  } else if (ph === 'hq' && S.listed) {
    const cd = S.clock < S.cd,
      ready = S.b.filter((b: any) => b.lvl && !b.up && prod(b) && b.s >= 1).length,
      chg = S.ipoPx ? S.px / S.ipoPx - 1 : 0,
      qin = Math.max(0, Math.ceil((S.qtrAt || 0) - S.clock));
    setHTML(
      $('#sh'),
      `<h2>${esc(S.co)} ${isBranch() ? 'branch' : 'HQ'}, ${esc(vcity())}</h2><span class="muted">Listed on ${esc(S.sme || 'the ' + countryInfo(S).exchange)} · ${esc(sec().name)} · founded ${esc(dstr(0))}</span><button class="btn alt sm" data-act="cityinfo">City profile</button>`,
    );
    setHTML(
      $('#hud2'),
      `${lightButton()}${speedHTML()}${holdHTML()}${adsOn() && ME && ME.wallet.ads.skip > 0 && ((S.b || []).some((b: any) => b.up && b.up - S.clock > 60) || (S.pend || []).some((p: any) => p.at - S.clock > 60) || (S.fr && S.fr.dd && S.fr.dd.at - S.clock > 60)) ? `<button class="btn sm boost" data-act="ad" data-v="skip" title="Moves every build, hire and due-diligence timer forward 15 minutes">Speed up 15 min · ad</button>` : adsOn() && ME && ME.wallet.ads.boost > 0 ? `<button class="btn sm alt boost" data-act="ad" data-v="boost">5-min boost · ad</button>` : ''}`,
    );
    setHTML(
      $('#below'),
      `${offerBarHTML()}${tradeHTML()}${calHTML()}${threatHTML()}${energyStrip()}${marketStrip(marketSeen(), turfKit)}${fortnightStrip(fortnightSeen(), turfKit)}${turfHTML()}${closedHTML()}${servicePrompt() || nowHTML()}<div class="city-dock">${cityTabs()}<div class="cities"><span class="muted">Live in ${S.cities.length} ${S.cities.length === 1 ? 'city' : 'cities'}</span><span class="grow"></span>${ready ? `<button class="btn sm" data-act="collectAll">Collect all · ${ready}</button>` : ''}<button class="btn alt sm" data-act="bldList">Buildings</button><button class="btn alt sm" data-act="team">Hire team</button></div></div>`,
    );
    setHTML(
      $('#side'),
      `<h3>${esc(S.co)} on the stock exchange</h3><div class="stat2"><div><span class="muted">Share price</span><b>${esc(countryInfo(S).sym)}${(S.px || 0).toFixed(2)}</b></div><div><span class="muted">Since IPO</span><b class="${chg < 0 ? 'neg' : ''}">${chg >= 0 ? '+' : ''}${Math.round(chg * 100)}%</b></div><div><span class="muted">Market cap</span><b>${money(S.mcap || 0)}</b></div><div><span class="muted">Your stake</span><b>${money(((S.mcap || 0) * S.own) / 100)}</b></div></div>
   ${pxChart()}${retirementNote()}<p class="muted">Q${(S.qn || 0) + 1} results in ${qin}s · guidance ${Math.round((S.guide || 0) * 100)}% growth · ${S.beats || 0} beat${S.beats === 1 ? '' : 's'} in a row${S.weak ? ' · <b style="color:var(--red)">the board is worried</b>' : ''}</p>
   <div class="row" style="margin-bottom:8px"><button class="btn alt" data-act="buyback" ${E.buybackIn() ? 'disabled' : ''}>${E.buybackIn() ? `Buyback in ${E.buybackIn()} mo` : 'Buy back shares'}</button><button class="btn alt" data-act="cityMenu" ${cd ? 'disabled' : ''}>New city</button><button class="btn alt" data-act="askRetire">Retire</button></div>
   <div class="stat2"><div><span class="muted">${cd ? 'Next big move' : 'Builders free'}</span><b id="cdt"></b></div></div>
   ${keepsHTML()}${spark()}${finMini()}<h3>Company feed</h3>${feed()}`,
    );
    $('#cdt').textContent = cd ? Math.ceil(S.cd - S.clock) + 's' : `${S.builders - busy()} / ${S.builders}`;
  } else if (ph === 'hq') {
    const g = GOALS[Math.min(S.goal, GOALS.length - 1)],
      m = mrr(),
      pend = S.pend.length,
      ready = S.b.filter((b: any) => b.lvl && !b.up && prod(b) && b.s >= 1).length,
      cd = S.clock < S.cd;
    const limit = cap(),
      target = (() => {
        try {
          return E.goalAt(g);
        } catch {
          return g.at;
        }
      })();
    const load = limit > 0 ? S.users / limit : 0,
      percent = m >= target ? 100 : Math.min(99, Math.floor(clamp((m / Math.max(1, target)) * 100)));
    const mainHQ = S.b.find((b: any) => b.t === 'hq' && b.i < PLOT);
    const needHQ = g.hq && hqL() < g.hq;
    const record = g.ipo && S.clim ? E.listingRecord(S.fin?.months || []) : null;
    const check = (label: string, value: string, met: boolean) =>
      `<div class="gate-row"><span>${label}</span><b class="${met ? 'met' : ''}">${met ? '✓ ' : ''}${value}</b></div>`;
    const listing = record
      ? `<div class="ipo-record">
    ${check('Months on record', record.months + ' / 12', record.months === 12)}
    ${check('Profitable months', record.profitable + ' / 12 · need 9', record.profitable >= 9)}
    ${check('Last three profitable', record.recent + ' / 3', record.recent === 3)}
    ${check('Operating margin', record.margin === null ? 'No revenue' : Math.floor(record.margin * 1000) / 10 + '% / 12%', record.marginMet)}
    <small>Last 12 months, excluding one-off costs.</small></div>`
      : '';
    const nextStep = S.fr
      ? `<button class="btn" data-act="raise">Fundraise · ${S.fr.dd ? 'Due diligence' : S.fr.bid ? S.fr.sheets.length + ' offers, and they know it' : S.fr.sheets.length ? S.fr.sheets.length + ' term sheet' + (S.fr.sheets.length > 1 ? 's' : '') : 'In progress'}</button>`
      : m < target || needHQ
        ? ''
        : record && !record.ready
          ? `<button class="btn alt" data-act="fin">Review profitability</button>`
          : `<button class="btn" data-act="pitch">${g.ipo ? 'File for IPO' : 'Raise ' + esc(g.n)}</button>`;
    const bottleneck =
      load >= 0.98
        ? `<section class="capacity"><strong>${load >= 1 ? 'At capacity' : 'Almost at capacity'} · ${Math.floor(load * 100)}%</strong>
   <p>Build or upgrade a ${esc(bname('farm'))} or ${esc(bname('wh'))} to serve more ${U().toLowerCase()}.</p>
   <button class="btn sm" data-act="capacityList">Review capacity</button></section>`
        : '';
    setHTML(
      $('#sh'),
      `<h2>${esc(S.co)} ${isBranch() ? 'branch' : 'HQ'}, ${esc(E.campusAt(vcity())?.n || vcity())}</h2><span class="muted">${E.campusAt(vcity()) ? esc(vcity()) + ' · ' : ''}${esc(sec().name)}, since ${esc(dstr(0))}</span><button class="btn alt sm" data-act="cityinfo">City profile</button>`,
    );
    setHTML(
      $('#hud2'),
      `${lightButton()}${speedHTML()}${holdHTML()}${adsOn() && ME && ME.wallet.ads.boost > 0 ? `<button class="btn sm boost" data-act="ad" data-v="boost">5-min boost · ad</button>` : ''}`,
    );
    setHTML(
      $('#below'),
      `${offerBarHTML()}${tradeHTML()}${calHTML()}${threatHTML()}${energyStrip()}${marketStrip(marketSeen(), turfKit)}${fortnightStrip(fortnightSeen(), turfKit)}${turfHTML()}${closedHTML()}${servicePrompt() || nowHTML()}<div class="city-dock">${load >= 0.98 && SIDEOFF ? `<button class="btn sm capacity-link" data-act="capacityList">${load >= 1 ? 'At capacity' : 'Almost full'} · Expand</button>` : ''}${cityTabs()}<div class="cities"><span class="muted">Live in ${S.cities.length} ${S.cities.length === 1 ? 'city' : 'cities'}</span><span class="grow"></span>${ready ? `<button class="btn sm" data-act="collectAll">Collect all · ${ready}</button>` : ''}<button class="btn alt sm" data-act="bldList">Buildings</button><button class="btn alt sm" data-act="team">Hire team</button></div></div>`,
    );
    setHTML(
      $('#side'),
      `${bottleneck}${progressHTML()}<section class="run-goal">
    <div class="goal-label">Next milestone <b>${percent}% revenue</b></div>
    <h3>${esc(g.n)}</h3><div class="run-count"><strong>${money(m)}</strong> / ${money(target)} per month</div>
    <div class="prog" role="progressbar" aria-label="Monthly revenue target" aria-valuenow="${percent}"><i style="width:${percent}%"></i></div>
    ${g.hq ? check('HQ level', hqL() + ' / ' + g.hq, !needHQ) : ''}
    ${needHQ && mainHQ ? `<button class="btn alt sm hq-link" data-act="tile" data-v="${mainHQ.i}">${mainHQ.up ? 'View upgrade' : 'Upgrade main HQ'}</button>` : ''}
    ${listing}
    <div class="goal-action">${nextStep}${E.bootInfo() && !S.fr ? `<button class="btn alt" data-act="bootGo">Pass ${esc(E.bootInfo().n)} without raising</button>` : ''}</div>
   </section>
   ${readingHTML()}${referralCard(true)}
   ${E.runwayM() < 3 ? `<button class="runway-risk" data-act="fin">Under 3 months of cash · Review spending</button>` : ''}
   <div class="company-metrics">
    <div>Ownership<b>${S.own}%</b></div><div>Payroll / mo<b>${money(payroll())}</b></div><div>Key hires at desks<b>${heads()} / ${seats()}</b></div>
   </div>
   <div class="row" style="margin-bottom:8px"><button class="btn alt" data-act="captable">Cap table</button><button class="btn alt" data-act="cityMenu" ${cd ? 'disabled' : ''}>New city</button>${S.builders < 3 ? `<button class="btn alt" data-act="builder">Add a builder · ${money(S.builders === 1 ? 1600000 : 7200000)}</button>` : ''}</div>
   <div class="stat2"><div><span class="muted">${cd ? 'Next big move' : 'Builders free'}</span><b id="cdt"></b></div></div>
   ${pend ? `<p class="muted">${pend} serving notice</p>` : ''}
   ${keepsHTML()}${storyLink()}<details class="hq-report"><summary>Company financials</summary>
    ${S.val ? check('Last valuation', money(S.val) + (S.uni ? ' · unicorn' : ''), false) : ''}
    ${E.staffN() ? check('Everyone on payroll', `${fmt(heads() + E.staffN())} (${fmt(heads())} key hires, ${fmt(E.staffN())} wider team)`, false) : ''}
    <p class="muted small">Annual contracts count month by month.</p>${spark()}${finMini()}</details>${checklist()}<h3>Company feed</h3>${feed()}`,
    );
    $('#cdt').textContent = cd ? Math.ceil(S.cd - S.clock) + 's' : `${S.builders - busy()} / ${S.builders}`;
  } else {
    const k = S.end,
      mc = S.mcap || 0,
      uni = mc >= UNICORN,
      T = {
        broke: [
          'Out of runway',
          `The bank balance hit zero in ${today()}. Most first startups end here, and most second ones are better for it.`,
        ],
        burnout: [
          'Burned out',
          'You ran yourself into the ground. The idea was good; the pace was not. Rest, then go again.',
        ],
        ipo: [
          S.listed ? 'Retired as a listed CEO' : `Listed on ${esc(S.sme || countryInfo(S).exchange)}`,
          S.listed
            ? `You stepped down in ${today()} after ${S.qn || 0} quarter${S.qn === 1 ? '' : 's'} as a public company. Market cap: ${money(mc)}${uni ? ', a unicorn' : ''}. Your ${S.own}% stake is worth ${money((mc * S.own) / 100)}.${S.sme && !((S.qn || 0) >= 4 && S.px >= (S.smeTarget ?? S.ipoPx)) ? ((S.qn || 0) < 4 ? ` You left before ${S.co} had reported four quarters on ${esc(S.sme)}, so the listing was never proved.` : ` The shares were below the target price when you left, so the market never called it a success.`) : ''}`
            : `${S.co} listed at a ${S.pop >= 0 ? S.pop + '% premium' : -S.pop + '% discount'} in ${today()}. Market cap: ${money(mc)}${uni ? ', a unicorn' : ''}. Your ${S.own}% stake is worth ${money((mc * S.own) / 100)}.`,
        ],
        retire: [
          'Retired',
          `${S.name} retired in ${today()} after ${Math.floor((S.mi || 0) / 12)} years with ${S.co}${(S.gen || 1) > 1 ? `, the ${S.gen} generations that ran it` : ''}. Legacy score ${fmt((S.legacy || {}).score || 0)}: net worth ${money((S.legacy || {}).worth || 0)}, ${fmt((S.legacy || {}).jobs || 0)} jobs and ${(S.legacy || {}).countries || 1} countr${((S.legacy || {}).countries || 1) === 1 ? 'y' : 'ies'}.`,
        ],
        ousted: [
          'Ousted by the board',
          `After two bad quarters the board voted you out of ${S.co}. Your ${S.own}% stake is still worth ${money(((S.mcap || 0) * S.own) / 100)}. Founders come back from this.`,
        ],
        leader: [
          'Market leader',
          `${S.co} held at least 35% of its reachable market for a year and met the profitability target. You reached the end without needing a sale or an IPO.`,
        ],
        acq: [
          S.payout === 0 ? 'Sold without a founder payout' : 'Company sold',
          S.payout === 0
            ? `${S.co} sold for ${money(S.sold || 0)}. Investors had the right to be paid first. Nothing remained for your ${S.own}% stake.`
            : `You sold ${S.co} for ${money(S.sold || 0)} in ${today()}. Your payout after the deal terms is ${money(S.payout ?? ((S.sold || 0) * S.own) / 100)}.`,
        ],
      }[k as 'broke'];
    const eg = E.endGrade();
    setHTML($('#hud2'), '');
    setHTML(
      $('#sh'),
      `<h1>${T[0]}</h1>${eg ? `<p class="grade g-${eg.g}"><b>${eg.g}</b> ${esc(eg.n)}: ${esc(eg.d)}</p>` : ''}`,
    );
    setHTML(
      $('#below'),
      `<div class="panel">${turningPoint(k)}<div class="row end-share">${E.wrappedInfo() ? '<button class="btn" data-act="wrshare">Share my run</button>' : ''}${filmLink()}</div><p style="font-size:17px;margin-top:0"><!--nolt-->${esc(S.name)}<!--/nolt-->: ${esc(T[1])}</p>${(S.epilogue || []).length ? `<div class="story"><b>Epilogue</b>${S.epilogue.map((l: any) => `<p>${esc(l)}</p>`).join('')}</div>` : ''}
   ${nextRunHTML()}<div class="row"><button class="btn" data-act="${SLOT === 'main' ? 'newCompany' : 'reset'}">Start your next company</button>${S.clim ? `<button class="btn alt" data-act="${SLOT === 'main' ? 'newCompany' : 'retry'}" data-v="retry">Same market, try again</button>` : ''}</div>${wrappedHTML()}
   ${storyVoice('end')}${founderKeepsake()}${contractMemory()}
   <div class="stat2">${S.legacy ? `<div><span class="muted">Legacy score</span><b>${fmt(S.legacy.score)}</b></div>` : ''}<div><span class="muted">Founded</span><b>${esc(dstr(0))}</b></div><div><span class="muted">Peak ARR</span><b>${money(S.peak * 12)}</b></div><div><span class="muted">${goods() ? 'Customers' : 'Users'}</span><b>${fmt(S.users)}</b></div><div><span class="muted">Cities</span><b>${Math.max(1, S.cities.length)}</b></div><div><span class="muted">Your ownership</span><b>${S.own}%</b></div><div><span class="muted">Registrations done</span><b>${REGS.filter((r) => rel(r) && done(r.id)).length} / ${REGS.filter(rel).length}</b></div><div><span class="muted">Playbook quiz</span><b>${(S.quiz || [0, 0])[0]} / ${(S.quiz || [0, 0])[1]}</b></div><div><span class="muted">Badges this run</span><b>${(S.ach || []).length}</b></div></div>
   ${storyLink()}${restartHTML()}
   ${ME && ME.founder ? `<div class="story"><b>Serial founder</b><p>You are a level ${ME.founder.level} founder with ${ME.founder.rep} reputation. Your next company starts stronger.${ME.founder.next ? ` ${ME.founder.next - ME.founder.rep} more reputation to reach level ${ME.founder.level + 1}.` : ''}</p></div>` : ''}<div class="row"><button class="btn alt" data-act="playbook">Review the Playbook</button><button class="btn alt" data-act="fin">Finances</button><button class="btn alt" data-act="badges">Badges</button><button class="btn alt" data-act="frontPage">Share your front page</button></div></div>`,
    );
    setHTML($('#side'), `<div id="hof">${hofHTML()}</div>`);
  }
  renderModal();
}

/* ---------- pages: end screen, people, advice, company story, review, report, trail, departments, year, industry, operations ---------- */
/* End screen: why it failed (in your own numbers), the lesson you keep, and how rare a win is. */
const STAGES = ['Seed', 'Series A', 'Series B', 'Series C', 'IPO'];
/* Founder DNA: how you played this company, your founder type, and one pledge for the next. */
function dnaHTML() {
  let d;
  try {
    d = E.founderDNA();
  } catch (e) {
    return '';
  }
  if (!d) return '';
  const F = ME && ME.founder,
    cur = F && F.pledge,
    past = ((F && F.dna) || []).slice(-4);
  const p = d.pledge;
  const pl = p
    ? `<p class="dna-pl ${p.kept ? 'up' : p.broke != null ? 'down' : ''}">${p.kept ? `Pledge kept: ${esc(p.n)}. It is now a badge.` : p.broke != null ? `Pledge broken in ${esc(E.monthLabel(p.broke))}: ${esc(p.n)}. ${esc(p.why || '')}` : `Pledge: ${esc(p.n)} (needs a full year to count).`}</p>`
    : '';
  return `<section class="story dna"><b>Your founder DNA: ${esc(d.type.n)}</b><p class="muted">${esc(d.type.d)}</p>
 <div class="dna-bars">${d.axes.map((a) => `<div class="dna-ax"><span>${esc(a.n)}</span><i style="--v:${a.v}%"></i><b>${a.v}</b></div>`).join('')}</div>${pl}
 ${past.length > 1 ? `<p class="muted dna-past">Your last companies: ${past.map((r: any) => esc(r.type)).join(', ')}.</p>` : ''}${(() => {
   const n = ((F && F.dna) || []).filter((r: any) => r.pledge && r.pledge.kept).length;
   return n ? `<p class="muted">Pledges kept so far: ${n}.</p>` : '';
 })()}
 <div class="dna-pledge"><b>Make a pledge for your next company</b><p class="muted">One rule you promise yourself to keep. Keep it for the whole company and it becomes a badge.</p>
 ${d.pledges.map((x) => `<button class="btn sm ${cur === x.k ? 'on' : 'alt'}" data-act="pledge" data-v="${x.k}" aria-pressed="${cur === x.k}"><b>${esc(x.n)}</b><small>${esc(x.d)}</small></button>`).join('')}
 ${cur ? `<button class="btn sm ghost" data-act="pledge" data-v="none">No pledge</button>` : ''}</div></section>`;
}
/* First thing on the end screen: why this company ended, what you keep, and one tap into the next one. */
function nextRunHTML() {
  const pm = E.postMortem();
  if (!pm) return '';
  const F = ME && ME.founder,
    had = pm.lesson && F && (F.lessons || []).includes(pm.lesson.k),
    runs = (F && F.runs) || 0;
  const keep = [];
  if (S.flags?.angelMet === 'negotiated')
    keep.push(
      '<li>Start as a serial founder and your next angel counteroffer costs one percentage point less equity.</li>',
    );
  else if (S.flags?.angelMet === 'declined')
    keep.push('<li>Start as a serial founder and deliver your next first order without losing morale.</li>');
  else if (S.flags?.rivalMet === 'service')
    keep.push('<li>Start as a serial founder and your customer call routine reduces the next crisis workload.</li>');
  if (pm.lesson)
    keep.push(
      `<li><b>${had ? 'A lesson you already had' : 'A new lesson'}: ${esc(pm.lesson.n)}.</b> ${esc(pm.lesson.d)}</li>`,
    );
  if (F)
    keep.push(
      `<li><b>Your reputation:</b> level ${F.level} founder with ${F.rep} reputation. Your next company starts stronger.</li>`,
    );
  {
    let n = 0;
    try {
      n = (S.ppl || []).filter((x: any) => !x.gone).length;
    } catch (e) {}
    if (n) keep.push(`<li><b>Your people:</b> some of this team may join your next company in the same country.</li>`);
  }
  const why =
    pm.bad && pm.causes.length
      ? `<div class="nr-why"><h3>Why it ended</h3><ol>${pm.causes
          .slice(0, 3)
          .map((t: any) => `<li>${esc(t)}</li>`)
          .join(
            '',
          )}</ol>${pm.noReturn ? `<p class="muted small">Point of no return: ${esc(pm.noReturn)}, when cash fell under three months of losses and never recovered.</p>` : ''}${pm.costliest ? `<p class="muted small">Biggest single spend: ${esc(pm.costliest.t)} (${money(pm.costliest.amt)}) in ${esc(pm.costliest.m)}.</p>` : ''}</div>`
      : '';
  if (!why && !keep.length) return '';
  return `<section class="nextrun ${pm.bad ? 'bad' : ''}">${why}${keep.length ? `<div class="nr-keep"><h3>What you take with you</h3><ul>${keep.join('')}</ul></div>` : ''}
 </section>`;
}
/* One closed section of the end screen. It stays open across redraws (setHTML keeps data-lesson sections). */
const endFold = (title: string, sub: string, body: string) =>
  body
    ? `<details class="end-fold" data-lesson="end-${esc(title)}"><summary><b>${esc(title)}</b>${sub ? `<span>${esc(sub)}</span>` : ''}</summary>${body}</details>`
    : '';
function restartHTML() {
  const pm = E.postMortem();
  if (!pm) return '';
  const F = ME && ME.founder,
    had = pm.lesson && F && (F.lessons || []).includes(pm.lesson.k),
    eng = F && F.engine;
  const reach = pm.goal + (S.listed ? 1 : 0),
    best = Math.max(reach, (F && F.bestGoal) || 0);
  const rv = withFull(() => E.reviewInfo()),
    rp = withFull(() => E.reportInfo());
  return `<div class="end-more"><h2>Look back at this company</h2>
 ${endFold('Your decisions, reviewed', rv ? `${rv.accuracy}% accuracy` : '', reviewHTML(true))}
 ${endFold("Founder's report card", rp ? `Overall ${rp.overall}` : '', reportHTML(true))}
 ${endFold('Where the money went', 'Cash, month by month', trailHTML(false))}
 ${endFold('Your crew', 'Who will follow you', crewEndHTML())}
 ${endFold('Your founder DNA', 'Make a pledge for your next company', dnaHTML())}</div>
 <div class="ladder" aria-label="Funding stages reached">${STAGES.map((n, i) => `<span class="${i < reach ? 'hit' : ''} ${i < best && i >= reach ? 'best' : ''}">${n}</span>`).join('')}</div>
 <p class="muted ladder-note">This run: ${reach ? STAGES[reach - 1] : 'no round raised'}. Your best ever: ${best ? STAGES[best - 1] : 'none yet'}.${eng && eng.ended >= 20 ? ` Only ${Math.round((eng.listed / eng.ended) * 100)}% of ${fmt(eng.ended)} companies on Runway ever listed, and ${Math.round((eng.acquired / eng.ended) * 100)}% were acquired. Beat the engine.` : ' Most companies never make it to IPO. Beat the engine.'}</p>`;
}
/* People you collect: levels, abilities and who will follow you to your next company. */
const STARS = (l: any) => '★'.repeat(l) + '☆'.repeat(5 - l);
import { expansionConflict } from '../engine/partner-plan.ts';
import { unheard } from './heard.ts';
function partnerTermsHTML(p: any) {
  const a = p?.plan;
  if (!a || p.gone || S.cofLeft) return '';
  const review = esc(dstr(a.review));
  const note =
    a.stage === 'active'
      ? a.choice === 'focus'
        ? 'No new city campaigns until ' + review + '. Launch early and lose 20 trust.'
        : 'By ' +
          review +
          ' · Monthly sales ' +
          money(mrr()) +
          ' / ' +
          money(a.target) +
          ' · Morale ' +
          Math.round(S.morale) +
          ' / 50 or higher.'
      : a.stage === 'earned'
        ? 'Through ' +
          esc(dstr(a.until)) +
          ' · At 55+ trust, will cover one shift if ' +
          (E.energyInfo()?.two ? 'your energy' : 'morale') +
          ' drops to 25 or below.'
        : a.stage === 'expired'
          ? 'The year passed without using the extra shift.'
          : esc(a.line || '');
  return '<p class="crew-promise">' + note + '</p>';
}
function partnerWarning() {
  const p = S.ppl?.find((x: any) => x.role === 'cofounder');
  return expansionConflict(p) && !S.cofLeft
    ? '<div class="story warn"><b>Agreement with ' +
        esc(p.n) +
        '</b>' +
        partnerTermsHTML(p) +
        'The campaign counts even if it fails.</div>'
    : '';
}
function relationship(p: any) {
  const ref = teamReference(S);
  const reference =
    CC() === 'in' && ref && ref.id === p.id
      ? '<p class="crew-promise">Team investors · ' +
        (ref.points > 0 ? '+' : '') +
        ref.points +
        ' confidence until ' +
        esc(dstr(ref.at + 12)) +
        ' · “' +
        esc(ref.line) +
        '”</p>'
      : '';
  const status = p.pr
    ? `Promised ${p.pr.what} · due ${dstr(p.pr.due)}`
    : p.career?.stage === 'lead'
      ? p.career.mentored
        ? 'Trained a new hire · earned 2 XP'
        : 'Will mentor your next hire'
      : p.career?.stage === 'asked'
        ? 'Waiting for your answer in the inbox'
        : p.career?.stage === 'waiting'
          ? `You ${p.career.kept ? 'kept' : 'broke'} a promise in ${dstr(p.career.at)}`
          : '';
  const recent = (p.memory || []).slice().reverse();
  const ambition = (
    {
      ambitious: 'Wants to lead a launch',
      loyal: 'Wants to mentor new hires',
      perfectionist: 'Wants to own quality reviews',
      restless: 'Wants to try a new role',
      steady: 'Wants a predictable schedule',
    } as any
  )[p.tr];
  const bond = p.peer
    ? (p.peer.kind === 'allies' ? 'Works closely with ' : 'Competing for the lead with ') + p.peer.name
    : '';
  return `<div class="trust-track" aria-hidden="true"><i style="width:${p.trust}%"></i></div>
 ${partnerTermsHTML(p)}${reference}${ambition ? `<small>${esc(ambition)}</small>` : ''}
 ${bond ? `<p class="rw-bond ${p.peer.kind === 'allies' ? '' : 'rival'}">${esc(bond)}${p.peer.kind === 'rivals' ? '. Keep both at 65+ trust for reconciliation after three months.' : ''}</p>` : ''}
 ${status ? `<p class="crew-promise">${esc(status)}</p>` : ''}
 ${
   recent.length
     ? `<details data-lesson="mem-${esc(p.id)}"><summary>What ${esc(p.n)} remembers</summary>
 ${recent.map((e: any) => `<p>${esc(dstr(e.mi))} · You ${esc(e.m)}</p>`).join('')}</details>`
     : ''
 }`;
}
function peopleHTML() {
  let P: any[] = [];
  try {
    P = E.peopleInfo();
  } catch (e) {}
  const gone = S.gone || [];
  if (!P.length && !S.lastDefection && !gone.length) return '';
  /* the people who left stay on the page: name, role, when, after how long, and where they went */
  const goneHTML = gone.length
    ? `<div class="crew-gone"><b>Who left</b>${gone
        .slice()
        .reverse()
        .map(
          (g: any) =>
            `<span>${esc(g.n)}, ${esc(g.role)} · ${esc(dstr(g.mi))}, after ${esc(g.after)}${g.to ? ` · joined ${esc(g.to)}` : ''}</span>`,
        )
        .join('')}</div>`
    : '';
  return `<section class="trail crew"><b>Your people</b>${goneHTML}${S.lastDefection && !gone.length ? `<p class="crew-promise">${esc(S.lastDefection.n)} joined ${esc(S.lastDefection.rival)} in ${esc(dstr(S.lastDefection.mi))}${S.lastDefection.kept === false ? ' after a broken promise' : ''}.</p>` : ''}${handoverHTML()}<p class="muted">They grow with every month together, faster if they trust you. The ones who trust you most can follow you to your next company.</p><div class="crew-list">${P.map(
    (p: any) => {
      const trait = p.tr === 'cofounder' ? 'co-founder' : String(p.tr || ''),
        /* "Co-founder · co-founder" said the same thing twice */
        about = [
          p.roleName,
          trait.toLowerCase() === String(p.roleName).toLowerCase() ? '' : trait,
          `trust ${p.trust}`,
          p.from ? `was at ${p.from}` : '',
        ]
          .filter(Boolean)
          .join(' · '),
        /* what they want, who they work with, what they remember: one tap away, but open while a promise is due or they wait for an answer */
        rel = relationship(p);
      return `<div class="crew-card"><div class="crew-top"><b>${esc(p.n)}</b><span class="crew-lvl" title="Level ${p.lvl} of 5">${STARS(p.lvl)}</span></div><span class="muted crew-about">${esc(about)}</span>${p.bond ? `<span class="crew-bond">${esc(p.bond)}</span>` : ''}${p.next ? `<div class="crew-xp" title="Experience towards the next level" aria-label="Experience ${p.xp} of ${p.next}"><i style="width:${Math.round((p.xp / p.next) * 100)}%"></i></div>` : ''}${p.ab ? `<div class="crew-do"><p class="crew-ab"><b>${esc(p.ab.n)}</b> ${esc(p.ab.d)}</p><button class="btn sm ${p.ab.ok ? '' : 'alt'}" data-act="pplUse" data-v="${esc(p.id)}" ${p.ab.ok ? '' : 'disabled'}>${p.ab.wait ? `Ready in ${p.ab.wait} month${p.ab.wait === 1 ? '' : 's'}` : p.trust < 40 ? 'Needs more trust' : 'Use'}</button></div>` : ''}${rel ? `<details class="crew-more"${p.pr || p.career?.stage === 'asked' ? ' open' : ''}><summary>More about ${esc(String(p.n).split(' ')[0])}</summary>${rel}</details>` : ''}</div>`;
    },
  ).join('')}</div></section>`;
}
/* Founder skills: what the game has learned about you from how your decisions turn out. */
function skillsHTML() {
  let k = null;
  try {
    k = E.skillsInfo();
  } catch (e) {}
  if (!k) return '';
  const any = k.areas.some((a) => a.seen >= 3);
  return `<section class="trail skills"><b>Your founder skills</b><p class="muted">Learned from how your decisions turn out. ${k.weak ? `Your weakest area is <b>${esc(k.weakN)}</b>: the game gives you a bit more practice there.` : any ? 'No clear weak spot yet.' : 'Make a few more decisions and the picture fills in.'}</p>
 ${(() => {
   let st = null;
   try {
     st = E.storiesInfo();
   } catch (e) {}
   return st
     ? `<p class="muted">Stories you seem to enjoy: <b>${st.likes.map(esc).join(' and ')}</b>${st.skims.length ? `; you skim ${esc(st.skims[0])}` : ''}. The game sends a little more of what you read closely.</p>`
     : '';
 })()}
 <div class="sk-bars">${k.areas.map((a) => `<div class="sk-row ${a.k === k.weak ? 'weak' : a.k === k.strong ? 'strong' : ''}"><span class="sk-n" title="${esc(a.d)}">${esc(a.n)}</span><span class="sk-bar" aria-hidden="true"><i style="width:${a.v ?? 0}%;opacity:${a.seen >= 3 ? 1 : 0.35}"></i></span><span class="sk-l">${esc(a.label)}</span></div>`).join('')}</div></section>`;
}
function crewEndHTML() {
  let C: any = [];
  try {
    C = E.crewOf();
  } catch (e) {}
  if (!C.length) return '';
  return `<section class="trail crew"><b>Your crew</b><p class="muted">They trusted you, or grew with you. They join your founder's crew, and up to three will offer to join your next company, keeping their level.</p><ul>${C.map((c: any) => `<li><b>${esc(c.n)}</b> · ${esc(rn(c.role))} · ${STARS(c.lvl)}</li>`).join('')}</ul></section>`;
}
/* a risky choice's chance for this company right now, and the biggest reason it moved */
/* choices appear in a shuffled order, so the first button is not always the safe one; the order stays put while the card is open,
   and options that end or sell the company always come last */
/* a forecast in words: the exact percentage invites false precision */
const chanceWord = (p: number) => (p >= 50 ? 'likely' : p >= 30 ? 'quite possible' : p >= 15 ? 'possible' : 'unlikely');
function shuf(cs: any[], key: any) {
  const o: any[] = (cs || []).map((c: any, i: number) => [c, i]),
    end = o.filter(([c]: any) => c && (c.shut || c.sell || c.pe || c.retire || c.leader)),
    rest = o.filter((x: any) => !end.includes(x));
  let h = hsh('shuf' + key) >>> 0;
  for (let k = rest.length - 1; k > 0; k--) {
    h = (Math.imul(h, 1103515245) + 12345) >>> 0;
    const j = h % (k + 1);
    [rest[k], rest[j]] = [rest[j], rest[k]];
  }
  return rest.concat(end);
}
/* Costs and binding terms are visible. The effect breakdown belongs to the result. */
function commitment(c: any, m?: any) {
  let p;
  try {
    p = E.choicePreview(c, m);
  } catch {
    p = { spend: Math.max(0, -(c.fx?.cash || 0)) };
  }
  const cost = costLine(p, c.fx?.cash < 0 && -c.fx.cash > Math.max(0, S.cash));
  return contractTerms(c, p, cost, money);
}
/* what it takes from the bank and what that leaves */
function costLine(p: any, over = false): string {
  if (!(p?.spend > 0)) return '';
  const left =
    p.after == null || over
      ? ''
      : p.after < 0
        ? `${money(-p.after)} more than you have after bills`
        : `leaves ${money(p.after)}${p.months != null ? ` (${p.months} months)` : ''}`;
  return `${p.upTo ? 'Up to ' : ''}${money(p.spend)}${left ? ', ' + left : ''}`;
}
function gist(c: any, all?: any[]): string {
  const terms = commitment(c);
  return terms ? `<small class="pv-gist"><span>${esc(terms)}</span></small>` : '';
}
/* the Company page: how well the last answers fitted what mattered, and where morale and hype are heading (lib/engine/pulse.ts) */
function readingHTML() {
  const f = E.focusInfo(),
    p = E.pulseInfo(),
    en = E.energyInfo();
  if (!f || !p) return '';
  const pc = Math.round((E.formPace() - 1) * 100),
    to = (now: number, rest: number) => (Math.abs(rest - now) < 4 ? 'steady' : rest > now ? 'rising' : 'falling');
  return `<section class="reading"><h3>How well you read the company</h3>
   ${
     f.last.length
       ? `<div class="rd-form"><span class="rd-dots" aria-hidden="true">${f.last
           .slice()
           .reverse()
           .map((x: any) => `<i class="${x.s >= 0.35 ? 'hit' : x.s <= -0.35 ? 'miss' : ''}"></i>`)
           .join(
             '',
           )}</span><span>Your last ${f.last.length === 1 ? 'answer' : f.last.length + ' answers'}: <b>${esc(f.word)}</b>${pc ? `. The company grows ${Math.abs(pc)}% ${pc > 0 ? 'faster' : 'slower'} for it` : ''}.</span></div><p class="rd-was"><span>Last time it was about <b>${esc(E.focusName(f.last[0].k))}</b>, and your answer ${f.last[0].s > 0 ? 'worked on it' : 'went past it'}. It may be something else now.</span></p>`
       : '<p class="muted">One thing always matters most: cash, the team, support, room, your name or growth. Answers that work on it make the whole company faster. Answers that go past it slow it down.</p>'
   }
   ${
     en?.two
       ? En.twoBars(en, { rest: p.rest, why: p.why, page: E.moraleBook() }, esc)
       : `<p class="rd-line"><b>Morale ${Math.round(p.morale)}</b><span>${to(p.morale, p.rest)} towards ${Math.round(p.rest)}${p.why ? `: ${esc(p.why)}` : ''}</span></p>
   ${moralePage(E.moraleBook(), esc)}`
   }
   <p class="rd-line"><b>Hype ${Math.round(p.hype)}</b><span>your product has earned ${Math.round(p.earned)}${p.over > 8 ? '. The rest brings people who expect more, and they leave' : p.hype < p.earned - 15 ? '. You could be better known than this' : ''}</span></p>
  </section>`;
}
/* a decision in two parts: the story, and the options, all on screen at once (lib/client/decide-fit.ts) */
function decisionBrief() {
  const en = E.energyInfo(),
    list = [`Cash ${money(S.cash)}`, ...(en ? En.inLine(en) : [`Morale ${Math.round(S.morale)}/100`])];
  if (S.phase === 'hq') {
    const limit = cap();
    if (S.ap > 0) list.push(`Overdue ${money(S.ap)}`);
    else if (mom() != null) list.push(`Growth ${pctS(mom())}`);
    if (limit > 0) list.push(`Capacity ${Math.round((S.users * 100) / limit)}% used`);
  }
  return `<p class="muted decision-brief">${esc(list.join(' · '))}</p>`;
}
const decide = (key: any, story: string, pick: string) =>
  `<div class="decide" data-card="${esc(String(key))}"><div class="dc-story">${story}${decisionBrief()}<button type="button" class="dc-more">Read it all</button></div><div class="dc-pick">${pick}</div></div>`;
function choiceTag(c: any, m?: any, all?: any[]) {
  const terms = commitment(c, m);
  return terms ? `<small class="pv"><span>${esc(terms)}</span></small>` : '';
}
function dealTag(sh: any) {
  const d = E.dealOutlook(sh.id);
  return (
    '<small>' +
    (!sh.countered && !sh.govt ? 'Counter, and they can agree, refuse or walk away.<br>' : '') +
    'They check your books before they pay' +
    (d.leverage ? ' · ' + esc(d.leverage) : '') +
    '</small>'
  );
}
/* Key customers and what to build next: both come from the business type and how the company is doing. */
function accountsHTML() {
  return customersHere(E.accountsInfo(), { esc, money });
}
/* What the company is for, at the first headquarters (lib/engine/ambition.ts, aim-here.ts). */
function aimNow(): any {
  try {
    return (E as any).aimInfo();
  } catch {
    return null;
  }
}
function bigNow(): any {
  try {
    return (E as any).bigInfo();
  } catch {
    return null;
  }
}
const aimHome = (b: any) => b.t === 'hq' && b.lvl > 0 && cityOf(b.i) === (S.cities || [S.city])[0];
function aimAt(b: any) {
  return aimHome(b) ? bigHere(bigNow(), { esc, money }) + aimHere(aimNow(), { esc }) : '';
}
/* What this department works for first (priority-here.ts): in the academy and in marketing, and the finance people at
   the first headquarters. */
function prioAt(b: any) {
  if (!b.lvl) return '';
  const t = b.t === 'acad' || b.t === 'mkt' ? b.t : aimHome(b) ? 'fin' : '';
  try {
    return t ? priorityHere((E as any).prioInfo(t), { esc }) : '';
  } catch {
    return '';
  }
}
/* The customers who have a problem now, in the building where the calls to them are made (customers-here.ts). */
function troubleAt(b: any) {
  try {
    const here = S.b.filter((x: any) => x.lvl > 0 && cityOf(x.i) === cityOf(b.i));
    return fnHomeOf('call-customers', here, E.worksInfo()?.i)?.i === b.i
      ? troubleHere((E as any).customerTrouble(), { esc, money })
      : '';
  } catch {
    return '';
  }
}
/* The product roadmap: what your engineers are building, what each next product would change, and what shipped. */
function launchHTML(full?: any) {
  const L = E.launchInfo();
  if (!L) return '';
  const what = (x: any) =>
    [
      x.up ? `+${x.up}% customers` : '',
      x.vpu > 0 ? `each customer worth +${x.vpu}%` : x.vpu < 0 ? `each customer worth ${x.vpu}%` : '',
    ]
      .filter(Boolean)
      .join(', ') || 'Keeps customers happy';
  const lab =
    L.slots > 1
      ? `Your R&D lab builds two products at once, a quarter faster, with better odds.`
      : `Your ${L.eng || 0} engineer${L.eng === 1 ? '' : 's'} build one product at a time. More engineers build faster.`;
  const bld = L.building
    .map((b: any) => {
      const pct = Math.round(Math.min(1, (b.of - b.left) / b.of) * 100);
      return `<div class="rm-b"><div class="rm-h"><b>${esc(b.n)}</b><span class="muted">${b.left ? `ships in about ${b.left} month${b.left === 1 ? '' : 's'}` : 'ships next month'}</span></div><div class="ct-bar good"><i style="width:${pct}%"></i></div>${b.asker ? `<p class="good">${esc(b.asker)} asked for this</p>` : ''}</div>`;
    })
    .join('');
  const next = L.list
    .map(
      (x: any) =>
        `<div class="rm-n"><div class="rm-h"><b>${esc(x.n)}</b></div><p>${esc(what(x))}</p><p class="muted">${esc(money(x.cost))} · about ${x.months} month${x.months === 1 ? '' : 's'} to build${x.asker ? ` · <span class="good">${esc(x.asker)} asked for this</span>` : ''}</p>${L.free ? `<button class="btn sm" data-act="launchGo" data-v="${esc(x.id)}" ${S.cash < x.cost ? 'disabled' : ''}>Build it${S.cash < x.cost ? `<small>Need ${money(x.cost - S.cash)} more</small>` : ''}</button>` : ''}</div>`,
    )
    .join('');
  const done = L.done.length
    ? `<p class="muted">Shipped: ${L.done.map((d: any) => `${esc(d.n)} (${d.ok ? 'landed' : 'flopped'})`).join(', ')}</p>`
    : '';
  const flag =
    L.slots < 2 && E.hqL && E.hqL() >= 6
      ? `<p class="hire-tip">The Flagship HQ (HQ level 7) adds an R&D lab: two products at once, a quarter faster, with better odds. It opens after your Series B or a listing.</p>`
      : '';
  return `<section class="trail rm">${full ? '' : '<b>Product roadmap</b>'}<p class="muted">${lab} Whether a launch lands depends on product quality, your engineers, buzz and timing, and goes up when a customer asked for it.</p>
 ${bld ? `<h3>Building now</h3>${bld}` : ''}${L.list.length ? `<h3>${L.free ? 'What to build next' : 'Up next, when a slot frees up'}</h3>${next}` : '<p class="muted">You have built everything on the list.</p>'}${done}${flag}</section>`;
}
/* Founder Wrapped: the run as a short swipeable story about you, plus a share card. */
/* Keep the full story in Company. Major decisions get one line on their existing screen. */
function storyVoice(id: string) {
  const pages = S.storyPages || [];
  const index = pages.findIndex((p: any) => p.id === id),
    page = pages[index];
  if (!page) return '';
  const prev = pages
    .slice(0, index)
    .reverse()
    .find((p: any) => p.id === 'campus' || p.id === 'partner' || p.id.startsWith('stage-') || p.id === 'ipo');
  const compare = prev && (['campus', 'ipo', 'end'].includes(id) || id.startsWith('stage-'));
  const shift = compare
    ? `<small>Since ${esc(dstr(prev.mi))} · ${esc(U())} ${fmt(prev.users)} to ${fmt(page.users)} · Stake ${prev.own}% to ${page.own}%</small>`
    : '';
  return `<div class="rw-voice">${pagePortrait(page)}<div><b><!--nolt-->${esc(page.name)}<!--/nolt--></b><p>“${esc(page.line)}”</p>${shift}</div></div>`;
}
function pagePortrait(p: any) {
  const initials = String(p.name || '')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join('');
  return `<span class="rw-speaker" aria-hidden="true">${p.who === 'opsl' ? esc(initials) : faceSVG(p.who, 44, p.line)}</span>`;
}
function companyStory() {
  const pages = S.storyPages || [];
  if (!pages.length) return '';
  const next = S.phase === 'over' || S.listed ? null : E.milestoneInfo();
  const target = next
    ? `<div class="rw-next"><b>Next · ${esc(next.n)}</b>
  <span>${next.left > 0 ? money(next.left) + ' more monthly revenue' : next.n === 'Campus' ? 'Revenue target met' : next.d.startsWith('Revenue is there') ? esc(next.d) : 'Revenue target met · Review eligibility'}</span>
  <progress aria-label="Revenue progress" max="100" value="${next.left > 0 ? Math.min(next.pct, 99) : 100}"></progress></div>`
    : '';
  const rows = pages.map((p: any, i: number) => {
    const prev = pages[i - 1],
      delta = prev ? Math.round((p.own - prev.own) * 10) / 10 : 0;
    const own = delta ? ` · ${delta > 0 ? '+' : ''}${delta} pts` : '';
    return `<li>${pagePortrait(p)}<div><small>${esc(dstr(p.mi))} · <!--nolt-->${esc(p.name)}<!--/nolt--></small>
   <h3>${esc(p.title)}</h3><p>“${esc(p.line)}”</p>
   <div class="rw-stats"><span>Cash <b>${money(p.cash)}</b></span><span>Stake <b>${Math.round(p.own * 10) / 10}%${own}</b></span><span>${esc(U())} <b>${fmt(p.users)}</b></span></div></div></li>`;
  });
  return `<section class="rw-journey"><h2><!--nolt-->${esc(S.co)}<!--/nolt--> · The story so far</h2>${target}<ol>${rows.reverse().join('')}</ol></section>`;
}
function neighbourhoodHTML() {
  if (S.phase !== 'hq') return '';
  const p = projects(
    S.b.filter((b: any) => Math.floor(b.i / PLOT) === vci()),
    S.lev?.budget || 0,
  );
  const rows = [
    ['market', 'Street market', 'Fund marketing or build a Marketing Tower'],
    ['dispatch', 'Delivery bay', 'Upgrade your operations building or build a warehouse'],
    ['club', 'Recreation space', 'Build a café, gym or academy'],
  ];
  return `<details class="lesson"><summary>${esc(vcity())} · Neighbourhood</summary><p>Temporary spaces use open plots. Building on one always takes priority.</p>${rows.map(([id, label, how]) => `<p><b>${label}</b> · ${p.some((k) => k === id) ? 'Active where space allows' : how}</p>`).join('')}</details>`;
}
function storyLink() {
  const pages = S.storyPages;
  if (!pages?.length) return '';
  const p = pages[pages.length - 1];
  return `<button class="rw-story-link" data-act="wrstory">${pagePortrait(p)}<span><small>Company story · ${esc(dstr(p.mi))}</small><b>${esc(p.title)}</b></span><span>Read</span></button>`;
}
function wrappedHTML() {
  let w;
  try {
    w = withFull(() => E.wrappedInfo());
  } catch (e) {
    return '';
  }
  if (!w) return '';
  const sl = [];
  sl.push([
    'You, as a founder',
    `<b class="wr-big">${esc(w.co)}</b><p>${w.months} month${w.months === 1 ? '' : 's'} in ${esc(w.city || 'your city')}.${w.end ? ` ${esc(w.end)}.` : ''}</p>`,
  ]);
  sl.push(['Your founder type', `<b class="wr-big">${esc(w.type.n)}</b><p>${esc(w.type.d)}</p>`]);
  if (w.habits.length)
    sl.push([
      'How you play',
      w.habits.map((h: any) => `<p class="wr-h"><b>${esc(h.n)}</b><br>${esc(h.t)}.</p>`).join(''),
    ]);
  if (w.best)
    sl.push([
      'Your best move',
      `<span class="rvm m-${w.best.mark}">${w.best.mark === 'brilliant' ? '!! Brilliant' : '! Great'}</span><p class="wr-mid">${esc(w.best.t)}</p><p class="muted">Month ${w.best.mi + 1}</p>`,
    ]);
  if (w.worst)
    sl.push([
      'The one you would take back',
      `<span class="rvm m-${w.worst.mark}">${w.worst.mark === 'blunder' ? '?? Blunder' : '? Mistake'}</span><p class="wr-mid">${esc(w.worst.t)}</p><p class="muted">${esc(w.worst.why || '')}</p>`,
    ]);
  sl.push([
    'Your toughest month',
    w.tough
      ? `<b class="wr-big">Month ${w.tough.mi + 1}</b><p>${w.tough.cash < 0 ? `The bank account went ${money(-w.tough.cash)} into the red.${S.phase === 'over' && S.end === 'broke' ? '' : ' You survived it.'}` : `Cash fell to ${money(w.tough.cash)}, about ${w.tough.months} month${w.tough.months === 1 ? '' : 's'} of costs.${w.tough.months < 3 ? ' You were one bad week from the end.' : ''}`}</p>`
      : '<b class="wr-big">Never under a year</b><p>Your cash never fell under twelve months of costs. Rare.</p>',
  ]);
  sl.push([
    'The numbers',
    `<div class="wr-nums"><div><span>Best month</span><b>${money(w.peak)}</b></div><div><span>Customers</span><b>${fmt(w.users)}</b></div><div><span>You own</span><b>${w.own}%</b></div>${w.accuracy != null ? `<div><span>Accuracy</span><b>${w.accuracy}%</b></div>` : ''}</div>`,
  ]);
  return `<section class="wrapped" aria-label="Founder Wrapped"><div class="wr-head"><b>Founder Wrapped</b><span class="muted">Swipe through your run</span></div>
 <div class="wr-deck">${sl.map(([h, b], i) => `<article class="wr-slide wr-c${i % 5}"><p class="wr-k">${i + 1} of ${sl.length}: ${esc(h)}</p>${b}</article>`).join('')}</div>
 <div class="row wr-nav"><button class="btn alt sm" data-act="wrprev" aria-label="Previous slide">‹</button><button class="btn alt sm" data-act="wrnext" aria-label="Next slide">›</button><button class="btn" data-act="wrshare">Share my Wrapped</button></div></section>`;
}
async function wrappedCard() {
  try {
    const w = withFull(() => E.wrappedInfo());
    if (!w) return;
    const W = 1080,
      Hh = 1350,
      cv = document.createElement('canvas');
    cv.width = W;
    cv.height = Hh;
    const g: any = cv.getContext('2d');
    const gr = g.createLinearGradient(0, 0, W, Hh);
    gr.addColorStop(0, '#2a1b5e');
    gr.addColorStop(0.55, '#7a2f6b');
    gr.addColorStop(1, '#e0663b');
    g.fillStyle = gr;
    g.fillRect(0, 0, W, Hh);
    const T = (t: any, x: any, y: any, f: any, c = '#fff') => {
        g.fillStyle = c;
        g.font = f;
        g.fillText(t, x, y);
      },
      wrap = (t: any, x: any, y: any, mw: any, f: any, lh: any, c?: any) => {
        g.font = f;
        g.fillStyle = c || '#fff';
        let line = '',
          yy = y;
        for (const wd of String(t).split(' ')) {
          const tt = line ? line + ' ' + wd : wd;
          if (g.measureText(tt).width > mw && line) {
            g.fillText(line, x, yy);
            line = wd;
            yy += lh;
          } else line = tt;
        }
        if (line) g.fillText(line, x, yy);
        return yy + lh;
      };
    T('RUNWAY · FOUNDER WRAPPED', 70, 110, 'bold 34px system-ui,sans-serif', 'rgba(255,255,255,.8)');
    T(w.co.length > 18 ? w.co.slice(0, 17) + '…' : w.co, 70, 220, "84px 'Barlow Condensed',Impact,sans-serif");
    T(`${w.months} months${w.end ? ' · ' + w.end : ''}`, 70, 280, '36px system-ui,sans-serif', 'rgba(255,255,255,.85)');
    T('I am', 70, 400, '40px system-ui,sans-serif', 'rgba(255,255,255,.8)');
    let y = wrap(w.type.n, 70, 480, 940, "96px 'Barlow Condensed',Impact,sans-serif", 92);
    y = wrap(w.type.d, 70, y + 10, 940, '38px system-ui,sans-serif', 50, 'rgba(255,255,255,.9)');
    if (w.best) {
      T('Best move', 70, y + 50, 'bold 30px system-ui,sans-serif', '#7ff0d0');
      y = wrap(w.best.t, 70, y + 96, 940, '36px system-ui,sans-serif', 46);
    }
    if (w.worst) {
      T('Would take back', 70, y + 40, 'bold 30px system-ui,sans-serif', '#ffb4a8');
      y = wrap(w.worst.t, 70, y + 86, 940, '36px system-ui,sans-serif', 46);
    }
    const nums = [
      ['Best month', money(w.peak)],
      ['Customers', fmt(w.users)],
      [w.accuracy != null ? 'Accuracy' : 'You own', w.accuracy != null ? w.accuracy + '%' : w.own + '%'],
    ];
    nums.forEach((n, i) => {
      const x = 70 + i * 320,
        yy = Hh - 300;
      g.fillStyle = 'rgba(255,255,255,.12)';
      g.beginPath();
      g.roundRect(x, yy, 290, 140, 20);
      g.fill();
      T(n[0], x + 24, yy + 50, '28px system-ui,sans-serif', 'rgba(255,255,255,.8)');
      T(n[1], x + 24, yy + 112, "52px 'Barlow Condensed',Impact,sans-serif");
    });
    const lg = ((LGS && LGS.leagues) || [])[0],
      inv = lg ? `${location.origin}/join/${lg.code}` : location.origin;
    T(
      `What kind of founder are you? ${inv.replace(/^https?:\/\//, '')}`,
      70,
      Hh - 70,
      '34px system-ui,sans-serif',
      'rgba(255,255,255,.9)',
    );
    const blob = await new Promise<any>((r) => cv.toBlob(r, 'image/png')),
      f = new File([blob], 'my-founder-wrapped.png', { type: 'image/png' });
    showShare(
      blob,
      f,
      'Your Founder Wrapped',
      'My Founder Wrapped on Runway',
      `I'm "${w.type.n}" on Runway${w.accuracy != null ? `, ${w.accuracy}% decision accuracy` : ''}. What kind of founder are you? ${inv}`,
    );
  } catch (e) {
    toast('Could not make the card');
  }
}
/* Company review: key decisions marked like moves in a chess review, with the better option when there was one. */
const RVM: any = {
  brilliant: ['!!', 'Brilliant'],
  great: ['!', 'Great'],
  good: ['', 'Good'],
  inaccuracy: ['?!', 'Inaccuracy'],
  mistake: ['?', 'Mistake'],
  blunder: ['??', 'Blunder'],
};
function reviewHTML(end: any) {
  const r = withFull(() => E.reviewInfo());
  if (!r) return '';
  const c = r.counts;
  const chip = (k: any) =>
    c[k]
      ? `<span class="rvm m-${k}">${RVM[k][0] ? RVM[k][0] + ' ' : ''}${c[k]} ${RVM[k][1].toLowerCase()}${c[k] === 1 || k === 'good' ? '' : 's'}</span>`
      : '';
  return `<section class="trail review"><b>Company review${end ? '' : ': so far'} <span class="rvacc">${r.accuracy}% accuracy</span></b><p class="muted">${esc(r.verdict)}</p>
 <p class="rvchips">${['brilliant', 'great', 'mistake', 'blunder'].map(chip).join('')}</p>
 ${r.key.length ? `<ol class="rvlist">${r.key.map((k: any) => `<li class="m-${k.mark}"><span class="rvm m-${k.mark}">${RVM[k.mark][0]} ${RVM[k.mark][1]}</span> <span class="muted">Month ${k.mi + 1}</span><p><b>${esc(k.t)}</b></p><p class="why">${esc(k.why)}</p></li>`).join('')}</ol>` : ''}
 <p class="muted small">${esc(r.note)}</p></section>`;
}
/* The founder's report card: grades by area, what you did, what experienced founders do, and real first steps. */
function reportHTML(end: any) {
  const r = withFull(() => E.reportInfo());
  if (!r) return '';
  return `<section class="trail report"><b>Founder's report card${end ? '' : ': so far'} <span class="rgrade g${r.overall}">${r.overall}</span></b><p class="muted">How your decisions compare with what experienced founders usually do. ${esc(r.focus)}</p>
 ${r.areas.map((a: any) => `<div class="rc"><p><span class="rgrade g${a.g}">${a.g}</span> <b>${esc(a.n)}</b></p><p>${esc(a.did)}</p><p class="why">What experienced founders do: ${esc(a.pro)}</p></div>`).join('')}
 ${end && r.steps.length ? `<p><b>If you start a company for real</b></p><p class="muted">These are the real first steps where you are, the same ones you went through in the game.</p><ol>${r.steps.map((x: any) => `<li><b>${esc(x.n)}</b>${x.real ? `: ${esc(x.real)}` : ''}</li>`).join('')}</ol>${r.firstHires.length ? `<p class="muted">First hires that usually matter most in this kind of business: ${esc(r.firstHires.join(', '))}.</p>` : ''}` : ''}</section>`;
}
/* What happened: cash month by month with every decision the founder made on it, and the turning points. */
function trailHTML(full: any) {
  const ti = withFull(() => E.trailInfo());
  if (!ti || ti.series.length < 2)
    return full
      ? '<p class="muted">Play a few months and your story shows up here: cash over time, with every decision you made on it.</p>'
      : '';
  const W = 600,
    H = 170,
    P = 8,
    sr = ti.series,
    mi0 = sr[0].mi,
    mi1 = Math.max(sr[sr.length - 1].mi, mi0 + 1),
    vals = sr.map((x: any) => x.cash),
    lo = Math.min(0, ...vals),
    hi = Math.max(1, ...vals);
  const X = (m: any) => P + ((m - mi0) / (mi1 - mi0)) * (W - 2 * P),
    Y = (v: any) => H - P - ((v - lo) / (hi - lo || 1)) * (H - 2 * P);
  const cashAt = (m: any) => {
    let c = sr[0].cash;
    for (const x of sr) {
      if (x.mi <= m) c = x.cash;
      else break;
    }
    return c;
  };
  const pts = sr.map((x: any) => `${X(x.mi).toFixed(1)},${Y(x.cash).toFixed(1)}`).join(' ');
  const ref = Math.max(1, ...ti.trail.map((t: any) => Math.abs(t.dc)));
  const dots = ti.trail
    .filter((t: any) => t.mi >= mi0 && (t.dc || t.du || t.dm))
    .map((t: any) => {
      const r = 2 + Math.min(5, (Math.abs(t.dc) / ref) * 5),
        cl = t.dc < 0 ? 'var(--dn)' : t.dc > 0 ? 'var(--up)' : 'var(--mut)';
      return `<circle cx="${X(t.mi).toFixed(1)}" cy="${Y(cashAt(t.mi)).toFixed(1)}" r="${r.toFixed(1)}" fill="${cl}" opacity=".8"><title>${esc(t.t)} (${t.dc >= 0 ? '+' : '−'}${esc(money(Math.abs(t.dc)))})</title></circle>`;
    })
    .join('');
  const zero =
    lo < 0
      ? `<line x1="${P}" x2="${W - P}" y1="${Y(0).toFixed(1)}" y2="${Y(0).toFixed(1)}" stroke="var(--dn)" stroke-dasharray="4 4" stroke-width="1"/>`
      : '';
  const row = (t: any) =>
    `<li><span class="muted">${esc(E.monthLabel(t.mi))}</span> ${esc(t.t)} <b class="${t.dc < 0 ? 'bad' : 'good'}">${t.dc >= 0 ? '+' : '−'}${esc(money(Math.abs(t.dc)))}</b></li>`;
  return `<section class="trail"><b>What happened</b><p class="muted">Your cash, month by month. Each dot is a decision you made: red cost money, green brought it in, bigger means more.</p>
 <svg viewBox="0 0 ${W} ${H}" class="trail-chart" role="img" aria-label="Cash over time with your decisions"><polyline points="${pts}" fill="none" stroke="var(--acc)" stroke-width="2"/>${zero}${dots}</svg>
 <p class="muted">${ti.counts.decisions} decisions: ${ti.counts.events} answers to events and messages, ${ti.counts.hires} hires, ${ti.counts.builds} buildings and upgrades.</p>
 ${ti.worst.length ? `<p><b class="bad">What cost the most</b></p><ul>${ti.worst.map(row).join('')}</ul>` : ''}${ti.best.length ? `<p><b class="good">What brought money in</b></p><ul>${ti.best.map(row).join('')}</ul>` : ''}
 ${
   full
     ? `<details><summary>Every decision, and what the other choices would have done (latest first)</summary><ul class="trail-list">${ti.trail
         .slice()
         .reverse()
         .slice(0, 60)
         .map((t: any) =>
           row(t).replace(
             /<\/li>$/,
             t.alt && t.alt.length
               ? `<br><span class="muted">Other options: ${t.alt.map((a: any) => `${esc(a.l)} (${esc(a.e)})`).join('; ')}</span></li>`
               : '</li>',
           ),
         )
         .join('')}</ul></details>`
     : ''
 }</section>`;
}
/* Operations: the number your ops lead would watch, what is stretching you, and today's problem. */
/* The company, department by department: who runs it, how it is doing, and the one thing that would help. */
/* which of a department's buildings you have: "Chai Corner ×2, Wellness Hub", or what is missing */
function builtLine(types: string[]) {
  const have = types
    .map((t) => [bname(t), S.b.filter((b: any) => b.t === t).length] as [string, number])
    .filter((x) => x[1] > 0);
  return have.length
    ? `Buildings: ${have.map(([n, k]) => (k > 1 ? `${n} ×${k}` : n)).join(', ')}`
    : `Not built yet: ${types.map((t) => bname(t)).join(', ')}`;
}
/* On a phone the Company tab is the one door to the company: how it is doing first, the departments beside it. The first page
   is the panel that stands at the side of a wide screen (it used to hide behind a strip called "Overview"). */
let COTAB: 'now' | 'depts' = 'now';
/* which page of the Company sheet is open (lib/client/company-pages.ts) */
let COPAGE = 'depts';
let BIDKEY = '',
  PRICEAT = 1;
/* the sheet's tabs. On a phone "Overview" (how it is going, the panel a wide screen keeps at its side) comes first. */
function coTabs(pages: Page[], on: string, phone: boolean, weak = 0) {
  const tab = (act: string, k: string, label: string, n = 0) =>
    `<button role="tab" data-act="${act}" data-v="${k}" aria-selected="${on === k}">${label}${n ? `<span class="bn">${n}</span>` : ''}</button>`;
  return `<div class="co-tabs co-pages" role="tablist" aria-label="Your company" style="--n:${pages.length + (phone ? 1 : 0)}">${phone ? tab('coTab', 'now', 'Overview') : ''}${pages.map((x) => tab('coPage', x.k, phone ? x.short : x.label, x.k === 'depts' ? weak : 0)).join('')}</div>`;
}
function companyHTML() {
  const phone = PHONE() && !!$('#side')?.innerHTML;
  if (!phone || COTAB === 'depts') return deptsHTML(phone);
  const co = companyPages();
  return `<h2>${esc(S.co)}</h2>${co.pages.length ? coTabs(co.pages, 'now', true, co.weak) : ''}<div class="co-now">${$('#side').innerHTML.replace(/ id="[^"]*"/g, '')}</div>`;
}
/* every section of the Company sheet, built and sorted into its pages; `weak` is how many departments need you */
function companyPages(): { pages: Page[]; weak: number } {
  const di = E.deptInfo();
  if (!di) return { pages: [], weak: 0 };
  const col = (h: any) => (h >= 70 ? 'good' : h >= 45 ? 'mid' : 'bad'),
    lab = (h: any) => (h >= 70 ? 'Healthy' : h >= 45 ? 'Watch' : 'Needs you');
  const fixL = (d: any) => {
    const f = d.fix;
    if (!f || (!di.hq && f[0] !== 'open')) return '';
    /* the figures say what is wrong; what to do about it is not on the button */
    if (f[0] === 'hire') return '<button class="btn sm alt" data-act="team">Open hiring</button>';
    if (f[0] === 'build')
      return `<button class="btn sm alt" data-act="bldList" data-v="${f[1]}">Open buildings</button>`;
    if (f[1] === 'roadmap') return '';
    return `<button class="btn sm alt" data-act="deptFix" data-v="open:${f[1]}">Open ${{ fin: 'Finances', ops: 'Operations', playbook: 'Playbook', team: 'Team', roadmap: 'Product roadmap' }[f[1] as 'fin'] || ''}</button>`;
  };
  const br = E.brainInfo();
  const brain =
    br && (br.pressures.length || br.strengths.length)
      ? `<section class="brainr"><b>What an investor would see</b>${br.pressures.length ? `<ul>${br.pressures.map((p) => `<li><span class="bad">Under strain:</span> ${esc(p.why)}${p.next ? `. Expect ${esc(p.next)} if nothing changes.` : '.'}</li>`).join('')}</ul>` : ''}${br.strengths.length ? `<ul>${br.strengths.map((x) => `<li><span class="good">Going well:</span> ${esc(x.why)}.</li>`).join('')}</ul>` : ''}</section>`
      : '';
  /* attention first: a department that needs you is a full card with its one action; one that is running well is a
     single line that opens to the same detail. Eight equal cards made the healthy ones as loud as the ones in trouble. */
  const led = (d: any) =>
      `<p class="muted dt">${di.hq ? `${d.head ? `Led by ${esc(d.head)}` : 'No one leads this yet: you cover it'}${d.team ? ` · ${d.team} ${d.team === 1 ? 'person' : 'people'}` : ''}` : 'You'}</p>${di.hq && d.blds.length ? `<p class="muted dt">${esc(builtLine(d.blds))}</p>` : ''}`,
    card = (d: any) =>
      `<section class="dept ${col(d.h)}"><header><b title="${esc(d.what)}">${esc(d.n)}</b><span class="dh">${lab(d.h)}</span></header>
  <div class="dm"><span>${esc(d.metric)}</span><b>${esc(String(d.value))}</b></div><div class="meter"><i style="width:${d.h}%"></i></div>
  <p class="dn">${esc(d.note)}</p>
  ${led(d)}
  ${fixL(d)}</section>`,
    line = (d: any) =>
      `<details class="dept-line"><summary><b>${esc(d.n)}</b><span>${esc(d.metric)}</span><strong>${esc(String(d.value))}</strong></summary><div class="dept ${col(d.h)}"><p class="dn">${esc(d.note)}</p>${led(d)}${fixL(d)}</div></details>`,
    needs = di.list.filter((d: any) => d.h < 70),
    well = di.list.filter((d: any) => d.h >= 70);
  const deptsBlock = `<p class="muted dept-intro">${di.hq ? 'Every department, who runs it, and what it needs from you.' : S.flags && S.flags.priya === 'cofounder' ? 'Right now you and your co-founder are every department. As the company grows, you will hire people to run each one.' : 'Right now you are every department. As the company grows, you will hire people to run each one.'}</p>${needs.length ? `<h3 class="co-h">${well.length ? 'Needs your attention' : 'Departments'}</h3><div class="depts">${needs.map(card).join('')}</div>` : ''}${well.length ? `<h3 class="co-h">Running well</h3><div class="dept-lines">${well.map(line).join('')}</div>` : ''}`;
  /* long sections that are read now and then start closed, so a page opens on what is acted on */
  const folded = (title: string, html: string) =>
    html ? `<details class="co-fold"><summary>${title}</summary>${html}</details>` : '';
  return {
    weak: di.list.filter((d: any) => d.h < 45).length,
    pages: pagesOf([
      { k: 'depts', html: deptsBlock },
      { k: 'investor', html: brain },
      { k: 'customers', html: accountsHTML() },
      { k: 'table', html: leadershipTable(E.tableInfo(), { esc, money, armed }, minderSwitch) },
      { k: 'people', html: peopleHTML() },
      { k: 'skills', html: skillsHTML() },
      { k: 'habits', html: folded('How the game reads you', habitsHTML()) },
      { k: 'trail', html: trailHTML(true) },
      { k: 'review', html: folded('Every decision, reviewed', reviewHTML(false)) },
      { k: 'report', html: folded('Report card, area by area', reportHTML(false)) },
    ]),
  };
}
function deptsHTML(phone = false) {
  const co = companyPages(),
    page = pick(co.pages, COPAGE);
  if (!page) return '<h2>Your company</h2><button class="btn alt" data-act="close">Close</button>';
  /* the company's story and its neighbourhood belong with its record; before there is a record, with the first page */
  const withStory = page.k === 'record' || (page === co.pages[0] && !co.pages.some((x) => x.k === 'record'));
  return `<h2>Your company</h2>${coTabs(co.pages, page.k, phone, co.weak)}<div class="co-page" data-page="${page.k}">${withStory ? `${storyLink()}${S.storyPages?.length ? '' : '<button class="btn alt" data-act="wrstory">Your story so far</button>'}` : ''}${page.sections.map((x) => `<div class="co-sec" data-sec="${x.k}">${x.html}</div>`).join('')}${withStory ? neighbourhoodHTML() : ''}</div><div class="row"><button class="btn alt" data-act="close">Close</button></div>`;
}
function yearHTML() {
  const q = E.yearInfo(),
    y = S.founderYear;
  if (!q) return '<h2>Founder year</h2><p>Open your HQ to start a challenge.</p>';
  const button = (id: string, label: string, v = 0) =>
    `<button class="btn alt" style="min-height:46px;height:auto;white-space:normal;margin:4px 0;width:100%" data-act="yearPick" data-v="${id}|${S.mi}|${v}|${v * q.unit}|${!y || y.done ? 'start' : 'move'}|${id === 'promise' ? esc(q.invitation?.pid) : ''}">${esc(label)}</button>`;
  let h = `<h2>${esc(y?.name || 'Founder year')}</h2><p class="muted">${esc(S.city)} · ${y ? (y.done ? 'Final results' : 'Month ' + (q.age + 1) + ' of 12') : 'One move per month · optional'}</p>`;
  if (y) {
    h += `<p>${esc(y.last)}</p>`;
    for (const [name, n, t] of y.results || q.goals) {
      const val = (x: number) => (name === 'Revenue' ? money(x) : String(x));
      h += `<div style="margin:12px 0">${name} · <b>${val(n)} / ${val(t)}</b><progress style="width:100%;accent-color:#ffbc58;display:block" value="${Math.max(0, n)}" max="${t}"></progress></div>`;
    }
  }
  if (y && !y.done) {
    const invite = q.invitation,
      deal = y.deal;
    if (q.lead) h += `<p class="muted">Lead · ${esc(q.lead)} · ${q.trust} trust</p>`;
    if (invite || deal) {
      const d = deal || invite;
      const move = (
        { home: 'Keep dinner plans', rush: 'Work the weekend', coach: 'Coach your lead' } as Record<string, string>
      )[d.move];
      h += `<section style="border-left:3px solid #ffbb55;padding:8px 14px;background:#15253a;border-radius:8px;margin:12px 0;overflow-wrap:anywhere">
    <b>${esc(d.name)} · ${esc(d.trait)}</b><p>“${esc(d.line)}”</p>
    <p>${move} · ${d.count || 0}/${d.need} by the end of month 6</p>
    ${d.result ? '<b>Promise · ' + esc(d.result) + '</b>' : '<p class="muted">Keep your word for +10 trust and +8 XP. Breaking it costs 12 trust.</p>'}
    ${invite ? button('promise', 'Give your word · free action') : ''}</section>`;
    }
  }
  if (y?.journal?.length) {
    h +=
      '<details><summary style="padding:12px 0">This year’s decisions</summary>' +
      y.journal
        .slice()
        .reverse()
        .map((e: any) => `<p>Month ${e.month} · ${esc(e.line)}</p>`)
        .join('') +
      '</details>';
  }
  if (S.founderHistory) {
    const past = S.founderHistory;
    h += `<details><summary style="padding:12px 0">Past years · ${past.wins}/${past.years} won</summary>${past.records.map((r: any) => `<p>${esc(r.name)} · ${esc(r.city)} · ${r.success ? 'Won' : 'Missed'}${r.promise ? ' · Promise ' + esc(r.promise) : ''}</p>`).join('')}</details>`;
  }
  if (!y || y.done) {
    h +=
      '<h3>Pick a challenge</h3><p>Local showcases open in months 4 and 9. Miss a booking and a rival takes 4 hype. In month 7 your lead may hear from a rival.</p>';
    for (const track of q.tracks)
      if (!y?.success || y.id !== track.id) h += button(track.id, track.name + ' · ' + track.goal);
  } else if (y.used === S.mi) h += '<p>Next move opens next month.</p>';
  else {
    if (q.pitch) {
      h += `<h3>${esc(q.place)} · local showcase</h3><p>Bid against ${esc(q.rival)} for a name in the city and three months of visitors. Your lead’s trust lowers the asking price. ${y.offer ? 'Final offer.' : 'One counteroffer allowed.'} Only accepted bids cost cash.</p>`;
      for (let i = (y.offer || 0) + 1; i <= 3; i++) h += button('bid', 'Guarantee ' + money(q.unit * i), i);
    }
    h += '<h3>Where will you spend your time?</h3>';
    for (const a of q.actions) h += button(a.id, a.label + ' · ' + a.effect);
  }
  return h + '<button class="btn alt" data-act="bldList">Buildings</button>';
}
/* who decides the month's plan when the founder does not: the leadership table, which has a page of its own */
function operatingMandate() {
  const on = E.mandateInfo().filter((m: any) => m.active && m.votes),
    note = on.map((m: any) => m.note).find(Boolean);
  return `<div class="rw-mandate"><strong>${on.length ? on.map((m: any) => esc(m.name || '?') + ' · ' + m.title).join(', ') + ' choose this plan together' : 'You choose this plan yourself'}</strong>${note ? `<p>${esc(note)}</p>` : ''}<button class="btn alt sm" data-act="depts" data-v="people">Your leadership team</button></div>`;
}
/* the acting COO of a quick-commerce company can be left to mind the dark store (operations.ts, storeMind) */
function minderSwitch(key: string) {
  const m: any = key === 'coo' && E.mandateInfo().find((x: any) => x.key === 'coo');
  return m && m.active && m.canMind
    ? `<button class="btn alt sm" data-act="storeMinder" data-v="${m.minds ? 0 : 1}" aria-pressed="${m.minds ? 'true' : 'false'}">${m.minds ? `Stop ${esc(m.name || 'them')} buying stock mid-month` : `Let ${esc(m.name || 'them')} buy stock when the shelves run low`}</button><p class="muted">${m.minds ? 'They look once a month, when the store’s sign goes up, and buy only if they judge it pays, within the cash reserve.' : 'The dark store is yours to watch during the month.'}</p>`
    : '';
}
function industryHTML() {
  const district = LM?.district || 0;
  const data = E.industryInfo(district);
  if (!data) return '';
  const outcome = (v: any, fee: number) => {
    const net = v.sales - fee;
    return `<p style="margin:6px 0">${esc(v.summary)}</p><small class="muted">${net < 0 ? '−' : '+'}${money(Math.abs(net))} after fee · ${v.users > 0 ? '+' : ''}${fmt(v.users)} customers</small>`;
  };
  const last = data.last;
  const body = data.active
    ? `<div class="hire-tip"><b>${esc(data.active.order.label)} · ${esc(data.active.order.district?.name || 'Citywide')} · Booked</b>
   <p>Paid ${money(data.active.order.fee)}. Forecast for month-end</p>
   ${outcome(data.active.result, data.active.order.fee)}</div>${storeLive(E.storeInfo(), { esc, money, fmt }, S.mi, storeMinderNow())}`
    : data.options
        .map(
          (
            p,
          ) => `<section style="border:1px solid #8196b644;background:#8196b609;border-radius:14px;padding:14px;margin:10px 0">
   <b>${esc(p.label)}</b>
   <button style="width:100%;min-height:44px;margin-top:12px" class="btn alt" data-act="operate" data-v="${p.id}|${p.month}|${p.fee}|${district}" ${p.lock || S.cash < p.fee ? 'disabled' : ''}>
   ${esc(p.lock || (p.fee ? 'Commit · ' + money(p.fee) : 'Commit at no cost'))}</button></section>`,
        )
        .join('');
  return `<section style="margin:18px 0"><h3>${esc(data.title)}</h3>
  <b style="color:#ffca72">${esc(data.metric)} · ${fmt(data.opening.carry)} ${esc(data.unit)}</b>
  ${decisionBrief()}
  ${data.local ? `<aside class="rw-weather"><b>${esc(data.local.city)} · ${esc(data.local.title)}</b></aside>` : ''}
  ${
    data.active
      ? ''
      : `<fieldset class="rw-district"><legend>Target audience this month</legend>
   ${data.districts.map((d) => `<button class="btn alt sm" data-act="marketFocus" data-v="${d.k}" aria-pressed="${d.k === district}">${esc(d.name)}</button>`).join('')}
   <p aria-live="polite">${data.districts[district].repeated ? 'You targeted this group last month.' : ''}</p></fieldset>`
  }
  ${operatingMandate()}
  ${data.active?.result.lesson || (!data.active && last?.lesson) ? `<p class="hire-tip"><b>${data.active ? 'Forecast' : 'Last result'}</b> · ${esc(data.active?.result.lesson || last.lesson)}</p>` : ''}
  ${last ? `<details class="fold"><summary>Last result · ${esc(last.label)}</summary>${outcome(last, last.fee)}</details>` : ''}
  ${data.active ? '' : '<p>Choose up to one plan this month. Pay once now. Forecasts change with your team and capacity until month-end.</p>'}
  ${body}
  <div class="row"><button class="btn alt sm" data-act="bldList">Buildings</button><button class="btn alt sm" data-act="team">Hire team</button></div>
 </section>`;
}

function opsHTML() {
  const o = E.opsInfo();
  if (!o)
    return '<h2>Operations</h2><p class="muted">Operations opens on your campus.</p><button class="btn alt" data-act="close">Close</button>';
  const hc = o.health >= 75 ? 'good' : o.health >= 55 ? '' : 'red',
    msg = (m: any) => {
      const left = m.exp != null ? m.exp - (S.mi || 0) : null;
      return `<div class="msg ${m.res ? '' : 'open'}"><div class="msg-h"><b>${esc(m.title)}</b><span class="muted">${esc(dstr(m.mi))}</span></div><p>${esc(m.text || '')}</p>${
        !m.res
          ? `${decisionBrief()}<div class="choices">${shuf(m.c, m.id)
              .filter(([c]: any) => validRivalChoice(S, c))
              .map(
                ([c, i]: any) =>
                  `<button class="btn alt sm" data-act="msg" data-v="${m.id}|${i}"><span>${esc(E.choiceLabel(c, m))}</span>${choiceTag(c, m)}</button>`,
              )
              .join(
                '',
              )}</div><p class="muted msg-exp">${left != null && left <= 0 ? 'Needs a decision this month' : 'Needs a decision soon'}. If nobody decides: "${esc(m.c[m.c.length - 1].l)}".</p>`
          : `<p class="msg-res">${m.pick ? `<b>${/^Your ops lead/.test(m.res) ? 'Handled' : 'You chose'}:</b> ${esc(m.pick)}. ` : ''}${esc(m.res)}</p>`
      }</div>`;
    };
  return `<h2>Operations</h2>${servicePanel()}<div class="stat2"><div><span class="muted">Health</span><b class="${hc}">${o.health} / 100</b></div><div><span class="muted">${esc(o.metric)}</span><b>${esc(o.value)}</b><small class="muted">Good is ${esc(o.good)}</small></div><div><span class="muted">Capacity used</span><b class="${o.load > 85 ? 'red' : ''}">${o.load}%</b></div><div><span class="muted">Work per person</span><b class="${o.stretch > 1.2 ? 'red' : ''}">${o.stretch}×</b></div></div>
  <p class="muted">${o.churnCost > 0 ? `<b class="red">Weak operations are costing you customers: about ${o.churnCost}% more leave each month.</b> ` : ''}${o.season ? `${esc(o.season)} is adding demand this month. ` : ''}${o.debt > 0 ? `Unsolved problems are dragging health down by ${o.debt} points. ` : ''}${o.lead ? `Your ops lead handles small problems and brings you the big ones.` : `You have no ops lead, so every problem comes to you. <button class="linkbtn" data-act="team">Hire one</button>.`}</p>
  ${industryHTML()}
  ${o.open.length ? `<h3>Today</h3>${o.open.map(msg).join('')}` : '<p class="muted">No open operations issues.</p>'}
  ${o.recent.length ? `<h3>Recently</h3>${o.recent.map(msg).join('')}` : ''}<div class="row"><button class="btn alt" data-act="close">Close</button></div>`;
}
/* ---------- inbox, city teams and desks ---------- */
/* Inbox: messages from your people, the market and your past decisions. Answer now, or let them expire. */
/* the number on the Inbox button is the number of answers it wants: news you have not read is not a task */
const inboxUnread = () =>
  (S.inbox || []).filter((m: any) => m.c && !m.res && m.ans == null).length +
  ((OFFERS && OFFERS.incoming) || []).length;
/* desks by city, and work buildings waiting for their first person */
const CITYR = ['rep', 'sup', 'ops', 'mkt'];
const lcN = (n: any) =>
  String(n)
    .split(' ')
    .map((w) => (/^[A-Z]{2,}s?$/.test(w) ? w : w.toLowerCase()))
    .join(' ');
function deskRoom() {
  const si = E.seatInfo();
  if (!si) return { hq: true, city: false };
  const h = si.cities[0];
  return { hq: h.used < h.desks, city: si.cities.slice(1).some((c) => c.used < c.desks) };
}
/* HQ and city teams: the central team at HQ, and each city's own team with its lead and health. */
function cityTeamsHTML() {
  const T = E.cityTeams && E.cityTeams();
  if (!T || T.length < 2) return '';
  const ppl = (S.ppl || []).filter((p: any) => p.role !== 'cofounder'),
    leading = new Set(T.filter((t: any) => t.lead).map((t: any) => t.lead.id));
  const hl = (h: any) => (h >= 75 ? ['good', 'Strong'] : h >= 40 ? ['mid', 'Thin'] : ['bad', 'Short of people']);
  return `<section class="cteams"><h3>HQ and city teams</h3><p class="muted">HQ holds the central team: product, engineering, finance and legal. Each city office seats its own sales, support, operations and marketing people. A city without its own team brings in about half the growth of a staffed one.</p>${T.map(
    (t: any) => {
      const [k, l] = hl(t.health),
        team = t.team.length
          ? t.team.map((x: any) => `${x.k} ${esc(lcN(x.n))}${x.k > 1 ? 's' : ''}`).join(', ')
          : 'Nobody yet';
      if (t.home) {
        const ov = t.used - t.desks;
        return `<div class="ct home"><div class="ct-h"><b>${esc(t.city)}</b><span class="tag key">HQ</span><span class="ct-d">${ov > 0 ? `${t.used} people, ${t.desks} desks` : `${t.used} of ${t.desks} desks`}</span></div>${ov > 0 ? `<p class="ct-hl mid">${ov} more ${ov === 1 ? 'person' : 'people'} than desks, from before city offices seated their own teams. No one new can join HQ until you add desks or someone leaves.</p>` : ''}<p class="ct-team">Central team: ${team}</p></div>`;
      }
      const free = t.desks - t.used,
        cand = ppl.filter((p: any) => !leading.has(p.id)).slice(0, 3);
      return `<details class="ct" data-office="${esc(t.city)}"><summary class="ct-h"><b>${esc(t.city)}</b><span class="ct-pill ${k}">${t.lvl ? l : 'No office'}</span><span class="ct-d">${t.used} of ${t.desks} desks</span></summary><div class="ct-in"><p class="muted">${t.lvl ? `Office level ${t.lvl}` : 'No office yet'}</p>
   ${t.lvl ? `<div class="ct-bar ${k}"><i style="width:${t.health}%"></i></div><p class="ct-hl ${k}">Brings in about ${50 + Math.round(t.health / 2)}% of a fully staffed city's growth</p>` : `<p class="muted">Build the ${esc(t.city)} office to give this city desks of its own.</p>`}
   <p class="ct-team">Team: ${team}</p>
   <p class="ct-lead">${t.lead ? `City lead: <b>${esc(t.lead.n)}</b> (${esc(t.lead.role)}) <button class="btn alt sm" data-act="cityLead" data-v="${t.ix}|">Step down</button>` : cand.length ? `No city lead. ${cand.map((p: any) => `<button class="btn alt sm" data-act="cityLead" data-v="${t.ix}|${esc(p.id)}">Make ${esc(p.n)} lead</button>`).join(' ')}` : 'No city lead yet. People you hire and keep can lead a city.'}</p>
   ${
     t.lvl && free > 0
       ? `<div class="ct-hire">${t.roles
           .map((r: any) => {
             const c = hireCost(r),
               dis = S.cash < c;
             const k = `hire:${r}|${t.ix}`,
               sp = dis ? null : spendOf('hire', r);
             return `<button class="btn sm${spendCls(k, sp)}" data-act="hireC" data-v="${r}|${t.ix}" ${dis ? 'disabled' : ''}>${dis ? `Hire ${esc(lcN(rn(r)))} · ${money(c)}` : spendLabel(k, `Hire ${esc(lcN(rn(r)))} · ${money(c)}`, sp, 'Hire')}</button>`;
           })
           .join('')}</div>`
       : t.lvl
         ? `<p class="muted">Every desk in ${esc(t.city)} is filled. Upgrade the office for more.</p>`
         : ''
   }</div></details>`;
    },
  ).join('')}</section>`;
}
function seatsHTML() {
  const d = E.seatInfo();
  if (!d) return '';
  const cs = d.cities.filter((c) => c.desks > 0);
  /* one city and no empty desk: the box has nothing to say, so it is not drawn (it showed as an empty card) */
  if (cs.length < 2 && !d.gaps.length) return cityTeamsHTML();
  return `<div class="seats">${cs.length > 1 ? `<div class="seat-cities">${cs.map((c) => `<span class="pill ${c.used >= c.desks ? '' : 'good'}">${esc(c.city)} ${c.used > c.desks ? `${c.used - c.desks} over` : `${c.used} of ${c.desks}`}</span>`).join('')}</div>` : ''}${d.gaps.length ? `<p class="hire-tip">Empty desks waiting for their person: ${d.gaps.map((g) => `<b>${esc(g.building)}</b> (${g.n} desk${g.n > 1 ? 's' : ''}: ${esc(lcN(g.roleName))})`).join(', ')}.</p>` : ''}</div>${cityTeamsHTML()}`;
}
function founderRecordHTML() {
  const info = E.trackInfo();
  if (!info) return '';
  const { score, plan, rows } = info;
  const signal = score > 0 ? '+' + score : String(score);
  const history = rows
    .map(
      (r) =>
        `<p><b>${r.met ? 'Kept' : 'Missed'} · ${esc(r.source)} · ${esc(dstr(r.month))}</b><br>${esc(r.detail)}</p>`,
    )
    .join('');
  return `${
    plan
      ? `<div class="hire-tip inbox-plan"><b>Board review · ${plan.left} ${plan.left === 1 ? 'month' : 'months'} left</b>
 <p>${esc(plan.goal)} in both final months.</p>
 <div>Now · ${esc(plan.now.text)} · ${plan.now.met ? 'On target' : 'Below target'}</div>
 ${plan.last ? `<div>Last month · ${esc(plan.last.text)} · ${plan.last.met ? 'Met' : 'Missed'}</div>` : ''}</div>`
      : ''
  }
 ${
   rows.length
     ? `<details class="fold"><summary><b>Founder record · ${signal} investor fit</b></summary>
 <p class="muted">Investors weigh up to three years of results. Older decisions count less. Each category can move fit by four points, with an eight-point limit overall.</p>${history}</details>`
     : ''
 }`;
}
function inboxHiringStatus(m: any) {
  if (S.phase !== 'hq') return '';
  const pending = (S.pend || []).find((x: any) => x.inboxId === m.id);
  if (pending)
    return `<p class="muted">Serving notice · ${Math.max(0, Math.ceil(pending.at - S.clock))}s of game time left</p><button class="btn sm alt" data-act="team">View team</button>`;
  if (m.hiring === 'blocked' || m.hiring === 'joined' || (m.agenda === 'cfo' && m.res && m.pick === m.c?.[0]?.l))
    return '<button class="btn sm alt" data-act="team">Open hiring</button>';
  return '';
}
/* the plan you declared and the rules that answer for you (lib/engine/systems/mind.ts) */
function mindHTML() {
  const p = E.planInfo(),
    rules = E.rulesInfo(),
    r = S.reads;
  if (!p && !rules.length && !r) return '';
  const times = (n: number) => (n === 1 ? 'once' : n + ' times');
  return `<div class="mind">${
    p
      ? `<p><b>Your plan: ${esc(p.n.toLowerCase())}</b><small>Followed ${times(p.fit)}, broken ${times(p.against)}. Judged in ${p.left} ${p.left === 1 ? 'month' : 'months'}.</small></p>`
      : ''
  }${r ? `<p><b>Reading ${esc(S.rival?.n || 'your rival')}</b><small>Right ${r.ok} of ${times(r.n).replace('once', '1 time')}.</small></p>` : ''}${
    rules.length
      ? `<details class="fold"><summary><b>Handled for you</b><span>${rules.length} ${rules.length === 1 ? 'matter goes' : 'matters go'} by your rule or your last answer</span></summary>${rules
          .map(
            (x: any) =>
              `<div class="mind-rule"><p><b>${esc(x.n)}</b><small>${esc(x.l)} · since ${esc(x.since)} · used ${times(x.used).replace('0 times', 'not yet')}</small></p><button class="btn alt sm" data-act="ruleStop" data-v="${esc(x.id)}">${x.team ? 'Ask me again' : 'End rule'}</button></div>`,
          )
          .join('')}</details>`
      : ''
  }</div>`;
}
/* A face for one of your people, drawn from their name so the same person looks the same everywhere. The
   co-founder keeps the face the story gives them. */
function personFace(name: any, cofounder: boolean, sz: number) {
  if (cofounder) return faceSVG('priya', sz);
  const s = senderOf({ from: name }, [{ n: name }], (E as any).POOL);
  return faceSVG('emp', sz, '', '', String(name), s.kind === 'person' ? s.woman : null);
}
/* who a message is from: a face for a person, two letters for a desk, a company or the news (lib/client/sender.ts) */
function senderFace(m: any) {
  const s = senderOf(m, S.ppl || [], (E as any).POOL);
  return s.kind === 'person'
    ? `<span class="msg-av" aria-hidden="true">${personFace(s.name, s.cofounder, 40)}</span>`
    : `<span class="msg-av msg-mark" aria-hidden="true">${esc(s.mark)}</span>`;
}
function inboxHTML() {
  const box = S.inbox || [],
    open = box.filter((m: any) => m.c && !m.res && m.ans == null).sort(byExp),
    wait = box.filter((m: any) => m.c && !m.res && m.ans != null),
    rest = box.filter((m: any) => !(m.c && !m.res)),
    mi = S.mi || 0,
    ppl = S.ppl || [];
  const focused = LM?.focusId && open.find((m: any) => m.id === LM.focusId);
  const others = open.filter((m: any) => m !== focused);
  const one = (m: any) => {
    const left = m.exp != null ? m.exp - mi : null;
    return `<div class="msg ${m.c && !m.res ? 'open' : ''} ${!m.read && !m.c ? 'new' : ''}"><div class="msg-top">${senderFace(m)}<div class="msg-h"><b>${esc(m.title)}</b><span class="muted">${esc(m.from || '')}${m.mi != null ? ' · ' + esc(dstr(m.mi)) : ''}</span></div></div><p>${esc(m.text || '')}</p>${m.res && m.learn ? `<p class="why">What real founders do: ${esc(m.learn)}</p>` : ''}
  ${m.c && !m.res && m.ans != null ? `<p class="msg-exp live-exp">📨 You answered: <b>${esc(m.c[m.ans].l)}</b>. Waiting for their reply, expected by <b>${esc(backAt({ inMs: Math.max(0, (m.wait || 0) - now()) }))}</b>.</p>` : ''}${
    m.c && !m.res && m.ans == null
      ? `${decisionBrief()}<div class="choices">${shuf(m.c, m.id)
          .filter(([c]: any) => validRivalChoice(S, c))
          .map(
            ([c, i]: any) =>
              `<button class="btn alt sm" data-act="msg" data-v="${m.id}|${i}"><span>${esc(E.choiceLabel(c, m))}</span>${choiceTag(c, m)}</button>`,
          )
          .join(
            '',
          )}</div>${ownReplyBox(m)}${m.rt ? `<p class="msg-exp live-exp">⏰ Decide by <b>${esc(backAt({ inMs: Math.max(0, m.rt - now()) }))}</b> (in <b class="gate-t" data-at="${m.rt}">${fmtLeft(Math.max(0, m.rt - now()))}</b>). If you don't answer: "${esc(m.c[m.def != null ? m.def : m.c.length - 1].l)}".</p>` : left != null ? `<p class="muted msg-exp">${left <= 0 ? 'Expires this month' : `Expires in ${left} month${left === 1 ? '' : 's'}`}. If you don't answer: "${esc(m.c[m.c.length - 1].l)}".</p>` : ''}`
      : ''
  }
  ${m.res ? `<p class="msg-res">${m.own ? `<b>You wrote:</b> “${esc(m.own)}” ` : ''}${m.pick ? `<b>${m.own ? 'Read as' : 'You chose'}:</b> ${esc(m.pick)}. ` : ''}${esc(m.res)}</p>${inboxHiringStatus(m)}` : ''}</div>`;
  };
  /* 'Life outside work' lives in the menu under Today; the inbox only links to the team its messages are about */
  return `<h2>Inbox</h2><p class="inbox-counts">${open.length + ((OFFERS && OFFERS.incoming) || []).length} to answer${wait.length ? ` · ${wait.length} awaiting a reply` : ''}</p>
  ${focused ? one(focused) : ''}
  ${((OFFERS && OFFERS.incoming) || []).length ? offersHTML() : ''}
  ${open.length ? others.map(one).join('') : '<p class="muted">Nothing needs an answer right now.</p>'}
  ${wait.length ? `<h3>Waiting for their reply</h3>${wait.map(one).join('')}` : ''}
  <h3>Your people and your word</h3>${
    ppl.length
      ? `<details class="fold ppl-fold"${PHONE() ? '' : ' open'}><summary><b>Your people</b><span>${ppl.length} ${ppl.length === 1 ? 'person' : 'people'}: trust, promises and what they remember</span></summary><div class="ppl">${ppl
          .map(
            (p: any) =>
              `<span class="person" title="${esc((E.TRAITS as any)[p.tr] || 'Your co-founder')}">${personFace(p.n, p.role === 'cofounder', 30)}<b>${esc(p.n)}</b><small>${esc(E.personTitle(p))}${p.tr === 'cofounder' && p.role === 'cofounder' ? '' : ' · ' + esc(p.tr === 'cofounder' ? 'co-founder' : p.tr)} · trust ${Math.round(p.trust)}</small>${p.pr ? `<small class="p-promise">You promised ${esc(p.pr.what)} by ${esc(E.monthLabel(p.pr.due))}</small>` : ''}${
                (p.mem || []).length
                  ? `<small class="p-mem">Remembers: you ${esc(
                      p.mem[p.mem.length - 1].m
                        .replace(/\bme\b/g, 'them')
                        .replace(/\bmy\b/g, 'their')
                        .replace(/\bI\b/g, 'they'),
                    )}</small>`
                  : ''
              }</span>`,
          )
          .join('')}</div></details>`
      : ''
  }${mindHTML()}${founderRecordHTML()}${S.phase === 'hq' ? `<div class="inbox-top"><button class="btn alt sm" data-act="team">Team · ${heads()} active · ${S.pend.length} joining</button></div>` : ''}
  ${rest.length ? `<h3>Earlier</h3>${rest.slice(0, 15).map(one).join('')}` : ''}<div class="row"><button class="btn alt" data-act="close">Close</button></div>`;
}
/* Today's dilemma: the same founder decision for everyone, then how others (and your league) chose. */
/* the dilemma that fits where the company is: no revenue yet, growing, scaling with investors, or listed */
/* ---------- dilemma of the day, saving a guest's company, the filing checklist ---------- */
/* 'grow' dilemmas talk about a team, an office and customers: before the campus (and its first hires) you are at the start */
const dlmStage = () =>
  !S
    ? 'start'
    : S.listed || (S.goal || 0) >= 4
      ? 'public'
      : (S.goal || 0) >= 2
        ? 'scale'
        : S.phase !== 'hq' || !(mrr() > 0)
          ? 'start'
          : 'grow';
async function loadDilemma() {
  const asked = dlmStage();
  try {
    const r = await fetch('/api/dilemma?stage=' + asked, { cache: 'no-store' });
    const j = await r.json().catch(() => null);
    DLM = r.ok && j && j.dilemma ? { ...j, day: j.dilemma.day, asked } : null;
  } catch (e) {
    DLM = null;
  }
  render();
}
async function answerDilemma(i: any) {
  if (DLMBUSY || !DLM) return;
  DLMBUSY = true;
  try {
    const r = await fetch('/api/dilemma', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ choice: i, stage: (DLM.dilemma && DLM.dilemma.stage) || dlmStage() }),
    });
    const j = await r.json().catch(() => null);
    if (r.ok && j && j.dilemma) DLM = { ...j, day: j.dilemma.day };
    else toast((j && j.error) || 'Could not save your answer');
  } finally {
    DLMBUSY = false;
    render();
  }
}
function dilemmaHTML() {
  if (!DLM || !DLM.dilemma || (S.phase !== 'garage' && S.phase !== 'hq')) return '';
  /* one decision on screen at a time: the daily dilemma waits while the company has its own decision open */
  if (S.pending && DLM.mine == null) return '';
  /* the stage changed since it loaded (e.g. you moved onto the campus): fetch the one that fits */
  if (DLM.asked && DLM.asked !== dlmStage() && DLM.mine == null) {
    if (!DLMBUSY) {
      DLMBUSY = true;
      setTimeout(() => {
        DLMBUSY = false;
        loadDilemma();
      }, 0);
    }
    return '';
  }
  /* not in a brand-new player's first minutes: show it once they've played six months, or come back on another day */
  const F = ME && ME.founder,
    back = (ME && ME.wallet && ME.wallet.streak >= 2) || (F && F.runs > 0);
  if ((S.mi || 0) < 6 && !back && DLM.mine == null) return '';
  const d = DLM.dilemma;
  if (DLM.mine == null)
    return `<div class="dlm"><span class="muted">Today's dilemma · for founders at your stage</span><b>${esc(d.title)}</b><p>${esc(d.text)}</p><div class="choices">${d.c.map((c: any, i: any) => `<button class="btn alt sm" data-act="dlm" data-v="${i}">${esc(c)}</button>`).join('')}</div></div>`;
  const tot: any = Object.values(DLM.counts || {}).reduce((a: any, b: any) => a + (+b || 0), 0) || 1,
    fr = DLM.friends || [];
  return `<div class="dlm done"><span class="muted">Today's dilemma</span><b>${esc(d.title)}</b>${d.c
    .map((c: any, i: any) => {
      const n = +((DLM.counts || {})[i] || 0),
        pc = Math.round((n / tot) * 100),
        who = fr.filter((f: any) => f.choice === i).map((f: any) => f.name);
      return `<div class="dlm-bar ${i === DLM.mine ? 'mine' : ''}"><i style="width:${pc}%"></i><span>${esc(c)}</span><b>${pc}%</b></div>${who.length ? `<small class="muted">Your league: ${who.slice(0, 5).map(esc).join(', ')}</small>` : ''}`;
    })
    .join(
      '',
    )}<p class="muted">${esc(d.note || '')}</p><small class="muted">${tot} founder${tot === 1 ? '' : 's'} answered. A new one tomorrow.</small></div>`;
}
/* Guests: a reminder to save the company to Google (links this account, keeps everything). */
/* Asking guests to save, at the moments it matters: two months into the campus, the free months run out, they open leagues,
   the company ends, or they come back on another day. Each once (remembered in this browser), never blocking. */
const GS: any = {
  campus: [
    'Your company has an office now',
    'You have built something worth keeping. Right now it lives only in this browser. Save it to Google so it is safe and you can play on any device.',
  ],
  free: [
    'Keep your company',
    'Your free months are used up and more unlock tomorrow. Right now this company lives only in this browser. Save it to Google so you can carry on from any device.',
  ],
  league: [
    'Let your friends find you',
    'Leagues show your name and company to friends. Save your company to Google first, so you keep your place if you switch devices.',
  ],
  end: [
    'Keep what you learned',
    'Your lesson and your best-ever ladder carry into your next company, but only if this account is saved. Save it to Google to keep them.',
  ],
  back: ['Welcome back', 'You came back, so this company matters to you. Save it to Google so you never lose it.'],
};
const gsSeen = (k: any) => {
  try {
    return !!localStorage.getItem('rw-gs-' + k);
  } catch (e) {
    return true;
  }
};
const gsMark = (k: any) => {
  try {
    localStorage.setItem('rw-gs-' + k, '1');
  } catch (e) {}
};
function gsAsk(k: any) {
  if (!ME || !ME.guest || gsSeen(k)) return false;
  gsMark(k);
  LM = { k: 'guestSave', why: k };
  renderModal();
  return true;
}
/* asked once, before this visit leaves a mark of its own (visits.ts) */
let CAME_BACK: boolean | null = null;
function guestNudge() {
  if (typeof localStorage !== 'undefined') {
    CAME_BACK ??= returned(localStorage, Date.now());
    seen(localStorage, Date.now());
  }
  if (!ME || !ME.guest || LM || (S && S.pending)) return;
  if (S.phase === 'over' && E.postMortem()) return void gsAsk('end');
  const m = E.monthsInfo(now());
  if (m.on && !m.free && !m.ok) return void gsAsk('free');
  /* two months after moving into the campus (a month is 120 seconds of campus clock): the company is now worth losing */
  if (S.phase === 'hq' && (S.clock || 0) >= 240 && gsAsk('campus')) return;
  if (CAME_BACK) gsAsk('back');
}
function guestSaveHTML(k: any) {
  const g = GS[k] || GS.back;
  return `<h2>${esc(g[0])}</h2><p>${esc(g[1])}</p><p class="muted">Same account, same company: nothing is reset.</p><div class="row"><button class="btn" data-act="saveGoogle">Save with Google</button><button class="btn alt" data-act="gsLater">${k === 'league' ? 'Continue to leagues' : 'Not now'}</button></div>`;
}
async function saveToGoogle() {
  try {
    const { browserClient } = await import('@/lib/supabase/browser');
    const { error } = await browserClient().auth.linkIdentity({
      provider: 'google',
      options: { redirectTo: location.origin + '/auth/callback' },
    });
    if (error)
      toast(
        /manual linking|disabled/i.test(error.message)
          ? 'Saving to Google is not switched on yet.'
          : /already/i.test(error.message)
            ? 'That Google account already has a Runway account. Sign out and sign in with it instead.'
            : 'Could not open Google. Try again.',
      );
  } catch (e) {
    toast('Could not open Google. Try again.');
  }
}
const guestHTML = () =>
  ME && ME.guest && (S.phase === 'garage' || S.phase === 'hq' || S.phase === 'over')
    ? `<div class="story guest"><b>You're playing as a guest</b><p>Save your company to your Google account so you don't lose it and can play on any device. Guest games that are never saved are deleted after 30 days without play.</p><button class="btn sm" data-act="saveGoogle">Save with Google</button></div>`
    : '';
function checklist() {
  const md = E.monthsInfo(now()),
    dd =
      S.phase === 'hq' && md.on && !md.ok
        ? `<div class="story day-done"><b>Today's months are done</b><p>The office closes at the end of this month. ${md.day} more months unlock in <b class="gate-t" data-at="${now() + md.inMs}">${fmtLeft(md.inMs)}</b>. You can still plan: hire, build and set prices.</p></div>`
        : '';
  const all = REGS.filter(rel),
    dn = all.filter((r) => done(r.id)).length,
    due = dueList(),
    next = [...due, ...all.filter((r) => !done(r.id) && !pend(r.id) && !isDue(r))].slice(0, 3),
    /* every step done and nothing waiting: one line, not a heading, a full bar and a count */
    finished = all.length > 0 && dn === all.length && !next.length;
  return `${dd}${guestHTML()}${S.phase === 'garage' && S.mi < 3 ? '' : dilemmaHTML()}${
    finished
      ? `<p class="setup-done"><b>Setup checklist</b> All ${all.length} done.</p>`
      : `<h3>Setup checklist</h3><div class="prog"><i style="width:${(dn / all.length) * 100}%"></i></div><p class="muted">${dn} of ${all.length} done${due.length ? ` · <b style="color:var(--acc2)">${due.length} to do now</b>` : ''}${all.some((r) => pend(r.id)) ? ' · ' + all.filter((r) => pend(r.id)).length + ' processing' : ''}</p>`
  }
 <div class="clist">${next.map((r) => `<button class="citem ${isDue(r) ? 'due' : ''}" data-act="reg" data-v="${r.id}"><b>${esc(r.name)}</b><span>${isDue(r) ? 'To do now' : esc(r.stage)}</span></button>`).join('')}</div>
 <div class="side-actions"><button class="btn alt" data-act="playbook" aria-label="Open the Founder's Playbook">Founder's Playbook</button>${S.phase === 'hq' ? `<button class="btn alt" data-act="share">Share my company</button>` : ''}${mrr() > 0 && E.sellOpen() ? `<button class="btn alt" data-act="exitOpen">Explore selling the company</button>` : ''}${(S.phase === 'garage' || S.phase === 'hq') && ME ? `<button class="btn alt" data-act="ask">Ask your team</button>` : ''}</div>`;
}
function firstMissing(id: any, seen: any = {}) {
  const r = RG(id);
  if (!r || seen[id]) return id;
  seen[id] = 1;
  const m = (r.req || []).find((x: any) => !done(x));
  if (!m) return id;
  if (pend(m)) return m;
  return firstMissing(m, seen);
}
function regStatus(r: any) {
  return done(r.id)
    ? ['Done', 'ok']
    : pend(r.id)
      ? [
          `Processing · ready ${S.reg[r.id].hq ? 'in ' + Math.max(0, Math.ceil(S.reg[r.id].at - S.clock)) + 's' : 'by ' + dstr(S.reg[r.id].at - 1)}`,
          'pend',
        ]
      : isDue(r)
        ? ['To do now', 'due']
        : ['Not yet needed', ''];
}
function cdHTML(P: any) {
  const left = Math.max(0, P.dl - S.clock),
    tl = P.e.tl || 60;
  return `<div class="cd ${left < 10 ? 'hot' : ''}" role="timer" aria-label="${Math.ceil(left)} seconds left"><div class="cdb"><i style="width:${Math.min(100, (left / tl) * 100)}%"></i></div><b>⏱ ${Math.ceil(left)}s to decide</b><span>Not deciding is also a decision.</span></div>`;
}

/* ---------- "what is going on": everything that is waiting, with progress and plain-language status ---------- */
const STG: any = {
  dsc: [
    'Documents sent to the certifying agency',
    'Agent doing your video verification',
    'Token being prepared',
    'Token issued',
  ],
  name: [
    'Name submitted on the MCA portal',
    'Checked against existing company names',
    'Reviewer approving the name',
    'Name approved',
  ],
  incorp: [
    'Form filed with the Registrar of Companies',
    'Registrar checking your documents',
    'Replying to a query from the Registrar',
    'Certificate of Incorporation issued',
  ],
  gst: [
    'Application number (ARN) generated',
    'Officer verifying your address and documents',
    'Clarifications being answered',
    'GSTIN issued',
  ],
  dpiit: [
    'Application received by DPIIT',
    'Under review by the inter-ministerial board',
    'Clarification on innovation criteria',
    'Recognition certificate issued',
  ],
  tm: [
    'Filed, application number allotted',
    'Examiner searching for similar marks',
    'Examination report issued, reply being filed',
    'Accepted and published in the Trade Marks Journal',
  ],
  fssai: [
    'Application submitted',
    'Inspector scheduling a kitchen or site visit',
    'Inspection report being reviewed',
    'Licence issued',
  ],
  lm: [
    'Packaging details submitted',
    'Controller reviewing declarations',
    'Samples and labels checked',
    'Registration issued',
  ],
  udyam: ['Application submitted', 'Verified against PAN and GST', 'Certificate being generated', 'Certificate issued'],
  iec: ['Application submitted to DGFT', 'Verification of bank details', 'Certificate being prepared', 'Code issued'],
};
const GSTG = ['Application received', 'Under officer review', 'Clarification stage, almost there', 'Approved'];
function stageOf(id: any, p: any) {
  const a = STG[id] || GSTG;
  return a[Math.max(0, Math.min(a.length - 1, Math.floor(p * a.length * 0.999)))];
}
function waitItems() {
  const out: any = [];
  if (!S || (S.phase !== 'garage' && S.phase !== 'hq')) return out;
  for (const id in S.reg || {}) {
    const g = S.reg[id];
    if (g.ok) continue;
    const r = RG(id);
    if (!r) continue;
    const wait = r.mo || 1;
    let p, left;
    if (g.hq) {
      const tot = wait * 30;
      left = Math.max(0, Math.ceil(g.at - S.clock));
      p = 1 - left / tot;
    } else {
      p = Math.max(0, Math.min(0.95, (S.month - (g.at - wait)) / wait));
      left = Math.max(0, g.at - S.month);
    }
    out.push({
      key: 'reg:' + id,
      icon: '🏛️',
      name: r.name,
      stage: stageOf(id, p),
      p,
      eta: g.hq ? left + 's' : left + ' month' + (left === 1 ? '' : 's'),
      tip: 'Nothing for you to do. The office moves at its own pace.',
    });
  }
  if (S.phase === 'hq') {
    (S.pend || []).forEach((h: any) => {
      const left = Math.max(0, Math.ceil(h.at - S.clock));
      out.push({
        key: 'hire:' + h.r + h.at,
        /* the offer made last is the one that can be withdrawn, so only its row offers it */
        undo: S.pend.every((o: any) => o.r !== h.r || o.at <= h.at) ? ['hire', h.r] : null,
        icon: '🧑‍💻',
        name: 'New ' + lcN(rn(h.r)) + ' joining',
        stage: left > 20 ? 'Serving the notice period at their old company' : 'Final handover, joining shortly',
        p: 1 - left / (h.len || 30),
        eta: left + 's',
        tip: 'Notice periods are real: how long depends on the country and the company they are leaving.',
      });
    });
    S.b
      .filter((b: any) => b.up)
      .forEach((b: any) => {
        const left = Math.max(0, Math.ceil(b.up - S.clock));
        out.push({
          key: 'bld:' + b.i,
          undo: ['build', b.i],
          icon: '🏗️',
          name: (b.lvl ? 'Upgrading ' : 'Building ') + bname(b.t),
          stage: left > 30 ? 'Contractors working on it' : 'Finishing touches and inspection',
          p: null,
          eta: left + 's',
          tip: 'A builder is busy until this is done.',
        });
      });
    const f = S.fr;
    if (f) {
      if (f.dd) {
        const left = Math.max(0, Math.ceil(f.dd.at - S.clock));
        out.push({
          key: 'dd',
          icon: '🔍',
          name: GOALS[f.g].n + ': due diligence',
          stage: 'Their lawyers are checking your books, contracts and cap table',
          p: null,
          eta: left + 's',
          tip: 'Clean records at this step save weeks. Missing paperwork can lower the price or kill the deal.',
        });
      } else
        f.inv
          .filter((x: any) => x.st === 'asked' || x.st === 'meeting')
          .forEach((x: any) => {
            const left = Math.max(0, Math.ceil(x.at - S.clock));
            out.push({
              key: 'inv:' + x.id + x.st,
              icon: '💼',
              name: invN(x.id),
              stage:
                x.st === 'asked'
                  ? 'Your intro email is waiting for a reply'
                  : CC() === 'in' && partner(x.id)
                    ? `Meeting with ${x.id === 'neel' ? castName(S, 'rohan') : partner(x.id)?.name} at HQ`
                    : 'First meeting scheduled',
              p: null,
              eta: left + 's',
              tip:
                x.st === 'asked'
                  ? 'Most investors never reply. A warm intro raises the odds a lot.'
                  : 'Prepare your numbers: revenue, burn, runway and growth.',
            });
          });
    }
  }
  return out;
}
/* Phones: one compact bar above the city tabs that says what is happening and opens the company panel. */
function peekHTML() {
  const w = waitItems(),
    md = E.monthsInfo(now()),
    paused = S.phase === 'hq' && md.on && !md.ok;
  let ic,
    t,
    d,
    r = '';
  if (w.length) {
    const x = w[0];
    ic = x.icon;
    t = x.name;
    d = w.length > 1 ? `${w.length - 1} more on the way` : 'On the way';
    r = x.eta;
  } else {
    ic = '📋';
    t = 'Overview';
    d = 'Goals, money, checklist and next steps';
  }
  return `<span class="pk-ic" aria-hidden="true">${ic}</span><span class="pk-tx"><b>${esc(t)}</b><small>${esc(d)}</small></span>${r ? `<span class="pk-eta">${esc(r)}</span>` : ''}<svg class="pk-up" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M6 15l6-6 6 6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}
/* ---------- think before you spend (lib/engine/spend.ts) ----------
   A button that pays says what it leaves you with. One that leaves the company in danger, or calls something off, asks for
   a second tap in place: the first tap turns the button into the question, any other tap or eight seconds puts it back. */
let ARMED = { k: '', at: 0 };
const armed = (k: string) => ARMED.k === k && Date.now() - ARMED.at < 8000;
function sure(k: string, ask: boolean) {
  if (!ask || armed(k)) {
    ARMED = { k: '', at: 0 };
    return true;
  }
  ARMED = { k, at: Date.now() };
  render();
  renderModal();
  setTimeout(() => {
    if (ARMED.k === k && !armed(k)) {
      ARMED = { k: '', at: 0 };
      render();
      renderModal();
    }
  }, 8100);
  return false;
}
function spendOf(kind: 'hire' | 'build' | 'upgrade', id: any) {
  try {
    return E.spendInfo(kind, id);
  } catch (e) {
    return null;
  }
}
/* the two lines of a paying button: what it costs, then what that leaves (or the question, once tapped) */
function spendLabel(k: string, label: string, x: any, verb: string) {
  if (!x) return `<span>${label}</span>`;
  return armed(k)
    ? `<span>${esc(x.warn)}</span><small>${verb} anyway? Tap again</small>`
    : `<span>${label}</span><small>${esc(x.say)}</small>`;
}
const spendCls = (k: string, x: any) => (armed(k) ? ' sure' : x?.risky ? ' risky' : '');
function undoBtn(kind: 'hire' | 'build', id: any, many = false) {
  let x: any = null;
  try {
    x = E.refundInfo(kind, id);
  } catch (e) {}
  if (!x) return '';
  const k = `un${kind}:${id}`;
  return `<button class="btn alt sm wi-undo${armed(k) ? ' sure' : ''}" data-act="${kind === 'hire' ? 'unhire' : 'unbuild'}" data-v="${esc(String(id))}">${armed(k) ? `You get ${money(x.back)} back. Tap again` : `${esc(many && kind === 'hire' ? 'Withdraw one offer' : x.what)} · ${money(x.back)} back`}</button>`;
}
function progressHTML() {
  const all = waitItems();
  if (!all.length) return '';
  /* five people joining on the same day are one line, not five cards */
  const w: any[] = [];
  for (const x of all) {
    const same = x.key.startsWith('hire:') && w.find((y) => y.name0 === x.name && y.eta === x.eta);
    if (same) same.name = `${++same.n} × ${x.name}`;
    else w.push({ ...x, name0: x.name, n: 1 });
  }
  /* the campus clock stops at the end of the month once today's months are used: say so, instead of timers that look stuck */
  const md = E.monthsInfo(now()),
    paused = S.phase === 'hq' && md.on && !md.ok;
  return `<div class="wait"><h3>⏳ Building and hiring <small class="muted">${all.length} on the way</small></h3>${paused ? `<p class="paused">You have played today's months. Building, hiring and due diligence keep going in real time.</p>${waitDoHTML()}` : ''}${w.map((x: any) => `<div class="wi"><div class="wh"><span>${x.icon} <b>${esc(x.name)}</b></span><span class="eta" >${esc(x.eta)}</span></div>${x.p != null ? `<div class="prog"><i style="width:${Math.round(clamp(x.p * 100))}%"></i></div>` : '<div class="dots"><i></i><i></i><i></i></div>'}<div class="ws">${esc(x.stage)}</div><div class="muted wt">${esc(x.tip)}</div>${x.undo ? undoBtn(x.undo[0], x.undo[1], x.n > 1) : ''}</div>`).join('')}</div>`;
}
const STGSEEN: any = {};
function stageToasts() {
  waitItems().forEach((x: any) => {
    if (x.key.startsWith('hire') || x.key.startsWith('bld')) return;
    const k = x.key,
      prev = STGSEEN[k];
    STGSEEN[k] = x.stage;
    if (prev && prev !== x.stage) quietToast(x.icon + ' ' + x.name + ': ' + x.stage);
  });
}

/* ---------- glossary: unfamiliar words in the game text become tappable ---------- */
function linkify(root: any) {
  try {
    const seen = new Set(),
      nodes = [],
      w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let n: any;
    while ((n = w.nextNode())) {
      const p = n.parentElement;
      if (
        !p ||
        p.closest(
          'button,a,summary.ct-h,[data-act],[data-gl],input,textarea,select,h1,h2,script,style,.dots,.tag,.stepper',
        )
      )
        continue;
      if (n.nodeValue.trim().length < 3) continue;
      nodes.push(n);
    }
    for (const t of nodes) {
      const txt: any = t.nodeValue;
      GLOSS_RE.lastIndex = 0;
      let m,
        last = 0,
        out = null;
      while ((m = GLOSS_RE.exec(txt))) {
        const g = termFor(m[1]);
        if (!g || seen.has(g.k)) continue;
        seen.add(g.k);
        out = out || document.createDocumentFragment();
        if (m.index > last) out.appendChild(document.createTextNode(txt.slice(last, m.index)));
        const sp = document.createElement('span');
        sp.className = 'gl';
        sp.dataset.gl = g.k;
        sp.tabIndex = 0;
        sp.setAttribute('role', 'button');
        sp.title = 'Tap to learn what ' + g.t.split(':')[0] + ' means';
        sp.textContent = m[1];
        out.appendChild(sp);
        last = m.index + m[1].length;
      }
      if (out) {
        if (last < txt.length) out.appendChild(document.createTextNode(txt.slice(last)));
        t.parentNode.replaceChild(out, t);
      }
    }
  } catch (e) {}
}
const GLIVE: any = {
  revenue: () => `Right now you bring in about ${money(mrr())} a month.`,
  mrr: () => `Yours is ${money(mrr())} a month.`,
  arr: () => `Yours is ${money(arr())}.`,
  burn: () => {
    const r = lastRec();
    return r
      ? r.net < 0
        ? `Last month you burned ${money(-r.net)}.`
        : `Last month you made a profit of ${money(r.net)}.`
      : 'Your first month has not closed yet.';
  },
  runway: () => {
    const rw = fnRunway();
    return `You have ${money(S.cash)} in the bank. ${rw.t} · ${rw.d}`;
  },
  cash: () => `You have ${money(S.cash)} in the bank right now.`,
  churn: () => `Your monthly churn is about ${econ().churn}%.`,
  cac: () => `Yours is about ${money(econ().cac)}.`,
  ltv: () => `Yours is about ${money(econ().ltv)}.`,
  equity: () => `You own ${S.own}% of ${S.co}.`,
  dilution: () => `You own ${S.own}% today.`,
  hype: () => `Your hype is ${Math.round(S.hype)} out of 100.`,
  energy: () => `Yours is ${Math.round(E.energyInfo()?.you ?? S.morale)} out of 100.`,
  morale: () => `Your team morale is ${Math.round(S.morale)} out of 100.`,
  users: () => `You have ${fmt(S.users)}.`,
  mom: () => `Yours is ${pctS(mom()) || 'not available yet'}.`,
};
function glossHTML(k: any) {
  const g = k && termByKey(k);
  if (g) {
    const live = GLIVE[g.k] && S ? GLIVE[g.k]() : '';
    return `<h2>${esc(LT(g.t))}</h2><p style="font-size:17px">${esc(LT(g.d))}</p>${g.x ? `<p class="story"><b>Example</b><br>${esc(LT(g.x))}</p>` : ''}${live ? `<p><b>In your company:</b> ${esc(live)}</p>` : ''}<div class="row"><button class="btn alt" data-act="gloss">All terms</button><button class="btn" data-act="close">Got it</button></div>`;
  }
  return `<h2>📖 Founder's glossary</h2><p class="muted">Plain-English meanings. New to business? Start with Revenue, Burn, Runway and Churn.</p><dl class="glbox">${[
    ...GLOSS,
  ]
    .sort((a, b) => a.t.localeCompare(b.t))
    .map(
      (x) =>
        `<dt><button class="linkbtn" data-act="gloss" data-v="${x.k}">${esc(x.t)}</button></dt><dd class="muted">${esc(x.d.split('. ')[0])}.</dd>`,
    )
    .join('')}</dl><button class="btn alt" data-act="close">Close</button>`;
}
/* Event outcomes show as a small notice that fades out; tapping it opens the full result and the lesson.
   Outcomes that need a next step (a term sheet, a city) still open as a panel. */
let NOTE: any = null,
  NOTED: any = null,
  NOTEDK: any = null,
  noteT: any = 0,
  NOTEUNTIL = 0;
/* results already shown, by their text, for 30 minutes and across reloads: a later answer from the server that still carries one (or carries it again) never brings it back */
const NOTESEEN = {
  m: (() => {
    try {
      return JSON.parse(localStorage.getItem('runway-notes') || '{}');
    } catch (e) {
      return {};
    }
  })(),
  has(k: any) {
    const t = this.m[k];
    return !!t && (k.includes('#') || Date.now() - t < 18e5);
  },
  add(k: any) {
    const n = Date.now();
    this.m[k] = n;
    for (const x in this.m) if (n - this.m[x] > 864e5) delete this.m[x];
    try {
      localStorage.setItem('runway-notes', JSON.stringify(this.m));
    } catch (e) {}
  },
};
function noteShow(P: any) {
  NOTE = { r: P.r, learn: P.learn };
  const n = $('#note');
  if (!n) return;
  const luck = String(P.r.luck || ''),
    t = String(P.r.t || ''),
    cut = luck.search(/[.!?](\s|$)/),
    head = cut > 0 ? luck.slice(0, cut + 1) : luck,
    rest = ((cut > 0 ? luck.slice(cut + 1).trim() : '') + ' ' + t).trim();
  /* good news, bad news or neither, read from the verdict line */ const tone =
    /did not|didn't|worse|backfired|hurt|failed|went wrong|not deciding/i.test(head)
      ? 'bad'
      : /better|paid off|worked|helped|well/i.test(head)
        ? 'good'
        : '';
  n.className = 'note ' + tone;
  n.innerHTML = `<span class="nt-ic" aria-hidden="true">${tone === 'good' ? '✓' : tone === 'bad' ? '!' : '•'}</span><span class="nt-b">${head ? `<b>${esc(head)}</b>` : ''}<span class="nt-t">${esc(rest.slice(0, 150))}${rest.length > 150 ? '…' : ''}</span></span><span class="nt-go">${P.learn ? 'Lesson' : 'Details'}</span><i class="nt-bar" aria-hidden="true"></i>`;
  void n.offsetWidth;
  n.classList.add('on');
  /* the city answers too: confetti over HQ when it went well, a dust puff when it went badly */ try {
    if (W.on && !RM) {
      const [hx, hz] = tilePos(E.HQI);
      if (tone === 'good') confetti(hx + 1.3, hz + 1.3, 36);
      else if (tone === 'bad') puff(hx + 1.3, hz + 1.3);
    }
  } catch (e) {}
  NOTEUNTIL = Date.now() + 6500;
  clearTimeout(noteT);
  noteT = setTimeout(() => n.classList.remove('on'), 6500);
}
/* Coming back: one notice, led by whoever is waiting for an answer, then what finished while the founder was away.
   No welcome screen, nothing lost for the time away: the company's months wait. */
function awayNote(e?: any) {
  const w = (S.inbox || []).find((m: any) => m.away && !m.res && m.c && m.from && m.from !== 'While you were away'),
    key = w ? 'aw#' + (S.co || '') + ':' + w.id + ':' + w.mi : '';
  if (!e && (!w || NOTESEEN.has(key))) return;
  if (w) NOTESEEN.add(key);
  const done = e ? e.text || (e.cash >= 0 ? '+' : '') + money(e.cash) : '';
  noteShow({
    r: {
      luck: w ? `${w.from} is waiting for your answer.` : 'While you were away.',
      t: [
        w ? `“${w.title}” is in your inbox.` : '',
        done ? `${w ? 'While you were away: ' : ''}${done}.` : '',
        'The company’s months waited for you.',
      ]
        .filter(Boolean)
        .join(' '),
    },
  });
}
/* an ordinary result arrives as a notice instead of a screen (lib/engine/results.ts decides which): same words, one tap for the numbers and the lesson */
let RESN = -1;
function resultNote() {
  const r = S && S.res;
  if (!r || !r.r) {
    if (S) RESN = 0;
    return;
  }
  if (RESN < 0 || r.n < RESN) {
    RESN = r.n;
    return;
  }
  if (r.n === RESN) return;
  RESN = r.n;
  if (r.shown || S.pending || S.phase === 'over') return; // on the end screen the ending is the news
  noteShow({
    r: { ...r.r, luck: r.r.luck || (r.title ? String(r.title).replace(/[.!?]+$/, '') + '.' : '') },
    learn: r.learn,
  });
}
/* the notice always leaves on time, even if its timer was held back (a tab in the background, a slow request) */
function noteGuard() {
  if (NOTEUNTIL && Date.now() > NOTEUNTIL + 400) {
    NOTEUNTIL = 0;
    const n = $('#note');
    if (n) n.classList.remove('on');
  }
}
let modalOpener: HTMLElement | null = null;
const roomLabels: Record<string, string> = {
  inbox: 'Inbox',
  team: 'Hiring',
  teamco: 'Team',
  bld: 'Building',
  blist: 'Buildings',
  fin: 'Finances',
  raise: 'Fundraising',
  pitch: 'Investor meeting',
  badges: 'Achievements',
  career: 'Founder profile',
  compete: 'Competition',
  scene: 'Conversation',
  listed: 'Listing day',
  cityp: 'City profile',
  playbook: 'Playbook',
  term: 'Terms',
  shop: 'Shop',
};
function keepDialogFocus(event: KeyboardEvent) {
  const panel = document.querySelector<HTMLElement>('#modal.on #sheet');
  if (!panel || event.key !== 'Tab') return;
  const items = Array.from(
    panel.querySelectorAll<HTMLElement>(
      'a[href],button:enabled,input:enabled,select:enabled,textarea:enabled,[tabindex="0"]',
    ),
  ).filter((el) => el.getClientRects().length > 0);
  const first = items[0],
    last = items[items.length - 1];
  if (!first) {
    event.preventDefault();
    panel.focus();
    return;
  }
  const active = document.activeElement;
  if (active === panel || !panel.contains(active) || active === (event.shiftKey ? first : last)) {
    event.preventDefault();
    (event.shiftKey ? last : first).focus();
  }
}
function campaignSummary() {
  const available = E.campaignCash(S);
  return `<div class="rw-reserve"><span>Cash <b>${money(S.cash)}</b></span>${S.ap > 0 ? `<span>Overdue bills <b>${money(S.ap)}</b></span><span>Available <b>${money(available)}</b></span>` : ''}</div>`;
}
function campaignButton(action: 'expand' | 'attack', i: number, cost: number) {
  const left = E.campaignCash(S) - cost;
  return `<div class="rw-spend"><button class="btn" data-act="${action}" data-v="${i}" ${left < 0 ? 'disabled' : ''}>${money(cost)}</button><small>${left < 0 ? money(-left) + ' short' : money(left) + ' left'}</small></div>`;
}
const queueFull = () => busy() >= S.builders && Campus.queue(S).length >= Campus.queueLimit;
/* One message per sheet. The build sheet used to open with up to five notices stacked above the list of buildings.
   It now shows the one that matters most right now (no free builder, then a key building this business is missing,
   then the queue, then what is next on campus) and folds the rest away, one tap from view. */
function buildNotices(bc: any) {
  const out: string[] = [],
    full = busy() >= S.builders,
    q = queuePanel();
  if (full)
    out.push(
      `<p class="hire-tip"><b>All builders are busy.</b> ${S.builders < 3 ? `Queue up to three jobs across your cities. Pay now to reserve a plot, or hire another crew.</p><button class="btn" data-act="builder">Hire a builder · ${money(E.builderCost())}</button>` : 'Queue up to three paid jobs. They start in order.</p>'}${q}`,
    );
  if (!full && q) out.push(q);
  const outlook = campusOutlook();
  if (outlook) out.push(outlook);
  if (!out.length) return '';
  const rest = out.slice(1);
  return (
    out[0] +
    (rest.length
      ? `<details class="fold"><summary>More about this plot<span>${rest.length} more note${rest.length === 1 ? '' : 's'}</span></summary>${rest.join('')}</details>`
      : '')
  );
}
function queuePanel() {
  const orders = Campus.queue(S);
  if (!orders.length) return '';
  return `<div class="hire-tip"><b>Construction queue · ${orders.length}/${Campus.queueLimit}</b>
 ${orders.map((b: any, i: number) => `<div style="margin-top:6px">${i + 1}. ${esc(bname(b.t))} · L${b.lvl + 1} · ${esc(cityOf(b.i))} · ${b.duration}s ${undoBtn('build', b.i)}</div>`).join('')}
 <small>Already paid. The next free crew starts automatically.</small></div>`;
}
/* ---------- first customer, from the garage to the main office ---------- */
function referralCard(compact = false) {
  const q = E.referralInfo();
  if (!q) return '';
  const title = q.done ? 'Three cities connected' : q.title;
  const marks = [0, 1, 2].map((i) => `<i class="${i < q.stage ? 'earned' : ''}"></i>`).join('');
  const heading = `<span class="rw-chain-title">Receipt #001 · ${esc(q.buyer)}<span aria-label="${q.stage} of 3 introductions completed">${marks}</span></span>`;
  if (compact) {
    const hint = q.done
      ? fmt(q.total) + ' customers referred'
      : !q.ready
        ? 'Open city ' + q.cities
        : q.active
          ? q.good + '/' + q.months + ' good months · ' + (q.reason || 'On track')
          : S.referrals?.target
            ? 'Choose a new lead'
            : 'Choose a lead';
    return `<button class="rw-chain" data-act="referralHQ">${heading}<b>${esc(title)}</b><small>${esc(hint)} →</small></button>`;
  }
  const note = q.note ? `<p>${esc(q.note)}</p>` : '';
  if (q.done)
    return `<section class="rw-chain">${heading}<b>${title}</b>${note}<p>${fmt(q.total)} customers started with one introduction. All three HQ banners are up.</p></section>`;
  const lead = q.lead,
    key = q.stage + '|' + S.mi + '|' + q.target + '|';
  const action = !q.ready
    ? `<button class="btn alt sm" data-act="world">Expand to ${q.cities} cities</button>`
    : q.active
      ? `<small>${esc(q.name)} leads · ${q.good}/${q.months} good months · Next review at close</small>`
      : `<div class="rw-chain-actions">
  ${lead ? `<button class="btn sm" data-act="referralStart" data-v="${esc(key + lead.id)}" ${lead.trust < 55 ? 'disabled' : ''}>${esc(lead.name)} · ${lead.trust < 55 ? 'Needs 55 trust (' + lead.trust + '/55)' : 'Leads it'}</button>` : ''}
  <button class="btn alt sm" data-act="referralStart" data-v="${key}founder" ${(E.energyInfo()?.you ?? S.morale) <= 5 ? 'disabled' : ''}>Lead it yourself</button></div>`;
  return `<section class="rw-chain">${heading}<b>${esc(title)} · ${fmt(q.target)} new customers</b>
  <p>Keep service at ${q.minHealth}+ for ${q.months} monthly closes and leave ${fmt(q.target)} places free. Miss a month and progress pauses.</p>
  <p>Service ${q.health}/100 · ${fmt(q.free)} places free · Banner ${q.stage + 1} of 3</p>
  ${note}${action}
  ${q.ready && q.reason ? `<button class="btn alt sm" data-act="${q.free < q.target ? 'bldList' : 'ops'}">${q.free < q.target ? 'Make room for referrals' : 'Improve service'}</button>` : ''}
 </section>`;
}
function campusLink(t?: string) {
  if (!S.clim) return '';
  const jobs = S.campus?.jobs || [];
  return `<button class="btn alt sm" style="min-height:44px;margin:6px 0" data-act="campusOpen" data-v="${t || ''}">Campus projects${jobs.length ? ' · ' + jobs.length + ' running' : ''}</button>`;
}
/* ---------- a shift at the building that needs it ---------- */
/* ---------- the fight for the city: its screens are in turf-screens.ts, its rules in lib/engine/turf.ts ---------- */
/* the fortnight: what the engine says is on the calendar, and which option the founder is placing */
let FNPICK = '',
  FNKEY = '',
  /* the day the open dark store's panel was last drawn for */
  STOREDAY = 0;
const fortnightSeen = () => {
  try {
    return E.fortnightInfo();
  } catch (e) {
    return null;
  }
};
async function fortnightSend(a: any) {
  const cur = S.fn?.cur;
  FNPICK = '';
  await send({ type: 'fortnight', ...a, ...(cur ? { rev: cur.rev } : {}) });
  renderModal();
}
const turfKit = { esc, money, face: (id: string, z: number, n: string) => faceSVG(id, z, '', n) };
/** The streets of the garage (lib/engine/home-ground.ts), or null. */
function homeNow(): any {
  try {
    return E.homeView();
  } catch (e) {
    return null;
  }
}
/* The month has closed: look at what it did to the streets. The next card brings the garage back. Once each, so a founder who
   turns the camera keeps it. */
let STREETSEEN = '';
function watchStreets() {
  const on = !!(S && S.phase === 'garage' && S.out && homeNow() && !homeNow().online && W.on && W.real),
    key = on ? S.co + S.mi : '',
    was = STREETSEEN;
  if (key === was) return;
  STREETSEEN = key;
  if (on && W.goalDist <= WIDEFROM) A.cityView();
  else if (!on && was && W.goalDist > WIDEFROM) A.view();
}
/* a showdown is fought over a place: the camera goes there, and the cards keep to the lower part of the screen */
let TURFCAM = '';
function dockFight(md: any, on: boolean) {
  const v = on ? turfNow() : null,
    b = v?.battle,
    i = b && v.city === vcity() ? v.list.findIndex((d: any) => d.n === b.at) : -1,
    s = i >= 0 && !v.remote && W.on && W.real ? layout(v.city)?.sites[i] : null;
  md.classList.toggle('tf-dock', !!s);
  const key = s ? v.city + b.at + (S.turf?.at ?? '') : '';
  if (key === TURFCAM) return;
  TURFCAM = key;
  if (!s) return;
  W.spotlight = 0;
  W.arrive = null;
  W.turn = VIEW.yaw;
  /* aimed south of the place, so it stands in the part of the screen the cards leave clear */
  W.goal = { x: s.x * 0.8, z: s.z * 0.8 + 34 };
  W.goalDist = WIDEFROM + 12;
  W.goalPitch = VIEW.pitch;
}
function turfNow(): any {
  try {
    return E.turfView(vcity());
  } catch (e) {
    return null;
  }
}
/* the buttons change under the finger from one round to the next: a tap in the first moment was meant for the last screen */
let TURFKEY = '',
  TURFAT = 0;
function turfBattleHTML() {
  const v = turfNow(),
    b = v?.battle,
    key = b ? `${b.at}|${b.st || ''}|${b.no}|${!!b.over}` : '';
  if (key !== TURFKEY) {
    TURFKEY = key;
    TURFAT = Date.now();
    /* a fight in another city is seen in that city */
    if (v && v.city !== vcity() && S.cities.includes(v.city)) {
      VC = v.city;
      if (W.on) W.tkey = '';
      setTimeout(render, 0);
    }
  }
  return turfBattle(v, turfKit);
}
/* The Market: what everybody is in, and (asked for when the page opens) how everybody did */
let MKDATA: any;
function marketSeen(): any {
  try {
    return E.marketView();
  } catch {
    return null;
  }
}
/* what the company becomes: its landmarks and its house stand in the city, beside the flags */
let BEPICK = '';
function becomeNow(): any {
  try {
    return E.becomeView();
  } catch {
    return null;
  }
}
function landmarkSpots(): Spot[] {
  const v = vci() === 0 && S.phase === 'hq' ? becomeNow() : null;
  if (!v?.path) return [];
  const list = turfNow()?.list || [],
    slice = (d: string) => list.findIndex((x: any) => x.id === d),
    /* to the north stands the city's own monument: a landmark there moves further along the street */
    at = (d: string, off: number) => {
      const a = bearing(vcity(), slice(d)) + off,
        /* how far round from due north, to either side */
        n = Math.atan2(Math.sin(a + Math.PI / 2), Math.cos(a + Math.PI / 2)),
        room = hasMap(vcity()) ? 0.52 : 0.37;
      return Math.abs(n) < room ? (n < 0 ? -room : room) - Math.PI / 2 : a;
    },
    paint = (d: string) => TURF_PAINT[list.find((x: any) => x.id === d)?.side || 'open'];
  const out: Spot[] = v.marks
    .filter((m: any) => m.d)
    .map((m: any) => ({
      id: m.id,
      a: at(m.d, 0.26),
      done: m.up ? 1 : 1 - m.left / 6,
      paint: paint(m.d),
      name: m.n.replace(/^A /, ''),
    }));
  out.push({
    id: 'house',
    a: at(v.d, -0.3),
    done: v.left ? 0.5 : 1,
    lvl: v.lvl,
    path: v.path,
    paint: paint(v.d),
    name: v.house,
  });
  return out;
}
function cityLandmarks(R: number) {
  for (const s of landmarkSpots()) {
    const g = landmarkMesh({ T: THREE, box, cyl }, s),
      [x, z] = spotAt(s.a, R),
      lb = label(s.name[0].toUpperCase() + s.name.slice(1), '#7a3514', '#fff3d6', 0.85);
    g.position.set(x, 0.24, z);
    /* the front faces the campus */
    g.rotation.y = Math.atan2(-x, -z);
    lb.position.set(0, s.id === 'house' ? 3.4 + (s.lvl || 1) * 2.6 : 6.6, 0);
    g.add(lb);
    W.wild.add(g);
  }
}
function turfHTML() {
  const v = turfNow();
  return v ? turfStrip(v, turfKit) : '';
}
/* the same two colours as the map and the strip (app/turf.css): yellow is yours, violet is theirs. Not the founder's own
   colour: red or brown would be lost among the brick roofs, and every company would have to learn a different map */
const TURF_PAINT: Record<string, number> = { you: 0xffb52e, rival: 0x6b3fe0, open: 0xf2f4f8 };
/* which side holds the ground at a point of the city on screen, or null when nobody is fighting over it */
function turfSides(): string[] | null {
  const v = S.phase === 'hq' ? turfNow() : null;
  return v && !v.remote && v.city === vcity() ? v.list.map((d: any) => d.side) : null;
}
/* a tall flag in every district: a square one is yours, a swallow-tail is theirs, half-mast is contested */
function turfFlags(R: number) {
  const v = turfNow();
  if (!v || v.city !== vcity()) return;
  v.list.forEach((d: any, i: number) => {
    if (d.locked) return;
    const a = bearing(v.city, i),
      k = (R + 5.6) / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))),
      g = new THREE.Group(),
      col = TURF_PAINT[d.side];
    g.add(cyl(0.11, 0.16, 9.6, 0xe9edf4, 0, 4.8, 0, 6), cyl(0.24, 0.24, 0.24, 0xffd98a, 0, 9.7, 0, 8));
    if (d.side === 'you') g.add(box(4.2, 2.6, 0.1, col, 2.2, 8.1, 0));
    else if (d.side === 'rival')
      g.add(
        box(2.7, 2.6, 0.1, col, 1.45, 8.1, 0),
        box(1.5, 0.85, 0.1, col, 3.5, 8.97, 0),
        box(1.5, 0.85, 0.1, col, 3.5, 7.23, 0),
      );
    else g.add(box(2.4, 1.5, 0.1, col, 1.3, 5.9, 0));
    /* turned to the camera's usual corner, so a flag is never seen edge-on */
    g.rotation.y = 0.56;
    g.position.set(Math.cos(a) * k, 0.2, Math.sin(a) * k);
    const lb = label(d.n, d.next ? '#ffffff' : '#1f2a3d', d.next ? '#1f2a3d' : '#ffffff', 0.95);
    lb.position.set(0, 10.9, 0);
    g.add(lb);
    W.wild.add(g);
    (W.nearTags = W.nearTags || []).push(g);
  });
}
function servicePrompt() {
  const q = E.serviceInfo()?.offer;
  if (!q) return '';
  return `<button type="button" class="rw-visit" data-act="visitShift">
  <span>Service ${q.health}/100</span><b>Cover shift · ${esc(bname(q.site))} ↗</b></button>`;
}
/* Inside the works: the building this company's operating decision belongs to (lib/engine/works.ts). What is waiting
   there, how last month's work went, and the way in to decide this month's. */
/* Who works in this building, by name (people-here.ts), with anyone given standing work there: the acting COO minding
   the dark store is shown at the store, whatever their own job is. */
function storeMinderNow(): { pid: string; name: string; note: string } | null {
  try {
    const coo: any = (E.mandateInfo() || []).find((m: any) => m.key === 'coo' && m.minds && m.pid);
    return coo ? { pid: String(coo.pid), name: coo.name || '', note: coo.note || '' } : null;
  } catch {
    return null;
  }
}
function whoHere(b: any) {
  let works: any = null;
  try {
    works = E.worksInfo();
  } catch {}
  const here = S.b.filter((x: any) => x.lvl > 0 && cityOf(x.i) === cityOf(b.i)),
    city = cityOf(b.i) || S.city,
    list = peopleAt(namedIn(S, city), here, works?.i, b.i),
    minder = works && works.i === b.i && S.sector === 'qcom' ? storeMinderNow() : null,
    /* whoever is in charge of the works is shown at the works too, whatever their own job is (in-charge-here.ts) */
    head = !minder && works && works.i === b.i ? chargeNow() : null,
    top = b.lvl > 0 && !minder && !head ? headNow(b.t) : null,
    /* the head of the sales office or of marketing is at the one in their own city, when it has one */
    at = top ? whoWhere(S)[top.pid] : '',
    chief = top && (at === city || !S.b.some((x: any) => x.t === b.t && x.lvl > 0 && cityOf(x.i) === at)) ? top : null,
    m = minder || head || chief;
  if (m && !list.some((p) => p.id === m.pid)) {
    const p = (S.ppl || []).find((x: any) => x.id === m.pid && !x.gone);
    if (p) list.unshift({ id: p.id, n: p.n, role: p.role, trust: Math.round(p.trust ?? 50), tr: p.tr || '' });
  }
  return peopleHere(
    list,
    { esc, job: rn },
    m
      ? { pid: m.pid, what: minder ? 'Minding the shelves' : chief ? 'At its head' : 'In charge here', note: m.note }
      : null,
  );
}
/* Who is in charge of the works (lib/engine/in-charge.ts): inside that building, who holds the job, what each named
   person would give and cost there, and the way to put someone in or take them off (in-charge-here.ts). */
function chargeNow(): { pid: string; name: string; note: string } | null {
  try {
    const h: any = (E as any).chargeInfo()?.holder;
    return h && h.started ? { pid: String(h.pid), name: h.name || '', note: h.n || '' } : null;
  } catch {
    return null;
  }
}
function chargeAt(b: any) {
  try {
    const works: any = E.worksInfo();
    return works && works.i === b.i ? chargeHere((E as any).chargeInfo(), S.mi, { esc }) : '';
  } catch {
    return '';
  }
}
/* Who is at the head of the sales office or of marketing (lib/engine/office-heads.ts), inside each building of that
   kind, in the same panel as the works. */
function headNow(t: any): { pid: string; name: string; note: string } | null {
  try {
    const h: any = (E as any).headInfo(t)?.holder;
    return h && h.started ? { pid: String(h.pid), name: h.name || '', note: h.n || '' } : null;
  } catch {
    return null;
  }
}
function headAt(b: any) {
  if (!b.lvl || (b.t !== 'sales' && b.t !== 'mkt')) return '';
  try {
    return chargeHere((E as any).headInfo(b.t), S.mi, { esc }, headJob(b.t, bname(b.t)));
  } catch {
    return '';
  }
}
/* The fortnight's work that is done in this building (fortnight-here.ts), with a way to start it from here. */
function fortnightAt(b: any) {
  let works: any = null,
    fn: any = null;
  try {
    works = E.worksInfo();
    fn = fortnightSeen();
  } catch {}
  const here = S.b.filter((x: any) => x.lvl > 0 && cityOf(x.i) === cityOf(b.i));
  return (
    fortnightHere(fn, workAt(fn, here, works?.i, b.i), { esc, money }) +
    fortnightDone(fn, didAt(fn, here, works?.i, b.i), { esc, money })
  );
}
/** The buildings of a city with fortnight work nobody has placed yet (fortnight-here.ts). */
function fortnightWaiting(city: any) {
  try {
    const fn = fortnightSeen();
    if (!fn) return [];
    const here = S.b.filter((x: any) => x.lvl > 0 && cityOf(x.i) === city);
    return waiting(fn, here, E.worksInfo()?.i);
  } catch (e) {
    return [];
  }
}
function worksPanel(b: any) {
  const w: any = E.worksInfo();
  if (!w || w.i !== b.i) return '';
  const last = w.last
    ? `<p class="${w.sign === 'trouble' ? 'works-bad' : 'muted'}">Last month · ${esc(w.last.label)} · ${esc(w.last.summary)}</p>${w.sign === 'trouble' && w.last.lesson ? `<p class="muted">${esc(w.last.lesson)}</p>` : ''}`
    : '';
  return `<section class="works ${w.sign}"><small>${w.own ? 'This month’s work is decided here' : `Done from here until you build the ${esc(bname(w.want))}`}</small><b>${esc(w.title)}</b><p>${esc(w.metric)} · ${fmt(w.carry)} ${esc(w.unit)}</p>${last}${w.booked ? `<p>This month is booked · ${esc(w.booked)}</p>` : ''}${w.sign === 'short' ? `<p class="works-bad">Today · ${esc(w.now)}</p>` : ''}<button class="btn${w.booked ? ' alt' : ''}" style="min-height:44px" data-act="ops">${w.booked ? 'See this month’s work' : 'Decide this month’s work'}</button></section>`;
}
/* Each building holds the part of running the company that is done there. These are the game's existing screens (the
   founder's fortnight, the key customers, the roadmap), shown inside the building they belong to as well as where
   they were. Nothing about them changes; a founder who walks into the sales office finds the customers there. */
function roomPanel(b: any) {
  const kind = roomOf(b);
  if (kind === 'fortnight') return fortnightRoom(fortnightStrip(fortnightSeen(), turfKit));
  if (kind === 'customers') return accountsHTML();
  if (kind === 'roadmap') return launchHTML();
  return '';
}
function servicePanel(plot?: number) {
  const s = E.serviceInfo();
  if (!s) return '';
  const q = s.offer,
    shift = s.shift,
    last = s.outcome;
  if (plot != null && plot !== (q?.plot ?? shift?.plot)) return '';
  const risk = s.extraChurn
    ? `Repeated strain adds ${s.extraChurn}% of base churn and cuts IPO demand by ${s.bookDiscount} points.${s.backlog ? ' The backlog blocks a winning handover. Without a listing-quality profit record, private equity offers a rescue sale only. Close once at 60+ service to clear the backlog.' : ' Close at 60 or higher to recover.'}`
    : s.misses
      ? 'Another close under 60 will raise churn and reduce IPO demand.'
      : 'Two closes under 60 raise churn and reduce IPO demand.';
  const result = last
    ? `<blockquote>${last.name ? '<b>' + esc(last.name) + '</b> ' : ''}${esc(last.line)}</blockquote>`
    : '';
  const status = shift
    ? `<strong>${shift.paid ? 'Backup booked' : esc(shift.name) + ' is covering'} · +18 until close</strong>`
    : '';
  if (plot == null)
    return `<section class="rw-shift">${result}${status}<p>${risk}</p>${q ? servicePrompt() : ''}</section>`;
  if (!q) return `<section class="rw-shift" role="status">${status}<p>Service ${s.health}/100 · ${risk}</p></section>`;
  const key = q.plot + '|' + q.month + '|' + (q.who || '') + '|';
  const available = S.cash - q.fee >= Math.max(0, Math.round(burn()));
  const worker = q.name ? esc(q.name) : '';
  return `<section class="rw-shift">
  ${result}<strong>Service ${q.health} → ${q.after} this month</strong>
  <p>${q.after < 60 ? 'A shift alone won’t get you to 60. ' : ''}${risk}</p>
  <button class="btn" data-act="coverService" data-v="${esc(key)}${q.fee}|paid" ${available ? '' : 'disabled'}>Book backup · ${money(q.fee)}${worker ? ' · ' + worker + ' +3 trust' : ''}</button>
  ${available ? '' : '<small>Keep one month of costs in reserve.</small>'}
  ${q.canAsk ? `<button class="btn alt" data-act="coverService" data-v="${esc(key)}0|late">Ask ${worker} to stay late · −6 trust</button><small>No fee. Give ${worker} the next two months off late shifts.</small>` : worker ? '<small>' + worker + ' needs 55 trust and two months between late shifts.</small>' : ''}
 </section>`;
}
function campusOutlook() {
  const sites = E.upcomingSites();
  const report = S.returnReport;
  return (
    (report
      ? `<details class="lesson"><summary>Last time away · ${report.mins} min</summary><ul>${report.items.map((s: string) => `<li>${esc(s)}</li>`).join('')}</ul><p>Company months paused. Your decisions are still yours.</p></details>`
      : '') +
    (sites.length
      ? `<section class="hire-tip"><b>Next on campus</b>${sites.map((site) => `<p>${esc(site.name)} · HQ ${site.need} · ${site.left} upgrade${site.left === 1 ? '' : 's'} to go</p>`).join('')}</section>`
      : '')
  );
}
function campusPage(t?: string) {
  const all = E.campusOptions();
  const items = all
    .filter((p) => !t || p.site.includes(t))
    .sort((a, b) => Number(!!b.active) - Number(!!a.active) || Number(!!a.lock) - Number(!!b.lock));
  const plan = airReadiness(S, cap());
  const cards = items
    .map((p) => {
      const done = p.role && p.rank;
      const label = done ? (p.enabled ? 'Pause' : 'Deploy') : p.lock || 'Start · ' + money(p.price);
      const missing = done && !p.enabled && !st(p.role);
      const disabled = done ? !p.enabled && (missing || S.cash < p.fee) : !!p.lock || S.cash < p.price;
      const remaining = p.active ? Math.max(0, Math.ceil(p.active.at - S.clock)) : 0;
      const sites = p.site.filter(E.bOK).map(bname).join(' / ');
      return `<section style="margin:10px 0;padding:14px;border:1px solid #839dc344;border-radius:14px;background:#829ac10b">
    <small style="color:#ffc466">${esc(p.name)} · ${esc(sites)}${p.level ? ' L' + p.level : ''}</small>
    <div style="font-size:18px;font-weight:700;margin:6px 0">${esc(p.title)}${p.rank && !p.role ? ' · Tier ' + p.rank : ''}</div>
    <div class="muted">${esc(p.detail)}${p.role ? ' Needs a ' + esc(rn(p.role)) + '. ' + money(p.fee) + '/month while active.' : ''}${p.target ? ' Next up · ' + esc(p.target.n) : ''}</div>
    ${
      p.active
        ? `<progress style="width:100%;accent-color:#ffbc4f" value="${Math.max(0, p.active.seconds - remaining)}" max="${p.active.seconds}"></progress><small>${esc(clkLeft(remaining))} remaining</small>`
        : `<div class="row" style="margin-top:10px;align-items:center;flex-wrap:wrap">
      <button class="btn ${disabled || p.enabled ? 'alt' : ''}" style="min-height:44px" data-act="campusStart" data-v="${p.id}" ${disabled ? 'disabled' : ''}>${esc(missing ? 'Hire a supervisor' : label)}</button>
      <small>${done ? (p.enabled ? (st(p.role) ? 'Active' : 'Waiting for supervisor') : 'Trained') : p.lock ? '' : p.seconds + 's'}</small></div>`
    }
   </section>`;
    })
    .join('');
  return `<h2>Campus projects</h2>${campusOutlook()}<p class="muted">Teams work in parallel across your cities. Each facility type runs one project at a time.</p>
 ${plan ? `<div class="hire-tip">Podcast bookings · ${plan.served}/${plan.target} ready<br>Free capacity ${fmt(plan.free)} · Team limit ${fmt(plan.team)}<br>${esc(bname(S.broadcast.facility))} and ${esc(rn(S.broadcast.role))} hires improve coverage.</div>` : ''}
 ${S.campus?.last ? `<p>${esc(S.campus.last)}</p>` : ''}
 <div class="row" style="flex-wrap:wrap">${t ? campusLink() : ''}<button class="btn alt sm" data-act="bldList">Buildings</button>${E.industryInfo() ? '<button class="btn alt sm" data-act="ops">Operations</button>' : ''}<button class="btn alt sm" data-act="campusRoad">Product roadmap</button>${E.chainInfo(S) ? '<button class="btn alt sm" data-act="chain">Suppliers</button>' : ''}<button class="btn alt sm" data-act="cityMenu">New city</button></div>
 ${cards}<button class="btn alt" data-act="close">Close</button>`;
}

/* ---------- modals: every pop-up, by kind (the server's in S.pending, local ones in LM) ---------- */
let pendingShow = 0;
/* Inbox, Company and Finances stay open to you while a decision is waiting (they used to do nothing) */
const LOOKABLE = new Set(['inbox', 'depts', 'fin', 'team']);
let CHECKING = false;
/* A decision that arrives by itself while you are on one of those pages waits behind it, with the way to it at the top:
   it used to take the page away in the middle of a hire. One your own move brought up still opens at once.
   SHOWN: what the sheet last drew. OWNMOVE: a move of yours that may bring a decision is being answered. */
let SHOWN: any = null,
  OWNMOVE = false;
const waitsBehind = () =>
  !CHECKING && !OWNMOVE && !!LM && SHOWN === LM && LOOKABLE.has(LM.k) && S?.pending?.k === 'event';
const lookFirst = () => {
  CHECKING = !!(S && S.pending);
};
const backToDecision = () => {
  const P = S?.pending,
    t = typeof P?.e?.title === 'string' ? P.e.title : '';
  return `<button class="btn look-back" data-act="close"><span>Back to your decision</span>${t ? `<small>${esc(t)}</small>` : ''}</button>`;
};
function renderModal() {
  noteGuard();
  if (S && !E.countryReady(S.country)) return;
  setTimeout(() => {
    try {
      const op = !!$('#modal.on');
      document.body.classList.toggle('sheet-open', op);
      if (op) pauseMilestone();
      else if (CELQ.length) setTimeout(showMilestone, 400);
    } catch (e) {}
  }, 0);
  {
    const P = S && S.pending;
    if (!LM && P && P.k === 'evout' && P.r && !P.r.raise && !P.r.city && NOTED !== P) {
      /* show each result once, even if a later server answer still carries it */ const key =
        'evout:' + (P.id ? (S.co || '') + '#' + P.id : String(P.r.luck || '') + String(P.r.t || ''));
      const again = NOTEDK === key || NOTESEEN.has(key);
      NOTED = P;
      NOTEDK = key;
      NOTESEEN.add(key);
      if (!again && S.phase !== 'over') noteShow(P);
      send({ type: 'dismiss' });
      return;
    }
    /* the daily stand-up is good news, not a decision: a notice, not a popup */ if (
      !LM &&
      P &&
      P.k === 'daily' &&
      NOTED !== P
    ) {
      NOTED = P;
      const dk = 'daily:' + P.n;
      if (!NOTESEEN.has(dk)) {
        NOTESEEN.add(dk);
        noteShow({ r: { luck: 'Daily stand-up.', t: `Day ${P.n}: morale +${P.mo || 5}, hype +${P.hy || 5}.` } });
      }
      send({ type: 'dismiss' });
      return;
    }
  }
  const md = $('#modal'),
    sh = $('#sheet'),
    /* your own pages can be opened over a decision, to check the numbers before answering it */
    arrived = waitsBehind(),
    looking = !!((CHECKING ||= arrived) && S && S.pending && LM && LOOKABLE.has(LM.k)),
    M = looking ? LM : (S && S.pending) || LM;
  if (!md || !sh || !MOUNTED) return;
  SHOWN = M;
  if (M) fnSheet(M.k);
  const wasOpen = md.classList.contains('on');
  if (!M) {
    md.classList.remove('on', 'rw-screen', 'rw-still');
    dockFight(md, false);
    sh._h = '';
    if (pendingShow) {
      const anchor =
        W.on && !RM && S?.phase === 'hq' && S.b.find((b: any) => b.t === 'hq' && Math.floor(b.i / PLOT) === vci());
      if (anchor) {
        const [x, z] = tilePos(anchor.i);
        skyShow(x, z);
        if (pendingShow === 2 && !LOWQ) {
          skyShow(x - 4, z);
          skyShow(x + 4, z);
        }
      }
      pendingShow = 0;
    }
    if (wasOpen && modalOpener?.isConnected) modalOpener.focus({ preventScroll: true });
    modalOpener = null;
    return;
  }
  const entering = !wasOpen || sh.dataset.room !== M.k;
  if (!wasOpen) modalOpener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  const film = M.k === 'listed' || M.k === 'unlock' || (M.k === 'goal' && M.raise >= 1e7);
  md.classList.toggle('rw-screen', film);
  if (entering || !film) md.classList.remove('rw-still');
  sh.dataset.room = M.k;
  md.classList.add('on');
  dockFight(md, M.k === 'turf' && LM !== M);
  let h = '';
  if (M.k === 'gloss') h = glossHTML(M.t);
  else if (M.k === 'months') h = monthsHTML();
  else if (M.k === 'extras')
    h = `<h2>Challenges and extras</h2><div class="choices">
  <button class="btn alt" data-act="compete">Compete with friends</button>
  <button class="btn alt" data-act="badges">Badges · ${(S.ach || []).length}/${ACH.length}</button>
  ${ME ? `<button class="btn alt" data-act="missions">Missions</button><button class="btn alt" data-act="shop">Shop · ${ME.wallet.gems} gems</button>` : ''}
  </div><button class="btn" data-act="close">Back to company</button>`;
  else if (M.k === 'career') h = careerHTML();
  else if (M.k === 'recap') h = memoryFilmHTML(M.i);
  else if (M.k === 'wrapped')
    h = `${companyStory()}${wrappedHTML() || '<p>Your story starts after your first decisions.</p>'}<div class="row"><button class="btn alt" data-act="close">Close</button></div>`;
  else if (M.k === 'wait') {
    const m = E.monthsInfo(now());
    h = m.on && !m.ok ? waitHTML(m) : monthsHTML();
  } else if (M.k === 'brand') {
    const b: any = E.brandInfo(S);
    h = `<h2>Your brand</h2><p class="muted">Your colour and mark go on your HQ and on your company's front page.</p><div class="brand-prev" style="--bc:${b.color}"><span>${esc(b.mark)}</span><b>${esc(S.co)}</b></div><p><b>Colour</b></p><div class="brand-row">${b.colors.map((c: any, i: any) => `<button class="sw ${i === b.c ? 'on' : ''}" style="background:${c}" data-act="brandSet" data-v="${i}.${b.e}" aria-label="Colour ${i + 1}" aria-pressed="${i === b.c}"></button>`).join('')}</div><p><b>Mark</b></p><div class="brand-row">${b.marks.map((m: any, i: any) => `<button class="mk ${i === b.e ? 'on' : ''}" data-act="brandSet" data-v="${b.c}.${i}" aria-pressed="${i === b.e}">${esc(m)}</button>`).join('')}</div><button class="btn" style="margin-top:12px" data-act="close">Done</button>`;
  } else if (M.k === 'teamco') h = teamModalHTML();
  else if (M.k === 'shareimg') h = shareImgHTML();
  else if (M.k === 'day') h = dayHTML();
  else if (M.k === 'offer') h = offerHTML(M);
  else if (M.k === 'vote') {
    const v = S.vote;
    h = !v
      ? `<h2>No open vote</h2><p>The founders have decided.</p><div class="row"><button class="btn" data-act="close">OK</button></div>`
      : `<h2>Founders' vote</h2><p><b>${esc(v.byName)}</b> proposes: <b>${esc(v.label)}</b>.</p><p class="muted">${(v.yes || []).length} agree, ${(v.no || []).length} disagree so far. A majority decides; if the founders are split, the CEO has the final say.</p>${TEAMINFO && TEAMINFO.voted ? '<p>You have voted. Waiting for the others.</p><div class="row"><button class="btn alt" data-act="close">Close</button></div>' : `<div class="row"><button class="btn alt" data-act="teamVote" data-v="1">Agree</button><button class="btn alt" data-act="teamVote" data-v="0">Disagree</button></div>`}`;
  } else if (M.k === 'compete')
    h =
      ME && !ME.guest
        ? competeHTML()
        : `<h2>Compete</h2><p>Race your friends: start a league, share the link, and see who grows their company fastest each season.</p><p class="muted">Save your progress with a free account to join leagues.</p><div class="row"><a class="btn" href="/login">Create a free account</a><button class="btn alt" data-act="close">Not now</button></div>`;
  else if (M.k === 'unlock') {
    const focus = campusFocus();
    h = `<h2>${esc(S.co)} has a campus</h2>${campusKeys(S, esc, money)}${storyVoice('campus')}
 <p>${focus ? '<b>' + esc(focus.title) + '</b> · ' + esc(focus.detail) : 'Open your HQ to see how many people you can hire and which buildings you can upgrade.'}</p>
 <div class="row sheet-go"><button class="btn" data-act="close">Explore campus</button></div>
 <details class="lesson"><summary>How to grow from here</summary>
 <p>Collect from sales and marketing buildings. Watch the capacity of ${esc(bname('farm'))} before spending more on growth.</p>
 <p>New hires serve notice before they join. Allow for their monthly payroll. Check the Playbook for filings.</p>
 <p>Investor rounds can fund new cities but reduce ownership. You can also build toward a sale, a profitable handover or market leadership.</p></details>`;
  } else if (M.k === 'goal')
    h = `${film ? '' : turningPoint('round', M.raise)}<h2>${esc(M.g.n)} closed!</h2>${storyVoice('stage-' + S.goal)}<p>${M.inv ? esc(M.inv) + ' wired' : 'Investors wired'} ${money(M.raise)}${M.govt ? ' as a convertible debenture (it converts to shares at your next priced round)' : ` at a ${money(M.v)} post-money valuation`}. You now own ${S.own}%.</p>${M.down ? '<p class="red">This was a down round. Anti-dilution clauses moved some of your shares to earlier investors.</p>' : ''}${S.cap ? `<button class="btn alt sm" data-act="captable">See the cap table</button>` : ''}${M.v >= UNICORN ? '<p><b>You are officially a unicorn.</b></p>' : ''}<p class="muted">Spend it on people, cities, capacity and defence. Bigger rivals are coming.</p><div class="row"><button class="btn" data-act="close">Back to campus</button></div>`;
  else if (M.k === 'pitch') {
    const q = M.qs[M.step];
    const speaker = M.inv ? partnerCard(M.inv, M) : '';
    const notes = speaker ? M.notes.filter((n: string) => !n.startsWith('Partner meeting at ')) : M.notes;
    h = decide(
      'pitch' + M.step,
      `<span class="muted">${
        M.g.ipo
          ? 'IPO: DRHP and roadshow'
          : speaker
            ? esc(M.g.n)
            : M.inv
              ? `${esc(M.g.n)} · meeting ${(() => {
                  const L = Object.values((S.fr && S.fr.inv) || {}).filter((x: any) => x && x.pitched).length;
                  return L > 1 ? L + ' with ' : 'with ';
                })()}${esc(invN(M.inv))}`
              : M.g.n + ' pitch'
      } · question ${M.step + 1} of ${M.qs.length}</span>${speaker}${q.who ? `<p class="muted"><b>${esc(q.who)}</b></p>` : ''}<h2>${esc(q.q)}</h2><div class="partner-status"><span>${M.g.ipo ? 'Market' : 'Investor'} confidence</span><b>${Math.round(M.conf)}</b></div><div class="prog"><i style="width:${Math.max(0, Math.min(100, M.conf))}%"></i></div>${notes.length ? `<p class="muted">${notes.map((n: string) => esc(n)).join(' · ')}</p>` : ''}`,
      `<div class="choices">${q.a.map((a: any, i: any) => `<button class="btn alt" data-act="pa" data-v="${i}"><span>${esc(a[0])}</span></button>`).join('')}</div>`,
    );
  } else if (M.k === 'pitchfail')
    h = `<h2>No term sheet</h2><p>Confidence ended at ${M.conf}. They liked you, but "it's a bit early for us". Grow, then try again in a minute.</p><button class="btn" data-act="close">Back to work</button>`;
  else if (M.k === 'term') {
    const v = M.val;
    h = M.g.ipo
      ? `${priceBook(E.bookInfo(), PRICEAT, S.co, S.own, { esc, money })}${(() => {
          const b = E.ipoBook(M.conf);
          return b.cov < 1 && b.why.length
            ? `<p class="bad">Orders are thin, because ${esc(b.why.slice(0, 2).join(' and '))}.</p>`
            : '';
        })()}<button class="btn alt" style="margin-top:10px" data-act="walk">Go home, and come back in three months</button>`
      : `<h2>Term sheet: ${money(v)} valuation</h2><p>Confidence ${M.conf}. How much of the company will you sell?</p><div class="choices">${[12, 20, 30].map((p) => `<button class="btn alt" data-act="term" data-v="${p}">Sell ${p}%<small>Raise ${money((v * p) / (100 - p))} · you keep ${Math.round(S.own * (1 - p / 100) * 10) / 10}%</small></button>`).join('')}</div><button class="btn alt" style="margin-top:10px" data-act="walk">Walk away</button>`;
  } else if (M.k === 'chain') {
    h = chainHTML();
  } else if (M.k === 'team') {
    const room = deskRoom(),
      full = !room.hq && !room.city;
    h = `<h2>Hire your team</h2>${!room.hq && !full ? '<div class="hire-full">HQ is full. Branch desks are available for local roles only.<button class="btn sm" data-act="bldList">Add HQ capacity</button></div>' : ''}${full ? `<div class="hire-full"><b>All ${seats()} desks are full.</b> ${hqL() >= 7 ? 'A team floor on your tower adds eight desks. Upgrading a city office adds some too.' : 'Upgrade HQ or a city office, or open a work building, to hire anyone else.'}<button class="btn sm" data-act="bldList">See buildings</button></div>` : ''}${E.staffN() > 0 ? `<p class="hire-tip"><b>${fmt(heads() + E.staffN())} people work at ${esc(S.co)}.</b> You choose ${fmt(heads())} of them, the key hires at the desks below. The other ${fmt(E.staffN())} are the wider team in operations, sales and support. They come and go with your revenue, do not use desks, and are already in payroll (${money(E.staffCost())} a month).</p>` : ''}${seatsHTML()}<p class="hire-sum">Key hires: ${heads()} of ${seats()} desks filled${S.pend.length ? `, ${S.pend.length} serving notice` : ''} · payroll ${money(payroll())}/month</p><div class="fn">${(() => {
      return fnFold(
        'How hiring works',
        'Fees, notice and desks',
        `${E.staffN() > 0 ? `<p>Beyond these key hires, a company your size also employs about <b>${fmt(E.staffN())} more people</b> in operations, sales and support. Their pay, ${money(E.staffCost())} a month, is included in payroll automatically.</p>` : ''}<p>The hiring fee covers the recruiter and a laptop. New hires join after a ${E.noticeSecs() >= 60 ? Math.round(E.noticeSecs() / 60) + '-minute' : E.noticeSecs() + '-second'} notice period (about 90 days in real life).</p><p>HQ seats your central team; work buildings (a Dev Lab, Sales Office, Marketing Tower, Support Hub or Legal Cell) add a desk there for their own role. Each city office seats that city's own team.</p>`,
      );
    })()}</div><div class="blist">${(() => {
      return Object.keys(ROLES)
        .filter((r) => E.rOK(r))
        .sort((a, b) => (b === M.want ? 1 : 0) - (a === M.want ? 1 : 0));
    })()
      .map((r) => {
        const R2 = ROLES[r],
          c = hireCost(r),
          np = S.pend.filter((p: any) => p.r === r).length,
          /* seconds of game clock until the first of them starts (a month is 120) */
          joinsIn = np
            ? Math.max(0, Math.min(...S.pend.filter((p: any) => p.r === r).map((p: any) => p.at)) - S.clock)
            : 0,
          noDesk = !room.hq && !(CITYR.includes(r) && room.city),
          dis = S.cash < c || noDesk || (R2.max && st(r) + np >= R2.max),
          sp = dis ? null : spendOf('hire', r);
        const why = noDesk
          ? !CITYR.includes(r)
            ? 'Needs an HQ desk'
            : 'No free desk'
          : R2.max && st(r) + np >= R2.max
            ? 'At the limit'
            : S.cash < c
              ? `Need ${money(c - S.cash)} more`
              : '';
        /* say less first: a card that gives its reason (needed now, or someone is joining) keeps the description
           under "What changes if they join?"; the others show only what the role does (lib/client/brief.ts) */
        const brief = hireBrief(rdesc(r), !!np);
        return `<div class="bitem hrow"><div class="hrow-i"><div class="hrow-t"><b class="lil">${rn(r)}</b>${np ? `<span class="tag joining">${np} joining</span>` : ''}</div><div class="hrow-m">${st(r) ? `You have ${st(r)}` : 'None yet'} · ${money(E.hiringPreview(r)?.salary ?? E.roleSal(r))} a month each</div>${np ? `<div class="join-why">${np === 1 ? 'One is' : np + ' are'} hired and serving notice. ${np === 1 ? 'They join' : 'The first joins'} ${joinsIn <= 120 ? 'within a month' : `in about ${Math.ceil(joinsIn / 120)} months`}.</div>` : ''}${brief.shown ? `<div class="muted">${brief.shown}</div>` : ''}${payPreview(r, brief.folded)}</div><div class="hrow-a">${st(r) ? `<button class="btn alt" data-act="fire" data-v="${r}" aria-label="Let one ${rn(r)} go">Let one go</button>` : ''}<button class="btn${np ? ' alt' : ''}${dis ? '' : spendCls('hire:' + r, sp)}" data-act="hire1" data-v="${r}" ${dis ? 'disabled' : ''}>${dis ? `<span>${np ? 'Hire one more' : 'Hire'} · ${money(c)}</span>${why ? `<small>${why}</small>` : ''}` : spendLabel('hire:' + r, `${np ? 'Hire one more' : 'Hire'} · ${money(c)}`, sp, 'Hire')}</button></div></div>`;
      })
      .join('')}</div><button class="btn alt" style="margin-top:12px" data-act="close">Done</button>`;
  } else if (
    M.k === 'event' &&
    ((EVSEEN = EVSEEN && EVSEEN.k === (M.e && M.e.title) ? EVSEEN : { k: M.e && M.e.title, at: Date.now() }), true)
  )
    h = MV
      ? `<span class="tag pend">Your move</span><h2 style="margin-top:6px">Playing it out…</h2><p>"${esc(MV)}"</p><div class="dots"><i></i><i></i><i></i></div>`
      : decide(
          M.e.title + '|' + ((S && S.mi) || 0),
          `<span class="muted">${esc(today())}</span>${M.e.live ? ' <span class="tag live">Live this week</span>' : M.e.ai ? ' <span class="tag pend">Written for your company</span>' : M.e.y ? ' <span class="tag">Real event</span>' : ''}${M.e.live && M.e.headline ? `<p class="muted">In the news: ${esc(M.e.headline)}</p>` : ''}<h2>${esc(M.e.title)}</h2>${M.e.why ? `<p class="why">${esc(M.e.why)}</p>` : ''}${M.dl ? cdHTML(M) : ''}${arcHTML(M.e)}<p class="dc-text${M.e.say ? ' dc-say' : ''}" style="font-size:17px">${esc(M.e.text)}</p>`,
          `<div class="choices">${shuf(M.e.c, M.e.title + '|' + ((S && S.mi) || 0))
            .map(
              ([c, i]: any) =>
                `<button class="btn alt" data-act="ev" data-v="${i}"><span>${esc(E.choiceLabel(c))}</span>${gist(c, M.e.c)}${choiceTag(c, undefined, M.e.c)}${E.choiceSpend(c) > Math.max(0, S.cash) ? `<small class="ev-short">More than you have in the bank: this would put you ${money(E.choiceSpend(c) - Math.max(0, S.cash))} into overdraft.</small>` : ''}</button>`,
            )
            .join(
              '',
            )}</div>${aiAvailable && S.aiOn && !M.e.c.some((c: any) => c.sell) ? wildcardBox('emv', 'emove', 'What will you do?') : ''}`,
        );
  else if (M.k === 'need')
    h = `<h2>${esc(M.t)}</h2><p style="font-size:17px">${esc(M.d)}</p><div class="choices">${(M.acts || []).map((a: any, i: any) => `<button class="btn alt" data-act="needGo" data-v="${i}">${esc(a.l)}</button>`).join('')}<button class="btn alt" data-act="close">Not now</button></div>`;
  else if (M.k === 'note') {
    const R = NOTE || { r: { t: '' } };
    h = `<p style="font-size:17px">${esc(R.r.luck ? R.r.luck + ' ' : '')}${esc(R.r.t)}</p>${fxChips(R.r.fx || {}, R.r.side)}${R.learn ? `<div class="learn"><b>💡 In real life</b><p>${esc(R.learn)}</p></div>` : ''}<div class="row"><button class="btn" data-act="close">OK</button></div>`;
  } else if (M.k === 'evout')
    h = `<p style="font-size:17px">${esc(M.r.luck ? M.r.luck + ' ' : '')}${esc(M.r.t)}</p>${fxChips(M.r.fx || {}, M.r.side)}${M.learn ? `<div class="learn"><b>💡 In real life</b><p>${esc(M.learn)}</p></div>` : ''}${othersHTML()}<div class="row">${M.r.raise ? `<button class="btn" data-act="openRaise">Review the term sheet</button>` : ''}${M.r.city ? `<button class="btn" data-act="goCity" data-v="${esc(M.r.city)}">Travel to ${esc(M.r.city)}</button>` : ''}<button class="btn ${M.r.city ? 'alt' : ''}" data-act="close">OK</button></div>`;
  else if (M.k === 'build') {
    const bc = cityOf(M.i);
    h = `<h2>${M.want && B[M.want] ? 'Build: ' + bname(M.want) : 'Build on this plot'}</h2><p class="muted">${esc(bc)}${M.want && B[M.want] ? ' · on a free plot' : ''} · builders free: ${S.builders - busy()} of ${S.builders}</p>${buildNotices(bc)}<div class="blist">${(() => {
      return Object.keys(B).filter((t) => t !== 'hq' && E.bOK(t));
    })()
      .map((t) => {
        const c = cost(t, 1),
          need = B[t].need || 0,
          lock = hqL() < need,
          ok = count(t, bc) < maxN(t, bc) && !lock,
          can = ok && S.cash >= c && !queueFull(),
          sp = can ? spendOf('build', t) : null,
          go = can && !sp?.blocked,
          here = count(t, bc),
          all = count(t),
          have = `${here} of ${maxN(t, bc)} in ${bc}${all > here ? ` · ${all} across all your cities` : ''}${!ok && !lock ? `. ${bc === S.city ? 'Upgrade your HQ' : 'Upgrade the office here'} to build more.` : ''}`;
        return `<div class="bitem${t === M.want ? ' wanted' : ''}">${sprite(t, 1)}<div><b class="lil" style="font-size:17px">${bname(t)}</b><div class="muted bhave">${esc(have)}</div><div class="muted">${bdesc(t)}</div></div><button class="btn${go ? spendCls('build:' + t, sp) : ''}" data-act="build" data-v="${t}" ${go ? '' : 'disabled'}>${can ? spendLabel('build:' + t, (busy() >= S.builders ? 'Queue · ' : '') + money(c), sp, 'Build') : lock ? 'HQ ' + need : ok ? (queueFull() ? 'Queue full' : money(c)) : 'Max'}</button></div>`;
      })
      .join(
        '',
      )}</div>${M.want ? '<p class="muted want-more">Everything else you can build here is listed below it.</p>' : ''}<button class="btn alt" style="margin-top:12px" data-act="close">Cancel</button>`;
  } else if (M.k === 'bld') {
    const b: any = S.b.find((x: any) => x.i === M.i);
    if (!b) {
      LM = null;
      return renderModal();
    }
    const bc = cityOf(b.i),
      br = b.t === 'hq' && bc !== S.city,
      n = b.lvl + 1,
      c = cost(b.t, n),
      p = b.lvl && !b.up ? prod(b) : null,
      mx = n > maxL(b.t, bc);
    h = `<div class="bitem" style="border:0;padding:0">${sprite(b.t, b.lvl)}<div><h2>${bn(b)}</h2><span class="muted">${esc(bc)} · level ${b.lvl} of ${maxL(b.t, bc)}${grownInto(b) ? ' · ' + esc(grownInto(b)) : ''}</span></div><span></span></div>${servicePanel(b.i)}${worksPanel(b)}${aimAt(b)}${prioAt(b)}${whoHere(b)}${chargeAt(b)}${headAt(b)}${troubleAt(b)}${fortnightAt(b)}${roomPanel(b)}${needsHereHTML(b.i)}<p>${br ? 'Your office in ' + esc(bc) + '. Upgrade it to build more here. It can never be bigger than your main HQ.' : bdesc(b.t)}</p>
  ${b.lvl ? campusLink(Campus.projects.some((p) => p.site.includes(b.t)) ? b.t : '') : ''}
  ${b.t === 'hq' && !br ? referralCard() : ''}
  ${b.queued ? queuePanel() : !b.up && !mx && busy() >= S.builders ? '<p class="muted">Pay now to queue. Work starts with the next free crew.</p>' : ''}
  ${b.t === 'farm' && b.lvl === 1 && E.beganIn(b.i) ? `<p class="muted">Where you began: ${esc(E.beganIn(b.i))}. The customers and the name it brought you came along. It does not count as one of these levels.</p>` : ''}
  ${b.t === 'farm' && !mx && stageName(n) ? '<p>Next · ' + stageName(n) + '</p>' : ''}
  ${p ? `<p class="muted">Holding ${p.u === '₹' ? money(b.s) : fmt(b.s) + ' leads'} of ${p.u === '₹' ? money(p.c) : fmt(p.c)} · ${p.u === '₹' ? money(p.r * 60) + '/min' : fmt(p.r * 60) + ' leads/min'}</p>` : ''}
  ${b.up ? `<p><b>${b.lvl ? 'Upgrading' : 'Building'}…</b> ready ${esc(clkLeft(b.up - S.clock))}</p>` : ''}
  <div class="row">${p ? `<button class="btn" data-act="collect" data-v="${b.i}" ${b.s < 1 ? 'disabled' : ''}>Collect</button>` : ''}
  ${b.up || b.queued ? '' : `<button class="btn ${p ? 'alt' : ''}${queueFull() || mx || S.cash < c || spendOf('upgrade', b.i)?.blocked ? '' : spendCls('upgrade:' + b.i, spendOf('upgrade', b.i))}" data-act="upgrade" data-v="${b.i}" ${queueFull() || mx || S.cash < c || spendOf('upgrade', b.i)?.blocked ? 'disabled' : ''}>${queueFull() ? 'Queue full' : mx ? (br ? 'Upgrade main HQ first' : b.t === 'hq' ? 'Complete' : bc !== S.city ? 'Upgrade the office first' : hqL() >= 7 ? 'Add tower floors first' : 'Upgrade HQ first') : spendLabel('upgrade:' + b.i, `${busy() >= S.builders ? 'Queue upgrade' : 'Upgrade'} · ${money(c)} · ${upTime(n)}s`, S.cash < c ? null : spendOf('upgrade', b.i), 'Upgrade')}</button>`}
  <button class="btn alt" data-act="close">Close</button></div>${b.t === 'hq' && b.i < PLOT ? towerPanel() : ''}`;
  } else if (M.k === 'attack')
    h = `<h2>Take on a rival brand</h2><p class="muted">Campaign team power ${attackP()} · Morale ${Math.round(S.morale)}/100 · Product ${Math.round(E.mQual() * 100)}%</p>${campaignSummary()}<div class="blist">${M.rv
      .map((r: any, i: any) => {
        const outlook = E.campaignOutlook(r, false);
        return `<div class="bitem" style="grid-template-columns:minmax(0,1fr) auto"><div><b class="lil" style="font-size:18px">${esc(r.n)}</b><div class="muted">Rival power ${r.p}</div></div>${outlook.gain ? campaignButton('attack', i, r.cost) : '<button class="btn alt sm" disabled>No capacity</button>'}</div>`;
      })
      .join('')}</div><button class="btn alt" style="margin-top:12px" data-act="close">Not now</button>`;
  else if (M.k === 'city')
    h = `<h2>Launch in a new city</h2>${partnerWarning()}<p class="muted">The launch fee is non-refundable. ${M.rv[0]?.audience ? `Targeting ${esc(M.rv[0].audience)}. ` : ''}${S.cities.length} active markets · Team morale ${Math.round(S.morale)}/100 · ${S.vern ? 'Regional language support' : 'Standard language support'}</p>${campaignSummary()}<div class="blist">${
      M.rv.length
        ? M.rv
            .map(
              (r: any, i: any) =>
                `<div class="bitem" style="grid-template-columns:minmax(0,1fr) auto"><div><b class="lil" style="font-size:18px">${esc(r.n)}</b><div class="muted">${esc(r.st || '')} · Tier ${r.tier || 2} · ${esc(r.lang || '')}${r.size ? ` · Market size index ${r.size}` : ''}</div></div>${campaignButton('expand', i, r.cost)}</div>`,
            )
            .join('')
        : '<p>You are live everywhere on the map.</p>'
    }</div><button class="btn alt" style="margin-top:12px" data-act="close">Not now</button>`;
  else if (M.k === 'campus') h = campusPage(M.filter);
  else if (M.k === 'blist') {
    h = buildingsHTML(M);
  } else if (M.k === 'playbook') {
    const groups = [...new Set(REGS.map((r) => r.stage))];
    h = `<h2>The Founder's Playbook</h2>${nextFiling(true)}<p>How to set up a ${esc(/^[A-Z]{2,}/.test(sec().name) ? sec().name : sec().name.toLowerCase())} business in India, in the order most founders do it. Tap any step to see the portal, the documents and the cost.</p>
  ${groups
    .map((g) => {
      const rs = REGS.filter((r) => r.stage === g && rel(r));
      return rs.length
        ? `<h3 class="pbh">${esc(g)}</h3><div class="clist">${rs
            .map((r) => {
              const [t, c] = regStatus(r);
              return `<button class="citem ${c}" data-act="reg" data-v="${r.id}"><b>${esc(r.name)}</b><span>${esc(t)}</span></button>`;
            })
            .join('')}</div>`
        : '';
    })
    .join('')}
  ${
    REGS.some((r) => !rel(r))
      ? `<p class="muted" style="margin-top:12px">Not needed for your business: ${REGS.filter((r) => !rel(r))
          .map((r) => esc(r.name))
          .join(', ')}.</p>`
      : ''
  }
  ${
    (S.album || []).length
      ? `<h3 class="pbh">Founder's album</h3><div class="album">${S.album
          .slice()
          .reverse()
          .map(
            (a: any) =>
              `<div class="alb"><span class="albi">📸</span><b>${esc(castText(a.t))}</b><span class="muted">${esc(dstr(a.mi))}</span></div>`,
          )
          .join('')}</div>`
      : ''
  }<p class="muted">${DISC}</p><button class="btn alt" data-act="close">Close</button>`;
  } else if (M.k === 'reg') {
    const r = RG(M.id),
      [t, c] = regStatus(r),
      miss = (r.req || []).filter((x: any) => !done(x)),
      cost = regCost(r),
      inc = r.id === 'incorp';
    h = `<span class="tag ${c}">${esc(t)}</span><h2 style="margin-top:6px">${esc(r.name)}</h2>
  ${!done(r.id) && !pend(r.id) && !inc && !miss.length ? `<div class="filing-preview">Game fee <b>${money(cost)}</b> · ${S.cash >= cost ? 'Cash after filing <b>' + money(S.cash - cost) + '</b>' : 'Short by <b>' + money(cost - S.cash) + '</b>'}</div>` : ''}
  <dl class="reg"><dt>In the game</dt><dd>${esc(r.game)}</dd>${(() => {
    let o: string[] = [];
    try {
      o = E.regOpens(r.id);
    } catch (e) {}
    return o.length
      ? `<dt>${done(r.id) ? 'What it opened' : 'What it opens for you'}</dt><dd><ul>${o.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></dd>`
      : '';
  })()}</dl>
  <details class="lesson" data-lesson="filing-${esc(r.id)}"><summary>Documents, eligibility and real-world costs</summary>
  <dl class="reg"><dt>What it is</dt><dd>${esc(r.what)}</dd><dt>When you need it</dt><dd>${esc(r.when)}</dd><dt>Where to apply</dt><dd>${esc(r.where)}</dd>
  <dt>What to submit</dt><dd><ul>${r.docs.map((d: any) => `<li>${esc(d)}</li>`).join('')}</ul></dd><dt>Real-world cost and time</dt><dd>${esc(r.real)}</dd></dl></details>
  ${!done(r.id) && !pend(r.id) && !miss.length ? '<label class="row"><input type="checkbox" id="filingQuiz"> Try the optional quiz after filing</label>' : ''}
  <div class="row">${
    done(r.id) || pend(r.id)
      ? ''
      : miss.length
        ? `<button class="btn" data-act="reg" data-v="${esc(firstMissing(r.id))}">Do this first: ${esc(RG(firstMissing(r.id)).name)} →</button>`
        : inc
          ? `<button class="btn" data-act="file" data-v="incorp|pvt" ${S.cash < 15000 ? 'disabled' : ''}>${E.legalNames().pvt === 'Pvt Ltd' ? 'Private limited' : E.legalNames().pvt} · ${money(15000)}</button><button class="btn alt" data-act="file" data-v="incorp|llp" ${S.cash < 8000 ? 'disabled' : ''}>${E.legalNames().llp} · ${money(8000)}</button>`
          : `<button class="btn" data-act="file" data-v="${r.id}" ${S.cash < cost ? 'disabled' : ''}>${r.mo ? 'Apply' : 'Complete'}${cost ? ' · ' + money(cost) : ' · free'}</button>`
  }
  <button class="btn alt" data-act="playbook">Back to Playbook</button><button class="btn alt" data-act="close">Close</button></div><p class="muted">${DISC}</p>`;
  } else if (M.k === 'quiz') {
    const r = RG(M.id);
    h = `<span class="tag ok">${pend(r.id) ? 'Filed' : 'Done'}</span><h2 style="margin-top:6px">Quick check</h2><p style="font-size:17px">${esc(r.q[0])}</p><div class="choices">${r.q[1].map((o: any, i: any) => `<button class="btn alt" data-act="ans" data-v="${i}">${esc(o)}</button>`).join('')}</div><p class="muted">Get it right for +3 hype and +4 morale.</p><div class="row"><button class="btn alt" data-act="close">Skip the question</button></div>`;
  } else if (M.k === 'yearend') {
    h = yearEndHTML(M);
  } else if (M.k === 'qres') {
    const r = RG(M.id);
    h = `<h2>${M.ok ? 'Correct!' : 'Not quite.'}</h2><p style="font-size:17px">The answer is <b>${esc(r.q[1][r.q[2]])}</b>.</p><p>${esc(r.when)}</p>${pend(r.id) ? `<p class="muted">Your application is processing.</p>` : ''}<div class="row"><button class="btn" data-act="playbook">Back to Playbook</button><button class="btn alt" data-act="close">Back to work</button></div>`;
  } else if (M.k === 'dd')
    h = `<h2>Investors' due diligence</h2><p>${M.g.ipo ? 'Before SEBI and the bankers will take your IPO forward' : 'Before investors will send a term sheet'}, they check your paperwork. These items are missing:</p><div class="clist">${M.need.map((id: any) => `<button class="citem due" data-act="reg" data-v="${id}"><b>${esc(RG(id).name)}</b><span>Missing</span></button>`).join('')}</div><button class="btn alt" style="margin-top:10px" data-act="close">Back to work</button>`;
  else if (M.k === 'fin') h = cfoHTML();
  else if (M.k === 'exit') h = exitHTML();
  else if (M.k === 'featGuide') h = guideHTML();
  else if (M.k === 'ask') h = askHTML();
  else if (M.k === 'inbox') h = inboxHTML();
  else if (M.k === 'year') h = yearHTML();
  else if (M.k === 'ops') h = opsHTML();
  else if (M.k === 'depts') h = companyHTML();
  else if (M.k === 'guestSave') h = guestSaveHTML(M.why);
  else if (M.k === 'cityp') {
    const pc = S.phase === 'hq' ? vcity() : S.city;
    h = `<h2>${esc(pc)} profile</h2>${S.phase === 'hq' && W.on && W.lm && landmarkNames[pc] ? `<button class="btn landmark-tour" data-act="landmark">View ${esc(landmarkNames[pc])} in 3D →</button>` : ''}${cityInfoHTML(pc)}<p class="muted">Simplified game multipliers based on each city's general reputation, not measured data.${pc !== S.city ? ' Your costs and customer spend follow your HQ city.' : ''}</p><button class="btn alt" data-act="close">Close</button>`;
  } else if (M.k === 'daily')
    h = `<h2>Daily stand-up</h2><p style="font-size:17px">Day ${M.n}. Ten minutes, everyone aligned on today's priorities: <b>morale +${M.mo || 5}</b> and <b>hype +${M.hy || 5}</b>.</p><p class="muted">Teams that meet every day stay sharper. The boost grows over your first week, and a day off never takes it away.</p><button class="btn" data-act="close">Let's go</button>`;
  else if (M.k === 'badges')
    h = `<h2>Badges</h2><p class="muted">${(S.ach || []).length} of ${ACH.length} earned this run.</p>${badgesHTML(true)}<button class="btn alt" style="margin-top:12px" data-act="close">Close</button>`;
  else if (M.k === 'scene') {
    const ln = M.lines || [];
    const talk = `${M.title ? `<span class="muted">${esc(M.title)}</span>` : ''}<div class="dlg cast-scene">${ln
      .map(([w, t]: any) => {
        return `<div class="line ${w === 'you' ? 'me' : ''}"><span class="av">${faceSVG(w, 64, t)}</span><div><b><!--nolt-->${esc(w === 'you' ? 'You' : castName(S, w))}<!--/nolt--></b>${w === 'you' ? '' : ` <span class="muted">${esc(castRole(S, w))}</span>`}<p>${esc(t)}</p></div></div>`;
      })
      .join('')}</div>`;
    h = M.choices
      ? decide(
          (M.title || '') + '|' + ((S && S.mi) || 0),
          talk,
          `<div class="choices">${M.choices.map((c: any, i: any) => `<button class="btn alt" data-act="scene" data-v="${i}"><span>${esc(E.choiceLabel(c))}</span>${gist(c, M.choices)}${choiceTag(c, undefined, M.choices)}</button>`).join('')}</div>`,
        )
      : `${talk}<button class="btn" data-act="close">Continue</button>`;
  } else if (M.k === 'land') h = landHTML();
  else if (M.k === 'deck') h = deckHTML(M);
  else if (M.k === 'raise') h = raiseHTML();
  else if (M.k === 'captable') h = capHTML() + '<button class="btn alt" data-act="close">Close</button>';
  else if (M.k === 'listed')
    h = `<h2>${esc(S.co)} is listed on ${esc(S.sme || countryInfo(S).exchange)}</h2>${awardTrail()}${storyVoice('ipo')}
 <div class="result-facts"><div>Issue price<b>${esc(countryInfo(S).sym)}${(S.ipoPx || 0).toFixed(2)}</b></div><div>Day one<b>${S.pop > 0 ? '+' : ''}${S.pop || 0}%</b></div><div>Market cap<b>${money(S.mcap || 0)}</b></div></div>
 <p>Your ${S.own}% stake is worth <b>${money(((S.mcap || 0) * S.own) / 100)}</b> on paper. That money is still in shares.</p>
 ${retirementNote()}<button class="btn" data-act="close">Lead the public company</button>
 <p class="muted">To win at retirement, keep service out of trouble and maintain the main board profit record. Report every three months. Two consecutive quarters below 45% of the listing price cost you control if you own under 26% or investors hold at least three seats.</p>`;
  else if (M.k === 'qtr')
    h = `<span class="muted">Quarterly results · Q${S.qn}</span><h2>${M.beat ? 'You beat expectations' : 'You missed expectations'}</h2><p style="font-size:17px">Revenue ${M.g >= 0 ? 'grew' : 'fell'} ${Math.abs(Math.round(M.g * 100))}% against the ${Math.round(M.guide * 100)}% you promised. The stock ${M.move >= 0 ? 'rose' : 'fell'} ${Math.abs(Math.round(M.move * 100))}% to ${money(S.px || 0)}.${M.rating ? ` Analysts now say <b>${M.rating}</b>.` : ''}</p>${M.value ? `<p>Buyers stepped in and lifted the price ${Math.max(1, Math.round(M.value * 100))}%. ${esc(S.co)} was worth less on the market than the cash and profits behind it.</p>` : ''}${M.sting ? `<p class="red">It would have been ${Math.round(-M.sting * 100)}% better, but the market can see your customers leaving. Fix service.</p>` : ''}${M.warn && (S.own < 26 || S.boardSeats >= 3) ? '<p class="red">Close below 45% of the listing price again next quarter and the board will replace you.</p>' : ''}${retirementNote()}<h3>What growth will you promise for next quarter?</h3><div class="choices"><button class="btn alt" data-act="guide" data-v="0">Play it safe: 3%<small>Easy to keep. The price falls 5% today, and there is little left to surprise them with</small></button><button class="btn" data-act="guide" data-v="1">Steady: 6%<small>Nothing happens today. Keeping it pays, breaking it hurts</small></button><button class="btn alt" data-act="guide" data-v="2">Ambitious: 10%<small>The price rises 3% today. Keep it and it pays most, break it and it falls hardest</small></button></div>`;
  else if (M.k === 'turf')
    h =
      LM === M
        ? turfMap(
            turfNow(),
            turfKit,
            becomeLine(becomeNow(), turfKit),
            W.on && W.real ? (W.goalDist > WIDEFROM ? 'Back to your campus' : 'See it in the city') : '',
          ) +
          // the map is where every founder meets the rival, so it is where the offer to buy them is made. (It was only
          // under More → Challenges and extras → Compete with friends, which a guest cannot open.)
          betweenHere(E.betweenInfo && E.betweenInfo(), { esc }) +
          rivalFileHere(E.fileInfo && E.fileInfo(), { esc }) +
          buyRivalHTML()
        : turfBattleHTML();
  else if (M.k === 'become')
    h = LM === M ? becomePage(becomeNow(), BEPICK, turfKit) : becomeChoice(becomeNow(), turfKit);
  else if (M.k === 'theMarket') h = marketPage(marketSeen(), MKDATA, turfKit);
  else if (M.k === 'fortnight') h = fortnightPage(fortnightSeen(), FNPICK, turfKit);
  else if (M.k === 'turfvote') h = turfVote(turfNow(), turfKit);
  else if (M.k === 'retire') {
    const L = empireInfo(S).legacy;
    h = `<h2>Retire?</h2>${retirementNote()}<p>This ends your run with ${esc(S.co)}. Your legacy score is <b>${fmt(L.score)}</b>: net worth ${money(L.worth)}, ${fmt(L.jobs)} jobs, ${L.countries} countr${L.countries === 1 ? 'y' : 'ies'} and ${L.years} years. It goes into the Hall of Fame and earns reputation for your next company.</p><div class="row"><button class="btn red" data-act="retire">Yes, retire</button><button class="btn alt" data-act="close">Keep going</button></div>`;
  } else if (M.k === 'raided')
    h = `<h2>Your campus was raided</h2><p>${M.lost ? `You lost ${money(M.lost)} while you were away.` : 'Your defences held every time.'}</p><div class="blist">${M.list.map((x: any) => `<div class="bitem" style="grid-template-columns:minmax(0,1fr) auto"><div><b>${esc(x.co)}</b> <span class="muted">${esc(x.name)}</span><div class="muted">${x.won ? 'Got through · took ' + money(x.loot) : 'Blocked · +5 trophies for you'}</div></div>${x.won ? `<button class="btn" data-act="revenge" data-v="${esc(x.id)}">Revenge</button>` : '<span></span>'}</div>`).join('')}</div><p class="muted">Legal Cells in each city raise your defence. Revenge is open for 24 hours.</p><button class="btn alt" data-act="close">OK</button>`;
  else if (M.k === 'world') h = worldHTML();
  else if (M.k === 'league') h = leagueHTML();
  else if (M.k === 'leagues') h = leaguesHTML();
  else if (M.k === 'roadmap')
    h = `<h2>Product roadmap</h2>${launchHTML(true) || '<p class="muted">Your roadmap opens once you move into your campus.</p>'}<div class="row"><button class="btn alt" data-act="close">Close</button></div>`;
  else if (M.k === 'missions') h = missionsHTML();
  else if (M.k === 'personal') h = calendarHTML();
  else if (M.k === 'group') h = groupHTML();
  else if (M.k === 'empire') h = empireHTML(M.tab || 'market');
  else if (M.k === 'succ') h = succHTML(M);
  else if (M.k === 'shop') h = shopHTML();
  else if (M.k === 'reset')
    h = `<h2>Start over?</h2><p>${SLOT === 'main' ? 'You set up the new company on the home page. Your current company is replaced only when you start the new one.' : 'This wipes your current company.'}</p><div class="row"><button class="btn red" data-act="${SLOT === 'main' ? 'newCompany' : 'reset'}">Yes, new game</button><button class="btn alt" data-act="close">Keep playing</button></div>`;
  if (film && entering && !RM && M.k !== 'unlock') pendingShow = M.k === 'listed' || M.raise >= 1e9 ? 2 : 1;
  if (film) h = milestoneStage(M, h);
  if (
    M === LM ||
    [
      'need',
      'evout',
      'goal',
      'unlock',
      'pitchfail',
      'dd',
      'daily',
      'listed',
      'raided',
      'attack',
      'city',
      'deck',
    ].includes(M.k)
  )
    h = `<button class="xclose" data-act="close" aria-label="Close">×</button>` + h;
  if (h.startsWith('<button class="xclose"'))
    h = h.replace(/<button class="btn alt" data-act="close"( style="margin-top:12px")?>Close<\/button>/g, '');
  if (looking) h = backToDecision() + h;
  setHTML(sh, h);
  md.setAttribute('aria-label', sh.querySelector('h2')?.textContent || roomLabels[M.k] || 'Company decision');
  /* once the sheet scrolls, a solid strip sits behind the close button, so it never covers a card (monsoon.css) */
  sh.onscroll = () => sh.classList.toggle('scrolled', sh.scrollTop > 24);
  if (entering) {
    sh.scrollTop = 0;
    sh.tabIndex = -1;
    sh.focus({ preventScroll: true });
  }
}

/* ---------- talking to the server ---------- */
/* Countries other than India load on demand (lib/engine/countries/foreign.ts): once, as their own file */
let CLOAD: any = null;
function ensureCountry(id: any) {
  if (E.countryReady(id)) return null;
  if (!CLOAD)
    CLOAD = import('@/lib/engine/countries/foreign').then(
      (m) => {
        E.registerCountries(m.FOREIGN);
      },
      (e) => {
        CLOAD = null;
        throw e;
      },
    );
  return CLOAD;
}
/* run fn once that country's content is in (right away if it already is); a failed load says so and keeps India */
function withCountry(id: any, fn: any) {
  const p = ensureCountry(id);
  if (!p) return fn();
  toast('Loading…');
  p.then(fn, () => toast('Could not load that country. Check your connection and try again.'));
}
/* First-session funnel (lib/client/funnel.ts): steps a brand-new player reaches, for /admin/health. Never throws. */
let FN: FNL.Rec | null = null,
  FNSEEN = false;
function fnSave() {
  try {
    if (FN) localStorage.setItem(FNL.KEY, JSON.stringify(FN));
  } catch (e) {}
}
function fnSend(ks: FNL.Step[]) {
  if (!FN || !ks.length) return;
  fnSave();
  const t = Date.now();
  for (const k of ks) {
    const snapshot = FNL.payload(FN, k, t);
    void FNL.deliver(
      snapshot,
      (body) =>
        navigator.onLine === false
          ? Promise.resolve({ status: 503 })
          : fetch('/api/ops/step', {
              method: 'POST',
              headers: { 'content-type': 'application/json' },
              body,
              keepalive: true,
            }),
      (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
    );
  }
}
/* each different kind of sheet a new player opens in their first ten minutes is counted once (funnel.ts) */
function fnSheet(kind: any) {
  try {
    if (FN && FNSEEN && SLOT === 'main' && kind && FNL.sheet(FN, String(kind))) fnSave();
  } catch (e) {}
}
function fnOpen() {
  try {
    FN = FNL.load(localStorage.getItem(FNL.KEY)) || FNL.fresh(Date.now());
    FNSEEN = false;
    fnSave();
  } catch (e) {
    FN = null;
  }
}
const earlySetup = new Set<FNL.Step>();
function fnHit(k: FNL.Step) {
  if (!FNSEEN) {
    if (SLOT === 'main' && k.startsWith('intro_')) earlySetup.add(k);
    return;
  }
  if (FN && SLOT === 'main' && FNL.mark(FN, k, Date.now())) fnSend([k]);
}
function fnObserve() {
  if (!FN || !S || SLOT !== 'main' || !FNSEEN) return;
  try {
    let m = 0;
    try {
      m = mrr();
    } catch (e) {}
    const team =
      S.phase === 'hq'
        ? Object.values(S.staff || {}).reduce<number>((n: any, v: any) => n + (Number(v) || 0), 0)
        : Math.max(0, (S.team || 0) - (S.flags?.priya === 'cofounder' ? 1 : 0));
    fnSend(
      FNL.observe(
        FN,
        {
          phase: S.phase,
          mi: S.mi || 0,
          mrr: m,
          team,
          runKey: S.climKey ? hsh(S.climKey) : undefined,
          sector: S.sector,
          workplace: S.workplace,
          firstOrder: S.firstOrder,
          firstHireId: S.firstHireId,
          candidates: !!S.out && !!E.firstHireInfo(),
          beat: !S.out && !S.pending && !S.mv && S.card === 'arc' ? S.arcCard?.beat : undefined,
          flags: S.flags,
        },
        Date.now(),
      ),
    );
  } catch (e) {}
}
let profileReady = false,
  initialPhase = '';
function fnFirstLoad() {
  if (LOADED !== 'main' || SLOT !== 'main' || !S) return;
  if (!initialPhase) initialPhase = S.phase;
  if (!profileReady) return;
  if (!FN || FNSEEN || SLOT !== 'main' || !S) return;
  FNSEEN = true;
  FNL.firstLoad(FN, initialPhase, (ME && ME.founder && ME.founder.runs) || 0);
  const fresh = !FN.done.includes('open');
  fnSend(FNL.opened(FN, Date.now()));
  if (fresh) fnHit('opening_v2');
  earlySetup.forEach(fnHit);
  earlySetup.clear();
  fnSave();
  fnObserve();
}
const FN_DECIDE = new Set([
  'scene',
  'workplace',
  'firstOrder',
  'firstHire',
  'choose',
  'ev',
  'msg',
  'hire',
  'file',
  'build',
  'upgrade',
  'term',
  'levers',
  'pilot',
  'launch',
  'expand',
  'fire',
  'negOffer',
  'sprint',
  'founderYear',
  'operate',
]);
function setState(x: any, confirmed = true) {
  S = x;
  const id = x && x.country;
  if (id && !E.countryReady(id)) {
    const p = ensureCountry(id);
    if (p)
      p.then(
        () => {
          if (S && S.country === id) {
            E.bindView(S);
            render();
            renderModal();
          }
        },
        () => {
          if (S && S.country === id && $('#cload'))
            $('#cload').textContent = 'Could not load your company. Check your connection and reload.';
        },
      );
  }
  E.bindView(S);
  if (confirmed) fnObserve();
}
/* a company outside India waits for its country's content instead of showing Indian text for a moment */
const countryWait = () => {
  if (!S || E.countryReady(S.country)) return false;
  if ($('#app') && !$('#cload'))
    $('#app').innerHTML =
      '<p id="cload" class="muted" style="padding:40px 16px;text-align:center" role="status">Loading your company…</p>';
  return true;
};
/* Long histories (cash movements, decisions, review marks, playbook) arrive as a recent tail
   (lib/game/history.ts). The screens that show them load the full lists once and add each answer's newer tail. */
let HIST: any = null,
  HISTAT = 0,
  HISTBUSY = false;
async function loadHist() {
  HISTBUSY = true;
  HISTAT = Date.now();
  try {
    const j = await api('/api/game/history');
    if (j && j.history && S) {
      HIST = { ...j.history, co: S.co };
      if (LM) renderModal();
      else render();
    }
  } catch (e) {
  } finally {
    HISTBUSY = false;
  }
}
function fullS() {
  if (!S || !S.cut) return S;
  const F = HIST && HIST.co === S.co ? withHistory(S, HIST) : null;
  if (F) return F;
  /* too old to join (or not loaded yet): load again, at most every 5 s. Only server answers are ever stored in HIST, never the browser's own guesses */ if (
    !HISTBUSY &&
    Date.now() - HISTAT > 5000
  )
    loadHist();
  return S;
}
/* run an engine view (review, trail, report, wrapped, playbook) on the full histories */
function withFull(fn: any) {
  const F = fullS();
  if (F === S) return fn();
  E.bindView(F);
  try {
    return fn();
  } finally {
    E.bindView(S);
  }
}

/* ---------- faces, cameos and celebrations ---------- */
const hsh = (s: any) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
};
/* Faces match the country: skin tones, hair and headwear differ, and each person's look is
   stable (hashed from their id and name). */
const LOOK: any = {
  in: {
    sk: ['#e0ac82', '#c98c5e', '#b87a4b', '#a86b44', '#8a5233'],
    hr: ['#1a1410', '#2b1b12', '#3d2a1c', '#8a8a8a'],
    afro: 0,
  },
  us: {
    sk: ['#f6d5bb', '#f1c9a5', '#e0ac82', '#c98c5e', '#a86b44', '#6e3f24'],
    hr: ['#1a1410', '#3d2a1c', '#5b3a22', '#c9a25a', '#a0522d', '#8a8a8a'],
    afro: 0.2,
  },
  uk: {
    sk: ['#f6d5bb', '#f3d0b4', '#f1c9a5', '#e0ac82', '#c98c5e', '#6e3f24'],
    hr: ['#2b1b12', '#5b3a22', '#8a6a42', '#d1b06b', '#b5542c', '#8a8a8a'],
    afro: 0.12,
  },
  sg: {
    sk: ['#f3d3b0', '#eecaa2', '#e8bf93', '#d9a77a', '#a86b44'],
    hr: ['#141010', '#1a1410', '#2b1b12', '#3d2a1c'],
    afro: 0,
  },
  ae: {
    sk: ['#ecc49c', '#e0ac82', '#d29a6a', '#c98c5e', '#a86b44'],
    hr: ['#141010', '#1a1410', '#2b1b12', '#8a8a8a'],
    afro: 0,
    gulf: 0.45,
  },
  ng: {
    sk: ['#a86b44', '#8a5233', '#764528', '#5e3620', '#4a2a18'],
    hr: ['#0f0b08', '#141010', '#1a1410'],
    afro: 0.65,
  },
};
function faceSVG(id: any, sz = 48, text = '', partnerName = '', persona = '', woman: boolean | null = null) {
  const c = cast[id] || cast.you,
    nmv = persona || partnerName || (id === 'you' ? (S && S.name) || 'You' : castName(S, id)),
    h = hsh(id + nmv),
    cc = CC(),
    L = LOOK[cc] || LOOK.in,
    sk = L.sk[h % L.sk.length],
    /* your own team (id 'emp') is a young company: no grey heads among them */
    hairs = id === 'emp' ? L.hr.filter((c: string) => c !== '#8a8a8a') : L.hr,
    hr = hairs[(h >>> 3) % hairs.length],
    fem =
      woman != null
        ? woman
        : id === 'priya'
          ? !((S && S.cofG === 'm') || (S && S.cofG === 'n' && hsh('cofg' + (S.co || '')) % 2))
          : ['meera', 'lakshmi', 'amma', 'journalist', 'hr', 'intern', 'opsl'].includes(id),
    r1 = ((h >>> 9) % 100) / 100,
    r2 = ((h >>> 15) % 100) / 100,
    elder = id === 'amma' || id === 'lakshmi' || id === 'vikram',
    hrc = elder && cc !== 'ng' ? '#8a8a8a' : hr,
    afro = r1 < L.afro,
    gulf = cc === 'ae' && r2 < (L.gulf || 0) && id !== 'you' && id !== 'rider' && id !== 'intern',
    gele = cc === 'ng' && fem && (id === 'amma' || r2 < 0.35);
  let back = '',
    top = '',
    head = '';
  const look = partnerName ? partnerLook(id.slice(8), h, hrc) : null;
  if (look) {
    top = look.top;
    back = look.back;
  } else if (gulf && !fem)
    head = `<path d="M13 44 Q12 12 32 10 Q52 12 51 44 L46 52 Q46 26 32 24 Q18 26 18 52Z" fill="#f4f4f2"/><path d="M17 22 Q32 14 47 22" stroke="#222" stroke-width="2.6" fill="none"/>`;
  else if (gulf && fem)
    head = `<path d="M12 56 Q10 12 32 10 Q54 12 52 56 L46 56 Q47 24 32 22 Q17 24 18 56Z" fill="#1d1f24"/>`;
  else if (gele)
    head = `<path d="M14 26 Q12 6 32 6 Q52 6 50 26 Q44 18 32 18 Q20 18 14 26Z" fill="${['#e8504a', '#2f80ed', '#f2c230', '#3fbf8f'][h % 4]}"/><path d="M44 10 Q56 8 52 20" fill="${['#c23a32', '#1d5fbf', '#c99a1a', '#23906a'][h % 4]}"/>`;
  else if (afro) {
    back = fem ? `<circle cx="32" cy="26" r="20" fill="${hrc}"/>` : '';
    top = fem
      ? `<path d="M16 30 Q16 12 32 12 Q48 12 48 30 Q42 22 32 22 Q22 22 16 30Z" fill="${hrc}"/>`
      : `<path d="M17 27 Q17 13 32 13 Q47 13 47 27 Q41 21 32 21 Q23 21 17 27Z" fill="${hrc}"/>`;
  } else {
    back = fem ? `<path d="M14 40 Q10 14 32 12 Q54 14 50 40 L50 52 L14 52Z" fill="${hrc}"/>` : '';
    top = fem
      ? `<path d="M17 30 Q18 14 32 14 Q46 14 47 30 Q40 20 32 20 Q24 20 17 30Z" fill="${hrc}"/>`
      : `<path d="M17 28 Q17 12 32 12 Q47 12 47 28 Q42 19 32 19 Q22 19 17 28Z" fill="${hrc}"/>`;
  }
  const extra = look
    ? look.extra
    : cc === 'in' && (id === 'amma' || id === 'lakshmi')
      ? `<circle cx="32" cy="22" r="2.2" fill="#d94a3c"/>`
      : id === 'rohan' || id === 'meera' || id === 'vikram'
        ? `<g fill="none" stroke="#222" stroke-width="1.6"><rect x="21" y="29" width="9" height="7" rx="3"/><rect x="34" y="29" width="9" height="7" rx="3"/><path d="M30 32h4"/></g>`
        : id === 'kabir' && !gulf
          ? `<path d="M24 45 Q32 50 40 45 Q32 47 24 45Z" fill="${hrc}"/>`
          : (id === 'rider' || id === 'intern') && !gele
            ? `<path d="M16 24 Q32 6 48 24 Z" fill="${c.c}"/>`
            : '';
  const accent = ['#e7ae62', '#a68be8', '#76b7dd', '#f19075', '#81a4fb'][h % 5];
  const jacket = !!partnerName || ['rohan', 'vikram', 'meera', 'kabir'].includes(id);
  const style = jacket
    ? '<path d="M19 50L29 64H35L45 50L37 48L32 54L27 48Z" fill="#e4d9cb"/><path d="M16 51L24 48L30 64L17 56L20 54Z M48 51L40 48L34 64L47 56L44 54Z" fill="#44516a"/>'
    : '';
  const hair = !head && !afro && id === 'priya' ? `<circle cx="38" cy="13" r="10" fill="${hrc}"/>` : '';
  return `<svg class="face" aria-hidden="true" width="${sz}" height="${sz}" viewBox="0 0 64 64" style="--beat:-${(h % 39) / 10}s">
  <rect width="64" height="64" fill="#14233a"/><path fill="${accent}" opacity=".37" d="M0 0H46L0 60Z"/>
  <path fill="${accent}" d="M0 0H26L0 28Z"/>
  ${hair}${back}<path fill="${look?.coat || '#13182c'}" d="M2 64Q7 48 32 47Q57 48 62 64Z"/>
  <path fill="${sk}" d="M27 42H37V51L32 56L27 51Z"/>${style}
  <g class="cast-head"><path fill="${sk}" stroke="#211827" d="M17 29Q17 13 32 13Q47 13 47 29L45 39Q42 46 33 49H30Q21 46 19 39Z"/>
  <path fill="#4c1b2a" opacity=".24" d="M36 17Q51 25 44 40Q41 46 32 49L38 41L40 34Z"/>
  ${top}${head}${expressionArt(id, String(text))}${extra}</g>
 </svg>`;
}
let cmQ: any = [],
  cmBusy = false;
function showCameo(e: any) {
  cmQ.push(e);
  if (!cmBusy) nextCameo();
}
function nextCameo() {
  const e = cmQ.shift();
  if (!e) {
    cmBusy = false;
    return;
  }
  cmBusy = true;
  let el = $('#cameo');
  if (!el) {
    el = document.createElement('div');
    el.id = 'cameo';
    document.body.appendChild(el);
  }
  const c = cast[e.who] || cast.you;
  el.innerHTML = `<div class="cm"><div class="cmf">${faceSVG(e.who, 56, e.line)}</div><div><b>${esc(e.name || c.n)}</b> <span class="muted">${esc(castRole(S, e.who))}</span><p>${esc(e.line)}</p></div></div>`;
  el.classList.add('on');
  snd('click');
  clearTimeout(el._t);
  el._t = setTimeout(() => {
    el.classList.remove('on');
    setTimeout(nextCameo, 450);
  }, 5200);
}
/* a celebration waits until the open sheet is closed, so it never covers what you are reading */
type Milestone = { k: string; title: string; sub?: string; loss?: number };
const CELQ: Milestone[] = [];
let activeMilestone: Milestone | null = null;
let awardTimer: ReturnType<typeof setTimeout> | undefined;
function awardArt(k: string) {
  const network = ['abroad', 'global', 'venture'].includes(k);
  const growth = ['arr', 'users', 'team', 'goal', 'rank'].includes(k);
  const deal = ['acq', 'merge', 'exit', 'priv', 'spin', 'rebrand'].includes(k);
  // somebody leaving is not a milestone and gets no star: a plain mark (an empty chair) and their own label
  const left = k === 'left';
  const label = left
    ? 'The team'
    : network
      ? 'Expansion'
      : growth
        ? 'Growth'
        : deal
          ? 'Ownership'
          : 'Company milestone';
  const mark = left
    ? 'M15 40V22H33V40 M12 22H36 M17 22V9H31V22 M15 31H33'
    : network
      ? 'M8 24H40 M24 8C12 14 12 34 24 40C36 34 36 14 24 8 M24 8A16 16 0 1 1 23.99 8'
      : growth
        ? 'M9 35L20 23L26 29L39 12M28 12H39V23'
        : deal
          ? 'M23 11H10V30H23 M25 37H38V18H25 M16 24H32 M28 20L32 24L28 28'
          : 'M24 6L29 18L42 19L32 28L35 41L24 34L13 41L16 28L6 19L19 18Z';
  return `<div class="award-mark"><svg aria-hidden="true" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="2.6"><path pathLength="1" d="${mark}"/></svg>${label}</div>`;
}
function pauseMilestone() {
  if (!activeMilestone) return;
  clearTimeout(awardTimer);
  CELQ.unshift(activeMilestone);
  activeMilestone = null;
  $('#celeb')?.classList.remove('on');
}
function showMilestone() {
  if (activeMilestone || !CELQ.length || document.body.classList.contains('sheet-open')) return;
  const e = CELQ.shift()!;
  activeMilestone = e;
  let el = $('#celeb');
  if (!el) {
    el = document.createElement('div');
    el.id = 'celeb';
    document.body.appendChild(el);
  }
  const firstSale = e.k === 'users' && e.title.startsWith('First payment') && S.firstOrder;
  el.classList.toggle('rw-paid', !!firstSale);
  const feature = ['round', 'acq', 'merge', 'listed', 'unicorn'].includes(e.k);
  el.classList.toggle('rw-feature', feature);
  // a loss: the same banner with the lights down, and nothing in the sky
  el.classList.toggle('rw-loss', !!e.loss);
  const seal =
    e.k === 'round' ? milestoneSeal('funding') : e.k === 'acq' || e.k === 'merge' ? milestoneSeal('acquisition') : '';
  el.innerHTML = `<div class="cbn"><div role="status">${feature ? `<div class="rw-award-city" aria-hidden="true">${cityArt(S.city, 2, Math.max(1, S.b?.find((b: any) => b.t === 'hq')?.lvl || 1), false, []).replaceAll('rw-', 'award-city-')}${launchLights(2)}</div>` : ''}${firstSale ? '<div class="rw-paid-mark">Paid · 001</div>' : seal || awardArt(e.k)}${milestoneScene(e.k, milestoneFacts(S), esc)}<div class="cbt">${esc(e.title)}</div><div class="cbs">${esc(e.sub || '')}</div>${feature ? awardTrail() : ''}${firstSale ? '<div class="rw-buyer-quote">“' + esc(S.firstOrder.reply) + '”</div>' : feature && chapterMemory() ? '<div class="rw-buyer-quote">' + esc(chapterMemory()) + '</div>' : ''}</div><button class="skip-celeb" type="button">Continue</button></div>`;
  el.classList.add('on');
  playNotes(tune(e.k));
  /* It sits over the page, often over the answers. As it goes, its place takes no taps for a moment, so a tap meant for
     Continue never lands on the choice behind it. */
  const finish = () => {
    if (activeMilestone !== e) return;
    clearTimeout(awardTimer);
    el.classList.remove('on');
    el.classList.add('shut');
    setTimeout(() => el.classList.remove('shut'), 700);
    activeMilestone = null;
    awardTimer = setTimeout(showMilestone, 320);
  };
  el.querySelector('.skip-celeb').onclick = finish;
  awardTimer = setTimeout(finish, 5200);
  if (W.on && !RM && !W.drag && S.phase === 'hq') {
    const shot: Shot = shotOf(e.k),
      near = S.b.filter((b: any) => b.lvl > 0 && Math.floor(b.i / PLOT) === vci()),
      anchor =
        shot.at.map((t) => near.find((b: any) => b.t === t)).find(Boolean) || near.find((b: any) => b.t === 'hq');
    if (anchor) {
      const [x, z] = tilePos(anchor.i);
      focus(x, z);
      W.shot = shot;
      W.spotlight = shot.secs;
      if (['goal', 'acq', 'merge', 'exit', 'unicorn', 'listed', 'round'].includes(e.k)) skyShow(x, z);
    }
  }
}
function celebrate(e: Milestone) {
  // Keep simultaneous wins together rather than repeatedly taking over the screen.
  if (
    (activeMilestone?.title === e.title && activeMilestone?.sub === e.sub) ||
    CELQ.some((m) => m.title === e.title && m.sub === e.sub)
  )
    return;
  if (addAward(CELQ, activeMilestone, e)) {
    const t = $('#celeb .cbt');
    if (t) t.textContent = e.title;
    return;
  }
  showMilestone();
}
function play(evs: any) {
  /* a milestone's own tune plays when its banner comes up (milestone-score.ts), so the sound sent with it is dropped */
  let scored = false;
  awardBatch(evs || []).forEach((e: any) => {
    if (e.t === 'snd' && scored && (e.k === 'win' || e.k === 'bad')) {
      scored = false;
      return;
    }
    if (e.t === 'celebrate') scored = true;
    if (e.t === 'toast') toast(e.m);
    else if (e.t === 'snd') snd(e.k);
    else if (e.t === 'confetti') {
      if (!e.c || e.c === vcity()) confetti(e.x, e.z, e.n);
    } else if (e.t === 'raid') {
      if (!e.c || e.c === vcity()) raidFx(e.ok, e.name);
    } else if (e.t === 'goal') toast(e.m);
    else if (e.t === 'cameo') {
    } /* character pop-ups at the bottom of the screen were retired: people speak through events and the inbox */ else if (
      e.t === 'celebrate'
    ) {
      celebrate(e);
    } else if (e.t === 'badge') {
      toast(`Badge unlocked: ${e.n}`);
      snd('win');
      confetti(0, 0, 60);
    } else if (e.t === 'chapter') {
    } else if (e.t === 'vote' && e.wait) {
      if (TEAMINFO) TEAMINFO.voted = true;
    } else if (e.t === 'away') awayNote(e);
    else if (e.t === 'ended') {
      const won = E.endWin(S);
      snd(won ? 'win' : e.kind === 'acq' || e.kind === 'retire' ? 'ok' : 'bad');
      if (won) confetti(0, 0, 200);
      /* the reputation this ending paid: the last screen showed the figure from when the page was opened */
      if (ME) loadMe();
    }
  });
}
/* Which company the player is playing: their own ('main'), this season's run ('season') or one run with friends ('team'). */
let SLOT = (() => {
  try {
    const fromHome = sessionStorage.getItem('rw-main-once');
    sessionStorage.removeItem('rw-main-once');
    if (fromHome || HOME_SETUP.launch) {
      localStorage.setItem('runway-slot', 'main');
      return 'main';
    }
    const v = localStorage.getItem('runway-slot');
    return v === 'season' || v === 'team' ? v : 'main';
  } catch (e) {
    return 'main';
  }
})();
let SRUN: any = null,
  TEAM: any = null,
  TEAMINFO: any = null,
  TMCODE = '',
  TMLEAVE = 0,
  OFFERS: any = null,
  DEMO: any = null,
  OFFACC = '',
  CMPTAB = SLOT === 'season' ? 'season' : SLOT === 'team' ? 'team' : 'friends';
const SLOT_NAME = { main: 'Your company', season: 'Season run', team: 'Team company' };
async function switchSlot(v: any) {
  if (v === SLOT && S && S.phase !== 'intro') {
    LM = null;
    renderModal();
    return;
  }
  if (Q.length || flushing) await flush();
  SLOT = v;
  try {
    localStorage.setItem('runway-slot', v);
  } catch (e) {}
  LM = null;
  TEAMINFO = null;
  setState(introS());
  renderModal();
  render();
  await sync();
  toast(v === 'main' ? 'Back to your own company' : v === 'season' ? 'Your season company' : 'Your team company');
}
async function loadSeasonRun() {
  try {
    const r = await fetch('/api/seasons', { cache: 'no-store' });
    SRUN = r.ok ? await r.json() : { available: false };
  } catch (e) {
    SRUN = { available: false };
  }
  if (LM && LM.k === 'compete') renderModal();
}
async function loadOffers(first?: any) {
  try {
    const r = await fetch('/api/offers', { cache: 'no-store' });
    OFFERS = r.ok ? await r.json() : null;
  } catch (e) {
    OFFERS = null;
  }
  if (first && OFFERS && (OFFERS.incoming || []).length) render();
  if (LM && (LM.k === 'compete' || LM.k === 'offer')) renderModal();
}
async function loadDemo() {
  try {
    const r = await fetch('/api/demo', { cache: 'no-store' });
    DEMO = r.ok ? await r.json() : { available: false };
  } catch (e) {
    DEMO = { available: false };
  }
  if (LM && LM.k === 'compete') renderModal();
}
async function loadTeam() {
  try {
    const r = await fetch('/api/team', { cache: 'no-store' });
    const j = r.ok ? await r.json() : {};
    TEAM = j.team || null;
  } catch (e) {
    TEAM = null;
  }
  if (LM && (LM.k === 'compete' || LM.k === 'teamco')) renderModal();
}
/* The version of the game this page was built from. When the server answers with a different one (a new release went
   live while the tab was open), the page reloads once: an old screen talking to a new server shows things out of step. */
const BUILD = (() => {
  try {
    return process.env.NEXT_PUBLIC_BUILD || '';
  } catch (e) {
    return '';
  }
})();
function buildCheck(r: any) {
  try {
    const b = r.headers.get('x-runway-build');
    if (!b || !BUILD || b === BUILD || b === 'dev') return false;
    if (sessionStorage.getItem('rw_reloaded') === b) return false;
    sessionStorage.setItem('rw_reloaded', b);
    toast('Runway was updated. Reloading…');
    setTimeout(() => location.reload(), 600);
    return true;
  } catch (e) {
    return false;
  }
}
/* Every request gets a time limit. On a phone a request can stall without ever failing, and with no limit the game
   waited on it for minutes with every button dead. A request that sends something gets longer, because the server may
   be waiting on the AI; a read is quick or it is stuck. Past the limit it counts as lost, like being offline: the
   caller reloads the save (see flush), and never sends the same move twice. */
const NET_LIMIT = { send: 45e3, read: 20e3 };
async function api(path: any, body?: any, said?: (m: string) => void) {
  const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null,
    tm = ctl ? setTimeout(() => ctl.abort(), body ? NET_LIMIT.send : NET_LIMIT.read) : 0;
  try {
    const r = await fetch(path, {
      method: body ? 'POST' : 'GET',
      // a request that changes the game carries an id, so the same request delivered twice is applied once
      headers: {
        'content-type': 'application/json',
        'x-runway-slot': SLOT,
        ...(body ? { 'x-runway-move': newMoveId() } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
      cache: 'no-store',
      signal: ctl ? ctl.signal : undefined,
    });
    if (buildCheck(r)) return null;
    if (r.status === 401) {
      location.href = '/';
      return null;
    }
    const j = await r.json().catch(() => ({}));
    if (j.now) skew = j.now - Date.now();
    if (r.status === 409) {
      if (path !== '/api/game/action' && path !== '/api/game') await sync();
      toast('Your last move did not save. Try it again.');
      return null;
    }
    if (!r.ok) {
      if (path === '/api/game/move' && r.status === 503) {
        aiPausedUntil = Date.now() + 600000;
        aiAvailable = false;
      }
      (said || toast)(j.error || 'Something went wrong. Try again.');
      return null;
    }
    return j;
  } catch (e) {
    (said || toast)(
      ctl && ctl.signal.aborted
        ? 'That took too long. Try again in a moment.'
        : 'You seem to be offline. Retrying shortly.',
    );
    return null;
  } finally {
    clearTimeout(tm);
  }
}
/* ---------- actions: quick ones show instantly and are sent together; the rest go straight away ----------
   Quick actions (collect, build, upgrade, hire...) are applied on screen at once with a local guess,
   queued, and sent in one request about a second after the last click. The server replays them with
   the real engine and its answer replaces the guess, so nothing can be faked from the browser.
   Anything with chance, money from outside, other players or a story choice is sent immediately. */
/* Every tap is counted by kind and sent with the next request, so the brain sees what you look at and what you skip. */
const TAPK = [
  /^(fin|cfo|ledger|fn|fintab|cash|pnl|tax|loan|bank|raise|pitch|pAns|term|cap)/i,
  /^(inbox|msg|reply)/i,
  /^(team|hire|fire|ppl|crew|people|cityLead|pplUse|seat|depts)/i,
  /^(build|upgrade|tile|bld|collect|land|builder)/i,
  /^(compete|attack|city|expand|buyRival|rival|pvp|duel|lg_|empire|group|g_|goCity|india)/i,
  /^(playbook|gloss|roadmap|launch|case|career|learn|album|skill|guide|tourGo)/i,
  /^(deptFix|needGo|coach|desk|ask)/i,
  /^(ev|choose|scene|sc|pick|next|dismiss|skAns|rdPick)$/i,
];
/* moving around the screen is not attention to anything: these taps are not counted */
const TAPNAV = /^(close|back|more|hudAll|sideTog|noteOpen|mute|xclose|tab|ctab|navTo|done|ok|cont)$/i;
let TAPS = [0, 0, 0, 0, 0, 0, 0, 0],
  tapT: any = 0;
function tapNote(act: any) {
  if (!S || !(S.phase === 'hq' || S.phase === 'garage')) return;
  if (TAPNAV.test(act)) return;
  const k = TAPK.findIndex((r) => r.test(act));
  if (k < 0) return;
  TAPS[k]++;
  const n = TAPS.reduce((a, b) => a + b, 0);
  clearTimeout(tapT);
  if (n >= 25) tapFlush();
  else tapT = setTimeout(tapFlush, 60000);
}
function tapFlush() {
  const n = TAPS.reduce((a, b) => a + b, 0);
  if (!n) return;
  const tc = TAPS.map((x) => Math.min(999, x));
  TAPS = [0, 0, 0, 0, 0, 0, 0, 0];
  send({ type: 'taps', tc });
}
const QOK = new Set([
  'taps',
  'collect',
  'collectAll',
  'build',
  'upgrade',
  'hire',
  'fire',
  'levers',
  'dismiss',
  'file',
  'land',
  'builder',
  'speed',
]);
let Q: any = [],
  qT: any = 0,
  flushing: any = null;
/* for each action waiting in Q, the sounds already played for it at the tap (lib/client/heard.ts) */
let Q_HEARD: string[][] = [];
const queueTimer = () => {
  clearTimeout(qT);
  qT = setTimeout(() => flush(), 1200);
};
function guess(st: any, list: any) {
  for (const q of list) {
    try {
      const p = E.predictAct(st, q, now());
      if (!p.error) st = p.state;
    } catch (e) {}
  }
  return st;
}
async function flush(extra?: any) {
  while (flushing) await flushing;
  if (!Q.length && !extra) return null;
  clearTimeout(qT);
  const batch = Q.splice(0, 25),
    heard = Q_HEARD.splice(0, 25).flat();
  if (extra) batch.push(extra);
  const body = batch.length === 1 ? batch[0] : { batch };
  let out = null;
  flushing = (async () => {
    const j = await api('/api/game/action', body);
    out = j;
    if (j && j.state) {
      setState(j.state);
      if (!j.error && batch.some((a: { type: string }) => FN_DECIDE.has(a.type))) fnHit('move1');
      if (Q.length) setState(guess(j.state, Q), false);
      play(unheard(j.events, heard));
    } else if (!j && !extra) {
      // sync() waits for this flush. Read the authoritative save directly instead.
      // A lost response may already have committed, so never replay the failed batch.
      const fresh = await api('/api/game');
      if (fresh?.state) {
        setState(fresh.state);
        if (Q.length) setState(guess(fresh.state, Q), false);
        play(fresh.events);
        render();
      }
    }
  })();
  try {
    await flushing;
  } finally {
    flushing = null;
    if (Q.length) queueTimer();
  }
  return out;
}
/* the screen test (tests/ui/e2e.py) reaches what normally needs a tap on the 3D city; only inside the test page, which sets window.__h */
function testHook() {
  if (typeof window === 'undefined' || !(window as any).__h) return;
  const H = (window as any).__h;
  H.A = A;
  H.open = (m: any) => {
    LM = m;
    renderModal();
  };
  H.spots = () => {
    const r: any = {};
    if (!S || !S.b) return r;
    for (let k = vci() * PLOT; k < (vci() + 1) * PLOT; k++) {
      if (blockKind(k)) continue;
      const o = plotOpen(k),
        b = S.b.some((x: any) => x.i === k);
      if (!o && !b && r.land == null) r.land = k;
      else if (b && r.bld == null) r.bld = k;
      else if (o && !b && r.empty == null) r.empty = k;
    }
    return r;
  };
  H.tap = (i: any) => {
    if (i == null || !S) return;
    if (!plotOpen(i) && !S.b.some((b: any) => b.i === i)) {
      LM = { k: 'land', c: cityOf(i), p: parcelOf(i) };
      return renderModal();
    }
    A.tile(String(i));
  };
}
const WAITK = new Set<string>();
async function send(a: any) {
  if (a.type === 'dismiss' && !a.t && S && S.pending && S.pending.k) a = { ...a, t: String(S.pending.k).slice(0, 10) };
  if (QOK.has(a.type) && S && (S.phase === 'hq' || S.phase === 'garage') && !inflight) {
    let p = null;
    try {
      p = E.predictAct(S, a, now());
    } catch (e) {}
    if (p && !p.error) {
      (p.toasts || []).forEach((m: any) => toast(m));
      /* the action's own sound, at the tap: the server's copy of it is dropped when its answer comes (heard.ts) */
      const sounds: string[] = p.sounds || [];
      sounds.forEach((k) => snd(k));
      if (!p.changed) {
        render();
        return;
      }
      setState(p.state, false);
      Q.push(a);
      Q_HEARD.push(sounds);
      if (Q.length >= 25) flush();
      else queueTimer();
      render();
      return;
    }
  }
  // Keep the key through the request, including the first tap.
  const wk = JSON.stringify(a);
  if (WAITK.has(wk)) return toast('Working on it…');
  WAITK.add(wk);
  try {
    for (let w = 0; inflight && w < 240; w++) await new Promise((r) => setTimeout(r, 50));
    if (inflight) return toast('Your last move is still saving. Tap again in a moment.');
    inflight = true;
    OWNMOVE = !QOK.has(a.type);
    document.body.classList.add('busy');
    let out = null;
    try {
      out = await flush(a);
    } finally {
      inflight = false;
      document.body.classList.remove('busy');
      render();
    }
    if (!out) await sync();
  } finally {
    OWNMOVE = false;
    WAITK.delete(wk);
  }
}
/* Browser errors go to the health page (at most 5 different ones per visit). */
if (typeof window !== 'undefined' && !window.__runwayErr) {
  window.__runwayErr = 1;
  const seen = new Set();
  const rep = (msg: any, stack: any) => {
    msg = String(msg || '').slice(0, 400);
    if (!msg || seen.has(msg) || seen.size >= 5) return;
    seen.add(msg);
    try {
      fetch('/api/ops/client', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ msg, where: location.pathname, stack: String(stack || '').slice(0, 1200) }),
        keepalive: true,
      }).catch(() => {});
    } catch (e) {}
  };
  window.addEventListener('error', (e) => rep(e.message, e.error && e.error.stack));
  window.addEventListener('unhandledrejection', (e) => {
    const r = e.reason;
    rep((r && r.message) || r, r && r.stack);
  });
}
/* Send anything still queued when the tab is hidden or closed. */
function flushNow() {
  if (!Q.length) return;
  const batch = Q.splice(0, 25);
  Q_HEARD.splice(0, 25);
  clearTimeout(qT);
  try {
    fetch('/api/game/action', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-runway-slot': SLOT },
      body: JSON.stringify(batch.length === 1 ? batch[0] : { batch }),
      keepalive: true,
    });
  } catch (e) {}
}
/* which company slot the server has answered for: until it has, the set-up screen must not start a company over one it could not read */
let LOADED = '';
async function sync() {
  if (inflight) return;
  if (Q.length || flushing) await flush();
  if (inflight) return;
  inflight = true;
  try {
    const sl = SLOT,
      j = await api('/api/game');
    if (j) {
      LOADED = sl;
      aiAvailable = !!j.aiAvailable && Date.now() >= aiPausedUntil;
      if (j.team) TEAMINFO = j.team;
      if (j.state) {
        setState(j.state);
        play(j.events);
      } else if (!S || S.phase !== 'intro') setState(introS());
      fnFirstLoad();
    }
  } finally {
    inflight = false;
    render();
  }
}
async function loadMe() {
  try {
    const r = await fetch('/api/me', { cache: 'no-store' });
    if (!r.ok) return;
    const profile = await r.json();
    if (!profile?.wallet) return;
    ME = profile;
    if (TOURI >= 0 && ME && ME.founder && ME.founder.runs > 0) tourEnd();
    if (FN && ME.founder && ME.founder.runs > 0 && !FN.done.includes('started')) {
      FN.on = false;
      fnSave();
    }
    if (!DLM || DLM.day !== Math.floor((Date.now() + 19800000) / 864e5)) loadDilemma();
    if (ME.season && ME.season.reward && !rewardShown) {
      rewardShown = true;
      const w = ME.season.reward;
      toast(`Last week you finished #${w.rank} in ${w.city}!`);
      snd('win');
    }
    render();
  } catch (e) {}
}
async function watchAd(kind: any) {
  if (inflight) return;
  const t = await api('/api/ads/ticket', { kind });
  if (!t || !t.ticket) return;
  const t0 = Date.now();
  const ok = await rewarded(kind);
  if (!ok) {
    toast('No reward: the ad was skipped or unavailable');
    return;
  }
  const wait = 10500 - (Date.now() - t0);
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  const j = await api('/api/ads/redeem', { ticket: t.ticket });
  if (!j || !j.ok) return;
  if (j.state) {
    setState(j.state);
    play(j.events);
  }
  toast(
    kind === 'ask'
      ? '+5 questions for your team'
      : kind === 'wildcard'
        ? '+1 Wildcard'
        : kind === 'gems'
          ? '+3 gems'
          : kind === 'skip'
            ? 'Timers sped up by 15 minutes'
            : 'Boost applied',
  );
  snd('win');
  await loadMe();
}
async function loadNews() {
  try {
    const r = await fetch('/api/news');
    const j = await r.json();
    NEWS = j.news || [];
    setHTML($('#ticker'), tickerHTML());
  } catch (e) {}
}
async function loadHof() {
  try {
    const r = await fetch('/api/leaderboard');
    const j = await r.json();
    HOF = j.rows || [];
    const el = $('#hof');
    if (el) setHTML(el, hofHTML());
  } catch (e) {}
}
let MVID: any = null; /* the inbox message a typed reply is being read for, while the judge reads it */
async function myMove(inputId: any, msgId?: string) {
  const inp = $('#' + inputId),
    txt = ((inp && inp.value) || '').trim();
  if (txt.length < 3) return toast(msgId ? 'Write your reply first' : 'Write your move first');
  if (inflight) return;
  inflight = true;
  MV = txt;
  MVID = msgId || null;
  if (inputId === 'mv') S.mv = txt;
  let done = false;
  render();
  if (msgId) renderModal();
  try {
    const j = await api('/api/game/move', msgId ? { text: txt, id: msgId } : { text: txt });
    if (j && j.state) {
      done = true;
      if (msgId && inp) inp.value = '';
      setState(j.state);
      play(j.events);
    }
  } finally {
    inflight = false;
    MV = null;
    MVID = null;
    if (S) S.mv = null;
    render();
    if (msgId) renderModal();
    /* it did not go through: the words they wrote are still theirs */
    const box = done ? null : $('#' + inputId);
    if (box && !box.value) box.value = txt;
    loadMe();
  }
}

/* ---------- actions ---------- */
const SERVER_INFO = [
  'need',
  'unlock',
  'goal',
  'evout',
  'pitchfail',
  'dd',
  'daily',
  'qres',
  'attack',
  'city',
  'scene',
  'listed',
  'raided',
  'deck',
  'yearend',
  'quiz',
];
const A: any = {
  origin: (v: any) => {
    if (!ORIGIN_KEYS.includes(v)) return;
    ORIG = v;
    document
      .querySelectorAll('.in-origin')
      .forEach((b: any) => b.setAttribute('aria-checked', String(b.dataset.v === v)));
    {
      const og = $('.in-origins');
      if (og) og.classList.remove('in-miss');
    }
    inSync();
  },
  idea: (v: any) => {
    sel = v;
    IDEA_SET = true;
    const sc = SECTORS.find((x) => x.id === v);
    document.querySelectorAll('.idea').forEach((b: any) => b.setAttribute('aria-pressed', String(b.dataset.v === v)));
    {
      const sg = document.querySelector('.in-sug[data-for="co"]');
      if (sg) sg.outerHTML = sugHTML('co', CO_SUG(sc));
    }
    const p = $('#pitch');
    if (p) {
      p.innerHTML = LH(pitchHTML(sc));
      p.classList.remove('pop');
      void p.offsetWidth;
      p.classList.add('pop');
      if (
        p.getBoundingClientRect().bottom < 0 ||
        p.getBoundingClientRect().top < ($('#below')?.getBoundingClientRect().top || 0)
      )
        p.scrollIntoView({ block: 'nearest' });
    }
    inSync();
  },
  ctyPick: (v: any) => {
    if (INDIA_ONLY_STARTS || v === CTY) return;
    const nm = ($('#nm') || {}).value || '',
      co = ($('#co') || {}).value || '';
    CTY = v;
    try {
      localStorage.setItem('runway_country', v);
    } catch (x) {}
    withCountry(v, () => {
      if (CTY !== v) return;
      setCountry(v);
      sel = SECTORS.some((x) => x.id === sel && !x.hidden) ? sel : SECTORS[0].id;
      setState(introS());
      render();
      const n2 = $('#nm'),
        c2 = $('#co');
      if (n2) n2.value = nm;
      if (c2) c2.value = co;
      if (W.on) setLandmark(CT0());
    });
  },
  inStep: (v: any) => {
    if (v === 'next' && INSTEP === IN_YOU && !inCheck(IN_YOU)) return;
    setInStep(v === 'next' ? INSTEP + 1 : v === 'prev' ? INSTEP - 1 : +v);
  },
  nmPick: (v: any) => {
    const [id, ...r] = String(v).split('|'),
      el: any = $('#' + id);
    if (el) {
      el.value = r.join('|');
      el.classList.remove('in-miss');
    }
    inSync();
  },
  start: () => startGame(false),
  demo: () => startGame(true),
  recapStart: () => {
    LM = { k: 'recap', i: 0 };
    renderModal();
  },
  recapRestart: () => stepMemory(-Infinity),
  recapNext: () => stepMemory(1),
  recapPrev: () => stepMemory(-1),
  filmReplay: () => {
    const md = $('#modal');
    if (!md?.classList.contains('rw-screen')) return;
    if (S.pending?.k === 'listed') snd('openingBell');
    else if (S.pending?.k === 'goal') snd('wired');
    md.classList.add('rw-still');
    void md.offsetWidth;
    md.classList.remove('rw-still');
    md.querySelector('[data-act="filmSkip"]')?.focus({ preventScroll: true });
  },
  filmSkip: () => {
    const md = $('#modal');
    if (!md?.classList.contains('rw-screen')) return;
    md.classList.add('rw-still');
    md.querySelector('.rw-report button')?.focus({ preventScroll: true });
  },
  bidPreview: (v: any) => {
    const card = cardById(S.card);
    if ((!card?.pilotStep && card?.beat !== 'angel') || !card?.c?.[+v]) return;
    draftDeal = { key: dealKey(), index: +v };
    render();
    document.querySelector<HTMLButtonElement>('.rw-bids [aria-pressed="true"]')?.focus({ preventScroll: true });
    showNext('.rw-sign .btn');
  },
  sitePreview: (v: any) => {
    sitePreview = { company: S.co, i: +v };
    setHTML($('#below'), cardPanel());
    showNext('[data-act=workplace]');
  },
  workplace: (v: any) => send({ type: 'workplace', i: +v }),
  area: (v: any) => send({ type: 'area', i: +v }),
  doors: () => send({ type: 'doors' }),
  firstHire: (v: string) => {
    const [i, promise, t] = v.split('|');
    return send({ type: 'firstHire', i: +i, on: promise === '1', t });
  },
  firstOrder: (v: string) => {
    const [choice, price] = v.split('|');
    return send({ type: 'firstOrder', i: +choice, t: price });
  },
  choose: (v: any) => {
    draftDeal = null;
    try {
      const cd = cardById(S.card),
        ch = cd && cd.c && cd.c[+v];
      if (ch) addProp(ch.l);
    } catch (e) {}
    return send({ type: 'choose', i: +v });
  },
  next: (v: any) => {
    months++;
    if (months % 4 === 0) interstitial('next-month');
    send({ type: 'next', pilot: v === 'pilot', ...(String(v).startsWith('play:') ? { id: String(v).slice(5) } : {}) });
  },
  tile: (v: any) => {
    const i = +v,
      b = S.b.find((x: any) => x.i === i);
    LM = b ? { k: 'bld', i } : { k: 'build', i };
    renderModal();
  },
  /* a sign in the city says what is wrong; the departments hold the figures to find out why */
  needPin: (v: any) => {
    const p = (W.pins || [])[+v];
    if (!p) return;
    snd('click');
    if (p.act === 'works') return A.tile(p.i);
    return A.depts();
  },
  build: (v: any) => {
    if (!sure('build:' + v, !!spendOf('build', v)?.risky)) return;
    const i = LM && LM.i;
    LM = null;
    send({ type: 'build', t: v, i, on: busy() >= S.builders });
  },
  upgrade: (v: any) => {
    if (sure('upgrade:' + v, !!spendOf('upgrade', +v)?.risky))
      send({ type: 'upgrade', i: +v, on: busy() >= S.builders });
  },
  unhire: (v: any) => {
    if (sure('unhire:' + v, true)) send({ type: 'unhire', r: String(v) });
  },
  unbuild: (v: any) => {
    if (sure('unbuild:' + v, true)) send({ type: 'unbuild', i: +v });
  },
  collect: (v: any) => {
    send({ type: 'collect', i: +v });
  },
  collectAll: () => {
    send({ type: 'collectAll' });
  },
  gloss: (v: any) => {
    LM = { k: 'gloss', t: v || '' };
    renderModal();
  },
  close: () => {
    const P = S && S.pending;
    if (CHECKING && P && LM && LOOKABLE.has(LM.k)) {
      CHECKING = false;
      LM = null;
      renderModal();
      return;
    }
    CHECKING = false;
    if (P && P.k === 'exit') {
      send({ type: 'exitClose' });
      return;
    }
    if (P && ((P.k === 'succ' && !P.forced) || (SERVER_INFO.includes(P.k) && !(P.k === 'scene' && P.choices))))
      send({ type: 'dismiss' });
    else {
      LM = null;
      renderModal();
    }
  },
  ev: (v: any) => {
    const rt = EVSEEN ? Date.now() - EVSEEN.at : 0;
    if (EVSEEN && EVSEEN.k && typeof EVSEEN.k === 'string') CHO = { ev: EVSEEN.k, mine: +v, data: null };
    EVSEEN = null;
    /* the inbox (or another page) opened before this decision does not come back on top of its result */
    if (LM && LOOKABLE.has(LM.k)) LM = null;
    CHECKING = false;
    send({ type: 'ev', i: +v, rt });
  },
  attack: (v: any) => send({ type: 'attack', k: +v }),
  expand: (v: any) => send({ type: 'expand', k: +v }),
  cityMenu: () => send({ type: 'cityMenu' }),
  pitch: async () => {
    await send({ type: 'pitch' });
  },
  raise: () => {
    LM = { k: 'raise' };
    renderModal();
  },
  captable: () => {
    LM = { k: 'captable' };
    renderModal();
  },
  deck: async (v: any) => {
    await send({ type: 'deck', i: +v });
    if (S.fr) {
      LM = { k: 'raise' };
      renderModal();
    }
  },
  reach: (v: any) => {
    const [k, w] = String(v).split('|');
    send({ type: 'reach', k: +k, on: w === '1' });
  },
  counter: (v: any) => {
    const [k, w] = String(v).split('|');
    send({ type: 'counter', k: +k, v: +w });
  },
  sign: (v: any) => {
    LM = null;
    send({ type: 'sign', k: +v });
  },
  levers: () => {
    const g = (id: any) => +(($('#' + id) || {}).value || 0);
    send({
      type: 'levers',
      price: g('lv-price') / 100,
      disc: g('lv-disc'),
      budget: g('lv-budget'),
      mix: [g('lv-m0'), g('lv-m1'), g('lv-m2')],
      share: g('lv-share'),
    });
    toast("New plan saved: watch next month's numbers");
  },
  financeMonth: (v: any) => {
    const row = S.fin.months.slice(-12)[Number(v)];
    if (!row) return;
    financeMonth = { company: S.co, month: row.m };
    renderModal();
    $('#sheet .cash-bars [aria-pressed="true"]')?.focus({ preventScroll: true });
  },
  finTab: (v: any) => {
    FINTAB = v;
    LEDN = LEDP();
    renderModal();
    const sheet = $('#sheet');
    if (sheet) {
      sheet.scrollTop = 0;
      sheet.querySelector('.fn-tab.on')?.focus({ preventScroll: true });
    }
  },
  ledF: (v: any) => {
    LEDF = v;
    LEDN = LEDP();
    renderModal();
  },
  ledMore: () => {
    LEDN += PHONE() ? 30 : 100;
    renderModal();
  },
  pa: (v: any) => send({ type: 'pa', i: +v }),
  ruleStop: (v: any) => send({ type: 'rule', id: String(v) }),
  /* a floor you paid for is something to look at: close the sheet and go to the tower */
  floor: async (v: any) => {
    const n = S.tower?.f?.length || 0;
    await send({ type: 'floor', id: String(v) });
    const h = S?.phase === 'hq' && S.b.find((b: any) => b.t === 'hq' && b.i < PLOT);
    if (!h || (S.tower?.f?.length || 0) <= n) return;
    if (!S.pending) LM = null;
    renderModal();
    if (W.on && vci() === 0) {
      focus(...(tilePos(h.i) as [number, number]));
      /* look at the top of it, where the new floor is, not at the front door */
      W.goal.y = Math.min(14, bh(h)) * 0.6;
      W.spotlight = 2.5;
    }
  },
  keep: (v: any) => send({ type: 'keep', id: String(v) }),
  term: (v: any) => {
    const [p, at] = String(v).split('|');
    send({ type: 'term', p: +p, ...(at ? { v: +at } : {}) });
  },
  pricePick: (v: any) => {
    PRICEAT = +v;
    renderModal();
  },
  walk: () => send({ type: 'walk' }),
  team: () => {
    LM = { k: 'team' };
    renderModal();
  },
  hire1: (v: any) => {
    if (sure('hire:' + v, !!spendOf('hire', v)?.risky)) send({ type: 'hire', r: v });
  },
  hireC: (v: any) => {
    const [r, i] = String(v).split('|');
    if (!sure('hire:' + v, !!spendOf('hire', r)?.risky)) return;
    send({ type: 'hire', r, i: +i });
  },
  cityLead: (v: any) => {
    const [i, id] = String(v).split('|');
    send(id ? { type: 'cityLead', i: +i, id } : { type: 'cityLead', i: +i });
  },
  fire: (v: any) => send({ type: 'fire', r: v }),
  builder: () => send({ type: 'builder' }),
  financeRule: async (v: string) => {
    await send({ type: 'financeRule', p: Number(v) });
    renderModal();
  },
  ordersOn: async () => {
    await send({ type: 'orders', id: 'hire', p: 9 });
    await send({ type: 'orders', id: 'build', p: 9 });
    toast('Done. Change it any time in Finances, under Plan.');
  },
  orders: async (v: string) => {
    const [id, n] = String(v).split(':');
    await send({ type: 'orders', id, p: Number(n) });
    renderModal();
  },
  campusOpen: (v: any) => {
    LM = { k: 'campus', filter: v || '' };
    renderModal();
  },
  campusRoad: () => {
    LM = { k: 'roadmap' };
    renderModal();
  },
  campusStart: (id: string) => {
    const p = E.campusOptions().find((x) => x.id === id);
    if (p) send({ type: 'campus', id, ...(p.role && p.rank ? { on: !p.enabled } : {}) });
  },
  /* the buildings screen: switch city without leaving it */
  bldCity: (v: any) => {
    if (!S.cities.includes(v)) return;
    const keep = LM && LM.k === 'blist' ? LM : { k: 'blist' };
    if (v !== vcity()) A.goCity(v);
    LM = { k: 'blist', capacity: keep.capacity, first: keep.first };
    renderModal();
  },
  /* "Show in city": close the sheet and bring the camera to that building */
  locate: (v: any) => {
    const b = S.b.find((x: any) => x.i === +v);
    LM = null;
    renderModal();
    if (!b || !W.on) return;
    try {
      const [x, z] = tilePos(b.i);
      focus(x, z);
      /* come down to the building: from whole-campus height it is a few pixels on a phone (locate-zoom.ts) */
      W.goalDist = locateDist(W.goalDist || W.dist, viewD());
      W.spotlight = 2.5;
    } catch (e) {}
    toast(bn(b) + (b.lvl ? ' · level ' + b.lvl : ''));
  },
  landFor: (v: any) => {
    LM = { k: 'land', c: vcity(), p: String(v) };
    renderModal();
  },
  /* from a department that needs room, the kind of building it needs is the first row */
  bldList: (v?: any) => {
    LM = { k: 'blist', ...(v && B[v] ? { first: String(v) } : {}) };
    renderModal();
  },
  /* "Build: Payments Lab" on a need opens the build menu on a free plot with that building on top, one tap from
     building it. It used to open the list of what you already own. If there is nowhere to put one, the list opens
     with the reason and the way out. */
  needBuild: (v: any) => {
    const t = String(v || '');
    if (!B[t]) return A.bldList();
    let at: any = null;
    try {
      at = E.buildSite(t, vcity());
    } catch (e) {}
    if (!at) return A.bldList();
    if (at.c && at.c !== vcity()) A.goCity(at.c);
    LM = at.i >= 0 ? { k: 'build', i: at.i, want: t } : { k: 'blist', want: t, stuck: at.stuck };
    renderModal();
  },
  rot: (v: any) => {
    if (W.on) W.turn = (W.turn ?? W.yaw) + (+v * Math.PI) / 4;
  },
  zoom: (v: any) => {
    if (W.on) W.goalDist = Math.min(maxDist(), Math.max(12, W.goalDist + +v * Math.max(5, W.goalDist * 0.16)));
  },
  /* the whole city, and back to the campus */
  cityView: () => {
    if (!W.on || !W.real) return;
    if (LM) {
      LM = null;
      renderModal();
    }
    if (W.goalDist > WIDEFROM) return A.view();
    W.spotlight = 0;
    W.arrive = null;
    /* close to north up, so it reads like the map people know; aimed a little south, where it is nearest */
    W.turn = VIEW.yaw;
    W.goal = { x: VIEW.x, z: VIEW.z };
    W.goalDist = cityDist();
    W.goalPitch = VIEW.pitch;
  },
  view: () => {
    if (W.on) {
      const home = S.phase === 'garage';
      W.spotlight = 0;
      W.turn = home ? 0.43 : 0.56;
      W.goal = home ? { x: 1, z: 0 } : homeView();
      W.goalDist = viewD();
      W.goalPitch = home ? 0.57 : viewP();
    }
  },
  ask: () => {
    LM = { k: 'ask' };
    renderModal();
    loadMe().then(() => {
      if (LM && LM.k === 'ask') renderModal();
    });
  },
  askWho: (v: any) => {
    ASK.who = v;
    renderModal();
  },
  askGo: () => askGo(),
  askSug: (v: any) => askGo(v),
  watchAdAsk: () => watchAd('ask').then(() => renderModal()),
  featGuide: () => {
    LM = { k: 'featGuide' };
    renderModal();
    renderBar();
  },
  guideGo: (v: any) => {
    if (v === 'side') {
      LM = null;
      renderModal();
      if (SIDEOFF && A.sideTog) A.sideTog();
      toast('Raise from the button at the top of the side panel.');
      return;
    }
    const [a, t] = String(v).split(':');
    if (a === 'fin') {
      FINTAB = t || 'dash';
      LM = { k: 'fin' };
      renderModal();
    }
  },
  exitOpen: () => {
    LM = null;
    send({ type: 'exitOpen' });
  },
  exitCounter: (v: any) => {
    const [k, l] = String(v).split('|');
    send({ type: 'exitCounter', k: +k, v: +l });
  },
  exitAccept: (v: any) => send({ type: 'exitAccept', k: +v }),
  playbook: () => {
    const P = S && S.pending;
    LM = { k: 'playbook' };
    if (P && SERVER_INFO.includes(P.k) && !(P.k === 'scene' && P.choices)) send({ type: 'dismiss' });
    renderModal();
  },
  reg: (v: any) => {
    LM = { k: 'reg', id: v };
    renderModal();
  },
  file: (v: any) => {
    const [a, b] = String(v).split('|');
    const quiz = !!document.querySelector('#filingQuiz:checked');
    if (LM?.k !== 'playbook') LM = null;
    send({ type: 'file', id: a, on: quiz, ...(b ? { v: b } : {}) });
  },
  fileAll: async (v: any) => {
    if (LM?.k !== 'playbook') LM = null;
    for (const id of String(v).split(',')) await send({ type: 'file', id, on: false });
  },
  ans: (v: any) => send({ type: 'ans', i: +v }),
  scene: (v: any) => send({ type: 'scene', i: +v }),
  endMonth: () => send({ type: 'endMonth' }),
  move: () => myMove('mv'),
  emove: () => myMove('emv'),
  moveMsg: (v: any) => myMove('mm-' + String(v), String(v)),
  speed: (v: any) => send({ type: 'speed', v: +v }),
  badges: () => {
    LM = { k: 'badges' };
    renderModal();
  },
  fin: () => {
    lookFirst();
    financeMonth = null;
    FINTAB = 'dash';
    LM = { k: 'fin' };
    renderModal();
  },
  landmark: tourLandmark,
  cityinfo: () => {
    LM = { k: 'cityp' };
    renderModal();
  },
  monthsHelp: () => {
    const m = E.monthsInfo(now());
    LM = { k: m.on && !m.ok ? 'wait' : 'months' };
    renderModal();
  },
  brandOpen: () => {
    LM = { k: 'brand' };
    renderModal();
  },
  wrstory: () => {
    LM = { k: 'wrapped' };
    renderModal();
  },
  duelSet: (v: any) => {
    const k = String(v);
    let row = null;
    for (const l of (LGS && LGS.leagues) || [])
      for (const r of [...(l.week || []), ...(l.season || [])]) if (r.key === k) row = r;
    if (!row) return;
    const D = DUEL();
    if (D && D.key === k) return toast(`${row.name} is already your rival.`);
    duelSave({ key: k, name: row.name, company: row.company || '', since: weekId(), rec: { w: 0, l: 0, d: 0 } });
    toast(`${row.name} is your rival now. Beat their growth every week.`);
    renderModal();
  },
  pledgeWhy: () => {
    let d = null;
    try {
      d = E.founderDNA().pledge;
    } catch (e) {}
    if (!d) return;
    toast(
      d.broke != null
        ? `Pledge broken in ${E.monthLabel(d.broke)}: "${d.n}". ${d.why || ''} It no longer counts for a badge this company; you can make a new pledge for your next one.`
        : `Your pledge: "${d.n}". Keep it for a full year to earn the badge.`,
    );
  },
  career: () => {
    LM = { k: 'career' };
    renderModal();
  },
  ctab: (v: any) => {
    CTAB = String(v);
    renderModal();
  },
  rdPick: (v: any) => {
    if (!RD || RD.done) return;
    const k = String(v);
    RD.picks = RD.picks.includes(k) ? RD.picks.filter((x: any) => x !== k) : [...RD.picks, k];
    renderModal();
  },
  rdGo: () => {
    if (!RD || RD.done) return;
    const mp = RD.sc.plan[RD.s.m],
      r = RDm.simulate(RD.s, RD.picks, mp),
      hit = r.res.filter((x) => !x.ok && !x.opp).length,
      won = r.res.filter((x) => x.ok && x.opp).length;
    RD.s = r.s;
    RD.hist.push(RD.s.cash < 0 ? '💀' : hit ? '🔥' : won ? '⭐' : '🛡️');
    RD.log.unshift(`Month ${RD.s.m}: ${r.out.length ? r.out.join(' ') : 'A clean month.'}`);
    RD.picks = [];
    if (RD.s.cash < 0 || RD.s.m >= RDm.MONTHS) RD.done = true;
    renderModal();
  },
  rdCopy: () => {
    const t = (RD && RD.share) || (rdSaved() || {}).share || '';
    try {
      navigator.clipboard.writeText(t).then(
        () => toast('Copied. Paste it anywhere.'),
        () => toast('Select the text to copy it.'),
      );
    } catch (e) {
      toast('Select the text to copy it.');
    }
  },
  rdPractice: () => {
    rdStart(true);
    renderModal();
  },
  pplUse: async (v: any) => {
    await send({ type: 'pplUse', id: String(v) });
    if (LM) renderModal();
  },
  fcTog: () => {
    FCOPEN = !FCOPEN;
    render();
  },
  offHide: (v: any) => {
    OFFHIDE = [...OFFHIDE, String(v)].slice(-20);
    try {
      localStorage.setItem('offhide', JSON.stringify(OFFHIDE));
    } catch (e) {}
    render();
  },
  brandSet: async (v: any) => {
    const [c, e] = String(v).split('.').map(Number);
    await send({ type: 'brand', c, e });
    if (LM && LM.k === 'brand') renderModal();
  },
  /* open one page of the Company sheet */
  coPage: (v: any) => {
    COTAB = 'depts';
    COPAGE = String(v);
    renderModal();
    const sh = $('#sheet');
    if (sh) sh.scrollTop = 0;
  },
  coTab: (v: any) => {
    COTAB = v === 'depts' ? 'depts' : 'now';
    renderModal();
    const sh = $('#sheet');
    if (sh) sh.scrollTop = 0;
  },
  sideTog: () => {
    if (PHONE()) {
      COTAB = 'now';
      return A.depts();
    }
    SIDEOFF = !SIDEOFF;
    try {
      localStorage.setItem('pinkslip-side', SIDEOFF ? 'off' : 'on');
    } catch (e) {}
    render();
  },
  seeCity: () => {
    /* phones: slide the month's card down to a slim strip so the city or painting can be seen, and back */ const on =
      !document.body.classList.contains('see-city');
    document.body.classList.toggle('see-city', on);
    const b = $('#seecity');
    if (b) {
      b.textContent = on ? 'Show card' : 'Lower card';
      b.setAttribute('aria-pressed', String(on));
    }
    $('#world')?.dispatchEvent(new Event('runway:refit'));
    setTimeout(() => requestAnimationFrame(layoutStage), 380);
  },
  cofG: (v: any) => {
    COFG = v === 'm' || v === 'n' ? v : 'f';
    try {
      localStorage.setItem('runway-cofg', COFG);
    } catch (e) {}
    document
      .querySelectorAll('[data-act=cofG]')
      .forEach((b: any) => b.setAttribute('aria-checked', String(b.dataset.v === COFG)));
  },
  noir: () => {
    streetView = !streetView;
    render();
  },
  lightCycle: () => {
    lightMode = (lightMode + 1) % 3;
    try {
      localStorage.setItem('runway-light', String(lightMode));
    } catch {}
    render();
  },
  capacityList: () => {
    LM = { k: 'blist', capacity: true };
    renderModal();
  },
  /* quiet music, off until it is turned on (music.ts) */
  music: () => {
    MUS.on = !MUS.on;
    try {
      localStorage.setItem('runway-music', MUS.on ? 'on' : 'off');
    } catch (e) {}
    if (MUS.on) MUSIC.start();
    else MUSIC.stop();
    renderBar();
  },
  mute: () => {
    SND.on = !SND.on;
    try {
      localStorage.setItem('pinkslip-sound', SND.on ? 'on' : 'off');
    } catch (e) {}
    renderBar();
    if (SND.on) snd('ok');
  },
  aitoggle: () => send({ type: 'ai', on: !S.aiOn }),
  coach: (v: any) => {
    v = v || $('#coach').dataset.v;
    if (!v) return;
    if (v === 'dayOpen') {
      A.dayOpen();
      return;
    }
    if (v === 'vote') {
      LM = { k: 'vote' };
      renderModal();
      return;
    }
    if (v === 'wait') {
      LM = { k: 'wait' };
      renderModal();
      return;
    }
    if (v === 'months') {
      LM = { k: 'months' };
      renderModal();
      return;
    }
    if (v === 'inbox') {
      A.inbox && A.inbox();
      return;
    }
    if (v === 'depts') {
      LM = { k: 'depts' };
      renderModal();
      return;
    }
    if (v === 'scroll') {
      const b = $('#below');
      if (b) {
        b.scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'start' });
        /* #below scrolls on its own on phones: bring its main button into view too */ const n = b.querySelector(
          '[data-act=next],[data-act=choose],[data-act=pitch]',
        );
        if (n) n.scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'nearest' });
      }
      return;
    }
    if (v.startsWith('reg:')) return A.reg(v.slice(4));
    if (v === 'build') {
      const i = Array.from({ length: PLOT }, (_, k) => vci() * PLOT + k).find(
        (k) => plotOpen(k) && !S.b.some((b: any) => b.i === k),
      );
      if (i != null) {
        LM = { k: 'build', i };
        renderModal();
      }
      return;
    }
    if (v === 'hqup') {
      const h = S.b.find((b: any) => b.t === 'hq' && b.i < PLOT);
      if (h) {
        LM = { k: 'bld', i: h.i };
        renderModal();
      }
      return;
    }
    if (A[v]) A[v]();
  },
  askReset: () => {
    LM = { k: 'reset' };
    renderModal();
  },
  newCompany: (v: any) => {
    try {
      sessionStorage.setItem('rw-again', JSON.stringify({ retry: v === 'retry', at: Date.now() }));
    } catch (e) {}
    location.assign('/?again=1');
  },
  openRaise: async () => {
    await send({ type: 'dismiss' });
    LM = { k: 'raise' };
    renderModal();
  },
  askRetire: () => {
    LM = { k: 'retire' };
    renderModal();
  },
  retire: () => {
    LM = null;
    send({ type: 'retire' });
  },
  guide: (v: any) => send({ type: 'guide', i: +v }),
  turf: () => {
    if (!turfNow()) return;
    LM = { k: 'turf' };
    renderModal();
  },
  /* ---------- the founder's fortnight: the page, placing work on a half-day, and its answers (fortnight-screen.ts) ---------- */
  fortnightOpen: () => {
    FNPICK = '';
    LM = { k: 'fortnight' };
    renderModal();
  },
  fnPick: (v: string) => {
    FNPICK = v || '';
    renderModal();
    /* the calendar is above the options: bring it back into view to pick the half-day */
    if (FNPICK)
      setTimeout(
        () => document.querySelector('.fn-placing')?.scrollIntoView({ block: 'start', behavior: 'smooth' }),
        0,
      );
  },
  fnAdd: (v: string) =>
    fortnightSend({ do: 'add', a: FNPICK.replace(/\+$/, ''), s: +v, ...(FNPICK.endsWith('+') ? { by: 1 } : {}) }),
  fnDrop: (v: string) => fortnightSend({ do: 'drop', a: v }),
  /* fortnight work started from the building it is done in: the work, the half-day, and 1 when handed to the lead */
  fnHere: (v: string) => {
    const [a, s, by] = v.split('|');
    return fortnightSend({ do: 'add', a, s: +s, ...(by ? { by: 1 } : {}) });
  },
  fnBegin: () => fortnightSend({ do: 'begin' }),
  fnGo: () => fortnightSend({ do: 'go' }),
  fnAnswer: (v: string) => fortnightSend({ do: v }),
  theMarket: () => {
    MKDATA = undefined;
    LM = { k: 'theMarket' };
    renderModal();
    fetch('/api/market')
      .then((r) => r.json())
      .then((j) => (MKDATA = j.market || null))
      .catch(() => (MKDATA = null))
      .then(() => LM?.k === 'theMarket' && renderModal());
  },
  become: () => {
    BEPICK = '';
    LM = { k: 'become' };
    renderModal();
  },
  becomePick: (v: any) => {
    BEPICK = v;
    renderModal();
  },
  becomeGo: (v: any) => {
    if (LM?.k === 'become' && v === 'later') LM = null;
    else if (LM?.k === 'become') LM = { k: 'become' };
    if (v === 'later' && S.pending?.k !== 'become') return renderModal();
    send({ type: 'become', id: v });
  },
  becomeWork: (v: any) => {
    const [id, i] = String(v).split('|');
    BEPICK = '';
    send({ type: 'become', id, ...(i ? { i: +i } : {}) });
  },
  turfCity: (v: any) => {
    LM = null;
    A.goCity(v);
  },
  turfPlay: (v: any) => {
    const b = turfNow()?.battle;
    if (b && Date.now() - TURFAT < 600) return;
    const push = String(v).startsWith('push:');
    send({
      type: 'turf',
      id: push ? v.slice(5) : v,
      ...(push ? { on: true } : {}),
      ...(b && b.st && !b.over ? { i: b.no } : {}),
    });
  },
  turfMove: (v: any) => {
    const f = turfNow()?.front ?? -1;
    send({ type: 'founderMove', id: v, ...(f >= 0 ? { on: true, k: f } : {}) });
  },
  buyback: () => send({ type: 'buyback' }),

  goCity: (v: any) => {
    if (!S.cities.includes(v)) return;
    streetView = false;
    const P = S.pending;
    VC = v;
    LM = null;
    if (P && SERVER_INFO.includes(P.k)) send({ type: 'dismiss' });
    if (W.on) {
      W.goal = homeView();
      W.goalDist = viewD();
      W.goalPitch = viewP();
      W.tkey = '';
    }
    toast(v === S.city ? `Back at HQ in ${v}` : `Travelled to your ${v} branch`);
    render();
  },
  world: () => {
    LM = { k: 'world' };
    renderModal();
  },
  compete: () => {
    LM = { k: 'compete' };
    renderModal();
    if (ME && !ME.guest) {
      loadLeagues();
      loadSeasonRun();
      loadTeam();
      loadOffers();
      loadDemo();
      loadFeed();
    }
  },
  feedReact: async (v: any) => {
    const [id, r] = String(v).split(':');
    const j = await api('/api/feed', { id: +id, r });
    if (j && j.ok) {
      FEED = j;
      renderModal();
    } else if (j && j.error) toast(j.error);
  },
  frontPage: () => frontPage(),
  cmpTab: (v: any) => {
    CMPTAB = v;
    renderModal();
  },
  offerOpen: (v: any) => {
    let row = null;
    for (const l of (LGS && LGS.leagues) || [])
      for (const r of [...(l.week || []), ...(l.season || [])]) if (r.key === v) row = r;
    if (!row) return;
    LM = { k: 'offer', key: v, name: row.name, company: row.company, value: row.value };
    renderModal();
  },
  offerSend: async (v: any) => {
    if (!LM || LM.k !== 'offer') return;
    const j = await api('/api/offers', { op: 'offer', key: LM.key, price: +v });
    if (j && j.ok) {
      OFFERS = j;
      toast('Offer sent. They will see it when they next open the game.');
      LM = { k: 'compete' };
      renderModal();
    } else if (j && j.error) toast(j.error);
  },
  offerDo: async (v: any) => {
    const [op, id] = String(v).split(':');
    if (op === 'accept' && OFFACC !== id) {
      OFFACC = id;
      renderModal();
      return;
    }
    OFFACC = '';
    const j = await api('/api/offers', { op, id });
    if (j && j.ok) {
      OFFERS = j;
      if (op === 'accept') {
        LM = null;
        await sync();
        toast('You sold your company.');
      } else {
        toast(op === 'decline' ? 'Offer declined.' : 'Offer withdrawn.');
        render();
        renderModal();
      }
    } else if (j && j.error) {
      toast(j.error);
      loadOffers();
    }
  },
  demoEnter: async () => {
    const j = await api('/api/demo', { op: 'enter' });
    if (j && j.ok) {
      DEMO = j;
      toast("Your company is in this week's demo day.");
      renderModal();
    } else if (j && j.error) toast(j.error);
  },
  pledge: async (v: any) => {
    const k = v === 'none' ? null : v;
    const j = await api('/api/pledge', { k });
    if (j && j.ok) {
      if (ME && ME.founder) ME.founder.pledge = j.pledge;
      toast(k ? 'Pledge made. It starts with your next company.' : 'Pledge cleared.');
      render();
    } else toast((j && j.error) || 'Could not save your pledge.');
  },
  demoBack: async (v: any) => {
    const [k, a] = String(v).split(':');
    const cur = ((DEMO && DEMO.table) || []).find((r: any) => r.key === k);
    const j = await api('/api/demo', { op: 'back', key: k, amount: ((cur && cur.mine) || 0) + +a });
    if (j && j.ok) {
      DEMO = j;
      renderModal();
    } else if (j && j.error) toast(j.error);
  },
  slotGo: (v: any) => switchSlot(v === 'season' || v === 'team' ? v : 'main'),
  teamShare: () => teamShare(),
  shareImgGo: () => shareImgGo(),
  chain: () => {
    CHV = {};
    LM = { k: 'chain' };
    renderModal();
  },
  chainSt: (v: any) => {
    CHV = { st: String(v) };
    LM = { k: 'chain' };
    renderModal();
  },
  chainAsk: async (v: any) => {
    const [id, i, k] = String(v).split(':');
    await send({ type: 'chainAsk', id, i: +i, k: +k });
    renderModal();
  },
  chainSign: async (v: any) => {
    const [id, i, k] = String(v).split(':');
    await send({ type: 'chainSign', id, i: +i, k: +k || 0 });
    renderModal();
  },
  chainBackup: async (v: any) => {
    await send({ type: 'chainBackup', id: String(v) });
    renderModal();
  },
  aiTools: async (v: any) => {
    await send({ type: 'aiTeam', r: String(v), v: 2 });
    renderModal();
  },
  aiCut: (v: any) => {
    CHV = { cut: String(v) };
    renderModal();
  },
  aiCutYes: async (v: any) => {
    CHV = {};
    await send({ type: 'aiTeam', r: String(v), v: 1 });
    renderModal();
  },
  dayOpen: () => {
    DJ = null;
    LM = { k: 'day' };
    renderModal();
  },
  prepGo: async (v: any) => {
    await send({ type: 'prep', id: String(v) });
    renderModal();
  },
  playGo: (v: any) => {
    DJ = { v, sel: [], p: 50 };
    LM = { k: 'day' };
    renderModal();
  },
  teamVote: async (v: any) => {
    const j = await api('/api/team', { op: 'vote', yes: v === '1' || v === 1 });
    if (j && j.state) {
      setState(j.state);
      play(j.events || []);
      if (TEAMINFO) TEAMINFO.voted = !!j.state.vote;
      LM = null;
      renderModal();
      const e = (j.events || []).find((x: any) => x.t === 'vote');
      toast(
        j.error ||
          (e && e.result === 'go'
            ? 'The founders agreed: ' + e.label + '.'
            : e && e.result === 'no'
              ? 'The founders said no: ' + e.label + '.'
              : 'Vote recorded. Waiting for the others.'),
      );
    } else if (j && j.error) toast(j.error);
  },
  teamJoin: () => {
    const c = (($('#tmcode') || {}).value || '').trim(),
      r = ($('#tmrole') || {}).value || 'cto';
    if (!c) return toast('Enter the company code your friend sent you.');
    teamJoin(c, r);
  },
  teamLeave: async () => {
    if (Date.now() - TMLEAVE > 6000) {
      TMLEAVE = Date.now();
      toast('Tap Leave again to leave the team company. Your co-founders keep running it.');
      return;
    }
    TMLEAVE = 0;
    const j = await api('/api/team', { op: 'leave' });
    if (j && j.ok) {
      TEAM = null;
      toast('You left the team company.');
      if (SLOT === 'team') switchSlot('main');
      else renderModal();
    }
  },
  cmpOpen: (v: any) => {
    LGOPEN = +v || 0;
    LGTAB = 'season';
    LM = { k: 'leagues' };
    LGLEAVE = null;
    renderModal();
    loadLeagues();
  },
  leagues: () => {
    if (gsAsk('league')) return;
    LM = { k: 'leagues' };
    LGLEAVE = null;
    renderModal();
    loadLeagues();
  },
  lg_tab: (v: any) => {
    LGTAB = v === 'season' ? 'season' : 'week';
    renderModal();
  },
  lg_open: (v: any) => {
    LGOPEN = +v || 0;
    LGLEAVE = null;
    renderModal();
  },
  lg_joincode: (v: any) => joinCode(v),
  lg_create: async () => {
    const n = (($('#lgname') || {}).value || '').trim();
    if (n.length < 3) return toast('Give your league a name (3 to 30 characters).');
    const j = await api('/api/leagues', { op: 'create', name: n, public: !!($('#lgpub') || {}).checked });
    if (j && j.ok) {
      LGS = j;
      LGOPEN = Math.max(
        0,
        (j.leagues || []).findIndex((l: any) => l.code === j.code),
      );
      renderModal();
      toast(`League created. Code ${j.code}: share it with friends.`);
      snd('ok');
    }
  },
  lg_join: async () => {
    const c = (($('#lgcode') || {}).value || '').trim();
    if (!c) return toast('Type the 6-character code your friend sent.');
    await joinCode(c);
  },
  lg_share: (v: any) => shareLeague(v),
  buyPack: (v: any) => buyPack(v),
  lg_leave: (v: any) => {
    LGLEAVE = v;
    renderModal();
  },
  lg_leave_no: () => {
    LGLEAVE = null;
    renderModal();
  },
  lg_leave_yes: async () => {
    const id = LGLEAVE;
    LGLEAVE = null;
    const j = await api('/api/leagues', { op: 'leave', id });
    if (j && j.ok) {
      LGS = j;
      LGOPEN = 0;
      toast('You left the league.');
    }
    renderModal();
  },
  league: async () => {
    LM = { k: 'league' };
    renderModal();
    const c = vcity();
    try {
      const [r, q] = await Promise.all([
        fetch('/api/league/city?city=' + encodeURIComponent(c)),
        fetch('/api/season?city=' + encodeURIComponent(c)),
      ]);
      const j = await r.json(),
        k = await q.json();
      LEAGUE = { city: c, rows: j.league || [] };
      SEASON = { city: c, season: k.season, endsIn: k.endsIn || 0, board: k.board || [] };
    } catch (e) {
      LEAGUE = { city: c, rows: [] };
      SEASON = { city: c, season: '', endsIn: 0, board: [] };
    }
    if (LM && LM.k === 'league') renderModal();
  },
  share: () => shareCard(),
  wrshare: () => wrappedCard(),
  wrnext: () => {
    const d = document.querySelector('.wr-deck');
    if (d) d.scrollBy({ left: d.clientWidth, behavior: RM ? 'instant' : 'smooth' });
  },
  wrprev: () => {
    const d = document.querySelector('.wr-deck');
    if (d) d.scrollBy({ left: -d.clientWidth, behavior: RM ? 'instant' : 'smooth' });
  },
  group: () => {
    LM = { k: 'group' };
    renderModal();
  },
  empire: () => {
    LM = { k: 'empire', tab: 'market' };
    renderModal();
  },
  e_tab: (v: any) => {
    LM = { k: 'empire', tab: v };
    renderModal();
  },
  e_priv: () => send({ type: 'goPriv' }),
  e_relist: () => {
    LM = null;
    send({ type: 'relist' });
  },
  e_cash: () => send({ type: 'cashOut' }),
  e_open: (v: any) => send({ type: 'abroad', id: v }),
  e_file: (v: any) => send({ type: 'abFile', id: v }),
  e_push: (v: any) => send({ type: 'abPush', id: v }),
  e_inv: (v: any) => send({ type: 'invest', k: +v }),
  e_adv: (v: any) => send({ type: 'advise', i: +v }),
  e_succ: () => {
    LM = null;
    send({ type: 'succMenu' });
  },
  succeed: (v: any) => send({ type: 'succeed', k: +v }),
  g_fit: (v: any) => send({ type: 'venture', sector: String(v) }),
  g_venture: () => send({ type: 'venture', sector: ($('#vsec') || {}).value, name: ($('#vnm') || {}).value || '' }),
  g_buy: (v: any) => {
    const [k, pay] = String(v).split('|');
    send({ type: 'acquire', k: +k, pay });
  },
  g_merge: (v: any) => send({ type: 'mergeDiv', id: v }),
  g_spin: (v: any) => send({ type: 'spinoff', id: v }),
  g_sell: (v: any) => send({ type: 'divest', id: v }),
  g_close: (v: any) => send({ type: 'closeDiv', id: v }),
  g_hostile: (v: any) => send({ type: 'hostile', k: +v }),
  planTime: async (v: string) => {
    const [id, i, t] = v.split('|');
    await send({ type: 'planTime', id, i: +i, ...(t ? { t } : {}) });
    renderModal();
  },
  personalOpen: () => {
    LM = { k: 'personal' };
    renderModal();
  },
  personalPick: async (v: string) => {
    const [i, k] = v.split('|').map(Number);
    await send({ type: 'founderTime', i, k });
    renderModal();
  },
  groupShare: (v: string) => {
    const [id, p] = v.split('|');
    return send({ type: 'shareCapacity', id, p: +p });
  },
  g_invest: (v: any) => send({ type: 'investDiv', id: v }),
  g_rebrand: () => send({ type: 'rebrand', name: ($('#rbn') || {}).value || '' }),
  missions: () => {
    LM = { k: 'missions' };
    renderModal();
    loadMe();
  },
  shop: () => {
    LM = { k: 'shop' };
    renderModal();
    loadMe();
  },
  claim: async (v: any) => {
    const j = await api('/api/missions/claim', { id: v });
    if (j && j.ok) {
      toast('Mission complete: gems added');
      snd('coin');
    }
    await loadMe();
  },
  buySkin: async (v: any) => {
    const j = await api('/api/shop', { op: 'buySkin', id: v });
    if (j && j.ok) {
      toast('New campus skin unlocked');
      snd('win');
    }
    await loadMe();
  },
  equip: async (v: any) => {
    await api('/api/shop', { op: 'equip', id: v });
    await loadMe();
  },
  buyWc: async () => {
    const j = await api('/api/shop', { op: 'wildcard' });
    if (j && j.ok) {
      toast('+1 Wildcard');
      snd('coin');
    }
    await loadMe();
  },
  ad: (v: any) => watchAd(v),
  landBuy: () => {
    const c = LM && LM.c,
      p = LM && LM.p;
    LM = null;
    send({ type: 'land', k: S.cities.indexOf(c), id: p });
  },
  dlm: (v: any) => answerDilemma(+v),
  dlmGo: () => {
    LM = null;
    renderModal();
    const d = document.querySelector('.dlm');
    if (d) d.scrollIntoView({ behavior: 'smooth', block: 'center' });
  },
  forecast: () => runForecast(),
  saveGoogle: () => saveToGoogle(),
  gsLater: () => {
    const w = LM && LM.why;
    LM = null;
    if (w === 'league') A.leagues();
    else renderModal();
  },
  yearOpen: () => {
    LM = { k: 'year' };
    renderModal();
  },
  yearPick: (v: string) => {
    const [id, i, level, fee, t, r] = v.split('|');
    send({ type: 'founderYear', id, t, r, i: +i, v: +level, budget: +fee });
  },
  /* the leadership table (leadership-screen.ts). Letting somebody go asks twice. */
  /* the contest for a round (bidding-room.ts) */
  bid: async (v: string) => {
    const [t, k, i] = v.split('|');
    await send({ type: 'bid', t, k: +k, ...(i ? { i: +i } : {}) });
    renderModal();
  },
  seatIn: async (v: string) => {
    const [t, id] = v.split('|');
    await send({ type: 'seat', t, id });
    renderModal();
  },
  seatOut: async (v: string) => {
    const [t, i, k] = v.split('|');
    if (!sure('seat:' + v, true)) return;
    await send({ type: 'seat', t, i: +i, k: +k });
    renderModal();
  },
  seatEmpty: async (v: string) => {
    if (!sure('unseat:' + v, true)) return;
    await send({ type: 'seat', t: v });
    renderModal();
  },
  seatBack: async (v: string) => {
    const [t, r] = v.split('|');
    await send({ type: 'seat', t, r });
    renderModal();
  },
  seatTalk: async (v: string) => {
    const [t, r] = v.split('|');
    await send({ type: 'seat', t, r, on: true });
    renderModal();
  },
  delegate: async (v: string) => {
    const [id, t, budget, i] = v.split('|');
    await send(
      id === 'off'
        ? t
          ? { type: 'delegate', id, t }
          : { type: 'delegate', id }
        : { type: 'delegate', id, t, budget: +budget, i: +i },
    );
    renderModal();
  },
  marketFocus: (v: string) => {
    if (LM?.k === 'ops') {
      LM.district = +v;
      renderModal();
    }
  },
  /* ---------- introductions at HQ ---------- */
  referralHQ: () => {
    const b = S.b.find((x: any) => x.t === 'hq' && x.i < PLOT);
    if (!b) return;
    streetView = false;
    VC = S.city;
    render();
    const [x, z] = tilePos(b.i);
    focus(x, z);
    A.tile(String(b.i));
  },
  referralStart: (v: string) => {
    const [stage, month, target, id] = v.split('|');
    return send({ type: 'startReferral', id, k: +stage, t: month, budget: +target });
  },
  operate: (v: string) => {
    const [id, month, fee, district] = v.split('|');
    send({ type: 'operate', id, i: +month, budget: +fee, k: +district });
  },
  /* put a named person in charge of the works, or with no one named take whoever is there off it (operations.ts) */
  inCharge: (v: string) => send({ type: 'inCharge', ...(v ? { id: v } : {}) }),
  /* the same for the head of the sales office or of marketing: which office, then who (office-heads.ts) */
  /* choose what the company is for, or with nothing named give it up (ambition.ts) */
  bigStop: () => send({ type: 'bigStop' }),
  ambition: (v: string) => send({ type: 'ambition', ...(v ? { id: v } : {}) }),
  /* tell a department what comes first: 'mkt:own', or 'mkt:' for a bit of everything (priority.ts) */
  prio: (v: string) => {
    const [t, id] = v.split(':');
    send({ type: 'prio', t, ...(id ? { id } : {}) });
  },
  /* ask the rival for an agreement, or with nothing named end the one running (rivalry.ts) */
  pact: (v: string) => send({ type: 'pact', ...(v ? { id: v } : {}) }),
  officeHead: (v: string) => {
    const [t, id] = v.split('|');
    return send({ type: 'officeHead', t, ...(id ? { id } : {}) });
  },
  /* let the acting COO mind the dark store during the month, or stop them (operations.ts, storeMind) */
  storeMinder: (v: string) => send({ type: 'storeMinder', on: v === '1' }),
  /* a move in the dark store in the middle of its month (lib/engine/live-store.ts) */
  storeMove: (v: string) => {
    const [id, month] = v.split('|');
    send({ type: 'storeMove', id, i: +month });
  },
  /* ---------- service assignments ---------- */
  extras: () => {
    LM = { k: 'extras' };
    renderModal();
  },
  visitShift: () => {
    const q = E.serviceInfo()?.offer;
    if (!q) return A.ops();
    streetView = false;
    VC = cityOf(q.plot);
    if (W.on) {
      W.tkey = '';
      W.goalDist = viewD();
      W.goalPitch = viewP();
    }
    render();
    const [x, z] = tilePos(q.plot);
    focus(x * 0.75, z * 0.75);
    A.tile(String(q.plot));
  },
  coverService: async (v: string) => {
    if (document.querySelector('.rw-shift[aria-busy="true"]')) return;
    const panel = document.querySelector('.rw-shift');
    panel?.setAttribute('aria-busy', 'true');
    const [i, month, who, fee, method] = v.split('|');
    try {
      await send({ type: 'coverService', i: +i, t: month, name: who, on: method === 'paid', budget: +fee });
    } finally {
      panel?.removeAttribute('aria-busy');
    }
  },
  ops: () => {
    LM = { k: 'ops' };
    renderModal();
  },
  /* from the strip on the main screen: to the two bars, on the Company page of a phone or in the panel beside a wide screen */
  energy: () => {
    if (PHONE() || SIDEOFF) A.sideTog();
    setTimeout(() => {
      const bars = [...document.querySelectorAll<HTMLElement>('.en-two')].find((x) => x.offsetParent);
      bars?.scrollIntoView({ block: 'center' });
    }, 80);
  },
  depts: (page?: string) => {
    lookFirst();
    if (page === 'depts' || page === 'people') {
      COTAB = 'depts';
      COPAGE = page;
    }
    LM = { k: 'depts' };
    renderModal();
  },
  deptFix: (v: any) => {
    const x = String(v).split(':')[1];
    if (A[x]) return A[x]();
  },
  inbox: (id?: string) => {
    lookFirst();
    LM = { k: 'inbox', focusId: id };
    renderModal();
    if ((S.inbox || []).some((m: any) => !m.c && !m.read)) send({ type: 'inboxRead' });
  },
  msg: (v: any) => {
    const [id, i] = String(v).split('|');
    send({ type: 'msg', id, i: +i });
  },
  launchGo: (v: any) => {
    send({ type: 'launch', id: String(v) });
  },
  tourGo: () => {
    LM = null;
    renderModal();
    try {
      localStorage.removeItem('runway-tour');
    } catch (e) {}
    TOURI = 0;
    tourShow();
  },
  buyRival: () => send({ type: 'buyRival' }),
  roadmap: () => {
    LM = { k: 'roadmap' };
    renderModal();
  },
  hudAll: () => {
    HUDALL = !HUDALL;
    setHTML($('#hud'), hudHTML());
  },
  bootGo: () => send({ type: 'bootstrap' }),
  noteOpen: () => {
    if (!NOTE) return;
    $('#note').classList.remove('on');
    LM = { k: 'note' };
    renderModal();
  },
  needGo: async (v: any) => {
    const P = S.pending,
      a = P && P.acts && P.acts[+v];
    if (!a) return;
    await send({ type: 'dismiss' });
    send(a.act);
  },
  openingStats: () => {
    fullOpeningStats = !fullOpeningStats;
    FITW = 0;
    renderBar();
  },
  retry: () => {
    RETRY = true;
    toast('Same market as last time: same climate, same luck. Pick your company and prove you have learned.');
    A.reset();
  },
  reset: () => {
    INSTEP = IN_YOU;
    IDEA_SET = false;
    ORIG = SLOT === 'main' && S?.phase === 'over' ? 'serial' : null;
    sitePreview = null;
    streetView = false;
    LM = null;
    VC = null;
    setState(introS());
    render();
    loadHof();
    if (W.on) {
      W.goal = { x: 0, z: 0 };
      W.goalDist = viewD();
    }
  },
  signout: async () => {
    await fetch('/auth/signout', { method: 'POST' });
    location.href = '/';
  },
};
/* The start screen already asked for the names, business, city and story. Once the server has said whether a company
   is running, the new one is started straight from those answers. Nothing here goes through the old in-game set-up:
   if the company cannot be started, the player is taken back to the start screen with their answers and the reason. */
const START_DRAFT = 'rw-start-draft';
function backToStart(why: string) {
  try {
    sessionStorage.setItem(
      START_DRAFT,
      JSON.stringify({
        start: HOME_SETUP.start,
        sector: HOME_SETUP.sector,
        city: HOME_SETUP.city,
        founder: HOME_SETUP.founder,
        company: HOME_SETUP.company,
        again: HOME_SETUP.again,
        retry: HOME_SETUP.retry,
        error: /slow down/i.test(why)
          ? 'You have started several companies in the last few minutes. Wait a few minutes, then start this one.'
          : why,
        at: Date.now(),
      }),
    );
  } catch {}
  location.replace(HOME_SETUP.again ? '/?again=1' : '/');
}
function homeLaunch() {
  LAUNCHING = true;
  render();
  let tries = 0;
  const later = () => {
    if (++tries > 160) backToStart('The game took too long to answer. Try again.');
    else setTimeout(go, 250);
  };
  const go = async () => {
    if (!MOUNTED) return;
    /* never before the server has answered for this player: a failed read is not "no company" (tests/load-failed.test.ts) */
    if (!S || inflight || LOADED !== SLOT || !profileReady) return later();
    if (SLOT !== 'main') return backToStart('Return to your own company to start over.');
    const again = HOME_SETUP.again && (S.phase === 'intro' || !!HOME_SETUP.expectedCompany);
    if (S.phase !== 'intro' && !again) {
      /* signed in to an account that already has a company: it is never replaced without being asked */
      LAUNCHING = false;
      HOME_SETUP.launch = false;
      render();
      toast('You already have a company. Here it is.');
      return;
    }
    const st = HOME_SETUP.start,
      second = !!(ME && ME.founder && ME.founder.runs > 0);
    const body = {
      retry: again && HOME_SETUP.retry,
      expectedCompany: HOME_SETUP.expectedCompany,
      origin: ORIGIN_KEYS.includes(st) && (st !== 'serial' || second) ? st : second ? 'serial' : 'laidoff',
      cofG: COFG,
      name: HOME_SETUP.founder.trim(),
      co: HOME_SETUP.company.trim(),
      city: CITIES.includes(HOME_SETUP.city) ? HOME_SETUP.city : CITIES[0],
      country: CTY,
      sector: sel,
      year: CUR_Y,
      demo: false,
      aiOn: true,
    };
    let why = '';
    inflight = true;
    try {
      const j = await api('/api/game', body, (m) => (why = m));
      if (j && j.state) {
        fullOpeningStats = false;
        if (FN?.done.includes('started')) {
          FN.on = false;
          fnSave();
        }
        RETRY = false;
        HOME_SETUP.launch = false;
        HOME_SETUP.again = false;
        LAUNCHING = false;
        setState(j.state);
        play(j.events);
        snd('ok');
      } else if (MOUNTED) return backToStart(why || 'The company could not be started. Try again.');
    } finally {
      inflight = false;
      render();
    }
  };
  setTimeout(go, 300);
}
async function startGame(demo: any) {
  if (inflight) return;
  sitePreview = null;
  if (!demo) {
    /* a founder needs a name and a story, a company needs a name: say which is missing instead of starting as a laid-off "Arjun" */ if (
      !inCheck(IN_YOU) ||
      !inCheck(IN_LAUNCH)
    )
      return;
  }
  const yr = SLOT === 'season' ? CUR_Y : +($('#yr') || {}).value || CUR_Y,
    body = {
      retry: RETRY && !demo && SLOT === 'main',
      origin: origNow() || undefined,
      cofG: COFG,
      name: ($('#nm').value || '').trim() || (META[CTY] ? META[CTY].nm : 'Arjun'),
      co: ($('#co').value || '').trim(),
      city: $('#ct').value,
      country: CTY,
      sector: sel,
      year: yr,
      demo,
      aiOn: !!($('#aion') || { checked: true }).checked,
    };
  if (LOADED !== SLOT) {
    await sync();
    if (LOADED !== SLOT) return;
    if (S.phase !== 'intro') {
      toast('You already have a company running. Here it is.');
      return;
    }
  }
  inflight = true;
  try {
    const j = await api('/api/game', body);
    if (j && j.state) {
      fullOpeningStats = false;
      if (SLOT === 'main' && FN?.done.includes('started')) {
        FN.on = false;
        fnSave();
      }
      RETRY = false;
      setState(j.state);
      play(j.events);
      snd('ok');
      if (j.team) {
        TEAMINFO = j.team;
        LM = { k: 'teamco' };
        loadTeam();
        renderModal();
      }
    }
  } finally {
    inflight = false;
    render();
  }
}

/* ---------- mount ---------- */
/* ================================================================================================================
   FILM MODE (dev pages only)
   The trailer needs real moving footage of the 3D city, and a screen recording of someone playing is shaky, small and
   covered in buttons. The film page (app/dev/film) loads a grown company and uses this kit to fix the picture at an
   exact size and to drive the camera itself, frame by frame, while it records the canvas.

   Nothing here runs in a normal game: FILM stays empty unless the film page calls the kit, and the kit is only handed
   out on /dev pages (see mountGame). While it is on: the picture keeps the size it was given (no resize, no automatic
   sharpness steps), and the camera goes exactly where the page says (no easing, no nudge for open sheets).
   ================================================================================================================ */
const FILM: any = { size: null, cam: null, clean: false, haze: 1 };
const filmKit = {
  ready: () => !!(W.on && W.r && W.cam && S && S.phase === 'hq' && W.tgt),
  /** Fix the picture at w x h pixels, whatever the window is. Returns the canvas. */
  size(w: number, h: number) {
    FILM.size = [w, h];
    W.r.setPixelRatio(1);
    W.r.setSize(w, h, false);
    if (W.cp) W.cp.setSize(w, h);
    W.width = w;
    W.height = h;
    W.cam.aspect = w / h;
    W.cam.clearViewOffset();
    W._vo = null;
    W.cam.updateProjectionMatrix();
    return W.r.domElement;
  },
  /** fn(ms) returns { x, z, y?, yaw, pitch, dist } for this frame, or nothing to leave the camera alone. */
  cam(fn: any) {
    FILM.cam = fn;
    W.auto = false;
  },
  /** true hides every badge, name sign and marker drawn over the buildings; false brings them back */
  clean(on: boolean) {
    FILM.clean = !!on;
    if (!on)
      W.sc.traverse((o: any) => {
        if (o.userData && o.userData.filmHid) {
          o.visible = true;
          delete o.userData.filmHid;
        }
      });
  },
  /** how far the haze sits: 1 is the game's own, 2 pushes it twice as far back */
  haze(k: number) {
    FILM.haze = k > 0 ? k : 1;
  },
  /** 0 day, 1 dusk, 2 night */
  light(m: number) {
    lightMode = m;
    render();
  },
  plots: () =>
    S.b.map((b: any) => {
      const [x, z] = tilePos(b.i);
      return { t: b.t, lvl: b.lvl, i: b.i, city: cityOf(b.i), x, z };
    }),
  view: () => ({ yaw: W.yaw, pitch: W.pitch, dist: W.dist, x: W.tgt.x, z: W.tgt.z, home: viewD(), city: vcity() }),
  canvas: () => W.r && W.r.domElement,
};

export function mountGame(root: any, opts: any = {}) {
  CFG = opts || {};
  MOUNTED = true;
  if (typeof window !== 'undefined' && location.pathname.startsWith('/dev'))
    window.__rw = { play, faceSVG, film: filmKit };
  initAds(CFG.adsMode || 'off', CFG.adClient);
  root.innerHTML =
    '<header class="bar" id="bar"></header><main class="wrap" id="app"></main><button class="note" id="note" data-act="noteOpen" aria-live="polite"></button><div class="modal" id="modal" role="dialog" aria-modal="true"><div class="sheet" id="sheet"></div></div><div class="toast" id="toast" role="status"></div>';
  setState(introS());
  fnOpen();
  const onClick = (e: any) => {
    const gl = e.target.closest && e.target.closest('[data-gl]');
    if (gl && !gl.closest('[data-act]')) {
      e.stopPropagation();
      snd('click');
      return A.gloss(gl.dataset.gl);
    }
    if (readAll(e.target)) return e.stopPropagation();
    const b = e.target.closest('[data-act]');
    if (!b || b.disabled) return;
    e.stopPropagation();
    const f = A[b.dataset.act];
    if (f) {
      if (b.dataset.act !== 'mute') snd('click');
      tapNote(b.dataset.act);
      f(b.dataset.v);
    }
  };
  const onChange = (e: any) => {
    if (e.target.id === 'cty') {
      if (INDIA_ONLY_STARTS) return;
      const v = e.target.value,
        nm = ($('#nm') || {}).value || '',
        co = ($('#co') || {}).value || '';
      CTY = v;
      try {
        localStorage.setItem('runway_country', v);
      } catch (x) {}
      withCountry(v, () => {
        if (CTY !== v) return;
        setCountry(v);
        sel = SECTORS.some((x) => x.id === sel && !x.hidden) ? sel : SECTORS[0].id;
        setState(introS());
        render();
        const n2 = $('#nm'),
          c2 = $('#co');
        if (n2) n2.value = nm;
        if (c2) c2.value = co;
        if (W.on) setLandmark(CT0());
      });
      return;
    }
    if (e.target.id === 'ct') {
      setHTML($('#cityinfo'), cityInfoHTML(e.target.value));
      if (W.on) setLandmark(e.target.value);
      inSync();
    }
  };
  const onKey = (e: any) => {
    if (e.target?.matches?.('.in-origin') && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
      const rows = Array.from(document.querySelectorAll<HTMLButtonElement>('.in-origins .in-origin'));
      if (rows.length) {
        e.preventDefault();
        const next =
          rows[
            (rows.indexOf(e.target) + (e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 1) + rows.length) %
              rows.length
          ];
        next.focus();
        next.click();
      }
      return;
    }
    if (e.key === 'Tab') return keepDialogFocus(e);
    if ((e.key === 'Enter' || e.key === ' ') && e.target.dataset && e.target.dataset.gl) {
      e.preventDefault();
      return A.gloss(e.target.dataset.gl);
    }
    if (e.key === 'Enter' && (e.target.id === 'mv' || e.target.id === 'emv')) {
      e.preventDefault();
      myMove(e.target.id);
    }
    if (e.key === 'Enter' && (e.target.id === 'lgcode' || e.target.id === 'lgname')) {
      e.preventDefault();
      A[e.target.id === 'lgcode' ? 'lg_join' : 'lg_create']();
    }
    if (e.key === 'Escape') {
      const close = document.querySelector<HTMLButtonElement>('#modal.on .xclose');
      if (close) close.click();
      else if (!S?.pending && LM) {
        LM = null;
        renderModal();
      }
    }
  };
  root.addEventListener('click', onClick);
  document.addEventListener('change', onChange);
  const onInput = (e: any) => {
    const t = e.target;
    if (t?.id === 'venture-search') {
      const phrase = t.value.trim().toLowerCase();
      let count = 0;
      document.querySelectorAll<HTMLElement>('.in-ideas').forEach((group) => {
        let matches = 0;
        group.querySelectorAll<HTMLElement>('.idea').forEach((b) => {
          const sc = SECTORS.find((x) => x.id === b.dataset.v);
          const show = !!sc && [sc.name, sc.pitch, sc.like].join(' ').toLowerCase().includes(phrase);
          b.hidden = !show;
          if (show) matches++;
        });
        group.hidden = !matches;
        if (group.previousElementSibling?.classList.contains('in-g'))
          (group.previousElementSibling as HTMLElement).hidden = !matches;
        count += matches;
      });
      const result = $('#venture-count');
      if (result)
        result.textContent = phrase
          ? count
            ? count + ' match' + (count === 1 ? '' : 'es')
            : 'No match. Try a product or clear your search.'
          : '';
      return;
    }
    if (t?.id === 'lv-budget') {
      const preview = $('#budget-impact');
      if (preview) preview.textContent = planPreview(+t.value);
      return;
    }
    if (t && (t.id === 'nm' || t.id === 'co')) {
      if (t.value.trim()) t.classList.remove('in-miss');
      syncSign();
      const b = $('#in-recap');
      if (b) setHTML(b, recapHTML());
      return;
    }
  };
  document.addEventListener('input', onInput);
  document.addEventListener('keydown', onKey);
  profileReady = false;
  initialPhase = '';
  LOADED = '';
  earlySetup.clear();
  testHook();
  render();
  sync();
  loadHof();
  loadMe().finally(() => {
    profileReady = true;
    fnFirstLoad();
  });
  if (HOME_SETUP.launch) homeLaunch();
  setTimeout(pendingJoin, 800);
  setTimeout(() => loadOffers(true), 2500);
  loadNews();
  let unsub = null;
  if (CFG.subscribeNews)
    try {
      unsub = CFG.subscribeNews((n: any) => {
        NEWS = [n, ...NEWS].slice(0, 20);
        setHTML($('#ticker'), tickerHTML());
      });
    } catch (e) {}
  /* a hidden tab skips the tick: predict, render and auto-collect wait, and visibilitychange syncs on return */
  let n = 0;
  const iv = setInterval(() => {
    if (FN && FNSEEN && !document.hidden && SLOT === 'main') {
      const ks = FNL.tick(FN, 1, Date.now());
      if (ks.length) fnSend(ks);
      else if (n % 15 === 0) fnSave();
    }
    if (!S || inflight || document.hidden || !E.countryReady(S.country)) return;
    n++;
    if (LOADED !== SLOT && S.phase === 'intro' && n % 10 === 0) sync();
    if (S.phase === 'hq') {
      setState(E.advance(S, now(), 'predict').state, false);
      render();
      /* an open fortnight page follows the days as they pass, and shows the receipt when it ends */
      if (LM?.k === 'fortnight') {
        const cur = S.fn?.cur,
          key = cur ? `${cur.at}|${cur.rev}|${cur.hold ? 1 : 0}` : 'none|' + (S.fn?.n || 0);
        if (key !== FNKEY) {
          FNKEY = key;
          renderModal();
        }
      }
      /* the bidding room moves while it is open: a new move draws the page again, a day passing only the room itself */
      if (LM?.k === 'raise') {
        const v = E.bidInfo(),
          key = roomKey(v),
          el = document.querySelector('#modal .bidroom');
        if (key !== BIDKEY) {
          BIDKEY = key;
          renderModal();
        } else if (v && el && el.querySelector('header span')?.textContent !== v.today)
          el.outerHTML = biddingRoom(v, { esc, money });
      }
      /* an open dark store follows the days as they pass (store-screen.ts): its panel alone is redrawn, in place, so
         the sheet does not jump; when the month ends the sheet is drawn again for the new one */
      if (LM?.k === 'ops') {
        const el = document.querySelector('#modal .sl');
        if (el) {
          const v = E.storeInfo();
          if (!v) renderModal();
          else if (v.day !== STOREDAY) {
            STOREDAY = v.day;
            el.outerHTML = storeLive(v, { esc, money, fmt }, S.mi, storeMinderNow());
          }
        }
      }
      /* coins collect themselves: once enough is waiting, bank it (at most every 12 seconds, never over a decision) */
      stageToasts();
      if (S.pending && S.pending.dl && S.clock >= S.pending.dl && Date.now() - lastExp > 4000) {
        lastExp = Date.now();
        sync();
      }
      if (
        !S.pending &&
        !LM &&
        Date.now() - lastAuto > 12000 &&
        S.b.some((b: any) => b.lvl && !b.up && prod(b) && b.s >= prod(b).c * 0.2)
      ) {
        lastAuto = Date.now();
        send({ type: 'collectAll' });
      }
    }
    if (n % 20 === 0 && !document.hidden && !Q.length && (S.phase === 'hq' || S.phase === 'garage')) sync();
    if (n % 60 === 0) loadMe();
    if (n % 120 === 0 && !CFG.subscribeNews) loadNews();
  }, 1000);
  const vis = () => {
    fnSave();
    if (document.visibilityState === 'visible') {
      sync();
      MUSIC.start();
    } else {
      flushNow();
      MUSIC.stop();
    }
  };
  document.addEventListener('visibilitychange', vis);
  // a browser plays nothing before the first touch, so music left on last time begins with it
  const wake = () => MUSIC.start();
  document.addEventListener('pointerdown', wake);
  window.addEventListener('pagehide', flushNow);
  return () => {
    MOUNTED = false;
    LAUNCHING = false;
    cover(false);
    clearTimeout(awardTimer);
    activeMilestone = null;
    CELQ.length = 0;
    $('#celeb')?.remove();
    clearInterval(iv);
    root.removeEventListener('click', onClick);
    document.removeEventListener('change', onChange);
    document.removeEventListener('keydown', onKey);
    document.removeEventListener('input', onInput);
    document.removeEventListener('visibilitychange', vis);
    document.removeEventListener('pointerdown', wake);
    MUSIC.stop();
    window.removeEventListener('pagehide', flushNow);
    flushNow();
    if (unsub)
      try {
        unsub();
      } catch (e) {}
    dispose3D();
  };
}
