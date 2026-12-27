// A price and the condition of the business answer different questions.
// Use closed months only. The caller freezes the result at sale or retirement.
import { backlog, pressure } from './service-recovery.ts';

/* It was 3 for a few days, set when share prices began to follow cash and profits (share-value.ts). The changes since then
   (districts, showdowns, one rescue a round) made it out of reach: of 60 careful founders, 30 listed and 3 were counted as
   winners. A price half as high again as on listing day, after a full year in the open and with the profit record intact, counts. */
export const SMALL_BOARD_MULTIPLE = 1.5;

type RecordAtExit = { ready: boolean; profitable: number; recent: number; marginMet: boolean };
export function exitReview(route: 'public' | 'pe', record: RecordAtExit, misses = 0) {
  const service = { misses };
  if (route === 'pe') return backlog(service) && !record.ready ? 'rescue' : '';
  if (pressure(service).bookDiscount > 0) return 'service';
  if (!record.ready) return 'earnings';
  return '';
}

export function recovery(record: RecordAtExit, misses = 0) {
  const steps: string[] = [];
  if (pressure({ misses }).bookDiscount > 0) {
    steps.push(misses >= 4 ? 'Close two months at 60+ service.' : 'Close one month at 60+ service.');
  }
  if (record.profitable < 9) steps.push(`Reach 9 profitable months in 12 (now ${record.profitable}).`);
  if (record.recent < 3) steps.push(`Finish with 3 profitable months in a row (now ${record.recent} of 3 profitable).`);
  if (!record.marginMet) steps.push('Reach a 12% annual operating margin.');
  return steps.join(' ');
}
