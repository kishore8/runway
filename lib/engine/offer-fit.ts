/** Offer terms and company conditions are evaluated independently of the attempt counter. */
type Offer = {
  role: string; after: number | null; morale: number; reach: number; stage: number; overdue: number;
  boom: boolean; poacher?: string; pending: number;
};
export function objection(x: Offer): string {
  const senior = ['law','cfo'].includes(x.role);
  const people = ['sup','ops','hr'].includes(x.role);
  const months = x.after ?? 99;
  if (months < 1) return 'asked how the first salary would be paid';
  if (x.overdue > 0 && months < 3) return 'asked about outstanding bills and the next payroll';
  const team = (x.morale - 50) * (people ? .55 : .4);
  const reputation = (x.reach - 25) * (['mkt','rep'].includes(x.role) ? .4 : .25);
  const stability = Math.min(6, months - 3) + Math.min(8, x.stage * 2) - (x.overdue > 0 ? 5 : 0);
  const appeal = 6 + team + reputation + stability - Math.min(6, x.pending * 2);
  if (appeal >= (senior ? 7 : 0) + (x.boom ? 6 : 0) + (x.poacher ? 4 : 0)) return '';
  if (x.morale < 45) return 'heard the team is unhappy';
  if (x.overdue > 0) return 'asked about outstanding bills';
  if (months < 3) return 'asked how long the company could cover payroll';
  if (senior && x.stage < 1) return 'wants a company that has raised money';
  if (x.poacher) return 'accepted an offer from ' + x.poacher;
  if (x.boom) return 'accepted another offer during the hiring rush';
  if (x.pending) return 'asked who would onboard the new team';
  return 'wanted more evidence of customer demand';
}
