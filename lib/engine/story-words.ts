/*
 * Words that read the company.
 *
 * Many sentences were written once, for one kind of company, and then shown to all of them: a coffee roaster's first
 * hire was "a food technologist", a one-city company lost "two of its biggest markets", a runway was "1 months".
 * These are the small pure rules that make such a sentence fit the company it is shown to. They change words only,
 * never how often anything appears. tests/story-wording.test.ts has one test for each line a player saw.
 */

/** "1 month", "4 months": never "1 months", and never less than one. */
export function monthsOf(n: number): string {
  const m = Math.max(1, Math.round(n));
  return `${m} month${m === 1 ? '' : 's'}`;
}

/**
 * "Do we even need a round?" is asked of a company that made a profit in each of the last three months. If this month's
 * costs have since gone above revenue, it has months of cash again, and it said so whatever the number: "made a profit
 * with 211 months of cash". Seventeen years of cash is not a fact anyone acts on, so only a figure under two years is said.
 */
export const roundCash = (months: number) => (months < 24 ? `, with about ${monthsOf(months)} of cash at this month's costs` : '');

/** A city launch says how many people it won, and nothing when it won nobody: not "+0 users". */
export const launchGain = (gain: number, shown: string, unit: string) => (gain > 0 ? ` +${shown} ${unit}.` : '');

/* a job that is named after its team ("Settlement operations", "Customer care"): the person is "a ... hire" */
const TEAM = /(operations|sales|support|success|care|partnerships)$/i;
/* plural nouns inside a job name, so that the verb after the name can be found ("retail sales hire gets") */
const NOUNS = 'operations|sales|success|partnerships|approvals|admissions|accounts|claims|payments|systems|communications';

/**
 * The note on a first hire is written with the business type's name for the job. A company that calls the job
 * something else gets its own name: the title says "First head roaster", so the sentence cannot be about "your
 * first food technologist". `job` is the company's name for it, as it is written inside a sentence.
 */
export function ownJob(text: string, job: string): string {
  if (!job || text.toLowerCase().includes(job.toLowerCase())) return text;
  const m = new RegExp(`^(Your (?:first )?)(.+?) ((?!(?:${NOUNS})\\b)[a-z]+s) `).exec(text);
  /* a note in brackets belongs to the title: "customer success (night shift)" is "your first customer success hire" */
  const name = job.replace(/\s*\([^)]*\)$/, '');
  return m ? `${m[1]}${name}${TEAM.test(name) ? ' hire' : ''} ${m[3]} ${text.slice(m[0].length)}` : text;
}

/** The same for a first building: `base` is the business type's name for it, `own` is what this company calls it. */
export function ownPlace(text: string, base: string, own: string): string {
  if (!base || !own || base === own) return text;
  const b = base.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return text
    .replace(new RegExp(`\\b(Your own|Your first|The|the|Your|your) ${b}\\b`), (_m, a) => (/^y/i.test(a) ? (a[0] === 'Y' ? 'Your' : 'your') : a) + ' ' + own)
    .replace(new RegExp(`^${b}(?= (?:opens|moves)\\b)`), own);
}

/**
 * The side of the company the co-founder runs, the one that makes the product. A company that makes shoes, snacks or
 * face cream has no engineering team to carry; a hardware company does.
 */
export const makerSide = (grp: string, arch: string) => (grp === 'goods' && arch !== 'hardware' ? 'production' : 'engineering');

/**
 * Who "your biggest customer" is. Only a company that sells seats to clients has a customer whose seats can go.
 * Everyone else has a key account under the name its business uses (a partner, a retailer, a dealer), and what goes
 * with it is the people it brought. `word` is that name (accounts.ts), `unit` is "users" or "customers".
 */
export function bustWords(word: string, unit: string): { who: string; gone: string } {
  return word === 'client' ? { who: 'customer', gone: 'their seats are' } : { who: word, gone: `the ${unit} they brought you are` };
}
