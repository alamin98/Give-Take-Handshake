/** The real server on an in-memory database, for tests on this computer. Logins are "ok:<name>". Never deployed. */
import '../src/env.ts';
import { join } from 'node:path';
import { serve } from '@hono/node-server';
import { PGlite } from '@electric-sql/pglite';
import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { gemini } from '../src/ai.ts';
import { createApp } from '../src/app.ts';
import { Db, migrate } from '../src/db.ts';
import { Storage } from '../src/storage.ts';

const port = 8787, base = `http://127.0.0.1:${port}/files`, files = new Map<string, { body: Uint8Array; type: string }>(); let skip = 0;
const pg = new PGlite(); await migrate({ exec: (s) => pg.exec(s), query: (s, p) => pg.query(s, p) as never }, join(import.meta.dirname, '../migrations'));
const db: Db = { query: (s, p) => pg.query(s, p) as never, tx: (fn) => pg.transaction((t) => fn({ query: (s, p) => t.query(s, p) as never })) as never };
const storage: Storage = {
  async putUrl(b, k) { return { url: `${base}/${b}/${k}`, headers: { 'content-type': 'image/jpeg' } }; }, async getUrl(b, k) { return `${base}/${b}/${k}`; }, publicUrl: (k) => `${base}/items/${k}`,
  async stat(b, k) { const f = files.get(`${b}/${k}`); return f ? { size: f.body.length, type: f.type } : null; }, async read(k) { return files.get(`items/${k}`)!.body; }, async remove(b, ks) { ks.forEach((k) => files.delete(`${b}/${k}`)); },
};
const root = new Hono(); root.use('*', cors());
root.put('/files/*', async (c) => { files.set(c.req.path.slice(7), { body: new Uint8Array(await c.req.arrayBuffer()), type: c.req.header('content-type') ?? '' }); return c.body(null, 200); });
root.get('/files/*', (c) => { const f = files.get(c.req.path.slice(7)); return f ? c.body(f.body as never, 200, { 'content-type': f.type }) : c.body(null, 404); });
root.post('/test/sql', async (c) => c.json((await pg.query(await c.req.text())).rows)); root.post('/test/skip', async (c) => { skip += Number(await c.req.text()) * 3600_000; return c.text('ok'); });
root.get('/test/files', (c) => c.json([...files].map(([k, f]) => [k, f.body.length])));
root.route('/', createApp({ db, storage, ai: gemini, now: () => Date.now() + skip }, async (t) => { const n = t.slice(3); return { uid: n, email: `${n}@test`, name: n }; }));
serve({ fetch: root.fetch, port, hostname: '127.0.0.1' }); console.log('test server on', port);
