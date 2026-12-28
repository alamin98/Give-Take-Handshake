import { bn, DAY, dateOfBn, nextMonthStart } from '../../src/lib/bn.ts';
import type { Category, ItemRequest, Limits, Notice, Post, RequestGate, User } from '../../src/services/types.ts';
import { many, one, Q, Row } from './db.ts';
import { Fail } from './errors.ts';
import { Storage } from './storage.ts';

export const MONTH_MAX = 2, PENDING_MAX = 3, CATEGORY_GAP = 90 * DAY, REPLY_WAIT = 3 * DAY, NO_SHOW_WAIT = DAY, POST_LIFE = 14 * DAY, UNDO = DAY / 24;
export const OPEN = ['withdrawn', 'cancelled'];
const ms = (d: Date | string | null | undefined) => (d ? new Date(d).getTime() : undefined);
export const at = (t: number) => new Date(t).toISOString();
export const short = (title: string) => title.split(' · ')[0];
export const firstName = (n: string) => n.split(' ')[0];

export const POST = `select p.*, u.name donor_name, u.given donor_given,
  (select count(*)::int from requests r where r.post_id = p.id and r.status not in ('withdrawn', 'cancelled')) request_count
  from posts p join users u on u.id = p.donor_id`;
/** `viewer` decides what is left out: only the donor sees review notes and who was chosen. */
export function toPost(r: Row, s: Storage, viewer?: string, mineRequest?: string): Post {
  const own = r.donor_id === viewer;
  return {
    id: r.id, donorId: r.donor_id, donorName: firstName(r.donor_name), donorGiven: r.donor_given, title: r.title, category: r.category, condition: r.condition, description: r.description, included: r.included,
    photos: r.photos.map(s.publicUrl), area: r.area, times: r.times, pickupDays: r.pickup_days, status: r.status, reviewNote: own ? r.review_note ?? undefined : undefined,
    createdAt: ms(r.created_at)!, selectOpensAt: ms(r.select_opens_at)!, expiresAt: ms(r.expires_at)!, views: r.views, shares: r.shares, requestCount: r.request_count,
    selectedRequestId: own || (mineRequest && mineRequest === r.selected_request_id) ? r.selected_request_id ?? undefined : undefined, pickupBy: own || mineRequest ? ms(r.pickup_by) : undefined, givenAt: ms(r.given_at),
    completedBy: r.completed_by ?? undefined, thanks: own ? r.thanks ?? undefined : undefined,
  };
}
/** The donor gets a person's name, phone and id only after choosing them. */
export function toRequest(r: Row, show: 'own' | 'chosen' | 'hidden', km: number): ItemRequest {
  return {
    id: r.id, postId: r.post_id, userId: show === 'hidden' ? '' : r.user_id, forRelative: r.for_relative, relation: r.relation ?? undefined, who: r.who, reasons: r.reasons, note: r.note, area: r.area, km,
    receivedBefore: r.received_before, createdAt: ms(r.created_at)!, status: r.status, aiFlag: show === 'own' ? undefined : r.ai_flag ?? undefined, numberProblem: r.number_problem ?? undefined,
    ...(show === 'chosen' ? { name: r.name, phone: r.phone ?? '' } : {}),
  };
}
export const toNotice = (r: Row): Notice => ({ id: r.id, userId: r.user_id, icon: r.icon, title: r.title, body: r.body, href: r.href ?? undefined, read: r.read, at: ms(r.at)! });
export async function toUser(q: Q, u: Row): Promise<User> {
  const got = await many(q, 'select r.post_id, p.category, r.selected_at from requests r join posts p on p.id = r.post_id where r.user_id = $1 and r.counts', [u.id]);
  return { id: u.id, name: u.name, area: u.area, phone: u.phone ?? undefined, whatsapp: u.whatsapp, idStatus: u.id_status, suspended: u.suspended, given: u.given, noShows: u.no_shows, blockedUntil: ms(u.blocked_until), admin: u.role === 'admin' || undefined, received: got.map((g) => ({ postId: g.post_id, category: g.category, at: ms(g.selected_at)! })) };
}
export async function limitsOf(q: Q, u: Row, now: number): Promise<Limits> {
  const me = await toUser(q, u), d = new Date(now), start = new Date(d.getFullYear(), d.getMonth(), 1).getTime();
  const categoryUntil: Limits['categoryUntil'] = {};
  for (const x of me.received) if (x.at + CATEGORY_GAP > now) categoryUntil[x.category] = Math.max(categoryUntil[x.category] ?? 0, x.at + CATEGORY_GAP);
  const pending = (await one(q, "select count(*)::int n from requests where user_id = $1 and status = 'pending'", [u.id]))!.n;
  return { month: me.received.filter((x) => x.at >= start).length, monthMax: MONTH_MAX, pending, pendingMax: PENDING_MAX, resetsAt: nextMonthStart(now), noShows: u.no_shows, blockedUntil: me.blockedUntil && me.blockedUntil > now ? me.blockedUntil : undefined, categoryUntil };
}
/** May this person ask for this post? The same check runs before showing the form and again when it is sent. */
export async function gateOf(q: Q, u: Row | null, p: Row, now: number): Promise<RequestGate> {
  if (!u) return { ok: false, why: 'login' };
  if (p.donor_id === u.id) return { ok: false, why: 'own' };
  if (await one(q, "select 1 from requests where post_id = $1 and user_id = $2 and status not in ('withdrawn', 'cancelled')", [p.id, u.id])) return { ok: false, why: 'exists' };
  if (p.status !== 'live' || ms(p.expires_at)! < now || (await blocked(q, u.id, p.donor_id))) return { ok: false, why: 'closed' };
  if (!u.phone) return { ok: false, why: 'phone' };
  if (u.id_status === 'pending') return { ok: false, why: 'id_pending' };
  if (u.id_status !== 'approved') return { ok: false, why: 'id' };
  const l = await limitsOf(q, u, now), until = l.categoryUntil[p.category as Category];
  if (l.blockedUntil) return { ok: false, why: 'blocked', until: l.blockedUntil };
  if (l.month >= l.monthMax) return { ok: false, why: 'month', until: l.resetsAt };
  if (until) return { ok: false, why: 'category', until };
  if (l.pending >= l.pendingMax) return { ok: false, why: 'pending' };
  return { ok: true };
}
export const blocked = async (q: Q, a: string, b: string) => !!(await one(q, 'select 1 from blocks where (user_id = $1 and target_id = $2) or (user_id = $2 and target_id = $1)', [a, b]));
export const notify = (q: Q, userId: string, n: Pick<Notice, 'icon' | 'title' | 'body' | 'href'>) => q.query('insert into notices (user_id, icon, title, body, href) values ($1, $2, $3, $4, $5)', [userId, n.icon, n.title, n.body, n.href ?? null]);

