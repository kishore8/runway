/*
 * Two people can be tired in a company: the founder, and the team.
 *
 * Until now one number, morale, was both. In the garage that is right: one room, one mood, and the number is the
 * founder's own energy. From the first day on the campus the founder's energy is a number of its own (`en` in the save)
 * and morale is the team's. They start equal and go their own ways.
 *
 *   energy   falls when the founder does it themselves, when cash is short and when calls go wrong; comes back with rest and
 *            with people who carry part of the company. Empty: the founder burns out, and the game ends.
 *   morale   the team's. At the bottom people leave; the founder is still standing.
 *
 * `shareOf` decides whose a change is: a list made by hand for the choices that matter most, and the words of the option
 * for the rest (docs/energy-and-morale.md).
 *
 * Pure: no state, no dice. OFF by default: ENERGY_ON in state.ts.
 */
export type Share = 'you' | 'team' | 'both';
/** What the founder does with their own hands, nights and weekends. */
const YOU = /\byourself\b|\bpersonally\b|\bin person\b|\byou (work|stay up|stay late|drive|ride|fly|write|sleep|answer|call|visit|deliver|cook|pack|spend|sit|stand|teach|rest|go home|take (a|the) (breath|day|week|call|night))\b|\b(your|all) (weekend|night|evening|sunday|holiday|sleep)s?\b|\bsleepless\b|\bpast midnight\b|\bat four in the morning\b|\btime off\b|\badvising\b|\bfirst order\b|\binterview alone\b|\bget on a plane\b|\bvisit them\b|\btake the meeting\b/i;
/** What lands on the people who work here. */
const TEAM = /\bteams?\b|\bstaff\b|\bemployees?\b|\bpeople\b|\bengineers?\b|\brider|\bsalar(y|ies)\b|\braise\b|\bbonus|\blay ?off|\bhir(e|ed|ing)\b|\bfire[ds]?\b|\bovertime\b|\bdesks?\b|\bESOP\b|\bappraisal|\bcrew\b|\bworkers?\b|\bhandover\b|\bpoaching\b|\bresigns?\b|\bburns? out\b|\bweeks off\b/i;
/**
 * Sorted by hand, 2 January 2027: the kinds of choice that moved morale most in thirty whole games, read one by one, where
 * the words alone gave the wrong answer. Tested on "title | option"; the first that fits decides.
 *   you    the founder's own hours, money, name and friendships, and everything a board or an investor does to them
 *   team   what people who work here live with: their jobs, their nights, their rules, what was promised to them
 *   both   the company's fortunes, and things done to people by the founder's own hand
 */
const HAND: [RegExp, Share][] = [
  /* both hands in it */
  [/Founders skip salary|Let a third of the team go|^You snapped at someone|cover for her|every new joiner|counter-offer to keep|^Bills and salaries paid late/, 'both'],
  /* boards, investors and the cap table: nobody else is in that room */
  [/^(Quarterly board meeting|The board wants)[^|]*\| *(?!.*(hiring|overdue))/, 'you'],
  [/bridge from your investors|^Runway check[^|]*\| *Ask an angel|^An early investor offers|^Your first investment offer|^An angel network|^Your mentor offers|proxy battle|^Hard talks with an investor|^What you promised investors|^A quarter below what was promised/, 'you'],
  /* the founder's own life, money and name */
  [/^(The co-founder question|Running on fumes|Take a breath|The bank balance is red|The offer comes through|Your anniversary|Your uncle needs|You are sick|The loan payment|The college fees|A freelance lifeline|The big-client demo|The Big Pitch|Laptop stolen|Your old teammate launches|You've barely paid yourself|Your doctor|A collections agent|Your plan with your co-founder)/, 'you'],
  [/Send it back. unread|small cheque as their first investor|Chase the unpaid bills|They have always paid before|^You read \S+ right|^So that was |^A filing you got right|you dismissed is in court/, 'you'],
  /* what people who work here live with */
  [/made .+ an offer|You promised me|[“"]Growth first[”"]|Hold the line for another year|Mean it this time|Everybody has Friday|wants you on the fifth day|Stop half the meetings|Give it the nights|Let them talk|Buy the cheap one again|stop managing|stopped speaking|Somebody always answers|POSH|Robots in every warehouse|all hands on support|Launch now|Drop it. and spend the month|next release forward|Adopt their plan: cut costs|fixed something nobody noticed|is running on empty/, 'team'],
  [/^(Run|Add|Open|Patch|Release|Introduce|Launch|Assign|Ship|Staff) [^|]*$/, 'team'],
];
/** Whose a change is: the hand-made list first, then the words of the option, then of what came of it. */
export function shareOf(option: string, outcome = '', title = ''): Share {
  const all = title && title !== option ? `${title} | ${option}` : option, hand = HAND.find(([r]) => r.test(all));
  if (hand) return hand[1];
  if (YOU.test(option)) return TEAM.test(option) ? 'both' : 'you';
  if (TEAM.test(option)) return 'team';
  const you = YOU.test(outcome), team = TEAM.test(outcome);
  if (you !== team) return you ? 'you' : 'team';
  if (!you && YOU.test(title) !== TEAM.test(title)) return YOU.test(title) ? 'you' : 'team';
  return 'both';
}
/** One change divided. What touches both reaches the team in full and the founder by half: they chose it, and they carry less of it. */
export function divide(by: number, s: Share): { you: number; team: number } {
  return s === 'you' ? { you: by, team: 0 } : s === 'team' ? { you: 0, team: by } : { you: by / 2, team: by };
}

/** Where energy settles if nothing else happens, 0 to 100. `stress` is the game's own reading of the founder (stressNow). */
export type Load = { stress: number; cofounder: boolean; /** people who carry a part: seats, city leads, somebody in charge */ carried: number; cities: number };
export const energyRest = (l: Load) => Math.max(5, Math.min(85, 62 - 0.5 * l.stress + (l.cofounder ? 5 : 0) + Math.min(15, 4 * l.carried) - Math.min(14, 4 * Math.max(0, l.cities - 1))));
/** A month on the campus: a fifth of the way to where it settles, as morale does. */
export const energyMonth = (now: number, l: Load) => now + (energyRest(l) - now) * 0.18;
/** A worn-out founder decides slowly: no difference from 45 up, an eighth slower at nothing. */
export const pace = (en: number) => (en >= 45 ? 1 : 0.875 + (0.125 * Math.max(0, en)) / 45);
/** Energy at which a founder is at the bottom, how many months there end the game, and after how many somebody says so. */
export const BOTTOM = 15, MONTHS = 7, WARN = 3;
/** What holds energy down, strongest first, in words for the Company page. `thin`: months of cash are short. */
export function energyWhy(l: Load, thin: boolean): string {
  const out: [number, string][] = [
    [0.5 * l.stress, thin ? 'cash is short' : 'the last months went badly'],
    [Math.min(14, 4 * Math.max(0, l.cities - 1)), `${l.cities} cities, and you answer for all of them`],
    [l.carried || l.cities < 2 ? 0 : 6, 'nobody else is in charge of anything'],
  ];
  const top = out.sort((a, b) => b[0] - a[0])[0];
  return top[0] >= 4 ? top[1] : '';
}
