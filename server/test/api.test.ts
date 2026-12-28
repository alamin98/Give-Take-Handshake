import '../src/env.ts';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { before, beforeEach, test } from 'node:test';
import { PGlite } from '@electric-sql/pglite';
import { createApp } from '../src/app.ts';
import { Ai } from '../src/ai.ts';
import { Db, migrate } from '../src/db.ts';
import { Fail } from '../src/errors.ts';
import { Storage } from '../src/storage.ts';

const DAY = 86400_000;
let pg: PGlite, clock = Date.now(), verdict: { ok: boolean } | null = { ok: true };
const files = new Map<string, { size: number; type: string }>();
const storage: Storage = {
  async putUrl(b, k) { return { url: `https://up/${b}/${k}`, headers: {} }; }, async getUrl(b, k) { return `https://private/${b}/${k}`; }, publicUrl: (k) => `https://cdn/items/${k}`,
  async stat(b, k) { return files.get(`${b}/${k}`) ?? null; }, async read() { return new Uint8Array(3); }, async remove(b, ks) { ks.forEach((k) => files.delete(`${b}/${k}`)); },
};
const ai: Ai = { async describe() { throw new Fail('ai_busy'); }, async rewrite(t) { return t; }, async review() { return verdict; } };
let app: ReturnType<typeof createApp>;
before(async () => {
  pg = new PGlite(); await migrate({ exec: (s) => pg.exec(s), query: (s, p) => pg.query(s, p) as never }, join(import.meta.dirname, '../migrations'));
  const db: Db = { query: (s, p) => pg.query(s, p) as never, tx: (fn) => pg.transaction((t) => fn({ query: (s, p) => t.query(s, p) as never })) as never };
  app = createApp({ db, storage, ai, now: () => clock }, async (t) => { if (!t.startsWith('ok:')) throw new Error('bad'); const n = t.slice(3); return { uid: `uid-${n}`, email: `${n.replace(/#.*/, '')}@x.com`, name: `${n} Khan` }; });
});
beforeEach(async () => { await pg.exec('truncate users, id_checks, posts, requests, notices, blocks, reports, appeals, reminders, uploads, audit cascade'); files.clear(); verdict = { ok: true }; clock = Date.now(); });

async function raw(who: string | null, name: string, x: object = {}) {
  const r = await app.request(`/v1/${name}`, { method: 'POST', headers: { 'content-type': 'application/json', ...(who ? { authorization: `Bearer ok:${who}` } : {}) }, body: JSON.stringify(x) });
  return { status: r.status, ...(await r.json() as any) };
}
async function go(who: string | null, name: string, x: object = {}) { const r = await raw(who, name, x); assert.equal(r.status, 200, `${name}: ${JSON.stringify(r)}`); return r.data; }
async function no(who: string | null, name: string, x: object, code: string, message?: string) { const r = await raw(who, name, x); assert.equal(r.error?.code, code, `${name}: ${JSON.stringify(r)}`); if (message) assert.equal(r.error.message, message); }
let n = 0;
async function person(name: string, approved = true) { const u = await go(name, 'auth/start', { adult: true }); await go(name, 'auth/savePhone', { phone: `017${String(10000000 + ++n)}`, whatsapp: true }); if (approved) await pg.query("update users set id_status = 'approved' where id = $1", [u.id]); return u.id as string; }
async function photo(who: string, kind = 'item') { const u = await go(who, 'uploads/create', { kind }), b = kind === 'item' ? 'items' : 'ids', f = { size: 90_000, type: 'image/jpeg' }; files.set(`${b}/${u.key}`, f); if (kind === 'item') files.set(`${b}/${u.key.replace('.jpg', '_s.jpg')}`, f); return u.key as string; }
async function post(who: string, x: object = {}) { return go(who, 'posts/submit', { title: 'ল্যাপটপ · Dell', category: 'laptop', condition: 'good', description: 'তিন বছর ব্যবহার করা, ভালো আছে।', included: ['চার্জার'], photos: [await photo(who)], times: ['বিকেল'], pickupDays: 7, area: 'মিরপুর ১০, ঢাকা', ...x }); }
const want = (who: string, postId: string, x: object = {}) => go(who, 'requests/send', { postId, forRelative: false, who: 'শিক্ষার্থী', reasons: ['পড়াশোনা'], note: 'ক্লাসের জন্য দরকার', ...x });
const hour = () => app.request('/jobs/hourly', { method: 'POST', headers: { 'x-neon-trigger-invocation-id': 'x' } });

