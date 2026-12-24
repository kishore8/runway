// Stories for a grown company (lib/engine/scale-stories.ts): the ones added for years four to ten must fit the company they
// are told to. Each is built here for a software, a goods and a services company, with one city and with many, private and
// listed, small and large, and its words and options are checked against that company.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../lib/engine/content.ts';
import * as E from '../lib/engine/core.ts';
import { STORY } from '../lib/engine/state.ts';
import { arcDue, arcEvent } from '../lib/engine/systems/founder-problems.ts';
import { LATER } from '../lib/engine/consequences.ts';

const T0 = 1_800_000_000_000;
const NEW = ['sc_agm', 'sc_lock1', 'sc_lock2', 'sc_ticker', 'sc_gate', 'sc_green', 'sc_lang', 'sc_city1', 'sc_city2', 'sc_ribbon', 'sc_join1', 'sc_join2'];
const LISTED_ONLY = ['sc_agm', 'sc_lock1', 'sc_lock2', 'sc_ticker'], MANY_CITIES = ['sc_lang', 'sc_city1', 'sc_city2'], INDIA = ['sc_gate', 'sc_lang', 'sc_ribbon', 'sc_join1', 'sc_join2'];
const MANY = ['Pune', 'Bengaluru', 'Mumbai', 'Delhi NCR', 'Hyderabad', 'Chennai'];
type Co = { sector?: string; many?: boolean; listed?: boolean; people?: number; users?: number; mi?: number; growing?: boolean; flags?: any; country?: string; city?: string; morale?: number };

/** A campus company in its eighth year, shaped by the options: the stories read all of this from the state. */
function company(o: Co = {}) {
  const s: any = E.newGame({ name: 'Asha Rao', co: 'PalBhar', city: o.city || 'Pune', sector: o.sector || 'saas', year: 2026, seed: 9, now: T0, demo: true, lvl: 3, country: o.country } as any).state;
  /* named people, and customers: the rest of the headcount follows from revenue */
  const n = o.people ?? 120, mi = o.mi ?? 90;
  s.mi = mi; s.goal = o.listed ? 4 : 2; s.users = o.users ?? 60000; s.hype = 55; s.morale = o.morale ?? 65; s.cash = 5e9;
  s.staff = { eng: Math.round(n * 0.4), sup: Math.round(n * 0.2), rep: Math.round(n * 0.2), mkt: n - Math.round(n * 0.4) - 2 * Math.round(n * 0.2) };
  if (o.many ?? true) s.cities = o.country ? [s.city, 'B', 'C', 'D', 'F', 'G'] : MANY.slice();
  /* Bengaluru has a team; Mumbai, the next city opened, has nobody: it is the one run by phone */
  s.place = { Bengaluru: { sup: 2 } };
  if (o.listed) Object.assign(s, { listed: 1, qn: 6, ipoPx: 10, px: 12 });
  s.fin.months = [1, 2, 3, 4, 5, 6].map((k) => ({ rev: 1e7 * (o.growing === false ? 1 : 1 + k * 0.05) }));
  s.flags = { ...(s.flags || {}), ...(o.flags || {}) };
  for (const k of Object.keys(o.flags || {})) s.flags[k + 'At'] = mi - 14;
  E.bindView(s);
  return s;
}
const mine = (id: string) => (STORY as any[]).find((e) => e.id === id);
const dueNew = () => arcDue().map((e: any) => e.id).filter((id: string) => NEW.includes(id));
/** Everything the player reads on a card: title, story, the lines people say, every option and every result. */
const words = (e: any) => JSON.stringify([e.title, e.text, e.lines || [], e.learn, e.c.map((c: any) => [c.l, c.t, c.win?.t, c.lose?.t, c.pro].filter(Boolean))]);
/* the three flags the two-part stories set, with every value a first part can leave behind */
const PASTS = [{}, { scLock: 'sold' }, { scLock: 'grant' }, { scLock: 'slow' }, { scCity: 'thin', scCityN: 'Mumbai' }, { scCity: 'own', scCityN: 'Mumbai' }, { scCity: 'fixed', scCityN: 'Mumbai' }, { scJoin: 'late' }, { scJoin: 'withdrew' }, { scJoin: 'kept' }];
/** Every new story a kind of company can be told, built against that company (with each past it could have). */
function told(o: Co) {
  const out = new Map<string, any>();
  for (const flags of PASTS) for (const growing of [true, false]) {
    company({ ...o, flags, growing });
    for (const id of dueNew()) { const key = id + JSON.stringify(flags); if (!out.has(key)) out.set(key, { id, ...arcEvent(mine(id)) }); }
  }
  return [...out.values()];
}

