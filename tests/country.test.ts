import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as E from '../lib/engine/core.ts';
import { indiaRe, loc } from '../lib/engine/countries/base.ts';
const locOf = (c: string, t: string) => loc((E as any).PACKS[c], t);
import { play } from './sim.ts';

function walk(v: any, out: string[], d = 0) {
  if (d > 9 || v == null) return;
  if (typeof v === 'string') { out.push(v); return; }
  if (Array.isArray(v)) { v.forEach(x => walk(x, out, d + 1)); return; }
  if (typeof v === 'object') for (const k in v) if (!['id', 'k', 'type', 'kind', 'need', 'sec', 'grp'].includes(k)) walk(v[k], out, d + 1);
}
function leaks(seen: string[], id: string) {
  const INDIA_RE = indiaRe((E.PACKS as any)[id]);
  const bad = new Set<string>();
  for (const t of seen) { const m = t.match(INDIA_RE); if (m) bad.add(t.slice(Math.max(0, (m.index || 0) - 40), (m.index || 0) + 60)); }
  return [...bad].slice(0, 40);
}

for (const id of Object.keys(E.PACKS)) {
  test(`country ${id}: full games play through and read as local`, () => {
    const seen: string[] = [];
    const sink = (v: any) => walk(v, seen);
    const P = E.PACKS[id];
    const res: any[] = [];
    ['qcom', 'saas', 'food', 'coffee'].forEach((sec, i) => res.push(play(40 + i, (['diligent', 'risky', 'lazy', 'diligent'] as const)[i], sec, P.cities[i % 6], i % 2 ? 2019 : 2026, id, sink)));
    // 'timeout' on campus is a company still running when the bot runs out of steps (it survived but never exited): fine
    for (const r of res) assert.ok(r.end !== 'STUCK' && !(r.end === 'timeout' && r.state.phase !== 'hq'), `${id} ${r.sector}: ${r.end} ${r.stuckAt}`);
    assert.ok(seen.length > 500, 'collected text');
    assert.deepEqual(leaks(seen, id), []);
  });
}
test('india keeps rupees and lakh/crore', () => {
  E.bindView({ country: 'in', name: 'A', co: 'B', city: 'Pune' } as any);
  assert.match(E.money(1234567), /₹12.3L/);
});
test('us uses dollars and its own cities', () => {
  E.bindView({ country: 'us', name: 'A', co: 'B', city: 'Austin' } as any);
  assert.match(E.money(1234567), /^\$/);
  assert.equal(E.CITIES[0], 'San Francisco');
  E.bindView({ country: 'in', name: 'A', co: 'B', city: 'Pune' } as any);
  assert.equal(E.CITIES[0], 'Bengaluru');
});

test('every country has its own startup line-up, and every new category plays', () => {
  const lists: Record<string, string[]> = {};
  for (const id of ['in', ...Object.keys(E.PACKS)]) {
    E.setCountry(id);
    const live = (E.SECTORS as any[]).filter(s => !s.hidden);
    lists[id] = live.map(s => s.id);
    assert.ok(live.length >= 10, `${id} has ${live.length} categories`);
    assert.ok(live.some(s => s.grp === 'tech') && live.some(s => s.grp === 'goods'), `${id} has both groups`);
    for (const s of live) {
      for (const k of ['name', 'like', 'pitch', 'co', 'tag', 'story']) assert.ok(s[k], `${id}.${s.id}.${k}`);
      assert.ok(typeof s.vpu === 'number' && typeof s.g === 'number', `${id}.${s.id} mechanics`);
      assert.ok((E.GSTR as any)[s.id], `${id}.${s.id} tax rate`);
      if (id !== 'in') { const m = [s.name, s.like, s.pitch, s.story, s.first || ''].join(' ').match(indiaRe((E.PACKS as any)[id])); assert.equal(m, null, `${id}.${s.id}: ${m && m[0]}`); }
    }
    // the ten originals remain available (hidden) for old saves
    for (const o of ['qcom', 'upi', 'saas', 'edtech', 'food', 'razor', 'chips', 'skincare', 'coffee', 'shoes']) assert.ok((E.SECTORS as any[]).some(s => s.id === o), `${id} keeps ${o}`);
  }
  assert.notDeepEqual(lists.us, lists.in);
  assert.notDeepEqual(lists.ng, lists.uk);
  // play a short game in every brand-new category
  let n = 0;
  for (const id of ['in', ...Object.keys(E.PACKS)]) {
    E.setCountry(id);
    const fresh = (E.SECTORS as any[]).filter(s => !s.hidden && s.base);
    const cities = id === 'in' ? E.CITIES : (E.PACKS as any)[id].cities;
    for (const s of fresh) {
      const r = play(70 + n, 'diligent', s.id, cities[n % 6], 2026, id, undefined, { maxMi: 48 }); // four years: campus, rounds and events, without the slow late game
      // a long-running company still working towards its IPO is fine; one that stops making progress is not
      assert.ok(r.end !== 'STUCK' && (r.end !== 'timeout' || r.goal >= 4), `${id}.${s.id}: ${r.end} ${r.stuckAt}`);
      n++;
    }
  }
  assert.ok(n >= 40, `played ${n} new categories`);
  E.setCountry('in');
});

