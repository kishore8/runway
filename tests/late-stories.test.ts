// Stories for years four to ten (lib/engine/late-stories.ts). Each is built here for a software, a goods and a services
// company, with one city and with many, private and listed, and its words and options are checked against that company.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../lib/engine/content.ts';
import * as E from '../lib/engine/core.ts';
import { STORY } from '../lib/engine/state.ts';
import { arcDue, arcEvent } from '../lib/engine/systems/founder-problems.ts';
import { LATER } from '../lib/engine/consequences.ts';

const T0 = 1_800_000_000_000;
const NEW = ['lt_lunch1', 'lt_lunch2', 'lt_deputy', 'lt_who', 'lt_form', 'lt_liked', 'lt_old1', 'lt_old2', 'lt_advert', 'lt_dark', 'lt_school', 'lt_apply', 'lt_corner1', 'lt_corner2', 'lt_tenyear'];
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
  s.rival = s.rival || { n: 'Dhoom', str: 0.4, price: 1, q: 1 };
  E.bindView(s);
  return s;
}
const mine = (id: string) => (STORY as any[]).find((e) => e.id === id);
const dueNew = () => arcDue().map((e: any) => e.id).filter((id: string) => NEW.includes(id));
/** Everything the player reads on a card: title, story, the lines people say, every option and every result. */
const words = (e: any) => JSON.stringify([e.title, e.text, e.lines || [], e.learn, e.c.map((c: any) => [c.l, c.t, c.win?.t, c.lose?.t, c.pro].filter(Boolean))]);
/* the three flags the two-part stories set, with every value a first part can leave behind */
const PASTS = [{}, { ltLunch: 'listen' }, { ltLunch: 'open' }, { ltLunch: 'no' }, { ltOld: 'raise' }, { ltOld: 'keep' }, { ltCorner: 'grow' }, { ltCorner: 'sell' }];
/** Every new story a kind of company can be told, built against that company (with each past it could have). */
function told(o: Co) {
  const out = new Map<string, any>();
  for (const flags of PASTS) for (const growing of [true, false]) {
    company({ ...o, flags, growing });
    for (const id of dueNew()) { const key = id + JSON.stringify(flags); if (!out.has(key)) out.set(key, { id, ...arcEvent(mine(id)) }); }
  }
  return [...out.values()];
}

test('every late story exists, waits for a grown company, and each second part answers a choice in its first', () => {
  for (const id of NEW) assert.ok(mine(id), id);
  company({ mi: 14 });
  assert.deepEqual(dueNew(), [], 'nothing before the fourth year');
  const ids = new Set(PASTS.flatMap((flags) => { company({ flags, morale: 40 }); return dueNew(); }));
  for (const id of NEW) assert.ok(ids.has(id), `${id} is never told`);
  for (const [one, two, flag] of [['lt_lunch1', 'lt_lunch2', 'ltLunch'], ['lt_old1', 'lt_old2', 'ltOld'], ['lt_corner1', 'lt_corner2', 'ltCorner']]) {
    company();
    assert.ok(!dueNew().includes(two), `${two} waits for ${one}`);
    assert.ok(mine(one).c.every((c: any) => c.flag?.[flag]), `every answer in ${one} is remembered`);
  }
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
});

