// A company on its first day, for tests/ui/first-minutes.py.  node ... tests/ui/make-new-state.ts /tmp/ui
import '../../lib/engine/content.ts';
import * as E from '../../lib/engine/core.ts';
import { writeFileSync } from 'node:fs';
const { state } = (E as any).newGame({ name: 'Meera', co: 'Kaapi Kaadu', country: 'in', city: 'Hyderabad', sector: 'coffee', year: 2026, demo: false, aiOn: false, origin: 'laidoff', cofG: 'f', seed: 77, now: Date.now(), lvl: 1, pace: 1, hold: true });
writeFileSync((process.argv[2] || '/tmp/ui') + '/s_new.json', JSON.stringify(state));
