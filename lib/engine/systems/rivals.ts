/*
 * rivals that fight back
 *
 * A part of the engine that used to be a section of core.ts. It reads the shared state from ../state.ts and calls the
 * rest of the engine through ../core.ts; core.ts imports what it needs back. Nothing here runs when the file loads.
 */
import { S, QUIET, CTRY } from '../state.ts';
import { priceResponse } from '../../engine2/brain/price-response.ts';
import { answerRival, styles } from './first-rival.ts';
import { ASKS } from '../people.ts';
import { truce } from './rivalry.ts';
import { INFLATION } from '../economy.ts';
import { roundCash } from '../story-words.ts';
import {
  ROLES,
  U,
  advisor,
  bldUpkeep,
  bname,
  bootOK,
  calNow,
  cap,
  climH,
  heads,
  hv,
  inboxAdd,
  lcN,
  lev,
  log,
  money,
  mrr,
  netBurn,
  payroll,
  rnd,
  rng,
  roleSal,
  runwayInfo,
  seasonAhead,
  seasonNow,
  whoMkt,
} from '../core.ts';

/*
   Each company's main rival has a personality and watches you: it copies what works for you, follows
   you into new cities, raises money when the market is hot, and tries to poach your people. New games only. */
export const RIVP = {
  cutter: { n: 'price-cutter', d: 'They win on price and will cut again if you take their customers.' },
  copycat: { n: 'copycat', d: 'They wait to see what works for you, then copy it.' },
  deep: { n: 'deep-pocketed', d: 'Big investors behind them. They raise money whenever the market is hot.' },
  poacher: { n: 'talent raider', d: "They grow by hiring away other companies' best people." },
};
/* The rival learns you: pick the habit you lean on hardest (seen at least three times) that it has not
   countered in the last 18 months, and answer it with a move aimed at that habit. */
