/*
 * Company review: the run's key decisions marked the way a chess engine marks moves.
 *
 * For a choice between options, every option is valued the same way at the moment it was made:
 * cash, plus customers (a year of their revenue, half of it kept), plus morale and buzz (a share of a
 * month's costs per point), minus any share of the company given away, with cash counting for more
 * when runway is short. The chosen option is compared with the best one not taken.
 * For actions without options (hiring, raising, marketing, building), the timing is judged by runway.
 *
 * Marks: brilliant (a short-term sacrifice worth far more than the alternatives), great, good,
 * inaccuracy, mistake, blunder. Pure: the engine passes the trail; nothing here reads game state.
 */

export type Mark = 'brilliant' | 'great' | 'good' | 'inaccuracy' | 'mistake' | 'blunder';
const RANK: Record<Mark, number> = { blunder: 0, mistake: 1, inaccuracy: 2, good: 3, great: 4, brilliant: 5 };

/** The value of one option, in money, at the moment it was chosen. */
export function optionValue(v: any, sc: any) {
  if (!v || !sc) return 0;
  const rw = sc.rw ?? 99, cashW = rw < 6 ? 1.5 : 1;
  // equity sold for cash is priced by the deal itself: worth the cash, a little more when you didn't need it, less when you did
  const ownCost = v.own ? ((v.dc || 0) > 0 ? v.dc * (rw >= 12 ? 1 : rw >= 6 ? 0.85 : 0.6) : (v.own / 100) * (sc.val || 0)) : 0;
  return (v.dc || 0) * cashW + (v.du || 0) * (sc.uv || 0) + (v.dm || 0) * (sc.mv || 0) + (v.hy || 0) * (sc.hv || 0) - ownCost - (v.lay || 0) * (sc.mv || 0) * 2;
}

// a gap in money, said as months of the company's own costs, so it means the same at any size
const costs = (mo: any) => mo < 0.6 ? 'two weeks of your costs' : mo < 1.5 ? 'a month of your costs' : mo < 24 ? `${Math.round(mo)} months of your costs` : 'more than two years of your costs';

function judgeChoice(t: any, money: any) {
  const opts = (t.alt || []).filter((a: any) => a.v);
  if (!t.me || !t.sc || !opts.length) return null;
  // judge only when the options differ in hard numbers (cash, customers), not mainly in morale, buzz or ownership
  const hard = (v: any) => Math.abs((v.dc || 0) * ((t.sc.rw ?? 99) < 6 ? 1.5 : 1) + (v.du || 0) * (t.sc.uv || 0));
  const mine = optionValue(t.me, t.sc), best = opts.reduce((b: any, a: any) => { const x = optionValue(a.v, t.sc); return x > b.x ? { a, x } : b; }, { a: null, x: -Infinity });
  if (!best.a) return null;
  const diffHard = Math.abs(hard(t.me) - hard(best.a.v)), diffAll = Math.abs(mine - best.x);
  if (diffAll > 0 && diffHard < diffAll * 0.5) return null;
  const scale = Math.max(1, t.sc.cm || 1), d = (mine - best.x) / scale, gap = costs(Math.abs(d));
  if (d >= 0) {
    if ((t.me.dc || 0) < 0 && mine > 0 && d > 0.5) return { mark: 'brilliant', why: `You paid for it up front, and it was worth about ${gap} more than any other option.` };
    if (d > 0.3) return { mark: 'great', why: `The strongest option on the table, about ${gap} ahead of the next best.` };
    return { mark: 'good', why: 'As good as any option you had.' };
  }
  const loss = -d, better = best.a ? `Better: "${best.a.l}" (${best.a.e}), worth about ${gap} more.` : '';
  if (loss < 0.25) return { mark: 'good', why: 'Close to the best option.' };
  if (loss < 0.75) return { mark: 'inaccuracy', why: better };
  if (loss < 2) return { mark: 'mistake', why: better };
  return { mark: 'blunder', why: better };
}

