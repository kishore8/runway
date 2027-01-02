/** Read-only campus priorities. Use the server's open messages and month count. */
type FocusState = {
  mi: number;
  morale: number;
  clim?: unknown;
  lowM?: number;
  ppl?: { id: string | number; n: string; gone?: unknown; pr?: { due: number; what: string } }[];
  inbox?: { id?: string; pid?: string | number; prDue?: unknown; c?: unknown; res?: unknown; ans?: unknown; exp?: number }[];
};

type Focus = {
  title: string;
  detail: string;
  action: 'inbox' | 'fin' | 'depts';
  messageId?: string;
  page?: 'people' | 'depts';
  link: string;
};

export function founderFocus(s: FocusState, runway: number, need?: { say: string; why: string }, energy?: { two: boolean; you: number; left: number } | null): Focus | null {
  /* with two numbers it is the founder's own that ends the run */
  const low = s.clim && s.morale <= 12 && !energy?.two ? s.lowM || 0 : 0;
  const cash: Focus = {
    title: runway < 1 ? 'Less than a month of cash' : 'Under 3 months of cash',
    detail: runway < 1 ? 'The bank holds less than one month of costs.' : 'At this pace the account is empty before the next quarter ends.',
    action: 'fin',
    link: 'Review finances',
  };
  if (runway < 1) return cash;
  if (energy?.two && energy.left)
    return {
      title: 'Your energy at ' + Math.floor(energy.you) + '/100',
      detail: energy.left + ' more ' + (energy.left === 1 ? 'month' : 'months') + ' at the bottom and you burn out.',
      action: 'depts',
      page: 'depts',
      link: 'See what wears you down',
    };
  if (low > 0) {
    const left = Math.max(1, 9 - low);
    return {
      title: 'Morale at ' + Math.floor(s.morale) + '/100',
      detail: 'At 12 or below for ' + left + ' more ' + (left === 1 ? 'month' : 'months') + ', burnout ends this run.',
      action: 'depts',
      page: 'depts',
      link: 'Check team health',
    };
  }
  const people = s.ppl || [];
  const pending = (s.inbox || [])
    .filter((m) => m.prDue && m.c && !m.res && m.ans == null && (m.exp == null || m.exp >= s.mi))
    .sort((a, b) => (a.exp ?? Infinity) - (b.exp ?? Infinity));
  for (const message of pending) {
    const person = people.find((p) => !p.gone && p.id === message.pid);
    if (person?.pr)
      return {
        title: person.n + ' is waiting',
        detail: 'You promised ' + person.pr.what + '.',
        action: 'inbox',
        messageId: message.id,
        link: 'Read message',
      };
  }
  if (runway < 3) return cash;
  const soon = people.find((p) => !p.gone && p.pr?.due === s.mi + 1);
  if (soon?.pr)
    return {
      title: 'Your promise to ' + soon.n,
      detail: 'Due next month · ' + soon.pr.what,
      action: 'depts',
      page: 'people',
      link: 'View people',
    };
  return need
    ? { title: need.say, detail: need.why, action: 'depts', page: 'depts', link: 'Review departments' }
    : null;
}

/** Advice always leads to a review screen. No money changes hands on the first tap. */
export function cashReview(hq: boolean, activeRound: boolean, listed: boolean) {
  const plan = '<button class="btn alt sm" data-act="finTab" data-v="plan">Review pricing and spending</button>';
  const round = hq && activeRound ? '<button class="btn alt sm" data-act="raise">Review current round</button>' : '';
  const note = round
    ? 'Check the round in progress before counting on new cash.'
    : hq && !listed
      ? 'Check your next funding milestone in the overview panel.'
      : '';
  return { buttons: plan + round, note };
}

/** Several obligations can share a single prerequisite. Show it once, and let
 * unrelated filings proceed while an earlier application is being reviewed. */
export function filingQueue(
  due: { id: string }[],
  firstMissing: (id: string) => string,
  pending: (id: string) => boolean,
  shown: string[] = [],
) {
  const seen = new Set(shown);
  const ready: string[] = [],
    waiting: string[] = [];
  for (const task of due) {
    const id = firstMissing(task.id);
    if (!id || seen.has(id)) continue;
    seen.add(id);
    (pending(id) ? waiting : ready).push(id);
  }
  return { ready, waiting };
}

const routine = new Set(['dsc', 'name', 'bank', 'post', 'gst', 'se', 'pt', 'fssai', 'lm', 'iec', 'esi', 'epf']);
export function quickFiling(country: string, id: string, cash: number, fee: number, available: boolean) {
  return country === 'in' && routine.has(id) && available && Number.isFinite(fee) && fee >= 0 && cash >= fee;
}
/** The routine steps that are ready and that the bank can pay for together, in order. One is not worth handing over. */
export function handOver(country: string, ready: string[], cash: number, fee: (id: string) => number, available: (id: string) => boolean) {
  const ids: string[] = [];
  let bill = 0;
  for (const id of ready) {
    const cost = fee(id);
    if (!quickFiling(country, id, cash - bill, cost, available(id))) continue;
    ids.push(id);
    bill += cost;
  }
  return ids.length > 1 ? { ids, bill } : null;
}
