/*
 * Lets tests run the real API routes and server code without Next.js or Supabase: it resolves the app's "@/..." imports
 * and swaps next/server, server-only, the Anthropic SDK and the Supabase clients for small stand-ins. The database is
 * an in-memory table store; set `globalThis.__ai` to answer AI calls, `db.fail` to make chosen queries fail, and `db.before` to run code just before one.
 */
import { registerHooks } from 'node:module';
import { existsSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

type Q = { table: string; op: string; cols: string; body: any; where: [string, string, any][] };
type Row = Record<string, any>;
const copy = <T>(x: T): T => (x === undefined ? x : structuredClone(x));

class Db {
  tables: Record<string, Row[]> = {};
  calls: Q[] = [];
  fail: ((q: Q) => string | null) | null = null;
  before: ((q: Q) => void) | null = null;
  rpcs: Record<string, (args: any) => unknown> = {};
  users: Row[] = []; // accounts, for the admin API
  n = 0;
  reset() { this.tables = {}; this.calls = []; this.fail = null; this.before = null; this.rpcs = {}; this.users = []; }
  rows(t: string) { return (this.tables[t] ||= []); }
  run(q: Q, one: boolean) {
    this.calls.push(q);
    const hook = this.before; if (hook) hook(q);
    const msg = this.fail?.(q); if (msg) return { data: null, error: { message: msg } };
    const all = this.rows(q.table);
    const hit = all.filter((r) => q.where.every(([o, c, v]) => (o === 'in' ? v.includes(r[c]) : o === 'eq' || o === 'is' ? (r[c] ?? null) === v : true)));
    let out = hit;
    if (q.op === 'update') hit.forEach((r) => Object.assign(r, copy(q.body)));
    if (q.op === 'delete') this.tables[q.table] = all.filter((r) => !hit.includes(r));
    if (q.op === 'insert' || q.op === 'upsert') { out = (Array.isArray(q.body) ? q.body : [q.body]).map((b: Row) => ({ id: `id${++this.n}`, ...(q.table === 'games' ? { status: 'active', version: 0, slot: 'main' } : q.table === 'india_games' ? { status: 'active' } : {}), ...copy(b) })); all.push(...out); }
    return { data: copy(one ? out[0] ?? null : out), error: null };
  }
  client() {
    const self = this;
    return {
      from(table: string) {
        const q: Q = { table, op: 'select', cols: '*', body: null, where: [] };
        let one = false;
        const b: any = new Proxy({}, { get: (_t, k: string) => {
          if (k === 'then') return (ok: any, no: any) => Promise.resolve().then(() => self.run(q, one)).then(ok, no);
          return (...a: any[]) => {
            if (k === 'select') q.cols = a[0] ?? '*';
            else if (['insert', 'update', 'upsert', 'delete'].includes(k)) { q.op = k; q.body = a[0]; }
            else if (k === 'single' || k === 'maybeSingle') one = true;
            else if (['eq', 'in', 'is'].includes(k)) q.where.push([k, a[0], a[1]]);
            return b;
          };
        } });
        return b;
      },
      auth: { admin: {
        async listUsers() { return { data: { users: copy(self.users) }, error: null }; },
        async deleteUser(id: string) { self.users = self.users.filter((u) => u.id !== id); return { error: null }; },
      } },
      async rpc(name: string, args: any) { const f = self.rpcs[name]; try { return { data: f ? f(args) : null, error: null }; } catch (e: any) { return { data: null, error: { message: String(e?.message || e), code: e?.code } }; } },
    };
  }
}
export const db = new Db();
(globalThis as any).__testDb = db;
(globalThis as any).__testUser = { id: 'u1' };

const STUB: Record<string, string> = {
  'server-only': 'export {};',
  'next/server': 'export const NextResponse = { json: (b, i = {}) => new Response(JSON.stringify(b), { status: i.status || 200, headers: { "content-type": "application/json", ...(i.headers || {}) } }) }; export const after = (f) => { globalThis.__after = Promise.resolve().then(f); };',
  '@anthropic-ai/sdk': 'export default class Anthropic { messages = { create: async (x) => { if (globalThis.__ai) return globalThis.__ai(x); throw new Error("no AI in tests"); } }; }',
  '@/lib/supabase/server': 'const c = () => globalThis.__testDb.client(); export const adminClient = c, anonClient = c, userClient = async () => c(); export const requireUser = async () => globalThis.__testUser;',
};
const root = new URL('../../', import.meta.url);
registerHooks({
  resolve(spec, ctx, next) {
    if (STUB[spec]) return { url: 'data:text/javascript,' + encodeURIComponent(STUB[spec]), shortCircuit: true };
    if (spec.startsWith('@/')) { const p = new URL(spec.slice(2), root).pathname; return next(pathToFileURL(existsSync(p) && /\.tsx?$/.test(p) ? p : p + '.ts').href, ctx); }
    return next(spec, ctx);
  },
});

/** A request to a route, as the browser sends it. */
export const post = (body: unknown, headers: Record<string, string> = {}) => new Request('https://runwaygame.app/api', { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: typeof body === 'string' ? body : JSON.stringify(body) });
export const get = () => new Request('https://runwaygame.app/api');
export const json = async (r: Response) => ({ status: r.status, body: (await r.json()) as any });
