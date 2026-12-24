import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
import { leads, type LeadFacts } from '../lib/engine/deck-lead.ts';
import { PLACES } from '../lib/engine/first-place.ts';
import { ORIGINS } from '../lib/engine/origins.ts';

const facts = (x: Partial<LeadFacts> = {}): LeadFacts => ({ co: 'Kaapi', sector: 'specialty coffee', users: 'customers', growth: 0.02, profit: -5, churn: 0.08, months: 20, peopleStay: '', tail: 1, rival: null, cities: 1, heads: 8, cof: '', word: 0.5, morale: 60, origin: 'Laid off.', care: { traction: 3, market: 1, team: 2 }, money: (n) => '₹' + n, ...x });

test('the deck opens with what is true about this company', () => {
  assert.match(leads(facts({ growth: 0.14 }))[0].d, /14%/);
  assert.match(leads(facts({ profit: 900 }))[0].l, /profit/);
  assert.match(leads(facts())[0].l, /flat month/);
  assert.match(leads(facts({ cof: 'Kavya' }))[2].l, /Kavya/);
  assert.match(leads(facts({ rival: { n: 'Dhadaak', str: 0.1 } }))[1].l, /Dhadaak/);
});

test('no one opening is always the strongest', () => {
  const best = (x: Partial<LeadFacts>) => leads(facts(x)).slice().sort((a, b) => b.s - a.s)[0].id;
  assert.equal(best({ growth: 0.2 }), 'traction');
  assert.equal(best({ tail: 1.2 }), 'market');
  assert.equal(best({ cof: 'Kavya', word: 0.8 }), 'team');
  for (const l of leads(facts())) assert.ok(l.pro && l.con);
});

test('each trade opens at its own three addresses, the first one free, and every one is a trade-off', () => {
  const names = new Set<string>();
  for (const [k, sites] of Object.entries(PLACES)) {
    assert.equal(sites[0].units, 0, k);
    for (const s of sites) { assert.ok(!(k !== 'software' && k !== 'fintech' && names.has(s.name)), s.name); names.add(s.name); }
    for (const a of sites) for (const b of sites) if (a !== b) {
      const better = -a.units >= -b.units && a.morale >= b.morale && a.hype >= b.hype && a.users >= b.users;
      assert.ok(!better, `${k}: “${a.name}” beats “${b.name}” on everything`);
    }
  }
});

test('the sites a new company sees follow its sector', () => {
  const seen = new Set<string>();
  for (const sector of ['agri', 'food', 'saas', 'ev', 'health']) {
    const { state } = E.newGame({ name: 'T', co: 'T', city: 'Bengaluru', sector, year: 2026, seed: 3, now: 1_800_000_000_000, country: 'in' } as any) as any;
    E.bindView(state);
    seen.add(E.workplaceInfo(state)!.sites[2].name);
  }
  assert.equal(seen.size, 5);
});

test('a second company knows whether the first one ended well', () => {
  const said = (prevWon: boolean) => (ORIGINS as any).serial.scene({ co: 'B', prevCo: 'Ksh', prevWon }).flat().join(' ');
  assert.match(said(false), /closed/);
  assert.doesNotMatch(said(true), /closed|mistake|lost money/);
});
