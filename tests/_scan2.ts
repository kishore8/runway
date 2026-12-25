import * as E from '../lib/engine/core.ts';
import '../lib/engine/content.ts';
const RE = /CERT-In|\bPOSH\b|ONDC|DPDP|MeitY|[Mm]inistry|Udyam|FSSAI|RERA|NPCI|ten-minute|10-minute|kirana|Zomato|Swiggy|\bTDS\b|\bITR\b|Form 16|GSTR|\bPF\b|gratuity|Diwali|Holi|Navratri|Dhanteras|monsoon|Monsoon|\bauto\b|rickshaw|Shark Tank|BharatKart|Jhapaak|crores of viewers|\blakh\b|\bcrore\b/;
for (const c of ['us', 'uk', 'sg', 'ae', 'ng']) {
  E.newGame({ name: 'A', co: 'Kite', sector: 'saas', year: 2026, seed: 1, now: 1.8e12, country: c } as any);
  const all: string[] = (E as any).dumpContent();
  const hits = [...new Set(all.filter((s) => RE.test(s)))];
  console.log('==', c, hits.length); hits.slice(0, 30).forEach((h) => console.log('  ', (h.match(RE) || [''])[0], '|', h.slice(0, 150)));
}