/* a real cushion today: nine months of cash, or four months of costs for a company in profit (three was thin enough that one tax month left a rival remarking on a cushion of barely two) */
function cushion() {
  const ri =
    runwayInfo(); /* measured against costs, not only the net loss: a company whose revenue nearly covers its costs burns little, so a month of cash used to look like a year of cushion */
  return S.cash >= 4 * (ri.costs || 0) && (ri.k !== 'burn' || ri.m >= 9);
}
function rivalCounter(r: any, mi: any) {
  const N = S.hbN || {},
    L = r.learned || {},
    inv = Math.max(150000, Math.round((mrr() * 0.25) / 10000) * 10000),
    Lv = lev();
  const C = [];
  const ok = (k: any) => (N[k] || 0) >= 3 && mi - (L[k] ?? -99) >= 18;
  if (ok('buffer') && hv('buffer') > 0.68 && cushion())
    C.push({
      k: 'buffer',
      w: hv('buffer') - 0.5,
      know: 'You sit on a big cash cushion and rarely spend it fast',
      text: `${r.n} worked out that you keep cash in the bank instead of spending it. They doubled their ad budget, betting you will not answer.`,
      c: [
        {
          l: `Answer them: spend ${money(inv)} on a counter-campaign`,
          fx: { cash: -inv, hype: 5, rival: -0.04 },
          t: 'You spend when they least expect it. Their campaign loses its punch.',
        },
        {
          l: 'Stay disciplined and let them burn money',
          fx: { usersPct: -2, rival: 0.02 },
          t: 'Some new customers go to them this month. Your cushion stays intact.',
        },
      ],
    });
  if (ok('gamble') && hv('gamble') > 0.68)
    C.push({
      k: 'gamble',
      w: hv('gamble') - 0.5,
      know: 'You take big swings, and announce them loudly',
      text: `${r.n} noticed you take big swings in public. They now wait for your launches and copy whatever works within weeks.`,
      c: [
        {
          l: 'Launch the next thing quietly to a few customers first',
          fx: { hype: -2, rival: -0.04 },
          t: 'Less buzz, but they have nothing to copy until it is too late.',
        },
        {
          l: 'Launch loud anyway and out-run them',
          odds: 0.5,
          win: { fx: { hype: 6 }, t: 'You ship faster than they can copy. The press notices.' },
          lose: {
            fx: { usersPct: -3, hype: -2 },
            t: 'They ship a cheaper copy a month later and take some of your customers.',
          },
        },
      ],
    });
  if (ok('reply') && hv('reply') < 0.35)
    C.push({
      k: 'reply',
      w: 0.5 - hv('reply'),
      know: 'Your customers often wait a long time for answers',
      text: `${r.n} has found out that your messages wait. Their sales team is calling your customers who are still waiting for a reply.`,
      c: [
        {
          l: 'Call every waiting customer this week',
          fx: { morale: -3, hype: 2, rival: -0.03 },
          t: 'A long week. Most of them stay, a few say no one ever called before.',
        },
        {
          l: 'Let them try; your product is better',
          fx: { usersPct: -3 },
          t: 'Some of the customers who were waiting leave for the company that called.',
        },
      ],
    });
  if (ok('market') && hv('market') < 0.35)
    C.push({
      k: 'market',
      w: 0.5 - hv('market'),
      know: 'You cut marketing as soon as money gets tight',
      text: `${r.n} saw that you go quiet whenever money is tight. They bought the ads and the conference stage you just gave up.`,
      c: [
        {
          l: `Take the slot back for ${money(inv)}`,
          fx: { cash: -inv, hype: 5, rival: -0.03 },
          t: 'You are back in front of customers, and they paid for a stage they no longer have.',
        },
        {
          l: 'Let them have the conversation for now',
          fx: { hype: -5, rival: 0.03 },
          t: 'For a while, people hear about them first.',
        },
      ],
    });
  if (ok('care') && hv('care') < 0.35) {
    const b = Math.max(100000, Math.round((heads() * 30000) / 10000) * 10000);
    C.push({
      k: 'care',
      w: 0.5 - hv('care'),
      know: 'Your team does not feel looked after',
      text: `${r.n} heard your team is unhappy. Their recruiters are messaging your people with better offers.`,
      c: [
        {
          l: `Pay retention bonuses (${money(b)}) and talk to everyone`,
          fx: { cash: -b, morale: 8 },
          t: 'People notice you noticed. The offers get politely declined.',
        },
        {
          l: 'Trust your team to stay',
          fx: { morale: -6, rival: 0.03 },
          t: "Nobody leaves yet, but the offers are now in everyone's inbox.",
        },
      ],
    });
  }
  if (ok('craft') && hv('craft') > 0.68)
    C.push({
      k: 'craft',
      w: hv('craft') - 0.5,
      know: 'You win customers and investors one great conversation at a time',
      text: `${r.n} cannot win the conversations, so they stopped having them: a cheaper self-serve plan, no sales calls needed.`,
      c: [
        {
          l: 'Add a self-serve plan too',
          lev: { price: Math.max(0.7, Math.round((Lv.price - 0.08) * 100) / 100) },
          fx: { rival: -0.03 },
          t: 'Small customers stay with you. Margins get a little thinner.',
        },
        {
          l: 'Stay premium; your conversations are the product',
          fx: { hype: 2, usersPct: -2 },
          t: 'The bargain hunters go. The customers who value you stay.',
        },
      ],
    });
  if ((N.market || 0) >= 3 && mi - (L.disc ?? -99) >= 18 && (Lv.disc >= 10 || Lv.price <= 0.85))
    C.push({
      k: 'disc',
      w: 0.25,
      know: 'You compete on price',
      text: `${r.n} went the other way: higher prices and a campaign telling customers that cheap means corners were cut.`,
      c: [
        {
          l: 'End the discount and talk about quality',
          lev: { disc: 0, price: Math.max(Lv.price, 1) },
          fx: { hype: 2 },
          t: 'A few bargain hunters leave. The rest pay more, and trust you more.',
        },
        {
          l: 'Keep the price low; that is your edge',
          fx: { hype: -2 },
          t: 'You stay the cheap option. Some customers now wonder why.',
        },
      ],
    });
  if (!C.length) return null;
  C.sort((a, b) => b.w - a.w);
  const mv = (o: any) => {
    if (o && o.fx && o.fx.rival != null) {
      o.rv = o.fx.rival;
      delete o.fx.rival;
    }
  };
  for (const ch of C[0].c) {
    mv(ch);
    mv(ch.win);
    mv(ch.lose);
  }
  return C[0];
}
export function rivalBrain__() {
  const r = S.rival;
  if (!S.clim || !r || S.phase !== 'hq' || QUIET) return;
  const mi = S.mi || 0;
  if (!r.p) {
    const ks = styles;
    r.p = ks[climH('rp') % ks.length];
    r.seen = (S.b || []).map((b: any) => b.t).filter((t: any, i: any, a: any) => a.indexOf(t) === i);
    r.cities = S.cities.length;
    r.acted = 0;
  }
  const W = (r.watch = r.watch || []);
  // something new of yours to copy
  for (const t of (S.b || []).map((b: any) => b.t))
    if (!r.seen.includes(t)) {
      r.seen.push(t);
      if (!['hq', 'cafe', 'gym', 'shield', 'acad'].includes(t))
        W.push({ k: 'copy', t, at: mi + (r.p === 'copycat' ? 2 : 4) + rnd(3) });
    }
  if (S.cities.length > (r.cities || 1)) {
    const c = S.cities[S.cities.length - 1];
    r.cities = S.cities.length;
    W.push({ k: 'follow', c, at: mi + 2 + rnd(3) });
  }
  const due = W.findIndex((x: any) => x.at <= mi);
  if (due >= 0) {
    const x: any = W.splice(due, 1)[0];
    if (x.k === 'copy' && (r.p === 'copycat' || rng() < 0.5)) {
      r.q = Math.min(1.3, Math.round((r.q + 0.06) * 1000) / 1000);
      const inv = Math.max(200000, Math.round(mrr() * 0.2));
      inboxAdd({
        title: `${r.n} copied your ${lcN(bname(x.t))}`,
        from: r.n,
        text: `${r.n} launched their own version of what made your ${lcN(bname(x.t))} work. Customers can now get something similar from them.`,
        exp: mi + 2,
        c: [
          {
            l: `Stay ahead: invest ${money(inv)} in making it better`,
            fx: { cash: -inv, hype: 5 },
            t: 'Your version gets noticeably better. Theirs looks like a copy again.',
          },
          {
            l: 'Send a legal notice',
            odds: 0.35,
            win: { fx: { hype: 4 }, t: 'They quietly withdraw their version.' },
            lose: { fx: { cash: -Math.round(inv / 3) }, t: 'Ideas cannot be owned. The law firm sends its bill.' },
          },
          { l: 'Ignore it and keep building', fx: {}, t: 'You let your product do the talking.' },
        ],
      });
      r.acted = mi;
    } else if (x.k === 'follow') {
      r.str = Math.min(0.95, Math.round((r.str + 0.04) * 100) / 100);
      inboxAdd({
        title: `${r.n} followed you into ${x.c}`,
        from: 'Market news',
        text: `Two months after you opened in ${x.c}, ${r.n} launched there with a discount for your customers.`,
      });
      r.acted = mi;
    }
  }
  // raise when the market is hot (deep pockets almost always, others sometimes)
  if (S.clim.k === 'boom' && r.boom !== S.clim.n && rng() < (r.p === 'deep' ? 0.5 : 0.15)) {
    r.boom = S.clim.n;
    r.str = Math.min(0.95, Math.round((r.str + 0.08) * 100) / 100);
    r.q = Math.min(1.3, Math.round((r.q + 0.03) * 1000) / 1000);
    inboxAdd({
      title: `${r.n} raised a big round`,
      from: 'Market news',
      text: `${r.n} raised money at a high valuation. Expect bigger ad budgets and better offers for your customers this year.`,
    });
    r.acted = mi;
  }
  // the price-cutter strikes first when you grow fast
  const h = S.hist || [],
    g = h.length > 1 && h[h.length - 2] > 0 ? h[h.length - 1] / h[h.length - 2] - 1 : 0;
  if (
    r.p === 'cutter' &&
    !truce() &&
    g > 0.06 &&
    mi - (r.cut || 0) >= 6 &&
    rng() < 0.4 &&
    !S.pendingEv &&
    !S.frRival &&
    !r.fr &&
    r.price > 0.65
  ) {
    r.cut = mi;
    r.price = Math.max(0.65, Math.round((r.price - 0.1) * 100) / 100);
    inboxAdd(
      priceResponse(r, mi, lev().price, {
        title: `${r.n} cut prices to win back customers`,
        from: r.n,
        text: `You grew ${Math.round(g * 100)}% last month and ${r.n} noticed. They now charge ${Math.round(r.price * 100)}% of the normal price.`,
        exp: mi + 2,
        c: [
          {
            l: `Lower your price to ${Math.round(Math.max(0.7, lev().price - 0.1) * 100)}%`,
            lev: { price: Math.max(0.7, Math.round((lev().price - 0.1) * 100) / 100) },
            t: 'You hold your customers. Margins get thinner.',
          },
          { l: 'Hold your price and lean on quality', fx: { hype: 4, usersPct: -2 }, t: 'Bargain hunters try them. Many come back.' },
        ],
      }),
    );
  }
  // twice a year or so the rival studies how you play and counters your strongest habit
  if (!truce() && mi >= 8 && mi - (r.learnAt ?? -99) >= 6 && !S.pendingEv && rng() < 0.35) {
    const c = rivalCounter(r, mi);
    if (c) {
      r.learnAt = mi;
      (r.learned = r.learned || {})[c.k] = mi;
      const K = (r.knows = r.knows || []);
      const response = answerRival(S, c);
      const personal = !K.length || response?.c.some((ch: any) => ch.playbook) ? response : undefined;
      K.push({ mi, k: c.k, t: c.know });
      if (K.length > 6) K.shift();
      inboxAdd({
        title: `${r.n} has studied you`,
        from: personal?.from || 'Market news',
        text: personal?.text || `${c.text} What they learned about you: ${c.know.charAt(0).toLowerCase() + c.know.slice(1)}.`,
        exp: mi + 2,
        learn:
          'Predictable founders are easy to compete with. A habit that works is still a habit a rival can plan around.',
        c: personal?.c || c.c,
      });
      r.acted = mi;
    }
  }
  // poach one of your people who doesn't trust you much
  if ((r.p === 'poacher' ? 0.25 : 0.06) > rng() && mi - (r.poach || 0) >= 8) {
    const at = (S.ppl || []).filter((p: any) => !p.gone && p.role !== 'cofounder' && p.trust < 65 && mi - p.mi >= 3);
    if (at.length && !(S.inbox || []).some((m: any) => m.pid && !m.res)) {
      const p = at[rnd(at.length)];
      r.poach = mi;
      const e: any = ASKS.restless(p, { sal: ROLES[p.role] ? roleSal(p.role) : 0, rival: r.n });
      inboxAdd({ ...e, pid: p.id, from: p.n, exp: mi + 2 });
    }
  }
}
/* Only tell the player what touches their company: a season only once they have customers; the
   yearly pay rise only names the costs they actually have (no "payroll ₹0" before the first hire). */
