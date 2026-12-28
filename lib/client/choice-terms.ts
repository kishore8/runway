/** Before commitment show the contract, never a forecast, evaluation, or outcome. */
export function contractTerms(c: any, preview: any, cost: string, money: (n: number) => string): string {
  const terms: string[] = cost ? [cost] : [];
  // Salary and debt service already account for the role, location and current rates.
  for (const s of [...(preview?.downs || []), ...(preview?.either || [])]) {
    if (typeof s !== 'string') continue;
    if (/^[^\s]+ a month (in salary|to repay)$/.test(s) || /^costs [^\s]+$/.test(s)) terms.push(s);
  }
  if (c.bridge) terms.push(`${money(c.bridge)} for ${c.bridgeP || 4}% equity`);
  if (c.buyout) terms.push(`Buyout · ${money(c.buyout)}`);
  if (c.fx?.own < 0 && c.stake == null) terms.push(`${-c.fx.own}% dilution`);
  if (c.stake > 0) terms.push(`${c.stake}% equity`);
  if (c.lev?.price != null) terms.push(`Price ×${c.lev.price}`);
  if (c.lev?.budget != null) terms.push(`Budget ${money(c.lev.budget)}/mo`);
  if (c.lev?.disc != null) terms.push(`Discount ${c.lev.disc}%`);
  if (c.fight) terms.push('A lost vote ends your run');
  if (c.sell || c.pe || c.shut || c.retire || c.leader) terms.push('Ends this run');
  return [...new Set(terms)].join(' · ');
}
