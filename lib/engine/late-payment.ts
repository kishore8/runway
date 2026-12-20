/*
 * The month the biggest customer pays late.
 *
 * The garage had charm and no danger: 35 of 36 scripted founders reached the campus, including the ones who
 * barely played. This is its one scare. It comes once, from the seventh month, when there is finally a customer
 * large enough to hurt, and there is no free answer: take less money now, risk the customer, or risk the month.
 *
 * Data only. The engine plays it once (core.ts, drawCard).
 */
export const ID = 'g_latepay', FROM_MONTH = 7;
export const CARD = {
  id: ID, scare: 1,
  title: 'Your biggest customer has not paid',
  text: 'The invoice was due on the 1st. It is the 20th, rent is due next week, and their accounts person has stopped answering your calls. It is about a third of the money you were counting on this month.',
  learn: 'More young companies are finished by a customer who pays late than by one who never buys. The ones that last agree payment terms before the work starts, and chase on day one, not day twenty.',
  c: [
    { l: 'Go to their office and offer 10% off for payment this week', fx: { cashPct: -4, hype: -2 },
      t: 'They pay on Friday, less the discount. Their accounts team now knows you will take less for speed.' },
    { l: 'Stop all work for them until they pay', odds: 0.5,
      win: { fx: { hype: 2 }, t: 'The payment arrives in three days, with an apology from their founder.' },
      lose: { fx: { cashPct: -12, usersPct: -10 }, t: 'They pay half and move to a rival. The other half becomes a lawyer’s letter you cannot afford to send.' } },
    { l: 'Wait. They have always paid before', odds: 0.45,
      win: { fx: { morale: -2 }, t: 'It arrives on the 9th of next month. You paid the rent from your own savings and did not sleep much.' },
      lose: { fx: { cashPct: -30, morale: -6 }, t: 'It never arrives in full. You cover a month of costs with money the company does not have.' } },
  ],
};
/** Whether the scare is due: once, in the garage, from the seventh month, and only while there is cash to lose. */
export const due = (x: { phase: string; month: number; cash: number; used: string[] }) => x.phase === 'garage' && x.month >= FROM_MONTH && x.cash > 0 && !x.used.includes(ID);