test('the new stories exist, are told once, and each two-part story has a second part for a choice in its first', () => {
  for (const id of NEW) assert.ok(mine(id), id);
  company({ listed: true, growing: false });
  const before = dueNew();
  for (const id of ['sc_agm', 'sc_lock1', 'sc_ticker', 'sc_gate', 'sc_green', 'sc_lang', 'sc_city1', 'sc_ribbon', 'sc_join1']) assert.ok(before.includes(id), `${id} is ready for a large listed company in six cities`);
  arcEvent(mine('sc_gate'));
  assert.ok(!dueNew().includes('sc_gate'), 'a story is told once');
  for (const [first, second, flag, values] of [['sc_lock1', 'sc_lock2', 'scLock', ['sold', 'grant']], ['sc_city1', 'sc_city2', 'scCity', ['thin', 'own']], ['sc_join1', 'sc_join2', 'scJoin', ['late', 'withdrew']]] as const) {
    company({ listed: true, growing: false });
    const set = new Set<string>();
    for (const c of arcEvent(mine(first)).c) for (const f of [c.flag, c.win?.flag, c.lose?.flag]) if (f?.[flag]) set.add(f[flag]);
    for (const v of values) {
      assert.ok(set.has(v), `${first} can leave ${flag}=${v}`);
      company({ listed: true, flags: { [flag]: v, scCityN: 'Mumbai' } });
      assert.ok(dueNew().includes(second), `${second} follows ${flag}=${v}`);
    }
    company({ listed: true });
    assert.ok(!dueNew().includes(second), `${second} waits for ${first}`);
  }
});

test('a story about the listing, several cities or India is told only to a company that has them', () => {
  for (const sector of ['saas', 'coffee', 'health']) {
    const priv = told({ sector, listed: false }).map((e) => e.id), one = told({ sector, listed: true, many: false }).map((e) => e.id);
    for (const id of LISTED_ONLY) assert.ok(!priv.includes(id), `${id} is not told to a private ${sector} company`);
    for (const id of MANY_CITIES) assert.ok(!one.includes(id), `${id} is not told to a one-city ${sector} company`);
    const abroad = told({ sector, listed: true, country: 'us', city: 'Austin' }).map((e) => e.id);
    for (const id of INDIA) assert.ok(!abroad.includes(id), `${id} is not told in the US`);
    const small = told({ sector, listed: true, people: 8, users: 300 }).map((e) => e.id);
    assert.ok(E.heads() + E.staffN() < 25, 'a small company');
    assert.deepEqual(small.filter((id) => !['sc_agm', 'sc_lock2', 'sc_city2', 'sc_join2'].includes(id)), [], 'stories about a crowd wait for the crowd');
  }
  company({ sector: 'aiglobal', listed: true });
  assert.ok(!dueNew().includes('sc_lang'), 'customers abroad do not write in Indian languages');
  company({ sector: 'saas', listed: true, growing: true });
  assert.ok(!dueNew().includes('sc_join1'), 'offers wait for work only when sales have stopped growing');
  const staffed: any = company({ sector: 'saas' });
  staffed.place = Object.fromEntries(MANY.slice(1).map((c) => [c, { sup: 2 }]));
  assert.ok(!dueNew().includes('sc_city1'), 'a company with a team in every city has no city run by phone');
  const led: any = company({ sector: 'saas' });
  led.leads = { Mumbai: 'p1' };
  assert.equal(arcEvent(mine('sc_city1')).title, 'Delhi NCR brings in half of what it should', 'it names the oldest city with nobody in it and no lead');
});

