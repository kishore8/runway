/* ================================================================================================================
   A BUILDING IS CALLED BY A PLACE
   The business kits name each building after the work done in it: "RBI Compliance", "Merchant Onboarding",
   "Customer Care", "Growth Team". On a list of buildings those read as departments, and a player cannot tell which
   one is a place to build. Here every such name gets the word for the place: "RBI Compliance Office", "Merchant
   Onboarding Office", "Customer Care Centre", "Growth Office".

   The kit name stays the source. A name that already has a place in it (Lab, Studio, Desk, Hub, Kiosks...)
   is left alone. Capacity buildings (farm, wh) are left alone too: many are networks or platforms, and in the
   sectors with their own facility the building is already called by its stage ("Payment desk", "Merchant centre").
   A name that would grow past LIMIT characters is left as it is, so labels and signs keep fitting.
   ================================================================================================================ */
export const LIMIT = 36;
const PLACE =
  /\b(labs?|office|offices|centres?|centers?|hub|warehouse|depot|desk|studio|kitchens?|plant|factory|line|workshop|academy|school|stations?|corner|cell|tower|farm|house|room|units?|clinic|counter|kiosks?|atelier|roastery|helpline|stop|yard|park|campus|exchange|hall|works|gallery|suite|bay|shed|terminal|cluster|organ)\b/i;
/* what the place is, for each kind of building */
const WORD: Record<string, string> = {
  shield: 'Office',
  sales: 'Office',
  mkt: 'Office',
  hub: 'Centre',
  lab: 'Lab',
  ai: 'Lab',
  acad: 'Centre',
};
/* a sales name that is only a list of who is sold to ("Boutiques and Malls") needs the word "Sales" as well */
const SELLING = /(sales|partnerships?|partners|accounts|onboarding|contracts|admissions|advisors?|network|trade)$/i;

export function place(t: string, name: string): string {
  const word = WORD[t];
  if (!word || !name) return name;
  /* "Customer Success (US hours)": the note in brackets stays at the end */
  const m = name.match(/^(.*?)(\s*\([^)]*\))?$/),
    tail = (m && m[2]) || '';
  let base = ((m && m[1]) || name).trim();
  if (PLACE.test(base)) return name;
  /* a team or a force works somewhere: "Growth Team" is the Growth Office */
  base = base.replace(/\s+(team|force)$/i, '');
  const full = `${base}${t === 'sales' && !SELLING.test(base) ? ' Sales' : ''} ${word}${tail}`,
    short = `${base} ${word}${tail}`;
  return full.length <= LIMIT ? full : short.length <= LIMIT ? short : name;
}
