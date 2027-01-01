/* A letter that has come before, in other words.

   Festivals, a rival's plans, a rival that studied you: these come round for as long as the company lasts, and they came
   in exactly the same words each time. What a letter asks and what each answer does stay as they are, so nothing here
   moves a figure. From the second time it has another heading and begins with the last time: what the founder said, or
   what came of it. The first time it is untouched.

   Words only. Counted and applied in systems/letters-again.ts. */
export type Seen = { n: number; l?: string; at?: number };
export type W = {
  co: string;
  rival: string;
  /** last time's answer, without the price */ said: string;
  ago: string;
  /** how the founder's readings of the rival have gone */ reads?: { n: number; ok: number };
};
type Say = (w: W, x: string) => { title: string; open: string };
type Kind = {
  re: RegExp;
  /** what the letter is about: a festival, a building; part of what makes it the same letter */ about: boolean;
  says: Say[];
};
const did = (w: W, yes: string, no: string) => (w.said ? yes : no);

export const KINDS: Record<string, Kind> = {
  season: {
    re: /^(.+) is coming: demand up to (\d+%.*)$/,
    about: true,
    says: [
      (w, x) => ({
        title: `${x} again, and the diary is open`,
        open: did(
          w,
          `Last time it was “${w.said}”. Somebody has kept the folder.`,
          'Nobody can find what was decided last time.',
        ),
      }),
      (w, x) => ({
        title: `Who is working over ${x}?`,
        open: did(
          w,
          `The rota is being written and everybody remembers “${w.said}”.`,
          'The rota is being written, and everybody has a cousin getting married.',
        ),
      }),
      (w, x) => ({
        title: `${x} is nearly here, and the suppliers know it`,
        open: did(
          w,
          `They have raised their prices early this time. They remember “${w.said}” too.`,
          'They have raised their prices early this time.',
        ),
      }),
      (w, x) => ({
        title: `Another ${x}`,
        open: did(
          w,
          `The new people ask what happens. The old ones say “${w.said}”, all at once.`,
          'The new people ask what happens. The old ones look at each other.',
        ),
      }),
    ],
  },
  plot: {
    re: /^(.+) is planning something$/,
    about: false,
    says: [
      (w, x) => ({
        title: `${x} has gone in and out of the same hotel four times`,
        open: w.reads?.n
          ? `You have read them right ${w.reads.ok} time${w.reads.ok === 1 ? '' : 's'} out of ${w.reads.n}.`
          : 'The last one came to something.',
      }),
      (w, x) => ({
        title: `Somebody at ${x} talks too much`,
        open: 'A driver, a cousin and a printer have each told your people something.',
      }),
      (w, x) => ({
        title: `What ${x} was seen doing`,
        open: did(
          w,
          `Last time you went with “${w.said}”. They know you are watching now.`,
          'They know you are watching now.',
        ),
      }),
      (w, x) => ({
        title: `${x} is up to something, and nobody agrees what`,
        open:
          w.reads?.n && w.reads.ok * 2 < w.reads.n
            ? 'Your people have stopped betting on it.'
            : 'There is a sheet of paper in the canteen with people’s guesses on it.',
      }),
    ],
  },
  studied: {
    re: /^(.+) has studied you$/,
    about: false,
    says: [
      (w, x) => ({
        title: `${x} knows what you will do next`,
        open: did(
          w,
          `Last time you answered them with “${w.said}”. That is in their notes as well.`,
          'It is not the first time they have sat down with your last two years.',
        ),
      }),
      (w, x) => ({
        title: `${x} has a slide about you`,
        open: 'Somebody who was in the room sent a photograph of it. Your name is spelled right.',
      }),
      (w, x) => ({
        title: `A new person at ${x}, whose job is you`,
        open: did(
          w,
          `She started with “${w.said}” and worked backwards.`,
          'She has read everything you have ever said in public.',
        ),
      }),
    ],
  },
  copied: {
    re: /^(.+) copied your (.+)$/,
    about: false,
    says: [
      (w, x) => ({
        title: `${x} has built one too`,
        open: did(
          w,
          `The last time this happened you said “${w.said}”.`,
          'It is not the first thing of yours they have liked.',
        ),
      }),
      (w, x) => ({
        title: `There is another one like yours, at ${x}`,
        open: 'A customer sent you the picture and asked whether you had opened a branch.',
      }),
    ],
  },
  cut: {
    re: /^(.+) cut prices to win back customers$/,
    about: false,
    says: [
      (w, x) => ({
        title: `${x} is cheaper again`,
        open: did(w, `You have been here before, and said “${w.said}”.`, 'You have been here before.'),
      }),
      (w, x) => ({ title: `${x} has printed new price lists`, open: 'One was left, face up, on your reception desk.' }),
    ],
  },
  faster: {
    re: /^(.+) wants faster growth$/,
    about: false,
    says: [
      (w, x) => ({
        title: `${x} has the growth chart out again`,
        open: did(w, `Under it, in pencil, is your last answer: “${w.said}”.`, 'It is the same chart, a year longer.'),
      }),
      (w, x) => ({
        title: `${x} asks when it picks up`,
        open: 'Another company they backed has just doubled. They mention it twice.',
      }),
    ],
  },
  empty: {
    re: /^(.+) is running on empty$/,
    about: true,
    says: [
      (w, x) => ({
        title: `${x} is still here at ten at night`,
        open: did(w, `You have had this conversation. You said “${w.said}”.`, 'It is not the first time.'),
      }),
      (w, x) => ({
        title: `${x} sent something at four in the morning`,
        open: 'It was good work. That is what worries people.',
      }),
    ],
  },
};
/** An answer as somebody would say it later: no amounts, and not the whole plan. */
export const gist = (l: string) =>
  /^Raise marketing/.test(l)
    ? 'Raise marketing for it'
    : /^Run a season offer/.test(l)
      ? 'Run a season offer'
      : l
          .replace(/\s*[:(·].*\d.*$/, '')
          .replace(/\s+(to|for|at|of)?\s*[₹$£€]\s?\d.*$/, '')
          .trim();
/** Which letter this is, and who or what it is about. */
export function which(title: any): { kind: string; x: string; key: string } | null {
  const t = String(title || '');
  for (const kind in KINDS) {
    const m = KINDS[kind].re.exec(t);
    if (m) return { kind, x: m[1], key: KINDS[kind].about ? `${kind}:${m[1]}` : kind };
  }
  return null;
}
/** The same letter in other words; null the first time. */
export function reword(
  m: { title?: string; text?: string },
  seen: Seen | undefined,
  w: W,
): { title: string; text: string } | null {
  const k = which(m.title);
  if (!k || !seen || seen.n < 1) return null;
  const says = KINDS[k.kind].says,
    s = says[(seen.n - 1) % says.length](w, k.x);
  // what a heading told the founder in figures is not lost with it
  const more = k.kind === 'season' ? ` Demand goes up by as much as ${KINDS.season.re.exec(String(m.title))![2]}.` : '';
  return { title: s.title, text: `${s.open} ${String(m.text || '')}${more}` };
}
