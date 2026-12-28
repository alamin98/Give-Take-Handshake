import { createHmac, randomUUID } from 'node:crypto';
import { z } from 'zod';
import { kmOf, PLACES, shortArea } from '../../src/lib/areas.ts';
import { bn, DAY } from '../../src/lib/bn.ts';
import type { Post } from '../../src/services/types.ts';
import { Ai } from './ai.ts';
import { Identity } from './auth.ts';
import { Db, many, one, Q, Row } from './db.ts';
import { Fail } from './errors.ts';
import * as R from './rules.ts';
import { MAX_BYTES, Storage, thumbOf } from './storage.ts';

export interface Deps { db: Db; storage: Storage; ai: Ai; now(): number }
export interface Ctx extends Deps { who: Identity | null; me: Row | null }
type Access = 'anyone' | 'signed_in' | 'user' | 'admin';
interface Call<I extends z.ZodType = z.ZodType> { access: Access; input: I; run(c: Ctx & { me: Row }, x: z.infer<I>): Promise<unknown> }
/** `user` calls stop for suspended people; `signed_in` calls still work for them. */
const call = <I extends z.ZodType>(access: Access, input: I, run: Call<I>['run']): Call => ({ access, input, run }) as unknown as Call;

const id = z.uuid(), none = z.object({}), byId = z.object({ id }), words = (min: number, max: number) => z.string().trim().min(min).max(max);
const area = z.string().transform(shortArea).refine((a) => PLACES.some((p) => p.name === a), 'unknown area');
const phone = z.string().regex(/^01[3-9]\d{8}$/);
const category = z.enum(['laptop', 'book', 'furniture', 'clothes', 'other']), condition = z.enum(['new', 'good', 'fair', 'repair']);
const Draft = z.object({
  id: id.optional(), title: words(2, 60), category, condition, description: words(5, 800), included: z.array(words(1, 30)).max(8), photos: z.array(z.string().max(400)).min(1).max(5),
  times: z.array(z.enum(['সকাল', 'দুপুর', 'বিকেল', 'সন্ধ্যা'])).min(1).max(4), pickupDays: z.union([z.literal(3), z.literal(5), z.literal(7), z.literal(14)]), area,
});
const hash = async (q: Q, text: string) => createHmac('sha256', (await one(q, "select value from secrets where name = 'hash'"))!.value).update(text).digest('hex');
const km = (a: string, b: string) => Math.max(1, Math.round(kmOf(a, b)));

/** Photos come back as links or as new upload keys. New ones must be this person's own, real, small pictures. */
async function takePhotos(c: Ctx & { me: Row }, photos: string[], old: string[]) {
  const keys = photos.map((p) => { const i = p.indexOf('posts/'); if (i < 0) throw new Fail('bad_input', 'photo'); return p.slice(i); });
  for (const k of keys) {
    if (old.includes(k)) continue;
    if (!(await one(c.db, "select 1 from uploads where key = $1 and user_id = $2 and kind = 'item'", [k, c.me.id]))) throw new Fail('bad_input', 'photo');
    const [a, b] = await Promise.all([c.storage.stat('items', k), c.storage.stat('items', thumbOf(k))]);
    if (![a, b].every((f) => f && f.size > 0 && f.size <= MAX_BYTES && f.type === 'image/jpeg')) throw new Fail('bad_input', 'photo');
  }
  return keys;
}
async function decide(c: Ctx & { me: Row }, x: { title: string; description: string }, photos: string[]): Promise<{ status: Post['status']; note: string | null }> {
  const bad = R.checkText(`${x.title} ${x.description}`);
  if (bad === 'phone' || bad === 'money') return { status: 'needs_change', note: bad };
  if (bad === 'banned') return { status: 'held', note: 'banned' };
  const v = await c.ai.review({ ...x, photos: await Promise.all(photos.slice(0, 3).map((k) => c.storage.read(k))) }).catch(() => null);
  if (v) return v.ok ? { status: 'live', note: null } : { status: 'held', note: 'unsure' };
  // No AI right now: people who have already given something are trusted, first posts wait for a person.
  return c.me.given > 0 ? { status: 'live', note: null } : { status: 'held', note: 'unsure' };
}
async function dropPhotos(c: Ctx, keys: string[]) { await c.storage.remove('items', keys.flatMap((k) => [k, thumbOf(k)])).catch((e) => console.error('photo cleanup', e.message)); }
async function cancelHandover(q: Q, p: Row, reason: string) {
  const r = await one(q, "update requests set status = 'cancelled', counts = false where id = $1 returning user_id", [p.selected_request_id]);
  if (r) await R.notify(q, r.user_id, { icon: 'info', title: `${R.short(p.title)}: দান বাতিল হয়েছে`, body: `কারণ: ${reason}। আপনার সীমা ফেরত দেওয়া হয়েছে`, href: '/requests' });
}
async function closePost(q: Q, p: Row) {
  await q.query("update posts set status = 'deleted', selected_request_id = null where id = $1", [p.id]);
  for (const r of await many(q, "update requests set status = 'not_selected' where post_id = $1 and status = 'pending' returning user_id", [p.id])) await R.notify(q, r.user_id, { icon: 'info', title: `${R.short(p.title)}: দাতা পোস্ট সরিয়েছেন`, body: 'আপনার সীমা থেকে কিছু কাটেনি', href: '/requests' });
}
async function giveUp(q: Q, r: Row, p: Row, now: number) {
  await q.query("update requests set status = 'cancelled', counts = false where id = $1", [r.id]);
  await R.reopen(q, p, now);
  await R.notify(q, p.donor_id, { icon: 'info', title: `${R.short(p.title)}: গ্রহীতা নিতে পারবেন না`, body: 'অন্য কাউকে বেছে নিন', href: `/choose/${p.id}` });
}
const audit = (q: Q, admin: string, action: string, target: string, detail: object = {}) => q.query('insert into audit (admin_id, action, target, detail) values ($1, $2, $3, $4)', [admin, action, target, JSON.stringify(detail)]);

