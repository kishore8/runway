/*
 * Lists the decisions players find too obvious: one option takes 70% or more of the picks.
 *   npm run obvious                (needs NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY)
 *   npm run obvious -- 50 0.8      at least 50 picks, one option at 80% or more
 */
import { obvious } from '../lib/game/obvious.ts';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) { console.error('Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.'); process.exit(1); }
const minN = Number(process.argv[2]) || 30, over = Number(process.argv[3]) || 0.7;
const res = await fetch(`${url}/rest/v1/choice_stats?select=ev,c,n&limit=100000`, { headers: { apikey: key, Authorization: `Bearer ${key}` } });
if (!res.ok) { console.error('Could not read choice_stats:', res.status, await res.text()); process.exit(1); }
const list = obvious(await res.json(), minN, over);
for (const o of list) console.log(`${Math.round(o.share * 100)}%  ${o.ev}  →  "${o.top}"  (${o.total} picks)`);
console.log(`\n${list.length} card(s) where one option takes ${Math.round(over * 100)}% or more of at least ${minN} picks.`);
