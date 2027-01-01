/*
 * The mind of the game: a plan the founder is held to, choices between two real problems, repeats that turn into rules,
 * and a rival worth outthinking.
 *
 * The rules are pure and live in ../mind. This file reads the company for them, applies what they decide and keeps their
 * memory in the save: strat (the plan), fires (problems left alone), fam (what keeps coming back), rules, quiet (causes
 * fixed) and plot (the rival's plan; publicState removes its name before anything reaches the browser).
 * Randomness comes from climH, so nothing here moves another system's dice.
 */
import { S, QUIET } from '../state.ts';
import { truce } from './rivalry.ts';
import * as Plan from '../mind/strategy.ts';
import * as Tension from '../mind/tension.ts';
import * as Repeat from '../mind/habitual.ts';
import * as Plot from '../mind/plot.ts';
import * as Focus from '../focus.ts';
import * as Link from '../link.ts';
import * as Usual from '../mind/usual.ts';
import * as Petty from '../mind/petty.ts';
import {
  ap,
  campaignCash,
  cap,
  cityHealth,
  clamp,
  climH,
  companyNow,
  dstr,
  heads,
  homeCity,
  inboxAdd,
  lev,
  log,
  mQual,
  money,
  monthCosts,
  msgResolve,
  oddsNow,
  opsNow,
  runwayInfo,
  runwayLabel,
  runwayM,
  supCov,
} from '../core.ts';

import { fightNext, graveNow } from './turf-war.ts';

const on = () => !!(S && S.clim && S.phase === 'hq' && !S.listed);
/* months since the campus opened */
const age = () => (S.mi || 0) - (S.miU ?? 0);
const safe = <T>(f: () => T, d: T): T => {
  try {
    const v = f();
    return v == null || Number.isNaN(v as any) ? d : v;
  } catch (e) {
    return d;
  }
};
const costOf = (share: number) => Math.max(20000, Math.round((monthCosts() * share) / 1000) * 1000);
const worstAccount = () => (S.accts || []).slice().sort((a: any, b: any) => a.sat - b.sat)[0];

/* ---- the plan ---- */
/** Whether an option fits the plan the founder declared: used by the preview, the result and the yearly review alike. */
export function planFit(c: any): -1 | 0 | 1 {
  if (!on() || !S.strat || !Plan.isKind(S.strat.k) || !c || c.odds || c.mind || c.need) return 0;
  return Plan.align(S.strat.k, c, safe(monthCosts, 0));
}
export const planFx = (fx: any, c: any) => Plan.applyPlan(fx, planFit(c), Plan.tempting(c));
export function planInfo() {
  if (!S?.strat || !Plan.isKind(S.strat.k)) return null;
  const P = Plan.PLANS[S.strat.k as Plan.Kind];
  return {
    k: S.strat.k,
    n: P.n,
    fit: S.strat.fit,
    against: S.strat.against,
    left: Math.max(0, S.strat.at + 12 - (S.mi || 0)),
  };
}

