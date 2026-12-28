import { join } from 'node:path';
import pg from 'pg';
import { migrate } from './db.ts';

const c = new pg.Client({ connectionString: process.env.DATABASE_URL });
await c.connect();
try {
  await c.query('select pg_advisory_lock(4242)');
  await migrate({ exec: (s) => c.query(s), query: (s, p) => c.query(s, p as unknown[]) }, join(import.meta.dirname, '../migrations'));
} finally { await c.end(); }
