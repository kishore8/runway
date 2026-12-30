// The decision audit (docs/decision-audit.md) stays true: every place where a player's action can reach a draw of
// chance is one the record has read and classified, and every option label with a leaning word is one it lists.
// A new roll, or a new label that says how an option will go, fails here until it is read and written down.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { audit, functions, leaning, CHANCE } from './decision-audit.ts';

const DOC = fs.readFileSync(new URL('../docs/decision-audit.md', import.meta.url), 'utf8');
/** The function a lead ends in, or the action itself when the draw is written in the table of actions. */
const where = (x: { action: string; path: string[] }) => x.path[x.path.length - 1] || 'ACTIONS.' + x.action;

/** Every place in the engine that draws on chance, as the record classifies it. */
const READ: Record<string, 'roll' | 'world' | 'nothing' | 'not chance'> = {
  // a roll on the size of a result the player chose (R1), and a bet (R2)
  takeTerm: 'roll', relist: 'roll', smeList: 'roll', invest: 'roll',
  // a roll on whether a consequence of a choice arrives (R3 to R7)
  laterAdd__: 'roll', resolveMonth__: 'roll', cbStep__: 'roll', chainStep: 'roll', brainBeat: 'roll',
  // the world: which card comes, what the rival does, the market, who is for sale or raising, what an account asks for
  raid__: 'world', hqEvent__: 'world', drawCard__: 'world', scriptedCard: 'world', aheadMonth: 'world', rivalStep__: 'world', rivalBrain__: 'world', tricks: 'world', answerBack: 'world',
  marketTick__: 'world', shockStep__: 'world', seatStep__: 'world', boardStep__: 'world', boardChoices: 'world', opsRaise__: 'world', alUse__: 'world', liveAdd__: 'world',
  offers: 'world', targets: 'world', dealFlow: 'world', 'ACTIONS.attackMenu0': 'world', climH: 'world', accountsStep: 'world', challenger: 'world', shortlist: 'world', exitOpen__: 'world',
  // names, faces, the order of questions, and how long a message takes
  firstBuyer: 'nothing', albumAdd: 'nothing', cbNote: 'nothing', cameo: 'nothing', towerInfo: 'nothing', mergeEq: 'nothing', succOpts: 'nothing', surname: 'nothing', pickQs: 'nothing', ownQs: 'nothing', reach: 'nothing', 'ACTIONS.msg': 'nothing',
  raiseDeck__: 'nothing', partnerPitch__: 'nothing', RIV: 'nothing', qualTxt: 'nothing', tick: 'nothing', ageMonth: 'nothing', pressStep: 'nothing',
  // not chance at all: a local function called rnd that rounds, a file's own definition of hash, and a figure misnamed rnd
  ctxFx: 'not chance', profileOf: 'not chance', launchOdds: 'not chance',
};

test('the audit reads the whole table of player actions', () => {
  const a = audit();
  assert.ok(a.actions.length >= 99, String(a.actions.length));
  for (const name of ['choose', 'ev', 'msg', 'scene', 'pa', 'term', 'hire', 'build', 'levers', 'buyRival', 'attack', 'invest', 'fortnight', 'chainSign', 'launch', 'expand', 'acquire', 'sign', 'exitAccept']) assert.ok(a.actions.includes(name), name);
});

test('every draw of chance an action can reach has been read and classified', () => {
  const unread = [...new Set(audit().leads.map(where))].filter((w) => !READ[w]);
  assert.deepEqual(unread, [], 'read these, classify them in docs/decision-audit.md, then add them here');
});

test('every function in the engine that draws on dice has been read and classified', () => {
  const DICE = /\brng\(\)|\brnd\(|\bdice\(|\bwPick\(|Math\.random\(/;
  const draws = [...functions().values()].filter((f) => !['rng', 'rnd', 'dice', 'wPick'].includes(f.name) && f.body.split('\n').some((l) => DICE.test(l) && !/^\s*(\/\/|\/\*|\*)/.test(l))).map((f) => f.name);
  assert.ok(draws.length >= 25, String(draws.length));
  assert.deepEqual(draws.filter((n) => !READ[n]), [], 'read these, classify them in docs/decision-audit.md, then add them here');
  assert.ok(CHANCE.test('x = rng()') && CHANCE.test("hh('a', 1)") && !CHANCE.test('const rounding = 1'));
});

test('every roll is in the record by name', () => {
  for (const [name, kind] of Object.entries(READ)) if (kind === 'roll' || name === 'raid__') assert.ok(DOC.includes('`' + name.replace('ACTIONS.', '') + '`'), name + ' is not named in docs/decision-audit.md');
});

test('what is settled without dice stays without dice', () => {
  const F = functions();
  for (const name of ['pick0', 'buyRival__']) assert.match(F.get(name)!.body, /clears\(/, name);
  for (const name of ['pick0', 'buyRival__', 'oddsNow']) assert.doesNotMatch(F.get(name)!.body, /\brng\(\)|\bdice\(|Math\.random/, name);
  // the fortnight's rules draw on nothing
  for (const file of ['fortnight.ts', 'fortnight-squeeze.ts', 'fortnight-kinds.ts', 'systems/fortnight.ts']) assert.doesNotMatch(fs.readFileSync(new URL('../lib/engine/' + file, import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, ''), CHANCE, file);
});

test('option labels with a leaning word are the ones the record lists', () => {
  const labels = leaning();
  const best = labels.filter((x) => /\bbest\b/i.test(x.label)), other = labels.filter((x) => !/\bbest\b/i.test(x.label));
  assert.deepEqual(other.map((x) => x.label.replace(/\$\{[^}]*\}/g, 'customers')).sort(), ['Put a person back in charge of anything risky', 'Say something safe', 'Stop taking new customers until it is safe']);
  // "best" as in "your best people" describes who, not which option to take; a new one is still looked at
  assert.ok(best.length <= 17, best.map((x) => x.label).join(' | '));
  for (const x of other) assert.ok(DOC.includes(x.label.replace(/\$\{[^}]*\}/g, 'customers')), x.label);
});