/* ---- two problems ---- */
export function firesNow(): Tension.Fire[] {
  const c = companyNow(),
    out: Tension.Fire[] = [],
    add = (id: Tension.Id, score: number, fact: string) =>
      score > 0 && out.push({ id, score: Math.min(1, score), fact }),
    h = S.hist || [],
    n = h.length,
    q = n >= 4 && h[n - 4] > 0 ? h[n - 1] / h[n - 4] - 1 : null,
    a = worstAccount(),
    ops = safe(() => opsNow().h, 100);
  add('support', (0.85 - c.support) * 2, `Support can only cover ${Math.round(c.support * 100)}% of your customers.`);
  add('ops', (62 - ops) / 40, `Day-to-day operations score ${Math.round(ops)} out of 100.`);
  add('team', (58 - c.morale) / 35, `Team morale has fallen to ${Math.round(c.morale)}.`);
  if (a)
    add(
      'customers',
      (55 - a.sat) / 40,
      `${a.n}, about ${Math.max(1, Math.round(a.share * 100))}% of your revenue, is unhappy (${Math.round(a.sat)} out of 100).`,
    );
  if (S.rival) add('rival', (c.rival - 0.45) * 1.8, `${S.rival.n} now wins deals that used to be yours.`);
  if (c.runwayAfterDues < 12)
    add(
      'costs',
      (12 - c.runwayAfterDues) / 10,
      `At this pace cash lasts about ${Math.max(1, Math.round(c.runwayAfterDues))} month${Math.round(c.runwayAfterDues) > 1 ? 's' : ''}.`,
    );
  if (q != null && q < 0.06)
    add(
      'growth',
      0.35 + (0.06 - q) * 3,
      q < 0
        ? `Sales are ${Math.round(-q * 100) || 1}% lower than three months ago.`
        : `Sales have grown only ${Math.round(q * 100)}% in three months.`,
    );
  return out;
}
function relieve(id: Tension.Id, x: number) {
  const mi = S.mi || 0;
  if (id === 'support') S.supportShift = { until: mi + 4, extra: Math.max(500, Math.round((S.users || 0) * 0.3 * x)) };
  if (id === 'ops')
    S.opsBoost = {
      v: Math.max(Math.round(16 * x), S.opsBoost && S.opsBoost.until > mi ? S.opsBoost.v : 0),
      until: mi + 4,
    };
  if (id === 'team' && x < 1) S.morale = clamp(S.morale + 3);
  if (id === 'customers') {
    const a = worstAccount();
    if (a) a.sat = clamp(a.sat + Math.round(24 * x));
  }
  if (id === 'rival' && S.rival) S.rival.str = Math.max(0, Math.round(((S.rival.str || 0) - 0.08 * x) * 100) / 100);
  if (id === 'costs') S.opsAdj = Math.max(0.6, (S.opsAdj || 1) * (1 - 0.06 * x));
  if (id === 'growth' && x < 1) S.users = Math.round(S.users * 1.02);
}
function settleFires() {
  const mi = S.mi || 0,
    i = (S.fires || []).findIndex((x: any) => x.at <= mi);
  if (i < 0) return;
  const l: Tension.Left = S.fires.splice(i, 1)[0],
    D = Tension.FIRES[l.id],
    still = (firesNow().find((x) => x.id === l.id)?.score || 0) >= 0.25;
  if (!D) return;
  let fx: any = {};
  if (still) {
    const t = Tension.toll(l);
    fx = ap(t.fx, D.n);
    if (t.sat) {
      const a = worstAccount();
      if (a) a.sat = clamp(a.sat + t.sat);
    }
    if (t.rival && S.rival) S.rival.str = Math.min(0.95, Math.round(((S.rival.str || 0) + t.rival) * 100) / 100);
    if (t.board) S.boardConf = clamp((S.boardConf || 0) + t.board, -30, 30);
    if (t.costs) S.opsAdj = Math.min(1.5, (S.opsAdj || 1) * (1 + t.costs / 100));
  } else fx = ap({ morale: 2 }, D.n);
  const title = still ? `${D.n}: the problem you left` : `${D.n}: it could wait`,
    text = `In ${dstr(l.mi)} you chose “${l.pick}”${l.half ? '' : ` and left this for later`}. ${still ? D.bad : D.good}`;
  inboxAdd({ title, text, from: 'Your team', fx, applied: 1 });
  log(`${title}. ${still ? D.bad : D.good}`, still ? 'bad' : 'good');
}

/* ---- the question for this month, if the mind has one: it takes the place of an ordinary event ---- */
export function mindEvent(): any {
  if (!on() || QUIET || age() < 2) return null;
  const mi = S.mi || 0,
    st = S.strat;
  if (!st && !S.stratNo)
    return Plan.ask({
      co: S.co,
      first: !S.stratN,
      why: S.stratN
        ? 'you wiped the old plan off the wall'
        : 'your first campus team has started making decisions without you',
    });
  if (st && mi - st.at >= 12) return Plan.review(st, { co: S.co });
  if (age() >= 5 && mi - (S.fireAt ?? -99) >= 8 && !(S.fires || []).length) {
    const p = Tension.pair(firesNow());
    if (p) {
      S.fireAt = mi;
      return Tension.card(p[0], p[1]);
    }
  }
  return null;
}

