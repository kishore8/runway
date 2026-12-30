// The fortnight page never says what an option is good or bad for (the owner's decision, 30 December 2026).
// An option is its name, what it does, and what it takes: half-days, people, money. The real page is drawn from a
// real company at every stage and read for the words and marks that used to carry the hint.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as E from '../lib/engine/core.ts';
import { Action } from '../lib/game/action-schema.ts';
import * as F from '../lib/engine/fortnight.ts';
import * as U from '../lib/engine/fortnight-squeeze.ts';
import { SLOT } from '../lib/engine/systems/fortnight.ts';
import { fortnightPage, fortnightStrip } from '../lib/client/fortnight-screen.ts';

const T0 = Date.UTC(2026, 0, 5, 4);
const kit = { esc: (E as any).esc, money: (E as any).money };
function company(sector: string) {
  const g: any = { now: T0 };
  g.s = E.newGame({ name: 'K', co: 'Roast', sector, city: 'Hyderabad', year: 2026, seed: 7, now: T0, country: 'in', demo: true, lvl: 3 } as any).state;
  g.s.pending = null;
  g.s.staff = { eng: 3, sup: 2, rep: 3, ops: 1, cfo: 1 };
  g.s.ppl = [{ n: 'Ananya Rao', role: 'ops' }, { n: 'Kabir Shah', role: 'eng' }, { n: 'Meera Iyer', role: 'cfo' }].map((p, i) => ({ id: 'p' + (i + 1), tr: 'loyal', trust: 60, xp: 0, ...p, mi: (g.s.mi || 0) - 30 }));
  g.s.pplN = 3;
  g.wait = (seconds: number) => {
    for (let left = seconds; left > 0; left -= 3) {
      g.now += 3000;
      g.s = E.advance(g.s, g.now, 'live').state;
      if (g.s.pending) g.s.pending = null;
    }
  };
  g.act = (a: any) => {
    const r = E.act(g.s, Action.parse({ type: 'fortnight', ...a, rev: g.s.fn?.cur?.rev }), g.now);
    g.s = r.state;
    if (g.s.pending) g.s.pending = null;
    return r.error;
  };
  g.info = (): any => (E.bindView(g.s), E.fortnightInfo());
  g.page = (picked = '') => fortnightStrip(g.info(), kit) + fortnightPage(g.info(), picked, kit);
  g.wait(121);
  return g;
}
/** The marks and words that used to tell the founder which way an option leans. */
function clean(html: string, where: string) {
  const text = html.replace(/<[^>]+>/g, ' ');
  assert.ok(!/fn-for|fn-against|fn-sides/.test(html), where + ': the old marks');
  assert.ok(!/\bFor\b(?! (one|both|two|the next))|\bAgainst\b/.test(text), where + ': a For or Against label: ' + (text.match(/.{30}\b(For|Against)\b.{30}/) || [''])[0]);
  assert.ok(!/good for|bad for|hard on|recommended|best|worth|risky|safe\b|likely|chance|odds|\d ?%/i.test(text), where + ': ' + (text.match(/.{30}(good for|bad for|hard on|recommended|best|worth|risky|safe\b|likely|chance|odds|\d ?%).{20}/i) || [''])[0]);
}

test('an option in the view is what it is and what it takes, and nothing for or against it', () => {
  for (const sector of ['coffee', 'upi', 'ev', 'saas']) {
    const v = company(sector).info();
    assert.ok(v.cur.actions.length >= 4, sector + ' ' + v.cur.actions.length);
    for (const a of v.cur.actions) {
      assert.ok(!('pro' in a) && !('con' in a), `${sector} ${a.id}`);
      assert.ok(a.n && a.t && a.halfDays >= 0 && Array.isArray(a.with), `${sector} ${a.id} says what it is and what it takes`);
      if (a.hand) assert.deepEqual(Object.keys(a.hand).sort(), ['slots', 'takes', 'to', 'why'], `${sector} ${a.id}`);
    }
  }
});

test('handing work over says "a day longer" only where the engine really finishes it a day later', () => {
  for (const sector of ['upi', 'saas', 'coffee', 'ev', 'skincare']) {
    const g = company(sector), f = g.s.fn.cur, defs = U.actions(f);
    for (const a of g.info().cur.actions) {
      if (!a.hand) continue;
      const d = defs.find((x) => x.id === a.id)!, s = a.hand.slots[0] ?? 0;
      const later = F.doneSlot(s, d, true) > F.doneSlot(s, d, false);
      assert.equal(a.hand.takes.includes('a day longer'), later, `${sector} ${a.id}: the page says ${JSON.stringify(a.hand.takes)}, the engine ends it ${later ? 'later' : 'on the same half-day'}`);
    }
  }
  // a redesign ends on the fortnight's last day whoever runs it; a software fix handed over lands a day later
  const hand = (sector: string) => company(sector).info().cur.actions.find((a: any) => a.id === 'full-fix').hand.takes;
  assert.deepEqual(hand('ev'), []);
  assert.deepEqual(hand('skincare'), []);
  assert.deepEqual(hand('upi'), ['a day longer']);
});

test('the page shows no For, no Against and no leaning word at any stage of a fortnight', () => {
  for (const sector of ['coffee', 'upi', 'ev']) {
    const g = company(sector);
    clean(g.page(), sector + ' planning');
    clean(g.page('call-customers'), sector + ' choosing when');
    clean(g.page('call-customers+'), sector + ' handing over');
    assert.match(g.page(), /does it without you/, 'the hand-over is still offered');
    assert.equal(g.act({ do: 'add', a: 'call-customers', s: 0 }), undefined);
    assert.equal(g.act({ do: 'add', a: 'promotion', s: 2 }), undefined);
    clean(g.page(), sector + ' planned');
    assert.equal(g.act({ do: 'begin' }), undefined);
    g.wait(SLOT * 2);
    assert.ok(g.info().cur.hold, sector + ': the calls found something');
    clean(g.page(), sector + ' what the calls found');
    assert.equal(g.act({ do: 'go' }), undefined);
    clean(g.page(), sector + ' the work it opened');
    g.wait(F.SLOTS * SLOT + 6);
    assert.ok(g.info().last, sector + ': the receipt');
    clean(g.page(), sector + ' receipt');
  }
});

test('an investor’s follow-up offers two answers in their own words, with no sides', () => {
  const g = company('upi');
  g.s.fn.follow = { who: 'Kaveri Angels', inv: 'kaveri', what: 'fix', at: 0, w: g.s.fn.cur.sit.w };
  const v = g.info();
  assert.ok(v.follow, 'the question is on the page');
  assert.deepEqual(v.follow.c, [{ k: 'recommit', n: 'Promise it for the next review' }, { k: 'withdraw', n: 'Say it is not coming this quarter' }]);
  clean(fortnightPage(v, '', kit), 'follow-up');
});

test('the stylesheet has no colours left for the two sides', () => {
  assert.ok(!/fn-for|fn-against|fn-sides/.test(readFileSync('app/fortnight.css', 'utf8')));
});
