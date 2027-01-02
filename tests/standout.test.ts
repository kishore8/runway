// The option that clearly out-gains the others pays for it, in what the company is weakest at, and the card says so first.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../lib/engine/content.ts';
import * as E from '../lib/engine/core.ts';
import { points, standout, type Option } from '../lib/engine/standout.ts';
import { play } from './sim.ts';
import { cloneState } from '../lib/engine/clone.ts';

const fine = { hq: true, users: 1000, runway: 20, morale: 70, hype: 60, growth: 6, support: 1, full: 0.5, rival: 0, rivalName: '', cash: 1e7 };
const card: Option[] = [{ fx: { morale: 4 } }, { fx: { usersPct: 12, hype: 8 } }, { fx: { hype: 4 } }];

test('only the option that is clearly ahead pays', () => {
  assert.equal(standout(0, card, fine), null);
  assert.equal(standout(2, card, fine), null);
  assert.ok(standout(1, card, fine));
  assert.equal(standout(0, [{ fx: { morale: 5 } }, { fx: { hype: 5 } }], fine), null, 'close calls are left alone');
  assert.equal(standout(0, [{ fx: { morale: -2 } }, { fx: { morale: -12 } }], fine), null, 'the least bad option is not taxed');
  assert.equal(standout(0, [{ odds: 0.5, win: { fx: { hype: 12 } }, lose: { fx: {} } }, { fx: {} }], fine), null, 'a bet already has a price');
});

test('a gain with no room left is not a gain', () => {
  assert.equal(standout(0, [{ fx: { morale: 9 } }, { fx: { hype: 1 } }], { ...fine, morale: 100 }), null);
});

test('what it costs depends on the company, so the same card has different answers', () => {
  const tired = standout(1, card, { ...fine, morale: 35 })!, broke = standout(1, card, { ...fine, runway: 4 })!;
  assert.ok(tired.fx.morale! < 0 && /tired/.test(tired.why));
  assert.ok(broke.fx.cashPct! < 0 && /short of/.test(broke.why));
  const unknown = standout(0, [{ fx: { usersPct: 14, morale: 6 } }, { fx: { morale: 2 } }], { ...fine, hype: 20 })!;
  assert.ok(unknown.fx.hype! < 0);
});

test('the option is still ahead or level after paying: bold, not a trap', () => {
  const p = standout(1, card, fine)!, after = points({ ...card[1].fx, ...p.fx }, fine);
  assert.ok(after < points(card[1].fx, fine));
  assert.ok(after >= points(card[0].fx, fine) - 0.5, String(after));
});

test('played for real: the rule fires, the card names the cost, and it is what gets charged', () => {
  let fired = 0;
  const seen = new Set<string>();
  for (const [i, sec] of ['saas', 'coffee', 'logistics'].entries()) {
    const r: any = play(7100 + i * 3, 'diligent', sec, 'Pune', 2026, 'in', undefined, { hold: true, maxMi: 48, onStep: (s: any) => {
      const m = s.pending; if (m?.k !== 'event') return;
      m.e.c.forEach((c: any, j: number) => {
        const p: any = (E as any).choicePreview(c, m);
        if (!p?.price || !/biggest move|out of sight/.test(p.price)) return;
        const key = `${i}|${m.e.title}|${j}`; if (seen.has(key)) return; seen.add(key); fired++;
        assert.ok(p.spend > 0 || p.downs.length > 0, `${m.e.title}: the cost is on the card`);
        /* copied the way a company is saved: a card that carries its own condition (a function) is in the company while it
           waits for an answer, and structuredClone refuses to copy a function */
        const after: any = (E as any).act(cloneState(s), { type: 'ev', i: j }, s.ts).state;
        if (p.spend > 0 && !(c.fx.fund > 0)) {
          // Cash alone misses the part left on the supplier's bill and any reward paid on the same action.
          const reward = !s.wg?.done && after.wg?.done ? after.wg.rw : 0;
          const charged = s.cash - after.cash + (after.ap || 0) - (s.ap || 0) + reward;
          assert.ok(Math.abs(charged - p.spend) <= Math.max(2, p.spend * 0.03), `${m.e.title}: shows ${p.spend}, charged ${charged}`);
          if (reward && after.ap > 1) assert.ok(after.cash < 1, 'the goal reward covers overdue bills first');
        }
        /* the founder's energy and the team's morale are two numbers on the campus: the card names the one that pays (energy.ts) */
        for (const [name, k] of [['team morale', 'morale'], ['your energy', 'en'], ['hype', 'hype']]) if (p.downs.some((d: string) => d.startsWith(name + ' ↓'))) assert.ok(after[k] < (s[k] ?? s.morale), `${m.e.title}: ${name} was ${s[k]}, now ${after[k]}`);
        assert.ok(!p.downs.some((d: string) => d.startsWith('morale')), 'and never leaves it open whose it is');
        (E as any).bindView(s);
      });
    } } as any);
    assert.equal(r.errors, 0);
  }
  assert.ok(fired >= 4, `fired ${fired} times`);
});
