/*
 * How the founder's story starts. It sets the savings they bring and how rested they are; the story text uses it.
 * Savings are typical for each case: a mid-level tech salary saved for a few years, severance, family help.
 */
export type OriginId = 'student' | 'quit' | 'laidoff' | 'family' | 'returnee';

export const ORIGINS: Record<OriginId, { id: OriginId; name: string; story: string; cash: number; energy: number }> = {
  student: { id: 'student', name: 'Student founder', story: 'Final year, placement season, and a side project people actually use.', cash: 400000, energy: 90 },
  quit: { id: 'quit', name: 'Quit a good job', story: 'A promotion on the table, and you walked away from it.', cash: 1800000, energy: 80 },
  laidoff: { id: 'laidoff', name: 'Laid off', story: 'Six years at a big company, then a fifteen-minute call. Severance in the bank.', cash: 1200000, energy: 65 },
  family: { id: 'family', name: 'Family business', story: 'Your family expects you to take over. You want to build your own.', cash: 3000000, energy: 75 },
  returnee: { id: 'returnee', name: 'Coming home', story: 'Years working abroad, savings in a stronger currency, and an idea for home.', cash: 2500000, energy: 80 },
};
export const ORIGIN_IDS = Object.keys(ORIGINS) as OriginId[];

export const CITIES = ['Bengaluru', 'Mumbai', 'Delhi NCR', 'Hyderabad', 'Pune', 'Chennai'] as const;
