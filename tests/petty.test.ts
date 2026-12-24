// Small change: the team pays a trivial bill on two routine matters without asking (lib/engine/mind/petty.ts).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pick, isMatter, note, PETTY, PURSE } from '../lib/engine/mind/petty.ts';

const desks = [{ l: 'Hire a compliance officer (₹4.7L)', hire: 'co', fee: 470000, fx: { cash: -470000 } }, { l: 'Leave the desks empty for now', fx: {} }] as any[];
const city = [{ l: 'Send two people from HQ for two months', fx: { morale: -3 } }, { l: "Pay a recruiter to fill Pune's desks (₹1.38L)", fx: { cash: -138000 } }, { l: 'Leave it for now', fx: { usersPct: -1.5 } }] as any[];
const TD = 'Your Compliance Office has 2 empty desks', TC = 'Pune is short of people', BIG = 1e9, CASH = 5e8;

test('a big company with money in the bank is not asked about a recruiter or one hire', () => {
  assert.equal(pick(TD, desks, BIG, CASH, false), 0);
  assert.equal(pick(TC, city, BIG, CASH, false), 1);
});
test('the same bill in a small company is the founder\'s to decide', () => {
  assert.equal(pick(TD, desks, 470000 / PETTY, CASH, false), -1, 'exactly a thousandth is not under it');
  assert.equal(pick(TD, desks, 2e8, CASH, false), -1);
  assert.equal(pick(TC, city, 5e7, CASH, false), -1);
});
test('not when cash is what matters most, and not when it is a real share of the cash left', () => {
  assert.equal(pick(TD, desks, BIG, CASH, true), -1);
  assert.equal(pick(TD, desks, BIG, 470000 / PURSE - 1, false), -1);
  assert.equal(pick(TD, desks, BIG, 0, false), -1);
  assert.equal(pick(TD, desks, 0, CASH, false), -1);
});
test('only these two matters', () => {
  assert.ok(isMatter(TD) && isMatter('Your Lab has 1 empty desk') && isMatter(TC));
  assert.equal(pick('A customer’s angry post is going viral', desks, BIG, CASH, false), -1);
  assert.equal(pick('Ashwin Krishnan wants to lead', desks, BIG, CASH, false), -1);
});
test('two ways to spend, or anything only a founder can agree to, still comes to the founder', () => {
  const two = [...city, { l: 'Open a second office there (₹90k)', fx: { cash: -90000 } }];
  assert.equal(pick(TC, two, BIG, CASH, false), -1);
  assert.equal(pick(TC, [...city, { l: 'Make it a rule', rule: { f: 'city', i: 1 }, fx: { cash: -138000 } }], BIG, CASH, false), -1);
  assert.equal(pick(TC, [city[0], { ...city[1], odds: 0.5 }, city[2]], BIG, CASH, false), -1);
  assert.equal(pick(TC, [city[0], city[2]], BIG, CASH, false), -1, 'nothing to pay means nothing to settle');
});
test('the inbox says who decided and why', () => {
  assert.match(note('Hire a compliance officer (₹4.7L)', 'The offer goes out.'), /^Small change for a company your size, so your team went ahead: “Hire a compliance officer \(₹4\.7L\)”\. The offer goes out\.$/);
});
test('the mind uses it before a message is filed and writes the note after', () => {
  const src = readFileSync(new URL('../lib/engine/systems/mind.ts', import.meta.url), 'utf8');
  assert.ok(src.includes('Petty.pick(') && src.includes('Petty.note('));
});
