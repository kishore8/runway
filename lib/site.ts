/*
 * Who runs Runway, shown on the legal pages. Set these in Vercel (Settings → Environment Variables):
 *   NEXT_PUBLIC_OPERATOR_NAME     your full legal name, exactly as on your PAN (Razorpay checks it)
 *   NEXT_PUBLIC_OPERATOR_ADDRESS  a postal address for legal notices (Razorpay asks for one)
 * Until they are set, the pages say "the Runway team" and leave the address out.
 */
export const SITE = {
  name: 'Runway',
  url: 'https://runwaygame.app',
  email: 'support@runwaygame.app',
  operator: (process.env.NEXT_PUBLIC_OPERATOR_NAME || '').trim(),
  address: (process.env.NEXT_PUBLIC_OPERATOR_ADDRESS || '').trim(),
  country: 'India',
  updated: '29 November 2026',
};

/** "Runway is run by <name>, an individual based in India" or a neutral fallback. */
export const operatorLine = () =>
  SITE.operator ? `${SITE.name} is run by ${SITE.operator}, an individual based in ${SITE.country}.` : `${SITE.name} is run by an independent developer based in ${SITE.country}.`;
