// Things that happen to a company. Pure data: when it can happen, what it says, and what each choice does.
// `kind` is what the brain weighs (money, support, outage, security, reg, rival, people, media).
// `hb` nudges the founder's habits (0 = low side, 1 = high side) so the game learns how you play.
import type { GameState, Choice } from '../state.ts';
import { sectorOf, runway, supportCover, load, growth } from '../econ.ts';

export type EventDef = {
  id: string; kind: string;
  when?: (s: GameState) => boolean;
  title: string | ((s: GameState) => string);
  text: string | ((s: GameState) => string);
  choices: (s: GameState) => Choice[];
};

const k = (n: number) => Math.round(n);
const pct = (s: GameState, x: number) => k(s.market.users * x);

export const EVENTS: EventDef[] = [
  { id: 'big_client', kind: 'money', when: (s) => s.launched && s.market.users > 50,
    title: 'A big customer wants a custom version',
    text: (s) => `They would pay well, but your engineers would spend two months building only for them instead of for your other ${sectorOf(s).units}.`,
    choices: (s) => [
      { label: 'Take the money', fx: { cash: k(sectorOf(s).price * 40 * s.market.priceX), quality: -6 }, hb: { craft: 0, gamble: 0.6 } },
      { label: 'Say no and keep building for everyone', fx: { quality: 3 }, hb: { craft: 1 } },
    ] },
  { id: 'outage', kind: 'outage', when: (s) => s.launched && load(s) > 0.7,
    title: 'The product went down for six hours',
    text: 'Too many customers for too few engineers. Support is flooded and people are posting screenshots.',
    choices: (s) => [
      { label: 'Apologise publicly and give everyone a free week', fx: { cash: -k(s.market.users * sectorOf(s).price * 0.25), churn: 0.01, hype: 2 }, hb: { reply: 1, care: 0.8 } },
      { label: 'Fix it quietly and move on', fx: { churn: 0.04, hype: -6 }, hb: { reply: 0 } },
    ] },
  { id: 'support_flood', kind: 'support', when: (s) => s.launched && supportCover(s) < 0.8,
    title: 'Customers are waiting days for replies',
    text: (s) => `Support can only look after ${k(supportCover(s) * 100)}% of your ${sectorOf(s).units}. The rest are starting to leave.`,
    choices: () => [
      { label: 'Everyone, including you, answers tickets this week', fx: { churn: -0.01, morale: -5, quality: -2 }, hb: { reply: 1 } },
      { label: 'Write a help page and hope it helps', fx: { churn: 0.02 }, hb: { reply: 0, automate: 0.8 } },
    ] },
  { id: 'data_leak', kind: 'security', when: (s) => s.launched && s.team.n.sec === 0 && s.market.users > 2000,
    title: 'A researcher found customer data exposed',
    text: 'They emailed you privately first. They will publish in 30 days.',
    choices: (s) => [
      { label: 'Fix it, thank them, tell customers honestly', fx: { cash: -150_000, hype: -3 }, hb: { promise: 1 } },
      { label: 'Fix it and say nothing', fx: {}, odds: 0.6, fail: { hype: -25, churn: 0.06, cash: -k(500_000 + s.market.users * 20) }, hb: { promise: 0, gamble: 1 } },
    ] },
  { id: 'gst_notice', kind: 'reg', when: (s) => s.registered && s.mi > 8,
    title: 'A GST notice for a filing your CA missed',
    text: 'Interest and a late fee. Paying is cheap now and expensive later.',
    choices: () => [
      { label: 'Pay and hire a better CA', fx: { cash: -90_000 }, hb: { buffer: 0.7 } },
      { label: 'Appeal it', fx: { cash: -30_000 }, odds: 0.5, fail: { cash: -180_000 }, hb: { gamble: 0.8 } },
    ] },
  { id: 'rival_price', kind: 'rival', when: (s) => s.launched && s.market.rival > 0.3,
    title: 'Your rival cut prices by 40%',
    text: 'They raised a big round and are buying customers. Some of yours are asking for discounts.',
    choices: () => [
      { label: 'Match their price', fx: { priceMul: 0.7 }, hb: { gamble: 0.7, market: 1 }, note: 'Your price drops by 30%.' },
      { label: 'Hold your price and talk about quality', fx: { churn: 0.03, quality: 2 }, hb: { craft: 1 } },
    ] },
  { id: 'rival_poach', kind: 'people', when: (s) => s.team.n.eng >= 2 && s.market.rival > 0.25,
    title: 'Your rival is calling your best engineer',
    text: 'They offered 50% more. She has not said yes yet.',
    choices: () => [
      { label: 'Match it', fx: { cash: -450_000, morale: 3 }, hb: { care: 1 } },
      { label: 'Let her decide', fx: {}, odds: 0.5, fail: { quality: -8, morale: -10 }, hb: { care: 0.2, gamble: 0.7 } },
    ] },
  { id: 'burnout', kind: 'people', when: (s) => s.team.morale < 50 && s.mi > 6,
    title: 'The team is exhausted',
    text: 'Weekend work has become normal. Two people asked for leave in the same week.',
    choices: () => [
      { label: 'Give everyone a paid week off', fx: { morale: 18, quality: -3 }, hb: { care: 1 } },
      { label: 'Push through to the next milestone', fx: { morale: -10, quality: 3 }, hb: { care: 0, gamble: 0.6 } },
    ] },
  { id: 'press', kind: 'media', when: (s) => s.launched && s.market.users > 200,
    title: 'A journalist wants to write about you',
    text: 'It is a friendly story. They want a number to headline it.',
    choices: (s) => [
      { label: 'Give the real number', fx: { hype: 12 }, hb: { promise: 1 } },
      { label: 'Round it up generously', fx: { hype: 22 }, odds: 0.75, fail: { hype: -20 }, hb: { promise: 0, gamble: 1 }, note: `You have ${s.market.users} ${sectorOf(s).units}.` },
    ] },
  { id: 'viral', kind: 'media', when: (s) => s.launched && s.product.quality > 50,
    title: 'A creator with a million followers loves you',
    text: 'They made a video unprompted. Traffic is spiking.',
    choices: (s) => [
      { label: 'Double marketing this month to ride it', fx: { hype: 25, cash: -k(Math.max(50_000, s.market.marketing)) }, hb: { market: 1, gamble: 0.7 } },
      { label: 'Enjoy it and keep your plan', fx: { hype: 15 }, hb: { buffer: 0.8 } },
    ] },
  { id: 'cash_scare', kind: 'money', when: (s) => s.registered && runway(s) < 5 && runway(s) < 99,
    title: (s) => `About ${Math.max(0, Math.round(runway(s)))} months of cash left`,
    text: 'Your CA put it plainly: cut costs now, or find money fast.',
    choices: () => [
      { label: 'Cut marketing to zero', fx: { marketingTo: 0 }, hb: { market: 0, buffer: 1 } },
      { label: 'Put in your own savings', fx: { cash: 300_000 }, hb: { gamble: 0.8, buffer: 0 } },
    ] },
  { id: 'growth_stall', kind: 'rival', when: (s) => s.launched && s.mi > 10 && growth(s) < 0.01,
    title: 'Growth has stalled',
    text: 'Same revenue three months running. The team is asking what the plan is.',
    choices: () => [
      { label: 'Try a new customer group', fx: { cash: -200_000, hype: 6 }, odds: 0.55, fail: { morale: -6 }, hb: { curious: 1 } },
      { label: 'Double down on what works', fx: { quality: 4 }, hb: { curious: 0, craft: 0.8 } },
    ] },
  { id: 'ai_tools', kind: 'people', when: (s) => s.team.n.support + s.team.n.ops >= 3,
    title: 'AI could answer most support tickets now',
    text: 'A vendor demo handled 70% of last month\'s tickets correctly.',
    choices: () => [
      { label: 'Roll it out and let two people go', fx: { cash: -60_000, morale: -12, drop: ['support', 2] }, hb: { automate: 1, care: 0.2 }, note: 'The AI covers what they did.' },
      { label: 'Roll it out and retrain the team for harder cases', fx: { cash: -60_000, churn: -0.01, morale: 4 }, hb: { automate: 0.8, care: 1 } },
      { label: 'Not yet', fx: {}, hb: { automate: 0 } },
    ] },
  { id: 'equipment', kind: 'money', when: (s) => s.registered && s.cash > 2_000_000,
    title: 'A bigger office is available nearby',
    text: 'Nicer space, good for hiring, three times the rent and a big deposit.',
    choices: () => [
      { label: 'Sign it', fx: { cash: -900_000, morale: 8, hype: 3 }, hb: { capex: 1, buffer: 0.3 } },
      { label: 'Stay where you are', fx: {}, hb: { capex: 0, buffer: 0.8 } },
    ] },
  { id: 'customer_ask', kind: 'support', when: (s) => s.launched,
    title: 'Customers keep asking for the same feature',
    text: 'It would take your engineers a month. It is not on your roadmap.',
    choices: () => [
      { label: 'Build it', fx: { churn: -0.01, quality: 2 }, hb: { reply: 1, curious: 0.7 } },
      { label: 'Stick to the roadmap', fx: { quality: 3 }, hb: { reply: 0.3 } },
    ] },
  { id: 'cofounder_doubt', kind: 'people', when: (s) => s.mi > 4 && !s.launched,
    title: 'Your family asks when you will get a real job',
    text: 'Savings are going down and the product is not out yet.',
    choices: () => [
      { label: 'Promise to launch within three months', fx: { morale: 5 }, hb: { promise: 0.8 } },
      { label: 'Take freelance work on the side', fx: { cash: 120_000, quality: -3 }, hb: { buffer: 1, gamble: 0 } },
    ] },
];
