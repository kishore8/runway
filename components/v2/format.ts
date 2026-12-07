// Indian number formats: lakh and crore, the way founders actually say them.
export function money(n: number, short = false): string {
  const a = Math.abs(n), sign = n < 0 ? '−' : '';
  if (a >= 1e7) return `${sign}₹${(a / 1e7).toFixed(a >= 1e9 ? 0 : a >= 1e8 ? 1 : 2).replace(/\.0+$/, '')}${short ? 'Cr' : ' crore'}`;
  if (a >= 1e5) return `${sign}₹${(a / 1e5).toFixed(a >= 1e6 ? 1 : 2).replace(/\.0+$/, '')}${short ? 'L' : ' lakh'}`;
  if (short && a >= 1000) return `${sign}₹${(a / 1000).toFixed(a >= 1e4 ? 0 : 1).replace(/\.0$/, '')}K`;
  return `${sign}₹${Math.round(a).toLocaleString('en-IN')}`;
}
export const num = (n: number) => Math.round(n).toLocaleString('en-IN');
export const pct = (x: number, d = 0) => `${(x * 100).toFixed(d)}%`;
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export function gameDate(start: { year: number; month: number }, mi: number) {
  const m = start.month + mi;
  return `${MON[((m % 12) + 12) % 12]} ${start.year + Math.floor(m / 12)}`;
}
export function waitText(ms: number) {
  if (ms <= 0) return 'now';
  const m = Math.ceil(ms / 60000);
  return m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m} min`;
}
export const runwayText = (r: number) => (r >= 99 ? 'Profitable' : r >= 60 ? '5+ years' : `${Math.max(0, Math.floor(r))} months`);

export const runwayShort = (r: number) => (r >= 99 ? 'Profit' : r >= 60 ? '5+ yrs' : `${Math.max(0, Math.floor(r))} mo`);
