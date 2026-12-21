/* Live events: real moments on the real calendar, the same days for every founder in a country.

   While one is on, a "Live now" strip shows on the campus with the days left, and each company gets one
   decision about it in the inbox. Dates follow the real calendar (festival dates per year where they move);
   windows are approximate, for a game. Countries: in, us, uk, ae, sg, ng.

   make(x) gets {co, rival, mrr, money} and returns an inbox decision using the usual effects. */

type X = { co: string; rival: string; mrr: number; money: (n: number) => string };
type MD = [number, number]; // month (1-12), day
export type Live = { id: string; n: string; c: string[]; icon: string; when: (y: number) => [MD, MD] | null; make: (x: X) => { title: string; text: string; c: any[]; learn: string } };

const fixed = (a: MD, b: MD) => () => [a, b] as [MD, MD];
const around = (tbl: Record<number, MD>, before: number, after: number) => (y: number) => {
  const d = tbl[y]; if (!d) return null;
  const t = new Date(Date.UTC(y, d[0] - 1, d[1])), a = new Date(t.getTime() - before * 864e5), b = new Date(t.getTime() + after * 864e5);
  return [[a.getUTCMonth() + 1, a.getUTCDate()], [b.getUTCMonth() + 1, b.getUTCDate()]] as [MD, MD];
};
/** the fourth Thursday of November (Thanksgiving), then Black Friday to Cyber Monday */
const blackFriday = (y: number) => { const n1 = new Date(Date.UTC(y, 10, 1)).getUTCDay(), th = 1 + ((4 - n1 + 7) % 7) + 21; return [[11, th + 1], [11, th + 4]] as [MD, MD]; };
const spend = (x: X, k: number) => Math.max(100000, Math.round((x.mrr * k) / 1000) * 1000);

// festival dates that move every year
const DIWALI: Record<number, MD> = { 2026: [11, 8], 2027: [10, 29], 2028: [10, 17], 2029: [11, 5] };
const RAMADAN: Record<number, MD> = { 2027: [2, 8], 2028: [1, 28], 2029: [1, 16] };
const CNY: Record<number, MD> = { 2027: [2, 6], 2028: [1, 26], 2029: [2, 13] };