test('login: bad token, guest, new person must agree first', async () => {
  const r = await app.request('/v1/auth/me', { method: 'POST', headers: { authorization: 'Bearer stolen' }, body: '{}' }); assert.equal(r.status, 401);
  assert.equal(await go(null, 'auth/me'), null); assert.equal(await go('a', 'auth/me'), null);
  await no('a', 'posts/mine', {}, 'login'); await no('a', 'auth/start', { adult: false }, 'bad_input');
  await person('a', false); assert.equal((await go('a', 'auth/me')).idStatus, 'none');
});
test('full giving: contact details stay hidden until chosen, then only for the two people', async () => {
  await person('donor', false); await person('r1'); await person('r2'); const p = await post('donor');
  assert.equal(p.status, 'live'); assert.match(p.photos[0], /^https:\/\/cdn\/items\/posts\//);
  assert.equal((await go(null, 'posts/feed', { area: 'মিরপুর ৬', maxKm: 5 })).length, 1); assert.equal((await go(null, 'posts/feed', { area: 'মিরপুর ১২', maxKm: 1 })).length, 0);
  const a = await want('r1', p.id), b = await want('r2', p.id); await no('r1', 'requests/send', { postId: p.id, forRelative: false, who: 'x', reasons: [], note: '' }, 'not_allowed', 'exists');
  const list = await go('donor', 'requests/forPost', { postId: p.id }); assert.equal(list.length, 2); assert.ok(list.every((r: any) => !r.name && !r.phone && r.userId === ''));
  await no('r1', 'requests/forPost', { postId: p.id }, 'not_found'); await no('r2', 'requests/get', { id: a.id }, 'not_found');
  await no('donor', 'handover/select', { requestId: a.id }, 'not_allowed'); clock += DAY + 1000; await no('r1', 'handover/select', { requestId: a.id }, 'not_allowed');
  await go('donor', 'handover/select', { requestId: a.id }); await no('donor', 'handover/select', { requestId: b.id }, 'not_allowed');
  assert.match((await go('donor', 'handover/contact', { postId: p.id })).phone, /^017/); assert.match((await go('r1', 'handover/contact', { postId: p.id })).name, /donor/); await no('r2', 'handover/contact', { postId: p.id }, 'not_allowed');
  assert.equal((await go('r2', 'posts/get', { id: p.id })).selectedRequestId, undefined); assert.equal((await go('r1', 'posts/get', { id: p.id })).selectedRequestId, a.id);
  assert.equal((await go('r1', 'requests/limits')).month, 1); assert.ok((await go('r1', 'requests/limits')).categoryUntil.laptop > clock);
  await go('donor', 'handover/markGiven', { postId: p.id }); await go('donor', 'handover/undoGiven', { postId: p.id }); await go('donor', 'handover/markGiven', { postId: p.id }); clock += 2 * 3600_000; await no('donor', 'handover/undoGiven', { postId: p.id }, 'not_allowed');
  await go('r1', 'handover/confirmReceived', { requestId: a.id, thanks: 'ধন্যবাদ ভাই' }); await no('r1', 'handover/confirmReceived', { requestId: a.id, thanks: '' }, 'not_allowed');
  const done = (await go('donor', 'posts/mine'))[0]; assert.equal(done.status, 'completed'); assert.equal(done.thanks, 'ধন্যবাদ ভাই'); assert.equal((await go('donor', 'auth/me')).given, 1);
  const again = await post('donor'); await no('r1', 'requests/send', { postId: again.id, forRelative: false, who: 'x', reasons: [], note: '' }, 'not_allowed', 'category');
});
test('two choices at the same moment: only one wins', async () => {
  await person('donor', false); await person('r1'); await person('r2'); const p = await post('donor'), a = await want('r1', p.id), b = await want('r2', p.id); clock += DAY + 1;
  const x = await Promise.all([raw('donor', 'handover/select', { requestId: a.id }), raw('donor', 'handover/select', { requestId: b.id })]); assert.deepEqual(x.map((r) => r.status).sort(), [200, 409]);
});
test('who may ask: phone, ID, own post, three waiting, two a month', async () => {
  await person('donor', false); await go('new', 'auth/start', { adult: true }); const p = await post('donor'), gate = async (w: string | null, id = p.id) => (await go(w, 'requests/gate', { postId: id })).why;
  assert.equal(await gate(null), 'login'); assert.equal(await gate('donor'), 'own'); assert.equal(await gate('new'), 'phone'); await person('new', false); assert.equal(await gate('new'), 'id');
  await person('r'); const cats = ['book', 'furniture', 'clothes', 'other']; const ps = []; for (const category of cats) ps.push(await post('donor', { category }));
  for (const q of ps.slice(0, 3)) await want('r', q.id); assert.equal(await gate('r', ps[3].id), 'pending');
  await go('r', 'requests/withdraw', { id: (await go('r', 'requests/mineFor', { postId: ps[2].id })).id }); clock += DAY + 1;
  for (const q of ps.slice(0, 2)) await go('donor', 'handover/select', { requestId: (await go('donor', 'requests/forPost', { postId: q.id }))[0].id }); assert.equal(await gate('r', ps[3].id), 'month');
});
test('first review: phone and money go back, banned and doubtful wait, no AI means first posts wait', async () => {
  await person('d', false); assert.deepEqual([(await post('d', { description: 'ফোন করুন ০১৭১২৩৪৫৬৭৮' })).reviewNote, (await post('d', { description: 'দাম ৫০০ টাকা মাত্র' })).status], ['phone', 'needs_change']);
  assert.equal((await post('d', { title: 'ওষুধ' })).status, 'held'); verdict = { ok: false }; const p = await post('d'); assert.equal(p.status, 'held'); await no(null, 'posts/get', { id: p.id }, 'not_found');
  verdict = null; assert.equal((await post('d')).status, 'held'); await pg.query('update users set given = 1'); assert.equal((await post('d')).status, 'live');
});
test('photos: only own, real and small files', async () => {
  await person('a', false); await person('b', false); const k = await photo('b'); const base = { title: 'বই', category: 'book', condition: 'good', description: 'কয়েকটা বই', included: [], times: ['সকাল'], pickupDays: 3, area: 'পল্লবী' };
  await no('a', 'posts/submit', { ...base, photos: [k] }, 'bad_input'); await no('a', 'posts/submit', { ...base, photos: ['https://evil/x.jpg'] }, 'bad_input'); const mine = await photo('a'); files.set(`items/${mine}`, { size: 9_000_000, type: 'image/jpeg' }); await no('a', 'posts/submit', { ...base, photos: [mine] }, 'bad_input');
});
test('ID check: only the team decides, photo is deleted, one card for one person', async () => {
  await person('a', false); await person('b', false); await person('boss', false); await no('boss', 'admin/queue', {}, 'not_found'); await pg.query("update users set role = 'admin' where firebase_uid = 'uid-boss'");
  for (const w of ['a', 'b']) { const key = await photo(w, 'id'); await go(w, 'auth/submitId', { kind: 'nid', key }); assert.equal((await go(w, 'auth/me')).idStatus, 'pending'); }
  const q = (await go('boss', 'admin/queue')).ids; assert.equal(q.length, 2); await no('boss', 'admin/decideId', { id: q[0].id, decision: 'approved' }, 'bad_input');
  await go('boss', 'admin/decideId', { id: q[0].id, decision: 'approved', number: '১২৩ ৪৫৬ ৭৮৯০' }); await no('boss', 'admin/decideId', { id: q[1].id, decision: 'approved', number: '1234567890' }, 'not_allowed', 'same_card'); await go('boss', 'admin/decideId', { id: q[1].id, decision: 'rejected' });
  assert.equal([...files.keys()].filter((k) => k.startsWith('ids/')).length, 0); assert.equal((await go('a', 'auth/me')).idStatus, 'approved'); assert.ok(!JSON.stringify((await pg.query('select * from id_checks')).rows).includes('1234567890'));
});
test('no-show: 3 days, 24 hours to answer, twice means 30 days off', async () => {
  await person('d', false); await person('r'); await person('s');
  for (const category of ['book', 'other']) { const p = await post('d', { category }), a = await want('r', p.id); await want('s', p.id); clock += DAY + 1; await go('d', 'handover/select', { requestId: a.id }); await no('d', 'handover/noShow', { postId: p.id, next: 'choose' }, 'not_allowed'); clock += 3 * DAY; await go('d', 'handover/noShow', { postId: p.id, next: 'choose' }); assert.equal((await go('s', 'requests/mineFor', { postId: p.id })).status, 'pending'); clock += DAY + 1; await hour(); await hour(); }
  assert.ok((await go('r', 'requests/limits')).blockedUntil > clock + 29 * DAY); assert.equal((await go('r', 'requests/limits')).month, 0);
});
test('timers: no answer completes after 3 days, unwanted posts end after 14; outsiders cannot run them', async () => {
  await person('d', false); await person('r'); const p = await post('d'), a = await want('r', p.id), old = await post('d', { category: 'book' }); clock += DAY + 1; await go('d', 'handover/select', { requestId: a.id }); await go('d', 'handover/markGiven', { postId: p.id });
  clock += 14 * DAY; assert.equal((await app.request('/jobs/hourly', { method: 'POST' })).status, 404); await hour(); assert.equal((await go('d', 'posts/get', { id: p.id })).completedBy, 'timeout'); assert.equal((await go('d', 'posts/get', { id: old.id })).status, 'expired'); await go('d', 'posts/renew', { id: old.id });
});
test('not received: the team decides and the limit comes back', async () => {
  await person('d', false); await person('r'); await person('boss', false); await pg.query("update users set role = 'admin' where firebase_uid = 'uid-boss'"); const p = await post('d'), a = await want('r', p.id); clock += DAY + 1; await go('d', 'handover/select', { requestId: a.id }); await go('d', 'handover/markGiven', { postId: p.id }); await go('r', 'handover/notReceived', { requestId: a.id, reason: 'দেখা হয়নি', note: '' });
  clock += 4 * DAY; await hour(); assert.equal((await go('d', 'posts/get', { id: p.id })).status, 'given'); assert.equal((await go('boss', 'admin/queue')).disputes.length, 1); await go('boss', 'admin/decideDispute', { requestId: a.id, delivered: false }); assert.equal((await go('d', 'posts/get', { id: p.id })).status, 'live'); assert.equal((await go('r', 'requests/limits')).month, 0);
});
test('block, report, suspend', async () => {
  const d = await person('d', false); await person('r'); await person('boss', false); await pg.query("update users set role = 'admin' where firebase_uid = 'uid-boss'"); const p = await post('d');
  await go('r', 'safety/report', { postId: p.id, reason: 'টাকা চেয়েছেন', note: '', block: true }); assert.equal((await go('r', 'posts/feed')).length, 0); assert.equal((await go('r', 'requests/gate', { postId: p.id })).why, 'closed'); assert.equal((await go('r', 'safety/blocked'))[0].id, d);
  await go('boss', 'admin/closeReport', { id: (await go('boss', 'admin/queue')).reports[0].id, suspend: true }); assert.equal((await go(null, 'posts/feed')).length, 0); await no('d', 'posts/mine', {}, 'suspended'); assert.equal((await go('d', 'auth/me')).suspended, true); await go('d', 'safety/appeal', { what: 'suspended', text: 'আমি টাকা চাইনি' });
  await go('boss', 'admin/closeAppeal', { id: (await go('boss', 'admin/queue')).appeals[0].id, restore: true, answer: 'ঠিক আছে' }); assert.equal((await go('d', 'posts/mine')).length, 1);
});
test('deleting an account removes personal data but not limits', async () => {
  await person('d', false); await person('r'); const p = await post('d', { category: 'book' }), a = await want('r', p.id); clock += DAY + 1; await go('d', 'handover/select', { requestId: a.id }); await go('r', 'handover/confirmReceived', { requestId: a.id, thanks: '' });
  await post('r'); await go('r', 'auth/deleteAccount'); assert.equal(await go('r', 'auth/me'), null); const u = (await pg.query("select * from users where deleted_at is not null")).rows[0] as any; assert.equal(u.phone, null); assert.ok(!u.name.includes('Khan')); assert.equal((await go(null, 'posts/feed')).length, 0);
  const back = await go('r#2', 'auth/start', { adult: true }); assert.equal(back.idStatus, 'none'); assert.equal(back.received.length, 1);
});
