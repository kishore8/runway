/*
 * A company needs one plan, not two hundred answers.
 *
 * On the campus the founder says what kind of company this is. From then on every safe choice either fits the plan (it
 * works better, because people know what matters), goes against it (it costs belief), or has nothing to do with it.
 * A year later the plan is judged on what the founder did, not on what they said.
 *
 * Pure rules: core.ts reads the company, asks the question and applies the result.
 */
export type Kind = 'growth' | 'profit' | 'team' | 'customers';
export type Plan = { k: Kind; at: number; fit: number; against: number; last?: string; /** which year of the same plan this is, from the second on */ y?: number };
type Fx = Record<string, any>;

export const PLANS: Record<Kind, { n: string; l: string; pro: string; con: string; t: string; fits: string; hurts: string }> = {
  growth: { n: 'Growth first', l: 'Growth first: win the market before anyone else', pro: 'choices that win customers or attention work better', con: 'losing customers will cost belief in the plan', t: 'You write one line on the wall: be the biggest, then be the best.', fits: 'win customers or attention', hurts: 'lost customers' },
  profit: { n: 'Profit first', l: 'Profit first: never need anyone’s money', pro: 'choices that earn or save money work better', con: 'big spending will cost belief in the plan', t: 'You write one line on the wall: every month must pay for itself.', fits: 'earn or save money', hurts: 'spent big' },
  team: { n: 'People first', l: 'People first: the best team wins in the end', pro: 'choices that look after the team work better', con: 'tiring the team will cost belief in the plan', t: 'You write one line on the wall: we do not burn people to hit a number.', fits: 'look after the team', hurts: 'wore the team down' },
  customers: { n: 'Customers first', l: 'Customers first: nobody we serve is let down', pro: 'choices that serve customers better work better', con: 'letting a customer down will cost belief in the plan', t: 'You write one line on the wall: would the customer thank us for this?', fits: 'serve customers better', hurts: 'let customers down' },
};
export const isKind = (k: any): k is Kind => typeof k === 'string' && Object.hasOwn(PLANS, k);

const n = (v: any) => (typeof v === 'number' && Number.isFinite(v) ? v : 0);
/** 1 when a choice fits the plan, -1 when it goes against it, 0 when it has nothing to do with it. `month` is a month of costs. */
export function align(k: Kind, c: any, month: number): -1 | 0 | 1 {
  const fx: Fx = c.fx || {}, spend = Math.max(0, -n(fx.cash)), sat = n(c.acct?.sat) + n(c.acctAll), users = n(fx.usersPct) + (n(fx.users) ? Math.sign(fx.users) * 2 : 0);
  let good = false, bad = false;
  if (k === 'growth') { good = users > 0 || n(fx.hype) >= 4; bad = users <= -1.5 || !!c.slow || n(c.levB) > 0 && c.levB < 1; }
  if (k === 'profit') { good = n(fx.cash) > 0 || n(fx.cashPct) > 0 || n(fx.opsPct) < 0 || n(c.opsCut) > 0; bad = (month > 0 && spend > month * 0.75) || n(fx.cashPct) <= -8 || n(fx.opsPct) > 0 || n(c.opsPct) > 0; }
  if (k === 'team') { good = n(fx.morale) >= 3 || n(c.trust) >= 8; bad = n(fx.morale) <= -4 || !!fx.layoff || n(fx.salPct) < 0 || n(c.trust) <= -8; }
  if (k === 'customers') { good = sat > 0 || n(c.ops) >= 5; bad = sat < 0 || !!c.acct?.leave || (c.ops != null && c.ops <= 0) || users <= -1.5; }
  return good === bad ? 0 : good ? 1 : -1;
}
/** Whether a choice offers something worth breaking the plan for. One that only hurts already has its price. */
export const tempting = (c: any): boolean => ['cash', 'cashPct', 'users', 'usersPct', 'hype', 'morale'].some((k) => n(c?.fx?.[k]) > 0) || n(c?.fx?.opsPct) < 0 || n(c?.ops) > 0 || n(c?.acct?.sat) > 0 || n(c?.opsCut) > 0;
/** What the plan does to a choice's effects: gains land a fifth bigger when it fits; giving in to a temptation against it costs morale. */
export function applyPlan(fx: Fx, a: -1 | 0 | 1, tempted = true): Fx {
  if (!a) return fx;
  const o = { ...fx };
  if (a < 0) { if (tempted) o.morale = n(o.morale) - 2; return o; }
  for (const k of ['morale', 'hype', 'usersPct', 'cash']) if (n(o[k]) > 0) o[k] = k === 'usersPct' ? Math.round(o[k] * 12) / 10 : Math.max(o[k] + (k === 'cash' ? 0 : 1), Math.round(o[k] * 1.2));
  return o;
}