test('the Lagos traffic card only shows for a Lagos team', () => {
  const seen: string[] = [];
  play(343, 'diligent', 'logistics', 'Ibadan', 2026, 'ng', undefined, { origin: 'returnee', onStep: (s: any) => { if (s.phase === 'garage' && s.card === 'ng_traffic') seen.push(`${s.city} team ${s.team}`); } } as any);
  assert.deepEqual(seen, [], 'an Ibadan company never sees "Lagos traffic"');
});

test('word swaps do not leave "the the" or "Finals final" behind', () => {
  const t = 'Traffic spikes 20x during the IPL final ad slot you paid for.';
  for (const c of ['us', 'uk', 'sg', 'ae', 'ng']) {
    const out = (E as any).PACKS[c] ? locOf(c, t) : t;
    assert.doesNotMatch(out, /\bthe the\b|Finals final/i, `${c}: ${out}`);
  }
});

test('UAE cards do not assume the company is in Dubai', async () => {
  const { LOCAL } = await import('../lib/engine/countries/local.ts');
  const all = [...LOCAL.ae.cards, ...LOCAL.ae.events];
  for (const c of all) for (const ch of c.c) assert.doesNotMatch(ch.l, /\b(from|in) Dubai\b/, `${c.id}: ${ch.l}`);
  const swf = all.find((c) => c.id === 'ae_swf')!;
  assert.equal(swf.when!({ city: 'ADGM' }), false, 'an Abu Dhabi company is not asked to move to Abu Dhabi');
  assert.equal(swf.when!({ city: 'Sharjah' }), true);
});

test('the EntrePass card needs a co-founder who is not already local', async () => {
  const { LOCAL } = await import('../lib/engine/countries/local.ts');
  const ep = LOCAL.sg.cards.find((c) => c.id === 'sg_ep')!;
  assert.equal(ep.when!({ flags: {}, origin: 'student' }), false, 'a solo founder has no co-founder to sponsor');
  assert.equal(ep.when!({ flags: { priya: 'cofounder' }, origin: 'returnee' }), false, "a returnee's Priya is a local founder");
  assert.equal(ep.when!({ flags: { priya: 'cofounder' }, origin: 'student' }), true);
  assert.ok(!/\bhe\b/i.test(JSON.stringify(ep)), 'Priya is "she"');
});

test('abroad, a cast member\'s first and last names come from the same community', () => {
  const pools = (E as any).PACKS.ae.pools;
  const poolOf = (first: string) => Object.values(pools).find((p: any) => p.f.includes(first) || p.m.includes(first)) as any;
  for (let seed = 1; seed <= 12; seed++) {
    const s: any = E.newGame({ name: 'Sam Lee', co: 'Kite' + seed, city: 'Sharjah', sector: 'saas', year: 2026, seed, now: 1_800_000_000_000, country: 'ae' } as any).state;
    for (const k of ['priya', 'meera', 'kabir', 'rohan', 'vikram']) {
      const [f, ...l] = String(s.cast[k]).split(' ');
      assert.ok(poolOf(f).l.includes(l.join(' ')), `${k}: ${s.cast[k]}`);
    }
  }
});

