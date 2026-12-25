// Each private seat keeps its round, instrument and regulatory requirements.
// A firm has one stable identity across saves, cap tables, meetings and promises.
type Focus = 'margin' | 'customers' | 'team' | 'growth';
type Profile = [string, string, string, Focus, string, string, string];
const profiles: Profile[] = [
  ['kaveri', 'courtyard', 'Courtyard Angels', 'team', 'Leela Rao', 'Bengaluru', 'saas'],
  ['kaveri', 'pebble', 'Pebble Syndicate', 'customers', 'Farah Mir', 'Mumbai', 'skincare'],
  ['deccan', 'saddle', 'Saddle Road Ventures', 'margin', 'Kiran Dutt', 'Hyderabad', 'qcom'],
  ['deccan', 'sparkline', 'Sparkline Seed', 'growth', 'Amrita Guha', 'Kolkata', 'upi'],
  ['neel', 'switchyard', 'Switchyard Capital', 'customers', 'Varun Das', 'Pune', 'logistics'],
  ['neel', 'daybreak', 'Pehli Kiran Ventures', 'margin', 'Nitya Basu', 'Chennai', 'health'],
  ['banyan', 'plains', 'Doab Capital', 'growth', 'Joseph Mathew', 'Delhi NCR', 'ev'],
  ['banyan', 'delta', 'River Delta Ventures', 'customers', 'Devika Iyer', 'Chennai', 'coffee'],
  ['monsoon', 'marigold', 'Genda Phool Partners', 'team', 'Sameer Bedi', 'Mumbai', 'edtech'],
  ['monsoon', 'kiln', 'Kiln Ventures', 'margin', 'Rhea Bose', 'Pune', 'solar'],
  ['bharat', 'dharini', 'Dharini Growth AIF', 'margin', 'Maya Sen', 'Kolkata', 'health'],
  ['bharat', 'viaduct', 'Viaduct AIF', 'growth', 'Arjun Shah', 'Ahmedabad', 'logistics'],
  ['pacific', 'strait', 'Strait Partners (Singapore)', 'customers', 'June Tan', 'Bengaluru', 'saas'],
  ['pacific', 'tanjong', 'Tanjong Fund (Singapore)', 'growth', 'Alicia Lim', 'Hyderabad', 'upi'],
  ['harbor', 'granite', 'Quarry Bend (US)', 'margin', 'Alex Chen', 'Mumbai', 'ev'],
  ['harbor', 'northpier', 'North Pier (US)', 'growth', 'Eli Morgan', 'Delhi NCR', 'saas'],
  ['saffron', 'arcade', 'Arcade Crossover', 'customers', 'Sahil Karnik', 'Mumbai', 'qcom'],
  ['saffron', 'passage', 'Passage Capital', 'margin', 'Tara Rai', 'Delhi NCR', 'solar'],
  ['indus', 'orchard', 'Orchard Family Office', 'team', 'Isha Gill', 'Chennai', 'skincare'],
  ['indus', 'loom', 'Loom House', 'customers', 'Ravi Menon', 'Hyderabad', 'coffee'],
];
const originals: Record<string, [string, Focus]> = {
  kaveri: ['Uma Nair', 'team'],
  deccan: ['Aditi Roy', 'customers'],
  neel: ['Rohan', 'margin'],
  banyan: ['Ira Joshi', 'growth'],
  monsoon: ['Nikhil Jain', 'team'],
  bharat: ['Salma Khan', 'margin'],
  pacific: ['Sam Ho', 'growth'],
  harbor: ['Theo Park', 'margin'],
  saffron: ['Neha Paul', 'growth'],
  indus: ['Anil Rao', 'team'],
};
export function partner(id: string) {
  const p = profiles.find((x) => x[1] === id);
  const pair: [string, Focus] | undefined = p ? [p[4], p[3]] : Object.hasOwn(originals, id) ? originals[id] : undefined;
  return pair ? { name: pair[0], focus: pair[1] } : null;
}
export function fund(id: string, funds: any[]) {
  const p = profiles.find((row) => row[1] === id);
  if (!p) return undefined;
  const [base, , n, focus] = p;
  const slot = funds.find((x) => x.id === base);
  if (!slot) return undefined;
  const likes = focus === 'growth' ? 'market' : focus === 'team' ? 'team' : 'traction';
  return {
    ...slot,
    id,
    n,
    likes,
    d: slot.foreign
      ? 'Overseas investment requires extra filings.'
      : slot.t === 'angel'
        ? 'No board seat.'
        : 'Takes a board seat.',
  };
}
export function shortlist(s: any, slots: string[], hash: (key: string) => number) {
  const last: string[] = s.lastShortlist || [];
  // Keep one actual backer when eligible. Everyone else rotates on a retry.
  const eligible = slots.flatMap((base) => [base, ...profiles.filter((p) => p[0] === base).map((p) => p[1])]);
  const anchor =
    eligible.find((id) => s.promise?.inv === id) ||
    eligible.find((id) => s.partnerResults?.[id] && !(s.previousShortlist || []).includes(id));
  return slots.map((base) => {
    const options = profiles.filter((p) => p[0] === base);
    if (!options.length) return base;
    const ids = [base, ...options.map((p) => p[1])];
    if (anchor && ids.includes(anchor)) return anchor;
    const score = (id: string) => {
      const p = options.find((row) => row[1] === id);
      return (
        hash([s.seed, s.goal, s.city, s.sector, id].join('|')) / 2 ** 32 +
        (p?.[5] === s.city ? 0.35 : 0) +
        (p?.[6] === s.sector ? 0.55 : 0) -
        (last.includes(id) ? 6 : s.previousShortlist?.includes(id) ? 3 : 0)
      );
    };
    return ids.sort((a, b) => score(b) - score(a))[0];
  });
}
const topics: Record<Focus, string[]> = {
  margin: ['burn', 'unit_bad', 'unit_good', 'profitable', 'late'],
  customers: ['churn_hi', 'concentration', 'discount', 'rival', 'rival_knows'],
  team: ['layoffs', 'team_small', 'gap', 'decision', 'blunder', 'ai_agents'],
  growth: ['last_round', 'slowing', 'why_now', 'use', 'chain_unset', 'chain_weak'],
};
export function prioritise(questions: any[], focus?: Focus) {
  if (!focus) return questions;
  const rank = (q: any) => Number(topics[focus].includes(q.k));
  return [...questions].sort((a, b) => rank(b) - rank(a));
}
export function brief(s: any, id: string) {
  const p = partner(id);
  if (!p) return null;
  const months = s.fin?.months || [],
    m = months.at(-1),
    prev = months.at(-2);
  const misses = s.service?.misses || 0;
  const team = s.morale ?? 50;
  const delta = prev?.rev > 0 && m ? Math.round(100 * (m.rev / prev.rev - 1)) : null;
  const result = s.partnerResults?.[id];
  const first =
    s.firstAngelId === id
      ? (
          {
            took: 'I wrote your first cheque. This time my fund is looking at the numbers.',
            negotiated: 'You took less money to keep more equity. Was it enough?',
            declined: 'You turned down my first cheque. What changed?',
            walked: 'You pushed too hard on my first offer, and I walked. Convince me this time is different.',
          } as Record<string, string>
        )[s.flags?.angelMet]
      : '';
  const memory =
    s.promise?.inv === id
      ? 'I backed your last round. We still have a revenue target to hit.'
      : result
        ? result.hit
          ? 'You delivered the revenue you promised me.'
          : 'You missed the revenue target we agreed on.'
        : s.imem?.[id] < 0
          ? 'Our last conversation left me with doubts.'
          : first || '';
  const signal: Record<Focus, [string, number]> = {
    margin: !m
      ? ['Show me how you’ll turn a profit.', 0]
      : m.net - (m.oneoff || 0) > 0
        ? ['You made an operating profit last month. Can it last?', 4]
        : ['You didn’t turn an operating profit last month. Where would you cut first?', -5],
    customers:
      misses >= 2
        ? ['Service is slipping. Who wins those customers back?', -8]
        : ['Show me why customers stay.', misses === 0 && s.mi > 1 ? 3 : 0],
    team: [`Team morale is ${Math.round(team)}/100. Who can take over from you?`, team >= 70 ? 4 : team < 45 ? -6 : 0],
    growth:
      delta === null
        ? ['Where will your next customers come from?', 0]
        : [
            `Revenue moved ${delta > 0 ? '+' : ''}${delta}% last month. What happens next?`,
            delta >= 5 ? 4 : delta < 0 ? -6 : 0,
          ],
  };
  const [line, points] = signal[p.focus];
  const ref = p.focus === 'team' ? teamReference(s) : undefined;
  if (!ref) return { ...p, id, line, points, memory };
  return {
    ...p, id, line,
    points: points + ref.points,
    memory: [memory, ref.name + ' told me, “' + ref.line + '”'].filter(Boolean).join(' '),
  };
}

