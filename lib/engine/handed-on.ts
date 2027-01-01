/*
 * What is said when a founder steps down and hands the company over.
 *
 * Stepping down is not closing. The company goes on without its founder, and what is said about it follows what was
 * handed over: a year of profit, a year of losses, or too short a record to tell. Words only: whether a handover is
 * a win is decided in core.ts (`handover`), and nothing here changes it.
 */
export type Handed = {
  /** months of accounts looked at, twelve at most */
  months: number;
  /** how many of them made a profit */
  profitable: number;
  /** how many of the last three did */
  recent: number;
  /** the year's profit as a share of revenue; null with no revenue */
  margin: number | null;
  /** months of cash left at the year's losses; null when the year did not lose money */
  runway: number | null;
  /** months since the company was founded */
  age: number;
};
type Month = { rev?: number; net?: number; oneoff?: number };

/** The record as it stood on the day, kept on the save: the long history is cut back later. */
export function handedOver(
  s: { mi?: number; cash?: number },
  r: { months: number; profitable: number; recent: number; margin: number | null },
  months: readonly Month[],
): Handed {
  const year = months.slice(-12),
    profit = year.reduce((n, m) => n + (m.net || 0) - (m.oneoff || 0), 0);
  return {
    months: r.months,
    profitable: r.profitable,
    recent: r.recent,
    margin: r.margin,
    runway: profit < 0 ? Math.max(0, Math.floor((s.cash || 0) / (-profit / year.length))) : null,
    age: s.mi || 0,
  };
}

export const inProfit = (h: Handed) => h.margin != null && h.margin > 0 && h.profitable * 2 >= h.months;
const n = (x: number, one: string) => `${x} ${one}${x === 1 ? '' : 's'}`;
/* rounded as the finance pages round it, but 11.8% is never written as the 12% it missed */
const pct = (m: number | null) => {
  const x = (m || 0) * 100;
  return `${x < 12 && Math.round(x) >= 12 ? Math.min(11.9, Math.round(x * 10) / 10) : Math.round(x)}%`;
};
const madeMoney = (h: Handed) =>
  h.months === h.profitable
    ? `a profit in every one of its last ${n(h.months, 'month')}`
    : `a profit in ${h.profitable} of its last ${n(h.months, 'month')}`;

/** The first line of the epilogue. `h` is missing on companies handed over before this was kept. */
export function handoverLine(name: string, co: string, h?: Handed): string {
  if (!h || h.months < 3) return `${name} hands over the keys. ${co} opens the next morning without its founder.`;
  if (inProfit(h))
    return `${name} hands over the keys. ${co} made ${madeMoney(h)}, and it opens the next morning under a new chief executive.`;
  return `${name} hands over the keys. ${co} is still losing money${
    h.runway == null || h.runway > 36
      ? ', and turning that around is now somebody else’s job.'
      : h.runway < 1
        ? ', with less than a month of cash left. The new chief executive starts with that.'
        : `, with about ${n(h.runway, 'month')} of cash left. The new chief executive starts with that.`
  }`;
}

/** The grade for a handover that fell short on its record: which part of it fell short, in the company's own figures. */
export function shortHandover(h?: Handed): { g: 'C'; n: string; d: string } {
  if (!h) return { g: 'C', n: 'Stepped down early', d: 'You handed over before the company could stand on its own record.' };
  if (h.age < 60)
    return {
      g: 'C',
      n: 'Stepped down early',
      d: `You handed over after ${h.age < 12 ? n(h.age, 'month') : n(Math.floor(h.age / 12), 'year')}. A company is judged built to last from its fifth year.`,
    };
  if (!inProfit(h))
    return {
      g: 'C',
      n: 'Handed over at a loss',
      d: `The company made ${madeMoney(h)}, and the year did not pay for itself. Your successor has that to fix.`,
    };
  const short =
    h.margin! < 0.12
      ? `kept ${pct(h.margin)} of its revenue as profit. Built to last asks for 12%.`
      : h.profitable < 9
        ? 'kept a good share of its revenue. Built to last asks for nine profitable months in twelve.'
        : h.recent < 2
          ? 'then slipped: built to last asks for two profitable months in the last three.'
          : 'had less than a full year of accounts to show for it.';
  return { g: 'C', n: 'A profitable handover', d: `The company made ${madeMoney(h)}, and ${short}` };
}
