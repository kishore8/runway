// Everything the game knows about the countries other than India: their packs (money, cities,
// filings, tax, investors, names, wording), their local cards and events, and their startup
// line-ups. The server and the tests have it from the start (boot.ts); the browser loads it as its
// own file only when someone plays outside India (boot-client.ts, ensureCountry in game-ui.ts).
import { PACKS } from './index.ts';
import { LOCAL } from './local.ts';
import { LINEUP } from './sectors.ts';

const { in: _india, ...lineup } = LINEUP;
export const FOREIGN = { packs: PACKS, local: LOCAL, lineup };
export type Foreign = typeof FOREIGN;
