/*
 * The founder's report card: how this run's key decisions compare with what experienced founders
 * usually do, area by area, and the real-world steps to take if the player starts a company for real.
 *
 * Pure: the engine passes the facts (month-by-month cash, decisions, customers, launches, team,
 * funding, fines and the country's real registration checklist), this file grades them.
 * Grades: A (what good founders do), B (mostly), C (mixed), D (the opposite of what usually works).
 */

const G = (x: any) => (x >= 85 ? 'A' : x >= 65 ? 'B' : x >= 45 ? 'C' : 'D');

export function reportCard(f: any) {
  const out = [];
  const H = f.series || [], n = H.length;
  if (n < 3) return null;

  /* 1. Cash: did they keep enough runway, and act when it got short? */
  const rws = H.map((h: any) => (h.cost > h.rev ? h.cash / Math.max(1, h.cost - h.rev) : 99));
  const short = rws.filter((r: any) => r < 3).length, cut = f.trail.some((t: any) => t.k === 'levers' && /marketing to/.test(t.t) && rws[Math.min(n - 1, Math.max(0, H.findIndex((h: any) => h.mi >= t.mi)))] < 6);
  let s = 90 - (short / n) * 160 - (f.end === 'broke' ? 25 : 0) + (cut ? 10 : 0);
  out.push({
    k: 'cash', n: 'Cash and runway', g: G(s),
    did: short ? `You were under three months of cash in ${short} of ${n} months${f.end === 'broke' ? ', and the money ran out' : ''}.${cut ? ' You did cut spending when it got short.' : ''}` : 'You never let cash fall under three months of costs.',
    pro: 'Experienced founders keep 12 to 18 months of runway, start raising with 6 to 9 months left, and cut spending that does not pay back the moment runway drops under 6.',
  });

  /* 2. Customers: did key customers stay happy, and was support enough? */
  const lost = f.lost || 0, kept = (f.accts || []).length, sat = kept ? f.accts.reduce((a: any, x: any) => a + x.sat, 0) / kept : null;
  s = sat == null ? 60 : sat - lost * 8 + 15;
  out.push({
    k: 'customers', n: 'Customers', g: G(s),
    did: kept || lost ? `${kept} key customer${kept === 1 ? '' : 's'} at the end${sat != null ? ` (average satisfaction ${Math.round(sat)})` : ''}, ${lost} lost along the way.` : 'You never grew big enough to have key customers.',
    pro: 'Good founders know their ten biggest customers personally, visit the unhappy ones before they ask to leave, and hire support before tickets wait days.',
  });

  /* 3. Product: did launches land, and were they asked for? */
  const L = f.launched || [], ok = L.filter((x: any) => x.ok).length;
  s = L.length ? 40 + (ok / L.length) * 55 : 50;
  out.push({
    k: 'product', n: 'Product', g: G(s),
    did: L.length ? `You shipped ${L.length} new product${L.length === 1 ? '' : 's'}; ${ok} landed and ${L.length - ok} flopped.` : 'You never launched anything beyond the first product.',
    pro: 'Most new products flop. Founders talk to customers first, ship a small version to the ones who asked, and only then build it properly.',
  });

  /* 4. Team: how low did morale go, and did people leave? */
  const mo = H.map((h: any) => h.mo).filter((x: any) => x != null), low = mo.filter((x: any) => x < 40).length;
  s = mo.length ? 90 - (low / mo.length) * 150 - (f.end === 'burnout' ? 30 : 0) : 60;
  out.push({
    k: 'team', n: 'Team', g: G(s),
    did: mo.length ? (low ? `Morale was below 40 in ${low} of ${mo.length} months${f.end === 'burnout' ? ', and you burned out' : ''}.` : 'Morale never fell below 40.') : 'Your team was small enough that morale was never tested.',
    pro: 'Morale drops months before people quit. Founders fix the cause (overwork, unclear goals, unfair pay) early, and protect a few weeks without new fires after a hard stretch.',
  });

  /* 5. Funding: raised in time, without giving away too much? */
  const own = f.own ?? 100, rounds = f.goal || 0;
  s = rounds ? 60 + Math.min(25, rounds * 6) + (own >= 40 ? 10 : own < 20 ? -20 : 0) : f.end === 'broke' ? 30 : 60;
  out.push({
    k: 'funding', n: 'Funding', g: G(s),
    did: rounds ? `You raised ${rounds} round${rounds === 1 ? '' : 's'} and owned ${Math.round(own)}% of the company at the end.` : f.end === 'broke' ? 'You never raised outside money, and savings had to carry everything.' : 'You built without outside investors.',
    pro: 'Founders raise when they do not urgently need to, from investors who know the business, and usually give up 15 to 25% a round so they still own a meaningful share at the end.',
  });

  /* 6. Compliance: fines and missed filings */
  const fines = f.fines || 0, rev = H.reduce((a: any, h: any) => a + h.rev, 0);
  s = fines <= 0 ? 92 : 80 - Math.min(60, (fines / Math.max(1, rev)) * 2000);
  out.push({
    k: 'rules', n: 'Rules and filings', g: G(s),
    did: fines > 0 ? `You paid ${f.money(fines)} in fines and penalties.` : 'No fines: your filings were on time.',
    pro: 'A compliance calendar and a good accountant cost far less than one notice. Investors check filings in due diligence, and gaps delay or kill rounds.',
  });

  const pts: Record<string, number> = { A: 4, B: 3, C: 2, D: 1 }, avg = out.reduce((a, x) => a + pts[x.g], 0) / out.length;
  const overall = avg >= 3.5 ? 'A' : avg >= 2.75 ? 'B' : avg >= 2 ? 'C' : 'D';
  const weakest = [...out].sort((a, b) => pts[a.g] - pts[b.g])[0];

  /* the real-world steps, from the country's own checklist */
  const steps = (f.regs || []).slice(0, 7).map((r: any) => ({ n: r.name, real: r.real || '', done: !!r.done }));
  return { overall, areas: out, focus: weakest ? `Next time, focus on ${weakest.n.toLowerCase()}.` : '', steps, firstHires: f.firstHires || [] };
}
