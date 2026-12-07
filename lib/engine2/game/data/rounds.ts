// Funding rounds in India, 2025–26 (rupees). Bars are what investors usually want to see; the game
// treats them as soft: you can raise below the bar, with lower odds and a lower price.
export type RoundId = 'angel' | 'seed' | 'a' | 'b' | 'c';
export type Round = { id: RoundId; name: string; arr: number; growth: number; size: [number, number]; mult: number; minPost: number; dil: [number, number]; investors: string[] };

export const ROUNDS: Round[] = [
  // angels back the founder and a working product; little revenue needed
  { id: 'angel', name: 'Angel round', arr: 0, growth: 0, size: [2_500_000, 10_000_000], mult: 0, minPost: 30_000_000, dil: [0.08, 0.15], investors: ['a former founder you met at a meetup', 'two angels from an angel network', 'a senior engineer turned angel'] },
  // seed: about ₹50 lakh–1 crore ARR, growing fast
  { id: 'seed', name: 'Seed round', arr: 6_000_000, growth: 0.08, size: [30_000_000, 100_000_000], mult: 22, minPost: 150_000_000, dil: [0.12, 0.22], investors: ['a seed fund in Bengaluru', 'a seed fund in Mumbai', 'a global accelerator'] },
  // Series A: ₹8–15 crore ARR (about $1–2M), doubling yearly
  { id: 'a', name: 'Series A', arr: 100_000_000, growth: 0.06, size: [250_000_000, 700_000_000], mult: 14, minPost: 1_000_000_000, dil: [0.15, 0.25], investors: ['a top Indian venture fund', 'a US fund with an India team', 'a growth-minded early fund'] },
  { id: 'b', name: 'Series B', arr: 400_000_000, growth: 0.05, size: [800_000_000, 2_000_000_000], mult: 11, minPost: 4_000_000_000, dil: [0.12, 0.2], investors: ['a crossover fund', 'a Singapore growth fund', 'a large Indian fund'] },
  { id: 'c', name: 'Series C', arr: 1_200_000_000, growth: 0.04, size: [2_500_000_000, 6_000_000_000], mult: 8, minPost: 12_000_000_000, dil: [0.1, 0.16], investors: ['a sovereign fund', 'a late-stage global fund', 'a strategic investor'] },
];

/** The funding climate. It changes every year or two and moves every price and every yes. */
export const CLIMATES = {
  boom: { name: 'Boom', yes: 1.35, price: 1.4 },
  normal: { name: 'Normal', yes: 1, price: 1 },
  winter: { name: 'Funding winter', yes: 0.55, price: 0.65 },
} as const;
export type ClimateId = keyof typeof CLIMATES;

/** IPO: Indian mainboard listing needs scale and a record of profit. */
export const IPO = { arr: 3_000_000_000, profitMonths: 6, mult: 9 };
/** Acquirers start calling once you matter: */
export const ACQ = { arr: 20_000_000, mult: [2.5, 7] as [number, number] };
