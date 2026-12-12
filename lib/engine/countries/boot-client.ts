// The browser's copy of boot.ts (swapped in by next.config.ts): India only. Other countries load
// on demand with `import('./foreign')` and E.registerCountries (ensureCountry in game-ui.ts).
import type { Foreign } from './foreign.ts';
export const BOOT: Foreign | null = null;
