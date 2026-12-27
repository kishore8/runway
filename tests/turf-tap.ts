// A test about something else still has to get past a showdown: the city is fought over from the month the campus opens.
// This gives the district up, then closes the result, which spends nothing and moves the company the least.
import * as E from '../lib/engine/core.ts';
export function turfTap(s: any) {
  E.bindView(s);
  const v = (E as any).turfView();
  return v?.vote ? { type: 'turf', id: 'share' } : { type: 'turf', id: v?.battle?.over ? 'done' : 'yield' };
}