/* ---- the rival's plan ---- */
function weakness(): Plot.Weak {
  const c = companyNow(),
    L = lev(),
    top = (S.accts || []).slice().sort((a: any, b: any) => b.share * (110 - b.sat) - a.share * (110 - a.sat))[0],
    branches = (S.cities || []).filter((x: any) => x !== homeCity()),
    low = branches.length ? Math.min(...branches.map((x: any) => safe(() => cityHealth(x), 1))) : 1;
  return {
    price: Math.max(0.1, 0.35 + ((L.price || 1) - 1) * 1.5 - (L.disc || 0) / 60 + (c.runway < 9 ? 0.2 : 0)),
    people: heads() >= 5 ? Math.max(0.1, (80 - c.morale) / 60) : 0,
    accounts: top ? Math.max(0.1, top.share * 1.2 + (70 - top.sat) / 80) : 0,
    product: Math.max(0.1, (1.15 - safe(mQual, 1)) * 1.6),
    city: branches.length ? Math.max(0.05, 0.9 - low) : 0,
  };
}
function plotStep() {
  const r = S.rival,
    mi = S.mi || 0;
  if (!r || !r.n) return;
  const p = S.plot;
  if (p && !p.done) {
    if (mi < p.at + 3) return;
    p.done = 1;
    const v = Plot.reveal(p.k, p.guard || 'none', { rival: r.n }),
      fx = ap(v.fx, v.title);
    if (v.sat) {
      const a = worstAccount();
      if (a) a.sat = clamp(a.sat + v.sat);
    }
    r.str = clamp((r.str || 0) + v.rival, 0, 0.95);
    const R = (S.reads = S.reads || { n: 0, ok: 0 });
    R.n++;
    if (v.ok) R.ok++;
    inboxAdd({
      title: v.title,
      text: `${v.text}${R.n > 1 ? ` You have read them right ${R.ok} of ${R.n} times.` : ''}`,
      from: 'Market news',
      fx,
      applied: 1,
    });
    log(`${v.title}. ${v.text}`, v.ok ? 'good' : 'bad');
    return;
  }
  if (age() < 6 || mi - (p?.at ?? -99) < (age() > 40 ? 16 : 9) || (S.inbox || []).filter((m: any) => m.c && !m.res).length > 6) return;
  if (truce()) return;
  const w = weakness(),
    k = Plot.choose(w, p?.k || null, (climH('plot', mi) % 100) / 100);
  S.plot = { k, at: mi };
  inboxAdd({
    ...Plot.letter(k, w, { rival: r.n, cost: costOf, money, h: (s) => climH('plot' + s, mi) }),
    exp: mi + 2,
  });
}

/** Once a month, after the books close. */
export function mindStep() {
  if (!on() || QUIET) return;
  settleFires();
  plotStep();
  focusStep();
}

