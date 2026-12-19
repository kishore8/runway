/** Compact guidance only for the new garage journey. Legacy games retain their full stats. */
export function openingGoal(s: {
  phase: string;
  workplace?: { site: number | null; opened: boolean };
  firstOrder?: unknown;
  flags?: { angelMet?: string };
  out?: unknown;
  arcCard?: { beat?: string; pilotStep?: number };
  card?: string;
}): string | null {
  if (s.phase !== 'garage' || !s.workplace || s.flags?.angelMet) return null;
  if (s.workplace.site == null) return 'Pick a site';
  if (!s.workplace.opened) return 'Open doors';
  if (!s.firstOrder) return 'First sale';
  if (s.out) return 'Review month';
  if (s.card === 'cofounder') return 'Pick partner';
  if (s.arcCard?.pilotStep) return 'Pilot terms';
  switch (s.arcCard?.beat) {
    case 'rival': return 'Face rival';
    case 'crisis': return 'Fix crisis';
    case 'angel': return 'Review offer';
    default: return 'Next decision';
  }
}
