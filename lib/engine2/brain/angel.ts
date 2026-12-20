/** Read distinct decisions, never the number of times the card was opened.
 * Only a repeated approach that continued through the crisis changes the smaller cheque.
 * The original investment and both equity stakes remain available on their usual terms.
 */
type Decisions = { pilot?: string; rivalMet?: string; crisisMet?: string }
export function angelResponse(f: Decisions, helper?: string) {
 if (f.crisisMet === 'rescue' && (f.rivalMet === 'price' || f.pilot === 'paid')) {
  const earlier = f.rivalMet === 'price' ? 'matched the rival’s discount' : 'paid the buyer’s setup costs'
  return { points: -5, reason: `You ${earlier} and paid again to keep the group. I want to see customers renew at full price.` }
 }
 if (typeof helper === 'string' && f.crisisMet === 'hands' && (f.rivalMet === 'service' || f.pilot === 'small')) {
  const earlier = f.rivalMet === 'service' ? 'customer calls' : 'small trial'
  return helper
   ? { points: 5, reason: `After the ${earlier}, you and ${helper} cleared the backlog together. You’ve shown someone else can handle customers too.` }
   : { points: -5, reason: `After the ${earlier}, you took on the backlog alone. Who looks after customers while you sell?` }
 }
 return null
}
