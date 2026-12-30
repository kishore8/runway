// Run from repo root with Node 22.18+ using node tests/founder-journey.ts [seed] [sector]
import '../lib/engine/content.ts';
import {play, type Visitor} from './sim.ts';

const seed = Number(process.argv[2] || 8003);
const sector = process.argv[3] || 'upi';
const decisions: any[] = [];
const issues: string[] = [];
const actions: Record<string, number> = {};
const milestones: Record<string, number> = {};
const visitor: Visitor = {
  name: 'Meera', company: sector === 'upi' ? 'SettleMint' : 'Neem Works',
  decide(labels, facts) {
    const tight = facts.cash < 300000;
    const tired = facts.morale < 50;
    const ranked = labels.map((label, i) => {
      let points = 0;
      const reasons: string[] = [];
      function prefer(re: RegExp, value: number, why: string) {
        if (re.test(label)) { points += value; reasons.push(why); }
      }
      prefer(/customer|merchant|settlement|fix|support|quality|security|reliab/i, 3, 'customer trust');
      prefer(/show|explain|pilot|test|talk|evidence|report|call/i, 2, 'verify first');
      prefer(/ignore|hide |bribe|shut down|close the company|quit|give up/i, -8, 'avoid abandonment');
      if (tired) prefer(/rest|time off|bonus|hire|train|team|delegate/i, 6, 'team under strain');
      if (tight) prefer(/collect|upfront|deposit|advance|extend|negotiate/i, 5, 'protect cash');
      if (tight) prefer(/spend|sponsor|cashback|buy |hire/i, -4, 'cash is tight');
      if (!tight && !tired) prefer(/expand|launch|build|integrat|partner/i, 2, 'capacity to grow');
      if (facts.month >= 60) prefer(/sell the company|take the offer|accept the sale|list now/i, 4, 'consider an exit');
      return {i, label, points, reasons};
    }).sort((a,b) => b.points - a.points || a.label.localeCompare(b.label,'en'));
    const pick = ranked[0];
    decisions.push({...facts, labels, selected: pick.label, reasons: pick.reasons, tied: ranked[1]?.points === pick.points});
    return pick.i;
  },
  record(a, r) {
    actions[a.type] = (actions[a.type] || 0) + 1;
    if (r.error) { issues.push(a.type + ' / ' + r.error); return; }
    const s = r.state;
    milestones[a.type] ??= s.mi || 0;
    if (s.phase === 'hq') milestones.campus ??= s.mi;
    if (s.listed) milestones.listed ??= s.mi;
    if (s.phase === 'over') milestones.ending ??= s.mi;
  }
};
const r = play(seed, 'diligent', sector, 'Hyderabad', 2026, 'in', undefined, {
  visitor, site: 0, hire: 0, client: true, gaps: true, maxMi: 150,
  report: (kind, message) => issues.push(kind + ' / ' + message),
});
const s = r.state;
console.log(JSON.stringify({seed, sector, founder: visitor.name, company: visitor.company, phase: s.phase,
  end: r.end, listed: r.listed, months: r.gameMonths, steps: r.steps, stuck: r.stuckAt, errors: r.errors,
  cash: Math.round(s.cash), users: Math.round(s.users), milestones, actions, issues, decisions}, null, 2));
if (s.phase !== 'over' || r.stuckAt || r.errors || !actions.firstOrder || !decisions.length) process.exitCode = 1;
