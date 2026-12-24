/*
 * What the pitch deck leads with.
 *
 * It used to be the same three lines in every raise: traction, market, team. Now each line is written from the company
 * as it stands: the best true thing it can say about its numbers, its market and its people. How strong that story
 * really is moves every investor a little, so the right slide changes from round to round and company to company.
 *
 * Pure: core.ts passes the facts in and applies the strength.
 */
export type LeadId = 'traction' | 'market' | 'team';
export type LeadFacts = {
  co: string; sector: string; users: string;
  growth: number; profit: number; churn: number; months: number; peopleStay: string;
  tail: number; rival: { n: string; str: number } | null; cities: number;
  heads: number; cof: string; word: number; morale: number; origin: string;
  /** how many investors at this stage care most about each story */
  care: Record<LeadId, number>;
  money: (n: number) => string;
};
export type Lead = { id: LeadId; l: string; d: string; pro: string; con: string; /** -10..10: what the story itself is worth with every investor */ s: number };

const pct = (x: number) => `${Math.round(x * 100)}%`;
const cl = (v: number) => Math.max(-10, Math.min(10, Math.round(v)));

export function leads(f: LeadFacts): Lead[] {
  const care = (id: LeadId) => (f.care[id] ? `${f.care[id]} investor${f.care[id] === 1 ? '' : 's'} at this stage care${f.care[id] === 1 ? 's' : ''} most about this` : 'it is true, and easy to check');
  const traction: Omit<Lead, 'id' | 'pro'> =
    f.growth >= 0.08
      ? { l: 'Open with the growth chart', d: `Sales grew ${pct(f.growth)} last month.`, con: 'they will ask whether it lasts', s: cl(f.growth * 60) }
      : f.profit > 0
        ? { l: 'Open with the profit', d: `${f.co} kept ${f.money(f.profit)} last month. Few companies at this stage can say that.`, con: 'they will ask why you need their money', s: 5 }
        : f.churn > 0 && f.churn < 0.045
          ? { l: `Open with the ${f.users} who stay`, d: `Only ${pct(f.churn)} leave in a month.`, con: 'growth is slow, and they will notice', s: 3 }
          : { l: 'Own the flat month, then show the plan', d: `Sales moved ${pct(f.growth)} last month. Say it before they do.`, con: 'you start the meeting with your weakest number', s: -5 };
  const market: Omit<Lead, 'id' | 'pro'> =
    f.tail >= 1.05
      ? { l: `Open with why ${f.sector} is moving now`, d: 'Customers in your market are keen this year.', con: 'a rising market lifts your rivals too', s: cl((f.tail - 1) * 40 + 2) }
      : f.rival && f.rival.str < 0.35
        ? { l: `Open with how you beat ${f.rival.n}`, d: `${f.rival.n} is losing ground to you.`, con: 'they will call the founder of the rival to check', s: 4 }
        : f.cities >= 3
          ? { l: `Open with the map: ${f.cities} cities`, d: 'It works in more than one place.', con: 'more cities also means more ways to lose money', s: 3 }
          : f.tail <= 0.88
            ? { l: `Open with why ${f.sector} comes back`, d: 'Customers are hard to win this year, and everyone in the room knows it.', con: 'you ask them to believe in next year', s: -5 }
            : { l: `Open with how many ${f.users} nobody serves yet`, d: `The part of ${f.sector} that is still empty.`, con: 'a big market is a hope, not a result', s: 0 };
  const team: Omit<Lead, 'id' | 'pro'> =
    f.word < 0.35
      ? { l: 'Open with the team, promises and all', d: 'Some of them remember a promise you did not keep.', con: 'investors call your people before they sign', s: -6 }
      : f.morale < 45
        ? { l: 'Open with the team that carried it here', d: 'They are tired, and it shows in the room.', con: 'they will ask who leaves first', s: -4 }
        : f.cof
          ? { l: `Open with you and ${f.cof}`, d: 'Two founders who still agree on who decides.', con: 'they will ask what happens if one of you goes', s: f.word >= 0.65 ? 6 : 3 }
          : f.heads >= 20
            ? { l: `Open with the ${f.heads} people behind it`, d: 'A team this size does not follow just anyone.', con: 'every one of them is a salary they will count', s: f.word >= 0.65 ? 5 : 2 }
            : { l: 'Open with why it had to be you', d: f.origin, con: 'one founder is one point of failure', s: 1 };
  return ([['traction', traction], ['market', market], ['team', team]] as const).map(([id, x]) => ({ id, ...x, pro: care(id) }));
}
