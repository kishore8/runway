/*
 * A garage card is asked only when it fits the founder's position.
 *
 * Every card that is not part of the opening story has a rule here: it returns the fact about the company that brings
 * the card up (shown on the card as "Why now"), or null when the card does not fit today. A rent rise needs an office,
 * a copycat needs something worth copying, dengue needs the season. When you add a garage card, add its rule; a test
 * fails if one is missing. Pure rules: core.ts reads the company and picks among the cards that fit.
 */
export type Pos = {
  mi: number; users: number; U: string;
  cash: number; money: (n: number) => string;
  /** months of cash left; 99 when sales cover the costs */
  runway: number;
  hype: number; morale: number;
  /** people besides the founder (a co-founder counts) */
  team: number; cof: boolean;
  /** pays for a place to work */
  office: boolean;
  investors: boolean;
  /** calendar month, 0 = January */
  month: number;
  city: string;
};
type Rule = (p: Pos) => string | null;

const n = (v: number) => Math.round(v).toLocaleString('en-IN');
const have = (p: Pos) => `you have ${n(p.users)} ${p.U}`;
const from = (min: number, then: (p: Pos) => string): Rule => (p) => (p.users >= min ? then(p) : null);
const left = (p: Pos) => (p.runway >= 99 ? 'sales cover your costs' : `you have about ${Math.max(0, Math.round(p.runway))} months of cash`);
const inMonths = (ms: number[], why: string): Rule => (p) => (ms.includes(p.month) ? why : null);