// Context at the time of the introduction. The pitch stores its own snapshot.
export function connection(s: any, id: string) {
  const profile = profiles.find((row) => row[1] === id);
  if (!profile) return '';
  if (profile[5] === s.city && profile[6] === s.sector) return 'Local sector specialist';
  if (profile[6] === s.sector) return 'Knows your sector';
  if (profile[5] === s.city) return 'Local network';
  return '';
}

export function feedback(p: ReturnType<typeof brief>, conf: number) {
  if (!p) return '';
  const reason = {
    margin: 'Bring the monthly numbers and show me what you keep after costs.',
    customers: 'Show me how you’ll keep customers when orders double.',
    team: 'I want to know who runs the company when you’re away.',
    growth: 'Show me which channel will bring in the next hundred customers.',
  }[p.focus];
  return `“${reason}” Confidence was ${conf}. We need 35.`;
}

// Reword only the use-of-funds prompt. Its answers and scoring still come from
// the company's current pressure, so a persuasive story cannot override the books.
export function spendingQuestion(p: NonNullable<ReturnType<typeof brief>>, s: any, money: (n: number) => string) {
  const delivery = s.partnerResults?.[p.id];
  if (delivery?.need && s.promise?.inv !== p.id) {
    return delivery.hit
      ? `You delivered ${money(delivery.actual)} a month. Where would you put my next cheque?`
      : `You promised ${money(delivery.need)} a month and delivered ${money(delivery.actual)}. What would you fund differently?`;
  }
  const m = s.fin?.months?.at(-1);
  switch (p.focus) {
    case 'customers':
      return (s.service?.misses || 0) >= 2
        ? 'Service is slipping. Which investment will earn customers’ trust back?'
        : `If we invest in ${s.co}, what will customers notice first?`;
    case 'team':
      return `Your team has to deliver this plan. Where would you spend the money first?`;
    case 'margin':
      return m
        ? `Last month you booked ${money(m.rev || 0)} in revenue. What would you spend our money on first?`
        : 'Which investment would bring you closer to profit?';
    case 'growth':
      return `You started in ${s.city}. What should we fund to get you to the next milestone?`;
  }
}