test('the words fit a software, a goods and a services company, private or listed, in one city or many', () => {
  let n = 0;
  for (const sector of ['saas', 'coffee', 'health', 'logistics', 'ev']) for (const listed of [false, true]) for (const many of [false, true]) for (const users of [9000, 400000]) {
    for (const e of told({ sector, listed, many, users })) {
      const t = words(e), where = `${e.id} for a ${listed ? 'listed' : 'private'} ${sector} company in ${many ? 'six cities' : 'one city'}`;
      n++;
      assert.doesNotMatch(t, /undefined|NaN|\[object|null/, where);
      /* words that belong to one kind of business, or to money and places this file must not name */
      assert.doesNotMatch(t, /kitchen|\bchef|engineer|factory|warehouse|\bseats\b|\bapp\b|server|restaurant|\bshop\b|\bstore\b|rider|patient|₹|rupee|lakh|crore|Bengaluru/i, where);
      if (!listed) assert.doesNotMatch(t, /\bboard\b|investor|\bround\b|share price|shares|dividend|listing|listed/i, where);
      if (!many) assert.doesNotMatch(t, /\bcities\b|other city|every city|head office/i, where);
      assert.ok(e.c.length === 3 && e.title && e.text, where);
    }
  }
  assert.ok(n > 150, `built ${n} cards`);
});

test('every option is an action with a price and a reason, no option is best for everyone, and what comes back is written', () => {
  const GOOD = (k: string, v: number) => (k === 'opsPct' ? v < 0 : v > 0), sides = (fx: any) => Object.entries(fx || {}).map(([k, v]) => GOOD(k, v as number));
  const better = (a: any, b: any) => { const ks = new Set([...Object.keys(a), ...Object.keys(b)]); let ge = true, gt = false; for (const k of ks) { const s = k === 'opsPct' ? -1 : 1, x = s * (a[k] || 0), y = s * (b[k] || 0); if (x < y) ge = false; if (x > y) gt = true; } return ge && gt; };
  for (const e of told({ sector: 'coffee', listed: true })) {
    for (const c of e.c) {
      const where = `${e.id}: ${c.l}`;
      assert.doesNotMatch(c.l, /\d|%/, `${where} names an action, not a result`);
      if (c.odds != null) {
        assert.ok(c.odds > 0.2 && c.odds < 0.85 && sides(c.win.fx).includes(true) && sides(c.lose.fx).includes(false) && c.win.t && c.lose.t, `${where} is a real gamble`);
      } else {
        assert.ok(sides(c.fx).includes(false), `${where} costs something`);
        assert.ok(sides(c.fx).includes(true) || c.pro?.length, `${where} gives something`);
        assert.ok(c.t, where);
      }
      if (c.later) assert.ok((LATER as any)[c.later]?.text.length > 80, `${where} comes back through ${c.later}`);
    }
    /* stricter than npm run dominance: running costs count, and setting a flag does not excuse an option */
    const plain = e.c.filter((c: any) => c.odds == null);
    for (const a of plain) for (const b of plain) if (a !== b && !a.later) assert.ok(!better(a.fx, b.fx), `${e.id}: "${a.l}" is at least as good as "${b.l}" on everything`);
  }
  assert.ok(NEW.some((id) => mine(id).c?.some((c: any) => c.later)), 'one of them comes back later');
});

test('a gamble reads the company: a rested team and a growing company are likelier to carry it', () => {
  const odds = (id: string, i: number, o: Co) => { company({ listed: true, ...o }); return arcEvent(mine(id)).c[i].odds; };
  assert.ok(odds('sc_agm', 1, { growing: true }) > odds('sc_agm', 1, { growing: false }));
  assert.ok(odds('sc_lock1', 1, { morale: 75 }) > odds('sc_lock1', 1, { morale: 40 }));
  assert.ok(odds('sc_green', 2, { morale: 75 }) > odds('sc_green', 2, { morale: 40 }));
  assert.ok(odds('sc_join2', 0, { flags: { scJoin: 'late' } }) > odds('sc_join2', 0, { flags: { scJoin: 'withdrew' } }));
  /* a machine manages the languages of six cities better than those of twelve */
  const twelve: any = company(); twelve.cities = [...MANY, 'Kolkata', 'Ahmedabad', 'Jaipur', 'Lucknow', 'Kochi', 'Indore'];
  assert.ok(arcEvent(mine('sc_lang')).c[1].odds < odds('sc_lang', 1, {}));
});