function judgeTiming(t: any) {
  const rw = t.rw, mo = (x: any) => `${Math.max(0, Math.round(x))} month${Math.round(x) === 1 ? '' : 's'}`;
  if (rw == null || rw >= 99) return null;
  if (t.k === 'hire') { if (rw < 3) return { mark: 'blunder', why: `Hired with only ${mo(rw)} of cash left. A new salary shortens runway further.` }; if (rw < 6) return { mark: 'mistake', why: `Hired with ${mo(rw)} of cash left, before money to pay for it was secured.` }; return null; }
  if (t.k === 'term') { if (rw >= 6 && rw <= 15) return { mark: 'brilliant', why: `Raised with ${mo(rw)} of cash still in the bank, before you needed to. Investors pay more when you are not desperate.` }; if (rw < 3) return { mark: 'good', why: `Raised with ${mo(rw)} left. It saved the company, but at a worse price.` }; return null; }
  if (t.k === 'levers') { if (/marketing to/.test(t.t) && /cut|down|lower/i.test(t.t) && rw < 6) return { mark: 'great', why: `Cut spending as soon as runway dropped to ${mo(rw)}.` }; if (/marketing to/.test(t.t) && /rais|up|more/i.test(t.t) && rw < 4) return { mark: 'mistake', why: `Spent more on marketing with ${mo(rw)} of cash left.` }; return null; }
  if (t.k === 'expand' && rw < 9) return { mark: 'mistake', why: `Opened a new city with ${mo(rw)} of cash left. Expansion eats cash before it earns.` };
  if ((t.k === 'build' || t.k === 'upgrade') && rw < 4) return { mark: 'mistake', why: `${t.t} with ${mo(rw)} of cash left.` };
  return null;
}

/** Judge one decision as it is made (the engine keeps these, so early decisions survive a long game). */
export function judgeDecision(t: any, money = (x: any) => String(Math.round(x))) {
  const j = judgeChoice(t, money) || judgeTiming(t);
  return j ? { mi: t.mi, m: t.m, t: t.t, k: t.k, ...j } : null;
}

/** The review: key moments (worst and best first), counts by mark, and an accuracy score. */
/** A judged decision as stored in the game (S.revj). */
export type Judged = { mark: Mark; mi: number; [k: string]: any };

export function reviewGame(judged: Judged[] | null | undefined) {
  judged = judged || [];
  if (judged.length < 2) return null;
  const counts: Record<Mark, number> = { brilliant: 0, great: 0, good: 0, inaccuracy: 0, mistake: 0, blunder: 0 };
  for (const j of judged) counts[j.mark]++;
  const accuracy = Math.round((judged.filter((j) => RANK[j.mark] >= RANK.good).length / judged.length) * 100);
  // the moments worth showing: every blunder and brilliant move, then mistakes and great moves, in game order
  const key = judged.filter((j) => j.mark !== 'good' && j.mark !== 'inaccuracy')
    .sort((a, b) => Math.abs(RANK[b.mark] - 2.5) - Math.abs(RANK[a.mark] - 2.5) || a.mi - b.mi).slice(0, 8)
    .sort((a, b) => a.mi - b.mi);
  const best = judged.filter((j) => RANK[j.mark] >= RANK.great).length, worst = judged.filter((j) => RANK[j.mark] <= RANK.mistake).length;
  const verdict = accuracy >= 85 ? 'You played this company like an experienced founder.' : accuracy >= 70 ? 'Mostly sound decisions, with a few costly slips.' : accuracy >= 50 ? 'A mix of strong calls and expensive mistakes.' : 'Many decisions cost more than the alternatives you had.';
  return { accuracy, counts, key, verdict, judged: judged.length, best, worst, note: 'Judged on what each option did at the time to cash, customers, the team and buzz, and on the timing of hires, raises and spending. Effects that only show years later are not counted.' };
}