/** Locks the row, so two taps or two phones cannot change the same handover at once. */
export async function lockPost(q: Q, id: string): Promise<Row> { const p = await one(q, 'select * from posts where id = $1 for update', [id]); if (!p || p.status === 'deleted') throw new Fail('not_found'); return p; }
export async function ownPost(q: Q, id: string, me: string): Promise<Row> { const p = await lockPost(q, id); if (p.donor_id !== me) throw new Fail('not_allowed'); return p; }
/** Post first, then request: always the same order, so locks never wait on each other. */
export async function lockRequest(q: Q, id: string): Promise<{ r: Row; p: Row }> {
  const x = await one(q, 'select post_id from requests where id = $1', [id]); if (!x) throw new Fail('not_found');
  const p = await lockPost(q, x.post_id); return { p, r: (await one(q, 'select * from requests where id = $1 for update', [id]))! };
}
export async function ownRequest(q: Q, id: string, me: string) { const x = await lockRequest(q, id); if (x.r.user_id !== me) throw new Fail('not_allowed'); return x; }
export function need(ok: unknown, why?: string): void { if (!ok) throw new Fail('not_allowed', why); }

export async function complete(q: Q, p: Row, by: 'receiver' | 'timeout' | 'team', now: number, thanks?: string) {
  await q.query("update posts set status = 'completed', completed_by = $2, completed_at = $3, thanks = $4 where id = $1", [p.id, by, at(now), thanks ?? null]);
  await q.query("update requests set status = 'received' where id = $1", [p.selected_request_id]);
  await q.query('update users set given = given + 1 where id = $1', [p.donor_id]);
}
/** Puts the post back so the donor can choose someone else from the people who already asked. */
export async function reopen(q: Q, p: Row, now: number) {
  await q.query("update posts set status = 'live', selected_request_id = null, pickup_by = null, given_at = null, select_opens_at = $2, expires_at = greatest(expires_at, $3) where id = $1", [p.id, at(now), at(now + 7 * DAY)]);
  return many(q, "update requests set status = 'pending' where post_id = $1 and status = 'not_selected' returning user_id", [p.id]);
}
export async function countNoShow(q: Q, r: Row, now: number) {
  await q.query("update requests set status = 'no_show', counts = false where id = $1", [r.id]);
  const u = (await one(q, 'update users set no_shows = no_shows + 1 where id = $1 returning no_shows', [r.user_id]))!;
  if (u.no_shows < 2) return;
  await q.query('update users set no_shows = 0, blocked_until = $2 where id = $1', [r.user_id, at(now + 30 * DAY)]);
  await notify(q, r.user_id, { icon: 'info', title: '৩০ দিন অনুরোধ বন্ধ', body: 'দুইবার বাছাই হয়েও নিতে যাননি', href: '/limits' });
}

const latin = (s: string) => s.replace(/[০-৯]/g, (c) => String('০১২৩৪৫৬৭৮৯'.indexOf(c)));
const PHONE = /(\+?88)?01[3-9](?:[ .-]?\d){8}/, MONEY = /টাকা|৳|বিকাশ|নগদ|দাম|\btk\b|bkash|খরচ দিলে/i;
const BANNED = /ওষুধ|ঔষধ|ট্যাবলেট|সিরাপ|ইনসুলিন|অস্ত্র|ছুরি|পিস্তল|সোনার|গয়না|গহনা|(?:^|\s)খাবার|মদ(?:\s|$)|সিগারেট/;
/** Plain word rules that run before any AI, and also when the AI is not available. */
export function checkText(text: string): 'phone' | 'money' | 'banned' | null { return PHONE.test(latin(text)) ? 'phone' : MONEY.test(text) ? 'money' : BANNED.test(text) ? 'banned' : null; }
export const flagRequest = (note: string) => (/বিক্রি|সবগুলো|যত আছে|বেচ/.test(note) ? 'বিক্রির জন্য হতে পারে' : null);
export const summaryOf = (rs: Row[]) => {
  const ok = rs.filter((r) => !r.ai_flag), n = (w: string[]) => ok.filter((r) => r.reasons.some((x: string) => w.includes(x))).length, study = n(['পড়াশোনা', 'অনলাইন ক্লাস']), work = n(['কাজের জন্য']), flag = rs.length - ok.length;
  const parts = [study && `${bn(study)} জন পড়াশোনার জন্য`, work && `${bn(work)} জন কাজের জন্য`].filter(Boolean);
  return (parts.length ? `${parts.join(', ')} চেয়েছেন।` : '') + (flag ? ` ${bn(flag)}টিতে সন্দেহ আছে, সেটি সবার নিচে।` : '');
};
export { dateOfBn };
