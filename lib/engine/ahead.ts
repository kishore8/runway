/*
 * The price of winning: what happens to a company that has been far ahead for too long.
 *
 * One rule for everybody. A company is ahead when it made money last month and has a year and a half of costs in the
 * bank; more ahead when it also holds most of its city, or has driven a rival out. After six months of that, the world
 * starts to notice: an inquiry, a law, a rival made of your own people. The further ahead, the harder and the more often.
 * A company is left alone in any month it is not ahead.
 *
 * Nothing here can be waved away for free, and nothing takes everything: the most a card costs is CAP of the bank.
 *
 * Pure rules: systems/the-market.ts asks them once a month. The desk uses the same level for events aimed at the strongest.
 */
export type Books = { /** last month's result, and what the month cost */ net: number; costs: number; cash: number; /** districts held at home, and rivals driven out */ held: number; crowns: number };
export const BANK = 18, AFTER = 6, CAP = 0.22;
/** 0: not ahead. 1: safe for a year and a half. 2: and holds most of a city. 3: and has driven a rival out. */
export function levelOf(b: Books): 0 | 1 | 2 | 3 {
  if (!(b.net > 0) || !(b.costs > 0) || b.cash < b.costs * BANK) return 0;
  return b.crowns > 0 ? 3 : b.held >= 6 ? 2 : 1;
}
/** Months between one and the next. */
export const gap = (level: number) => (level >= 3 ? 5 : level === 2 ? 6 : 8);

export type CardId = 'inquiry' | 'walkout' | 'cap' | 'alliance' | 'outage' | 'audit' | 'supplier' | 'boredom';
export type Hard = { id: CardId; title: string; text: string; nomore: 1; ahead: 1; why: string; c: any[] };
type W = { co: string; rival: string; person: string; users: string; money: (n: number) => string; /** the size of a real bill for this company */ bill: number; cash: number; level: number; fight: boolean };
export const DECK: CardId[] = ['inquiry', 'walkout', 'cap', 'alliance', 'outage', 'audit', 'supplier', 'boredom'];

