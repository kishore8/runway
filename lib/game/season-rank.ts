// Season-run table ranking. Pure: no database, so it can be tested directly.
export type SeasonRow = { name: string; company: string; country: string; city: string; sector: string; value: number | null; growth: number | null; me: boolean; ended: string | null };

export function rankSeason(rows: any[], meId: string): SeasonRow[] {
  return rows
    .map((r) => {
      const v = r.value == null ? null : Number(r.value), st = r.start_value == null ? null : Number(r.start_value);
      const growth = v != null && st != null && st > 0 ? Math.round(((v - st) / st) * 10000) / 10000 : v != null ? 0 : null;
      return { name: r.display_name || 'Founder', company: r.company, country: r.country || 'in', city: r.city, sector: r.sector, value: v, growth, me: r.user_id === meId, ended: r.status === 'ended' && r.ending !== 'season' ? r.ending : null };
    })
    .sort((a, b) => (b.growth ?? -Infinity) - (a.growth ?? -Infinity) || (b.value ?? -1) - (a.value ?? -1));
}

