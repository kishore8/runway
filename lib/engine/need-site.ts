/* ================================================================================================================
   WHERE A NEEDED BUILDING GOES
   A need that says "Build: Payments Lab" used to open the list of buildings you already own. The player then had to
   find "Build on a free plot" and look for the lab in the menu. This picks the plot instead, so one tap on the need
   opens the build menu there with the lab on top.

   Cities are tried in the order given (the city on screen first). A city is usable when it may still hold one more
   of this building and has an empty plot. When no city is usable, the answer says what is in the way, in the first
   city that could be fixed: 'land' (allowed, but every plot is taken) or 'limit' (as many as its office allows).
   ================================================================================================================ */
export type Site = { i: number; c: string } | { i: -1; c: string; stuck: 'land' | 'limit' };

export function site(cities: string[], allowed: (c: string) => boolean, free: (c: string) => number): Site {
  let land = '';
  for (const c of cities) {
    if (!allowed(c)) continue;
    const i = free(c);
    if (i >= 0) return { i, c };
    land = land || c;
  }
  return land ? { i: -1, c: land, stuck: 'land' } : { i: -1, c: cities[0] || '', stuck: 'limit' };
}
