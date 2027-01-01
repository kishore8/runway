/** Reassess after the meeting so new evidence and changes in the business count. */
export function investorReview(aligned: boolean, score: number, accounts: { sat: number }[], churn: number, users: number) {
  const ratings = accounts.map(a => a.sat).filter(Number.isFinite);
  const mean = ratings.length ? ratings.reduce((a, b) => a + b, 0) / ratings.length : 65;
  const poor = churn > 8 || mean < 50;
  const strong = !poor && churn <= 5 && mean >= 65;
  const bar = 58;
  return {
    meeting: score >= bar - 15,
    references: users >= 5 && score < bar + 10 && score >= bar - 20,
    partner: score >= bar,
    summary: churn <= 4 ? 6 : -6,
    curated: churn > 12 || mean < 40 ? -8 : 9,
    open: poor ? -16 : strong ? 18 : 3,
    feedback: poor ? 'Customers raised concerns. ' + (churn > 8 ? 'Monthly churn reached ' + churn + '%.' : 'Key accounts averaged ' + Math.round(mean) + '/100 satisfaction.')
      : strong ? 'The calls confirmed repeat use. Monthly churn was ' + churn + '%.'
      : 'Several customers are still evaluating alternatives. The associate wants a longer record.',
    reason: !aligned ? 'The deck led with a different priority from the fund’s mandate.'
      : poor ? 'Customer retention did not support the pitch.'
      : 'The growth and spending record fell short of the fund’s bar.',
  };
}

/** Fewer alternatives and a shorter runway give the fund more leverage. */
export function termPressure(confidence: number, runway: number, alternatives: number, aligned: boolean, arrears: boolean) {
  const pressure = .55 + (55 - confidence) / 120 + (runway < 3 ? .22 : runway < 6 ? .1 : runway >= 12 ? -.1 : 0)
    - Math.min(3, alternatives) * .09 - (aligned ? .07 : 0) + (arrears ? .15 : 0);
  return Math.max(0, Math.min(1, pressure));
}

type Numbers = { sales: number; burn: number; churn: number; discount: number; concentration: number; launches: number; payback: number };
export function promiseTarget(key: string, baseline: Numbers) {
  switch (key) {
    case 'own_burn': return { metric: 'burn', months: 6, limit: baseline.burn * 2 / 3 };
    case 'rs_leave':
    case 'own_churn_hi': return { metric: 'churn', months: 6, limit: baseline.churn / 2 };
    case 'rs_sale':
    case 'own_discount': return { metric: 'discount', months: 3, limit: 0 };
    case 'rs_top':
    case 'own_concentration': return { metric: 'concentration', months: 12, limit: .2 };
    case 'own_unit_bad': return { metric: 'payback', months: 12, limit: 12 };
    case 'own_rival_knows': return { metric: 'launches', months: 6, limit: baseline.launches + 1 };
    case 'own_why_now': return { metric: 'sales', months: 12, limit: baseline.sales * 2 };
    default: return null;
  }
}

export function reviewTarget(target: {metric: string; limit: number}, now: Numbers) {
  const actual = now[target.metric as keyof Numbers];
  const higher = target.metric === 'sales' || target.metric === 'launches';
  return { kept: higher ? actual >= target.limit : actual <= target.limit, actual };
}