export const FIT: Record<string, Rule> = {
  // attention
  shark: (p) => (p.users >= 300 && p.hype >= 40 ? `${have(p)} and people talk about you, which is what the show looks for` : null),
  viral: (p) => (p.hype >= 38 && p.mi >= 2 ? 'your name is starting to get around' : null),
  x_linkedin: (p) => (p.hype >= 35 && p.mi >= 3 ? `you have been building in public for ${p.mi} months` : null),
  influencer: (p) => (p.hype < 58 && p.cash >= 400000 ? 'few people outside your circle know you yet' : null),
  copycat: (p) => (p.mi >= 3 && p.users >= 200 ? `${have(p)}, which shows others there is a market` : null),
  // money and investors
  accel: (p) => (p.mi >= 2 && p.users >= 80 && p.runway < 18 ? `${have(p)} and ${left(p).replace('you have ', '')}: the stage accelerators look for` : null),
  x_mentor: (p) => (!p.investors && p.runway < 18 ? 'you have no investors yet, and people know you may need them' : null),
  x_upiblock: from(60, (p) => `payments from ${n(p.users)} ${p.U} go through your account`),
  x_tds: (p) => (p.mi >= 1 && p.mi <= 8 ? 'business customers have started paying your invoices' : null),
  gst: (p) => (p.mi >= 3 ? 'you are registered for GST and file returns' : null),
  g_latepay: (p) => (p.runway >= 99 ? 'one customer is a large part of your sales' : `one customer is a large part of your sales, and ${left(p)}`),
  // you and the team
  burnout: (p) => (p.mi >= 3 && (p.morale < 78 || !p.team) ? (p.team ? `you are ${p.mi} months in without a break` : 'you are doing every job yourself') : null),
  hire: from(60, (p) => `${have(p)}, and the work has outgrown the people doing it`),
  x_notice: (p) => (p.mi >= 2 && p.users >= 100 && p.cash >= 300000 ? `${have(p)}, and there is more work than you can do` : null),
  x_poach: (p) => `you have ${p.team} people, and rivals have noticed them`,
  x_laptop: (p) => (p.mi >= 1 && p.team < 3 ? 'the whole company still lives on your laptop' : null),
  x_dengue: (p) => ([6, 7, 8, 9, 10].includes(p.month) && p.team < 3 ? 'it is dengue season, and few people can cover for you' : null),
  // where you work
  cowork: (p) => (!p.office && p.mi >= 3 && p.cash >= 400000 ? `you have worked without a proper office for ${p.mi} months` : null),
  x_rent: (p) => (!p.office && p.mi >= 4 && p.cash >= 600000 ? `you still have no office, and ${p.money(p.cash)} in the bank` : null),
  c_mum1: (p) => (p.office && p.mi >= 3 ? 'you pay rent in Mumbai, and it is time to renew' : null),
  c_blr1: (p) => `${p.team} people travel to work with you every day`,
  // customers and bigger deals
  outage: from(100, (p) => `${n(p.users)} ${p.U} pay you online, and Sunday is busy`),
  demo: from(150, (p) => `${have(p)}, enough for a big chain to take you seriously`),
  x_firstbig: from(150, (p) => `${have(p)}, and bigger companies have started to look`),
  vernacular: from(120, (p) => `${have(p)}, and not all of them are comfortable in English`),
  x_govtender: (p) => (p.mi >= 3 && p.users >= 120 && p.runway >= 3 ? `you have a working product and ${n(p.users)} ${p.U}` : null),
  x_tech_downtime: from(60, (p) => `you run your own servers for ${n(p.users)} ${p.U}`),
  x_tech_playstore: from(150, (p) => `${n(p.users)} ${p.U} reach you through your app`),
  // goods
  g_qc: from(80, (p) => `${have(p)}, and delivery apps look for products that already sell`),
  g_dist: from(120, (p) => `${have(p)}, and shops have started asking for you`),
  g_label: (p) => (p.mi >= 2 ? 'your packs are on sale, so inspectors can check them' : null),
  x_goods_moq: (p) => (p.users >= 60 && p.users < 5000 ? `${have(p)}: too many to make by hand, too few for a factory` : null),
  x_goods_amazon: (p) => (p.hype < 60 && p.cash >= 200000 ? 'people who do not know your name cannot find you online' : null),
  // your city
  c_blr2: (p) => (p.runway < 18 ? `you are registered in Karnataka, and ${left(p)}` : null),
  c_hyd1: (p) => (p.mi >= 1 && p.mi <= 14 ? 'you are a young company in Hyderabad' : null),
  c_hyd2: from(150, (p) => `${have(p)} in and around Hyderabad`),
  c_mum2: (p) => (!p.investors ? 'you are registered, based in Mumbai and have no investors yet' : null),
  c_del1: () => 'the winter smog has settled over the city',
  c_del2: inMonths([10, 11, 0, 1], 'it is wedding season in Delhi'),
  c_pun1: (p) => (p.users < 1500 ? 'you need more customers, and Pune is full of students' : null),
  c_che1: () => 'the northeast monsoon has started',
  c_che2: (p) => (p.runway < 18 ? `you are registered in Tamil Nadu, and ${left(p)}` : null),
  // your kind of business
  s_qcom: (p) => (p.users >= 120 && p.cash >= 250000 ? `${have(p)}, more than one store can serve in ten minutes` : null),
  s_upi: from(120, (p) => `${have(p)} who pay by UPI`),
  s_saas: from(50, (p) => `${have(p)}, and your website is open to the world`),
  s_edtech: from(120, (p) => `${have(p)}, and an agency calls parents for you`),
  s_food: from(100, (p) => `home chefs now cook for ${n(p.users)} ${p.U}`),
  s_skincare: from(80, (p) => `${have(p)}, and marketplaces look for brands that already sell`),
  s_razor: from(50, (p) => `every order from ${n(p.users)} ${p.U} needs imported blades`),
  s_chips: (p) => (p.users >= 100 && p.cash >= 500000 ? `${have(p)}, and ${p.money(p.cash)} to pay a listing fee with` : null),
  s_coffee: () => 'the monsoon reached the estates late this year',
  s_shoes: from(80, (p) => `${have(p)}, and your workshop cannot keep up`),
  x_qc_dark: from(150, (p) => `riders now leave your store for ${n(p.users)} ${p.U}`),
  x_qc_rain: inMonths([5, 6, 7, 8], 'the monsoon is here'),
  x_upi_mdr: (p) => (p.investors && p.users >= 120 ? 'you have an investor, and UPI payments earn no fee' : null),
  x_upi_kyc: from(100, (p) => `your partner bank checks how you sign up ${p.U}, and ${have(p)}`),
  x_saas_usd: from(80, (p) => `${have(p)}, and word has travelled abroad`),
  x_saas_custom: from(50, (p) => `with only ${n(p.users)} ${p.U}, the biggest one matters a lot`),
  x_ed_refund: (p) => `${have(p)}, and not every parent is happy`,
  x_ed_exam: from(60, (p) => `${n(p.users)} ${p.U} are preparing for the same exam`),
  x_food_fssai: from(80, (p) => `partner kitchens cook for ${n(p.users)} ${p.U}`),
  x_food_comm: (p) => `${have(p)}, and restaurants see how much you earn from them`,
  x_razor_import: inMonths([1, 2, 3], 'the Union budget has just changed import duties'),
  x_chips_shelf: from(60, (p) => 'your packs now sit next to the big brands'),
  x_chips_exp: (p) => (p.mi >= 4 ? `your first packs are ${p.mi} months old` : null),
  x_skin_claim: (p) => (p.hype >= 35 && p.mi >= 2 ? 'your ads are being noticed, by regulators too' : null),
  x_skin_qcom: from(80, (p) => `${have(p)}, and delivery apps look for products that already sell`),
  x_coffee_crop: from(40, (p) => `you buy beans for ${n(p.users)} ${p.U}`),
  x_shoes_size: from(100, (p) => `you now ship to ${n(p.users)} ${p.U} who cannot try before they buy`),
  x_shoes_fake: (p) => (p.hype >= 42 && p.users >= 200 ? 'your shoes are known well enough to copy' : null),
};

/** Why this card comes up now, null when it does not fit, or undefined when it has no rule. */
export function reason(id: string, p: Pos): string | null | undefined {
  if (/^fm_/.test(id)) return p.users >= 30 ? `you are serving ${n(p.users)} ${p.U} with ${p.team ? 'a very small team' : 'nobody to help you'}` : null;
  const r = Object.hasOwn(FIT, id) ? FIT[id] : undefined;
  return r ? r(p) : undefined;
}

/** At least two answers must be within reach, or the card is not a choice. */
export function affordable(c: { c?: any[] }, cash: number): boolean {
  const cost = (o: any) => Math.max(...[o.fx, o.win?.fx, o.lose?.fx].map((f: any) => (f && f.cash < 0 ? -f.cash : 0)), 0);
  return (c.c || []).filter((o) => cost(o) <= Math.max(0, cash)).length >= Math.min(2, (c.c || []).length);
}