/** The next card: every one is met before any comes back, and the ones about the fight wait until there is one. */
export function nextCard(seen: CardId[], fight: boolean, roll: number): CardId {
  const can = DECK.filter((x) => fight || x !== 'alliance'), left = can.filter((x) => !seen.slice(-(can.length - 2)).includes(x));
  const pool = left.length ? left : can;
  return pool[Math.min(pool.length - 1, Math.floor(roll * pool.length))];
}
export function hardCard(id: CardId, w: W): Hard {
  const k = 1 + (w.level - 1) * 0.35, pay = (n: number) => Math.max(100_000, Math.round(Math.min(w.bill * n * k, w.cash * CAP) / 10_000) * 10_000), pc = (n: number) => Math.round(n * k);
  const spend = (n: number) => ({ cash: -pay(n) }), m = (n: number) => w.money(pay(n)), users = w.users;
  const mk = (title: string, text: string, c: any[]): Hard => ({ id, title, text, nomore: 1, ahead: 1, why: `Why now: ${w.co} has been far ahead for a long time. This happens to every company that is.`, c });
  /* a shift in the fight for the city, when there is one */
  const turf = (f: string, v: number) => (w.fight ? { turf: { f, v } } : {});
  switch (id) {
    case 'inquiry':
      return mk('The competition watchdog opens a file on you', `Eleven smaller companies signed the same complaint. It says ${w.co} is too big to compete with. It is not entirely wrong.`, [
        { l: `Fight it in court (${m(1.2)})`, odds: 0.5, win: { fx: { ...spend(1.2), hype: 6 }, t: 'Eight months, and the judge throws it out before lunch.' }, lose: { fx: { ...spend(1.2), usersPct: -pc(8), hype: -8 }, t: 'You lose, in public, and have to let customers leave with one tap. Many do.' } },
        { l: 'Agree to open your doors to smaller rivals', fx: { usersPct: -pc(5) }, ...turf('price', -8), pro: ['no court, and it is over this month'], t: 'Leaving you becomes easy. Some people had been waiting for easy.' },
        { l: 'Freeze your growth until they finish', fx: { hype: -pc(9), morale: -8 }, pro: ['you keep every customer and pay nobody'], t: 'No campaigns, no launches, no announcements. Your best people start looking at the clock.' },
      ]);
    case 'walkout':
      return mk('Four of your best people leave together', `They have a name, a logo and an investor. ${w.person ? `${w.person} knew, and could not find a way to tell you. ` : ''}They built half of what you sell, and they know which half is held together with tape.`, [
        { l: `Outbid their investor to bring them back (${m(1)})`, fx: { ...spend(1), morale: -7 }, pro: ['the new company never opens'], con: ['everyone else learns what leaving is worth'], t: 'They come back on Monday, richer, and a little embarrassed.' },
        { l: 'Invest in them', odds: 0.45, win: { fx: { ...spend(0.5), hype: 7 }, t: 'You own a piece of the only company you were afraid of.' }, lose: { fx: { ...spend(0.5), usersPct: -pc(6) }, t: 'They take the money, and then your customers.' }, pro: ['half the price of buying them back'] },
        { l: 'Let them go, and rebuild', fx: { morale: -pc(9), usersPct: -pc(3) }, ...turf('product', -9), pro: ['costs no money'], t: 'For three months every meeting starts with: who used to do this?' },
      ]);
    case 'cap':
      return mk('A new law caps what you may charge', 'The minister said it on television, holding your price list. It applies to anyone with more than a fifth of a market, which is you, and only you.', [
        { l: 'Charge the new price', shock: { pct: pc(8), months: 6 }, fx: { hype: 5 }, pro: ['the minister moves on, and customers like it'], t: 'You smile in the photograph. Finance does not.' },
        { l: 'Split the business in two to stay under the line', fx: { ...spend(0.8), morale: -pc(8) }, pro: ['your prices survive'], t: 'Two logos, two payrolls, one very confused receptionist.' },
        { l: 'Ignore it until somebody makes you', odds: 0.4, win: { fx: {}, t: 'The minister changes jobs in the spring. So does the law.' }, lose: { fx: { ...spend(1.8), hype: -pc(10) }, t: 'Somebody makes you.' }, pro: ['nothing changes, if you are lucky'] },
      ]);
    case 'alliance':
      return mk('Your rivals have stopped fighting each other', `${w.rival} and three smaller ones now share one warehouse, one app and one aim. There is a photograph of them all laughing. You are the joke.`, [
        { l: 'Pay the weakest one to leave the group', fx: spend(1.1), pro: ['the group falls apart by Friday'], con: ['they will all know you can be made to pay'], t: 'He takes the call in the car park, and then he takes the money.' },
        { l: 'Hold a price they cannot match together', fx: { morale: -4 }, shock: { pct: pc(7), months: 4 }, ...turf('price', 9), pro: ['you win the districts that want price'], t: 'Four companies agree on everything except who pays for this.' },
        { l: 'Carry on as if it were nothing', fx: { usersPct: -pc(3) }, ...turf('name', -10), pro: ['no money spent'], t: 'It is not nothing.' },
      ]);
    case 'outage':
      return mk('You have grown past what you built', `At 8:14 this evening everything stopped, for everybody. The part that broke was written in a week, for two hundred ${users}, by you.`, [
        { l: `Stop new work for ten weeks and rebuild it (${m(1.1)})`, fx: { ...spend(1.1), morale: -6 }, pro: ['it does not happen again'], t: 'Ten weeks of work that no customer will ever notice, which is the point.' },
        { l: 'Patch it, and watch it like a pan of milk', odds: 0.5, win: { fx: { morale: -5 }, t: 'It holds. Nobody breathes near it.' }, lose: { fx: { usersPct: -pc(9), hype: -9 }, t: 'It goes again on the busiest day of the year.' }, pro: ['no money'] },
        { l: `Stop taking new ${users} until it is safe`, fx: { usersPct: -pc(3), hype: -pc(8) }, pro: ['the ones you have are safe, and nobody works a weekend'], t: 'There is a waiting list. Your rival offers to help with it.' },
      ]);
    case 'audit':
      return mk('The tax office has read about you too', 'A very polite man with a very large bag will need a room, a table and six years of receipts. He says he admires what you have built.', [
        { l: `Settle today (${m(0.9)})`, fx: spend(0.9), pro: ['he closes the bag'], con: ['you pay for things you probably did right'], t: 'You sign. He asks for a photograph with the team.' },
        { l: 'Open every drawer', odds: 0.55, win: { fx: { morale: -7, hype: 4 }, t: 'Four months, and he finds one mistake, in your favour.' }, lose: { fx: { ...spend(1.7), morale: -7 }, t: 'He finds the year everyone was too busy to file.' }, pro: ['nothing to pay, if the books are right'], con: ['your finance team does nothing else for months'] },
        { l: 'Bring in the most expensive lawyer in the country', fx: { ...spend(0.5), hype: -pc(8) }, pro: ['a much smaller bill'], t: 'It works, and it looks exactly like what it is.' },
      ]);
    case 'supplier':
      return mk('Your biggest supplier has done the sums', 'You are a third of everything they sell. They have noticed that they are all of what you buy. The new contract is one page long.', [
        { l: 'Sign it', shock: { pct: pc(9), months: 6 }, pro: ['nothing stops, not for a day'], t: 'He lends you his pen.' },
        { l: `Build your own supply (${m(1.2)})`, fx: { ...spend(1.2), morale: -4 }, pro: ['nobody can do this to you again'], t: 'It is harder than it looked, which is what he said it would be.' },
        { l: 'Switch to three smaller ones this month', fx: { usersPct: -pc(5), hype: -4 }, ...turf('service', -8), pro: ['the same cost as today'], t: 'Three small suppliers are late in three different ways.' },
      ]);
    default:
      return mk('Nobody here is frightened any more', 'A meeting about the new coffee machine ran for two hours. The last thing you launched was in a different season. Someone said, kindly, that this is what success feels like.', [
        { l: 'Cut the comfortable half of every budget', fx: { morale: -pc(12), hype: 5 }, pro: ['people start arguing about the product again'], t: 'It is quieter, and faster, and nobody mentions the coffee machine.' },
        { l: `Bet big on something new (${m(1.3)})`, odds: 0.45, win: { fx: { ...spend(1.3), usersPct: 12, hype: 10 }, t: 'It works, and the building is loud again.' }, lose: { fx: { ...spend(1.3), morale: -8 }, t: 'It does not work. At least everybody is awake.' }, pro: ['the old feeling is back in the room'] },
        { l: 'Let people enjoy it', fx: { usersPct: -pc(4) }, ...turf('product', -8), pro: ['the team is happy, and it costs no money'], t: 'They do enjoy it. So does everyone who is catching up.' },
      ]);
  }
}
