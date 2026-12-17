/*
 * A living economy, per country. Seasons follow each country's own calendar (Diwali only in India,
 * Black Friday in the US and UK, Chinese New Year and 11.11 in Singapore, Ramadan and Eid in the UAE,
 * "Detty December" in Nigeria). Consumer businesses and business-to-business companies feel different
 * seasons. Salaries and rents rise once a year, at the start of the country's financial year.
 *
 * season(country, b2b, month0to11, year) → {mul, name, note} (mul = demand multiplier, 1 = normal)
 */

// Ramadan's first day moves about 11 days earlier each year (approximate; actual dates depend on the moon).
export const RAMADAN: Record<number, [number, number]> = { 2017: [4, 27], 2018: [4, 16], 2019: [4, 6], 2020: [3, 24], 2021: [3, 13], 2022: [3, 2], 2023: [2, 23], 2024: [2, 11], 2025: [2, 1], 2026: [1, 18], 2027: [1, 8], 2028: [0, 28], 2029: [0, 16], 2030: [0, 5], 2031: [11, 15], 2032: [11, 4] };
// Chinese New Year falls in late January or February
const CNY: Record<number, number> = { 2017: 0, 2018: 1, 2019: 1, 2020: 0, 2021: 1, 2022: 1, 2023: 0, 2024: 1, 2025: 0, 2026: 1, 2027: 1, 2028: 0, 2029: 1, 2030: 1, 2031: 0, 2032: 1 };
// Diwali falls in October or November
const DIWALI: Record<number, number> = { 2017: 9, 2018: 10, 2019: 9, 2020: 10, 2021: 10, 2022: 9, 2023: 10, 2024: 10, 2025: 9, 2026: 10, 2027: 9, 2028: 9, 2029: 10, 2030: 9, 2031: 10, 2032: 9 };

export type Season = { mul: number; name: string; note: string };
const S = (mul: number, name: string, note: string): Season => ({ mul, name, note });
const NORMAL = S(1, '', '');

export function season(country: string | undefined, b2b: boolean, m: number, y: number): Season {
  const c = country || 'in';
  if (c === 'in') {
    if (b2b) return m === 2 ? S(1.18, 'Year-end budgets', 'March is the end of the financial year: companies rush to spend what is left of their budgets.') : m === 3 ? S(0.9, 'New financial year', 'Budgets reset in April. Buyers wait for approvals.') : NORMAL;
    const dw = DIWALI[y] ?? 10;
    if (m === dw) return S(1.25, 'Diwali season', 'Festive shopping is at its peak. Orders jump.');
    if (m === (dw + 11) % 12) return S(1.1, 'Festive build-up', 'Navratri and the build-up to Diwali bring shoppers out.');
    if (m === 5 || m === 6) return S(0.93, 'Monsoon slowdown', 'Heavy rain slows deliveries and footfall in many cities.');
    return NORMAL;
  }
  if (c === 'us') {
    if (b2b) return m === 11 ? S(1.12, 'Year-end budget flush', 'Companies spend what is left of this year\'s budgets.') : m === 0 ? S(0.92, 'January freeze', 'New budgets are not approved yet.') : NORMAL;
    if (m === 10) return S(1.22, 'Black Friday', 'The biggest shopping weekend of the year, and Cyber Monday after it.');
    if (m === 11) return S(1.18, 'Holiday season', 'Gift shopping until Christmas.');
    if (m === 0) return S(0.9, 'January slump', 'Shoppers are paying off the holidays.');
    return NORMAL;
  }
  if (c === 'uk') {
    if (b2b) return m === 2 ? S(1.12, 'Year-end budgets', 'Many companies close their books at the end of March.') : m === 7 ? S(0.92, 'Summer holidays', 'Decision makers are away in August.') : NORMAL;
    if (m === 10) return S(1.15, 'Black Friday', 'Black Friday deals have become a big week in Britain too.');
    if (m === 11) return S(1.22, 'Christmas', 'The busiest weeks of the year for shops.');
    if (m === 0) return S(0.9, 'January', 'Quiet after Christmas.');
    return NORMAL;
  }
  if (c === 'sg') {
    if (b2b) return m === 11 ? S(0.95, 'Year-end holidays', 'Many clients are travelling.') : NORMAL;
    const cny = CNY[y] ?? 1;
    if (m === cny) return S(1.15, 'Chinese New Year', 'Gifting and family visits drive spending before the holiday.');
    if (m === 10) return S(1.18, '11.11 sales', 'Singles\' Day is the biggest online sale of the year.');
    if (m === 11) return S(1.1, 'Year-end sales', 'Christmas and year-end promotions on Orchard Road and online.');
    return NORMAL;
  }
  if (c === 'ae') {
    const r = RAMADAN[y];
    if (r && m === r[0]) return S(b2b ? 0.9 : 1.12, 'Ramadan', b2b ? 'Shorter working hours slow business deals.' : 'Evenings are busy: iftar gatherings and late-night shopping.');
    if (r && m === (r[0] + 1) % 12) return S(b2b ? 1 : 1.18, 'Eid al-Fitr', 'Gifts, new clothes and family celebrations.');
    if (m === 6 || m === 7) return S(b2b ? 0.88 : 0.85, 'Summer', 'The heat sends many residents abroad. Things go quiet.');
    if (!b2b && (m === 11 || m === 0)) return S(1.12, 'Dubai Shopping Festival', 'Tourists and residents shop the festival deals.');
    return NORMAL;
  }
  if (c === 'ng') {
    if (b2b) return m === 11 ? S(0.92, 'December holidays', 'Offices empty out for Christmas.') : NORMAL;
    if (m === 11) return S(1.25, 'Detty December', 'Diaspora visitors, weddings and concerts: the whole country spends.');
    if (m === 0) return S(0.88, 'January', 'Wallets are empty after December.');
    if (m === 3) return S(1.06, 'Easter', 'Easter shopping and travel.');
    return NORMAL;
  }
  return NORMAL;
}

/** Yearly pay and rent rises, and the month the new year's rises arrive (0 = January). */
export const INFLATION = {
  in: { rate: 0.08, month: 3, note: 'Annual appraisals: salaries rise about 8%, and so does rent.' },
  us: { rate: 0.04, month: 0, note: 'Annual raises: salaries and rent rise about 4%.' },
  uk: { rate: 0.04, month: 3, note: 'New financial year: salaries and rent rise about 4%.' },
  sg: { rate: 0.04, month: 0, note: 'Annual raises: salaries and rent rise about 4%.' },
  ae: { rate: 0.04, month: 0, note: 'Annual raises: salaries and rent rise about 4%.' },
  ng: { rate: 0.15, month: 0, note: 'With high inflation, salaries and rent rise about 15% to keep up.' },
};

/** Loans cost more in a funding winter and less in a boom. */
export const LOAN_RATE = { boom: 0.9, normal: 1, winter: 1.25 };
