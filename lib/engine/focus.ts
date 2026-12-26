/*
 * What matters most right now, and whether the founder's answers work on it.
 *
 * Playing both answers to the same card from the same moment showed that one answer moves a campus company by almost nothing
 * eight months later. So reading the company did not pay, and tapping the most gains was as good as anything.
 *
 * Now the company always has one thing that matters most: cash, the team, customer support, room to grow, being known,
 * the next showdown with the rival, or plain growth. The decision card says which. Every answer is compared with the others on its own card by what it does for
 * that one thing, and the last dozen or so add up to the founder's form. Good form makes the company grow faster and lose
 * fewer customers; poor form does the opposite. A card whose options do nothing for it counts for nothing.
 *
 * The card never says which option helps: that is what reading it is for.
 *
 * Pure. systems/mind.ts reads the company, keeps S.focus and S.form, and core.ts applies `pace` and `keep`.
 */
import { worth } from './link.ts';
import type { Focus as Wants } from './turf.ts';
const n = (v: any): number => (typeof v === 'number' && Number.isFinite(v) ? v : 0);
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

export type Focus = 'cash' | 'team' | 'service' | 'room' | 'name' | 'growth' | 'rival';
/** A showdown next month: the district, what it wants, and how much of it is yours, 0 to 100. */
export type Fight = { rival: string; at: string; wants: Wants; word: string; share: number };
export type Company = { /** months of cash; 99 when it earns more than it spends */ runway: number; /** less than a month of costs in the bank */ thin: boolean; morale: number; hype: number; /** share of customers support can handle */ support: number; /** customers against capacity */ full: number; /** only in the month before a showdown */ fight?: Fight | null };

/** How badly each thing needs work, 0 to about 1. */
export function strain(c: Company): Record<Focus, number> {
  return {
    cash: c.thin ? 0.9 : c.runway < 9 ? 0.3 + 0.7 * (1 - Math.max(0, c.runway) / 9) : 0,
    team: c.morale < 55 ? 0.25 + (0.75 * (55 - c.morale)) / 55 : 0,
    service: c.support < 0.75 ? 0.2 + 0.8 * (1 - c.support / 0.75) : 0,
    room: c.full > 0.93 ? 0.45 : 0,
    name: c.hype < 32 ? 0.15 + (0.5 * (32 - c.hype)) / 32 : 0,
    /* the month before a showdown; more so when the street is not yours yet. An empty bank still comes first */
    rival: c.fight ? 0.34 + Math.max(0, 65 - c.fight.share) / 150 : 0,
    growth: 0.14,
  };
}
/** The one that matters most. What it was last month stays unless something else is clearly worse. */
export function pick(c: Company, was?: Focus | null): Focus {
  const s = strain(c), keys = Object.keys(s) as Focus[], top = keys.reduce((a, b) => (s[b] > s[a] ? b : a));
  return was && s[was] > 0.14 && s[top] < s[was] + 0.12 ? was : top;
}
export const NAME: Record<Focus, string> = { cash: 'cash', team: 'your team', service: 'customer support', room: 'room to grow', name: 'being known', rival: 'the next showdown', growth: 'growth' };
/** One sentence for the card and the Company page. `cashFor` is the runway in words. */
export function why(k: Focus, c: Company, cashFor: string): string {
  return k === 'cash' ? (c.thin ? 'the bank holds less than one month of costs' : `you have ${cashFor} of cash left`)
    : k === 'team' ? (c.morale < 30 ? 'people are worn out' : 'people are tired')
    : k === 'service' ? `support can only look after ${Math.round(c.support * 100)}% of your customers`
    : k === 'room' ? 'you are almost full, so new customers have nowhere to go'
    : k === 'name' ? 'few people have heard of you'
    : k === 'rival' && c.fight ? `${c.fight.rival} comes for ${c.fight.at} next month, and people there want ${c.fight.word}`
    : 'nothing is broken, so this is the time to grow';
}

type Fx = Record<string, any> | null | undefined;
export type Option = { fx?: Fx; odds?: number; win?: { fx?: Fx } | null; lose?: { fx?: Fx } | null; ops?: number; opsPct?: number; opsCut?: number; crew?: number; cure?: string; shut?: any; sell?: any; pe?: any; [k: string]: any };
/** What an effect does for the thing that matters most. Bigger is better; the unit is its own. */
function does(k: Focus, fx: Fx, o: Option, cash: number, wants?: Wants): number {
  /* the same push the answer will really make (link.ts), so the brain and the street never disagree */
  if (k === 'rival') return wants ? worth(wants, { ...o, fx }) : 0;
  const f = fx || {}, money = (n(f.cash) + n(f.fund) + n(f.sale)) / Math.max(1, cash) + n(f.cashPct) / 100 - (n(f.opsPct) + n(o.opsPct)) / 400 + n(o.opsCut) / 200;
  const won = n(f.usersPct) + (n(f.users) / 200);
  return k === 'cash' ? money * 100
    : k === 'team' ? n(f.morale)
    : k === 'service' ? n(o.ops) * 0.8 + (/^(capacity|stretched|supply|cost|unhappy|wants)$/.test(o.cure || '') ? 5 : 0) + (o.crew ? 4 : 0) + n(f.morale) * 0.15 - Math.max(0, won) * 1.2 + Math.min(0, won) * 0.3
    : k === 'room' ? money * 60 - Math.max(0, won) * 0.5
    : k === 'name' ? n(f.hype)
    : won + n(f.mrrPct) + n(f.hype) * 0.25;
}
const LEAST: Record<Focus, number> = { cash: 1.2, team: 2, service: 1.5, room: 1.2, name: 2, growth: 1, rival: 1.5 };

/**
 * How good answer i was for what matters most, against the other answers on the card: 1 the best there was, -1 the worst.
 * 0 when the card had nothing to do with it. `cash` is what the money effects are measured in: the bank, or a month of costs.
 */
export function judge(k: Focus, i: number, all: Option[], cash: number, wants?: Wants): number {
  const v = all.map((o) => (o.shut || o.sell || o.pe ? null : o.odds ? o.odds * does(k, o.win?.fx, { ...o, ...o.win }, cash, wants) + (1 - o.odds) * does(k, o.lose?.fx, { ...o, ...o.lose }, cash, wants) : does(k, o.fx, o, cash, wants)));
  const open = v.filter((x): x is number => x != null), me = v[i];
  if (me == null || open.length < 2) return 0;
  const lo = Math.min(...open), hi = Math.max(...open), gap = hi - lo;
  if (gap < LEAST[k]) return 0;
  return Math.round((((me - lo) / gap) * 2 - 1) * Math.min(1, gap / (LEAST[k] * 2)) * 100) / 100;
}

/** The founder's form after one more answer: about the last ten that counted. */
export const learn = (form: number, s: number) => clamp(form + 0.2 * (s - form), -1, 1);
/** Form fades when nothing is decided. */
export const fade = (form: number) => form * 0.97;
/** Growth and lost customers, multiplied by these. */
export const pace = (form: number) => 1 + (form < 0 ? 0.6 : 1.1) * clamp(form, -1, 1);
export const keep = (form: number) => 1 - 0.45 * clamp(form, -1, 1);
export const word = (form: number): string => (form >= 0.45 ? 'sharp' : form >= 0.15 ? 'good' : form > -0.15 ? 'steady' : form > -0.45 ? 'slipping' : 'off the point');