export function econStep() {
  if (!S.clim || S.phase === 'over') return;
  const c = calNow(),
    se = seasonNow();
  if (se.name && S.seasonN !== se.name + c.y) {
    S.seasonN = se.name + c.y;
    if (S.users > 0 && mrr() > 0)
      inboxAdd({
        title: `${se.name}${se.mul > 1 ? ': demand is up' : se.mul < 1 ? ': demand is down' : ''}`,
        from: 'Market news',
        text: `${se.note} Expect about ${Math.abs(Math.round((se.mul - 1) * 100))}% ${se.mul > 1 ? 'more' : 'fewer'} new ${U()} than usual this month.`,
      });
  } else if (!se.name) S.seasonN = '';
  {
    let nx: any = seasonAhead(1),
      run: any = 0;
    for (let k = 1; k <= 3; k++) {
      const z: any = seasonAhead(k);
      if (z.name && z.mul > 1.08) {
        run++;
        if (z.mul > nx.mul || !(nx.mul > 1.08)) nx = z;
      } else break;
    }
    const key = 'prep' + (S.mi || 0);
    if (
      run &&
      nx.name &&
      nx.mul > 1.08 &&
      !S.budgetPlan &&
      (S.mi || 0) - (S.seasonPrepAt ?? -99) > run + 1 &&
      S.phase === 'hq' &&
      mrr() > 0
    ) {
      S.seasonPrep = key;
      S.seasonPrepAt = S.mi || 0;
      const L = lev(),
        b = Math.round(Math.max(L.budget * 1.6, L.budget + mrr() * 0.05, 50000) / 1000) * 1000;
      const nb = netBurn(),
        afford = (nb + (b - L.budget) * 2 > 0 ? S.cash / (nb + (b - L.budget) * 2) : 99) >= 6;
      inboxAdd({
        title: `${nx.name} is coming: demand up to ${Math.round((nx.mul - 1) * 100)}%${run > 1 ? ` over ${run} months` : ' next month'}`,
        from: whoMkt(),
        exp: (S.mi || 0) + 1,
        learn:
          'Founders plan for the peak a month ahead: offers, stock, staff and ad spend ready before demand arrives, then back to normal after.',
        text: `${nx.note} ${afford ? 'If ads and offers go live now, they are working when buyers arrive.' : 'Cash is short, so a bigger ad budget would leave under six months of runway: an offer that costs nothing upfront is the safer play.'} ${L.budget > 0 ? `Marketing is ${money(L.budget)} a month today` : 'You spend nothing on marketing today'}${S.users / cap() > 0.75 ? `, and you are at ${Math.round((S.users / cap()) * 100)}% of capacity, so add capacity too` : ''}.`,
        c: [
          ...(afford
            ? [
                {
                  l: `Raise marketing to ${money(b)} for ${nx.name}, then back to ${L.budget > 0 ? money(L.budget) : 'nothing'}`,
                  lev: { budget: b },
                  plan: { budget: L.budget, months: run + 1 },
                  t: `Ads go live this week. The budget returns to ${L.budget > 0 ? money(L.budget) : 'nothing'} after ${nx.name}.`,
                },
              ]
            : []),
          {
            l: `Run a season offer: ${Math.min(40, (L.disc || 0) + 10)}% off`,
            lev: { disc: Math.min(40, (L.disc || 0) + 10) },
            plan: { disc: L.disc, months: run + 1 },
            t: 'The offer is live. It ends automatically after the season.',
          },
          { l: 'Keep everything as it is', pro: ['no extra spend, full price'], con: ['most of the extra demand goes to others'], t: 'You let the season come to you.' },
        ],
      });
    }
  }
  {
    const g = S.phase === 'hq' ? bootOK() : null;
    if (g && S.bootAsk !== S.goal) {
      S.bootAsk = S.goal;
      const nb = netBurn(),
        rw = nb > 0 ? Math.round(S.cash / nb) : 0;
      inboxAdd({
        title: `Do we even need a ${g.n}?`,
        from: S.flags && S.flags.priya === 'cofounder' ? 'Your co-founder' : advisor(),
        exp: (S.mi || 0) + 3,
        learn:
          'Raise when outside money buys growth you cannot fund yourself: a land grab, a long build, a market that rewards speed. If profits already fund growth, every round costs ownership and control.',
        text: `Revenue has reached ${g.n} level and the last three months made a profit${nb > 0 ? roundCash(rw) : runwayInfo().k === 'thin' ? ', though there is less than a month of costs in the bank' : ''}. Investors would give you a bigger budget to grow faster, for about a fifth of the company and a seat on your board. Or the company can keep funding itself.`,
        c: [
          { l: 'Stay bootstrapped: grow on our own profits', boot: 1, t: 'Decided. No round this time.' },
          {
            l: 'Raise anyway: speed matters in our market',
            pro: ['money to grow faster'],
            con: ['about a fifth of the company and a board seat, if a round closes'],
            t: 'Start fundraising from the funding panel when you are ready.',
          },
          {
            l: 'Decide later',
            pro: ['both doors stay open'],
            con: ['growth waits until you choose'],
            t: 'The question stays open. You can pass the milestone without raising from the Company view.',
          },
        ],
      });
    }
  }
  if (S.budgetPlan && (S.mi || 0) >= S.budgetPlan.at) {
    const P = S.budgetPlan,
      L = lev();
    S.budgetPlan = null;
    if (P.budget != null) L.budget = P.budget;
    if (P.disc != null) L.disc = P.disc;
    log(
      `The season plan ended: marketing back to ${L.budget > 0 ? money(L.budget) + ' a month' : 'nothing'}${P.disc != null ? `, discount back to ${L.disc}%` : ''}.`,
    );
  }
  const I = (INFLATION as any)[CTRY] || INFLATION.in;
  if (c.m === I.month && S.inflY !== c.y && (S.mi || 0) > 0) {
    S.inflY = c.y;
    const p0 = payroll(),
      r0 = bldUpkeep();
    S.infl = Math.round((S.infl || 1) * (1 + I.rate) * 1000) / 1000;
    const p1 = payroll(),
      r1 = bldUpkeep(),
      pct = Math.round(I.rate * 100);
    const parts = [
      p0 > 0 ? `payroll from ${money(p0)} to ${money(p1)} a month` : '',
      r0 > 0 ? `upkeep on your buildings from ${money(r0)} to ${money(r1)}` : '',
    ].filter(Boolean);
    parts.push('new construction, upgrades and hiring fees up ' + pct + '%');
    /* nothing in a garage costs more yet, so there is nothing to announce there */
    if (S.phase === 'hq')
      inboxAdd({
        title: 'Costs went up for the new year',
        from: advisor(),
        text: `${I.note} For ${S.co} that means ${parts.join(', and ')}.`,
      });
    else if (S.phase === 'hq')
      log(
        `New financial year: salaries in ${S.city} are about ${pct}% higher. Your first hires will cost a little more.`,
      );
  }
}