/* ---- what matters most, and the founder's form (focus.ts) ---- */
function company(): Focus.Company {
  const thin = safe(() => runwayInfo().k === 'thin', false);
  return {
    runway: safe(runwayM, 99),
    thin,
    morale: S.morale,
    hype: S.hype,
    support: safe(supCov, 1),
    full: safe(() => S.users / Math.max(1, cap()), 0),
    fight: safe(fightNext, null),
  };
}
const theCampus = () => !!(S && S.clim && S.phase === 'hq');
function focusStep() {
  const k = Focus.pick(company(), S.focus?.k);
  if (S.focus?.k !== k) S.focus = { k, mi: S.mi || 0 };
  if (S.form) S.form.v = Math.round(Focus.fade(S.form.v) * 1000) / 1000;
}
/** What an answer was judged on, in words, for the Company page. */
export const focusName = (k: Focus.Focus) => Focus.NAME[k] || '';
/** For the result and the Company page: what matters most, why, and how the last answers went. */
export function focusInfo() {
  if (!theCampus()) return null;
  const c = company(),
    /* last month's answer only while it is still true: a company that has just been paid is not short of cash any more */
    k = Focus.pick({ ...c, fight: graveNow() ? null : c.fight }, S.focus?.k);
  return {
    k,
    n: Focus.NAME[k],
    why: Focus.why(k, c, runwayLabel(c.runway)),
    form: S.form?.v || 0,
    word: Focus.word(S.form?.v || 0),
    last: (S.form?.last || []) as { t: string; k: Focus.Focus; s: number }[],
  };
}
/** An answer was given: compare it with the others on its card. */
export function focusChose(c: any, all: any[], title: string) {
  if (!theCampus() || QUIET || !all || all.length < 2) return 0;
  const i = all.findIndex((x: any) => x === c || x?.l === c?.l);
  if (i < 0) return 0;
  const co = company(),
    k = Focus.pick({ ...co, fight: Link.grave(title) ? null : co.fight }, S.focus?.k);
  if (S.focus?.k !== k) S.focus = { k, mi: S.mi || 0 };
  const
    odds = (o: any) => (o.odds ? safe(() => oddsNow(o)!.p, o.odds) : 0),
    s = Focus.judge(
      k,
      i,
      all.map((o: any) => ({ ...o, odds: odds(o) })),
      Math.max(safe(monthCosts, 0), campaignCash(S)),
      safe(fightNext, null)?.wants,
    );
  if (!s) return 0;
  const F = (S.form = S.form || { v: 0, last: [] });
  F.v = Math.round(Focus.learn(F.v, s) * 1000) / 1000;
  F.last = [{ t: String(title || c.l || '').slice(0, 70), k, s }, ...F.last].slice(0, 6);
  return s;
}
/* ---- the team learns how you do things (mind/usual.ts) ---- */
/* the campus has been open for over a year: there is a team to hand things to */
const canHand = () => theCampus() && !QUIET && age() >= 14;
export function usualFor(title: string, cs: any[], m?: any): number {
  if (!canHand() || !cs || cs.length < 2 || m?.pid || m?.plot || m?.rt || m?.offer || Usual.yours(title)) return -1;
  /* when cash is what matters most, nobody spends it without asking you */
  const i = Usual.answer(S.usual?.[Usual.shape(title)], cs, S.mi || 0, campaignCash(S));
  return i >= 0 && S.focus?.k === 'cash' && (cs[i].fx?.cash < 0 || cs[i].fx?.cashPct < 0) ? -1 : i;
}
export function usualRan(k: string) {
  const h = S.usual?.[k];
  if (!h) return;
  h.runs++;
  h.mi = S.mi || 0;
}
/** You answered it yourself. */
export function usualNote(title: any, c: any, m?: any) {
  if (!theCampus() || QUIET || !c || !title || m?.pid || m?.plot || m?.rt || m?.offer || Usual.yours(title)) return;
  const U = (S.usual = S.usual || {}),
    k = Usual.shape(title),
    h = Usual.learn(U[k], c, title, S.mi || 0);
  if (h) U[k] = h;
  else delete U[k];
  const keys = Object.keys(U);
  if (keys.length > 60) delete U[keys.reduce((a, b) => (U[b].mi < U[a].mi ? b : a))];
}

export const formPace = () => (theCampus() ? Focus.pace(S.form?.v || 0) : 1);
export const formKeep = () => (theCampus() ? Focus.keep(S.form?.v || 0) : 1);