export const calls: Record<string, Call> = {
  /* ---------- account ---------- */
  'auth/me': call('anyone', none, async (c) => (c.me ? R.toUser(c.db, c.me) : null)),
  'auth/start': call('signed_in', z.object({ adult: z.literal(true) }), async (c) => {
    const w = c.who!, h = await hash(c.db, w.email);
    const u = (await one(c.db, `insert into users (firebase_uid, email_hash, name, agreed_at) values ($1, $2, $3, $4)
      on conflict (email_hash) do update set firebase_uid = $1, name = case when users.deleted_at is null then users.name else $3 end, deleted_at = null returning *`, [w.uid, h, w.name, R.at(c.now())]))!;
    return R.toUser(c.db, u);
  }),
  'auth/savePhone': call('user', z.object({ phone, whatsapp: z.boolean() }), async (c, x) => { await c.db.query('update users set phone = $2, whatsapp = $3 where id = $1', [c.me.id, x.phone, x.whatsapp]); }),
  'auth/saveArea': call('user', z.object({ area }), async (c, x) => { await c.db.query('update users set area = $2 where id = $1', [c.me.id, x.area]); }),
  'auth/submitId': call('user', z.object({ kind: z.enum(['student', 'nid']), key: z.string() }), async (c, x) => {
    if (!(await one(c.db, "select 1 from uploads where key = $1 and user_id = $2 and kind = 'id' and not used", [x.key, c.me.id]))) throw new Fail('bad_input', 'photo');
    const f = await c.storage.stat('ids', x.key); if (!f || !f.size || f.size > MAX_BYTES * 2 || f.type !== 'image/jpeg') throw new Fail('bad_input', 'photo');
    await c.db.tx(async (q) => {
      const u = (await one(q, 'select * from users where id = $1 for update', [c.me.id]))!; R.need(!['pending', 'approved'].includes(u.id_status));
      await q.query('insert into id_checks (user_id, kind, photo_key) values ($1, $2, $3)', [u.id, x.kind, x.key]);
      await q.query('update uploads set used = true where key = $1', [x.key]);
      await q.query("update users set id_status = 'pending' where id = $1", [u.id]);
    });
  }),
  'auth/deleteAccount': call('signed_in', none, async (c) => {
    if (!c.me) return;
    const me = c.me, now = c.now(), files: string[] = [], ids: string[] = [];
    await c.db.tx(async (q) => {
      for (const p of await many(q, "select * from posts where donor_id = $1 and status <> 'deleted' order by id for update", [me.id])) {
        files.push(...p.photos); if (p.status === 'completed') continue;
        if (['reserved', 'given'].includes(p.status)) await cancelHandover(q, p, 'দাতা অ্যাকাউন্ট মুছেছেন');
        await closePost(q, p);
      }
      for (const x of await many(q, "select id from requests where user_id = $1 and status in ('selected', 'given')", [me.id])) { const { r, p } = await R.lockRequest(q, x.id); await giveUp(q, r, p, now); }
      await q.query("update requests set status = 'withdrawn' where user_id = $1 and status = 'pending'", [me.id]);
      await q.query("update requests set note = '', relation = null where user_id = $1", [me.id]);
      ids.push(...(await many(q, 'select photo_key from id_checks where user_id = $1 and photo_key is not null', [me.id])).map((r) => r.photo_key));
      await q.query("update id_checks set photo_key = null, status = 'rejected' where user_id = $1 and status = 'pending'", [me.id]);
      await q.query('delete from notices where user_id = $1', [me.id]); await q.query('delete from reminders where user_id = $1', [me.id]);
      await q.query("update users set firebase_uid = null, name = 'মুছে ফেলা অ্যাকাউন্ট', phone = null, whatsapp = false, id_status = 'none', role = 'user', deleted_at = $2 where id = $1", [me.id, R.at(now)]);
    });
    await dropPhotos(c, files); await c.storage.remove('ids', ids).catch((e) => console.error('id cleanup', e.message));
  }),
  'uploads/create': call('user', z.object({ kind: z.enum(['item', 'id']) }), async (c, x) => {
    const n = (await one(c.db, "select count(*)::int n from uploads where user_id = $1 and at > now() - interval '1 day'", [c.me.id]))!.n; if (n >= 40) throw new Fail('too_many');
    const key = `${x.kind === 'item' ? 'posts' : 'ids'}/${randomUUID()}.jpg`, bucket = x.kind === 'item' ? 'items' : 'ids';
    await c.db.query('insert into uploads (key, user_id, kind) values ($1, $2, $3)', [key, c.me.id, x.kind]);
    return { key, full: await c.storage.putUrl(bucket, key), small: x.kind === 'item' ? await c.storage.putUrl(bucket, thumbOf(key)) : undefined };
  }),

  /* ---------- posts ---------- */
  'posts/feed': call('anyone', z.object({ text: z.string().trim().max(60).optional(), categories: z.array(category).optional(), conditions: z.array(condition).optional(), area: area.optional(), maxKm: z.number().positive().optional(), sort: z.enum(['near', 'new']).optional() }), async (c, x) => {
    const areas = PLACES.map((p) => p.name).filter((a) => !x.area || !x.maxKm || kmOf(x.area, a) <= x.maxKm);
    const rows = await many(c.db, `${POST_FEED} order by p.created_at desc limit 100`, [areas, x.categories?.length ? x.categories : null, x.conditions?.length ? x.conditions : null, x.text ? `%${x.text.replace(/[\\%_]/g, '\\$&')}%` : null, c.me?.id ?? null, R.at(c.now())]);
    const list: Post[] = rows.map((r) => ({ ...R.toPost(r, c.storage, c.me?.id), km: x.area ? kmOf(x.area, r.area) : undefined }));
    return x.sort === 'new' ? list : list.sort((a, b) => Math.round(a.km ?? 0) - Math.round(b.km ?? 0) || b.createdAt - a.createdAt);
  }),
  'posts/get': call('anyone', byId, async (c, x) => {
    const p = await one(c.db, `${R.POST} where p.id = $1 and p.status <> 'deleted'`, [x.id]), me = c.me?.id; if (!p) throw new Fail('not_found');
    const mine = me && p.donor_id !== me ? await one(c.db, "select id from requests where post_id = $1 and user_id = $2 and status not in ('withdrawn', 'cancelled')", [x.id, me]) : undefined;
    if (p.donor_id !== me && !mine && !['live', 'reserved', 'given', 'completed'].includes(p.status)) throw new Fail('not_found');
    if (p.donor_id !== me && p.status === 'live') await c.db.query('update posts set views = views + 1 where id = $1', [x.id]);
    return R.toPost(p, c.storage, me, mine?.id);
  }),
  'posts/mine': call('user', none, async (c) => (await many(c.db, `${R.POST} where p.donor_id = $1 and p.status <> 'deleted' order by p.created_at desc limit 200`, [c.me.id])).map((r) => R.toPost(r, c.storage, c.me.id))),
  'posts/submit': call('user', Draft, async (c, x) => {
    R.need(c.me.phone, 'phone');
    const old = x.id ? await one(c.db, 'select * from posts where id = $1 and donor_id = $2', [x.id, c.me.id]) : undefined;
    if (x.id && !old) throw new Fail('not_found');
    if (old) R.need(['live', 'paused', 'held', 'needs_change', 'expired'].includes(old.status));
    else if ((await one(c.db, "select count(*)::int n from posts where donor_id = $1 and created_at > now() - interval '1 day'", [c.me.id]))!.n >= 10) throw new Fail('too_many');
    const photos = await takePhotos(c, x.photos, old?.photos ?? []), v = await decide(c, x, photos), now = c.now();
    const keep = old?.status === 'live' && v.status === 'live';
    const saved = await c.db.tx(async (q) => {
      const f = [x.title, x.category, x.condition, x.description, x.included, photos, x.area, x.times, x.pickupDays, v.status, v.note, R.at(now), R.at(now + DAY), R.at(now + R.POST_LIFE)];
      await q.query('update uploads set used = true where key = any($1)', [photos]);
      if (!old) return (await one(q, 'insert into posts (title, category, condition, description, included, photos, area, times, pickup_days, status, review_note, created_at, select_opens_at, expires_at, donor_id) values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15) returning id', [...f, c.me.id]))!;
      const p = await R.ownPost(q, old.id, c.me.id); R.need(p.status === old.status);
      return (await one(q, `update posts set title = $1, category = $2, condition = $3, description = $4, included = $5, photos = $6, area = $7, times = $8, pickup_days = $9, status = $10, review_note = $11,
        created_at = case when $16 then created_at else $12 end, select_opens_at = case when $16 then select_opens_at else $13 end, expires_at = case when $16 then expires_at else $14 end where id = $15 returning id`, [...f, old.id, keep]))!;
    });
    if (old) await dropPhotos(c, old.photos.filter((k: string) => !photos.includes(k)));
    return R.toPost((await one(c.db, `${R.POST} where p.id = $1`, [saved.id]))!, c.storage, c.me.id);
  }),
  'posts/setPaused': call('user', z.object({ id, paused: z.boolean() }), (c, x) => c.db.tx(async (q) => { const p = await R.ownPost(q, x.id, c.me.id); R.need(p.status === (x.paused ? 'live' : 'paused')); await q.query('update posts set status = $2 where id = $1', [x.id, x.paused ? 'paused' : 'live']); })),
  'posts/renew': call('user', byId, (c, x) => c.db.tx(async (q) => { const p = await R.ownPost(q, x.id, c.me.id), t = c.now(); R.need(p.status === 'expired'); await q.query("update posts set status = 'live', created_at = $2, select_opens_at = $3, expires_at = $4 where id = $1", [x.id, R.at(t), R.at(t + DAY), R.at(t + R.POST_LIFE)]); })),
  'posts/remove': call('user', byId, async (c, x) => { const p = await c.db.tx(async (q) => { const p = await R.ownPost(q, x.id, c.me.id); R.need(!['reserved', 'given', 'completed'].includes(p.status)); await closePost(q, p); return p; }); await dropPhotos(c, p.photos); }),
  'posts/askPersonToReview': call('user', byId, (c, x) => c.db.tx(async (q) => { const p = await R.ownPost(q, x.id, c.me.id); R.need(p.status === 'needs_change'); await q.query("update posts set status = 'held' where id = $1", [x.id]); })),
  'posts/countShare': call('anyone', byId, async (c, x) => { await c.db.query("update posts set shares = shares + 1 where id = $1 and status = 'live'", [x.id]); }),

  /* ---------- requests ---------- */
  'requests/gate': call('anyone', z.object({ postId: id }), async (c, x) => { const p = await one(c.db, "select * from posts where id = $1 and status <> 'deleted'", [x.postId]); if (!p) throw new Fail('not_found'); return R.gateOf(c.db, c.me, p, c.now()); }),
  'requests/limits': call('user', none, (c) => R.limitsOf(c.db, c.me, c.now())),
  'requests/send': call('user', z.object({ postId: id, forRelative: z.boolean(), relation: z.string().trim().max(40).optional(), who: words(1, 60), reasons: z.array(words(1, 40)).max(6), note: z.string().trim().max(300) }), async (c, x) => {
    const phoneIn = R.checkText(x.note) === 'phone'; if (phoneIn) throw new Fail('bad_input', 'phone');
    return c.db.tx(async (q) => {
      await q.query('select 1 from users where id = $1 for update', [c.me.id]); // one request at a time per person, so limits hold
      const p = await R.lockPost(q, x.postId), g = await R.gateOf(q, c.me, p, c.now()); if (!g.ok) throw new Fail('not_allowed', g.why);
      const before = (await one(q, 'select count(*)::int n from requests where user_id = $1 and counts', [c.me.id]))!.n;
      const r = (await one(q, 'insert into requests (post_id, user_id, for_relative, relation, who, reasons, note, area, received_before, ai_flag, created_at) values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11) returning *', [p.id, c.me.id, x.forRelative, x.relation || null, x.who, x.reasons, x.note, c.me.area, before, R.flagRequest(x.note), R.at(c.now())]))!;
      const n = (await one(q, "select count(*)::int n from requests where post_id = $1 and status not in ('withdrawn', 'cancelled')", [p.id]))!.n;
      await R.notify(q, p.donor_id, { icon: 'info', title: `${R.short(p.title)}: নতুন অনুরোধ`, body: `${bn(n)} জন চেয়েছেন`, href: `/choose/${p.id}` });
      return R.toRequest(r, 'own', km(r.area, p.area));
    });
  }),
  'requests/get': call('user', byId, async (c, x) => {
    const r = await one(c.db, 'select r.*, u.name, u.phone, p.donor_id, p.area post_area, p.selected_request_id from requests r join users u on u.id = r.user_id join posts p on p.id = r.post_id where r.id = $1', [x.id]);
    if (!r || (r.user_id !== c.me.id && r.donor_id !== c.me.id)) throw new Fail('not_found');
    return R.toRequest(r, r.user_id === c.me.id ? 'own' : r.selected_request_id === r.id ? 'chosen' : 'hidden', km(r.area, r.post_area));
  }),
  'requests/mine': call('user', none, async (c) => {
    const rs = await many(c.db, "select * from requests where user_id = $1 and status <> 'withdrawn' order by created_at desc limit 100", [c.me.id]);
    const ps = new Map((await many(c.db, `${R.POST} where p.id = any($1)`, [rs.map((r) => r.post_id)])).map((p) => [p.id, p]));
    return rs.map((r) => { const p = ps.get(r.post_id)!; return { ...R.toRequest(r, 'own', km(r.area, p.area)), post: R.toPost(p, c.storage, c.me.id, r.id) }; });
  }),
  'requests/mineFor': call('user', z.object({ postId: id }), async (c, x) => { const r = await one(c.db, "select r.*, p.area post_area from requests r join posts p on p.id = r.post_id where r.post_id = $1 and r.user_id = $2 and r.status not in ('withdrawn', 'cancelled')", [x.postId, c.me.id]); return r ? R.toRequest(r, 'own', km(r.area, r.post_area)) : null; }),
  'requests/forPost': call('user', z.object({ postId: id }), async (c, x) => {
    const p = await one(c.db, "select * from posts where id = $1 and donor_id = $2 and status <> 'deleted'", [x.postId, c.me.id]); if (!p) throw new Fail('not_found');
    return (await many(c.db, "select r.*, u.name, u.phone from requests r join users u on u.id = r.user_id where r.post_id = $1 and r.status not in ('withdrawn', 'cancelled') order by (r.ai_flag is not null), r.created_at", [p.id])).map((r) => R.toRequest(r, r.id === p.selected_request_id ? 'chosen' : 'hidden', km(r.area, p.area)));
  }),
  'requests/withdraw': call('user', byId, (c, x) => c.db.tx(async (q) => { const { r } = await R.ownRequest(q, x.id, c.me.id); R.need(['pending', 'not_selected'].includes(r.status)); await q.query("update requests set status = 'withdrawn' where id = $1", [r.id]); })),

  /* ---------- handover ---------- */
  'handover/select': call('user', z.object({ requestId: id }), (c, x) => c.db.tx(async (q) => {
    const { r, p } = await R.lockRequest(q, x.requestId), t = c.now(), by = t + p.pickup_days * DAY;
    R.need(p.donor_id === c.me.id && p.status === 'live' && t >= new Date(p.select_opens_at).getTime() && ['pending', 'not_selected'].includes(r.status));
    const u = (await one(q, 'select * from users where id = $1 for update', [r.user_id]))!, l = await R.limitsOf(q, u, t);
    R.need(!u.deleted_at && !u.suspended && !l.blockedUntil && l.month < l.monthMax && !l.categoryUntil[p.category as Post['category']], 'receiver_limit'); // chosen elsewhere since asking
    await q.query("update requests set status = 'selected', selected_at = $2, counts = true where id = $1", [r.id, R.at(t)]);
    await q.query("update posts set status = 'reserved', selected_request_id = $2, pickup_by = $3 where id = $1", [p.id, r.id, R.at(by)]);
    await R.notify(q, r.user_id, { icon: 'gift', title: 'আপনি বাছাই হয়েছেন!', body: `${R.short(p.title)} · ${R.dateOfBn(by)} মধ্যে নিন`, href: `/selected/${r.id}` });
    for (const o of await many(q, "update requests set status = 'not_selected' where post_id = $1 and status = 'pending' returning user_id", [p.id])) await R.notify(q, o.user_id, { icon: 'info', title: `${R.short(p.title)} অন্য একজন পেয়েছেন`, body: 'আপনার সীমা থেকে কিছু কাটেনি', href: '/requests' });
  })),
  'handover/cancel': call('user', z.object({ postId: id, reason: words(1, 80) }), async (c, x) => { const p = await c.db.tx(async (q) => { const p = await R.ownPost(q, x.postId, c.me.id); R.need(p.status === 'reserved'); await cancelHandover(q, p, x.reason); await closePost(q, p); return p; }); await dropPhotos(c, p.photos); }),
  'handover/reportNumber': call('user', z.object({ requestId: id, reason: words(1, 80) }), (c, x) => c.db.tx(async (q) => {
    const { r, p } = await R.lockRequest(q, x.requestId), donor = p.donor_id === c.me.id; R.need((donor || r.user_id === c.me.id) && r.status === 'selected');
    if (donor) await q.query('update requests set number_problem = $2 where id = $1', [r.id, x.reason]);
    await R.notify(q, donor ? r.user_id : p.donor_id, { icon: 'phone', title: 'আপনাকে ফোনে পাওয়া যাচ্ছে না', body: '২৪ ঘণ্টার মধ্যে নম্বর মিলিয়ে নিন', href: donor ? `/fix-phone/${r.id}` : '/edit-phone' });
  })),
  'handover/fixNumber': call('user', z.object({ requestId: id, phone: phone.optional() }), (c, x) => c.db.tx(async (q) => {
    const { r, p } = await R.ownRequest(q, x.requestId, c.me.id); if (x.phone) await q.query('update users set phone = $2 where id = $1', [c.me.id, x.phone]);
    await q.query('update requests set number_problem = null where id = $1', [r.id]);
    await R.notify(q, p.donor_id, { icon: 'phone', title: x.phone ? 'নতুন নম্বর এসেছে' : 'গ্রহীতার ফোন এখন চালু', body: 'আবার ফোন করে দেখুন', href: `/handover/${p.id}` });
  })),
  'handover/markGiven': call('user', z.object({ postId: id }), (c, x) => c.db.tx(async (q) => {
    const p = await R.ownPost(q, x.postId, c.me.id); R.need(p.status === 'reserved');
    await q.query("update posts set status = 'given', given_at = $2 where id = $1", [p.id, R.at(c.now())]);
    const r = (await one(q, "update requests set status = 'given' where id = $1 returning id, user_id", [p.selected_request_id]))!;
    await R.notify(q, r.user_id, { icon: 'gift', title: `${R.short(p.title)} হাতে পেয়েছেন?`, body: `${R.firstName(c.me.name)} বলেছেন দিয়ে দিয়েছেন। জানান`, href: `/received/${r.id}` });
  })),
  'handover/undoGiven': call('user', z.object({ postId: id }), (c, x) => c.db.tx(async (q) => {
    const p = await R.ownPost(q, x.postId, c.me.id); R.need(p.status === 'given' && c.now() < new Date(p.given_at).getTime() + R.UNDO);
    R.need(await one(q, "update requests set status = 'selected' where id = $1 and status = 'given' returning id", [p.selected_request_id]));
    await q.query("update posts set status = 'reserved', given_at = null where id = $1", [p.id]);
  })),
  'handover/confirmReceived': call('user', z.object({ requestId: id, thanks: z.string().trim().max(200) }), (c, x) => c.db.tx(async (q) => {
    const { r, p } = await R.ownRequest(q, x.requestId, c.me.id); R.need(['selected', 'given'].includes(r.status) && p.selected_request_id === r.id);
    const thanks = R.checkText(x.thanks) ? '' : x.thanks; await R.complete(q, p, 'receiver', c.now(), thanks || undefined);
    await R.notify(q, p.donor_id, { icon: 'check', title: `${R.short(p.title)} নতুন হাতে পৌঁছেছে`, body: thanks ? `${R.firstName(c.me.name)}: “${thanks}”` : 'গ্রহীতা পেয়েছেন বলে জানিয়েছেন', href: `/given-status/${p.id}` });
  })),
  'handover/notReceived': call('user', z.object({ requestId: id, reason: words(1, 80), note: z.string().trim().max(500) }), (c, x) => c.db.tx(async (q) => {
    const { r, p } = await R.ownRequest(q, x.requestId, c.me.id); R.need(r.status === 'given');
    await q.query("update requests set status = 'not_received', reply = $2 where id = $1", [r.id, `${x.reason}. ${x.note}`]);
    await R.notify(q, p.donor_id, { icon: 'info', title: `${R.short(p.title)}: গ্রহীতা বলছেন পাননি`, body: `কারণ: ${x.reason}। আমরা দুই পক্ষের কথা শুনব`, href: `/given-status/${p.id}` });
  })),
  'handover/noShow': call('user', z.object({ postId: id, next: z.enum(['choose', 'repost']) }), (c, x) => c.db.tx(async (q) => {
    const p = await R.ownPost(q, x.postId, c.me.id), t = c.now(); R.need(p.status === 'reserved' && t >= new Date(p.pickup_by).getTime() - p.pickup_days * DAY + 3 * DAY);
    const r = (await one(q, "update requests set status = 'no_show_check', check_at = $2 where id = $1 returning id, user_id", [p.selected_request_id, R.at(t)]))!;
    await R.notify(q, r.user_id, { icon: 'info', title: 'আপনি কি নিতে যাননি?', body: '২৪ ঘণ্টার মধ্যে আপনার কথা জানান', href: `/no-show-reply/${r.id}` });
    for (const o of await R.reopen(q, p, t)) await R.notify(q, o.user_id, { icon: 'clock', title: `${R.short(p.title)}: আবার সুযোগ আছে`, body: 'দরকার না থাকলে অনুরোধ তুলে নিন', href: '/requests' });
    if (x.next === 'repost') await q.query('update posts set created_at = $2, select_opens_at = $3, expires_at = $4 where id = $1', [p.id, R.at(t), R.at(t + DAY), R.at(t + R.POST_LIFE)]);
  })),
  'handover/replyNoShow': call('user', z.object({ requestId: id, answer: words(1, 80), note: z.string().trim().max(500) }), (c, x) => c.db.tx(async (q) => { const { r } = await R.ownRequest(q, x.requestId, c.me.id); R.need(r.status === 'no_show_check'); await q.query("update requests set status = 'cancelled', counts = false, reply = $2 where id = $1", [r.id, `${x.answer}. ${x.note}`]); })),
  'handover/giveUp': call('user', z.object({ requestId: id }), (c, x) => c.db.tx(async (q) => { const { r, p } = await R.ownRequest(q, x.requestId, c.me.id); R.need(r.status === 'selected'); await giveUp(q, r, p, c.now()); })),
  'handover/contact': call('user', z.object({ postId: id }), async (c, x) => {
    const p = await one(c.db, 'select p.donor_id, r.user_id from posts p join requests r on r.id = p.selected_request_id where p.id = $1', [x.postId]);
    if (!p || (p.donor_id !== c.me.id && p.user_id !== c.me.id)) throw new Fail('not_allowed');
    const o = (await one(c.db, 'select name, phone, area, whatsapp from users where id = $1', [p.donor_id === c.me.id ? p.user_id : p.donor_id]))!; return { name: o.name, phone: o.phone ?? '', area: o.area, whatsapp: o.whatsapp };
  }),

  /* ---------- AI help ---------- */
  'ai/describe': call('user', z.object({ photos: z.array(z.string().max(400)).min(1).max(5) }), async (c, x) => c.ai.describe(await Promise.all((await takePhotos(c, x.photos, [])).slice(0, 3).map((k) => c.storage.read(k))))),
  'ai/rewrite': call('user', z.object({ text: words(2, 800), how: z.enum(['shorter', 'simpler', 'longer', 'again']) }), (c, x) => c.ai.rewrite(x.text, x.how)),
  'ai/summary': call('user', z.object({ postId: id }), async (c, x) => R.summaryOf(await many(c.db, "select r.ai_flag, r.reasons from requests r join posts p on p.id = r.post_id where p.id = $1 and p.donor_id = $2 and r.status in ('pending', 'not_selected')", [x.postId, c.me.id]))),

  /* ---------- notices and safety ---------- */
  'notices/list': call('user', none, async (c) => (await many(c.db, 'select * from notices where user_id = $1 order by at desc limit 100', [c.me.id])).map(R.toNotice)),
  'notices/unread': call('user', none, async (c) => (await one(c.db, 'select count(*)::int n from notices where user_id = $1 and not read', [c.me.id]))!.n),
  'notices/markRead': call('user', z.object({ id: id.optional() }), async (c, x) => { await c.db.query('update notices set read = true where user_id = $1 and not read and ($2::uuid is null or id = $2)', [c.me.id, x.id ?? null]); }),
  'notices/remind': call('user', z.object({ what: words(1, 60) }), async (c, x) => { await c.db.query('insert into reminders (user_id, what) select $1, $2 where (select count(*) from reminders where user_id = $1) < 20 on conflict do nothing', [c.me.id, x.what]); }),
  'safety/report': call('user', z.object({ targetUserId: id.optional(), postId: id.optional(), reason: words(1, 80), note: z.string().trim().max(1000), block: z.boolean() }), async (c, x) => {
    const target = x.targetUserId ?? (x.postId ? (await one(c.db, 'select donor_id from posts where id = $1', [x.postId]))?.donor_id : null) ?? null;
    await c.db.query('insert into reports (user_id, target_id, post_id, reason, note) values ($1, $2, $3, $4, $5)', [c.me.id, target, x.postId ?? null, x.reason, x.note]);
    if (x.block && target && target !== c.me.id) await c.db.query('insert into blocks (user_id, target_id) values ($1, $2) on conflict do nothing', [c.me.id, target]);
    await R.notify(c.db, c.me.id, { icon: 'flag', title: 'রিপোর্ট পেয়েছি', body: 'আমরা দেখে এখানে জানাব', href: undefined });
  }),
  'safety/block': call('user', z.object({ userId: id }), async (c, x) => { R.need(x.userId !== c.me.id); await c.db.query('insert into blocks (user_id, target_id) values ($1, $2) on conflict do nothing', [c.me.id, x.userId]); }),
  'safety/blocked': call('user', none, async (c) => (await many(c.db, 'select u.id, u.name from blocks b join users u on u.id = b.target_id where b.user_id = $1 order by b.at desc', [c.me.id])).map((u) => ({ id: u.id, name: R.firstName(u.name) }))),
  'safety/unblock': call('user', z.object({ userId: id }), async (c, x) => { await c.db.query('delete from blocks where user_id = $1 and target_id = $2', [c.me.id, x.userId]); }),
  'safety/appeal': call('signed_in', z.object({ what: words(1, 40), text: words(5, 1000) }), async (c, x) => { if (!c.me) throw new Fail('login'); await c.db.query('insert into appeals (user_id, what, text) values ($1, $2, $3)', [c.me.id, x.what, x.text]); }),

  /* ---------- team ---------- */
  'admin/queue': call('admin', none, async (c) => ({
    ids: await Promise.all((await many(c.db, "select i.id, i.kind, i.photo_key, i.created_at, u.name from id_checks i join users u on u.id = i.user_id where i.status = 'pending' order by i.created_at limit 50")).map(async (r) => ({ id: r.id, kind: r.kind, name: r.name, at: new Date(r.created_at).getTime(), photo: await c.storage.getUrl('ids', r.photo_key) }))),
    posts: (await many(c.db, `${R.POST} where p.status = 'held' order by p.created_at limit 50`)).map((r) => ({ ...R.toPost(r, c.storage), reviewNote: r.review_note })),
    disputes: (await many(c.db, "select r.id, r.reply, p.title, d.name donor, d.phone donor_phone, u.name receiver, u.phone receiver_phone from requests r join posts p on p.selected_request_id = r.id join users d on d.id = p.donor_id join users u on u.id = r.user_id where r.status = 'not_received' order by r.created_at limit 50")),
    reports: (await many(c.db, "select r.id, r.reason, r.note, r.target_id, r.post_id, t.name target, t.suspended, p.title, (select count(*)::int from reports x where x.target_id = r.target_id) total from reports r left join users t on t.id = r.target_id left join posts p on p.id = r.post_id where r.status = 'open' order by r.created_at limit 50")),
    appeals: (await many(c.db, "select a.id, a.what, a.text, a.user_id, u.name, u.suspended from appeals a join users u on u.id = a.user_id where a.status = 'open' order by a.created_at limit 50")),
  })),
  'admin/decideId': call('admin', z.object({ id, decision: z.enum(['approved', 'unreadable', 'rejected']), number: z.string().trim().max(40).optional() }), async (c, x) => {
    const no = x.number ? x.number.replace(/[০-৯]/g, (d) => String('০১২৩৪৫৬৭৮৯'.indexOf(d))).replace(/[^0-9A-Za-z]/g, '').toUpperCase() : '';
    if (x.decision === 'approved' && no.length < 4) throw new Fail('bad_input', 'number');
    const h = no ? await hash(c.db, `id:${no}`) : null;
    const key = await c.db.tx(async (q) => {
      const i = await one(q, "select * from id_checks where id = $1 and status = 'pending' for update", [x.id]); if (!i) throw new Fail('not_found');
      if (x.decision === 'approved' && (await one(q, "select 1 from id_checks where number_hash = $1 and status = 'approved' and user_id <> $2", [h, i.user_id]))) throw new Fail('not_allowed', 'same_card');
      if (x.decision === 'approved') await q.query("update id_checks set number_hash = null where user_id = $1 and status = 'approved'", [i.user_id]);
      await q.query('update id_checks set status = $2, number_hash = $3, photo_key = null, decided_by = $4, decided_at = now() where id = $1', [i.id, x.decision, x.decision === 'approved' ? h : null, c.me.id]);
      await q.query('update users set id_status = $2 where id = $1', [i.user_id, x.decision]);
      await R.notify(q, i.user_id, x.decision === 'approved' ? { icon: 'check', title: 'আইডি যাচাই হয়েছে', body: 'এখন অনুরোধ পাঠাতে পারবেন', href: '/id-status' } : { icon: 'info', title: 'আইডি যাচাই হয়নি', body: 'কারণ দেখে আবার চেষ্টা করুন', href: '/id-status' });
      await audit(q, c.me.id, `id_${x.decision}`, i.user_id); return i.photo_key as string;
    });
    await c.storage.remove('ids', [key]);
  }),
  'admin/decidePost': call('admin', z.object({ id, decision: z.enum(['live', 'needs_change', 'rejected']), note: z.string().trim().max(200).optional() }), (c, x) => c.db.tx(async (q) => {
    const p = await R.lockPost(q, x.id), t = c.now(), ok = x.decision === 'live'; R.need(p.status === 'held');
    await q.query('update posts set status = $2, review_note = $3, created_at = $4, select_opens_at = $5, expires_at = $6 where id = $1', [p.id, x.decision, ok ? null : x.note || p.review_note, R.at(t), R.at(t + DAY), R.at(t + R.POST_LIFE)]);
    await R.notify(q, p.donor_id, ok ? { icon: 'check', title: `${R.short(p.title)}: পোস্ট চালু হয়েছে`, body: 'এখন সবাই দেখতে পাচ্ছেন', href: `/post-status/${p.id}` } : { icon: 'info', title: x.decision === 'rejected' ? `${R.short(p.title)}: প্রকাশ করা যায়নি` : `${R.short(p.title)}: একটু বদলাতে হবে`, body: 'কারণ দেখুন', href: `/post-status/${p.id}` });
    await audit(q, c.me.id, `post_${x.decision}`, p.id, { note: x.note });
  })),
  'admin/decideDispute': call('admin', z.object({ requestId: id, delivered: z.boolean() }), (c, x) => c.db.tx(async (q) => {
    const { r, p } = await R.lockRequest(q, x.requestId); R.need(r.status === 'not_received' && p.selected_request_id === r.id);
    if (x.delivered) await R.complete(q, p, 'team', c.now()); else { await q.query("update requests set status = 'cancelled', counts = false where id = $1", [r.id]); await R.reopen(q, p, c.now()); }
    const body = x.delivered ? 'দুই পক্ষের কথা মিলিয়ে দান সম্পন্ন ধরা হয়েছে' : 'জিনিসটি পৌঁছেনি বলে ধরা হয়েছে';
    await R.notify(q, p.donor_id, { icon: 'info', title: `${R.short(p.title)}: সিদ্ধান্ত হয়েছে`, body, href: x.delivered ? `/given-status/${p.id}` : `/my-post/${p.id}` }); await R.notify(q, r.user_id, { icon: 'info', title: `${R.short(p.title)}: সিদ্ধান্ত হয়েছে`, body, href: '/requests' });
    await audit(q, c.me.id, 'dispute', r.id, { delivered: x.delivered });
  })),
  'admin/closeReport': call('admin', z.object({ id, suspend: z.boolean() }), (c, x) => c.db.tx(async (q) => {
    const r = await one(q, "update reports set status = 'closed', decided_by = $2, decided_at = now() where id = $1 and status = 'open' returning *", [x.id, c.me.id]); if (!r) throw new Fail('not_found');
    if (x.suspend && r.target_id) await suspend(q, c.me.id, r.target_id, true);
    await R.notify(q, r.user_id, { icon: 'flag', title: 'আপনার রিপোর্ট দেখা হয়েছে', body: x.suspend ? 'আমরা ব্যবস্থা নিয়েছি। ধন্যবাদ।' : 'এবার নিয়ম ভাঙার প্রমাণ পাইনি। আবার হলে জানাবেন।', href: undefined });
    await audit(q, c.me.id, 'report_closed', r.id, { suspend: x.suspend });
  })),
  'admin/closeAppeal': call('admin', z.object({ id, restore: z.boolean(), answer: words(2, 300) }), (c, x) => c.db.tx(async (q) => {
    const a = await one(q, "update appeals set status = 'closed', answer = $3, decided_by = $2, decided_at = now() where id = $1 and status = 'open' returning *", [x.id, c.me.id, x.answer]); if (!a) throw new Fail('not_found');
    if (x.restore) await suspend(q, c.me.id, a.user_id, false);
    await R.notify(q, a.user_id, { icon: 'info', title: 'আপনার কথার উত্তর', body: x.answer, href: undefined }); await audit(q, c.me.id, 'appeal_closed', a.id, { restore: x.restore });
  })),
};
async function suspend(q: Q, admin: string, user: string, on: boolean) {
  await q.query("update users set suspended = $2 where id = $1 and role <> 'admin'", [user, on]);
  if (on) await q.query("update posts set status = 'paused' where donor_id = $1 and status = 'live'", [user]);
  await audit(q, admin, on ? 'suspend' : 'restore', user);
}
const POST_FEED = `${R.POST} where p.status = 'live' and p.expires_at > $6 and p.area = any($1) and ($2::text[] is null or p.category = any($2)) and ($3::text[] is null or p.condition = any($3))
  and ($4::text is null or p.title ilike $4 or p.description ilike $4) and not u.suspended
  and ($5::uuid is null or not exists (select 1 from blocks b where (b.user_id = $5 and b.target_id = p.donor_id) or (b.user_id = p.donor_id and b.target_id = $5)))`;

