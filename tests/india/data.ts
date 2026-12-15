/*
 * Checks the India game data is complete: every number present and sensible, every reference points at something real.
 *   node --experimental-strip-types --no-warnings tests/india/data.ts
 */
import { SECTORS, SECTOR_IDS } from '../../lib/india/data/sectors.ts';
import { BUILDINGS } from '../../lib/india/data/buildings.ts';
import { FILINGS } from '../../lib/india/data/filings.ts';
import { ROLES } from '../../lib/india/data/roles.ts';
import { STORY_PACK } from '../../lib/india/data/story-pack.ts';
import { checkStory } from '../../lib/india/systems/stories.ts';

const bad: string[] = [];
const num = (where: string, v: unknown, min = 0, max = Infinity) => { if (typeof v !== 'number' || !Number.isFinite(v) || v < min || v > max) bad.push(`${where}: ${String(v)}`); };

for (const id of SECTOR_IDS) {
  const s = SECTORS[id], w = `sector ${id}`;
  if (s.id !== id) bad.push(`${w}: id is ${s.id}`);
  num(`${w}.arpu`, s.arpu, 1); num(`${w}.margin`, s.margin, 0.01, 1); num(`${w}.churn`, s.churn, 0.001, 0.5);
  num(`${w}.cac`, s.cac, 1); num(`${w}.founderSale`, s.founderSale, 0.01); num(`${w}.repWeek`, s.repWeek, 0); num(`${w}.organic`, s.organic, 0, 1);
  num(`${w}.market`, s.market, 10); num(`${w}.launchProduct`, s.launchProduct, 1, 100); num(`${w}.supportPer`, s.supportPer, 1); num(`${w}.gst`, s.gst, 0, 0.28);
  if (s.trainingMonthly != null) num(`${w}.trainingMonthly`, s.trainingMonthly, 0);
  for (const f of s.needs) if (!FILINGS[f]) bad.push(`${w}: needs unknown filing ${f}`);
  if (!s.stages.length) bad.push(`${w}: no chain stages`);
  for (const st of s.stages) {
    if (!st.options.length) bad.push(`${w}.${st.id}: no options`);
    for (const o of st.options) {
      const ow = `${w}.${st.id}.${o.id}`;
      num(`${ow}.cut`, o.cut, 0, 0.9); num(`${ow}.fixed`, o.fixed, 0); num(`${ow}.setupWeeks`, o.setupWeeks, 0, 52);
      if (o.capacity != null) num(`${ow}.capacity`, o.capacity, 1);
      if (o.reach != null) num(`${ow}.reach`, o.reach, 0.1, 5);
      if (o.building && !BUILDINGS[o.building]) bad.push(`${ow}: unknown building ${o.building}`);
      if (o.building && BUILDINGS[o.building].sectors && !BUILDINGS[o.building].sectors!.includes(id)) bad.push(`${ow}: building ${o.building} not allowed for ${id}`);
      for (const f of o.needs || []) if (!FILINGS[f]) bad.push(`${ow}: needs unknown filing ${f}`);
      if (!o.note) bad.push(`${ow}: no note`);
    }
  }
}
for (const b of Object.values(BUILDINGS)) {
  if (!b.levels.length) bad.push(`building ${b.id}: no levels`);
  b.levels.forEach((l, i) => { num(`building ${b.id}[${i}].cost`, l.cost, 0); num(`building ${b.id}[${i}].weeks`, l.weeks, 0); num(`building ${b.id}[${i}].monthly`, l.monthly, 0); });
}
for (const f of Object.values(FILINGS)) { num(`filing ${f.id}.fee`, f.fee, 0); num(`filing ${f.id}.caFee`, f.caFee, 0); num(`filing ${f.id}.hours`, f.hours, 0, 60); }
for (const r of Object.values(ROLES)) { num(`role ${r.id}.salary`, r.salary, 10000); num(`role ${r.id}.noticeWeeks`, r.noticeWeeks, 0, 16); }
const keys = new Set<string>();
for (const st of STORY_PACK) { if (keys.has(st.key)) bad.push(`story ${st.key}: duplicate key`); keys.add(st.key); for (const e of checkStory(st)) bad.push(`story ${st.key}: ${e}`); }

if (bad.length) { console.error(`${bad.length} problems:\n` + bad.join('\n')); process.exit(1); }
console.log(`ok: ${SECTOR_IDS.length} sectors, ${Object.keys(BUILDINGS).length} buildings, ${Object.keys(FILINGS).length} filings, ${STORY_PACK.length} stories`);
