/*
 * Small change.
 *
 * A recruiter's fee or one hire for an empty desk is the same number of rupees whatever the size of the company. Measured on
 * 24 December 2026: from year six on, one bill in seven put to the founder was under a thousandth of a month's revenue, and
 * most of those were these two questions. Nobody running a company that size is asked whether to spend a lakh on a recruiter.
 *
 * The bills are not made bigger to look important: a recruiter does not charge more because you have grown. Instead, when
 * one of these two matters has exactly one answer that costs money, and that money is small change, the team pays it and
 * tells you. It still comes to you when cash is what matters most, when the bill is not small against the cash you have,
 * and when there is more than one way to spend.
 *
 * Pure: systems/mind.ts decides when it applies and writes the note.
 */
/** Under this share of a month's revenue a bill is small change, as long as it is also under PURSE of free cash. */
export const PETTY = 0.001, PURSE = 0.005;
/** The two matters the team may settle this way. */
const MATTERS = [/ has \d+ empty desks?$/, / is short of people$/];
type C = { l?: string; fx?: any; odds?: any; need?: any; sell?: any; shut?: any; pe?: any; mind?: any; rule?: any; cure?: any; stake?: any; raise?: any; buyout?: any; fight?: any; leader?: any; retire?: any; x?: any };
const bill = (c: C) => Math.max(0, -(c?.fx?.cash || 0));
/** Something only the founder can agree to, whatever it costs. */
const grave = (c: C) => !!(c.odds || c.need || c.sell || c.shut || c.pe || c.mind || c.rule || c.cure || c.stake || c.raise || c.buyout || c.fight || c.leader || c.retire || c.x || c.fx?.own < 0 || c.fx?.layoff || c.fx?.cashPct < 0);
export const isMatter = (title: any): boolean => MATTERS.some((re) => re.test(String(title || '')));
/**
 * The answer the team gives without asking, or -1.
 * month: revenue in the latest month. purse: cash free after overdue bills. tight: cash is what matters most right now.
 */
export function pick(title: any, cs: C[] | undefined, month: number, purse: number, tight: boolean): number {
  if (tight || !(month > 0) || !(purse > 0) || !cs || cs.length < 2 || !isMatter(title) || cs.some(grave)) return -1;
  const paid = cs.map((c, i) => (bill(c) > 0 ? i : -1)).filter((i) => i >= 0);
  if (paid.length !== 1) return -1;
  const b = bill(cs[paid[0]]);
  return b < month * PETTY && b <= purse * PURSE ? paid[0] : -1;
}
/** What the inbox says afterwards. */
export const note = (label: string, result: string) => `Small change for a company your size, so your team went ahead: “${label}”. ${result}`.trim();
