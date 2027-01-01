/* Two investors want the same round.

   An offer used to wait in silence for the founder. Now, from the day a second one arrives, each investor knows about the
   other, and they move by themselves as the days of the month pass: the one behind raises, or puts a date on a better
   price, or cleans up the terms, or has had enough. What each will pay at most follows the company, measured on the
   thing that investor cares about, so a good month feeds the contest and a bad one ends it.

   Waiting is worth something, and it is not free. A price with a date on it goes back when the date has passed. An
   investor who has reached their limit leaves. The last one in the room knows they are alone, and says so with a lower
   number.

   How each of them behaves is their own (`temperOf`). It is never written beside them; it is in what they say.

   Pure: no dice and no game. systems/bidding.ts reads the company, keeps the contest on the round and says what
   happened. Times are in seconds of the game's clock: a month is 120, so a day is 4. */
export const DAY = 4;
/** Days between one investor's move and the next. */
export const GAP = 4 * DAY;
/** How long a dated price stands, and how long the last offers do. */
export const DATED = 9 * DAY, LAST = 12 * DAY, CALL = 5 * DAY;

export type Temper = 'hunter' | 'careful' | 'proud' | 'quiet';
export const TEMPERS: Temper[] = ['hunter', 'careful', 'proud', 'quiet'];
/** `h` is a number of their own that never changes. What they look at leans it: money people are careful, growth people hunt. */
export function temperOf(focus: string, h: number): Temper {
  const lean: Temper = focus === 'growth' || focus === 'market' ? 'hunter' : focus === 'margin' ? 'careful' : focus === 'team' ? 'proud' : 'quiet';
  return h % 5 < 2 ? lean : TEMPERS[h % 4];
}
export const SAYS: Record<Temper, string[]> = {
  hunter: ['I do not like losing. Ask anyone.', 'If I want something, I want it this week.'],
  careful: ['I read the last page first.', 'The price is one line. There are forty others.'],
  proud: ['I make an offer once. I mean it when I make it.', 'I have never been anybody’s second choice.'],
  quiet: ['Take your time. I will be here.', 'Call me when the others have finished talking.'],
};

export type Offer = {
  id: string; pre: number; amt: number; liq: number; part: number; ratchet: string; govt?: number;
  /** the price they came in with */
  base?: number;
  /** times they have been told about somebody else's price, and times they have raised */
  told?: number; rose?: number;
  /** a better price with a date on it */
  dated?: { pct: number; until: number; more?: 1 };
  /** the day they leave if it is not signed */
  until?: number;
  /** they have spoken up while in front */
  spoke?: 1;
  /** they have said this is as far as they go */
  done?: 1;
  /** the last thing they said */
  say?: string;
};
export type Who = { temper: Temper; /** 0 to 1: how good the company is at what they care about */ want: number };
export type Happened = { id: string; k: 'raise' | 'dated' | 'clean' | 'hold' | 'leave' | 'lapse' | 'alone' | 'last' | 'ultimatum'; to?: number; pct?: number };

const cl = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, Number.isFinite(v) ? v : a));
/** The most they would pay for this company today. */
export const limit = (o: Offer, w: Who) => Math.round((o.base || o.pre) * (1.03 + 0.25 * cl(w.want) + (w.temper === 'hunter' ? 0.04 : 0)));
export const unclean = (o: Offer) => o.liq > 1 || !!o.part || o.ratchet === 'full';
function price(o: Offer, pre: number) {
  const k = pre / o.pre;
  o.pre = Math.round(pre);
  o.amt = Math.round(o.amt * k);
}
function clean(o: Offer) { o.liq = 1; o.part = 0; o.ratchet = 'broad'; }
/** The price on the day: with a dated bonus that still stands. */
export const today = (o: Offer, clock: number) => (o.dated && clock <= o.dated.until ? Math.round(o.pre * (1 + o.dated.pct / 100)) : o.pre);

/** One investor answers a price that beats theirs. Changes the offer, and says what they did; `leave` means they are out. */
export function answer(o: Offer, w: Who, beat: number, clock: number): Happened {
  delete o.until;
  const top = limit(o, w), next = Math.max(o.pre * 1.02, beat * 1.03), id = o.id;
  if (w.temper === 'proud' && (o.rose || 0) >= 1) { o.say = 'You have shown my number around the city. I am out.'; return { id, k: 'leave' }; }
  if (w.temper === 'careful' && unclean(o)) { clean(o); o.rose = (o.rose || 0) + 1; o.say = 'Same price. Read the other thirty-nine lines again.'; return { id, k: 'clean' }; }
  if (next <= top) {
    o.rose = (o.rose || 0) + 1;
    if (w.temper === 'hunter' && !o.dated) {
      o.dated = { pct: 8, until: clock + DATED };
      price(o, next);
      o.say = 'That is my price. Sign by the date and it is a better one. After the date, it is not.';
      return { id, k: 'dated', to: o.pre, pct: 8 };
    }
    price(o, next);
    o.say = w.temper === 'quiet' ? 'All right. This much, then.' : 'We have been back to our partners. This is the new number.';
    return { id, k: 'raise', to: o.pre };
  }
  if (!o.done) { o.done = 1; o.say = 'I cannot go higher than this for the company you have today.'; return { id, k: 'hold' }; }
  if (w.temper === 'careful' || w.temper === 'quiet') return { id, k: 'hold' };
  o.say = 'Good luck with them. I mean that, mostly.';
  return { id, k: 'leave' };
}

