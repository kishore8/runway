/*
 * More HQ events (Dec 2026), so two founders don't live the same story.
 *
 * Three kinds:
 *  - Chains: a choice leaves a mark (flag) and a later event follows from it, good or bad. The later part only
 *    appears for founders who made that choice.
 *  - Sector and country events: what a coffee chain, an EV maker or a payments app actually runs into, and what
 *    a company in the US, UK, Nigeria, the UAE or Singapore deals with that an Indian one doesn't.
 *  - Style events: they read how you have been playing (gambles against safe choices, cities, mood, buzz).
 *
 * `follow: true` marks the second part of a chain: the brain strongly prefers it once it applies, because the
 * consequences of your own choices matter more than a random new event.
 *
 * Same format as events.ts (server only; content.ts registers them). Amounts are written in rupees: other
 * countries see them converted. Effects: cash, cashPct, users, usersPct, hype, morale, own, opsPct, salPct.
 */
import type { HqEvent } from './events.ts';
import { profileOf } from './sector-profile.ts';

const F = (S: any, k: string) => S.flags && S.flags[k];
/* earns enough in dollars for the exchange rate to matter: the business itself, or a branch abroad that is trading */
const dollarBiz = (S: any) => profileOf(S.sector).usd >= 0.3 || (S.abroad || []).some((x: any) => x.live);
const locked = (S: any) => typeof F(S, 'fxLock') === 'number' && (S.mi || 0) - (F(S, 'fxLockAt') ?? -99) < 12;
const risky = (S: any) => { const s = S.style || {}; return (s.risk || 0) >= 6 && (s.risk || 0) > (s.safe || 0) * 1.2; };
const careful = (S: any) => { const s = S.style || {}; return (s.safe || 0) >= 10 && (s.risk || 0) * 3 < (s.safe || 0); };
const cities = (S: any) => (S.cities || []).length;
const ctry = (S: any) => S.country || 'in';