export function ask(x: { co: string; first: boolean; plan?: Plan | null; why: string }) {
  const ks = Object.keys(PLANS) as Kind[];
  return {
    title: x.first ? `What kind of company is ${x.co}?` : `What should ${x.co} stand for now?`,
    why: `Why now: ${x.why}.`,
    text: 'Your team keeps asking what matters most when two good things pull in different directions. Pick one. It will make some choices easier and others expensive, and in a year people will judge you on what you did.',
    learn: 'A strategy is mostly a list of what you will not do. Teams move faster when they can guess the founder’s answer without asking.',
    c: ks.map((k) => ({ l: PLANS[k].l, pro: [PLANS[k].pro], con: [PLANS[k].con], mind: { a: 'plan', k }, t: PLANS[k].t })),
  };
}
/** How the year went: kept when at least twice as many choices fitted the plan as went against it. */
export const kept = (p: Plan) => p.fit >= 2 && p.fit >= p.against * 2;
export function review(p: Plan, x: { co: string }) {
  const q = PLANS[p.k], ok = kept(p), y = p.y || 1, nth = ['', '', 'second', 'third', 'fourth', 'fifth', 'sixth'][y] || 'another', many = (v: number) => (v === 1 ? 'once' : v === 2 ? 'twice' : `${v} times`);
  return {
    title: y > 1 ? (ok ? `${nth === 'another' ? 'Another' : 'A ' + nth} year of “${q.n}”` : `“${q.n}”, said for the ${nth === 'another' ? 'umpteenth' : nth} time`) : ok ? `A year of “${q.n}”` : `You said “${q.n}”`,
    why: 'Why now: it is a year since you chose the plan.',
    text: `You said ${x.co} would put ${p.k === 'team' ? 'its people' : p.k} first. This year you chose to ${q.fits} ${p.fit ? many(p.fit) : 'not even once'}, and ${p.against ? `${q.hurts} ${many(p.against)}${p.last ? ` (most recently: “${p.last}”)` : ''}` : 'never went against it'}. ${ok ? 'People can now guess your answer before they ask.' : 'People have stopped using the plan to decide things.'}`,
    learn: 'What a company stands for is the pattern in its decisions, not the sentence on the wall.',
    c: [
      ok ? { l: 'Hold the line for another year', fx: { morale: 5, hype: 2 }, con: ['the same choices stay expensive'], mind: { a: 'plan', k: p.k }, t: 'Nobody is surprised. That is the point.' }
        : { l: `Mean it this time: ${q.n.toLowerCase()}`, fx: { morale: -3 }, pro: ['the plan starts to count again'], mind: { a: 'plan', k: p.k }, t: 'You read the list of exceptions aloud, and then you cross it out.' },
      { l: 'Change the plan: the company has changed', fx: { morale: ok ? -4 : -1 }, pro: ['you can pick what fits today'], mind: { a: 'replan' }, t: 'You wipe the wall clean. What goes up next has to be true.' },
      // the second year it is no longer news: what is asked is how far to take it
      y > 1 ? (ok ? { l: 'Keep it, and pay people by it', fx: { hype: 5, morale: -4 }, mind: { a: 'plan', k: p.k }, t: 'It is in everybody’s bonus by spring. So is the arguing about what counts.' }
        : { l: 'Let the team write the next one', fx: { morale: 5, hype: -4 }, mind: { a: 'noplan' }, t: 'They take the pen and the wall. It will be a while, and they will mean it.' })
      : { l: 'Drop it and judge each case on its own', fx: { hype: -2 }, pro: ['nothing goes against a plan you do not have'], mind: { a: 'noplan' }, t: 'Every decision comes to your desk again.' },
    ],
  };
}
