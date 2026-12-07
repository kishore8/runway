import * as E from '../lib/engine/core.ts';
import '../lib/engine/content.ts';
const RE = /\bTDS\b|dollar|America-first|American-first|Texas|85 times|\bNRI\b|[Mm]onsoon|Betu|\bBeta\b|saree|\bsilk\b|Amma|\bDiwali\b|in America\b|America's|\bIT company|engineering college|arranged|dowry|joint family|\bpaisa\b|\bjugaad|lakh|crore|₹/;
for (const c of ['us', 'uk', 'sg', 'ae', 'ng']) {
  E.newGame({ name: 'A', co: 'Kite', sector: 'saas', year: 2026, seed: 1, now: 1.8e12, country: c } as any);
  const all: string[] = (E as any).dumpContent();
  const hits = [...new Set(all.filter((s) => RE.test(s)))];
  console.log('==', c, hits.length); hits.slice(0, 40).forEach((h) => console.log('  ', h.slice(0, 180)));
}
