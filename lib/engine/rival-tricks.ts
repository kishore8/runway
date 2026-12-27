/*
 * More of what a rival tries the month before a showdown.
 *
 * There were three tricks, so by the fifth year the founder had met each of them several times. These five are asked first
 * when they have not been seen, and after that the one seen longest ago comes round.
 *
 * Same shape and rules as `trick` in founder-moves.ts: `turf` moves every district that wants that thing. Pure.
 */
export type MoreId = 'free' | 'plan' | 'supply' | 'award' | 'copy';
export const MORE: MoreId[] = ['free', 'plan', 'supply', 'award', 'copy'];
type Side = { rival: string; person: string; users: string; money: (n: number) => string; pay: number };

/** The next trick: one never seen, or else the one seen longest ago. `u` is a number in [0,1). */
export function nextTrick<T extends string>(all: T[], seen: string[], u: number): T {
  const fresh = all.filter((x) => !seen.includes(x));
  if (fresh.length) return fresh[Math.min(fresh.length - 1, Math.floor(u * fresh.length))];
  return all.slice().sort((a, b) => seen.lastIndexOf(a) - seen.lastIndexOf(b))[0];
}

export function moreTrick(id: MoreId, w: Side): { title: string; text: string; nomore: 1; why: string; c: any[] } {
  const card = (title: string, text: string, c: any[]) => ({ title, text, c, nomore: 1 as const, why: `Why now: ${w.rival} comes for one of your districts soon, and this is how it begins.` });
  switch (id) {
    case 'free':
      return card(`${w.rival} is giving it away for three months`, `No catch, says the poster. Your ${w.users} have started asking why you charge. Nobody can afford this for long, and that includes ${w.rival}.`, [
        { l: `Match it for the ones who ask (${w.money(w.pay)})`, fx: { cash: -w.pay }, turf: { f: 'price', v: 5 }, pro: ['nobody leaves over a poster'], con: ['people learn to ask'], t: 'It costs less than you feared. Then the word gets round.' },
        { l: 'Keep your price, and say what it pays for', fx: { usersPct: -3, hype: 3 }, turf: { f: 'service', v: 5 }, pro: ['the ones who stay know why'], t: 'You lose the ones who only ever wanted the poster.' },
        { l: 'Wait for the bill to reach them', odds: 0.5, win: { fx: { usersPct: 4 }, t: 'In the seventh week the poster comes down, at night.' }, lose: { fx: { usersPct: -5 }, turf: { f: 'price', v: -7 }, t: 'Somebody has lent them the money to go on.' }, pro: ['nothing spent'], con: ['if they can afford it, you find out last'] },
      ]);
    case 'plan':
      return card(`Somebody has sent you ${w.rival}’s plan`, 'It came with no name on it. Forty pages, this month’s date, and every district marked in red. It could be real. It could be what they want you to read.', [
        { l: 'Read it, and move your people tonight', odds: 0.55, win: { fx: { morale: -3 }, turf: { f: 'product', v: 9 }, t: 'It was real. They arrive to find you already there.' }, lose: { fx: { morale: -6 }, turf: { f: 'service', v: -8 }, t: 'It was written for you. Everyone is in the wrong place on Monday.' }, pro: ['you could be a month ahead'], con: ['you could be exactly where they want you'] },
        { l: 'Send it back, unread', fx: { morale: 6 }, turf: { f: 'product', v: -3 }, pro: ['your people see it'], con: ['you go in blind'], t: `The founder of ${w.rival} rings, and for once has nothing prepared to say.` },
        { l: 'Find out who sent it', fx: { hype: -3, usersPct: -1 }, turf: { f: 'name', v: 5 }, pro: ['you learn who is talking'], con: ['it takes weeks you do not have'], t: 'It was somebody they had just let go. You hire a lawyer, and then you hire him.' },
      ]);
    case 'supply':
      return card(`${w.rival} has paid the people you depend on to be slow`, 'Nobody says it. Everything you ordered is simply late, politely, with an apology that uses the same words each time.', [
        { l: `Pay for the fast lane too (${w.money(w.pay)})`, fx: { cash: -w.pay }, turf: { f: 'service', v: 4 }, pro: ['nobody outside notices anything'], con: ['now there is a price for it'], t: 'It arrives the next morning, with a smile.' },
        { l: 'Switch to somebody new this week', fx: { morale: -6, usersPct: -1 }, pro: ['nobody can do this to you again'], t: 'Nine days of chaos, and then a supplier who is afraid of losing you.' },
        { l: 'Tell your customers why it is late', odds: 0.6, win: { fx: { hype: 7 }, turf: { f: 'name', v: 6 }, t: 'They are angry, and not with you.' }, lose: { fx: { usersPct: -4, hype: -3 }, t: 'They do not care whose fault it is.' }, pro: ['if they believe you, it turns round'], con: ['if they do not, you sound like an excuse'] },
      ]);
    case 'award':
      return card(`${w.rival} has won the prize you always win`, 'They thanked you from the stage, by name, for “showing everyone how it used to be done”. The photograph is very good.', [
        { l: 'Send flowers, and make sure it is seen', fx: { hype: 5, morale: -3 }, turf: { f: 'name', v: 3 }, pro: ['people like a good loser'], con: ['your own team does not'], t: 'The card is quoted more often than the speech.' },
        { l: 'Show the team the speech, twice', fx: { morale: 6, hype: -4 }, turf: { f: 'product', v: 5 }, pro: ['nobody goes home early this month'], t: 'Somebody prints the sentence and hangs it over the coffee machine.' },
        { l: `Put on a bigger evening of your own (${w.money(w.pay)})`, fx: { cash: -w.pay, hype: 8 }, pro: ['the whole trade comes'], con: ['everybody knows why you did it'], t: 'The food is excellent. They come too, and stay late.' },
      ]);
    default:
      return card(`${w.rival} has copied what you launch next month`, `Same idea, same promise, three weeks early. ${w.person ? w.person + ' has gone very quiet.' : 'Somebody in your building has gone very quiet.'}`, [
        { l: 'Launch now, unfinished', odds: 0.5, win: { fx: { usersPct: 5, morale: -4 }, turf: { f: 'product', v: 5 }, t: 'It creaks, and it is first.' }, lose: { fx: { hype: -7, morale: -5 }, turf: { f: 'product', v: -5 }, t: 'It is first, and it falls over in front of everybody.' }, pro: ['you could still be first'], con: ['the team will not sleep, and it may not hold'] },
        { l: 'Finish it properly, and be second', fx: { usersPct: -2, morale: 3 }, turf: { f: 'product', v: 4 }, pro: ['it works on the first day'], t: 'Theirs breaks in the second week. Yours arrives in the fourth.' },
        { l: 'Drop it, and spend the month on the customers you have', fx: { morale: -4 }, turf: { f: 'service', v: 7 }, pro: ['the ones you have feel it'], con: ['half a year of somebody’s work goes in a drawer'], t: 'The drawer is labelled. Nobody opens it for a while.' },
      ]);
  }
}
