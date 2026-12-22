/* Garage cards are asked only when they fit the founder's position, and say which fact brought them up. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { FIT, affordable, reason, type Pos } from '../lib/engine/garage-fit.ts';
import { G_MORE } from '../lib/engine/scenarios.ts';
import { readFileSync } from 'node:fs';
import { play } from './sim.ts';
import * as E from '../lib/engine/core.ts';

const pos: Pos = { mi: 6, users: 400, U: 'customers', cash: 900000, money: (n) => '₹' + n, runway: 6, hype: 48, morale: 70, team: 1, cof: true, office: false, investors: false, month: 7, city: 'Pune' };

test('cards that name something you do not have wait until you have it', () => {
  const no = (id: string, p: Partial<Pos>) => assert.equal(reason(id, { ...pos, ...p }), null, id);
  const yes = (id: string, p: Partial<Pos> = {}) => assert.ok(reason(id, { ...pos, ...p }), id);
  no('c_mum1', { office: false }); yes('c_mum1', { office: true });
  no('cowork', { office: true }); yes('cowork');
  no('copycat', { users: 20 }); yes('copycat');
  no('x_dengue', { month: 1 }); yes('x_dengue', { month: 8 });
  no('x_upi_mdr', { investors: false }); yes('x_upi_mdr', { investors: true });
  no('x_mentor', { investors: true }); yes('x_mentor');
  assert.match(reason('copycat', pos)!, /400 customers/);
  assert.equal(reason('no_such_card', pos), undefined);
});

test('every garage card has a rule, or a condition and a reason of its own', () => {
  const src = readFileSync(new URL('../lib/engine/core.ts', import.meta.url), 'utf8'), G = src.slice(src.indexOf('const G: any[] = ['), src.indexOf('G.push(...G_MORE)'));
  const ids = [...G.matchAll(/\n  \{\n    id: '([^']+)'([\s\S]*?)(?=\n  \},)/g)].filter((m) => !/\n    cause:/.test(m[2])).map((m) => m[1]);
  assert.ok(ids.length > 30);
  const missing = [...ids, ...G_MORE.map((c: any) => c.id)].filter((id) => !FIT[id] && !['cofounder', 'x_parents'].includes(id));
  assert.deepEqual(missing, []);
});

test('a card where only one answer is within reach is not a choice yet', () => {
  const c = { c: [{ fx: { cash: -300000 } }, { fx: { morale: 2 } }] };
  assert.equal(affordable(c, 100000), false);
  assert.equal(affordable(c, 400000), true);
});

test('in real games almost every garage card says why it came up', () => {
  let n = 0, bare: string[] = [];
  for (const [seed, sector] of [[41, 'saas'], [42, 'coffee'], [43, 'qcom'], [44, 'upi']] as const) {
    let last = '';
    play(seed, 'diligent', sector, 'Mumbai', 2026, 'in', undefined, { maxMi: 16, onStep: (s: any) => {
      if (s.phase !== 'garage' || s.out || !s.card || ['arc', 'cofounder', 'ai_wait'].includes(s.card) || s.card + s.mi === last) return;
      last = s.card + s.mi; n++;
      if (!s.cardWhy) bare.push(`${(E as any).cardById(s.card)?.title} (month ${s.mi})`);
    } } as any);
  }
  assert.ok(n >= 8, `${n} cards seen`);
  assert.ok(bare.length <= n * 0.1, bare.join(', '));
});
