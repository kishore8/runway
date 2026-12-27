/*
 * The last way back: reads the company, asks once, and applies the answer. The rules and words are in ../second-chance.ts.
 */
import { S } from '../state.ts';
import * as Way from '../second-chance.ts';
import { log, money, payroll } from '../core.ts';

const ask = (e: any) => void (S.endQ = S.endQ || []).push(e);
const closest = () => (S.flags?.priya === 'cofounder' ? 'Your co-founder' : 'Your oldest colleague');

/** Six months at rock bottom. True when the founder is asked, false when that chance is already used up. */
export function teamChance(): boolean {
  const c = (S.chance = S.chance || {}),
    mi = S.mi || 0;
  if (c.team != null && mi - c.team < Way.TEAM_AGAIN) return false;
  c.team = mi;
  ask(Way.teamCard({ who: closest(), month: payroll(), cash: Math.max(0, S.cash || 0), board: (S.goal || 0) > 0, money }));
  return true;
}
/** The first weak quarter of a founder the board can remove. */
export function boardChance(): void {
  const c = (S.chance = S.chance || {}),
    q = S.qn || 0;
  if (c.board != null && q - c.board < Way.BOARD_AGAIN) return;
  c.board = q;
  ask(Way.boardCard({ who: S.flags?.meera === 'investor' ? 'Meera' : 'the chair', fall: Math.round((1 - S.px / Math.max(1, S.ipoPx)) * 100), cash: Math.max(0, S.cash || 0), money }));
}
/** What an answer to the board changes. `marketValue` is worked out again by the caller's rule. */
export function chanceTaken(b: Way.Back | undefined, marketValue: () => number): void {
  if (!b || !S.listed) return;
  if (b.px) {
    S.px = Math.max(1, Math.round(S.px * (1 + b.px / 100) * 100) / 100);
    S.pxHist?.push(S.px);
    S.mcap = marketValue();
    log(`Shares up ${b.px}% after the board meeting.`, 'good');
  }
  if (b.seat) S.boardSeats = (S.boardSeats || 0) + b.seat;
  if (b.wait) S.weak = -b.wait;
}
