/* Skill games: short, timed rounds where being right and quick matters, built from your own company.

   Four games, one per waiting window in rotation:
     pitch     an investor fires questions about YOUR numbers (revenue, runway, customers, growth, ownership)
               and your biggest risk. Knowing your company is the skill.
     sales     a customer raises objections; pick the reply a good salesperson would give.
     hire      an interview for one of your own roles; spot the answer that should worry you, or the best one.
     outage    alerts are going off across your own buildings; fix the one hurting the most customers first.

   Rounds are generated on the server from the window's seed and the company, so everyone's game is fair
   and nobody can see the right answer before choosing it. `secs` is the time per round. */

export type Round = { p: string; o: string[]; a: number; why: string };
export type SkillKind = 'pitch' | 'sales' | 'hire' | 'outage';
export const SKILL_NAMES: Record<SkillKind, { n: string; icon: string; d: string; who: string }> = {
  pitch: { n: 'Investor pitch', icon: '🎤', d: 'Rapid-fire questions about your own numbers.', who: 'An investor' },
  sales: { n: 'Sales call', icon: '📞', d: 'Handle a customer\'s objections.', who: 'A customer' },
  hire: { n: 'Hiring interview', icon: '🧑‍💼', d: 'Spot the right candidate, and the warning signs.', who: 'Three candidates' },
  outage: { n: 'Outage', icon: '🚨', d: 'Alerts are going off. Fix the worst first.', who: 'Your on-call phone' },
};
export const SKILL_ORDER: SkillKind[] = ['pitch', 'sales', 'outage', 'hire'];
export const SECS = 12;

/** what the generators know about the company */
export type SkCtx = {
  mrr: number; runway: number; users: number; growth: number; own: number; U: string;
  risk: string; riskAlt: string[]; money: (n: number) => string; fmt: (n: number) => string;
  roles: { r: string; n: string }[]; bldg: { t: string; n: string }[]; co: string;
};

type Rnd = (n: number) => number; // 0..1 from a seed slot
const shuffle = (R: Rnd, base: number, o: string[], a: number): { o: string[]; a: number } => {
  const idx = o.map((_, i) => i).sort((x, y) => R(base + x) - R(base + y));
  return { o: idx.map((i) => o[i]), a: idx.indexOf(a) };
};
const round = (R: Rnd, base: number, p: string, right: string, wrong: string[], why: string): Round => {
  const s = shuffle(R, base, [right, ...wrong], 0);
  return { p, o: s.o, a: s.a, why };
};

/* ---------- pitch: know your numbers ---------- */
function pitch(R: Rnd, x: SkCtx): Round[] {
  const qs: Round[] = [];
  const mon = (v: number) => x.money(Math.max(0, Math.round(v)));
  const fake = (v: number, f: number[]) => f.map((k) => Math.round(v * k));
  if (x.mrr > 0) qs.push(round(R, 10, 'What is your revenue this month?', mon(x.mrr), fake(x.mrr, [0.5, 2.2]).map(mon), 'Investors ask this first. Founders who hesitate lose the room.'));
  const rw = Math.max(0, Math.round(x.runway)), w1 = rw * 2 + 4, w2 = Math.max(1, Math.round(rw / 2)) === rw ? rw + 7 : Math.max(1, Math.round(rw / 2));
  qs.push(round(R, 20, 'How many months of cash do you have?', x.runway >= 99 ? 'We are profitable' : `About ${rw} months`,
    x.runway >= 99 ? ['About 6 months', 'About 14 months'] : [`About ${w1} months`, `About ${w2} months`],
    'Runway tells an investor how much time, and how much leverage, you have.'));
  qs.push(round(R, 30, `How many ${x.U} do you have?`, x.fmt(x.users), [x.fmt(Math.round(x.users * 3 + 50)), x.fmt(Math.max(1, Math.round(x.users * 0.4)))], 'Know your customer count without looking it up.'));
  qs.push(round(R, 40, 'How fast did revenue grow last month?', `${Math.round(x.growth * 100)}%`, [`${Math.round(x.growth * 100) + 12}%`, `${Math.round(x.growth * 100) - 9}%`], 'Growth rate is the number investors price you on.'));
  qs.push(round(R, 50, 'How much of the company do you still own?', `${Math.round(x.own)}%`, [`${Math.min(100, Math.round(x.own) + 15)}%`, `${Math.max(1, Math.round(x.own) - 20)}%`], 'Founders who do not know their own stake look careless.'));
  qs.push(round(R, 60, 'What is the biggest risk to your company right now?', x.risk, x.riskAlt.slice(0, 2), 'Investors trust founders who name their real risk before being asked.'));
  return qs.sort((a, b) => R(70 + a.p.length) - R(70 + b.p.length)).slice(0, 5);
}

