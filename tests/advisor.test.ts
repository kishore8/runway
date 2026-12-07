import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
import { INDIA_RE } from '../lib/engine/countries/base.ts';

const WHO = ['cofounder', 'cfo', 'investor', 'mentor'];
const QS = ['Should we raise money now?', 'How do we grow faster?', 'What should we cut?', 'Should I sell the company?', 'Are we ready to hire?', 'what is the weather'];

test('advisers get real, readable numbers and always have a built-in answer', () => {
  for (const country of ['in', 'us', 'uk', 'ae']) {
    const { state: probe } = E.newGame({ name: 'x', co: 'x', city: 'Pune', sector: 'saas', year: 2026, seed: 1, now: 1, country } as any);
    // a company part-way through: garage and campus
    const states: any[] = [probe];
    // a campus company with revenue, staff and a story behind it
    const hq: any = E.newGame({ name: 'x', co: 'x', city: probe.city, sector: 'food', year: 2026, seed: 4, now: 1, country, demo: true, lvl: 3 } as any).state;
    hq.cash = 5e8; // a funded company, so it is still running when we ask
    let h = hq, now = 1;
    for (let k = 0; k < 400; k++) { now += 5000; if (h.morale < 40) h.morale = 60; if (h.pending) h = E.act(h, h.pending.k === 'scene' && h.pending.choices ? { type: 'scene', i: 0 } : h.pending.k === 'event' ? { type: 'ev', i: h.pending.e.c.findIndex((c: any) => !c.sell) } : { type: 'dismiss' }, now).state; else h = E.advance(h, now).state; }
    states.push(h);
    let checked = 0;
    for (const s of states) {
      if (s.phase !== 'garage' && s.phase !== 'hq') continue;
      checked++;
      for (const w of WHO) {
        const c = E.advisorContext(s, w);
        assert.ok(c.who.name && c.who.role, 'has a name and role');
        const txt = JSON.stringify(c.facts);
        assert.doesNotMatch(txt, /NaN|undefined|Infinity/, `${country} ${w}: facts are clean`);
        if (country !== 'in') assert.doesNotMatch(txt.replace(/"recent":\[.*?\]/, ''), /₹|crore|lakh/i, `${country}: money in local currency`);
        for (const q of QS) {
          const f = E.advisorFallback(s, w, q);
          assert.ok(f.text.length > 20 && f.text.length < 600, 'a real answer');
          assert.doesNotMatch(f.text, /NaN|undefined|Infinity/);
          if (country !== 'in') assert.doesNotMatch(f.text, INDIA_RE, `${country}: ${f.text}`);
          assert.equal(f.ai, false);
        }
      }
    }
    assert.equal(checked, 2, country + ': garage and campus both checked');
  }
});

test('asking changes nothing in the game', () => {
  const { state } = E.newGame({ name: 'x', co: 'x', city: 'Pune', sector: 'saas', year: 2026, seed: 1, now: 1 } as any);
  const before = JSON.stringify(state);
  E.advisorContext(state, 'cfo');
  E.advisorFallback(state, 'cfo', 'Should we raise?');
  assert.equal(JSON.stringify(state), before);
});
