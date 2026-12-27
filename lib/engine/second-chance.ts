/*
 * The last way back, before a company ends.
 *
 * Two endings used to arrive with only a warning the founder could not answer. Six months of a worn-out team brought a
 * message, and three months later the game was over, often with years of cash in the bank. And a share price that halved
 * brought a line of red text, and one bad quarter later the board had removed the founder: a third of careful founders who
 * listed were gone within two years of the best day of their company.
 *
 * Now each asks once, while there is still time. Every way back costs something the company will feel, and doing nothing is
 * allowed. It does not come round again for a year and a half, so it is a second chance and not a habit.
 *
 * Pure: no state, no dice. systems/second-chance.ts reads the company and applies the answer.
 */
/** Months between two chances for a worn-out team, and quarters between two for a board. */
export const TEAM_AGAIN = 18, BOARD_AGAIN = 6;
/** A quarter counts as weak when the shares close below this part of the listing price; two in a row and the board acts. */
export const WEAK_AT = 0.45;

type Money = (v: number) => string;
export type Way = { l: string; fx?: Record<string, number>; board?: number; levB?: number; back?: Back; odds?: number; win?: Out; lose?: Out; pro?: string[]; con?: string[]; t?: string };
type Out = { fx?: Record<string, number>; back?: Back; t: string };
/** What an answer to the board does: the share price in percent, quarters of patience, and a seat for their person. */
export type Back = { px?: number; wait?: number; seat?: number };

/** `month` is one month of salaries, `who` the person who asks, `board` whether the company has investors on one. */
export function teamCard(x: { who: string; month: number; cash: number; board: boolean; money: Money }) {
  const pay = Math.round(Math.max(20000, Math.min(x.month * 1.2, x.cash * 0.4)) / 1000) * 1000;
  return {
    title: 'The lights are on and nobody is home',
    text: `${x.who} shuts the door before speaking. Six months like this. People do the work, and go home, and that is all. “If nothing changes, it ends with you, not with the company.”`,
    learn: 'Burnout ends companies that still have money. Rest is a cost like any other, and it is cheaper early.',
    c: [
      { l: 'Close for two weeks. Everyone, phones off', fx: { usersPct: -8, hype: -5, morale: 27 }, t: 'The first two days people still check their phones. By the second week somebody has learned to swim.' },
      { l: `Bring in extra hands and give back the weekends (${x.money(pay)})`, fx: { cash: -pay, morale: 20 }, t: 'Strangers sit at half the desks. The people who built this go home while it is light.' },
      { l: x.board ? 'Step back, and let the board pick who runs the next quarter' : 'Step back, and let your deputy run the next quarter', fx: { morale: 18, hype: -4, ...(x.board ? {} : { usersPct: -3 }) }, ...(x.board ? { board: -10 } : {}), t: 'You sleep for eleven hours. When you come back, two meetings have moved and one decision was better than yours.' },
      { l: 'Say it is nearly over, and keep going', odds: 0.3, win: { fx: { morale: 15 }, t: 'A big order lands the same week. For once the timing is kind.' }, lose: { fx: { morale: -5 }, t: 'They have heard it before. So have you.' }, pro: ['no money, and no customer notices'], con: ['nothing about the work changes'] },
    ] as Way[],
  };
}

/** `fall` is how far the shares are under the listing price, in percent. */
export function boardCard(x: { who: string; fall: number; cash: number; money: Money }) {
  const buy = Math.round(Math.max(1e6, x.cash * 0.18) / 1e5) * 1e5;
  return {
    title: 'The board has asked you to leave the room',
    text: `The shares are ${x.fall}% below the price people paid on listing day. You wait in the corridor. When ${x.who} opens the door, the question is what you will do about it. One more quarter like this and they will vote.`,
    learn: 'A listed founder can be removed by the shareholders. Before that happens there is usually one meeting where the founder can still offer something.',
    c: [
      { l: `Buy back shares (${x.money(buy)})`, fx: { cash: -buy }, back: { px: 24 }, pro: ['fewer shares, so each is worth more'], con: ['money that cannot go into the business'], t: 'The price climbs the same morning. A columnist asks what else the money could have built.' },
      { l: 'Give a seat to somebody they trust', fx: { morale: -4 }, back: { seat: 1, wait: 2 }, pro: ['two more quarters to turn it round'], con: ['one more vote in the room that is not yours'], t: 'She has run three companies bigger than this one. She is polite, and she reads everything.' },
      { l: 'Put profit first: halve marketing until the price is back', fx: { hype: -6 }, levB: 0.5, back: { px: 8, wait: 1 }, pro: ['the board gives it a quarter to work'], con: ['fewer new customers'], t: 'The numbers get smaller and cleaner. Sales watches the phone.' },
      { l: 'Tell them the price is wrong and the company is right', odds: 0.4, win: { fx: { hype: 6 }, back: { px: 14, wait: 1 }, t: 'You show them the customers, not the chart. Two of them buy shares on the way out.' }, lose: { fx: { morale: -5 }, t: 'Nobody argues. That is how you know.' }, pro: ['costs no money, and gives nothing away'] },
    ] as Way[],
  };
}
