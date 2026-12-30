/* Each building holds the work that is done there.

   The game already has these screens; this says which building each belongs in, so that going into the building is
   how you reach them (they stay where they were as well). Headquarters: the founder's fortnight. The sales office: the
   key customers. The lab: the product roadmap. A building still going up holds nothing. No new rule of play is here. */
export const ROOMS: Record<string, 'fortnight' | 'customers' | 'roadmap'> = {
  hq: 'fortnight',
  sales: 'customers',
  lab: 'roadmap',
};

export function roomOf(b: { t: string; lvl: number }): 'fortnight' | 'customers' | 'roadmap' | null {
  return (b.lvl > 0 && ROOMS[b.t]) || null;
}

/* Headquarters' room: the fortnight's own strip when one is offered, under way or just finished; else a line saying
   what happens here. `strip` is fortnightStrip()'s HTML. */
export function fortnightRoom(strip: string): string {
  return `<section class="works room"><small>Run from here</small><b>The founder’s fortnight</b>${
    strip || '<p class="muted">No fortnight is open. One is offered every few months, and you plan it here.</p>'
  }</section>`;
}
