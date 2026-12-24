/*
 * Money from outside: funding rounds, investors, government grants and the IPO.
 * Investors and firms are invented; the schemes are real Indian programmes with rounded, approximate amounts.
 */
import type { SectorId } from './sectors.ts';
import type { FilingId } from './filings.ts';
import type { Tag } from '../state.ts';

export type StageId = 'preseed' | 'seed' | 'a' | 'b' | 'c' | 'preipo';
export type RoundStage = {
  id: StageId; name: string;
  /** Revenue a month investors expect at this stage (rupees). Deep-tech companies may show product progress instead. */
  revenue: number;
  /** Product score that stands in for revenue in deep-tech sectors, before customers can exist. */
  product: number;
  /** Lowest post-money valuation for a company that just clears the bar (rupees). */
  floor: number;
  /** Multiple of yearly revenue investors pay at this stage. */
  multiple: number;
};
export const ROUNDS: RoundStage[] = [
  { id: 'preseed', name: 'Pre-seed', revenue: 0, product: 20, floor: 1.2e8, multiple: 10 }, // ₹1-3 crore at ₹10-15 crore post
  { id: 'seed', name: 'Seed', revenue: 5e5, product: 45, floor: 4e8, multiple: 10 }, // ₹5-15 crore at ₹30-60 crore
  { id: 'a', name: 'Series A', revenue: 5e6, product: 65, floor: 2e9, multiple: 8 }, // ₹40-120 crore at ₹200-500 crore
  { id: 'b', name: 'Series B', revenue: 3e7, product: 75, floor: 6e9, multiple: 7 },
  { id: 'c', name: 'Series C', revenue: 1e8, product: 82, floor: 1.5e10, multiple: 6 },
  { id: 'preipo', name: 'Pre-IPO', revenue: 1.5e8, product: 85, floor: 3e10, multiple: 6 },
];
/** Businesses whose first years are spent building before anyone can buy. */
export const DEEPTECH: SectorId[] = ['defence', 'space', 'ai', 'chip'];

export type Investor = {
  id: string; name: string; firm: string;
  stages: StageId[];
  sectors?: SectorId[]; // their focus; none means they back anything
  likes: Tag[]; dislikes: Tag[];
  note: string; // what they are known for, shown before you pitch
};
export const INVESTORS: Investor[] = [
  { id: 'meera', name: 'Meera Kulkarni', firm: 'angel, sold her logistics startup in 2021', stages: ['preseed'], likes: ['customer', 'honest'], dislikes: ['shortcut'], note: 'Writes small cheques fast and asks about your first ten customers.' },
  { id: 'arjun', name: 'Arjun Mehta', firm: 'angel, early engineer at a payments unicorn', stages: ['preseed', 'seed'], sectors: ['upi', 'saas', 'lend', 'ai', 'chip'], likes: ['careful', 'frugal'], dislikes: ['risk'], note: 'Technical. Will read your code before he reads your deck.' },
  { id: 'nandi', name: 'Nandi Hills Angels', firm: 'angel network, Bengaluru', stages: ['preseed', 'seed'], likes: ['frugal', 'fair'], dislikes: ['shortcut', 'hard'], note: 'Forty members, a monthly pitch night, slow but loyal.' },
  { id: 'banyan', name: 'Priya Raman', firm: 'Banyan Seed Partners', stages: ['seed'], likes: ['customer', 'growth'], dislikes: ['shortcut'], note: 'Leads seed rounds in consumer brands and wants a growth chart that bends up.' },
  { id: 'kaveri', name: 'Rahul Shenoy', firm: 'Kaveri Capital', stages: ['seed', 'a'], sectors: ['saas', 'upi', 'lend', 'edtech', 'ai'], likes: ['careful', 'honest'], dislikes: ['risk'], note: 'B2B and fintech. Asks for monthly numbers and checks them.' },
  { id: 'trishul', name: 'Col. (retd.) Vikram Sethi', firm: 'Trishul Ventures', stages: ['preseed', 'seed', 'a'], sectors: ['defence', 'space', 'chip'], likes: ['careful', 'honest'], dislikes: ['shortcut'], note: 'Defence and space only. Knows how procurement really works.' },
  { id: 'deccan', name: 'Ananya Iyer', firm: 'Deccan Growth', stages: ['a', 'b'], likes: ['growth', 'customer'], dislikes: ['careful'], note: 'Wants a big market and speed. Gets impatient with cautious founders.' },
  { id: 'sahyadri', name: 'Farhan Qureshi', firm: 'Sahyadri Partners', stages: ['a', 'b'], sectors: ['qcom', 'coffee', 'kitchen', 'skin', 'diag', 'agri'], likes: ['frugal', 'customer'], dislikes: ['risk'], note: 'Consumer and supply chains. Cares about unit economics more than growth.' },
  { id: 'frontier', name: 'Neha Bhatt', firm: 'Frontier Deeptech Fund', stages: ['seed', 'a', 'b'], sectors: ['ai', 'space', 'defence', 'chip', 'ev'], likes: ['careful', 'risk'], dislikes: ['shortcut'], note: 'Patient money for hard technology. Ten-year horizon.' },
  { id: 'monsoon', name: 'David Chen', firm: 'Monsoon Global (Singapore)', stages: ['b', 'c'], likes: ['growth'], dislikes: ['frugal'], note: 'A large foreign fund. Big cheques, board seats, pressure to grow.' },
  { id: 'indus', name: 'Sanjay Nair', firm: 'Tungabhadra Strategic (corporate VC)', stages: ['b', 'c', 'preipo'], sectors: ['ev', 'defence', 'chip', 'space', 'agri', 'diag'], likes: ['careful', 'fair'], dislikes: ['shortcut', 'hard'], note: 'The venture arm of a large Indian group. Slow, strategic, may want to buy you one day.' },
  { id: 'arabian', name: 'Omar Haddad', firm: 'Gulf Crescent Fund', stages: ['c', 'preipo'], likes: ['growth', 'honest'], dislikes: ['risk'], note: 'Sovereign-style money for late stages and the IPO run.' },
  { id: 'mf', name: 'Kavita Desai', firm: 'Bharat Mutual Fund', stages: ['preipo'], likes: ['careful', 'honest', 'fair'], dislikes: ['shortcut', 'risk'], note: 'Invests before listing. Reads every line of the books.' },
];

