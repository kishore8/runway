// The founder's energy beside the team's morale (lib/engine/energy.ts). Switched off in the game until the owner says yes:
// docs/energy-and-morale.md. These hold what was sorted by hand and what the two numbers do.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BOTTOM, MONTHS, WARN, divide, energyMonth, energyRest, pace, shareOf } from '../lib/engine/energy.ts';
import { ENERGY_ON } from '../lib/engine/state.ts';
import * as E from '../lib/engine/core.ts';
import { play } from './sim.ts';
test('the switch is off: one number, as before', () => {
  assert.equal(ENERGY_ON, false); let n = 0;
  play(5001, 'diligent', 'saas', 'Hyderabad', 2026, 'in', undefined, { maxMi: 20, onStep: (s: any) => { n++; assert.equal(s.en, undefined); } } as any); assert.ok(n > 20);
});
test('whose a choice is', () => {
  const t = (title: string, option: string, out = '') => shareOf(option, out, title);
  for (const [a, b] of [['Running on fumes', 'Take a week off'], ['Quarterly board meeting: the same question', 'Give them a date, and your name next to it'], ['Somebody has sent you Apnaa’s plan', 'Send it back, unread'], ['The co-founder question', 'Bring her on'], ['Zingo is in your biggest customer’s office', 'Get on a plane tonight'], ['Your biggest partner went bust', 'Chase the unpaid bills']]) assert.equal(t(a, b), 'you', `${a} | ${b}`);
  for (const [a, b] of [['Quarterly board meeting: cash', 'Freeze hiring and cut marketing hard'], ['A machine could take the nights', 'Give it the nights'], ['Zingo made Aditi an offer', 'Say what you are building, and leave it there'], ['A year of “Growth first”', 'Hold the line for another year'], ['Jay is running on empty', 'Make them take two weeks off'], ['Team offsite', 'Biryani Friday']]) assert.equal(t(a, b), 'team', `${a} | ${b}`);
  for (const [a, b] of [['Payroll is due and the account is nearly empty', 'Founders skip salary, delay vendors'], ['Payroll is due and the account is nearly empty', 'Let a third of the team go this week'], ['A trade war', 'Switch to local suppliers']]) assert.equal(t(a, b), 'both', `${a} | ${b}`);
  assert.equal(shareOf('Bills and salaries paid late', '', 'Bills and salaries paid late'), 'both'); assert.deepEqual(divide(-8, 'both'), { you: -4, team: -8 });
});
test('energy settles lower with trouble and more cities, higher with people who carry a part, and somebody warns first', () => {
  const calm = { stress: 0, cofounder: false, carried: 0, cities: 1 };
  assert.ok(energyRest({ ...calm, stress: 60 }) < energyRest(calm) - 20); assert.ok(energyRest({ ...calm, cities: 4 }) < energyRest(calm)); assert.ok(energyRest({ ...calm, carried: 3 }) > energyRest(calm)); assert.ok(energyRest({ ...calm, cofounder: true }) > energyRest(calm));
  let en = BOTTOM, n = 0; while (en <= BOTTOM && n < MONTHS) { en = energyMonth(en, { ...calm, stress: 40 }); n++; } assert.ok(n < WARN, 'one bad patch is not the end'); assert.ok(WARN + 3 <= MONTHS);
  assert.equal(pace(45), 1); assert.ok(pace(0) >= 0.87 && pace(20) < 1);
});
test('with the switch on: one number in the garage, two on the campus, and the team at nothing does not end the founder', () => {
  (E as any).setEnergyOn(true); let garage = 0, campus = 0, apart = 0;
  try {
    for (const seed of [5001, 5002]) play(seed, 'diligent', 'saas', 'Hyderabad', 2026, 'in', undefined, { maxMi: 40, onStep: (s: any) => { if (s.phase === 'garage') { garage++; assert.equal(s.en, undefined); } else if (s.phase === 'hq' && s.en != null) { campus++; assert.ok(s.en >= 0 && s.en <= 100 && s.morale >= 1); if (Math.abs(s.en - s.morale) > 5) apart++; } } } as any);
  } finally { (E as any).setEnergyOn(false); }
  assert.ok(garage > 0 && campus > 20 && apart > 0, `${garage} ${campus} ${apart}`);
});
import * as Screen from '../lib/client/energy-screen.ts';
import { founderFocus } from '../lib/client/founder-focus.ts';
const esc = (s: any) => String(s), info = (o: any = {}) => ({ two: true, you: 56, team: 75, rest: 40, why: 'cash is short', left: 0, page: null, ...o });
test('the screen: nothing while the switch is off, one bar in the garage, two on the campus, and the warning counts the months', () => {
  play(5002, 'diligent', 'saas', 'Hyderabad', 2026, 'in', undefined, { maxMi: 16, onStep: () => assert.equal((E as any).energyInfo(), null) } as any);
  const garage = Screen.strip(info({ two: false, team: null }) as any), campus = Screen.strip(info() as any), end = Screen.strip(info({ you: 3, left: 1 }) as any);
  assert.ok(garage.includes('Your energy') && !garage.includes('Team morale') && !garage.includes('<button')); assert.ok(campus.includes('Your energy') && campus.includes('Team morale') && !campus.includes('burned out')); assert.ok(end.includes('1 more month like this') && end.includes(' hot'));
  const page = Screen.twoBars(info({ left: 2 }) as any, { rest: 75, why: '', page: { from: 70, to: 75, l: [['A raise', 5]] } }, esc);
  assert.ok(page.includes('Falling towards 40') && page.includes('Wearing you down: cash is short') && page.includes('Last month: 70 → 75') && page.includes('2 more months'));
});
test('what a choice did says whose it was, and only after it is made', () => {
  assert.equal(Screen.whose({ morale: -4 }, null), null);
  assert.deepEqual(Screen.whose({ morale: -4, you: -2 }, info() as any), [['−2 your energy', true], ['−4 team morale', true]]); assert.deepEqual(Screen.whose({ morale: 0, you: 5 }, info() as any), [['+5 your energy', false]]); assert.deepEqual(Screen.whose({ morale: 3 }, info({ two: false }) as any), [['+3 energy', false]]);
});
test('the advice on the campus warns about the founder, not about the team, once there are two numbers', () => {
  const s: any = { mi: 20, morale: 5, clim: 1, lowM: 4 };
  assert.match(founderFocus(s, 9)!.title, /^Morale at 5/); assert.equal(founderFocus(s, 9, undefined, info() as any), null); assert.match(founderFocus(s, 9, undefined, info({ you: 8, left: 3 }) as any)!.detail, /^3 more months/);
});
