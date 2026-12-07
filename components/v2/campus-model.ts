// What the campus shows, derived from the real company. Shared by the 3D view and the drawing.
import type { View } from '@/lib/engine2/game/view';

/** The buildings you can tap in the town. */
export type TownSpot = 'office' | 'ads' | 'servers' | 'bank' | 'rival';

export type CampusModel = {
  name: string; home: boolean; floors: number; people: number; lit: number; servers: number; hot: boolean;
  rival: number; rivalName: string; crowd: number; mood: number; caption: string;
  /** Marketing spend as a 0–1 level for the billboard. */
  ads: number;
  /** The bank is busy: raising, or offers waiting. */
  bank: boolean;
  /** Game month and last month's revenue, so a new month can play out in the town. */
  mi: number; rev: number;
};

const RIVALS: Record<string, string> = { saas: 'Ledgerly', fintech: 'PaySetu', market: 'FixKaro', d2c: 'Glowtribe', edtech: 'Padhai.ai', health: 'DocNow' };

export function campusModel(v: View): CampusModel {
  const s = v.state, n = v.numbers, people = n.headcount + 1 + (s.cofounder ? 1 : 0);
  const home = people <= 3;
  const floors = home ? 0 : Math.min(8, 1 + Math.floor(people / 6));
  const servers = s.launched ? Math.min(10, 1 + Math.floor(Math.log10(1 + s.market.users) * 1.6)) : 0;
  const hot = n.load > 0.85;
  const crowd = s.launched ? Math.min(24, Math.round(Math.log10(1 + s.market.users) * 5)) : 0;
  const lit = Math.max(0.15, Math.min(1, s.team.morale / 100));
  const rival = s.launched ? Math.max(0.1, Math.min(1, s.market.rival * 1.4)) : 0;
  const caption = home
    ? `${s.founder.co} still runs from home: ${people === 1 ? 'just you' : `${people} people`} around a dining table.`
    : `${s.founder.co}: ${people} people on ${floors} floor${floors > 1 ? 's' : ''}${hot ? ', servers running hot' : ''}${rival > 0.5 ? `, and ${RIVALS[s.sector]} growing across the street` : ''}.`;
  const ads = s.market.marketing > 0 ? Math.min(1, Math.log10(1 + s.market.marketing / 5000) / 2.3) : 0;
  const bank = !!(v.funding.raising || v.funding.offers.length || v.funding.acq);
  const rev = s.books.length ? s.books[s.books.length - 1].revenue : 0;
  return { name: s.founder.co, home, floors, people, lit, servers, hot, rival, rivalName: RIVALS[s.sector], crowd, mood: s.team.morale / 100, caption, ads, bank, mi: s.mi, rev };
}