export type Grant = {
  id: string; name: string; what: string;
  amount: number; // rupees, or 0 when the grant gives something else
  computeCut?: number; // IndiaAI: cheaper GPUs, a change to the compute partner's cut
  sectors?: SectorId[]; cities?: string[];
  needs: FilingId[];
  minProduct: number; // how far along the product must be
  hours: number; weeks: number; // to apply, and until the decision
};
export const GRANTS: Grant[] = [
  { id: 'sisfs', name: 'Startup India Seed Fund', what: 'Up to ₹20 lakh grant through an incubator for a proof of concept.', amount: 2e6, needs: ['inc', 'dpiit'], minProduct: 15, hours: 10, weeks: 12 },
  { id: 'elevate', name: 'Karnataka Elevate', what: 'The state\'s grant for early startups, up to ₹50 lakh.', amount: 5e6, cities: ['Bengaluru'], needs: ['inc', 'dpiit'], minProduct: 25, hours: 12, weeks: 16 },
  { id: 'idex', name: 'iDEX challenge (defence)', what: 'Ministry of Defence grant of up to ₹1.5 crore to build a prototype the forces asked for.', amount: 1.5e7, sectors: ['defence'], needs: ['inc', 'dpiit'], minProduct: 20, hours: 20, weeks: 20 },
  { id: 'inspace', name: 'IN-SPACe seed support', what: 'Government support for space startups, about ₹2 crore towards a first mission.', amount: 2e7, sectors: ['space'], needs: ['inc', 'dpiit', 'inspace'], minProduct: 30, hours: 20, weeks: 24 },
  { id: 'indiaai', name: 'IndiaAI compute subsidy', what: 'Subsidised GPUs for Indian foundation models: your compute costs fall sharply.', amount: 0, computeCut: -0.08, sectors: ['ai'], needs: ['inc', 'dpiit'], minProduct: 30, hours: 16, weeks: 16 },
  { id: 'dli', name: 'Design Linked Incentive', what: 'India Semiconductor Mission pays about half your design costs, up to ₹5 crore here.', amount: 5e7, sectors: ['chip'], needs: ['inc', 'dpiit'], minProduct: 30, hours: 20, weeks: 20 },
  { id: 'birac', name: 'BIRAC BIG grant', what: 'Up to ₹50 lakh for new health and biotech products.', amount: 5e6, sectors: ['diag'], needs: ['inc', 'dpiit'], minProduct: 20, hours: 14, weeks: 18 },
];

/** Listing on NSE/BSE main board, simplified. */
export const IPO = {
  revenueMonth: 1.7e8, // about ₹200 crore a year of revenue
  team: 60, // people on the payroll
  minWeeks: 156, // three years of audited accounts
  weeks: 30, // DRHP, SEBI observations, roadshow
  cost: 8e7, // bankers, lawyers, auditors and listing fees
  hours: 20,
};
