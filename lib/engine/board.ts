/*
 * The board: when it calls the founder in, and when the accountant speaks up.
 *
 * Calling the founder in. The board meets every quarter. It used to stop the game whenever the quarter was
 * bad, so a company stuck in the same trouble got the same meeting about nine times a run and the founder
 * learned to stop reading it. Now it stops the game when something has changed: a new kind of trouble,
 * a broken promise, the same trouble grown clearly worse, or enough time gone by that it is fair to ask again.
 * Otherwise the minutes go in the log, as they already did for a good quarter.
 *
 * The accountant. Bankruptcies came late, around month 50 to 70, after a slow slide nobody named. The last six
 * months of profit and loss, run forward, say when the cash ends. If that is within a year, from the third year on, the
 * founder is told once, with the date, and told again only if the date has moved closer a year later. The founder is
 * told only while the company is losing money and there is at least a month left: half the simulated companies used to
 * get "losing about ₹0 a month" or "empty in about 0 months", and after a "0 months" the accountant never wrote again.
 *
 * Pure rules: no game state, no random numbers.
 */
export type Reason = '' | 'bills' | 'promise' | 'cash' | 'stall';
export type Quarter = {
  mi: number;
  /** revenue growth over the quarter, as a fraction */
  growth: number;
  /** months of cash at the current burn; 99 when not burning */
  runway: number;
  /** overdue salaries or bills */
  overdue: boolean;
  /** last quarter's promise to the board was not kept */
  brokePromise: boolean;
};
export type Last = { why: Reason; quietStalls?: number; mi: number; growth: number; runway: number } | null | undefined;

/** How often the same trouble may be raised again when nothing about it has changed, in months. */
export const AGAIN: Record<Exclude<Reason, ''>, number> = { bills: 6, promise: 0, cash: 6, stall: 9 };

/** What, if anything, is wrong this quarter. One reason, the most pressing. */
export const reason = (q: Quarter): Reason => (q.overdue ? 'bills' : q.brokePromise ? 'promise' : q.runway < 4 ? 'cash' : q.growth < 0.03 ? 'stall' : '');

/** Whether this quarter's meeting stops the game. */
export function convene(q: Quarter, last: Last): boolean {
  const why = reason(q);
  if (!why) return false;
  if (why === 'promise' || !last || last.why !== why) return true;
  const delay = why === 'stall' ? [9, 15, 18][last.quietStalls ?? 0] ?? AGAIN.stall : AGAIN[why];
  if (q.mi - last.mi >= delay) return true;
  // the same trouble, clearly worse than when it was last discussed
  if (why === 'cash') return q.runway <= last.runway - 1;
  if (why === 'stall') return q.growth <= last.growth - 0.05;
  return false;
}

/**
 * Months until the cash runs out if the last six months carry on as they have, including their drift.
 * nets are monthly profit (positive) or loss (negative), oldest first. Returns null when the cash lasts
 * beyond the horizon or there is too little history to say.
 */
export function monthsToZero(cash: number, nets: number[], horizon = 36): number | null {
  const n = nets.slice(-6);
  if (n.length < 4) return null;
  if (cash <= 0) return 0;
  const half = Math.floor(n.length / 2), avg = (a: number[]) => a.reduce((s, v) => s + v, 0) / a.length;
  const early = avg(n.slice(0, half)), late = avg(n.slice(-half));
  // drift per month between the two halves, never assumed to improve faster than it has
  const drift = (late - early) / (n.length - half);
  let c = cash, net = late;
  for (let k = 1; k <= horizon; k++) { net += drift; c += net; if (c <= 0) return k; }
  return null;
}

/* Twelve months, not eighteen: most funded companies sit at eighteen months of cash by design, and a warning nearly everyone gets is not a warning. */
export const WARN_WITHIN = 12, WARN_FROM = 24, WARN_AGAIN = 12;
export const DRIFT_WORTH_SAYING = 0.05;
export type Outlook = { months: number; loss: number; drift: number };
/** Whether the accountant speaks up this month, and what they have to say. */
export function outlook(x: { mi: number; cash: number; nets: number[]; lastAt?: number | null; lastMonths?: number | null }): Outlook | null {
  if (x.mi < WARN_FROM) return null;
  const m = monthsToZero(x.cash, x.nets);
  if (m == null || m > WARN_WITHIN) return null;
  const n = x.nets.slice(-6), half = Math.floor(n.length / 2), avg = (a: number[]) => a.reduce((s, v) => s + v, 0) / a.length;
  const late = avg(n.slice(-half)), early = avg(n.slice(0, half)), loss = Math.round(-late);
  /* The message says "losing about X a month, empty in about N months", so it is sent only when both are true.
     No loss in the recent months: a profit that dipped, or one very good month earlier, is not money running out.
     No month left: the cash is already gone and there is no date to give; unpaid bills and payroll speak for that.
     Neither counts as having spoken, so the real warning can still come. */
  if (loss <= 0 || m < 1) return null;
  /* a save that was told "0 months" before this rule was never given a date, so it does not hold the next warning back */
  const spoke = x.lastAt != null && x.lastMonths !== 0;
  if (spoke && (x.mi - x.lastAt! < WARN_AGAIN || (x.lastMonths != null && m >= x.lastMonths))) return null;
  /* a change of under a twentieth of the loss each month is noise, not a trend worth a sentence ("growing by about ₹479 each month") */
  const drift = Math.round((early - late) / (n.length - half));
  return { months: m, loss, drift: Math.abs(drift) < loss * DRIFT_WORTH_SAYING ? 0 : drift };
}

// Record only meetings the player actually saw. A fresh slide deserves fresh attention.
export function meeting(q: Quarter, last: Last): Last {
  const why = reason(q);
  const repeated = why === 'stall' && last?.why === why && q.growth > last.growth - .05;
  return {why, mi:q.mi, growth:q.growth, runway:q.runway,
    quietStalls: repeated ? Math.min(2, (last.quietStalls ?? 0) + 1) : 0};
}
