/*
 * Two people can be tired in a company: the founder, and the team.
 *
 * Until now one number, morale, was both. Alone in the garage that is right: there is only the founder, and the number is
 * their own energy. From the first person who joins, the founder's energy is a number of its own (`en` in the save) and
 * morale is the team's. They start equal and go their own ways.
 *
 *   energy   falls when the founder does it themselves, when cash is short and when calls go wrong; comes back with rest and
 *            with people who carry part of the company. Empty: the founder burns out, and the game ends.
 *   morale   the team's. At the bottom people leave; the founder is still standing.
 *
 * `shareOf` decides whose a change is, from the words of the option. It is a rule for the first measurement, not the last
 * word on 1,300 options (docs/energy-and-morale.md).
 *
 * Pure: no state, no dice. OFF by default: ENERGY_ON in state.ts.
 */
export type Share = 'you' | 'team' | 'both';
/** What the founder does with their own hands, nights and weekends. */
const YOU = /\byourself\b|\bpersonally\b|\bin person\b|\byou (work|stay up|stay late|drive|ride|fly|write|sleep|answer|call|visit|deliver|cook|pack|spend|sit|stand|teach|rest|go home|take (a|the) (breath|day|week|call|night))\b|\b(your|all) (weekend|night|evening|sunday|holiday|sleep)s?\b|\bsleepless\b|\bpast midnight\b|\bat four in the morning\b|\btime off\b|\badvising\b|\bfirst order\b|\binterview alone\b|\bget on a plane\b|\bvisit them\b|\btake the meeting\b/i;
/** What lands on the people who work here. */
const TEAM = /\bteams?\b|\bstaff\b|\bemployees?\b|\bpeople\b|\bengineers?\b|\brider|\bsalar(y|ies)\b|\braise\b|\bbonus|\blay ?off|\bhir(e|ed|ing)\b|\bfire[ds]?\b|\bovertime\b|\bdesks?\b|\bESOP\b|\bappraisal|\bcrew\b|\bworkers?\b|\bhandover\b|\bpoaching\b|\bresigns?\b|\bburns? out\b|\bweeks off\b/i;
export function shareOf(option: string, outcome = '', title = ''): Share {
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
export const energyRest = (l: Load) => Math.max(5, Math.min(85, 64 - 0.5 * l.stress + (l.cofounder ? 5 : 0) + Math.min(15, 4 * l.carried) - Math.min(12, 4 * Math.max(0, l.cities - 1))));
/** A month on the campus: a fifth of the way to where it settles, as morale does. */
export const energyMonth = (now: number, l: Load) => now + (energyRest(l) - now) * 0.18;
/** A worn-out founder decides slowly: no difference from 45 up, an eighth slower at nothing. */
export const pace = (en: number) => (en >= 45 ? 1 : 0.875 + (0.125 * Math.max(0, en)) / 45);
/** Energy at which a founder is at the bottom, and how many months there end the game. */
export const BOTTOM = 12, MONTHS = 9;