// Only commitments a current colleague can substantiate count as references.
// The most recent review replaces the old one. Several employees cannot stack bonuses.
export function teamReference(s: any) {
  const reports: { id: string; name: string; at: number; points: number; line: string }[] = [];
  for (const p of s.ppl || []) {
    if (p.gone || !p.n) continue;
    const a = p.plan;
    if (p.role === 'cofounder' && a && ['earned', 'covered', 'broken', 'missed'].includes(a.stage)) {
      const broken = a.stage === 'broken';
      const missed = a.stage === 'missed';
      reports.push({
        id: p.id,
        name: p.n,
        at: broken ? (a.brokenAt ?? a.review - 6) : a.review,
        points: broken ? -5 : missed ? -2 : 4,
        line: broken
          ? 'We agreed to pause expansion. The next launch went ahead anyway.'
          : missed
            ? 'We missed our growth agreement. Ask what changed for the team.'
            : a.choice === 'focus'
              ? 'I asked for six months without a launch. I got all six.'
              : 'We grew sales without wearing out the team.',
      });
    } else if (p.pledgeReview || p.career) {
      const review = p.pledgeReview || p.career;
      if (typeof review.kept !== 'boolean' || !review.what) continue;
      reports.push({
        id: p.id,
        name: p.n,
        at: review.at,
        points: review.kept ? 3 : -4,
        line: 'I was promised ' + review.what + (review.kept ? '. They followed through.' : '. I’m still waiting.'),
      });
    }
  }
  return reports.filter((r) => s.mi >= r.at && s.mi - r.at < 12).sort((a, b) => b.at - a.at)[0];
}

// The first cheque is personal. The same partner can meet you on behalf of a fund later.
export function firstAngel(s: any, hash: (key: string) => number) {
  const ids = ['kaveri', 'courtyard', 'pebble', 'indus', 'orchard', 'loom'].filter((id) => id !== s.priorAngel);
  const id = ids[hash([s.seed, s.sector, s.city, 'first-cheque'].join('|')) % ids.length];
  const person = partner(id)!;
  const prompt = {
    kaveri:
      s.flags?.priya === 'cofounder'
        ? 'How will the two of you split the work?'
        : 'Who takes over if you need a day off?',
    courtyard: 'I backed a team that grew too quickly. Who would you hire first?',
    pebble: 'I want to know why your first buyer would order again.',
    indus: 'Before you take the full cheque, look at what you’ll still own.',
    orchard: 'What would you stop doing yourself if I invested?',
    loom: 'I care about referrals. Which customer would introduce us to the next one?',
  }[id];
  return { id, name: person.name, prompt, temper: angelTemper(id, s) };
}

/* How each first angel takes a counteroffer. Their focus decides it, so the same counter is smart with one investor
   and a mistake with another. d moves the chance she agrees; hint is what a founder could pick up from the meeting. */
export function angelTemper(id: string, s: any): { d: number; hint: string } {
  const kept = s.flags?.crisisMet === 'rescue' || s.flags?.crisisMet === 'hands';
  const base = s.openingRevenue, now = s.fin?.months?.at?.(-1)?.rev;
  const growing = base > 0 && now > 0 && now / base >= 1.15;
  switch (id) {
    case 'indus': return { d: 0.15, hint: 'This investor talks a lot about what founders keep, and respects a founder who negotiates.' };
    case 'loom': return { d: -0.1, hint: 'This investor builds on relationships and dislikes haggling over a first cheque.' };
    case 'courtyard': return { d: -0.05, hint: 'This investor is careful, and a push on price makes them more careful.' };
    case 'pebble': return growing ? { d: 0.1, hint: 'This investor follows the numbers, and yours are growing.' } : { d: -0.1, hint: 'This investor follows the numbers, and yours are flat.' };
    case 'kaveri': return kept ? { d: 0.1, hint: 'This investor cares about the team, and saw you keep your customers together.' } : { d: -0.05, hint: 'This investor cares about the team, and saw you lose part of your customer group.' };
    default: return { d: 0, hint: '' };
  }
}
