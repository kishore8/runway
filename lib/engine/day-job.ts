/*
 * The side hustle: a founder who still has a job.
 *
 * Three rules, all from two numbers the engine keeps:
 *   1. While the job lasts, its salary arrives every month (S.jobPay, set when the company starts).
 *   2. Evenings are all the company gets, so it grows more slowly until the founder goes all in.
 *   3. It cannot last. From month 3 the manager finds the website: resign, go part-time, or say nothing. Saying
 *      nothing (or part-time) brings HR and the employment contract a few months later, and that ends the job either way.
 *      Opening the campus ends it too.
 *
 * S.flags.job holds the answer: undefined (still secret), 'hide', 'part', 'quit'. Pure: the caller passes the state.
 */
const SHARE: Record<string, number> = { hide: 1, part: 0.5, quit: 0 };

/** How much of the working week the day job still takes: 1 all of it, 0.5 part-time, 0 gone (or never there). */
export const jobShare = (s: any): number =>
  s?.origin === 'sidehustle' && s.phase === 'garage' && s.jobPay > 0 ? (SHARE[s.flags?.job] ?? 1) : 0;

/** This month's salary. */
export const jobSalary = (s: any): number => Math.round(((s?.jobPay || 0) * jobShare(s)) / 100) * 100;

/** Growth with only the evenings to work in. */
export const eveningsOnly = (s: any): number => 1 - 0.25 * jobShare(s);

/** The salary a founder starts on: a little over half of what the company costs to run, rounded like a payslip. */
export const startingSalary = (running: number): number => Math.round((running * 0.55) / 5000) * 5000;

/* The storyline. Built with the engine's helpers, like twists.ts. */
export function jobArcs(G: any) {
  const S = G.S, mi = () => S().mi || 0, fl = G.fl;
  return [
    { id: 'tw_job1', arc: ['The day job', 1, 2], when: () => jobShare(S()) > 0 && !fl('job') && mi() >= 3,
      title: 'Your manager has found your website',
      lines: [['vikram', 'Nice website. Your photo is on it. Is this why you leave at six on the dot?']],
      c: [
        { l: 'Resign today', fx: { morale: 7, hype: 3 }, pro: ['your days go into the company, so it grows faster'], con: ['your salary stops'], flag: { job: 'quit' }, t: 'You hand over your laptop at five. Tomorrow the whole day is yours, and so are all the bills.' },
        { l: 'Ask to work three days a week', fx: { morale: -2 }, pro: ['half your salary keeps coming', 'you get two working days back'], con: ['half your salary goes', 'HR will want it in writing'], flag: { job: 'part' }, t: 'He agrees, for now. HR will want to see what you are building.' },
        { l: 'Say it belongs to a cousin', fx: { morale: -6 }, pro: ['your full salary keeps coming'], con: ['still evenings only', 'he does not believe you'], flag: { job: 'hide' }, t: 'He nods slowly. The next morning he forwards you the employment policy with no message.' },
      ],
      learn: 'Many job contracts cover what you build outside office hours. Read yours before your first customer, not after.' },
    { id: 'tw_job2', arc: ['The day job', 2, 2], when: () => jobShare(S()) > 0 && ['hide', 'part'].includes(fl('job')) && G.ago('job') >= 3,
      title: 'HR has read your contract',
      text: 'It says anything you build while employed belongs to them. They want you to choose by Friday: them, or your company.',
      c: [
        { l: 'Resign, and pay a lawyer to clear the rights', fx: { cashPct: -7, morale: 4 }, con: ['your salary stops'], flag: { job: 'quit' }, t: 'Two letters and one long call. They sign a release. Every line of your product is yours, on paper.' },
        { l: 'Resign, and give them a small stake to let it go', fx: { own: -2, morale: 2 }, con: ['your salary stops'], flag: { job: 'quit' }, t: 'They take 2% and wish you luck. Your old employer now wants you to win.' },
        { l: 'Resign, and dare them to prove it', odds: 0.5,
          win: { fx: { morale: 6, hype: 3 }, flag: { job: 'quit' }, t: 'You built it on your own laptop, at night, and you can show it. They drop it.' },
          lose: { fx: { cashPct: -16, morale: -7 }, flag: { job: 'quit' }, t: 'One late-night commit came from the office network. You settle.' } },
      ],
      learn: 'Investors ask who owns the code. A signed release from your last employer is a five-minute answer. A dispute is a dead deal.' },
  ];
}