export const LIVE: Live[] = [
  { id: 'budget_in', n: 'Union Budget week', c: ['in'], icon: '📜', when: fixed([1, 30], [2, 4]),
    make: (x) => ({ title: 'Live: the Union Budget is out', learn: 'Founders read the budget for three things: tax changes, schemes they can use, and what customers will have more or less money for.',
      text: 'The Finance Minister presented the Budget. There is a new credit guarantee for small businesses and a change to how startups are taxed. Every founder is reading the fine print this week.',
      c: [{ l: 'Have your CA read it and apply for the scheme', fx: { cash: -50000, morale: 2 }, odds: 0.6, win: { fx: { cash: spend(x, 1) }, t: 'You qualify. Cheaper credit for a year.' }, lose: { fx: {}, t: 'You do not qualify this time, but now you know the rules.' } },
        { l: 'Post your take on what it means for your customers', odds: 0.7, win: { fx: { hype: 4 }, t: 'Customers share it. You look like you know what you are doing.' }, lose: { fx: { hype: -3 }, t: 'You got a detail of the scheme wrong, and a CA corrects you in the replies.' } },
        { l: 'Ignore it and keep building', fx: {}, t: 'Nothing changes for you this year.' }] }) },
  { id: 'ipl', n: 'IPL season', c: ['in'], icon: '🏏', when: fixed([3, 22], [5, 31]),
    make: (x) => ({ title: 'Live: the IPL ad war has started', learn: 'Big sports seasons make ads expensive and attention cheap: small brands win with timing and wit, not the biggest slot.',
      text: `Every brand wants a slot during the IPL. ${x.rival || 'Your rival'} is running cashback offers during matches. Attention is high and so are ad prices.`,
      c: [{ l: `Buy digital ads during the matches (${x.money(spend(x, 0.6))})`, fx: { cash: -spend(x, 0.6), usersPct: 5, hype: 4 }, t: 'Millions see you between overs. Sign-ups jump.' },
        { l: 'Make a witty match-day post instead', odds: 0.5, win: { fx: { hype: 8, usersPct: 2 }, t: 'It goes viral during a super over.' }, lose: { fx: { hype: 1 }, t: 'A few laughs, no more.' } },
        { l: 'Sit this one out', fx: {}, t: 'You save the money. The noise passes.' }] }) },
  { id: 'sale_in', n: 'Festive sale season', c: ['in'], icon: '🛍️', when: fixed([9, 25], [10, 10]),
    make: (x) => ({ title: 'Live: the big online sales have begun', learn: 'Festive sales bring buyers who expect discounts. Win them, then give them a reason to stay after the sale.',
      text: 'The big marketplaces have started their festive sales. Shoppers are out in record numbers, and everyone expects a deal.',
      c: [{ l: 'Run a 20% festive offer for two weeks', fx: { usersPct: 6, cash: -spend(x, 0.25) }, t: 'Orders surge. Margins thin for a fortnight.' },
        { l: 'Bundle a gift instead of a discount', fx: { usersPct: 3, hype: 3, cash: -spend(x, 0.08) }, t: 'Fewer bargain hunters, happier customers.' },
        { l: 'Keep full price', fx: { hype: -1 }, t: 'Some shoppers go elsewhere this week.' }] }) },
  { id: 'diwali', n: 'Diwali rush', c: ['in'], icon: '🪔', when: around(DIWALI, 7, 1),
    make: (x) => ({ title: 'Live: Diwali week', learn: 'Festivals are when teams most want time off and customers most want you. Plan both.',
      text: 'It is Diwali week. Demand is at its peak, and half your team wants to go home to their families.',
      c: [{ l: `Pay a festival bonus and plan shifts (${x.money(spend(x, 0.15))})`, fx: { cash: -spend(x, 0.15), morale: 8, usersPct: 2 }, t: 'The team works the rush and goes home happy after.' },
        { l: 'Ask everyone to stay for the rush', fx: { usersPct: 4, morale: -8 }, t: 'You catch every order. Nobody forgets missing Diwali.' },
        { l: 'Give everyone the week off', fx: { morale: 10, usersPct: -2 }, t: 'Orders slow, loyalty grows.' }] }) },
  { id: 'superbowl', n: 'Super Bowl week', c: ['us'], icon: '🏈', when: fixed([2, 1], [2, 10]),
    make: (x) => ({ title: 'Live: Super Bowl ads everywhere', learn: 'You do not need a $7 million slot: the second screen during the game is cheap and full of people.',
      text: 'Brands are spending millions on 30-second spots. Everyone is talking about the ads.',
      c: [{ l: `Run second-screen social ads during the game (${x.money(spend(x, 0.5))})`, fx: { cash: -spend(x, 0.5), usersPct: 4, hype: 3 }, t: 'Cheap attention while everyone scrolls.' },
        { l: 'Post a reaction to the best ad', odds: 0.5, win: { fx: { hype: 7 }, t: 'Your take gets shared widely.' }, lose: { fx: {}, t: 'Lost in the noise.' } },
        { l: 'Skip it', fx: {}, t: 'You keep your money.' }] }) },
  { id: 'bf', n: 'Black Friday', c: ['us', 'uk'], icon: '🖤', when: blackFriday,
    make: (x) => ({ title: 'Live: Black Friday to Cyber Monday', learn: 'The biggest shopping weekend rewards brands with stock ready and a reason to buy now, not just the deepest discount.',
      text: 'The biggest shopping weekend of the year. Shoppers are hunting deals and comparing every price.',
      c: [{ l: 'Run a 25% Black Friday deal', fx: { usersPct: 7, cash: -spend(x, 0.3) }, t: 'Record weekend. Thin margins.' },
        { l: 'Do a limited bundle instead of a discount', fx: { usersPct: 3, hype: 3, cash: -spend(x, 0.08) }, t: 'Fewer orders, better ones.' },
        { l: 'Stay out of the discount war', fx: { hype: 1 }, t: 'Some customers respect it. Most do not notice.' }] }) },
  { id: 'xmas_uk', n: 'Christmas rush', c: ['uk'], icon: '🎄', when: fixed([12, 8], [12, 23]),
    make: (x) => ({ title: 'Live: the Christmas rush', learn: 'December is a deadline business: last order dates and reliable delivery matter more than price.',
      text: 'Everyone wants it before Christmas. Delivery networks are stretched and customers are anxious.',
      c: [{ l: 'Promise delivery by Christmas, and pay for extra couriers', fx: { cash: -spend(x, 0.3), usersPct: 5 }, t: 'You deliver on time. Reviews glow.' },
        { l: 'Set an early last-order date', fx: { hype: 2 }, t: 'Fewer late orders, no broken promises.' },
        { l: 'Carry on as usual', odds: 0.5, win: { fx: { usersPct: 2 }, t: 'You squeak through.' }, lose: { fx: { hype: -5 }, t: 'Late parcels, angry posts.' } }] }) },
  { id: 'ramadan', n: 'Ramadan', c: ['ae'], icon: '🌙', when: around(RAMADAN, 0, 29),
    make: (x) => ({ title: 'Live: Ramadan has begun', learn: 'In Ramadan working hours shorten by law for many, evenings get busy, and generosity campaigns land well.',
      text: 'Working hours are shorter for the month, evenings are busy after iftar, and families spend more on gifts and food.',
      c: [{ l: 'Shorter days for the team, and an iftar campaign', fx: { morale: 6, usersPct: 3, cash: -spend(x, 0.2) }, t: 'The team appreciates it. Evening orders climb.' },
        { l: 'Donate a share of sales to a local charity', fx: { hype: 6, cash: -spend(x, 0.1) }, t: 'Customers notice, and share it.' },
        { l: 'Run as normal', fx: { morale: -4 }, t: 'Tired, fasting staff on long days.' }] }) },
  { id: 'dsf', n: 'Dubai Shopping Festival', c: ['ae'], icon: '🎆', when: (y) => [[12, 6], [12, 31]],
    make: (x) => ({ title: 'Live: Dubai Shopping Festival', learn: 'City-wide festivals bring tourists and raffles: partner with the festival rather than fight it for attention.',
      text: 'The city is full of tourists, raffles and fireworks. Malls are packed.',
      c: [{ l: 'Join the festival raffle as a partner', fx: { cash: -spend(x, 0.3), usersPct: 4, hype: 4 }, t: 'Your name is on every raffle ticket.' },
        { l: 'Pop-up stall in a mall for two weeks', odds: 0.6, win: { fx: { usersPct: 5 }, t: 'Tourists love it.' }, lose: { fx: { cash: -spend(x, 0.1) }, t: 'A quiet corner of the mall.' } },
        { l: 'Skip it', fx: {}, t: 'You keep your budget.' }] }) },
  { id: 'heat', n: 'Midday heat rule', c: ['ae'], icon: '☀️', when: fixed([6, 15], [9, 15]),
    make: (x) => ({ title: 'Live: the summer midday break is in force', learn: 'From mid-June to mid-September, outdoor work stops in the hottest midday hours by law. Plan shifts around it.',
      text: 'Outdoor work must stop in the hottest midday hours until mid-September. Riders, drivers and field teams need new shifts.',
      c: [{ l: 'Move to early and late shifts, with shaded rest stops', fx: { cash: -spend(x, 0.1), morale: 5 }, t: 'Deliveries keep moving. The team feels looked after.' },
        { l: 'Pay a heat bonus and keep going', fx: { cash: -spend(x, 0.15), morale: -3, usersPct: 3 }, t: 'Tired teams, and an inspector visits.' }] }) },
  { id: 'cny', n: 'Chinese New Year', c: ['sg'], icon: '🧧', when: around(CNY, 10, 3),
    make: (x) => ({ title: 'Live: Chinese New Year', learn: 'The weeks before New Year are peak spending; the days after are quiet. Front-load your push.',
      text: 'Families are buying gifts and food, and the city slows right after the holiday.',
      c: [{ l: 'Run a New Year campaign with red-packet offers', fx: { cash: -spend(x, 0.25), usersPct: 5 }, t: 'Strong week before the holiday.' },
        { l: 'Give the team the holiday plus a hongbao', fx: { morale: 7, cash: -spend(x, 0.1) }, t: 'A happy team comes back.' }] }) },
  { id: 'detty', n: 'Detty December', c: ['ng'], icon: '🎉', when: fixed([12, 15], [12, 31]),
    make: (x) => ({ title: 'Live: Detty December in Lagos', learn: 'December brings the diaspora home with money to spend; concerts and parties are where attention is.',
      text: 'The diaspora is home, concerts every night, and Lagos is spending.',
      c: [{ l: 'Sponsor a concert stage', fx: { cash: -spend(x, 0.4), hype: 8, usersPct: 3 }, t: 'Your name on every big night.' },
        { l: 'Diaspora offers: send-home bundles', fx: { usersPct: 4, cash: -spend(x, 0.1) }, t: 'Visitors buy for family they leave behind.' },
        { l: 'Skip it', fx: {}, t: 'You save the money.' }] }) },
  { id: 'newyear', n: 'New Year resolutions', c: ['in', 'us', 'uk', 'ae', 'sg', 'ng'], icon: '🎯', when: fixed([1, 1], [1, 12]),
    make: (x) => ({ title: 'Live: New Year, new budgets', learn: 'January brings new budgets and resolutions: businesses buy, people try new things. A good month to launch.',
      text: 'Companies have new budgets and people have resolutions. Everyone is open to trying something new.',
      c: [{ l: 'Launch a New Year offer for first-time customers', fx: { usersPct: 4, cash: -spend(x, 0.15) }, t: 'A wave of first-timers.' },
        { l: 'Plan the year with the team', fx: { morale: 5 }, t: 'Everyone knows the plan.' }] }) },
];

const md = (m: number, d: number) => m * 100 + d;
/** the live event on this date for this country, with how many days are left */
export function liveOn(date: Date, country: string): { ev: Live; y: number; left: number } | null {
  const y = date.getUTCFullYear(), today = md(date.getUTCMonth() + 1, date.getUTCDate());
  for (const ev of LIVE) {
    if (!ev.c.includes(country)) continue;
    for (const yy of [y, y - 1]) { // windows that cross New Year start the year before
      const w = ev.when(yy); if (!w) continue;
      const [a, b] = w, A = md(a[0], a[1]), Bv = md(b[0], b[1]), wraps = Bv < A;
      const inside = yy === y ? (wraps ? today >= A : today >= A && today <= Bv) : (wraps && today <= Bv);
      if (!inside) continue;
      const end = new Date(Date.UTC(wraps && yy === y ? y + 1 : y, b[0] - 1, b[1]));
      const left = Math.max(0, Math.ceil((end.getTime() - Date.UTC(y, date.getUTCMonth(), date.getUTCDate())) / 864e5));
      return { ev, y: yy, left };
    }
  }
  return null;
}
