import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { calls, Ctx, Deps, hourly } from './api.ts';
import { Verify } from './auth.ts';
import { one } from './db.ts';
import { env } from './env.ts';
import { Fail, HTTP } from './errors.ts';

export function createApp(deps: Deps & { checks?: Record<string, () => Promise<{ ok: boolean }>> }, verify: Verify) {
  const app = new Hono(), hits = new Map<string, { n: number; t: number }>();
  /** A simple brake per running copy: 120 calls a minute for one person or address. */
  const slow = (key: string) => { const t = Date.now(), h = hits.get(key); if (!h || t - h.t > 60_000) { if (hits.size > 5000) hits.clear(); hits.set(key, { n: 1, t }); return false; } return ++h.n > 120; };
  app.use('/v1/*', cors({ origin: (o) => (env.origins.includes(o) || /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(o) ? o : null), allowHeaders: ['authorization', 'content-type'], allowMethods: ['POST'], maxAge: 86400 }));
  app.get('/', (c) => c.json({ ok: true, name: 'handshake' }));
  app.get('/health', async (c) => { await deps.db.query('select 1'); return c.json({ ok: true, login: !!env.firebaseProject, ai: !!env.geminiKey }); });

  app.post('/v1/:group/:name', async (c) => {
    const name = `${c.req.param('group')}/${c.req.param('name')}`, call = Object.hasOwn(calls, name) ? calls[name] : undefined;
    if (!call) throw new Fail('not_found');
    const token = c.req.header('authorization')?.replace(/^Bearer /, '');
    const who = token ? await verify(token).catch(() => { throw new Fail('login'); }) : null;
    if (slow(who?.uid ?? c.req.header('x-forwarded-for') ?? 'unknown')) throw new Fail('too_many');
    const me = who ? (await one(deps.db, 'select * from users where firebase_uid = $1', [who.uid])) ?? null : null;
    if (call.access !== 'anyone' && !who) throw new Fail('login');
    if ((call.access === 'user' || call.access === 'admin') && !me) throw new Fail('login');
    if (call.access === 'user' && me!.suspended) throw new Fail('suspended');
    if (call.access === 'admin' && (me!.role !== 'admin' || me!.suspended)) throw new Fail('not_found');
    const x = call.input.safeParse(await c.req.json().catch(() => ({})));
    if (!x.success) throw new Fail('bad_input', x.error.issues.map((i) => i.path.join('.')).join(','));
    return c.json({ data: (await call.run({ ...deps, who, me } as Ctx & { me: NonNullable<Ctx['me']> }, x.data)) ?? null });
  });
  // Neon removes this header from outside calls, so only its own timers can reach the jobs.
  app.use('/jobs/*', async (c, next) => { if (!c.req.header('x-neon-trigger-invocation-id')) throw new Fail('not_found'); await next(); });
  app.post('/jobs/hourly', async (c) => { const r = await hourly(deps); console.log('hourly', r); return c.json(r); });
  /** Once a day: do photo storage and AI really work? The answer is only in the logs. */
  app.post('/jobs/check', async (c) => { for (const [name, run] of Object.entries(deps.checks ?? {})) await run().then((r) => (r.ok ? console.log : console.error)(`check ${name}`, JSON.stringify(r)), (e) => console.error(`check ${name}`, e)); return c.json({ ok: true }); });

  app.notFound((c) => c.json({ error: { code: 'not_found', message: 'not_found' } }, 404));
  app.onError((e, c) => {
    if (e instanceof Fail) return c.json({ error: { code: e.code, message: e.message } }, HTTP[e.code]);
    if ((e as { code?: string }).code === '23505') return c.json({ error: { code: 'not_allowed', message: 'already_done' } }, 409); // lost a race against a unique index
    console.error('unexpected', c.req.path, e); // never logs the body: it can hold phone numbers
    return c.json({ error: { code: 'server', message: 'server' } }, 500);
  });
  return app;
}
