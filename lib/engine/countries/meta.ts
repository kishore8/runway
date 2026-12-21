// The few facts about each country the game needs before (or without) loading its full pack:
// the start screen's country list and cities, money on leaderboards, expanding abroad.
// The full packs (us.ts, uk.ts ...) load only when someone plays there (foreign.ts, boot.ts).
// tests/country.test.ts checks this file against the packs.
export type Meta = { id: string; name: string; adj: string; flag: string; sym: string; m: number; nm: string; cities: string[] };
export const META: Record<string, Meta> = {
  us: { id: "us", name: "United States", adj: "American", flag: "🇺🇸", sym: "$", m: 0.08333333333333333, nm: "Carlos",
    cities: ["San Francisco","Austin","New York","Miami","Seattle","Boston","Los Angeles","Denver","Chicago","Atlanta","Raleigh","Salt Lake City","Pittsburgh","Nashville","Portland","San Diego"] },
  uk: { id: "uk", name: "United Kingdom", adj: "British", flag: "🇬🇧", sym: "£", m: 0.041666666666666664, nm: "Oliver",
    cities: ["London","Manchester","Edinburgh","Cambridge","Bristol","Birmingham","Leeds","Glasgow","Belfast","Oxford","Cardiff","Newcastle","Liverpool","Brighton","Sheffield","Nottingham"] },
  sg: { id: "sg", name: "Singapore", adj: "Singaporean", flag: "🇸🇬", sym: "S$", m: 0.05263157894736842, nm: "Wei Jie",
    cities: ["Raffles Place","one-north","Jurong","Marina Bay","Kallang","Changi","Tampines","Woodlands","Orchard","Paya Lebar","Novena","Bishan","Punggol","Sentosa","Toa Payoh","Tuas"] },
  ae: { id: "ae", name: "United Arab Emirates", adj: "Emirati", flag: "🇦🇪", sym: "AED ", m: 0.18518518518518517, nm: "Mohammed",
    cities: ["Dubai","Abu Dhabi","DIFC","Dubai Silicon Oasis","Sharjah","Business Bay","Dubai Marina","ADGM","Masdar City","Ras Al Khaimah","Yas Island","JLT","Ajman","Al Ain","Fujairah","Umm Al Quwain"] },
  ng: { id: "ng", name: "Nigeria", adj: "Nigerian", flag: "🇳🇬", sym: "₦", m: 12, nm: "Tunde",
    cities: ["Lagos","Abuja","Port Harcourt","Ibadan","Kano","Enugu","Benin City","Kaduna","Abeokuta","Owerri","Calabar","Jos","Ilorin","Akure","Warri","Uyo"] },
};
export const COUNTRY_LIST = [{ id: 'in', name: 'India', flag: '🇮🇳' }, ...Object.values(META).map((p) => ({ id: p.id, name: p.name, flag: p.flag }))];

// Only affects public onboarding. Existing companies still load their own country packs.
export const INDIA_ONLY_STARTS = true;
// Separate from where companies start: an Indian company can still open a branch abroad later (after Series B or a
// listing). Turning this off closes expansion; branches already open keep trading.
export const ABROAD_EXPANSION = true;
export function startingMarket(saved: string | null) {
  return !INDIA_ONLY_STARTS && saved && COUNTRY_LIST.some(c => c.id === saved) ? saved : 'in';
}