/** Runs every hour. Safe to run twice: each step only touches rows that are still waiting. */
export async function hourly(c: Deps) {
  const now = c.now(); let n = 0;
  for (const x of await many(c.db, "select id from posts where status = 'live' and expires_at < $1 and not exists (select 1 from requests r where r.post_id = posts.id and r.status = 'pending')", [R.at(now)])) await c.db.tx(async (q) => {
    const p = await R.lockPost(q, x.id); if (p.status !== 'live') return; n++;
    await q.query("update posts set status = 'expired' where id = $1", [p.id]); await R.notify(q, p.donor_id, { icon: 'clock', title: `${R.short(p.title)}: মেয়াদ শেষ`, body: '১৪ দিনে কেউ চাননি, আবার চালু করতে পারেন', href: `/my-post/${p.id}` });
  });
  for (const x of await many(c.db, "select p.id from posts p join requests r on r.id = p.selected_request_id where p.status = 'given' and r.status = 'given' and p.given_at < $1", [R.at(now - R.REPLY_WAIT)])) await c.db.tx(async (q) => {
    const p = await R.lockPost(q, x.id); if (p.status !== 'given') return; n++;
    await R.complete(q, p, 'timeout', now); await R.notify(q, p.donor_id, { icon: 'check', title: `${R.short(p.title)}: দান সম্পন্ন`, body: '৩ দিনে কোনো আপত্তি আসেনি', href: `/given-status/${p.id}` });
  });
  for (const x of await many(c.db, "select id from requests where status = 'no_show_check' and check_at < $1", [R.at(now - R.NO_SHOW_WAIT)])) await c.db.tx(async (q) => { const { r } = await R.lockRequest(q, x.id); if (r.status === 'no_show_check') { n++; await R.countNoShow(q, r, now); } });
  for (const u of await many(c.db, "select key, kind from uploads where not used and at < now() - interval '1 day' limit 200")) { await c.storage.remove(u.kind === 'item' ? 'items' : 'ids', u.kind === 'item' ? [u.key, thumbOf(u.key)] : [u.key]); await c.db.query('delete from uploads where key = $1', [u.key]); n++; }
  await c.db.query("delete from notices where at < now() - interval '90 days'");
  return { changed: n };
}
