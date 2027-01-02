// The format of a saved game (lib/engine/save-format.ts), and the archive of saves written by older versions
// (tests/fixtures/saves): every one loads, is brought up to the current format, plays on, and breaks no rule.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import * as E from '../lib/engine/core.ts';
import { FORMAT, MIGRATIONS, formatOf, upgrade } from '../lib/engine/save-format.ts';
import { broken, brokenBetween } from '../lib/engine/invariants.ts';

const dir = new URL('./fixtures/saves/', import.meta.url);
const files = readdirSync(dir)
  .filter((f) => f.endsWith('.json'))
  .sort();
const raw = (f: string) => readFileSync(new URL(f, dir), 'utf8');
const manifest: Record<string, string> = JSON.parse(
  readFileSync(new URL('./fixtures/saves.manifest.json', import.meta.url), 'utf8'),
);

/* a plain player: the first answer to every card, and the clock */
function playOn(s: any, months: number, each: (s: any) => void) {
  let now = (s.ts || 1_800_000_000_000) + 1000;
  const until = s.mi + months;
  for (let t = 0; t < 8000 && s.phase !== 'over' && s.mi < until; t++) {
    const p = s.pending;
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
        const r = E.act(s, a, now);
        if (!r.error) {
          s = r.state;
          moved = true;
          break;
        }
      }
      assert.ok(moved, 'stuck on a ' + p.k + ' card');
    } else {
      now += 6000;
      s = E.advance(s, now, 'live').state;
    }
    each(s);
    if (t % 50 === 49) s = JSON.parse(JSON.stringify(s)); // saved and reloaded on the way
  }
  return s;
}

test('the archive is there, from several versions, and no archived save has been edited', () => {
  assert.ok(files.length >= 16, 'archived saves: ' + files.length);
  assert.ok(new Set(files.map((f) => f.split('-')[0])).size >= 4, 'from at least four versions of the game');
  assert.deepEqual(
    Object.keys(manifest).sort(),
    files,
    'every archived save has a fingerprint, and every fingerprint a save',
  );
  for (const f of files)
    assert.equal(
      createHash('sha256')
        .update(readFileSync(new URL(f, dir)))
        .digest('hex'),
      manifest[f],
      f + ' has changed: archived saves are never edited',
    );
});

test('every archived save was written before formats were numbered, and is brought up to the current format', () => {
  for (const f of files) {
    const s = JSON.parse(raw(f));
    assert.equal(formatOf(s), 0, f);
    const done = upgrade(s);
    assert.equal(s.fmt, FORMAT, f);
    assert.equal(done.length, MIGRATIONS.length, f);
    assert.deepEqual(upgrade(s), [], f + ': a second time does nothing');
  }
});

test('every archived save loads in today’s game, plays six months, and breaks no always-true rule', () => {
  for (const f of files) {
    let s = JSON.parse(raw(f));
    E.bindView(s);
    assert.deepEqual(broken(s), [], f + ' on loading');
    const started = s.mi;
    let prev = { mi: s.mi, ts: s.ts, phase: s.phase },
      steps = 0;
    s = playOn(s, 6, (now) => {
      steps++;
      const bad = [...broken(now), ...brokenBetween(prev, now)];
      assert.deepEqual(bad, [], `${f}, step ${steps}, month ${now.mi}`);
      prev = { mi: now.mi, ts: now.ts, phase: now.phase };
    });
    assert.ok(s.phase === 'over' || s.mi >= started + 6, `${f} stopped at month ${s.mi}`);
    assert.equal(s.fmt, FORMAT, f + ' is saved in the current format once it has been played');
  }
});

test('the migrations are numbered 1 to FORMAT with no gaps, and each says what it does', () => {
  assert.ok(FORMAT >= 1);
  MIGRATIONS.forEach((m, i) => {
    assert.equal(m.to, i + 1);
    assert.ok(m.what.length > 30, 'migration ' + m.to + ' says what it does');
    assert.equal(typeof m.up, 'function');
  });
});

test('format 1 repairs the two faults it is for, and nothing else', () => {
  // as a save holds them: NaN is kept as nothing (null)
  const s: any = {
    phase: 'hq',
    cash: 5,
    loans: [
      { k: 'debt', emi: 5000, left: 9 },
      { k: 'rbf', emi: null, share: 0.08, left: 100 },
      { k: 'rbf', share: 0.05, left: 7 },
    ],
    mrrPct: null,
    users: 10,
  };
  upgrade(s);
  assert.deepEqual(s.loans, [
    { k: 'debt', emi: 5000, left: 9 },
    { k: 'rbf', emi: 0, share: 0.08, left: 100 },
    { k: 'rbf', share: 0.05, left: 7, emi: 0 },
  ]);
  assert.ok(!('mrrPct' in s));
  assert.equal(s.cash, 5);
  assert.equal(s.users, 10);
  assert.equal(s.fmt, FORMAT);
  assert.deepEqual(broken({ ...s, morale: 50, hype: 50, mi: 1 }), []);
});

test('a save already in the current format is left byte for byte as it is', () => {
  const s: any = { phase: 'hq', fmt: FORMAT, loans: [{ k: 'rbf', emi: null }], mrrPct: null };
  const before = JSON.stringify(s);
  assert.deepEqual(upgrade(s), []);
  assert.equal(JSON.stringify(s), before, 'migrations it has already had do not run again');
});

test('a save from a newer version than this code is left alone, number and all', () => {
  const s: any = { phase: 'hq', fmt: FORMAT + 3, somethingNew: { a: 1 } };
  const before = JSON.stringify(s);
  assert.deepEqual(upgrade(s), []);
  assert.equal(JSON.stringify(s), before);
});

test('a new company is born in the current format, and keeps it through play and a save', () => {
  let s: any = E.newGame({
    name: 'A',
    co: 'K',
    city: 'Pune',
    sector: 'saas',
    year: 2026,
    seed: 3,
    now: 1_800_000_000_000,
    demo: true,
  } as any).state;
  assert.equal(s.fmt, FORMAT, 'from the moment it is created');
  s = E.advance(s, 1_800_000_005_000, 'live').state;
  assert.equal(s.fmt, FORMAT);
  s = JSON.parse(JSON.stringify(s));
  s = E.advance(s, 1_800_000_010_000, 'live').state;
  assert.equal(s.fmt, FORMAT);
});

test('upgrading nothing, or something that is not a save, does nothing', () => {
  assert.deepEqual(upgrade(null), []);
  assert.deepEqual(upgrade(undefined), []);
  assert.deepEqual(upgrade('x' as any), []);
});
