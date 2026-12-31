// Plays a plain game on whatever engine this checkout has, and writes the save at a few points.
import { writeFileSync } from 'node:fs';
const root = process.argv[2],
  out = process.argv[3],
  tag = process.argv[4];
const E: any = await import(root + '/lib/engine/core.ts');
const T0 = 1_800_000_000_000;
for (const [sector, seed] of [
  ['saas', 11],
  ['food', 12],
] as const) {
  let { state } = E.newGame({
    name: 'Asha',
    co: 'Old ' + sector,
    city: 'Pune',
    sector,
    year: 2026,
    seed,
    now: T0,
    demo: true,
  });
  let now = T0,
    saved = 0;
  const marks = [6, 18];
  for (let t = 0; t < 40000 && state.phase !== 'over' && saved < marks.length; t++) {
    const p = state.pending;
    if (p) {
      const tries =
        p.k === 'event'
          ? [{ type: 'ev', i: 0 }, { type: 'dismiss' }]
          : p.k === 'scene' && p.choices
            ? [{ type: 'scene', i: 0 }]
            : p.k === 'pitch'
              ? [{ type: 'pa', i: 0 }]
              : [{ type: 'dismiss' }, { type: 'ev', i: 0 }];
      let moved = false;
      for (const a of tries) {
        now += 700;
        const r = E.act(state, a, now);
        if (!r.error) {
          state = r.state;
          moved = true;
          break;
        }
      }
      if (!moved) state = { ...state, pending: null };
      continue;
    }
    now += 6000;
    state = E.advance(state, now, 'live').state;
    if ((state.mi || 0) >= marks[saved] && !state.pending && state.phase !== 'over') {
      const json = JSON.stringify(state);
      writeFileSync(`${out}/${tag}-${sector}-month${state.mi}.json`, json);
      console.log(
        tag,
        sector,
        'month',
        state.mi,
        state.phase,
        'bytes',
        json.length,
        'cash',
        Math.round(state.cash),
        'users',
        state.users,
      );
      saved++;
    }
  }
  if (saved < marks.length)
    console.log(tag, sector, 'ended', state.phase, state.end, 'at month', state.mi, 'saved', saved);
}
