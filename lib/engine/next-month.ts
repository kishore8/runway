/*
 * What the month ahead holds.
 *
 * When a month closes the founder sees what it did: revenue, profit, cash. This adds the other half: what is already
 * on its way. The hire serving notice who joins, the building that opens, the decision that lapses if it is not
 * answered, the board meeting. It gives a reason to play the next month before it starts.
 *
 * Nothing here is new information: every item is already in the company's state, on a different screen. Pure rules:
 * plain values in, a short list out.
 */

export type Coming = {
  /** decide: an inbox decision that expires at this month's close · board: the board meets · results: a listed
   *  company reports its quarter · join: people start · open: a building opens or finishes an upgrade */
  k: 'decide' | 'board' | 'results' | 'join' | 'open';
  /** the line to show, already in words */
  t: string;
};

export type ComingInput = {
  /** the campus clock now, and when this month ends, in clock seconds */
  now: number;
  monthEnd: number;
  /** this month's index */
  mi: number;
  hires: { role: string; at: number }[];
  builds: { name: string; at: number; fresh: boolean }[];
  /** open inbox decisions; `exp` is the month index at which one lapses */
  decisions: { title: string; exp: number }[];
  boardAt?: number | null;
  resultsAt?: number | null;
};

const within = (at: number | null | undefined, x: ComingInput) => typeof at === 'number' && at > x.now && at <= x.monthEnd;
const short = (s: string, n = 44) => (s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s);

/** The month's events in the order a founder should care: what needs an answer, then what will happen anyway. */
export function coming(x: ComingInput, max = 4): Coming[] {
  const out: Coming[] = [];
  const lapsing = x.decisions.filter((d) => d.exp === x.mi + 1);
  if (lapsing.length === 1) out.push({ k: 'decide', t: `Answer “${short(lapsing[0].title)}” before the month ends` });
  else if (lapsing.length > 1) out.push({ k: 'decide', t: `${lapsing.length} decisions lapse when the month ends` });
  if (within(x.boardAt, x)) out.push({ k: 'board', t: 'The board meets' });
  if (within(x.resultsAt, x)) out.push({ k: 'results', t: 'Quarterly results are due' });
  const joins = x.hires.filter((h) => within(h.at, x));
  const roles = [...new Set(joins.map((h) => h.role))];
  if (joins.length && roles.length <= 2)
    for (const r of roles) { const n = joins.filter((h) => h.role === r).length; out.push({ k: 'join', t: n === 1 ? `${r} joins` : `${n} × ${r} join` }); }
  else if (joins.length) out.push({ k: 'join', t: `${joins.length} people join` });
  const builds = x.builds.filter((b) => within(b.at, x)).sort((a, b) => a.at - b.at);
  if (builds.length && builds.length <= 2) for (const b of builds) out.push({ k: 'open', t: b.fresh ? `${b.name} opens` : `${b.name} upgrade finishes` });
  else if (builds.length) out.push({ k: 'open', t: `${builds.length} building projects finish` });
  return out.slice(0, max);
}
