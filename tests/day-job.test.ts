// The side hustle: the salary is real, the evenings cost growth, and the job ends.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../lib/engine/content.ts';
import * as E from '../lib/engine/core.ts';
import { eveningsOnly, jobArcs, jobSalary, jobShare, startingSalary } from '../lib/engine/day-job.ts';
import { play } from './sim.ts';

const T0 = Date.UTC(2026, 11, 4, 5, 0);
const start = (origin: string) => E.newGame({ name: 'A', co: 'Kite', city: 'Pune', sector: 'coffee', year: 2026, seed: 7, now: T0, origin } as any).state as any;

test('only a side hustle has a salary, and it follows the answer to the manager', () => {
  assert.equal(jobSalary(start('laidoff')), 0);
  assert.equal(eveningsOnly(start('laidoff')), 1);
  const s = start('sidehustle');
  assert.ok(s.jobPay >= 30000 && s.jobPay % 5000 === 0, String(s.jobPay));
  assert.equal(jobSalary(s), s.jobPay);
  assert.equal(eveningsOnly(s), 0.75);
  s.flags.job = 'hide'; assert.equal(jobSalary(s), s.jobPay);
  s.flags.job = 'part'; assert.equal(jobSalary(s), s.jobPay / 2);
  assert.equal(E.castRole(s, 'vikram'), 'Your manager');
  s.flags.job = 'quit'; assert.equal(jobSalary(s), 0); assert.equal(eveningsOnly(s), 1);
  assert.equal(E.castRole(s, 'vikram'), 'Your old boss');
  s.flags.job = undefined; s.phase = 'hq'; assert.equal(jobShare(s), 0, 'nobody runs a campus from a day job');
  assert.ok(startingSalary(130000) < 130000, 'the salary slows the burn, it does not pay for the company');
});

test('the salary lands in the books each month, the manager and HR both turn up, and the job is over within fifteen months', () => {
  for (const seed of [5201, 5202, 5203, 5204]) {
    const titles = new Set<string>(); let months = 0, last = -1, seenPay = 0, final: any = null;
    const r: any = play(seed, 'diligent', 'coffee', 'Pune', 2026, 'in', undefined, { origin: 'sidehustle', maxMi: 16, onStep: (s: any) => {
      if (s.card === 'arc' && s.arcCard?.title) titles.add(String(s.arcCard.title));
      if (s.out?.rep?.pay) seenPay = s.out.rep.pay;
      if (s.mi !== last) { last = s.mi; if (jobSalary(s)) months++; }
      final = s;
    } } as any);
    assert.equal(r.errors, 0);
    assert.ok([...titles].some((t) => t.includes('manager has found')), `seed ${seed}: the manager: ${[...titles]}`);
    assert.ok(seenPay > 0, 'the month\'s result says what the job paid');
    assert.ok(months >= 3, `seed ${seed}: paid for ${months} months`);
    assert.equal(jobSalary(final), 0, `seed ${seed}: still employed after ${final.mi} months (${final.flags.job})`);
    assert.ok(JSON.stringify(final.led || final.books || {}).includes('Salary from your day job'), 'the ledger names it');
  }
});

test('every way out of the job is a trade, and every path ends it', () => {
  const s: any = { origin: 'sidehustle', phase: 'garage', jobPay: 50000, mi: 5, flags: {} };
  const [first, second] = jobArcs({ S: () => s, fl: (k: string) => s.flags[k], ago: () => 3, money: String });
  assert.ok(first.when() && !second.when());
  s.flags.job = 'part'; assert.ok(!first.when() && second.when());
  s.flags.job = 'quit'; assert.ok(!first.when() && !second.when());
  for (const c of second.c as any[]) for (const o of c.odds ? [c.win, c.lose] : [c]) assert.equal(o.flag.job, 'quit');
});
