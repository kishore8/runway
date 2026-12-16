// Plain-language reasons for what the brain sees. Kept apart from the numbers so wording can change freely.
import type { Features } from './features.ts';

const r = Math.round;
/** Why a signal fired, in the founder's words. `rivalName` is the rival company's name, if any. */
export function why(id: string, f: Features, rivalName?: string): string {
  switch (id) {
    case 'cash_low': return r(f.runway) < 1 ? 'less than a month of cash left' : r(f.runway) < 6 ? `only about ${r(f.runway)} month${r(f.runway) === 1 ? '' : 's'} of cash left` : `about ${r(f.runway)} months of cash left, the tightest thing in the company right now`;
    case 'd_spend': return `${r(f.dSpend * f.dN)} of your last ${r(f.dN)} decisions cost money`;
    case 'd_team': return `your recent decisions cost the team ${r(-f.dTeam)} points of morale`;
    case 'd_lose': return `${r(f.dLose * f.dN)} of your last ${r(f.dN)} decisions lost customers`;
    case 'd_fire': return `you let ${r(f.dFire)} people go in the last six months`;
    case 'd_win': return `${r(f.dWin * f.dN)} of your last ${r(f.dN)} decisions won customers`;
    case 'cash_trend': return `cash fell fast over the last three months; if that repeats, it runs out in about ${r(f.trend)} months`;
    case 'support': return `support covers ${r(f.supCov * 100)}% of customers`;
    case 'capacity': return `the product is at ${r(f.full * 100)}% of capacity`;
    case 'security': return 'nobody looks after security yet';
    case 'rules': return `${f.due} filing${f.due === 1 ? ' is' : 's are'} overdue`;
    case 'rival': return `${rivalName || 'a rival'} is getting stronger`;
    case 'ops': return r(f.ops) < 40 ? `day-to-day operations are breaking down (${r(f.ops)} out of 100)` : `day-to-day operations are under strain (${r(f.ops)} out of 100)`;
    case 'morale_low': return `team morale is ${r(f.morale)}`;
    case 'stalled': return 'revenue has stopped growing';
    case 'buzz': return `buzz is high (${r(f.hype)})`;
    case 'growing': return `revenue grew ${r(f.growth * 100)}% last month`;
    case 'runway_long': return 'there is plenty of runway';
    case 'profitable': return 'the company earns more than it spends';
    case 'morale_high': return 'the team is fired up';
    default: return '';
  }
}

/** Why the brain suggests hiring (or waiting) for empty desks, in the founder's words. */
export function hireWhy(f: Features): string {
  if (f.hireRw >= 99) return 'the company is profitable, so a new salary is covered by revenue';
  if (f.hireRw >= 12) return `you would still have about ${r(f.hireRw)} months of cash after the hire`;
  if (f.hireRw >= 6) return `you would have about ${r(f.hireRw)} months of cash after the hire: fine, but keep an eye on it`;
  return r(f.hireRw) < 1 ? 'hiring now would leave less than a month of cash' : `hiring now would leave only about ${r(f.hireRw)} month${r(f.hireRw) === 1 ? '' : 's'} of cash`;
}
