// Keep estimates on the same side of the three- and six-month warning thresholds.
export function runwayLabel(months: number, short = false) {
  const m = Math.max(0, Math.floor(months * 10) / 10);
  if (months > 0 && m === 0) return short ? '<0.1 mo' : 'under 0.1 months';
  const n = m >= 99 ? '99+' : String(m);
  return n + (short ? ' mo' : m === 1 ? ' month' : ' months');
}
/** Earning more than it spends, with less than a month of costs in the bank. It used to read "Under 1 month", in red: a company
    that had just reached profit looked as if it was about to close. */
export const THIN_LABEL = 'Profitable, cash is thin';
export const THIN_SHORT = 'In profit';