/* ---------- sales: handle objections ---------- */
const OBJ: [string, string, string[], string][] = [
  ['"It is too expensive."', 'Ask what the problem costs them today without you', ['Offer 30% off straight away', 'Explain that your price is fair for the market'], 'Price objections are usually value objections. Make the cost of doing nothing visible.'],
  ['"We already use another company for this."', 'Ask what they wish that company did better', ['Say your product is better in every way', 'Offer to undercut them by 20%'], 'Switching needs a reason. Find the gap they already feel.'],
  ['"Send me some information and I will get back to you."', 'Agree, and book a 15-minute call to go through it together', ['Send a long brochure and wait', 'Push them to decide now'], 'Information without a next step is a polite no. Always leave with a date.'],
  ['"I need to talk to my boss first."', 'Offer to join that conversation and ask what the boss will care about', ['Say you will call back next week', 'Ask them to convince the boss alone'], 'Help your champion sell inside their company; do not leave them alone with it.'],
  ['"Now is not a good time."', 'Ask what would make it the right time, and when', ['Hang up and try someone else', 'Offer a discount if they decide today'], 'Timing objections hide a real one. A good question finds it.'],
  ['"We tried something like this and it failed."', 'Ask what went wrong last time and show how you avoid it', ['Say that was a different product', 'Change the subject to your features'], 'Their last failure is the map of what they need from you.'],
  ['"Can you guarantee results?"', 'Show results from a similar customer and agree what success looks like', ['Promise results you cannot control', 'Say no company can guarantee anything'], 'Proof beats promises. Agree on success in their words.'],
];
function sales(R: Rnd, x: SkCtx): Round[] {
  const pick = OBJ.map((q, i) => ({ q, k: R(100 + i) })).sort((a, b) => a.k - b.k).slice(0, 5);
  return pick.map(({ q }, i) => round(R, 200 + i * 10, `${q[0]} What do you say?`, q[1], q[2], q[3]));
}

/* ---------- hire: spot the signal ---------- */
const HIRE_Q: [string, string, string[], string][] = [
  ['"Why did you leave your last job?" Which answer worries you?', '"My manager was an idiot and the whole team was useless."', ['"I wanted to work on harder problems."', '"The company moved cities and I could not."'], 'Blaming everyone else predicts how they will talk about you.'],
  ['"Tell me about a mistake you made." Which answer is best?', '"I shipped late once; I now tell people early when I am slipping."', ['"I cannot think of one."', '"I work too hard, honestly."'], 'Good hires own mistakes and show what they changed.'],
  ['"What do you know about us?" Which answer is best?', '"I used your product last week and have two ideas for it."', ['"Not much, I applied to many places."', '"You are a startup that is growing."'], 'Curiosity before the interview is curiosity on the job.'],
  ['"Why this role?" Which answer worries you?', '"I mainly want the title before moving on next year."', ['"I want to learn how a young company works."', '"I like building things from scratch."'], 'Someone planning to leave will leave.'],
  ['"How would your last team describe you?" Which answer is best?', '"The one who asks for help early and helps others."', ['"The smartest person in the room."', '"I mostly work alone, so I am not sure."'], 'Small teams need people who make others better.'],
  ['"What salary do you expect?" Which answer worries you?', '"Whatever the highest offer I get is; I will tell you then."', ['"Here is my range, and I am flexible for the right role."', '"I would like to understand the role first, then discuss."'], 'Pure auction behaviour usually means they are not choosing you.'],
];
function hire(R: Rnd, x: SkCtx): Round[] {
  const roles = x.roles.length ? x.roles : [{ r: 'eng', n: 'engineer' }];
  const pick = HIRE_Q.map((q, i) => ({ q, k: R(300 + i) })).sort((a, b) => a.k - b.k).slice(0, 5);
  return pick.map(({ q }, i) => {
    const role = roles[Math.floor(R(350 + i) * roles.length)].n.toLowerCase();
    return round(R, 400 + i * 10, `Interviewing for a ${role}. ${q[0]}`, q[1], q[2], q[3]);
  });
}

/* ---------- outage: fix the worst first ---------- */
const FAULT = ['is down', 'is slow', 'is throwing errors', 'lost power', 'cannot take payments', 'stopped sending updates'];
function outage(R: Rnd, x: SkCtx): Round[] {
  const bl = x.bldg.length >= 3 ? x.bldg : [...x.bldg, { t: 'hq', n: 'Head office' }, { t: 'lab', n: 'Engineering' }, { t: 'hub', n: 'Support' }];
  const out: Round[] = [];
  for (let i = 0; i < 4; i++) {
    const three = bl.map((b, k) => ({ b, k: R(500 + i * 20 + k) })).sort((a, b) => a.k - b.k).slice(0, 3).map((y) => y.b);
    const hit = three.map((_, k) => Math.max(1, Math.round(x.users * (0.02 + R(600 + i * 20 + k) * 0.6))));
    const pay = three.map((_, k) => R(650 + i * 20 + k) < 0.25);
    const score = hit.map((h, k) => h * (pay[k] ? 3 : 1));
    const best = score.indexOf(Math.max(...score));
    const lines = three.map((b, k) => `${b.n} ${pay[k] ? 'cannot take payments' : FAULT[Math.floor(R(700 + i * 20 + k) * (FAULT.length - 1))]} (${x.fmt(hit[k])} ${x.U} hit)`);
    out.push({ p: `Alerts ${i + 1} of 4: which do you fix first?`, o: lines, a: best, why: pay[best] ? 'Failed payments cost three times as much as slowness: money and trust both leak.' : 'Fix what hurts the most customers first; the rest can wait minutes.' });
  }
  return out;
}

export function skillRounds(kind: SkillKind, R: Rnd, x: SkCtx): Round[] {
  return kind === 'pitch' ? pitch(R, x) : kind === 'sales' ? sales(R, x) : kind === 'hire' ? hire(R, x) : outage(R, x);
}

/** What a finished game is worth: score 0..1 (right answers, and quick ones count a little more). */
export function skillScore(got: { ok: boolean; ms: number }[], n: number): number {
  if (!n) return 0;
  const pts = got.reduce((t, g) => t + (g.ok ? (g.ms <= SECS * 500 ? 1.1 : 1) : 0), 0);
  return Math.max(0, Math.min(1, pts / (n * 1.1)));
}