test('the student story uses local words outside India', () => {
  for (const c of ['us', 'uk', 'sg', 'ae', 'ng']) {
    const t = locOf(c, 'Placement interviews start Monday. / I am skipping placements too. / a proper job, and a marriage proposal is waiting on hold. / skipping campus placements');
    assert.ok(!/placement|marriage proposal/i.test(t), `${c}: ${t}`);
  }
});

test('a queued card that no longer fits is skipped', () => {
  let now = Date.UTC(2026, 0, 5);
  let s: any = E.newGame({ name: 'A', co: 'Alpha', city: 'Kallang', sector: 'edtech', year: 2026, seed: 7, now, country: 'sg', origin: 'student' } as any).state;
  const queued = s.q[0]; // whatever the opening queues first for this industry
  s.q = ['sg_ep', ...s.q]; // the EntrePass card needs a co-founder
  s = E.act(s, { type: 'choose', i: 1 }, (now += 60000)).state; // "Go solo for now"
  for (let k = 0; k < 5 && s.pending; k++) s = E.act(s, { type: 'dismiss', t: String(s.pending.k).slice(0, 10) }, (now += 60000)).state;
  s = E.act(s, { type: 'next' }, (now += 3600000 * 24)).state;
  assert.equal(s.flags.priya === 'cofounder', false);
  assert.notEqual(s.card, 'sg_ep');
  assert.ok(queued, 'the opening queues a card');
  assert.equal(s.card, queued, 'the next queued card plays instead');
  assert.ok(!s.q.includes('sg_ep'));
  E.setCountry('in');
});

test('the always-loaded country facts match the full packs, and the browser build starts with India only', async () => {
  const { META, COUNTRY_LIST } = await import('../lib/engine/countries/meta.ts');
  const { PACKS } = await import('../lib/engine/countries/index.ts');
  assert.deepEqual(Object.keys(META), Object.keys(PACKS));
  for (const [id, p] of Object.entries(PACKS) as any) {
    const m = META[id];
    for (const k of ['id', 'name', 'adj', 'flag', 'sym', 'm', 'cities'] as const) assert.deepEqual(m[k], p[k], `${id}.${k}`);
    assert.equal(m.nm, p.pools.s?.m?.[0] || '', `${id}.nm`);
  }
  assert.equal(COUNTRY_LIST.length, 1 + Object.keys(PACKS).length);
  const { BOOT } = await import('../lib/engine/countries/boot-client.ts');
  assert.equal(BOOT, null);
  const cfg = fs.readFileSync(new URL('../next.config.ts', import.meta.url), 'utf8');
  assert.match(cfg, /boot-client/, 'next.config.ts swaps boot.ts for boot-client.ts in the browser build');
});

test('the data-breach card abroad does not carry India\'s 6-hour CERT-In deadline', async () => {
  const { PACKS } = await import('../lib/engine/countries/index.ts');
  const { loc } = await import('../lib/engine/countries/base.ts');
  const t = 'Indian rules require reporting a cyber incident to CERT-In within 6 hours, and the DPDP Act requires telling affected users.';
  const want: Record<string, RegExp> = { uk: /ICO within 72 hours/, ng: /NDPC within 72 hours/, sg: /PDPC within 3 days/, ae: /without delay/, us: /state regulators/ };
  for (const [k, re] of Object.entries(want)) {
    const out = loc((PACKS as any)[k], t);
    assert.ok(re.test(out) && !/6 hours|CERT-In/.test(out), `${k}: ${out}`);
  }
});

test('rival company names fit any business: no payments, shopping or food names', async () => {
  const { LOCAL } = await import('../lib/engine/countries/local.ts');
  const base = /const RIVALS\s*=\s*\[([^\]]*)\]/.exec(fs.readFileSync(new URL('../lib/engine/core.ts', import.meta.url), 'utf8'))![1];
  const all = [base, ...Object.values(LOCAL as any).map((l: any) => l.rivals.join(','))].join(',');
  assert.ok(!/Pay\b|Kart|Rupee|Kopi|Jollof/.test(all), all);
});
