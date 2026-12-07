// Plain-language reasons for what the brain sees. Kept apart from the numbers so wording can change freely.
import type { Features } from './features.ts';

const r = Math.round;
/** Why a signal fired, in the founder's words. `rivalName` is the rival company's name, if any. */
export function why(id: string, f: Features, rivalName?: string): string {
  switch (id) {
    case 'cash_low': return `only about ${Math.max(0, r(f.runway))} months of cash left`;
    case 'cash_trend': return `at this trend, cash runs out in about ${r(f.trend)} months`;
    case 'support': return `support covers ${r(f.supCov * 100)}% of customers`;
    case 'capacity': return `the product is at ${r(f.full * 100)}% of capacity`;
    case 'security': return 'nobody looks after security yet';
    case 'rules': return `${f.due} filing${f.due === 1 ? ' is' : 's are'} overdue`;
    case 'rival': return `${rivalName || 'a rival'} is getting stronger`;
    case 'ops': return `operations health is ${r(f.ops)}`;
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