/* ---- repeats ---- */
/** Called before a message is filed: null when its cause was fixed, otherwise the message, dressed with what happened before. */
export function mindBefore(m: any): any {
  /* a listed company gets the same small questions, so repeats are kept down there too */
  if (!theCampus() || QUIET || !m || !m.c || m.c.length < 2 || m.rt) return m;
  const wait = Usual.rare(m.title),
    k0 = Usual.shape(m.title);
  if (wait) {
    const R = (S.heard = S.heard || {});
    if ((S.mi || 0) - (R[k0] ?? -99) < wait) return null;
    R[k0] = S.mi || 0;
  }
  const by = usualFor(m.title, m.c, m);
  if (by >= 0) return { ...m, n0: m.c.length, byRule: by, usual: k0 };
  /* small change for a company this size: the team pays it and says so (mind/petty.ts) */
  const months = S.fin?.months || [],
    pt = canHand() && !m.pid && !m.plot && !m.offer ? Petty.pick(m.title, m.c, months.length ? months[months.length - 1].rev || 0 : 0, campaignCash(S), S.focus?.k === 'cash') : -1;
  if (pt >= 0) return { ...m, n0: m.c.length, byRule: pt, petty: 1 };
  const f = Repeat.familyOf(m.title),
    mi = S.mi || 0;
  if (!f) return m;
  if ((S.quiet?.[f] ?? -99) > mi) return null;
  const seen = S.fam?.[f],
    rule = S.rules?.[f],
    n0 = m.c.length;
  if (rule) {
    const c = m.c[rule.i],
      bill = Math.max(0, -(c?.fx?.cash || 0));
    if (c && bill <= Math.max(0, campaignCash(S)) * 0.15) return { ...m, fam: f, n0, byRule: rule.i };
    return {
      ...m,
      fam: f,
      n0,
      text: `${m.text || ''} Your rule stopped to ask: this one is ${c ? 'too expensive to do without you' : 'not like the others'}.`,
    };
  }
  if (!seen || mi - seen.mi > 18 || Repeat.FAMILIES[f].nap) return { ...m, fam: f, n0 };
  return { ...Repeat.dress(m, f, seen, costOf(Repeat.FAMILIES[f].share), money), fam: f, n0 };
}
/** Called once a filed message has its id: a standing rule answers it on the spot. */
export function mindFiled(x: any) {
  if (x.byRule == null) return;
  if (x.petty) {
    const l = String(x.c[x.byRule]?.l || '');
    msgResolve(x, x.byRule, false);
    if (x.res) x.res = Petty.note(l, x.res);
    x.read = 1;
    return;
  }
  if (x.usual) {
    const l = String(x.c[x.byRule]?.l || '');
    msgResolve(x, x.byRule, false);
    usualRan(x.usual);
    if (x.res) x.res = `Your team handled this the way you did last time: “${l}”. ${x.res}`;
    x.read = 1;
    return;
  }
  const r = S.rules?.[x.fam];
  msgResolve(x, x.byRule, false);
  if (r) r.n = (r.n || 0) + 1;
  if (x.res) x.res = `Your rule handled it. ${x.res}`;
}
function cure(f: Repeat.Family) {
  const D = Repeat.FAMILIES[f];
  (S.quiet = S.quiet || {})[f] = (S.mi || 0) + D.quiet;
  if (S.fam) delete S.fam[f];
  if (S.rules) delete S.rules[f];
  if (D.heal === 'customers') (S.accts || []).forEach((a: any) => (a.sat = clamp(a.sat + 8)));
  if (D.heal === 'morale') S.morale = clamp(S.morale + 2);
  if (D.heal === 'ops')
    S.opsBoost = {
      v: Math.max(10, S.opsBoost && S.opsBoost.until > (S.mi || 0) ? S.opsBoost.v : 0),
      until: (S.mi || 0) + 6,
    };
}