/** What happens by itself when `GAP` has passed: dates run out, then the investor who is behind answers. */
export function turn(offers: Offer[], who: (id: string) => Who, clock: number): Happened[] {
  const out: Happened[] = [];
  for (const o of offers) if (o.dated && clock > o.dated.until) {
    const pct = o.dated.pct;
    delete o.dated;
    o.say = 'The date has gone, and so has that price.';
    out.push({ id: o.id, k: 'lapse', pct });
  }
  for (const o of offers) if (o.until && clock > o.until) {
    o.say = 'I said a date. It was not a figure of speech.';
    out.push({ id: o.id, k: 'leave' });
  }
  if (out.some((h) => h.k === 'leave')) return out;
  if (offers.length === 1) {
    const o = offers[0], low = (o.base || o.pre) * 0.97;
    if (o.pre > low * 1.005) {
      price(o, Math.max(low, o.pre * 0.94));
      o.say = 'I hear it is only the two of us now.';
      out.push({ id: o.id, k: 'alone', to: o.pre });
    }
    return out;
  }
  const order = offers.slice().sort((a, b) => today(a, clock) - today(b, clock)), best = order[order.length - 1];
  /* the one in front does not wait for ever to be chosen: some put a better price on an early answer, some a door */
  if (!best.spoke) {
    best.spoke = 1;
    const w = who(best.id);
    if (w.temper === 'hunter' && !best.dated) {
      best.dated = { pct: 8, until: clock + DATED };
      best.say = 'I am in front and I would like to stay there. Sign by the date and there is more. After it, there is not.';
      return [...out, { id: best.id, k: 'dated', to: best.pre, pct: 8 }];
    }
    if (w.temper === 'proud') {
      best.until = clock + DATED;
      best.say = 'You have my offer, and you have a date. I do not sit in waiting rooms.';
      return [...out, { id: best.id, k: 'ultimatum' }];
    }
    if (w.temper === 'careful' && unclean(best)) {
      clean(best);
      best.say = 'I would rather lose a clause than lose you.';
      return [...out, { id: best.id, k: 'clean' }];
    }
  }
  /* whoever is behind and still has something to say; the leader waits */
  const mover = order.slice(0, -1).find((o) => !o.done || who(o.id).temper === 'hunter' || who(o.id).temper === 'proud');
  if (mover) out.push(answer(mover, who(mover.id), today(best, clock), clock));
  return out;
}

/** Everybody's last offer, once the founder has asked for it. Nobody raises after this. */
export function lastOffers(offers: Offer[], who: (id: string) => Who): Happened[] {
  return offers.map((o) => {
    const w = who(o.id), top = limit(o, w), share = { hunter: 0.95, quiet: 0.75, careful: 0.6, proud: 0.85 }[w.temper],
      /* asked cold, people write down what they already said; it is being beaten that makes them find more */
      heat = [0.12, 0.6, 1][Math.min(2, o.rose || 0)];
    /* an investor who has been used to raise somebody else's price does not come to the last evening */
    if (w.temper === 'proud' && (o.told || 0) > 0) { o.say = 'You had my offer. Twice would be begging.'; return { id: o.id, k: 'leave' as const }; }
    const from = o.pre;
    price(o, Math.max(from, from + (top - from) * share * heat));
    if (w.temper === 'careful') clean(o);
    delete o.dated;
    delete o.until;
    o.done = 1;
    o.say = 'In the envelope. There is not another one.';
    return { id: o.id, k: 'last' as const, to: o.pre };
  });
}

/** Told about an offer that does not exist. They believe it unless the founder's word is poor, or they know who has gone. */
export function bluff(o: Offer, w: Who, word: number, gone: number): { caught: boolean; to?: number } {
  if (word < 0.4 || gone > 0 || w.temper === 'careful' || (w.temper === 'hunter' && !o.rose)) {
    o.say = 'I rang them. There is no such offer.';
    return { caught: true };
  }
  const to = Math.min(limit(o, w), w.temper === 'proud' ? o.pre : o.pre * 1.1);
  if (to > o.pre) { price(o, to); o.rose = (o.rose || 0) + 1; }
  o.say = to > o.pre ? 'Then I suppose I have to.' : 'Then you should take it.';
  return { caught: false, to: o.pre };
}
/** Asked for more days on a dated price: once, and for half of it. */
export function moreDays(o: Offer): boolean {
  if (!o.dated || o.dated.more) return false;
  o.dated = { pct: Math.round(o.dated.pct / 2), until: o.dated.until + 8 * DAY, more: 1 };
  o.say = 'Eight more days. Half the difference. That is me being nice.';
  return true;
}
