import { groups, markets } from './founding.ts';

/*
 * What the start screen's paper says for each way a company can begin, and the "Surprise me" deal.
 * Drawn by app/founding-paper.tsx. Keep it small: this is in the first download.
 */
const IDEAS = groups.flatMap((g) => g.ideas.map((i) => i));
const CITIES = Object.keys(markets);

type Paper = { title: string; from: string; line: string; bank: string };
export const PAPERS: Record<string, Paper> = {
  laidoff: { title: 'Notice of separation', from: 'Human Resources, 9:02 am', line: 'Your role has been impacted. Your access ends at 9:17.', bank: 'Severance' },
  quit: { title: 'Letter of resignation', from: 'To my manager', line: 'No to the promotion. No to the 40% raise. I am leaving.', bank: 'Savings' },
  sidehustle: { title: 'Payslip', from: 'Your day job, this month', line: 'Your salary keeps coming. You build in the evenings.', bank: 'Savings' },
  student: { title: 'Student identity card', from: 'Final year, hostel Block C', line: 'Placements start Monday. My side project has real users.', bank: 'Savings' },
  heir: { title: 'Family ledger', from: 'Page 1, in your father’s hand', line: 'Here is some money. If it fails, you come back and run the shop.', bank: 'From family' },
  returnee: { title: 'Boarding pass', from: 'One way, after eight years abroad', line: 'Everything here is faster than you remember.', bank: 'Savings' },
  serial: { title: 'Share certificate', from: 'Last company, cancelled', line: 'You know the mistakes now. So do the investors who remember you.', bank: 'Savings' },
};

/* ---------- a company nobody has thought of yet ---------- */
const FIRST = ['Neem', 'Banyan', 'Monsoon', 'Lantern', 'Kite', 'Marigold', 'Tamarind', 'Copper', 'Saffron', 'Mynah', 'Gully', 'Terrace'];
const LAST: Record<string, string> = {
  qcom: 'Carts', food: 'Tiffins', logistics: 'Freight', agri: 'Farms', saas: 'Labs', upi: 'Pay', health: 'Clinic', edtech: 'Classes', aiglobal: 'Agents',
  insure: 'Cover', gaming: 'Arcade', skincare: 'Skin', coffee: 'Roasters', chips: 'Crisps', razor: 'Shave', ev: 'Motors', solar: 'Solar', shoes: 'Soles', prop: 'Homes', deeptech: 'Drones',
};
const pick = <T,>(list: readonly T[], not?: T): T => {
  const rest = list.filter((x) => x !== not);
  return rest[Math.floor(Math.random() * rest.length)];
};
export function dealt(sector: string, city: string, story: string, stories: string[]) {
  const next = pick(IDEAS.map((i) => i[0] as string), sector);
  return { sector: next, city: pick(CITIES, city), story: pick(stories, story), company: `${pick(FIRST)} ${LAST[next] || 'Works'}` };
}