/** Everything the mind remembers when a choice is made, from a pop-up or a message. */
export function mindChose(c: any, m?: any, late = false) {
  if (!c || !theCampus()) return;
  const mi = S.mi || 0,
    st = on() ? S.strat : null;
  if (st && !late) {
    const a = planFit(c);
    if (a > 0) st.fit++;
    if (a < 0) {
      st.against++;
      st.last = String(c.l || '').slice(0, 70);
    }
  }
  if (m?.fam) {
    const nap = Repeat.FAMILIES[m.fam as Repeat.Family]?.nap;
    if (nap) (S.quiet = S.quiet || {})[m.fam] = mi + nap;
    else if (c.cure && !late) cure(c.cure);
    else {
      const at = m.c.indexOf(c),
        i = c.rule ? c.rule.i : at === m.c.length - 1 ? (m.n0 || m.c.length) - 1 : at,
        F = (S.fam = S.fam || {}),
        o = F[m.fam],
        fresh = !o || mi - o.mi > 18;
      /* a message nobody answered still counts as the problem coming back, but it is not an answer to repeat */
      const own = late ? { i: o?.i, l: o?.l } : { i, l: String(c.rule ? m.c[c.rule.i]?.l : c.l).slice(0, 90) };
      F[m.fam] = { n: fresh ? 1 : o.n + 1, first: fresh ? mi : o.first, mi, ...own };
      if (c.rule && !late)
        (S.rules = S.rules || {})[m.fam] = { i, l: String(m.c[i]?.l || '').slice(0, 90), at: mi, n: 0 };
    }
  }
  const x = c.mind;
  if (!x) return;
  if (x.a === 'plan' && Plan.isKind(x.k)) {
    const y = S.strat?.k === x.k ? (S.strat.y || 1) + 1 : 1;
    S.strat = { k: x.k, at: mi, fit: 0, against: 0, ...(y > 1 ? { y } : {}) };
    S.stratN = (S.stratN || 0) + 1;
    log(`${Plan.PLANS[x.k as Plan.Kind].n}: that is what ${S.co} stands for now.`, 'good');
  }
  if (x.a === 'replan') delete S.strat;
  if (x.a === 'noplan') {
    delete S.strat;
    S.stratNo = 1;
  }
  if (x.a === 'fire') {
    const pick = String(c.l || '').slice(0, 70);
    for (const id of x.fix || []) relieve(id, 1);
    for (const id of x.half || []) relieve(id, 0.5);
    S.fires = [
      ...(S.fires || []),
      ...(x.leave || []).map((id: any) => ({ id, at: mi + 3, mi, pick })),
      ...(x.root ? [] : (x.half || []).map((id: any) => ({ id, at: mi + 3, mi, half: true, pick }))),
    ].slice(-4);
  }
  if (x.a === 'guard' && S.plot && !S.plot.done) S.plot.guard = String(x.k).slice(0, 12);
}

/** The rules in force, for the inbox. */
export function rulesInfo() {
  if (!S) return [];
  const team = Object.entries(S.usual || {})
    .filter(([, h]: any) => h.runs > 0)
    .map(([k, h]: any) => ({ id: 'u:' + k, n: h.t, l: h.l.replace(/[*~#]/g, '…'), used: h.runs, since: dstr(h.mi), team: 1 }));
  return Object.entries(S.rules || {})
    .filter(([f]) => Object.hasOwn(Repeat.FAMILIES, f))
    .map(([f, r]: any) => ({
      id: f,
      n: Repeat.FAMILIES[f as Repeat.Family].n,
      l: r.l,
      used: r.n || 0,
      since: dstr(r.at),
      team: 0,
    }))
    .concat(team);
}
export function ruleStop(f: any) {
  if (typeof f === 'string' && f.startsWith('u:') && S.usual && Object.hasOwn(S.usual, f.slice(2))) {
    log(`Your team will ask you about “${S.usual[f.slice(2)].t}” again.`);
    delete S.usual[f.slice(2)];
    return;
  }
  if (typeof f !== 'string' || !S.rules || !Object.hasOwn(S.rules, f)) return 'no rule';
  delete S.rules[f];
  if (S.fam) delete S.fam[f];
  log(
    `You ended the rule for ${Repeat.FAMILIES[f as Repeat.Family]?.n.toLowerCase() || 'that'}. It comes to you again.`,
  );
}
/** What the browser may know about the rival's plan: that there is one, never which. */
export const plotPublic = (p: any) =>
  p ? { at: p.at, done: p.done, guard: p.guard, ...(p.done ? { k: p.k } : {}) } : p;
