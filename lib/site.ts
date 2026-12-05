/*
 * Who runs Runway, shown on the legal pages. Set these in Vercel (Settings → Environment Variables):
 *   NEXT_PUBLIC_OPERATOR_NAME     your full legal name, exactly as on your PAN (Razorpay checks it)
 *   NEXT_PUBLIC_OPERATOR_ADDRESS  a postal address for legal notices (Razorpay asks for one)
 * Until they are set, the pages say "the Runway team" and leave the address out.
 */
/* Who runs Runway is hidden for now (no personal name or home address on the site). When there is a
   business name or an office address, set NEXT_PUBLIC_SHOW_OPERATOR=1 in Vercel along with the two
   variables above. Selling gem packs stays off while this is hidden (see SALES_ON). */
const SHOW_OPERATOR = process.env.NEXT_PUBLIC_SHOW_OPERATOR === '1';
/** Gem packs for real money: paused until the operator details are public again. */
export const SALES_ON = SHOW_OPERATOR;
export const SITE = {
  name: 'Runway',
  url: 'https://runwaygame.app',
  email: 'support@runwaygame.app',
  operator: SHOW_OPERATOR ? (process.env.NEXT_PUBLIC_OPERATOR_NAME || '').trim() : '',
  address: SHOW_OPERATOR ? (process.env.NEXT_PUBLIC_OPERATOR_ADDRESS || '').trim() : '',
  country: 'India',
  updated: '1 December 2026',
};

/** "Runway is run by <name>, an individual based in India" or a neutral fallback. */
export const operatorLine = () =>
  SITE.operator ? `${SITE.name} is run by ${SITE.operator}, an individual based in ${SITE.country}.` : `${SITE.name} is run by an independent developer based in ${SITE.country}.`;
