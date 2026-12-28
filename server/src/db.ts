import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import pg from 'pg';

export type Row = Record<string, any>;
export interface Q { query(sql: string, params?: unknown[]): Promise<{ rows: Row[] }> }
export interface Db extends Q { tx<T>(fn: (q: Q) => Promise<T>): Promise<T> }

export function pgDb(url: string): Db {
  const pool = new pg.Pool({ connectionString: url, max: 5, idleTimeoutMillis: 20_000 });
  pool.on('error', (e) => console.error('idle database connection failed', e.message));
  return {
    query: (sql, params) => pool.query(sql, params as unknown[]),
    async tx(fn) {
      const c = await pool.connect();
      try { await c.query('begin'); const out = await fn(c); await c.query('commit'); return out; }
      catch (e) { await c.query('rollback').catch(() => {}); throw e; }
      finally { c.release(); }
    },
  };
}
/** Runs every new file in migrations/ once, each in its own transaction. */
export async function migrate(q: { exec(sql: string): Promise<unknown>; query: Q['query'] }, dir: string) {
  await q.exec('create table if not exists migrations (name text primary key, at timestamptz not null default now())');
  const done = new Set((await q.query('select name from migrations')).rows.map((r) => r.name));
  for (const name of readdirSync(dir).filter((f) => f.endsWith('.sql')).sort()) {
    if (done.has(name)) continue;
    await q.exec(`begin; ${readFileSync(join(dir, name), 'utf8')}; insert into migrations (name) values ('${name}'); commit;`);
    console.log('migrated', name);
  }
}
export const one = async (q: Q, sql: string, params?: unknown[]): Promise<Row | undefined> => (await q.query(sql, params)).rows[0];
export const many = async (q: Q, sql: string, params?: unknown[]): Promise<Row[]> => (await q.query(sql, params)).rows;
