// A short, replayable illustration inside the existing scene. No timers or input capture.
export type Deal = 'funding' | 'acquisition' | 'listing';
const drawings: Record<Deal, string> = {
  funding: `<path d="M5 17 20 8l15 9H5Zm2 21h26M10 21v13m10-13v13m10-13v13M86 38V19l14-9 14 9v19H86Zm10 0V27h8v11"/>
    <path opacity=".45" stroke-dasharray="2 5" d="M38 26H82"/>
    <g class="wire-coin"><circle cx="60" cy="26" r="13" fill="#18253c"/><path d="M55 20h10m-10 4h10m-9-4q10 0 4 7l-4 1 7 6"/></g>`,
  acquisition: `<g class="join-left"><path d="M61 17H31a9 9 0 0 0 0 18h21a9 9 0 0 0 9-9"/></g>
    <g class="join-right"><path d="M59 35h30a9 9 0 0 0 0-18H68a9 9 0 0 0-9 9"/></g>
    <path class="seal-flare" d="M60 5v6m-12-4 4 5m20-5-4 5M60 41v6"/>`,
  listing: `<path d="M8 39h104M14 34V22m10 12V18m10 16V25m52 9V22m10 12V13m10 21V9"/>
    <path class="seal-flare" d="M46 21a14 14 0 0 1 28 0M42 20a18 18 0 0 1 36 0"/>
    <path d="M48 31q4-2 4-9a8 8 0 0 1 16 0q0 7 4 9H48Zm10 3q2 4 4 0"/>`,
};

export function milestoneSeal(kind: Deal) {
  return `<svg class="deal-seal" viewBox="0 0 120 50" width="96" height="40" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${drawings[kind]}</svg>`;
}

export function witness(s: any, kind: Deal) {
  const people = (s.ppl || []).filter((p: any) => !p.gone && p.n);
  const lead = people.find((p: any) => p.career?.mentored);
  const co = people.find((p: any) => p.role === 'cofounder' && !s.cofLeft);
  const first = people.find((p: any) => p.id === s.firstHireId);
  if (kind === 'listing' && first)
    return first.n + ' joined as your first hire. Today you rang the opening bell together.';
  if (kind === 'acquisition' && lead) return lead.n + ' trained your next hire. Now the team is changing hands.';
  if (co?.plan?.stage === 'covered') return co.n + ' took the calls when morale hit bottom. You made it here together.';
  if (co?.plan?.stage === 'broken') return co.n + ' still remembers the expansion you agreed to put on hold.';
  if (kind === 'funding' && lead)
    return 'You gave ' + lead.n + ' the lead. They trained a new hire before this round closed.';
  return '';
}