export const H_EXTRA: HqEvent[] = [
  // ---------------- chains: what you chose comes back ----------------
  { title: 'A supplier offers to cut your costs by 30%', grp: 'goods', when: (S) => !F(S, 'sup'),
    text: 'A new supplier undercuts your current one by 30%. Samples look fine. Your operations lead has never heard of them.', c: [
      { l: 'Switch to the cheaper supplier', fx: { opsPct: -8 }, flag: { sup: 'cheap' }, t: 'Costs fall at once. You hope quality holds.' },
      { l: 'Stay with the supplier you know', fx: { morale: 2 }, flag: { sup: 'steady' }, t: 'You pay more, but you sleep well.' }] },
  { title: 'Customers are sending products back', follow: true, grp: 'goods', when: (S) => F(S, 'sup') === 'cheap' && !F(S, 'supEnd'),
    text: 'Returns have tripled since you changed suppliers. Reviews mention cracks, smells and missing parts.', c: [
      { l: 'Go back to the old supplier, refund everyone', fx: { cashPct: -6, hype: 3, usersPct: -2 }, flag: { supEnd: 'fixed' }, t: 'Expensive, but customers notice you made it right.' },
      { l: 'Add a quality check and keep the new supplier', odds: 0.5, flag: { supEnd: 'qc' },
        win: { fx: { opsPct: 2 }, t: 'The checks catch the bad batches. Costs stay low.' },
        lose: { fx: { usersPct: -8, hype: -8 }, t: 'Bad batches keep slipping through. A video of one goes viral.' } }] },
  { title: 'Your old supplier wants a long partnership', follow: true, grp: 'goods', when: (S) => F(S, 'sup') === 'steady' && S.goal >= 2 && !F(S, 'supEnd'),
    text: 'The supplier you stayed loyal to offers a five-year deal: priority supply in shortages and 10% off.', c: [
      { l: 'Sign it', fx: { opsPct: -5, morale: 2 }, flag: { supEnd: 'partner' }, t: 'When a shortage hits the industry next year, you are first in line.' },
      { l: 'Keep your options open', flag: { supEnd: 'open' }, t: 'They are disappointed but stay polite.' }] },

  { title: 'A famous creator wants to promote you', when: (S) => !F(S, 'infl') && S.goal >= 1,
    text: 'A creator with 12 million followers offers a three-month campaign for ₹80L. Your marketing team is split.', c: [
      { l: 'Pay for the campaign', fx: { cash: -8000000, hype: 14, usersPct: 6 }, flag: { infl: 'paid' }, t: 'Sign-ups jump the week the first video goes out.' },
      { l: 'Spend it on your own community instead', fx: { cash: -2000000, hype: 4, morale: 3 }, flag: { infl: 'community' }, t: 'Slower, but the people who come stay.' }] },
  { title: 'Your creator is in a scandal', follow: true, when: (S) => F(S, 'infl') === 'paid' && !F(S, 'inflEnd'),
    text: 'The creator you paid is caught in a scandal. Your logo is in the thumbnail of every video about it.', c: [
      { l: 'End the deal publicly today', fx: { hype: -3, morale: 2 }, flag: { inflEnd: 'cut' }, t: 'Quick and clean. The story moves on without you.' },
      { l: 'Say nothing and wait it out', odds: 0.4, flag: { inflEnd: 'wait' },
        win: { t: 'It blows over in a week.' },
        lose: { fx: { hype: -12, usersPct: -4 }, t: 'People start asking why you have not said anything.' } }] },
  { title: 'Your community organises its own meetup', follow: true, when: (S) => F(S, 'infl') === 'community' && !F(S, 'inflEnd'),
    text: 'Two hundred of your customers organised a meetup without asking you. They want you to come and speak.', c: [
      { l: 'Go, and bring the team', fx: { hype: 8, morale: 6, usersPct: 3 }, flag: { inflEnd: 'meetup' }, t: 'Three people you meet there become your best testers.' },
      { l: 'Send merchandise but stay at work', fx: { hype: 2 }, flag: { inflEnd: 'merch' }, t: 'They are pleased, if a little let down.' }] },

  { title: 'A government tender', when: (S) => !F(S, 'gov') && S.goal >= 2,
    text: 'A state government invites bids for a three-year contract. It is big, but government payments are known to be slow.', c: [
      { l: 'Bid low to win it', fx: { usersPct: 6, hype: 5 }, flag: { gov: 'won' }, t: 'You win. The contract is signed in a ceremony with the minister.' },
      { l: 'Do not bid', flag: { gov: 'skip' }, t: 'You stay focused on paying customers.' }] },
  { title: 'The government has not paid in nine months', follow: true, when: (S) => F(S, 'gov') === 'won' && !F(S, 'govEnd'),
    text: 'The state owes you a large amount. Your contact says the file is "in process". Your cash is feeling it.', c: [
      { l: 'Take them to the dispute board', odds: 0.55, flag: { govEnd: 'fight' },
        win: { fx: { cashPct: 8 }, t: 'You are paid in full, with interest. Other vendors call to ask how.' },
        lose: { fx: { cashPct: -2, hype: -2 }, t: 'The case drags on. The next tender quietly excludes you.' } },
      { l: 'Borrow against the money owed', fx: { cashPct: 4, opsPct: 2 }, flag: { govEnd: 'factor' }, t: 'A lender advances most of it, for a fee.' }] },

  { title: 'Should you open-source your core code?', grp: 'tech', when: (S) => !F(S, 'oss'),
    text: 'Your engineers want to open-source a key part of the product. They say developers will trust you more.', c: [
      { l: 'Open-source it', fx: { hype: 8, morale: 6 }, flag: { oss: 'open' }, t: 'It trends on developer forums for a week.' },
      { l: 'Keep it closed', flag: { oss: 'closed' }, t: 'Some engineers are disappointed.' }] },
  { title: 'A big company copies your open-source code', follow: true, grp: 'tech', when: (S) => F(S, 'oss') === 'open' && !F(S, 'ossEnd'),
    text: 'A large company launched a paid product built on your open-source code. It is cheaper than yours.', c: [
      { l: 'Change the licence for future versions', fx: { hype: -4, morale: -2 }, flag: { ossEnd: 'licence' }, t: 'Some developers are angry. The copycat stops getting updates.' },
      { l: 'Compete on service and speed', fx: { cashPct: -3, usersPct: 2 }, flag: { ossEnd: 'compete' }, t: 'Their version lags behind yours by months.' }] },
  { title: 'People who use your open-source code want to work for you', follow: true, grp: 'tech', when: (S) => F(S, 'oss') === 'open' && S.goal >= 2 && !F(S, 'ossHire'),
    text: 'Five of the best outside contributors to your code ask about jobs. They already know the product.', c: [
      { l: 'Hire them all', fx: { salPct: 4, morale: 8, usersPct: 2 }, flag: { ossHire: 1 }, t: 'They ship useful work in their first week.' },
      { l: 'Hire the two best', fx: { salPct: 1, morale: 3 }, flag: { ossHire: 1 }, t: 'A good start.' }] },

  { title: 'Unlimited leave?', when: (S) => !F(S, 'leave') && (S.morale || 0) < 70,
    text: 'Your team asks for unlimited paid leave, like a famous company has. Your HR lead is worried.', c: [
      { l: 'Try unlimited leave', fx: { morale: 10, hype: 3 }, flag: { leave: 'unlimited' }, t: 'The team is thrilled.' },
      { l: 'Add five more days a year instead', fx: { morale: 4, salPct: 1 }, flag: { leave: 'more' }, t: 'Simple, clear, and people use it.' }] },
  { title: 'Nobody is taking leave', follow: true, when: (S) => F(S, 'leave') === 'unlimited' && !F(S, 'leaveEnd'),
    text: 'Six months in, people are taking fewer days off than before. No one wants to look lazy.', c: [
      { l: 'Make ten days off a minimum', fx: { morale: 8 }, flag: { leaveEnd: 'minimum' }, t: 'People finally take real holidays.' },
      { l: 'Leave it as it is', fx: { morale: -8 }, flag: { leaveEnd: 'none' }, t: 'Two senior people burn out within a quarter.' }] },

  { title: 'Venture debt on offer', when: (S) => !F(S, 'debt') && S.goal >= 1,
    text: 'A lender offers you debt equal to six months of costs, at 14% interest. No equity given up.', c: [
      { l: 'Take it', fx: { cashPct: 30 }, flag: { debt: 'taken' }, t: 'More runway, and you keep your shares.' },
      { l: 'No debt for now', flag: { debt: 'none' }, t: 'You stay lean.' }] },
  { title: 'Your lender checks the numbers', follow: true, when: (S) => F(S, 'debt') === 'taken' && !F(S, 'debtEnd'),
    text: 'The loan says your cash must stay above a set level. You are close to breaking that promise.', c: [
      { l: 'Cut costs to stay inside the terms', fx: { opsPct: -6, morale: -6 }, flag: { debtEnd: 'cut' }, t: 'Painful, but the lender stays happy.' },
      { l: 'Ask the lender for a waiver', odds: 0.5, flag: { debtEnd: 'waiver' },
        win: { fx: { cashPct: -1 }, t: 'They agree, for a fee.' },
        lose: { fx: { cashPct: -10, hype: -4 }, t: 'They call part of the loan early.' } }] },

  { title: 'A film star wants to be an adviser', when: (S) => !F(S, 'star') && (S.hype || 0) >= 30,
    text: 'A popular film star offers to be your brand adviser for 1% of the company. Your phone is already buzzing.', c: [
      { l: 'Give 1% and announce it', fx: { own: -1, hype: 15 }, flag: { star: 'yes' }, t: 'The announcement gets more views than anything you have ever posted.' },
      { l: 'Politely decline', flag: { star: 'no' }, t: 'Your investors quietly approve.' }] },
  { title: 'Your star adviser said something terrible', follow: true, when: (S) => F(S, 'star') === 'yes' && !F(S, 'starEnd'),
    text: 'Your star adviser made an offensive remark on a talk show. People are tagging your company.', c: [
      { l: 'Part ways publicly', fx: { hype: -4, morale: 3 }, flag: { starEnd: 'cut' }, t: 'Fast and firm. Your team is proud of you.' },
      { l: 'Stand by them', fx: { hype: -14, morale: -6, usersPct: -3 }, flag: { starEnd: 'stay' }, t: 'Customers start posting screenshots of their cancellations.' }] },

  { title: 'A rival starts a price war', when: (S) => !F(S, 'pw') && S.goal >= 1,
    text: 'Your main rival cuts prices by 25% across the board. Your sales team wants to match it today.', c: [
      { l: 'Match their prices', fx: { usersPct: 3, opsPct: 4 }, flag: { pw: 'match' }, t: 'You keep your customers. Your margins take the hit.' },
      { l: 'Hold your price, add better service', fx: { usersPct: -3, hype: 2 }, flag: { pw: 'hold' }, t: 'Some bargain hunters leave. The rest stay for the service.' }] },
  { title: 'The price war is draining everyone', follow: true, when: (S) => F(S, 'pw') === 'match' && !F(S, 'pwEnd'),
    text: 'Six months of lower prices. You and your rival are both losing money on every order.', c: [
      { l: 'Raise prices first and hope they follow', odds: 0.6, flag: { pwEnd: 'raise' },
        win: { fx: { opsPct: -4 }, t: 'They follow within a week. Peace returns.' },
        lose: { fx: { usersPct: -6 }, t: 'They do not follow. Customers switch.' } },
      { l: 'Keep going until they give up', fx: { cashPct: -8, usersPct: 4 }, flag: { pwEnd: 'last' }, t: 'Expensive. But they blink first.' }] },
  { title: 'Customers who stayed for service bring friends', follow: true, when: (S) => F(S, 'pw') === 'hold' && !F(S, 'pwEnd'),
    text: 'Your rival cut quality to afford its low prices. Their unhappy customers are coming to you.', c: [
      { l: 'Welcome them with a switching offer', fx: { usersPct: 6, cashPct: -1 }, flag: { pwEnd: 'won' }, t: 'Holding your price was the right call.' },
      { l: 'Let them come at full price', fx: { usersPct: 3 }, flag: { pwEnd: 'won' }, t: 'They still come.' }] },

  // ---------------- how you have been playing ----------------
  { title: 'Your board says you take too many risks', when: (S) => risky(S) && !F(S, 'styleR'),
    text: 'At the board meeting, an investor counts your recent gambles on a whiteboard. "Some of these worked. Some nearly killed us."', c: [
      { l: 'Agree to a risk budget', fx: { morale: 2, boardConf: 6 }, flag: { styleR: 'budget' }, t: 'You promise to size bets before you make them.' },
      { l: 'Defend your instinct', fx: { boardConf: -8, hype: 3 }, flag: { styleR: 'instinct' }, t: 'They let it go, for now.' }] },
  { title: 'Your board wants you to be bolder', when: (S) => careful(S) && S.goal >= 2 && !F(S, 'styleC'),
    text: '"You never lose money," an investor says, "but you also never surprise us." They want one big bet this year.', c: [
      { l: 'Launch a bold new line', odds: 0.55, flag: { styleC: 'bold' },
        win: { fx: { usersPct: 12, hype: 10 }, t: 'It works. The board stops worrying.' },
        lose: { fx: { cashPct: -8, morale: -4 }, t: 'It does not land. At least you tried something new.' } },
      { l: 'Explain why steady growth wins', fx: { boardConf: 3 }, flag: { styleC: 'steady' }, t: 'They accept it. Your numbers speak for you.' }] },
  { title: 'Your city heads want to run things their way', when: (S) => cities(S) >= 3 && !F(S, 'cityAuto'),
    text: 'Your city heads say every decision waits for head office. They want their own budgets and hiring.', c: [
      { l: 'Give them budgets and targets', fx: { morale: 6, opsPct: 2, usersPct: 3 }, flag: { cityAuto: 'yes' }, t: 'Each city starts to move faster.' },
      { l: 'Keep decisions central', fx: { morale: -4, opsPct: -1 }, flag: { cityAuto: 'no' }, t: 'Consistent, but slower.' }] },
  { title: 'Two of your cities are competing with each other', follow: true, when: (S) => F(S, 'cityAuto') === 'yes' && cities(S) >= 4 && !F(S, 'cityFight'),
    text: 'Two city teams are bidding against each other for the same national customer. The customer is enjoying it.', c: [
      { l: 'Create one national accounts team', fx: { salPct: 2, morale: 2 }, flag: { cityFight: 'national' }, t: 'One voice for big customers from now on.' },
      { l: 'Let the better city win', fx: { morale: -5, usersPct: 2 }, flag: { cityFight: 'fight' }, t: 'You win the deal. One city team sulks.' }] },
  { title: 'The office has gone quiet', when: (S) => (S.morale || 0) < 35 && !F(S, 'quiet'),
    text: 'Nobody argues in meetings any more. Your most honest engineer tells you people have stopped caring.', c: [
      { l: 'Hold a no-managers town hall', fx: { morale: 10 }, flag: { quiet: 'townhall' }, t: 'It is uncomfortable. It is also the first honest hour in months.' },
      { l: 'Announce a bonus pool', fx: { cashPct: -3, morale: 6 }, flag: { quiet: 'bonus' }, t: 'It helps, but money does not fix everything.' }] },
  { title: 'Everyone is talking about you', when: (S) => (S.hype || 0) >= 70 && !F(S, 'famous'),
    text: 'You are on magazine covers. Your inbox is full of podcast requests. Your team jokes that you are never at your desk.', c: [
      { l: 'Say no to everything for a quarter', fx: { morale: 6, hype: -4 }, flag: { famous: 'quiet' }, t: 'Your team gets their founder back.' },
      { l: 'Ride the wave', fx: { hype: 6, morale: -4, usersPct: 3 }, flag: { famous: 'loud' }, t: 'Great for the brand. Your team sees less of you.' }] },

  { title: 'Customers complain nobody answers', when: (S) => ((S.staff || {}).sup || 0) < 2 && (S.users || 0) > 2000,
    text: 'Your support inbox has 900 unanswered tickets. Customers are posting screenshots of their waiting time.', c: [
      { l: 'Hire two support people this week', fx: { opsPct: 2, usersPct: 2, hype: 2 }, t: 'The queue is gone in a fortnight.' },
      { l: 'Put engineers on the tickets for a month', fx: { morale: -6, usersPct: 6 }, t: 'Customers are happier. Your engineers are not, and nothing ships.' }] },
  { title: 'A refund request goes viral', when: (S) => (S.users || 0) > 5000,
    text: 'A customer posted a thread about chasing a refund for six weeks. It has two lakh likes.', c: [
      { l: 'Refund them, and everyone else who is waiting', fx: { cashPct: -3, hype: 4 }, t: 'It costs far more than one refund. People notice when a company owns a mistake.' },
      { l: 'Handle it privately', odds: 0.5, win: { t: 'It fades by the weekend.' }, lose: { fx: { hype: -8, usersPct: -2 }, t: 'More people post their own refund stories.' } }] },

  // ---------------- what your sector runs into ----------------
  { title: 'A battery fire video goes viral', sec: 'ev', text: 'A video of one of your scooters catching fire has ten million views. The cause is unclear.', c: [
      { l: 'Recall the batch and invite an outside test', fx: { cashPct: -7, hype: 4 }, t: 'The test finds a bad cell supplier. People trust your openness.' },
      { l: 'Say it was misuse', odds: 0.35, win: { t: 'The owner admits he modified it.' }, lose: { fx: { hype: -16, usersPct: -8 }, t: 'A second fire happens a week later.' } }] },
  { title: 'Coffee bean prices double', sec: 'coffee', text: 'A bad harvest abroad and a weak rupee double what you pay for beans.', c: [
      { l: 'Raise prices by ₹30 a cup', fx: { usersPct: -3 }, t: 'Most regulars stay. Students go elsewhere.' },
      { l: 'Blend in cheaper beans', odds: 0.5, win: { fx: { opsPct: -3 }, t: 'Nobody notices.' }, lose: { fx: { hype: -8 }, t: 'A food blogger notices. Loudly.' } }] },
  { title: 'Parents want refunds after exam results', sec: 'edtech', text: 'Results are out. Parents whose children did badly are demanding refunds and posting angry videos.', c: [
      { l: 'Offer free extra classes instead', fx: { cashPct: -2, hype: 3 }, t: 'Most parents accept. Some children improve a lot.' },
      { l: 'Point to the terms and conditions', fx: { hype: -10, usersPct: -4 }, t: 'Legally right. Everything else wrong.' }] },
  { title: 'A doctor on your app made a serious mistake', sec: 'health', text: 'A patient was given the wrong medicine after a consultation on your app. Their family has gone to the media.', c: [
      { l: 'Suspend the doctor and pay for treatment', fx: { cashPct: -3, hype: 2 }, t: 'You handle it with care. The family thanks you publicly.' },
      { l: 'Say doctors are independent', fx: { hype: -12 }, t: 'The regulator starts asking questions.' }] },
  { title: 'The monsoon has failed', sec: 'agri', text: 'Rainfall is 30% below normal. Your farmers cannot repay their input loans.', c: [
      { l: 'Extend loans by a season', fx: { cashPct: -6, morale: 4, hype: 5 }, t: 'Farmers remember who stood by them.' },
      { l: 'Collect as normal', fx: { usersPct: -10, hype: -6 }, t: 'Villages stop answering your field team.' }] },
  { title: 'Rooftop solar rules change overnight', sec: 'solar', text: 'The power regulator cuts what homes earn for solar power they send back to the grid. Your sales pitch is suddenly wrong.', c: [
      { l: 'Add batteries to every package', fx: { opsPct: 4, usersPct: 2 }, t: 'More expensive, but it still makes sense for customers.' },
      { l: 'Cut prices to keep the payback short', fx: { usersPct: 4, opsPct: 6 }, t: 'Sales hold. Margins do not.' }] },
  { title: 'An ingredient you use is banned', sec: 'skincare', text: 'The regulator bans a preservative used in three of your best sellers. Shops must clear stock in 60 days.', c: [
      { l: 'Reformulate and recall', fx: { cashPct: -5, hype: 3 }, t: 'New formulas are out in seven weeks.' },
      { l: 'Sell through the stock quickly', odds: 0.4, win: { fx: { cashPct: 2 }, t: 'You clear it in time.' }, lose: { fx: { cashPct: -6, hype: -10 }, t: 'An inspector finds it on shelves after the deadline.' } }] },
  { title: 'Fuel prices jump 15%', sec: 'logistics', text: 'Diesel prices rose overnight. Your delivery contracts have fixed prices for another year.', c: [
      { l: 'Ask customers for a fuel surcharge', odds: 0.6, win: { fx: { opsPct: -2 }, t: 'Most accept. Everyone is paying more.' }, lose: { fx: { usersPct: -4 }, t: 'Two big customers move to a rival.' } },
      { l: 'Absorb it and switch to electric vans', fx: { cashPct: -6, hype: 6 }, t: 'Costly now. Cheaper every year after.' }] },
  { title: 'A builder delays possession by two years', sec: 'prop', text: 'A builder you sold homes for has stopped construction. Buyers blame you.', c: [
      { l: 'Help buyers take the builder to court', fx: { cashPct: -2, hype: 6 }, t: 'Buyers see you are on their side.' },
      { l: 'Say you are only the platform', fx: { hype: -10 }, t: 'True, but nobody wants to hear it.' }] },
  { title: 'A fraud gang is using your app', sec: 'upi', text: 'A gang is tricking people into sending money through your app. Police want your records.', c: [
      { l: 'Help the police and add warnings', fx: { cashPct: -2, hype: 4 }, t: 'Fraud drops. The police thank you publicly.' },
      { l: 'Share only what the law demands', fx: { hype: -6 }, t: 'The gang moves on. The headlines do not.' }] },
  { title: 'Neighbours protest your dark store', sec: 'qcom', text: 'Residents near one of your warehouses say delivery bikes make the street unsafe.', c: [
      { l: 'Move pickups to the main road', fx: { opsPct: 2, hype: 3 }, t: 'Slower by a minute. The street is calm again.' },
      { l: 'Ignore it', fx: { hype: -6 }, t: 'The local paper runs a photo of a near accident.' }] },
  { title: 'Your sizes run small', sec: 'shoes', text: 'Returns are up 40%. Customers say your shoes run half a size small.', c: [
      { l: 'Stop the line and recut the moulds', fx: { cashPct: -3, usersPct: -2, hype: 3 }, t: 'Three weeks without stock in the popular sizes. After that, returns fall back.' },
      { l: 'Add a note: "order one size up"', fx: { hype: -3 }, t: 'It works, mostly. It looks a bit amateur.' }] },
  { title: 'Blade supplies are stuck at the port', sec: 'razor', text: 'Your blades come from one factory abroad. A customs dispute has held the shipment for a month.', c: [
      { l: 'Fly in emergency stock', fx: { cashPct: -4 }, t: 'Shelves stay full.' },
      { l: 'Find a second supplier for next time', fx: { opsPct: 1, usersPct: -3 }, t: 'Some customers try a rival while you wait.' }] },
  { title: 'A ban on multi-layer plastic packets', sec: 'chips', text: 'A new rule bans the plastic packets your chips come in. You have nine months to change.', c: [
      { l: 'Move to paper packs now', fx: { opsPct: 4, hype: 8 }, t: 'You are first. Shoppers notice.' },
      { l: 'Wait for the deadline', fx: { opsPct: 1 }, t: 'Everyone scrambles at the end. So do you.' }] },
  { title: 'A food safety raid', sec: 'food', text: 'Food safety inspectors raid three of your kitchens at once. Cameras follow them in.', c: [
      { l: 'Open every kitchen to the press', odds: 0.65, win: { fx: { hype: 8 }, t: 'Your kitchens pass. The footage becomes an advert.' }, lose: { fx: { hype: -12, usersPct: -5 }, t: 'One kitchen fails on camera.' } },
      { l: 'Close all kitchens for a deep clean', fx: { usersPct: -3, cashPct: -2 }, t: 'Two days of lost orders, and no bad footage.' }] },
  { title: 'A big customer wants your source code in escrow', sec: 'saas', text: 'A bank wants a copy of your code held by a third party, in case you shut down.', c: [
      { l: 'Agree to escrow', fx: { cashPct: -1, usersPct: 3 }, t: 'Two more banks sign the same month.' },
      { l: 'Refuse', fx: { usersPct: -2 }, t: 'You lose the deal, and the code stays yours.' }] },

  // ---------------- where your company is ----------------
  { title: 'Investors want you to move to Delaware', when: (S) => ctry(S) !== 'us' && S.goal >= 2 && !F(S, 'flip'),
    text: 'An American fund will lead your next round, but only if your holding company moves to Delaware.', c: [
      { l: 'Do the flip', fx: { cashPct: -2, hype: 4 }, flag: { flip: 'yes' }, t: 'Lawyers on both sides get rich. The round closes.' },
      { l: 'Stay home', fx: { hype: -2 }, flag: { flip: 'no' }, t: 'Fewer American funds will call.' }] },
  { title: 'A big customer asks for a security audit', when: (S) => ctry(S) === 'us' && S.goal >= 1,
    text: 'An enterprise buyer will not sign without an independent security report. It takes months.', c: [
      { l: 'Start the audit now', fx: { cashPct: -3, usersPct: 4 }, t: 'Painful paperwork. Every big deal after this is easier.' },
      { l: 'Ask them to accept a questionnaire', odds: 0.4, win: { fx: { usersPct: 2 }, t: 'They accept, this time.' }, lose: { fx: { usersPct: -2 }, t: 'They walk.' } }] },
  { title: 'Your best engineer\'s work visa was refused', when: (S) => ctry(S) === 'us',
    text: 'The visa lottery did not pick your best engineer. She has 60 days to leave the country.', c: [
      { l: 'Open a small office abroad for her', fx: { cashPct: -2, morale: 6 }, t: 'She keeps working with you from Toronto.' },
      { l: 'Let her go', fx: { morale: -8 }, t: 'The team notices how you handled it.' }] },
  { title: 'A class action lawsuit', when: (S) => ctry(S) === 'us' && S.goal >= 3,
    text: 'A law firm has filed a class action claiming your pricing page misled customers.', c: [
      { l: 'Settle quickly', fx: { cashPct: -5 }, t: 'Expensive, and over in a month.' },
      { l: 'Fight it', odds: 0.5, win: { fx: { hype: 4 }, t: 'The judge dismisses it.' }, lose: { fx: { cashPct: -12, hype: -6 }, t: 'You lose, and pay their lawyers too.' } }] },
  { title: 'Checks on who has the right to work', when: (S) => ctry(S) === 'uk',
    text: 'An inspection finds two contractors without proper right-to-work checks. The fines are steep.', c: [
      { l: 'Pay, and fix every check this week', fx: { cashPct: -2, morale: -2 }, t: 'Painful, but you are clean now.' },
      { l: 'Appeal', odds: 0.4, win: { t: 'The fine is reduced.' }, lose: { fx: { cashPct: -4 }, t: 'The fine stands, plus costs.' } }] },
  { title: 'A research tax credit', when: (S) => ctry(S) === 'uk' && S.goal >= 1,
    text: 'Your accountant says some of your product work qualifies for a research tax credit.', c: [
      { l: 'Claim it carefully', fx: { cashPct: 3 }, t: 'Real money back, and the claim holds up.' },
      { l: 'Claim everything you can', odds: 0.5, win: { fx: { cashPct: 6 }, t: 'The claim goes through.' }, lose: { fx: { cashPct: -3, hype: -2 }, t: 'The tax office reviews it and takes most of it back.' } }] },
  { title: 'The currency falls 30%', when: (S) => ctry(S) === 'ng',
    text: 'The naira lost a third of its value. Everything you import just got much more expensive.', c: [
      { l: 'Raise prices in line', fx: { usersPct: -6 }, t: 'Customers understand, mostly.' },
      { l: 'Hold prices and find local suppliers', fx: { opsPct: 5, hype: 5 }, t: 'Margins suffer. Customers remember.' }] },
  { title: 'The power is out again', when: (S) => ctry(S) === 'ng',
    text: 'The grid has been down for days at a time. Diesel for your generators now costs more than rent.', c: [
      { l: 'Install solar and batteries', fx: { cashPct: -4, opsPct: -3 }, t: 'Expensive now, free power for years.' },
      { l: 'Keep buying diesel', fx: { opsPct: 4 }, t: 'It works, at a price.' }] },
  { title: 'Your free-zone licence is up for renewal', when: (S) => ctry(S) === 'ae',
    text: 'Your free-zone licence renews this month, and the fees went up. Moving to the mainland opens more customers.', c: [
      { l: 'Move to a mainland licence', fx: { cashPct: -3, usersPct: 4 }, t: 'More paperwork, more customers.' },
      { l: 'Renew where you are', fx: { cashPct: -1 }, t: 'Simple and familiar.' }] },
  { title: 'Work visa salary rules go up', when: (S) => ctry(S) === 'sg',
    text: 'The minimum salary for foreign professionals has gone up. Three of your people fall below it.', c: [
      { l: 'Raise their pay', fx: { salPct: 3, morale: 4 }, t: 'Everyone stays.' },
      { l: 'Hire locally instead', fx: { morale: -6, usersPct: -1 }, t: 'Slower hiring for a quarter.' }] },

  // ---- money in dollars (sector-profile.ts): businesses that earn abroad, or have a branch abroad ----
  { title: 'Your bank offers to lock the dollar rate', when: (S) => ctry(S) === 'in' && dollarBiz(S) && !locked(S),
    need: (X) => X.usdRev > 0,
    dyn: (X, e) => { const fee = Math.max(20000, Math.round(X.usdRev * 12 * X.fx * 0.01 / 1000) * 1000);
      return { ...e, text: `The rupee is at ₹${X.fx} to the dollar. You invoice about $${Math.round(X.usdRev).toLocaleString('en-IN')} a month. Your bank can fix the rate for the next twelve months for a fee of ${X.money(fee)}.`,
        c: [{ ...e.c[0], l: `Lock ₹${X.fx} for a year (${X.money(fee)})`, fx: { cash: -fee }, flag: { fxLock: X.fx } }, e.c[1]] }; },
    text: 'Your bank can fix your dollar rate for the next twelve months, for a fee.', c: [
      { l: 'Lock the rate for a year', fx: { cash: -100000 }, flag: { fxLock: 85 }, t: 'Whatever the rupee does now, your dollar invoices are worth the same in rupees for a year.' },
      { l: 'Stay exposed to the rupee', odds: .5, win: { fx: { cashPct: 1 }, flag: { fxShock: 0.04 }, t: 'The rupee weakens. Every dollar invoice is now worth more in rupees.' },
        lose: { fx: { cashPct: -1 }, flag: { fxShock: -0.05 }, t: 'The rupee strengthens. Every dollar invoice is now worth less in rupees.' } }] },
  { title: 'The rupee jumps against the dollar', when: (S) => ctry(S) === 'in' && dollarBiz(S) && !locked(S),
    text: 'The rupee gained 6% in a fortnight after a wave of foreign investment. Your sales abroad are suddenly worth less in rupees, and your costs at home have not moved.', c: [
      { l: 'Raise dollar prices for new customers', fx: { usersPct: -3, hype: -1 }, flag: { fxShock: -0.06 }, t: 'Existing customers keep their price. Fewer new stores sign up.' },
      { l: 'Move dollar costs to Indian suppliers', fx: { morale: -5, cashPct: 1 }, flag: { fxShock: -0.06 }, t: 'Cheaper in rupees. The switch takes the team\'s attention for a month.' },
      { l: 'Absorb it and wait for the rupee to turn', fx: { cashPct: -2 }, flag: { fxShock: -0.06 }, t: 'Margins are thinner for a few months. Nothing changes for customers.' }] },

  // ---- AI for global customers ----
  { title: 'Your AI bill doubled', sec: 'aiglobal',
    text: 'Your model provider raised prices, and US stores are sending more questions than ever. Your AI bill, paid in dollars, has doubled in three months.', c: [
      { l: 'Switch to a cheaper open model', odds: .6, win: { fx: { cashPct: 3 }, t: 'Answers stay just as good. The bill halves.' }, lose: { fx: { usersPct: -4, hype: -3 }, t: 'The answers get noticeably worse. Two stores pause.' } },
      { l: 'Charge heavy users more', fx: { usersPct: -3, cashPct: 2 }, t: 'The biggest stores pay more. A few small ones leave.' },
      { l: 'Absorb it to keep growing', fx: { cashPct: -4, usersPct: 2 }, t: 'Customers notice nothing. Your margin does.' }] },
  { title: 'A big platform shipped your feature for free', sec: 'aiglobal',
    text: 'The store platform most of your customers use just launched its own AI support agent, free for every store. Your sales calls now start with "why should we pay you?"', c: [
      { l: 'Move up to bigger stores with harder problems', fx: { usersPct: -6, hype: 3, cashPct: 2 }, t: 'Fewer customers, bigger contracts, and a product the free tool cannot match.' },
      { l: 'Cut your price', fx: { cashPct: -3, usersPct: 2 }, t: 'You keep most stores. Each one is worth less.' },
      { l: 'Specialise in one kind of store', odds: .55, win: { fx: { usersPct: 5, hype: 5 }, t: 'Pet stores love an agent that knows every breed. Word spreads in their forums.' }, lose: { fx: { usersPct: -5 }, t: 'The niche is too small to make up for the stores you lost.' } }] },
  { title: 'A European chain wants security proof', sec: 'aiglobal',
    text: 'A chain of forty stores in Germany wants to sign, but only after a SOC 2 audit and proof that you follow GDPR. The audit takes months and costs about $30,000.', c: [
      { l: 'Do the audit now (about $30,000)', fx: { cash: -2500000, hype: 4, usersPct: 3 }, t: 'Four months of paperwork. The chain signs, and the audit opens other doors.' },
      { l: 'Promise the audit next year', odds: .5, win: { fx: { usersPct: 2 }, owe: { months: 12, k: 'audit' }, t: 'They sign on your promise, with a clause to leave if you miss it.' }, lose: { fx: { usersPct: -2, hype: -2 }, t: 'Their security team says no. They tell their partners why.' } },
      { l: 'Stay out of Europe for now', fx: { morale: 3, usersPct: -1 }, t: 'The team stays focused on the US. One big logo goes to a rival.' }] },
  { title: 'US hours are wearing the team down', sec: 'aiglobal',
    text: 'Your best stores are in California, so your support team works until 4 a.m. India time. Two people have asked to move to day shifts.', c: [
      { l: 'Hire a small team in the US', fx: { cash: -1800000, morale: 6 }, t: 'Expensive, and paid in dollars. Nights in Bengaluru are quiet again.' },
      { l: 'Rotate night shifts with extra pay', fx: { morale: -3, cashPct: -1, usersPct: 1 }, t: 'Fair, and tiring. Customers get answers at any hour.' },
      { l: 'Let the AI handle nights, people check in the morning', odds: .6, win: { fx: { morale: 5 }, t: 'Nobody notices the difference.' }, lose: { fx: { usersPct: -4, hype: -3 }, t: 'One bad night answer goes viral among store owners.' } }] },

  // ---- insurtech and wealth ----
  { title: 'The regulator flags your sales screen', sec: 'insure',
    text: 'IRDAI says your "Buy in 2 minutes" screen hides the exclusions. You have thirty days to respond.', c: [
      { l: 'Redesign it so every exclusion is on screen', fx: { usersPct: -4, hype: 3 }, t: 'Fewer people buy on impulse. Complaints fall almost to zero.' },
      { l: 'Argue that the exclusions are one tap away', odds: .4, win: { fx: { hype: 1 }, t: 'The regulator accepts a small change.' }, lose: { fx: { cash: -1500000, hype: -6 }, t: 'A penalty, and a news story about hidden exclusions.' } },
      { l: 'Pause sales on that screen while you fix it', fx: { usersPct: -2, cashPct: -2, morale: 2 }, t: 'A quiet month. The team rebuilds it properly.' }] },
  { title: 'A big bank wants to sell your policies', sec: 'insure',
    text: 'A national bank wants to offer your policies to its customers at every branch. It wants 30% of every premium and its own branding on the app.', c: [
      { l: 'Sign the bank deal', fx: { usersPct: 9, cashPct: -3, hype: -2 }, t: 'Policies sell across the country. Customers think they bought from the bank.' },
      { l: 'Offer it only for one product', fx: { usersPct: 4, cashPct: -1 }, t: 'A smaller deal you can learn from.' },
      { l: 'Keep selling only under your name', fx: { morale: 3, hype: 2 }, t: 'Slower, and every customer knows who you are.' }] },
  { title: 'Markets fall 15% in a month', sec: 'insure',
    text: 'Your first-time savers are watching their mutual fund balances drop. Many have never seen a market fall before, and the withdrawal button is getting a lot of taps.', c: [
      { l: 'Call every saver yourselves', fx: { morale: -4, hype: 4, usersPct: -1 }, t: 'Exhausting. Most stay, and some invest more.' },
      { l: 'Send one calm email with the long-term chart', fx: { usersPct: -4 }, t: 'Cheap and sensible. A lot of people withdraw anyway.' },
      { l: 'Pause new fund sales until markets settle', fx: { usersPct: -2, hype: -2, cashPct: 1 }, t: 'Nobody new loses money with you this month. Growth stops.' }] },

  // ---- games and creators ----
  { title: 'A partner wants to add cash contests', sec: 'gaming',
    text: 'A sponsor offers big money to add contests where players pay to enter and win cash. Real-money games are banned in India, but he says calling them "rewards" is fine.', c: [
      { l: 'Say no', fx: { morale: 2 }, t: 'You lose the sponsor. The team is relieved.' },
      { l: 'Run free contests with sponsored prizes instead', fx: { cash: -800000, usersPct: 4 }, t: 'Legal, popular and expensive.' },
      { l: 'Add the "rewards" quietly', odds: .3, win: { fx: { usersPct: 10, cashPct: 3 }, t: 'Nobody notices, for now.' }, lose: { fx: { hype: -15, usersPct: -10 }, t: 'The app is pulled from the store while the ministry investigates.' } }] },
  { title: 'Your hit series is ending', sec: 'gaming',
    text: 'Your most popular story has three episodes left. Half your paying listeners came for it.', c: [
      { l: 'Make a spin-off with the same characters', fx: { cash: -1200000, usersPct: 3 }, t: 'Fans follow the characters. Fewer than you hoped.' },
      { l: 'Bet on a brand-new title', odds: .4, win: { fx: { usersPct: 12, hype: 8 }, t: 'A new hit. The studio has proved it is more than one story.' }, lose: { fx: { usersPct: -6 }, t: 'The new title never takes off. Listeners drift away.' } },
      { l: 'Stretch the season with extra episodes', fx: { usersPct: 2, hype: -4 }, t: 'Coins keep coming. Reviews say the story has lost its way.' }] },
  { title: 'A big creator wants a share of every coin', sec: 'gaming',
    text: 'A creator with ten million followers will promote you for a month in exchange for 30% of the coins her fans spend.', c: [
      { l: 'Give her the 30%', fx: { usersPct: 8, cashPct: -2 }, t: 'A flood of new listeners, and a large share going to her.' },
      { l: 'Offer a fixed fee instead', fx: { cash: -1500000, usersPct: 4, hype: 5 }, t: 'She agrees to a shorter campaign.' },
      { l: 'Grow without her', fx: { morale: 1 }, t: 'Slower, and every coin is yours.' }] },

  // ---- drones and defence tech ----
  { title: 'A tender wants the lowest price', sec: 'deeptech',
    text: 'A state police force wants 40 drones. The tender goes to the lowest price that passes the trial.', c: [
      { l: 'Bid low to win the volume', odds: .6, win: { fx: { usersPct: 10, cashPct: -3 }, t: 'You win, at a margin that hurts. Forty drones in service is a reference every buyer asks for.' }, lose: { fx: { cashPct: -1, hype: -2 }, t: 'A rival bids even lower.' } },
      { l: 'Bid on quality and longer warranty', odds: .3, win: { fx: { usersPct: 8, hype: 6 }, t: 'The committee writes a quality clause in. You win at a healthy price.' }, lose: { fx: { morale: -3 }, t: 'The lowest price wins, as the rules said it would.' } },
      { l: 'Skip it and wait for a better tender', fx: { morale: 2, hype: -1 }, t: 'The team keeps working on the next model.' }] },
  { title: 'An export enquiry from abroad', sec: 'deeptech',
    text: 'A disaster agency in Southeast Asia wants twenty drones, paid in dollars. You need an export licence first, and the order is half your yearly revenue.', c: [
      { l: 'Apply for the licence and take the order', odds: .7, win: { fx: { cash: -800000, usersPct: 6, hype: 6 }, t: 'The licence comes through. Your first dollar order flies out.' }, lose: { fx: { cash: -800000, morale: -3 }, t: 'The licence takes too long. They buy elsewhere.' } },
      { l: 'Decline and focus on Indian tenders', fx: { morale: 2 }, t: 'One less thing to manage. The dollars go to someone else.' },
      { l: 'Sell through an exporter who holds a licence', fx: { usersPct: 3, cashPct: -1 }, t: 'Fast and simple. The exporter keeps a big share.' }] },
  { title: 'The ministry has not paid for nine months', sec: 'deeptech',
    text: 'You delivered thirty drones to a ministry last year. The payment is still "under process". Salaries are due.', c: [
      { l: 'Borrow against the order', fx: { cashPct: 5 }, later: 'ministryInterest', t: 'The bank lends against the government order. Interest starts now.' },
      { l: 'Wait and cut costs', fx: { cashPct: -2, morale: -4 }, later: 'lateClientPays', t: 'A tight few months. The money will come, eventually.' },
      { l: 'Pause production until you are paid', fx: { usersPct: -4, morale: -2, cashPct: 1 }, t: 'Cash holds. Other buyers hear that you paused.' }] },
];
